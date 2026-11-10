"""
Sessões: emissão, rotação e revogação de tokens.

Rotação com detecção de reuso: cada token de renovação vale uma vez. Se um token
já usado aparecer de novo, alguém pode tê-lo copiado — a família inteira (todos os
tokens daquela sessão) é revogada e a pessoa precisa entrar de novo.
"""

import uuid
from datetime import datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from .config import Settings
from .db import as_utc, utcnow
from .models import RefreshToken, User
from .schemas import TokenPair
from .security import create_access_token, hash_token, new_refresh_token


class RefreshError(Exception):
    """Token de renovação inválido, expirado, revogado ou reutilizado."""


async def issue_tokens(
    session: AsyncSession,
    user: User,
    settings: Settings,
    family_id: uuid.UUID | None = None,
    now: datetime | None = None,
) -> TokenPair:
    issued = now or utcnow()
    raw = new_refresh_token()
    session.add(
        RefreshToken(
            user_id=user.id,
            family_id=family_id or uuid.uuid4(),
            token_hash=hash_token(raw),
            created_at=issued,
            expires_at=issued + timedelta(days=settings.refresh_token_days),
        )
    )
    access = create_access_token(user.id, user.role, settings, issued)
    return TokenPair(access_token=access.token, refresh_token=raw, expires_in=access.expires_in)


async def revoke_family(session: AsyncSession, family_id: uuid.UUID, now: datetime) -> None:
    await session.execute(
        update(RefreshToken)
        .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )


async def rotate(
    session: AsyncSession, raw: str, settings: Settings, now: datetime | None = None
) -> tuple[User, TokenPair]:
    current = now or utcnow()
    token = await session.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw)))
    if token is None or token.revoked_at is not None:
        raise RefreshError
    if as_utc(token.expires_at) <= current:
        raise RefreshError
    if token.used_at is not None:
        reused_after = (current - as_utc(token.used_at)).total_seconds()
        if reused_after > settings.refresh_reuse_seconds:
            # Token já trocado aparecendo bem depois: pode ter sido copiado. Derruba a sessão inteira.
            await revoke_family(session, token.family_id, current)
            await session.commit()
            raise RefreshError
        # Renovações quase juntas (abas, pedidos em paralelo): outro par, na mesma sessão.
    user = await session.get(User, token.user_id)
    if user is None:
        raise RefreshError
    if token.used_at is None:
        # Só a primeira troca marca a hora: reusos não esticam a tolerância.
        token.used_at = current
    pair = await issue_tokens(session, user, settings, family_id=token.family_id, now=current)
    await session.commit()
    return user, pair


async def revoke(session: AsyncSession, raw: str, now: datetime | None = None) -> None:
    """Sair: revoga a sessão do token informado. Token desconhecido não é erro (sair é idempotente)."""
    token = await session.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw)))
    if token is not None:
        await revoke_family(session, token.family_id, now or utcnow())
        await session.commit()
