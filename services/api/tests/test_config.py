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


def test_on_vercel_without_config_it_refuses_instead_of_running_in_dev(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Deploy na Vercel sem variáveis: nada de segredo de desenvolvimento nem banco em arquivo."""
    monkeypatch.delenv("KIVO_ENV", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    with pytest.raises(ValidationError, match="KIVO_JWT_SECRET"):
        Settings()
    ok = Settings(jwt_secret=STRONG, database_url="postgres://u:p@h/k")
    assert ok.env == "staging"
    assert ok.deployed

    monkeypatch.delenv("VERCEL")
    assert Settings().env == "dev"


def test_config_errors_never_show_the_values(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VERCEL", "1")
    with pytest.raises(ValidationError) as error:
        Settings(jwt_secret="curto-demais", database_url="postgres://u:senha-do-banco@h/k")
    assert "curto-demais" not in str(error.value)
    assert "senha-do-banco" not in str(error.value)


def test_vercel_build_lists_what_is_missing(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    import importlib.util
    from pathlib import Path

    spec = importlib.util.spec_from_file_location(
        "vercel_build", Path(__file__).parents[1] / "vercel_build.py"
    )
    assert spec and spec.loader
    build = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(build)

    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.delenv("KIVO_DATABASE_URL", raising=False)
    monkeypatch.delenv("KIVO_JWT_SECRET", raising=False)
    monkeypatch.delenv("KIVO_MIGRATE_ON_BUILD", raising=False)
    # Prévia de um branch/PR: as variáveis ficam só em Produção, e o build não para.
    monkeypatch.setenv("VERCEL_ENV", "preview")
    assert build.main() == 0
    capsys.readouterr()

    monkeypatch.setenv("VERCEL_ENV", "production")
    assert build.main() == 1
    assert "KIVO_DATABASE_URL" in capsys.readouterr().err

    monkeypatch.setenv("KIVO_DATABASE_URL", "postgres://u:senha-do-banco@h/k")
    monkeypatch.setenv("KIVO_JWT_SECRET", "curto")
    assert build.main() == 1
    err = capsys.readouterr().err
    assert "KIVO_JWT_SECRET" in err
    assert "senha-do-banco" not in err and "curto" not in err.replace("curto)", "")

    monkeypatch.setenv("KIVO_JWT_SECRET", STRONG)
    monkeypatch.setenv("KIVO_MIGRATE_ON_BUILD", "0")
    assert build.main() == 0
