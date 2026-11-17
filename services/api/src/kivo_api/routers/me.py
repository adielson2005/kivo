"""
Conta de quem está logado: ver, editar, guardar o que o app usa (perfil, preferências,
biblioteca), consentimentos (LGPD), baixar os próprios dados e excluir a conta.
"""

from typing import Any

from fastapi import APIRouter, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from starlette.concurrency import run_in_threadpool

from ..db import utcnow
from ..deps import CurrentUser, LimiterDep, PasswordsDep, SessionDep, attempt_key, too_many_attempts
from ..legal import TERMS_VERSION
from ..models import ProgressEvent, RefreshToken
from ..schemas import (
    ConsentIn,
    DeleteAccountIn,
    Library,
    Preferences,
    ProfileIn,
    StudyProfile,
    UserOut,
    UserUpdateIn,
)
from ..validation import name_error
from .auth import google_identity

router = APIRouter(prefix="/me", tags=["perfil"])


@router.get("", response_model=UserOut)
async def read_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("", response_model=UserOut)
async def update_me(body: UserUpdateIn, user: CurrentUser, session: SessionDep) -> UserOut:
    if body.name is not None:
        if error := name_error(body.name):
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail={"message": "Confira os campos.", "errors": {"name": error}},
            )
        user.name = body.name.strip()
    if "age_group" in body.model_fields_set:
        user.age_group = body.age_group
    await session.commit()
    await session.refresh(user)
    return UserOut.model_validate(user)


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
    data: dict[str, Any] = {
        "formato": "kivo-lab/meus-dados@1",
        "gerado_em": utcnow().isoformat(),
        "conta": {
            k: out[k] for k in ("id", "name", "email", "role", "age_group", "created_at", "google_linked")
        },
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
    }
    return JSONResponse(
        data, headers={"Content-Disposition": 'attachment; filename="kivo-lab-meus-dados.json"'}
    )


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
        ok = body.password is not None and await run_in_threadpool(
            passwords.verify, user.password_hash, body.password
        )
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
    # Sessões e eventos saem junto (ON DELETE CASCADE).
    await session.delete(user)
    await session.commit()
    limiter.reset(key)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
