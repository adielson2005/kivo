"""
Painel administrativo: conteúdo com revisão, usuários e perfis, auditoria e números gerais.
Cada rota confere a permissão do perfil (permissions.py) — esconder um botão no painel não basta.
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from .. import catalog
from ..catalog import CatalogError
from ..deps import SessionDep, require
from ..models import AuditEntry, ContentItem, ProgressEvent, User
from ..permissions import Perm
from ..schemas import (
    AdminStatsOut,
    AdminUserOut,
    AdminUsersPage,
    ApproveIn,
    AuditOut,
    AuditPage,
    ContentCreateIn,
    ContentKind,
    ContentOut,
    ContentPage,
    ContentStatus,
    ContentUpdateIn,
    ReviewNoteIn,
    Role,
    RoleUpdateIn,
)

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


@router.get("/stats", response_model=AdminStatsOut)
async def stats(session: SessionDep, _staff: Staff) -> AdminStatsOut:
    users = await session.scalar(select(func.count()).select_from(User))
    events = await session.scalar(select(func.count()).select_from(ProgressEvent))
    return AdminStatsOut(
        users=int(users or 0), events=int(events or 0), content=await catalog.counts_by_status(session)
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
        item = await catalog.create_item(session, user, body.kind, body.ref, body.title, body.data)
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
        await catalog.update_item(session, user, item, body.title, body.data, body.version)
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


@router.get("/users", response_model=AdminUsersPage)
async def list_users(
    session: SessionDep,
    _reader: UserReader,
    q: Annotated[str | None, Query(max_length=100)] = None,
    role: Role | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> AdminUsersPage:
    query = select(User)
    if q:
        like = f"%{q.strip().lower()}%"
        query = query.where(or_(User.email.like(like), func.lower(User.name).like(like)))
    if role:
        query = query.where(User.role == role)
    total = await session.scalar(select(func.count()).select_from(query.subquery()))
    rows = await session.scalars(
        query.order_by(User.created_at.desc(), User.email).limit(limit).offset(offset)
    )
    return AdminUsersPage(items=[AdminUserOut.model_validate(u) for u in rows], total=int(total or 0))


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
    previous = user.role
    if previous != body.role:
        user.role = body.role
        catalog.audit(session, admin, "user.role", "user", user.email, {"from": previous, "to": body.role})
        await session.commit()
    return AdminUserOut.model_validate(user)


# ── Auditoria ───────────────────────────────────────────────────────


@router.get("/audit", response_model=AuditPage)
async def list_audit(
    session: SessionDep,
    _auditor: Auditor,
    action: Annotated[str | None, Query(max_length=48)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> AuditPage:
    query = select(AuditEntry)
    if action:
        query = query.where(AuditEntry.action.startswith(action))
    total = await session.scalar(select(func.count()).select_from(query.subquery()))
    rows = await session.scalars(
        query.order_by(AuditEntry.at.desc(), AuditEntry.id).limit(limit).offset(offset)
    )
    return AuditPage(items=[AuditOut.model_validate(e) for e in rows], total=int(total or 0))
