"""
Senhas (Argon2id) e tokens.

- Acesso: JWT HS256 de vida curta (15 min), com `sub` (id do usuário), `role` e `jti`.
- Renovação: token opaco aleatório (não é JWT), guardado só como hash SHA-256.
  Cada uso gera um novo (rotação); reusar um token já usado revoga a sessão inteira.
"""

import asyncio
import hashlib
import secrets
import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from starlette.concurrency import run_in_threadpool

from .config import Settings

ACCESS_TOKEN_TYPE = "access"  # noqa: S105 — tipo de token, não é segredo


class ServerBusy(Exception):
    """Fila cheia (ex.: senhas demais sendo conferidas ao mesmo tempo): a API responde 503."""


class Passwords:
    """
    Argon2id. Use os métodos `a…` nas rotas: rodam fora do laço de eventos e passam por uma
    fila com poucos lugares (`max_concurrent_password_hashes`). Cada senha conferida ocupa
    64 MiB de memória por alguns décimos de segundo; sem a fila, uma enxurrada de logins
    (de muitos IPs ao mesmo tempo) derrubaria o servidor por falta de memória.
    """

    def __init__(self, settings: Settings) -> None:
        self._slots = asyncio.Semaphore(settings.max_concurrent_password_hashes)
        self._queue_seconds = settings.password_queue_seconds
        self._hasher = PasswordHasher(
            time_cost=settings.argon2_time_cost,
            memory_cost=settings.argon2_memory_kib,
            parallelism=settings.argon2_parallelism,
        )
        # Hash "falso" para quando o e-mail não existe: o tempo de resposta fica igual
        # ao de uma senha errada, e ninguém descobre quais e-mails têm conta.
        self._dummy = self._hasher.hash(secrets.token_urlsafe(16))

    def hash(self, password: str) -> str:
        return self._hasher.hash(password)

    def verify(self, password_hash: str, password: str) -> bool:
        try:
            return self._hasher.verify(password_hash, password)
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            return False

    def verify_dummy(self, password: str) -> None:
        self.verify(self._dummy, password)

    def needs_rehash(self, password_hash: str) -> bool:
        return self._hasher.check_needs_rehash(password_hash)

    async def _queued[T](self, fn: Callable[..., T], *args: str) -> T:
        try:
            async with asyncio.timeout(self._queue_seconds):
                await self._slots.acquire()
        except TimeoutError:
            raise ServerBusy from None
        try:
            return await run_in_threadpool(fn, *args)
        finally:
            self._slots.release()

    async def ahash(self, password: str) -> str:
        return await self._queued(self.hash, password)

    async def averify(self, password_hash: str, password: str) -> bool:
        return await self._queued(self.verify, password_hash, password)

    async def averify_dummy(self, password: str) -> None:
        await self._queued(self.verify_dummy, password)


@dataclass(frozen=True)
class AccessToken:
    token: str
    expires_in: int


def create_access_token(
    user_id: uuid.UUID, role: str, settings: Settings, now: datetime | None = None
) -> AccessToken:
    issued = now or datetime.now(UTC)
    ttl = timedelta(minutes=settings.access_token_minutes)
    claims = {
        "sub": str(user_id),
        "role": role,
        "type": ACCESS_TOKEN_TYPE,
        "iss": settings.jwt_issuer,
        "iat": int(issued.timestamp()),
        "exp": int((issued + ttl).timestamp()),
        "jti": uuid.uuid4().hex,
    }
    token = jwt.encode(claims, settings.jwt_secret.get_secret_value(), algorithm="HS256")
    return AccessToken(token=token, expires_in=int(ttl.total_seconds()))


def decode_access_token(token: str, settings: Settings) -> dict[str, Any]:
    """Valida assinatura, expiração, emissor e tipo. Lança jwt.PyJWTError se algo não bater."""
    claims: dict[str, Any] = jwt.decode(
        token,
        settings.jwt_secret.get_secret_value(),
        algorithms=["HS256"],
        issuer=settings.jwt_issuer,
        options={"require": ["exp", "iat", "sub", "iss"]},
    )
    if claims.get("type") != ACCESS_TOKEN_TYPE:
        raise jwt.InvalidTokenError("tipo de token inválido")
    return claims


def new_refresh_token() -> str:
    return secrets.token_urlsafe(48)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
