"""Banco de dados: PostgreSQL em produção; SQLite para desenvolvimento local e testes."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime
from typing import Any

from fastapi import Request
from sqlalchemy import DateTime, MetaData, event
from sqlalchemy.engine import Dialect
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.pool import NullPool, StaticPool
from sqlalchemy.types import TypeDecorator

# Nomes previsíveis para restrições e índices: as migrações (Alembic) usam os mesmos.
NAMING = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


def utcnow() -> datetime:
    return datetime.now(UTC)


def as_utc(value: datetime) -> datetime:
    """Converte para UTC. Datas sem fuso (o SQLite devolve assim) já estão em UTC."""
    return value.astimezone(UTC) if value.tzinfo else value.replace(tzinfo=UTC)


class UtcDateTime(TypeDecorator[datetime]):
    """
    Data e hora sempre em UTC e sempre com fuso, em qualquer banco.

    O PostgreSQL guarda o fuso; o SQLite não. Sem isto, a mesma API responderia
    "2026-11-10T22:52:00" num banco e "2026-11-10T22:52:00Z" no outro — e quem lê (app,
    painel) mostraria a hora errada.
    """

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        return None if value is None else as_utc(value)

    def process_result_value(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        return None if value is None else as_utc(value)


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING)


def make_engine(url: str, *, pooled: bool = True) -> AsyncEngine:
    """
    `pooled=False` (PostgreSQL): uma conexão nova a cada uso, com prazo para conectar e para
    cada comando. Para tarefas longas fora do servidor (speech_warm), em que uma conexão
    parada por minutos pode ser derrubada em silêncio pela rede e travar o próximo comando.
    """
    if url.startswith("sqlite"):
        options: dict[str, Any] = {"connect_args": {"check_same_thread": False}}
        if ":memory:" in url:
            # Banco em memória: uma única conexão compartilhada (senão cada conexão vê um banco vazio).
            options["poolclass"] = StaticPool
        engine = create_async_engine(url, **options)

        @event.listens_for(engine.sync_engine, "connect")
        def _enable_foreign_keys(dbapi_connection: Any, _record: Any) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

        return engine
    if not pooled:
        return create_async_engine(
            url, poolclass=NullPool, connect_args={"timeout": 30, "command_timeout": 120}
        )
    return create_async_engine(url, pool_pre_ping=True)


def make_sessionmaker(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False)


async def get_session(request: Request) -> AsyncIterator[AsyncSession]:
    sessionmaker: async_sessionmaker[AsyncSession] = request.app.state.sessionmaker
    async with sessionmaker() as session:
        yield session
