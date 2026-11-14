"""Servidor de teste/produção: travas de configuração e proteções de borda."""

from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError

from kivo_api.config import Settings
from kivo_api.main import create_app
from support import API, make_settings

STRONG = "um-segredo-bem-forte-para-o-servidor-de-teste-123456"
PG = "postgres://u:p@h/k"


def test_staging_has_the_same_locks_as_production() -> None:
    with pytest.raises(ValidationError, match="KIVO_JWT_SECRET"):
        Settings(env="staging", database_url=PG)
    with pytest.raises(ValidationError, match="PostgreSQL"):
        Settings(env="staging", jwt_secret=STRONG, database_url="sqlite+aiosqlite:///./x.db")
    with pytest.raises(ValidationError, match=r"não pode ser '\*'"):
        Settings(env="staging", jwt_secret=STRONG, database_url=PG, cors_origins=["*"])
    with pytest.raises(ValidationError, match="https://"):
        Settings(env="staging", jwt_secret=STRONG, database_url=PG, cors_origins=["http://kivo.site"])
    ok = Settings(
        env="staging", jwt_secret=STRONG, database_url=PG, cors_origins=["https://kivo-web.onrender.com"]
    )
    assert ok.deployed and not ok.show_docs


@pytest.fixture
async def deployed_client() -> AsyncIterator[AsyncClient]:
    """App configurado como servidor de teste (sem passar pela validação, para usar SQLite)."""
    settings = make_settings(allowed_hosts=["kivo-api.onrender.com"], max_body_bytes=20_000)
    settings.env = "staging"
    app = create_app(settings)
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="https://kivo-api.onrender.com"
    ) as http:
        yield http
    await app.state.engine.dispose()


async def test_deployed_server_hides_docs_and_forces_https(deployed_client: AsyncClient) -> None:
    assert (await deployed_client.get("/docs")).status_code == 404
    assert (await deployed_client.get("/openapi.json")).status_code == 404
    health = await deployed_client.get("/health")
    assert health.headers["strict-transport-security"].startswith("max-age=31536000")


async def test_unknown_host_is_refused(deployed_client: AsyncClient) -> None:
    response = await deployed_client.get("/health", headers={"Host": "outro-site.com"})
    assert response.status_code == 400


async def test_too_big_body_is_refused_before_reading(deployed_client: AsyncClient) -> None:
    response = await deployed_client.post(
        f"{API}/auth/login", content=b"x" * 30_000, headers={"Content-Type": "application/json"}
    )
    assert response.status_code == 413


async def test_local_server_keeps_docs(client: AsyncClient) -> None:
    assert (await client.get("/docs")).status_code == 200
    assert "strict-transport-security" not in (await client.get("/health")).headers
