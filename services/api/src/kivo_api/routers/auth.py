"""Contas: criar, entrar, renovar a sessão e sair."""

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from .. import geo
from ..captcha import check_captcha
from ..db import utcnow
from ..deps import (
    LimiterDep,
    PasswordsDep,
    SessionDep,
    SettingsDep,
    attempt_key,
    client_ip,
    suspended,
    too_many_attempts,
)
from ..google import GoogleIdentity, GoogleTokenError, GoogleVerifier
from ..legal import TERMS_VERSION
from ..models import User, new_public_id
from ..ratelimit import LoginLimiter
from ..schemas import AuthOut, GoogleSignInIn, RefreshIn, SignInIn, SignUpIn, TokenPair, UserOut
from ..sessions import RefreshError, issue_tokens, revoke, rotate
from ..validation import name_error, normalize_email, validate_signup
from ..webcookie import forget, forget_header, hand_over, refresh_token_of

router = APIRouter(prefix="/auth", tags=["contas"])

TERMS_REQUIRED = "Para criar a conta, marque que leu e aceita os Termos de Uso e a Política de Privacidade."
GUARDIAN_REQUIRED = "Para crianças de até 12 anos, um responsável precisa autorizar o cadastro."


EMAIL_TAKEN = {
    "message": "Este e-mail já tem conta.",
    "errors": {"email": "Este e-mail já tem conta. Que tal entrar?"},
}


async def free_public_id(session: SessionDep) -> int:
    """Um ID público que ninguém usa (9 dígitos aleatórios: repetir é raríssimo, mas conferimos)."""
    while True:
        value = new_public_id()
        if await session.scalar(select(User.id).where(User.public_id == value)) is None:
            return value


@router.post("/signup", status_code=status.HTTP_201_CREATED, response_model=AuthOut)
async def signup(
    body: SignUpIn,
    request: Request,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
    passwords: PasswordsDep,
) -> AuthOut:
    # Cada cadastro custa um Argon2 (pesado de propósito): limite por IP antes de qualquer coisa.
    signups: LoginLimiter = request.app.state.signup_limiter
    ip = client_ip(request)
    if (wait := signups.retry_after(ip)) is not None:
        raise too_many_attempts(wait)
    # Vários cadastros seguidos do mesmo IP: o próximo pede captcha (antes de contar e de gastar
    # o Argon2).
    await check_captcha(
        request, body.captcha_token, suspicious=signups.count(ip) >= settings.captcha_after_signups_per_ip
    )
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
    password_hash = await passwords.ahash(body.password)
    user = User(email=email, name=body.name.strip(), password_hash=password_hash, age_group=body.age_group)
    user.public_id = await free_public_id(session)
    classify_country(user, request, body.timezone, body.locale)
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
    return AuthOut(user=UserOut.model_validate(user), tokens=hand_over(request, response, tokens, settings))


@router.post("/login", response_model=AuthOut)
async def login(
    body: SignInIn,
    request: Request,
    response: Response,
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
    # Senhas erradas seguidas (neste e-mail, de qualquer IP, ou neste IP, para qualquer e-mail):
    # antes de conferir mais uma, o captcha.
    suspicious = (
        by_email.count(email) >= settings.captcha_after_email_failures
        or by_ip.count(ip) >= settings.captcha_after_ip_failures
    )
    await check_captcha(request, body.captcha_token, suspicious=suspicious)

    user = await session.scalar(select(User).where(User.email == email))
    if user is None or user.password_hash is None:
        # Mesmo custo de uma senha errada: não revela quais e-mails têm conta (nem quais
        # entram só com Google).
        await passwords.averify_dummy(body.password)
        ok = False
    else:
        ok = await passwords.averify(user.password_hash, body.password)
    if not ok or user is None:
        limiter.fail(key)
        by_email.fail(email)
        by_ip.fail(ip)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail={"message": "E-mail ou senha incorretos."})

    limiter.reset(key)
    by_email.reset(email)
    # Suspensa: só diz depois da senha certa (não revela quais contas existem).
    if user.suspended_at is not None:
        raise suspended()
    if user.password_hash and passwords.needs_rehash(user.password_hash):
        # Parâmetros do Argon2 mudaram: atualiza o hash agora que temos a senha certa.
        user.password_hash = await passwords.ahash(body.password)
    tokens = await issue_tokens(session, user, settings)
    await session.commit()
    return AuthOut(user=UserOut.model_validate(user), tokens=hand_over(request, response, tokens, settings))


GOOGLE_OFF = {"message": "Entrar com Google não está disponível neste servidor."}
GOOGLE_INVALID = {"message": "Não deu para confirmar sua conta Google. Tente de novo."}


async def google_identity(request: Request, id_token: str) -> GoogleIdentity:
    """Confere o ID token com o Google (a primeira vez baixa as chaves públicas)."""
    verifier: GoogleVerifier | None = request.app.state.google_verifier
    if verifier is None:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail=GOOGLE_OFF)
    try:
        return await run_in_threadpool(verifier, id_token)
    except GoogleTokenError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail=GOOGLE_INVALID) from None


@router.post("/google", response_model=AuthOut)
async def google(
    body: GoogleSignInIn, request: Request, response: Response, session: SessionDep, settings: SettingsDep
) -> AuthOut:
    """
    Entrar (ou criar a conta) com Google.

    - Conta já ligada a este Google: entra.
    - E-mail já tem conta (com senha): o Google confirmou que o e-mail é da pessoa, então liga
      o Google a essa conta e entra.
    - Conta nova: as mesmas exigências do cadastro com senha (aceite dos Termos e, para
      crianças, o responsável). Sem o aceite, responde 409 com `code: "signup_required"`, o e-mail e o nome
      do Google, e o app pede o que falta e manda de novo (o mesmo token vale por 1 hora).
    """
    by_ip: LoginLimiter = request.app.state.login_ip_limiter
    ip = client_ip(request)
    if (wait := by_ip.retry_after(ip)) is not None:
        raise too_many_attempts(wait)
    try:
        identity = await google_identity(request, body.id_token)
    except HTTPException as error:
        if error.status_code == status.HTTP_401_UNAUTHORIZED:
            by_ip.fail(ip)
        raise
    email = normalize_email(identity.email)

    user = await session.scalar(select(User).where(User.google_sub == identity.sub))
    if user is None:
        user = await session.scalar(select(User).where(User.email == email))
        if user is not None:
            if user.google_sub is not None:
                # O e-mail é de outra conta Google já ligada: não troca a ligação em silêncio.
                raise HTTPException(status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN)
            user.google_sub = identity.sub

    if user is None:
        user = await _google_signup(body, request, identity, email)
        user.public_id = await free_public_id(session)
        session.add(user)
    elif user.suspended_at is not None:
        raise suspended()

    try:
        await session.flush()
        tokens = await issue_tokens(session, user, settings)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, detail=EMAIL_TAKEN) from None
    await session.refresh(user)
    return AuthOut(user=UserOut.model_validate(user), tokens=hand_over(request, response, tokens, settings))


def classify_country(user: User, request: Request, timezone: str | None, locale: str | None) -> None:
    """
    No cadastro, decide de onde a pessoa é (geo.py) e grava o país. Quem é de fora, sem nenhum
    sinal de Brasil, já nasce dispensado do CPF; o resto informa o CPF como antes. Decidido uma
    vez, no cadastro: depois não muda sozinho (a equipe libera à mão quem mora fora sem CPF).
    """
    user.country = geo.country_guess(request, timezone, locale)
    if geo.can_exempt(request, timezone, locale):
        user.document_exempt = True
        user.document_exempt_reason = "geo"


async def _google_signup(
    body: GoogleSignInIn, request: Request, identity: GoogleIdentity, email: str
) -> User:
    """Conta nova pelo Google: as mesmas exigências do cadastro com senha (LGPD)."""
    suggested = (identity.name or "").strip()[:24]
    if not body.accept_terms:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={
                "code": "signup_required",
                "message": "Falta pouco para criar sua conta.",
                "email": email,
                "name": suggested,
            },
        )
    signups: LoginLimiter = request.app.state.signup_limiter
    ip = client_ip(request)
    if (wait := signups.retry_after(ip)) is not None:
        raise too_many_attempts(wait)
    signups.fail(ip)

    name = (body.name or suggested).strip()
    errors: dict[str, str] = {}
    if msg := name_error(name):
        errors["name"] = msg
    if body.terms_version != TERMS_VERSION:
        errors["terms"] = TERMS_REQUIRED
    if body.age_group == "kids" and not body.guardian_consent:
        errors["guardian_consent"] = GUARDIAN_REQUIRED
    if errors:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, detail={"message": "Confira os campos.", "errors": errors}
        )

    now = utcnow()
    user = User(email=email, name=name, password_hash=None, google_sub=identity.sub, age_group=body.age_group)
    classify_country(user, request, body.timezone, body.locale)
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
    return user


@router.post("/refresh", response_model=TokenPair)
async def refresh(
    request: Request,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
    body: RefreshIn | None = None,
) -> TokenPair:
    """
    Troca o token de renovação por um par novo (o antigo deixa de valer). O app web manda o
    corpo vazio e o cabeçalho `X-Kivo-Client: web`: o token vem do cookie HttpOnly (webcookie.py).
    """
    raw = refresh_token_of(request, body.refresh_token if body else None, settings)
    expired = HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        detail={"message": "Sessão expirada. Entre de novo."},
        headers={"WWW-Authenticate": "Bearer", **forget_header(settings)},
    )
    if raw is None:
        raise expired
    try:
        user, pair = await rotate(session, raw, settings)
    except RefreshError:
        raise expired from None
    if user.suspended_at is not None:
        # A sessão recém-renovada também não vale: suspensa, sai de todos os aparelhos.
        await revoke(session, pair.refresh_token)
        error = suspended()
        error.headers = forget_header(settings)
        raise error
    return hand_over(request, response, pair, settings)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    request: Request, session: SessionDep, settings: SettingsDep, body: RefreshIn | None = None
) -> Response:
    raw = refresh_token_of(request, body.refresh_token if body else None, settings)
    if raw is not None:
        await revoke(session, raw)
    out = Response(status_code=status.HTTP_204_NO_CONTENT)
    forget(out, settings)
    return out
