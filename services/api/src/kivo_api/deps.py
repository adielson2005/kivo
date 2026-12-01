"""Dependências comuns: configuração, usuário autenticado e permissões (RBAC)."""

import uuid
from collections.abc import Awaitable, Callable
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from .config import Settings
from .db import get_session
from .models import User
from .permissions import Perm, can
from .ratelimit import LoginLimiter
from .security import Passwords, decode_access_token
from .shield import ip_from
from .validation import normalize_email

bearer = HTTPBearer(auto_error=False)


def get_app_settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    return settings


def get_passwords(request: Request) -> Passwords:
    passwords: Passwords = request.app.state.passwords
    return passwords


def get_login_limiter(request: Request) -> LoginLimiter:
    limiter: LoginLimiter = request.app.state.login_limiter
    return limiter


SessionDep = Annotated[AsyncSession, Depends(get_session)]
SettingsDep = Annotated[Settings, Depends(get_app_settings)]
PasswordsDep = Annotated[Passwords, Depends(get_passwords)]
LimiterDep = Annotated[LoginLimiter, Depends(get_login_limiter)]


def client_ip(request: Request) -> str:
    """
    IP de quem chama. Atrás do proxy do provedor, é o que o último proxy de confiança anotou
    no X-Forwarded-For — contado da direita, porque os primeiros quem chama inventa à vontade.
    """
    hops: int = request.app.state.settings.trusted_proxy_hops
    peer = request.client.host if request.client else None
    return ip_from(hops, peer, request.headers.get("x-forwarded-for", ""))


def attempt_key(email: str, request: Request) -> str:
    """Chave do limite de tentativas de senha: e-mail + IP de quem tenta."""
    return f"{normalize_email(email)}|{client_ip(request)}"


def too_many_attempts(wait_seconds: int) -> HTTPException:
    minutes = max(1, round(wait_seconds / 60))
    return HTTPException(
        status.HTTP_429_TOO_MANY_REQUESTS,
        detail={"message": f"Muitas tentativas. Tente de novo em {minutes} min."},
        headers={"Retry-After": str(wait_seconds)},
    )


def unauthorized(message: str = "Faça login para continuar.") -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED, detail={"message": message}, headers={"WWW-Authenticate": "Bearer"}
    )


SUSPENDED = {
    "code": "account_suspended",
    "message": "Esta conta foi suspensa pela equipe do Kivo Lab. Fale com o suporte.",
}


def suspended() -> HTTPException:
    return HTTPException(status.HTTP_403_FORBIDDEN, detail=SUSPENDED)


async def current_user(
    session: SessionDep,
    settings: SettingsDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> User:
    if credentials is None:
        raise unauthorized()
    try:
        claims = decode_access_token(credentials.credentials, settings)
        user_id = uuid.UUID(str(claims["sub"]))
    except (jwt.PyJWTError, ValueError, KeyError):
        raise unauthorized("Sessão inválida ou expirada. Entre de novo.") from None
    user = await session.get(User, user_id)
    if user is None:
        raise unauthorized("Sessão inválida ou expirada. Entre de novo.")
    if user.suspended_at is not None:
        raise suspended()
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def forbidden() -> HTTPException:
    return HTTPException(status.HTTP_403_FORBIDDEN, detail={"message": "Você não tem permissão para isso."})


def require_roles(*roles: str) -> Callable[[User], Awaitable[User]]:
    """Exige um dos papéis. Ex.: `Depends(require_roles("admin"))`."""

    async def check(user: CurrentUser) -> User:
        if user.role not in roles:
            raise forbidden()
        return user

    return check


def require(perm: Perm) -> Callable[[User], Awaitable[User]]:
    """Exige uma permissão do perfil (permissions.py). Ex.: `Depends(require(Perm.CONTENT_EDIT))`."""

    async def check(user: CurrentUser) -> User:
        if not can(user.role, perm):
            raise forbidden()
        return user

    return check
