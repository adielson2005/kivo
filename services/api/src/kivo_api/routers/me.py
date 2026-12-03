"""
Conta de quem está logado: ver, editar, guardar o que o app usa (perfil, preferências,
biblioteca), consentimentos (LGPD), baixar os próprios dados e excluir a conta.
"""

import base64
import uuid
from datetime import timedelta
from typing import Any

from fastapi import APIRouter, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from .. import avatar, documents
from ..billing.mercadopago import MercadoPago, MercadoPagoError
from ..catalog import audit
from ..db import utcnow
from ..deps import (
    CurrentUser,
    LimiterDep,
    PasswordsDep,
    SessionDep,
    SettingsDep,
    attempt_key,
    client_ip,
    too_many_attempts,
)
from ..legal import TERMS_VERSION
from ..models import (
    DocumentAttempt,
    Friendship,
    Payment,
    ProgressEvent,
    RefreshToken,
    Subscription,
    User,
    UserAvatar,
    UserBlock,
)
from ..ratelimit import LoginLimiter
from ..schemas import (
    AvatarIn,
    AvatarOut,
    ConsentIn,
    DeleteAccountIn,
    DocumentIn,
    Library,
    Preferences,
    ProfileIn,
    StudyProfile,
    UserOut,
    UserUpdateIn,
)
from ..validation import bio_error, name_error, normalize_username, username_error
from .auth import google_identity

router = APIRouter(prefix="/me", tags=["perfil"])


@router.get("", response_model=UserOut)
async def read_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


TAKEN = "Esse nome de usuário já está em uso. Escolha outro."
KIDS_NO_BIO = "Contas de crianças não têm o “Sobre você”."
KIDS_NO_PHOTO = "Contas de crianças usam o mascote como foto."


def invalid(errors: dict[str, str]) -> HTTPException:
    return HTTPException(
        status.HTTP_422_UNPROCESSABLE_CONTENT, detail={"message": "Confira os campos.", "errors": errors}
    )


async def forget_child_extras(user: User, session: SessionDep) -> None:
    """Crianças (até 12 anos): sem foto e sem "sobre você" (LGPD: só o necessário)."""
    user.bio = None
    if user.avatar_version is not None:
        if (row := await session.get(UserAvatar, user.id)) is not None:
            await session.delete(row)
        user.avatar_version = None


@router.patch("", response_model=UserOut)
async def update_me(body: UserUpdateIn, user: CurrentUser, session: SessionDep) -> UserOut:
    """Editar o perfil: nome, nome de usuário (@, único) e "sobre você". Só muda o que veio."""
    sent = body.model_fields_set
    errors: dict[str, str] = {}
    age_group = body.age_group if "age_group" in sent else user.age_group

    if body.name is not None and (error := name_error(body.name)):
        errors["name"] = error

    username: str | None = user.username
    if "username" in sent:
        username = normalize_username(body.username or "") or None
        if username is not None:
            if error := username_error(username):
                errors["username"] = error
            elif username != user.username:
                taken = await session.scalar(
                    select(User.id).where(User.username == username, User.id != user.id)
                )
                if taken is not None:
                    errors["username"] = TAKEN

    bio: str | None = user.bio
    if "bio" in sent:
        bio = (body.bio or "").strip() or None
        if bio is not None:
            if age_group == "kids":
                errors["bio"] = KIDS_NO_BIO
            elif error := bio_error(bio):
                errors["bio"] = error

    if errors:
        raise invalid(errors)
    if body.name is not None:
        user.name = body.name.strip()
    user.username = username
    user.bio = bio
    if "age_group" in sent:
        user.age_group = body.age_group
    if user.age_group == "kids":
        await forget_child_extras(user, session)
    try:
        await session.commit()
    except IntegrityError as error:
        # Duas pessoas pedindo o mesmo nome ao mesmo tempo: a restrição única do banco decide.
        await session.rollback()
        raise invalid({"username": TAKEN}) from error
    await session.refresh(user)
    return UserOut.model_validate(user)


KIDS_NO_DOCUMENT = "Contas de crianças não precisam de CPF."
DOCUMENT_SET = "O CPF desta conta já foi confirmado. Para trocar, fale com o suporte."
DOCUMENT_TAKEN = (
    "Este CPF já está em outra conta do Kivo Lab. Cada pessoa pode ter só uma conta. "
    "Se a outra conta não é sua, fale com o suporte."
)
DOCUMENT_LOCKED = (
    "Muitas tentativas com CPF de outras contas. Por segurança, esta conta não pode informar "
    "CPF por 24 horas. Se precisar de ajuda, fale com o suporte."
)


def document_taken() -> HTTPException:
    return HTTPException(
        status.HTTP_409_CONFLICT,
        detail={"code": "document_taken", "message": DOCUMENT_TAKEN, "errors": {"cpf": DOCUMENT_TAKEN}},
    )


@router.put("/document", response_model=UserOut)
async def save_document(
    body: DocumentIn, request: Request, user: CurrentUser, session: SessionDep, settings: SettingsDep
) -> UserOut:
    """
    Informar o CPF (uma vez, depois de criar a conta). Uma pessoa, uma conta: CPF que já está
    em outra conta é recusado e a tentativa fica registrada para a equipe (painel). Várias
    seguidas travam a conta que tenta por 24 h. O CPF não é guardado: só a impressão (HMAC).
    """
    if user.age_group == "kids":
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": KIDS_NO_DOCUMENT})
    if user.document_digest is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, detail={"message": DOCUMENT_SET})
    limiter: LoginLimiter = request.app.state.document_limiter
    key = str(user.id)
    if (wait := limiter.retry_after(key)) is not None:
        raise too_many_attempts(wait)

    valid = documents.cpf_error(body.cpf) is None
    fingerprint = documents.digest(settings, body.cpf) if valid else None
    owner = (
        await session.scalar(select(User.id).where(User.document_digest == fingerprint))
        if fingerprint
        else None
    )
    ip = client_ip(request)

    since = utcnow() - timedelta(hours=24)
    duplicates = await session.scalar(
        select(func.count())
        .select_from(DocumentAttempt)
        .where(
            DocumentAttempt.user_id == user.id,
            DocumentAttempt.outcome == "duplicate",
            DocumentAttempt.at >= since,
        )
    )
    if int(duplicates or 0) >= settings.document_duplicates_per_day:
        if fingerprint:
            session.add(
                DocumentAttempt(user_id=user.id, owner_id=owner, digest=fingerprint, outcome="locked", ip=ip)
            )
            await session.commit()
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS, detail={"code": "document_locked", "message": DOCUMENT_LOCKED}
        )

    if (error := documents.cpf_error(body.cpf)) is not None or fingerprint is None:
        limiter.fail(key)
        raise invalid({"cpf": error or "Esse CPF não é válido. Confira os números."})
    if owner is not None:
        limiter.fail(key)
        session.add(
            DocumentAttempt(user_id=user.id, owner_id=owner, digest=fingerprint, outcome="duplicate", ip=ip)
        )
        await session.commit()
        raise document_taken()

    user.document_digest = fingerprint
    user.document_hint = documents.hint(body.cpf)
    user.document_added_at = utcnow()
    try:
        await session.commit()
    except IntegrityError as error:
        # Duas contas com o mesmo CPF ao mesmo tempo: a restrição única do banco decide.
        await session.rollback()
        limiter.fail(key)
        owner = await session.scalar(select(User.id).where(User.document_digest == fingerprint))
        session.add(
            DocumentAttempt(user_id=user.id, owner_id=owner, digest=fingerprint, outcome="duplicate", ip=ip)
        )
        await session.commit()
        raise document_taken() from error
    await session.refresh(user)
    return UserOut.model_validate(user)


WAIVER_NOT_NEEDED = "Esta conta não precisa de CPF, então não há o que isentar."


@router.post("/document/waiver", response_model=UserOut)
async def request_document_waiver(user: CurrentUser, session: SessionDep) -> UserOut:
    """
    Pedir isenção do CPF: para quem mora fora e não tem CPF, mas o cadastro viu sinal de Brasil
    (ex.: o celular em português). Registra o pedido; a equipe libera à mão no painel. Até lá, o
    CPF continua sendo pedido. Pedir de novo não cria outro pedido (é idempotente).
    """
    if user.age_group == "kids":
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": KIDS_NO_DOCUMENT})
    if user.document_digest is not None or user.document_exempt:
        raise HTTPException(status.HTTP_409_CONFLICT, detail={"message": WAIVER_NOT_NEEDED})
    if user.document_waiver_requested_at is None:
        user.document_waiver_requested_at = utcnow()
        audit(session, user, "user.document.waiver.request", "user", user.email, {"country": user.country})
        await session.commit()
        await session.refresh(user)
    return UserOut.model_validate(user)


@router.put("/avatar", response_model=AvatarOut)
async def save_avatar(body: AvatarIn, user: CurrentUser, session: SessionDep) -> AvatarOut:
    """Foto do perfil: o servidor refaz a imagem (quadrada, 320 px, JPEG, sem metadados)."""
    if user.age_group == "kids":
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": KIDS_NO_PHOTO})
    try:
        data = await run_in_threadpool(lambda: avatar.process(avatar.decode(body.image)))
    except avatar.AvatarError as error:
        raise invalid({"image": str(error)}) from error
    row = await session.get(UserAvatar, user.id)
    if row is None:
        row = UserAvatar(user_id=user.id, content_type=avatar.CONTENT_TYPE, data=data, updated_at=utcnow())
        session.add(row)
    else:
        row.data = data
        row.content_type = avatar.CONTENT_TYPE
        row.updated_at = utcnow()
    version = uuid.uuid4().hex
    user.avatar_version = version
    await session.commit()
    return AvatarOut(avatar_version=version, image=data_url(avatar.CONTENT_TYPE, data))


@router.get("/avatar", responses={200: {"content": {"image/jpeg": {}}}, 404: {}})
async def read_avatar(user: CurrentUser, session: SessionDep) -> Response:
    row = await session.get(UserAvatar, user.id)
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail={"message": "Sem foto."})
    return Response(content=row.data, media_type=row.content_type)


@router.delete("/avatar", status_code=status.HTTP_204_NO_CONTENT)
async def delete_avatar(user: CurrentUser, session: SessionDep) -> Response:
    if (row := await session.get(UserAvatar, user.id)) is not None:
        await session.delete(row)
    user.avatar_version = None
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def data_url(content_type: str, data: bytes) -> str:
    return f"data:{content_type};base64,{base64.b64encode(data).decode('ascii')}"


@router.put("/profile", response_model=UserOut)
async def save_profile(body: ProfileIn, user: CurrentUser, session: SessionDep) -> UserOut:
    """
    Guarda as escolhas do onboarding (e as mudanças feitas depois no app). Substitui o
    perfil inteiro; a data do primeiro onboarding fica.
    """
    if body.age_group == "kids" and user.guardian_consent_at is None:
        if not body.guardian_consent:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail={
                    "message": "Falta a autorização do responsável.",
                    "errors": {
                        "guardian_consent": "Para crianças de até 12 anos, um responsável precisa autorizar."
                    },
                },
            )
        user.guardian_consent_at = utcnow()
    user.profile = StudyProfile.model_validate(
        body.model_dump(exclude={"age_group", "guardian_consent"})
    ).model_dump()
    user.age_group = body.age_group
    if user.age_group == "kids":
        await forget_child_extras(user, session)
    if user.onboarded_at is None:
        user.onboarded_at = utcnow()
    await session.commit()
    await session.refresh(user)
    return UserOut.model_validate(user)


@router.put("/preferences", status_code=status.HTTP_204_NO_CONTENT)
async def save_preferences(body: Preferences, user: CurrentUser, session: SessionDep) -> Response:
    """Ajustes do app (tema, leitura, voz…): os mesmos em qualquer aparelho."""
    user.preferences = body.model_dump()
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/library", status_code=status.HTTP_204_NO_CONTENT)
async def save_library(body: Library, user: CurrentUser, session: SessionDep) -> Response:
    """Favoritos e termos consultados (substitui a lista inteira)."""
    user.library = body.model_dump()
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/consent", response_model=UserOut)
async def accept_terms(body: ConsentIn, user: CurrentUser, session: SessionDep) -> UserOut:
    """Aceitar a versão atual dos Termos de Uso e da Política de Privacidade."""
    if body.terms_version != TERMS_VERSION:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"message": "Os termos mudaram. Leia a versão nova e aceite de novo."},
        )
    user.terms_version = TERMS_VERSION
    user.terms_accepted_at = utcnow()
    await session.commit()
    await session.refresh(user)
    return UserOut.model_validate(user)


@router.get("/export")
async def export_my_data(user: CurrentUser, session: SessionDep) -> JSONResponse:
    """
    Todos os dados desta conta, num arquivo (LGPD, art. 18: acesso e portabilidade).
    A senha não vai: o servidor só guarda o hash dela, que não serve para nada fora daqui.
    """
    events = await session.scalars(
        select(ProgressEvent).where(ProgressEvent.user_id == user.id).order_by(ProgressEvent.occurred_at)
    )
    sessions = await session.scalars(
        select(RefreshToken)
        .where(
            RefreshToken.user_id == user.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.used_at.is_(None),
        )
        .order_by(RefreshToken.created_at)
    )
    out = UserOut.model_validate(user).model_dump(mode="json")
    photo = await session.get(UserAvatar, user.id)
    data: dict[str, Any] = {
        "formato": "kivo-lab/meus-dados@1",
        "gerado_em": utcnow().isoformat(),
        "conta": {
            k: out[k]
            for k in (
                "id",
                "name",
                "username",
                "bio",
                "email",
                "role",
                "age_group",
                "created_at",
                "google_linked",
                "public_id",
                "document_masked",
            )
        },
        "foto": data_url(photo.content_type, photo.data) if photo is not None else None,
        "amigos": await friends_export(session, user),
        "consentimentos": {
            "termos_versao": user.terms_version,
            "termos_aceitos_em": out["terms_accepted_at"],
            "responsavel_autorizou_em": out["guardian_consent_at"],
        },
        "perfil_de_estudo": out["profile"],
        "onboarding_concluido_em": out["onboarded_at"],
        "preferencias": out["preferences"],
        "biblioteca": out["library"],
        "progresso": [
            {
                "id": str(e.client_event_id),
                "tipo": e.type,
                "item": e.ref_id,
                "quando": e.occurred_at.isoformat(),
                "xp": e.xp,
                "detalhes": e.data,
            }
            for e in events
        ],
        "sessoes_abertas": [
            {"inicio": t.created_at.isoformat(), "expira": t.expires_at.isoformat()} for t in sessions
        ],
        # Pagamentos: só o que guardamos (nada de cartão; isso fica com o Mercado Pago).
        "assinaturas": [
            {
                "plano": s.plan_id,
                "tipo": s.mode,
                "situacao": s.status,
                "valida_ate": s.current_period_end.isoformat() if s.current_period_end else None,
                "cancelada_em": s.canceled_at.isoformat() if s.canceled_at else None,
            }
            for s in await session.scalars(select(Subscription).where(Subscription.user_id == user.id))
        ],
        "pagamentos": [
            {
                "valor_centavos": p.amount_cents,
                "situacao": p.status,
                "forma": p.method,
                "quando": p.created_at.isoformat(),
            }
            for p in await session.scalars(select(Payment).where(Payment.user_id == user.id))
        ],
    }
    return JSONResponse(
        data, headers={"Content-Disposition": 'attachment; filename="kivo-lab-meus-dados.json"'}
    )


async def friends_export(session: SessionDep, user: User) -> dict[str, Any]:
    """Amizades, pedidos e bloqueios desta conta (das outras pessoas, só nome, @ e ID público)."""
    rows = list(
        await session.scalars(
            select(Friendship).where(or_(Friendship.user_low == user.id, Friendship.user_high == user.id))
        )
    )
    other_ids = [r.user_high if r.user_low == user.id else r.user_low for r in rows]
    blocks = list(await session.scalars(select(UserBlock).where(UserBlock.blocker_id == user.id)))
    ids = set(other_ids) | {b.blocked_id for b in blocks}
    people = {u.id: u for u in await session.scalars(select(User).where(User.id.in_(ids)))} if ids else {}

    def who(user_id: uuid.UUID) -> dict[str, Any]:
        person = people.get(user_id)
        return (
            {"id_publico": person.public_id, "nome": person.name, "usuario": person.username}
            if person
            else {}
        )

    out: dict[str, Any] = {"amigos": [], "pedidos_recebidos": [], "pedidos_enviados": [], "bloqueados": []}
    for row, other in zip(rows, other_ids, strict=True):
        if row.status == "accepted":
            out["amigos"].append({**who(other), "desde": (row.accepted_at or row.created_at).isoformat()})
        elif row.requester_id == user.id:
            out["pedidos_enviados"].append({**who(other), "em": row.created_at.isoformat()})
        else:
            out["pedidos_recebidos"].append({**who(other), "em": row.created_at.isoformat()})
    out["bloqueados"] = [{**who(b.blocked_id), "desde": b.created_at.isoformat()} for b in blocks]
    return out


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_me(
    body: DeleteAccountIn,
    request: Request,
    user: CurrentUser,
    session: SessionDep,
    passwords: PasswordsDep,
    limiter: LimiterDep,
) -> Response:
    """
    Exclui a conta, as sessões e todo o progresso, sem volta (LGPD; as lojas também exigem).
    Pede a senha de novo — ou, em conta que entra só com Google, entrar com o Google de novo:
    um token de acesso esquecido aberto não basta para apagar a conta.
    """
    key = attempt_key(user.email, request)
    if (wait := limiter.retry_after(key)) is not None:
        raise too_many_attempts(wait)
    if user.password_hash is not None:
        ok = body.password is not None and await passwords.averify(user.password_hash, body.password)
        if not ok:
            limiter.fail(key)
            raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": "Senha incorreta."})
    else:
        if not body.google_id_token:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, detail={"message": "Entre com o Google de novo para confirmar."}
            )
        identity = await google_identity(request, body.google_id_token)
        if identity.sub != user.google_sub:
            limiter.fail(key)
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, detail={"message": "Use a mesma conta Google desta conta."}
            )
    # Assinatura mensal ativa: cancela no Mercado Pago ANTES de apagar a conta (senão a cobrança
    # continuaria sem conta para usar). Se o Mercado Pago não responder, a conta fica: tente de novo.
    recurring = (
        await session.scalars(
            select(Subscription).where(
                Subscription.user_id == user.id,
                Subscription.mode == "recurring",
                Subscription.status.in_(("active", "past_due", "pending")),
                Subscription.provider_ref.is_not(None),
            )
        )
    ).all()
    mp: MercadoPago | None = request.app.state.mercadopago
    for sub in recurring:
        try:
            if mp is None:
                raise MercadoPagoError(0, "sem credenciais")
            await mp.cancel_preapproval(str(sub.provider_ref))
        except MercadoPagoError as error:
            raise HTTPException(
                status.HTTP_502_BAD_GATEWAY,
                detail={
                    "message": "Não deu para cancelar sua assinatura no Mercado Pago agora. "
                    "Nada foi apagado: tente de novo em instantes."
                },
            ) from error
    # Sessões, eventos, assinaturas e família saem junto (ON DELETE CASCADE).
    await session.delete(user)
    await session.commit()
    limiter.reset(key)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
