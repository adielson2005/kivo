"""Contas: criar, entrar, renovar a sessão e sair."""

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from ..db import utcnow
from ..deps import (
    LimiterDep,
    PasswordsDep,
    SessionDep,
    SettingsDep,
    attempt_key,
    client_ip,
    too_many_attempts,
    unauthorized,
)
from ..legal import TERMS_VERSION
from ..models import User
from ..ratelimit import LoginLimiter
from ..schemas import AuthOut, RefreshIn, SignInIn, SignUpIn, TokenPair, UserOut
from ..sessions import RefreshError, issue_tokens, revoke, rotate
from ..validation import normalize_email, validate_signup

router = APIRouter(prefix="/auth", tags=["contas"])

TERMS_REQUIRED = "Para criar a conta, marque que leu e aceita os Termos de Uso e a Política de Privacidade."
GUARDIAN_REQUIRED = "Para crianças de até 12 anos, um responsável precisa autorizar o cadastro."


EMAIL_TAKEN = {
    "message": "Este e-mail já tem conta.",
    "errors": {"email": "Este e-mail já tem conta. Que tal entrar?"},
}


@router.post("/signup", status_code=status.HTTP_201_CREATED, response_model=AuthOut)
async def signup(
    body: SignUpIn, request: Request, session: SessionDep, settings: SettingsDep, passwords: PasswordsDep
) -> AuthOut:
    # Cada cadastro custa um Argon2 (pesado de propósito): limite por IP antes de qualquer coisa.
    signups: LoginLimiter = request.app.state.signup_limiter
    ip = client_ip(request)
    if (wait := signups.retry_after(ip)) is not None:
        raise too_many_attempts(wait)
    signups.fail(ip)
    errors = validate_signup(body.name, body.email, body.password)
    # LGPD: sem aceitar os Termos e a Política (na versão atual), não há cadastro.
    if not body.accept_terms or body.terms_version != TERMS_VERSION:
        errors["terms"] = TERMS_REQUIRED
    if body.age_group == "kids" and not body.guardian_consent:
        errors["guardian_consent"] = GUARDIAN_REQUIRED
    if errors:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, detail={"message": "Confira os campos.", "errors": errors}
        )
    email = normalize_email(body.email)
    if await session.scalar(select(User.id).where(User.email == email)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN)

    # Argon2id é pesado de propósito: roda fora do laço de eventos para não travar a API.
    password_hash = await run_in_threadpool(passwords.hash, body.password)
    user = User(email=email, name=body.name.strip(), password_hash=password_hash, age_group=body.age_group)
    now = utcnow()
    user.terms_version = TERMS_VERSION
    user.terms_accepted_at = now
    if body.guardian_consent:
        user.guardian_consent_at = now
    if body.profile is not None:
        user.profile = body.profile.model_dump()
        user.onboarded_at = now
    if body.preferences is not None:
        user.preferences = body.preferences.model_dump()
    if body.library is not None:
        user.library = body.library.model_dump()
    session.add(user)
    try:
        await session.flush()
        tokens = await issue_tokens(session, user, settings)
        await session.commit()
    except IntegrityError:
        # Duas criações simultâneas com o mesmo e-mail: só uma ganha.
        await session.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN) from None
    await session.refresh(user)
    return AuthOut(user=UserOut.model_validate(user), tokens=tokens)


@router.post("/login", response_model=AuthOut)
async def login(
    body: SignInIn,
    request: Request,
    session: SessionDep,
    settings: SettingsDep,
    passwords: PasswordsDep,
    limiter: LimiterDep,
) -> AuthOut:
    email = normalize_email(body.email)
    key = attempt_key(email, request)
    # Três travas: e-mail+IP (a de sempre), só o e-mail (quem troca de IP) e só o IP (quem troca de e-mail).
    by_email: LoginLimiter = request.app.state.login_email_limiter
    by_ip: LoginLimiter = request.app.state.login_ip_limiter
    ip = client_ip(request)
    waits = [w for w in (limiter.retry_after(key), by_email.retry_after(email), by_ip.retry_after(ip)) if w]
    if waits:
        raise too_many_attempts(max(waits))

    user = await session.scalar(select(User).where(User.email == email))
    if user is None:
        # Mesmo custo de uma senha errada: não revela quais e-mails têm conta.
        await run_in_threadpool(passwords.verify_dummy, body.password)
        ok = False
    else:
        ok = await run_in_threadpool(passwords.verify, user.password_hash, body.password)
    if not ok or user is None:
        limiter.fail(key)
        by_email.fail(email)
        by_ip.fail(ip)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail={"message": "E-mail ou senha incorretos."})

    limiter.reset(key)
    by_email.reset(email)
    if passwords.needs_rehash(user.password_hash):
        # Parâmetros do Argon2 mudaram: atualiza o hash agora que temos a senha certa.
        user.password_hash = await run_in_threadpool(passwords.hash, body.password)
    tokens = await issue_tokens(session, user, settings)
    await session.commit()
    return AuthOut(user=UserOut.model_validate(user), tokens=tokens)


@router.post("/refresh", response_model=TokenPair)
async def refresh(body: RefreshIn, session: SessionDep, settings: SettingsDep) -> TokenPair:
    try:
        _, pair = await rotate(session, body.refresh_token, settings)
    except RefreshError:
        raise unauthorized("Sessão expirada. Entre de novo.") from None
    return pair


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(body: RefreshIn, session: SessionDep) -> Response:
    await revoke(session, body.refresh_token)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
