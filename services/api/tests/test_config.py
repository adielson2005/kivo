"""Configuração para hospedagem: URLs dos provedores e travas de produção."""

import pytest
from pydantic import ValidationError

from kivo_api.config import Settings

STRONG = "x" * 40


@pytest.mark.parametrize(
    ("given", "expected"),
    [
        ("postgres://u:p@host:5432/kivo", "postgresql+asyncpg://u:p@host:5432/kivo"),
        ("postgresql://u:p@host/kivo", "postgresql+asyncpg://u:p@host/kivo"),
        ("postgresql://u:p@host/kivo?sslmode=require", "postgresql+asyncpg://u:p@host/kivo?ssl=require"),
        ("postgresql+asyncpg://u:p@host/kivo", "postgresql+asyncpg://u:p@host/kivo"),
        ("sqlite+aiosqlite:///./kivo-dev.db", "sqlite+aiosqlite:///./kivo-dev.db"),
        # Colada num painel de segredos com quebra de linha no fim.
        ("postgresql://u:p@host/kivo_n1mm\n", "postgresql+asyncpg://u:p@host/kivo_n1mm"),
        (
            "  postgresql://u:p@host/kivo?sslmode=require \r\n",
            "postgresql+asyncpg://u:p@host/kivo?ssl=require",
        ),
    ],
)
def test_provider_urls_use_the_async_driver(given: str, expected: str) -> None:
    """Render, Railway, Neon… entregam `postgres://`: a API troca pelo driver assíncrono."""
    assert Settings(database_url=given).database_url == expected


def test_production_refuses_weak_secret_and_sqlite() -> None:
    with pytest.raises(ValidationError, match="KIVO_JWT_SECRET"):
        Settings(env="prod", database_url="postgres://u:p@h/k")
    with pytest.raises(ValidationError, match="PostgreSQL"):
        Settings(env="prod", jwt_secret=STRONG, database_url="sqlite+aiosqlite:///./x.db")
    ok = Settings(env="prod", jwt_secret=STRONG, database_url="postgres://u:p@h/k")
    assert ok.database_url.startswith("postgresql+asyncpg://")


def test_cors_origins_come_from_a_json_list(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("KIVO_CORS_ORIGINS", '["https://app.kivolab.com","https://kivo.vercel.app"]')
    assert Settings().cors_origins == ["https://app.kivolab.com", "https://kivo.vercel.app"]
