"""Perfil de quem está logado: ver, editar e excluir a conta."""

from fastapi import APIRouter, HTTPException, Request, Response, status
from starlette.concurrency import run_in_threadpool

from ..db import utcnow
from ..deps import CurrentUser, LimiterDep, PasswordsDep, SessionDep, attempt_key, too_many_attempts
from ..schemas import DeleteAccountIn, ProfileIn, StudyProfile, UserOut, UserUpdateIn
from ..validation import name_error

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
    user.profile = StudyProfile.model_validate(body.model_dump(exclude={"age_group"})).model_dump()
    user.age_group = body.age_group
    if user.onboarded_at is None:
        user.onboarded_at = utcnow()
    await session.commit()
    await session.refresh(user)
    return UserOut.model_validate(user)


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
    Pede a senha de novo: um token de acesso esquecido aberto não basta para apagar a conta.
    """
    key = attempt_key(user.email, request)
    if (wait := limiter.retry_after(key)) is not None:
        raise too_many_attempts(wait)
    if not await run_in_threadpool(passwords.verify, user.password_hash, body.password):
        limiter.fail(key)
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": "Senha incorreta."})
    # Sessões e eventos saem junto (ON DELETE CASCADE).
    await session.delete(user)
    await session.commit()
    limiter.reset(key)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
