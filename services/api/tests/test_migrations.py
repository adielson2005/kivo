"""
Migrações: `alembic upgrade head` cria exatamente o esquema dos modelos, e
`downgrade base` desfaz tudo. Roda no SQLite (local) e no PostgreSQL (CI).

Testes síncronos de propósito: o env.py do Alembic abre o próprio laço de eventos.
"""

import asyncio
import os
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import inspect, text
from sqlalchemy.engine import Connection

from kivo_api import models  # noqa: F401 — registra as tabelas
from kivo_api.db import Base, make_engine

API_DIR = Path(__file__).resolve().parents[1]
TABLES = {"users", "refresh_tokens", "progress_events", "speech_audio"}


@pytest.fixture
def database_url(tmp_path: Path) -> str:
    url = os.environ.get("KIVO_TEST_DATABASE_URL", "")
    if url and not url.startswith("sqlite"):
        return url  # PostgreSQL do CI
    return f"sqlite+aiosqlite:///{(tmp_path / 'migracoes.db').as_posix()}"


def alembic_config(url: str) -> Config:
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    config.attributes["configure_logger"] = False
    return config


def on_database[T](url: str, work: Callable[[Connection], T]) -> T:
    async def run() -> T:
        engine = make_engine(url)
        try:
            async with engine.begin() as conn:
                return await conn.run_sync(work)
        finally:
            await engine.dispose()

    return asyncio.run(run())


def drop_everything(conn: Connection) -> None:
    Base.metadata.drop_all(conn)
    conn.execute(text("DROP TABLE IF EXISTS alembic_version"))


def table_names(conn: Connection) -> set[str]:
    return set(inspect(conn).get_table_names())


def schema_diff(conn: Connection) -> list[Any]:
    return list(compare_metadata(MigrationContext.configure(conn), Base.metadata))


def test_migrations_build_the_same_schema_as_the_models(database_url: str) -> None:
    on_database(database_url, drop_everything)  # o banco do CI é compartilhado com os outros testes
    config = alembic_config(database_url)
    try:
        command.upgrade(config, "head")
        assert on_database(database_url, table_names) >= TABLES
        assert on_database(database_url, schema_diff) == []

        command.downgrade(config, "base")
        assert not TABLES & on_database(database_url, table_names)
    finally:
        on_database(database_url, drop_everything)
