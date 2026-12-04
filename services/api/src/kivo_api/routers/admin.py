"""
Painel administrativo: conteúdo com revisão, usuários e perfis, auditoria e números gerais.
Cada rota confere a permissão do perfil (permissions.py) — esconder um botão no painel não basta.
"""

import csv
import io
import uuid
from collections import Counter
from collections.abc import Sequence
from datetime import date, datetime, timedelta, timezone
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import Response
from sqlalchemy import Select, and_, distinct, false, func, or_, select, true, update
from sqlalchemy.ext.asyncio import AsyncSession

from .. import catalog
from ..billing import service as billing
from ..catalog import CatalogError
from ..db import as_utc, utcnow
from ..deps import SessionDep, SettingsDep, require
from ..models import (
    AuditEntry,
    ContentItem,
    DocumentAttempt,
    OrgRequest,
    ProgressEvent,
    RefreshToken,
    SpeechAudio,
    SpeechMiss,
    Subscription,
    User,
)
from ..permissions import STAFF_ROLES, Perm
from ..progress import build_summary
from ..schemas import (
    AccessGrantIn,
    AdminEventOut,
    AdminStaffOut,
    AdminStatsOut,
    AdminUserDetailOut,
    AdminUserOut,
    AdminUsersPage,
    AgeGroup,
    ApproveIn,
    AttemptAccountOut,
    AuditOut,
    AuditPage,
    ContentCreateIn,
    ContentKind,
    ContentOut,
    ContentPage,
    ContentStatus,
    ContentUpdateIn,
    DayCountOut,
    DocumentAttemptOut,
    DocumentAttemptsPage,
    DocumentWaiverOut,
    DocumentWaiversPage,
    ReviewNoteIn,
    Role,
    RoleUpdateIn,
    SignupsOut,
    SpeechStatsOut,
    SuspendIn,
)
from ..speech import voice_identity
from ..validation import normalize_email

router = APIRouter(prefix="/admin", tags=["administração"])

Staff = Annotated[User, Depends(require(Perm.PANEL))]
Reader = Annotated[User, Depends(require(Perm.CONTENT_READ))]
Editor = Annotated[User, Depends(require(Perm.CONTENT_EDIT))]
Reviewer = Annotated[User, Depends(require(Perm.CONTENT_REVIEW))]
Archivist = Annotated[User, Depends(require(Perm.CONTENT_ARCHIVE))]
UserReader = Annotated[User, Depends(require(Perm.USERS_READ))]
RoleManager = Annotated[User, Depends(require(Perm.USERS_ROLES))]
Auditor = Annotated[User, Depends(require(Perm.AUDIT_READ))]


def _http(error: CatalogError) -> HTTPException:
    detail: dict[str, object] = {"message": error.message}
    if error.errors:
        detail["errors"] = error.errors
    return HTTPException(error.status, detail=detail)


async def _item(session: AsyncSession, item_id: uuid.UUID) -> ContentItem:
    try:
        return await catalog.get_item(session, item_id)
    except CatalogError as error:
        raise _http(error) from None


#: Fuso de Brasília (sem horário de verão desde 2019): os "dias" do painel são os do Brasil.
BRT = timezone(timedelta(hours=-3), "BRT")
DAILY_DAYS = 30


def _brt_day(moment: datetime) -> date:
    return as_utc(moment).astimezone(BRT).date()


async def _valid_plans(
    session: AsyncSession, user_ids: Sequence[uuid.UUID] | None = None
) -> dict[uuid.UUID, str]:
    """Plano pago válido agora de cada conta (assinatura própria; o melhor, se houver mais de um)."""
    now = utcnow()
    query = select(Subscription).where(
        Subscription.status.in_(("active", "past_due", "canceled")),
        Subscription.current_period_end.is_not(None),
    )
    if user_ids is not None:
        query = query.where(Subscription.user_id.in_(user_ids))
    rank = {"pro": 1, "family": 1, "high": 2, "max": 3}
    best: dict[uuid.UUID, str] = {}
    for sub in await session.scalars(query):
        if sub.current_period_end is None or as_utc(sub.current_period_end) <= now:
            continue
        current = best.get(sub.user_id)
        if current is None or rank.get(sub.plan_id, 0) > rank.get(current, 0):
            best[sub.user_id] = sub.plan_id
    return best


@router.get("/stats", response_model=AdminStatsOut)
async def stats(session: SessionDep, settings: SettingsDep, _staff: Staff) -> AdminStatsOut:
    users = int(await session.scalar(select(func.count()).select_from(User)) or 0)
    events = int(await session.scalar(select(func.count()).select_from(ProgressEvent)) or 0)

    now = utcnow()
    today = _brt_day(now)
    first_day = today - timedelta(days=DAILY_DAYS - 1)
    since = datetime.combine(first_day, datetime.min.time(), BRT).astimezone(now.tzinfo)

    signup_days = Counter(
        _brt_day(created)
        for created in await session.scalars(select(User.created_at).where(User.created_at >= since))
    )
    # Uma linha por conta e momento; o dia é calculado aqui (o mesmo no SQLite e no PostgreSQL).
    active_by_day: dict[date, set[uuid.UUID]] = {}
    rows = await session.execute(
        select(ProgressEvent.user_id, ProgressEvent.received_at).where(ProgressEvent.received_at >= since)
    )
    for user_id, received_at in rows:
        active_by_day.setdefault(_brt_day(received_at), set()).add(user_id)

    daily = []
    for offset in range(DAILY_DAYS):
        day = first_day + timedelta(days=offset)
        daily.append(
            DayCountOut(day=day.isoformat(), signups=signup_days[day], active=len(active_by_day.get(day, ())))
        )
    week_start = today - timedelta(days=6)
    active_week: set[uuid.UUID] = set()
    for day, ids in active_by_day.items():
        if day >= week_start:
            active_week |= ids

    async def grouped(column: Any) -> dict[str, int]:
        result = await session.execute(select(column, func.count()).group_by(column))
        return {str(key) if key is not None else "unknown": int(n) for key, n in result}

    plans = Counter(await _valid_plans(session))
    voice = voice_identity(settings)
    speech = SpeechStatsOut(
        audios=int(await session.scalar(select(func.count()).select_from(SpeechAudio)) or 0),
        pending=int(await session.scalar(select(func.count()).select_from(SpeechMiss)) or 0),
        provider=settings.tts_provider,
        voice=voice.voice,
        model=voice.model_name,
        generating=settings.tts_generate,
    )
    return AdminStatsOut(
        users=users,
        events=events,
        content=await catalog.counts_by_status(session),
        signups=SignupsOut(
            today=signup_days[today],
            week=sum(n for d, n in signup_days.items() if d >= week_start),
            month=sum(signup_days.values()),
        ),
        active_week=len(active_week),
        ever_active=int(await session.scalar(select(func.count(distinct(ProgressEvent.user_id)))) or 0),
        onboarded=int(
            await session.scalar(select(func.count()).select_from(User).where(User.onboarded_at.is_not(None)))
            or 0
        ),
        google=int(
            await session.scalar(select(func.count()).select_from(User).where(User.google_sub.is_not(None)))
            or 0
        ),
        age_groups=await grouped(User.age_group),
        roles=await grouped(User.role),
        plans=dict(plans),
        open_org_requests=int(
            await session.scalar(
                select(func.count()).select_from(OrgRequest).where(OrgRequest.status == "new")
            )
            or 0
        ),
        speech=speech,
        daily=daily,
    )


# ── Conteúdo ────────────────────────────────────────────────────────


@router.get("/content", response_model=ContentPage)
async def list_content(
    session: SessionDep,
    _reader: Reader,
    kind: ContentKind | None = None,
    status_filter: Annotated[ContentStatus | None, Query(alias="status")] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> ContentPage:
    items, total = await catalog.list_items(
        session, kind=kind, status=status_filter, q=q, limit=limit, offset=offset
    )
    emails = await catalog.emails_of(session, [i.updated_by for i in items])
    return ContentPage(items=[catalog.summary(i, emails) for i in items], total=total)


@router.post("/content", status_code=status.HTTP_201_CREATED, response_model=ContentOut)
async def create_content(body: ContentCreateIn, session: SessionDep, user: Editor) -> ContentOut:
    try:
        item = await catalog.create_item(session, user, body.kind, body.ref, body.data)
    except CatalogError as error:
        raise _http(error) from None
    return await catalog.detail(session, item, user)


@router.get("/content/{item_id}", response_model=ContentOut)
async def read_content(item_id: uuid.UUID, session: SessionDep, user: Reader) -> ContentOut:
    return await catalog.detail(session, await _item(session, item_id), user)


@router.patch("/content/{item_id}", response_model=ContentOut)
async def update_content(
    item_id: uuid.UUID, body: ContentUpdateIn, session: SessionDep, user: Editor
) -> ContentOut:
    item = await _item(session, item_id)
    try:
        await catalog.update_item(session, user, item, body.data, body.version)
    except CatalogError as error:
        raise _http(error) from None
    return await catalog.detail(session, item, user)


@router.post("/content/{item_id}/submit", response_model=ContentOut)
async def submit_content(item_id: uuid.UUID, session: SessionDep, user: Editor) -> ContentOut:
    """Rascunho → em revisão."""
    item = await _item(session, item_id)
    try:
        await catalog.submit(session, user, item)
    except CatalogError as error:
        raise _http(error) from None
    return await catalog.detail(session, item, user)


@router.post("/content/{item_id}/approve", response_model=ContentOut)
async def approve_content(
    item_id: uuid.UUID, body: ApproveIn, session: SessionDep, user: Reviewer
) -> ContentOut:
    """Em revisão → publicado. Precisa ser outra pessoa, não quem editou, e vale para a versão lida."""
    item = await _item(session, item_id)
    try:
        await catalog.approve(session, user, item, body.version)
    except CatalogError as error:
        raise _http(error) from None
    return await catalog.detail(session, item, user)


@router.post("/content/{item_id}/reject", response_model=ContentOut)
async def reject_content(
    item_id: uuid.UUID, body: ReviewNoteIn, session: SessionDep, user: Reviewer
) -> ContentOut:
    """Em revisão → rascunho, com o que precisa mudar."""
    item = await _item(session, item_id)
    try:
        await catalog.reject(session, user, item, body.note)
    except CatalogError as error:
        raise _http(error) from None
    return await catalog.detail(session, item, user)


@router.post("/content/{item_id}/archive", response_model=ContentOut)
async def archive_content(item_id: uuid.UUID, session: SessionDep, user: Archivist) -> ContentOut:
    """Tira do ar. Para voltar, restaura como rascunho e passa pela revisão de novo."""
    item = await _item(session, item_id)
    try:
        await catalog.archive(session, user, item)
    except CatalogError as error:
        raise _http(error) from None
    return await catalog.detail(session, item, user)


@router.post("/content/{item_id}/restore", response_model=ContentOut)
async def restore_content(item_id: uuid.UUID, session: SessionDep, user: Archivist) -> ContentOut:
    item = await _item(session, item_id)
    try:
        await catalog.restore(session, user, item)
    except CatalogError as error:
        raise _http(error) from None
    return await catalog.detail(session, item, user)


# ── Usuários e perfis ───────────────────────────────────────────────


UserSort = Literal["recent", "oldest", "name", "active", "xp"]


def _activity() -> Any:
    """XP, número de ações e a última ação de cada conta (subconsulta para juntar com users)."""
    return (
        select(
            ProgressEvent.user_id.label("user_id"),
            func.coalesce(func.sum(ProgressEvent.xp), 0).label("xp"),
            func.count(ProgressEvent.id).label("events"),
            func.max(ProgressEvent.received_at).label("last_active_at"),
        )
        .group_by(ProgressEvent.user_id)
        .subquery()
    )


def _users_query(
    q: str | None, role: str | None, age_group: str | None, activity: Any, active: bool | None
) -> Select[Any]:
    query = select(User, activity.c.xp, activity.c.events, activity.c.last_active_at).outerjoin(
        activity, activity.c.user_id == User.id
    )
    if q and q.strip():
        like = f"%{q.strip().lower()}%"
        digits = "".join(ch for ch in q if ch.isdigit())
        by_id = [User.public_id == int(digits)] if len(digits) == 9 else []
        query = query.where(
            or_(User.email.like(like), func.lower(User.name).like(like), User.username.like(like), *by_id)
        )
    if role:
        query = query.where(User.role == role)
    if age_group == "unknown":
        query = query.where(User.age_group.is_(None))
    elif age_group:
        query = query.where(User.age_group == age_group)
    if active is True:
        query = query.where(activity.c.last_active_at >= utcnow() - timedelta(days=7))
    elif active is False:
        query = query.where(activity.c.user_id.is_(None))
    return query


def _order(query: Select[Any], sort: str, activity: Any) -> Select[Any]:
    if sort == "oldest":
        return query.order_by(User.created_at.asc(), User.email)
    if sort == "name":
        return query.order_by(func.lower(User.name), User.email)
    if sort == "active":
        return query.order_by(
            activity.c.last_active_at.is_(None), activity.c.last_active_at.desc(), User.email
        )
    if sort == "xp":
        return query.order_by(func.coalesce(activity.c.xp, 0).desc(), User.created_at.desc())
    return query.order_by(User.created_at.desc(), User.email)


def _user_out(
    user: User, xp: int | None, events: int | None, last: datetime | None, plan: str | None
) -> dict[str, Any]:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "created_at": user.created_at,
        "username": user.username,
        "age_group": user.age_group,
        "onboarded": user.onboarded_at is not None,
        "google_linked": user.google_linked,
        "has_password": user.has_password,
        "xp": int(xp or 0),
        "events": int(events or 0),
        "last_active_at": last,
        "plan": plan,
        "public_id": user.public_id,
        "has_document": user.has_document,
        "suspended": user.suspended_at is not None,
        "country": user.country,
        "document_exempt": user.document_exempt,
        "document_waiver_pending": user.document_waiver_pending,
    }


@router.get("/users", response_model=AdminUsersPage)
async def list_users(
    session: SessionDep,
    _reader: UserReader,
    q: Annotated[str | None, Query(max_length=100)] = None,
    role: Role | None = None,
    age_group: Annotated[AgeGroup | Literal["unknown"] | None, Query()] = None,
    active: bool | None = None,
    sort: UserSort = "recent",
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> AdminUsersPage:
    """Todas as contas, com o uso de cada uma. `active`: usou nos últimos 7 dias (false: nunca usou)."""
    activity = _activity()
    query = _users_query(q, role, age_group, activity, active)
    total = await session.scalar(select(func.count()).select_from(query.subquery()))
    rows = (await session.execute(_order(query, sort, activity).limit(limit).offset(offset))).all()
    plans = await _valid_plans(session, [row[0].id for row in rows])
    return AdminUsersPage(
        items=[
            AdminUserOut.model_validate(_user_out(u, xp, n, last, plans.get(u.id))) for u, xp, n, last in rows
        ],
        total=int(total or 0),
    )


CSV_COLUMNS = (
    "nome",
    "email",
    "usuario",
    "perfil",
    "faixa_etaria",
    "cadastro",
    "onboarding",
    "google",
    "plano",
    "xp",
    "acoes",
    "ultima_atividade",
    "id_publico",
    "pais",
    "cpf_confirmado",
    "cpf_isento",
    "suspensa",
)


@router.get("/users/export.csv", response_class=Response)
async def export_users(request: Request, session: SessionDep, admin: RoleManager) -> Response:
    """
    Todas as contas numa planilha (CSV, separada por ponto e vírgula, para o Excel em português).
    Só administradores; cada exportação entra na auditoria (são dados pessoais — LGPD).
    """
    activity = _activity()
    rows = (
        await session.execute(_order(_users_query(None, None, None, activity, None), "oldest", activity))
    ).all()
    plans = await _valid_plans(session)
    buffer = io.StringIO()
    buffer.write("\ufeff")  # BOM: o Excel abre os acentos certos
    writer = csv.writer(buffer, delimiter=";")
    writer.writerow(CSV_COLUMNS)

    def when(value: datetime | None) -> str:
        return as_utc(value).astimezone(BRT).strftime("%Y-%m-%d %H:%M") if value else ""

    def safe(value: str | None) -> str:
        # Evita que uma célula vire fórmula no Excel (CSV injection).
        text = value or ""
        return f"'{text}" if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text

    for user, xp, events, last in rows:
        writer.writerow(
            (
                safe(user.name),
                user.email,
                safe(user.username),
                user.role,
                user.age_group or "",
                when(user.created_at),
                "sim" if user.onboarded_at else "não",
                "sim" if user.google_sub else "não",
                plans.get(user.id, "free"),
                int(xp or 0),
                int(events or 0),
                when(last),
                user.public_id,
                user.country or "",
                "sim" if user.document_digest else "não",
                "sim" if user.document_exempt else "não",
                "sim" if user.suspended_at else "não",
            )
        )
    catalog.audit(session, admin, "user.export", "users", "todas", {"rows": len(rows)})
    await session.commit()
    stamp = _brt_day(utcnow()).isoformat()
    return Response(
        content=buffer.getvalue().encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="kivo-contas-{stamp}.csv"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/users/{user_id}", response_model=AdminUserDetailOut)
async def read_user(
    user_id: uuid.UUID, request: Request, session: SessionDep, _reader: UserReader
) -> AdminUserDetailOut:
    """Uma conta: perfil do onboarding, consentimentos, progresso, plano e histórico administrativo."""
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Usuário não encontrado."})
    activity = _activity()
    row = (
        await session.execute(
            select(activity.c.xp, activity.c.events, activity.c.last_active_at).where(
                activity.c.user_id == user.id
            )
        )
    ).first()
    xp, events, last = row if row else (0, 0, None)
    plans = await _valid_plans(session, [user.id])
    summary = await build_summary(session, user.id, _brt_day(utcnow()))
    by_type = {
        str(kind): int(n)
        for kind, n in await session.execute(
            select(ProgressEvent.type, func.count())
            .where(ProgressEvent.user_id == user.id)
            .group_by(ProgressEvent.type)
        )
    }
    recent = await session.scalars(
        select(ProgressEvent)
        .where(ProgressEvent.user_id == user.id)
        .order_by(ProgressEvent.occurred_at.desc())
        .limit(30)
    )
    history = await session.scalars(
        select(AuditEntry)
        .where(AuditEntry.target_type == "user", AuditEntry.target_id == user.email)
        .order_by(AuditEntry.at.desc())
        .limit(50)
    )
    plan_detail = await billing.plan_of(session, user, request.app.state.settings)
    return AdminUserDetailOut.model_validate(
        {
            **_user_out(user, xp, events, last, plans.get(user.id)),
            "bio": user.bio,
            "profile": user.profile,
            "onboarded_at": user.onboarded_at,
            "terms_version": user.terms_version,
            "terms_accepted_at": user.terms_accepted_at,
            "guardian_consent_at": user.guardian_consent_at,
            "summary": summary.model_dump(mode="json"),
            "events_by_type": by_type,
            "recent_events": [
                AdminEventOut(type=e.type, ref_id=e.ref_id, occurred_at=e.occurred_at, xp=e.xp)
                for e in recent
            ],
            "plan_detail": plan_detail,
            "history": [AuditOut.model_validate(e) for e in history],
            "document_masked": user.document_masked,
            "document_added_at": user.document_added_at,
            "document_exempt_reason": user.document_exempt_reason,
            "document_waiver_requested_at": user.document_waiver_requested_at,
            "suspended_at": user.suspended_at,
            "suspended_reason": user.suspended_reason,
            "document_attempts": await _attempts(
                session,
                where=or_(DocumentAttempt.user_id == user.id, DocumentAttempt.owner_id == user.id),
                limit=50,
                offset=0,
            ),
        }
    )


@router.patch("/users/{user_id}", response_model=AdminUserOut)
async def change_role(
    user_id: uuid.UUID, body: RoleUpdateIn, session: SessionDep, admin: RoleManager
) -> AdminUserOut:
    if user_id == admin.id:
        # Evita alguém tirar o próprio acesso de administrador por engano.
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "Você não pode mudar o próprio perfil."}
        )
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Usuário não encontrado."})
    if user.role == "owner":
        # O dono é protegido: só o KIVO_OWNER_EMAIL define quem é, nunca o painel.
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "O dono não pode ser alterado pelo painel."}
        )
    previous = user.role
    if previous != body.role:
        user.role = body.role
        catalog.audit(session, admin, "user.role", "user", user.email, {"from": previous, "to": body.role})
        await session.commit()
    return AdminUserOut.model_validate(user)


# ── Gestão de acessos ao painel ───────────────────────────────────────


def _staff_out(user: User) -> AdminStaffOut:
    return AdminStaffOut.model_validate(
        {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "created_at": as_utc(user.created_at),
            "suspended": user.suspended_at is not None,
            "protected": user.role == "owner",
        }
    )


@router.get("/staff", response_model=list[AdminStaffOut])
async def list_staff(session: SessionDep, _admin: RoleManager) -> list[AdminStaffOut]:
    """Todas as contas com acesso ao painel (perfil da equipe), o dono em primeiro."""
    rows = await session.scalars(
        select(User).where(User.role.in_(STAFF_ROLES)).order_by(User.role != "owner", User.email)
    )
    return [_staff_out(user) for user in rows]


@router.post("/access", response_model=AdminStaffOut)
async def grant_access(body: AccessGrantIn, session: SessionDep, admin: RoleManager) -> AdminStaffOut:
    """
    Conceder, mudar ou remover (role=student) o acesso de uma conta pelo e-mail. O dono não
    entra aqui (é protegido), e ninguém muda o próprio perfil.
    """
    email = normalize_email(body.email)
    user = await session.scalar(select(User).where(User.email == email))
    if user is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            detail={"message": "Nenhuma conta com esse e-mail. Peça para a pessoa criar a conta antes."},
        )
    if user.id == admin.id:
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "Você não pode mudar o próprio perfil."}
        )
    if user.role == "owner":
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "O dono não pode ser alterado pelo painel."}
        )
    previous = user.role
    if previous != body.role:
        user.role = body.role
        catalog.audit(session, admin, "user.role", "user", user.email, {"from": previous, "to": body.role})
        await session.commit()
    return _staff_out(user)


# ── Segurança: contas duplicadas pelo CPF e suspensão ─────────────────


def _account(user: User | None) -> AttemptAccountOut | None:
    if user is None:
        return None
    return AttemptAccountOut(
        id=user.id,
        name=user.name,
        email=user.email,
        public_id=user.public_id,
        suspended=user.suspended_at is not None,
    )


async def _attempts(session: AsyncSession, where: Any, limit: int, offset: int) -> list[DocumentAttemptOut]:
    rows = list(
        await session.scalars(
            select(DocumentAttempt)
            .where(where)
            .order_by(DocumentAttempt.at.desc(), DocumentAttempt.id)
            .limit(limit)
            .offset(offset)
        )
    )
    ids = {r.user_id for r in rows} | {r.owner_id for r in rows if r.owner_id}
    people = {u.id: u for u in await session.scalars(select(User).where(User.id.in_(ids)))} if ids else {}
    digests = {r.digest for r in rows}
    tried: dict[str, int] = {}
    if digests:
        result = await session.execute(
            select(DocumentAttempt.digest, func.count(distinct(DocumentAttempt.user_id)))
            .where(DocumentAttempt.digest.in_(digests))
            .group_by(DocumentAttempt.digest)
        )
        tried = {str(digest): int(n) for digest, n in result.all()}
    return [
        DocumentAttemptOut(
            id=r.id,
            at=r.at,
            outcome=r.outcome,
            ip=r.ip,
            user=_account(people.get(r.user_id)),
            owner=_account(people.get(r.owner_id) if r.owner_id else None),
            accounts_tried=int(tried.get(r.digest, 1)),
        )
        for r in rows
    ]


@router.get("/identity/attempts", response_model=DocumentAttemptsPage)
async def list_document_attempts(
    session: SessionDep,
    _reader: UserReader,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> DocumentAttemptsPage:
    """
    Tentativas de usar um CPF que já está em outra conta (as mais novas primeiro): quem tentou,
    a conta dona do CPF e quantas contas já tentaram o mesmo CPF.
    """
    total = await session.scalar(select(func.count()).select_from(DocumentAttempt))
    items = await _attempts(session, where=true(), limit=limit, offset=offset)
    return DocumentAttemptsPage(items=items, total=int(total or 0))


def _waiver_pending() -> Any:
    """Contas com pedido de isenção do CPF em aberto (sem CPF e ainda não isentas)."""
    return and_(
        User.document_waiver_requested_at.is_not(None),
        User.document_exempt.is_(false()),
        User.document_digest.is_(None),
    )


@router.get("/identity/waivers", response_model=DocumentWaiversPage)
async def list_document_waivers(
    session: SessionDep,
    _reader: UserReader,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> DocumentWaiversPage:
    """
    Pedidos de isenção do CPF à espera da equipe (quem mora fora e não tem CPF), os mais novos
    primeiro. A equipe libera ou nega no detalhe da conta.
    """
    where = _waiver_pending()
    total = await session.scalar(select(func.count()).select_from(User).where(where))
    rows = await session.scalars(
        select(User)
        .where(where)
        .order_by(User.document_waiver_requested_at.desc(), User.id)
        .limit(limit)
        .offset(offset)
    )
    items = []
    for u in rows:
        requested = u.document_waiver_requested_at
        if requested is None:  # o filtro já garante, mas mantém o tipo não-nulo
            continue
        items.append(
            DocumentWaiverOut(
                id=u.id,
                name=u.name,
                email=u.email,
                public_id=u.public_id,
                age_group=u.age_group,
                country=u.country,
                requested_at=as_utc(requested),
            )
        )
    return DocumentWaiversPage(items=items, total=int(total or 0))


async def _target(session: AsyncSession, user_id: uuid.UUID, admin: User) -> User:
    if user_id == admin.id:
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "Você não pode fazer isso com a própria conta."}
        )
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Usuário não encontrado."})
    if user.role == "owner":
        # O dono é protegido: não se suspende nem se mexe no CPF dele pelo painel.
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail={"message": "O dono não pode ser alterado pelo painel."}
        )
    return user


@router.post("/users/{user_id}/suspend", response_model=AdminUserOut)
async def suspend_user(
    user_id: uuid.UUID, body: SuspendIn, session: SessionDep, admin: RoleManager
) -> AdminUserOut:
    """Suspender: a conta sai de todos os aparelhos, não entra mais e some para os amigos."""
    user = await _target(session, user_id, admin)
    user.suspended_at = utcnow()
    user.suspended_reason = body.reason.strip()
    await session.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    catalog.audit(session, admin, "user.suspend", "user", user.email, {"reason": user.suspended_reason})
    await session.commit()
    return AdminUserOut.model_validate(_user_out(user, None, None, None, None))


@router.post("/users/{user_id}/unsuspend", response_model=AdminUserOut)
async def unsuspend_user(user_id: uuid.UUID, session: SessionDep, admin: RoleManager) -> AdminUserOut:
    user = await _target(session, user_id, admin)
    if user.suspended_at is not None:
        user.suspended_at = None
        user.suspended_reason = None
        catalog.audit(session, admin, "user.unsuspend", "user", user.email)
        await session.commit()
    return AdminUserOut.model_validate(_user_out(user, None, None, None, None))


@router.delete("/users/{user_id}/document", response_model=AdminUserOut)
async def release_document(user_id: uuid.UUID, session: SessionDep, admin: RoleManager) -> AdminUserOut:
    """
    Liberar o CPF desta conta (ex.: alguém usou o CPF de outra pessoa e a dona pediu ajuda ao
    suporte). A conta volta a precisar informar um CPF.
    """
    user = await _target(session, user_id, admin)
    changed = False
    if user.document_digest is not None:
        hint = user.document_hint
        user.document_digest = None
        user.document_hint = None
        user.document_added_at = None
        catalog.audit(session, admin, "user.document.release", "user", user.email, {"hint": hint})
        changed = True
    if user.document_exempt:
        # Liberar o CPF também tira a isenção: a conta volta a precisar informar um CPF.
        user.document_exempt = False
        user.document_exempt_reason = None
        catalog.audit(session, admin, "user.document.waiver.revoke", "user", user.email)
        changed = True
    if changed:
        await session.commit()
    return AdminUserOut.model_validate(_user_out(user, None, None, None, None))


@router.post("/users/{user_id}/document/waiver/approve", response_model=AdminUserOut)
async def approve_document_waiver(
    user_id: uuid.UUID, session: SessionDep, admin: RoleManager
) -> AdminUserOut:
    """
    Aprovar a isenção do CPF (a pessoa mora fora e não tem CPF). A conta deixa de pedir o CPF.
    Vale mesmo sem um pedido em aberto (a equipe pode isentar à mão).
    """
    user = await _target(session, user_id, admin)
    if user.document_digest is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, detail={"message": "Esta conta já confirmou um CPF."})
    if not user.document_exempt:
        user.document_exempt = True
        user.document_exempt_reason = "manual"
        user.document_waiver_requested_at = None
        catalog.audit(
            session, admin, "user.document.waiver.approve", "user", user.email, {"country": user.country}
        )
        await session.commit()
    return AdminUserOut.model_validate(_user_out(user, None, None, None, None))


@router.post("/users/{user_id}/document/waiver/deny", response_model=AdminUserOut)
async def deny_document_waiver(user_id: uuid.UUID, session: SessionDep, admin: RoleManager) -> AdminUserOut:
    """
    Negar o pedido de isenção (ou revogar uma isenção manual): a conta volta a precisar do CPF.
    """
    user = await _target(session, user_id, admin)
    had_request = user.document_waiver_requested_at is not None
    was_exempt = user.document_exempt and user.document_exempt_reason == "manual"
    if had_request or was_exempt:
        user.document_waiver_requested_at = None
        if was_exempt:
            user.document_exempt = False
            user.document_exempt_reason = None
        catalog.audit(session, admin, "user.document.waiver.deny", "user", user.email)
        await session.commit()
    return AdminUserOut.model_validate(_user_out(user, None, None, None, None))


# ── Auditoria ───────────────────────────────────────────────────────


@router.get("/audit", response_model=AuditPage)
async def list_audit(
    session: SessionDep,
    _auditor: Auditor,
    action: Annotated[str | None, Query(max_length=48)] = None,
    actor: Annotated[str | None, Query(max_length=254)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> AuditPage:
    """`action`: começo da ação ("content.", "user.role"); `actor`: parte do e-mail de quem fez."""
    query = select(AuditEntry)
    if action:
        query = query.where(AuditEntry.action.startswith(action))
    if actor and actor.strip():
        query = query.where(AuditEntry.actor_email.like(f"%{actor.strip().lower()}%"))
    total = await session.scalar(select(func.count()).select_from(query.subquery()))
    rows = await session.scalars(
        query.order_by(AuditEntry.at.desc(), AuditEntry.id).limit(limit).offset(offset)
    )
    return AuditPage(items=[AuditOut.model_validate(e) for e in rows], total=int(total or 0))
