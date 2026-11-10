"""Atalhos dos testes: configuração, cadastro, login e eventos de progresso."""

import os
import uuid
from typing import Any

from httpx import AsyncClient, Response

from kivo_api.config import Settings

API = "/api/v1"
PASSWORD = "segredo123"

# SQLite em memória por padrão (rápido, sem instalar nada). No CI os mesmos testes
# rodam também no PostgreSQL: KIVO_TEST_DATABASE_URL=postgresql+asyncpg://...
TEST_DATABASE_URL = os.environ.get("KIVO_TEST_DATABASE_URL", "sqlite+aiosqlite:///:memory:")


def make_settings(**overrides: Any) -> Settings:
    values: dict[str, Any] = {
        "env": "test",
        "database_url": TEST_DATABASE_URL,
        # Argon2 leve deixa os testes rápidos (produção usa os padrões da RFC 9106).
        "argon2_time_cost": 1,
        "argon2_memory_kib": 8,
        "argon2_parallelism": 1,
        "login_max_attempts": 3,
    }
    return Settings(**(values | overrides))


async def signup(
    client: AsyncClient, email: str = "ana@exemplo.com", name: str = "Ana", password: str = PASSWORD
) -> dict[str, Any]:
    response = await client.post(
        f"{API}/auth/signup", json={"name": name, "email": email, "password": password}
    )
    assert response.status_code == 201, response.text
    body: dict[str, Any] = response.json()
    return body


async def login(client: AsyncClient, email: str = "ana@exemplo.com", password: str = PASSWORD) -> Response:
    return await client.post(f"{API}/auth/login", json={"email": email, "password": password})


async def refresh(client: AsyncClient, token: str) -> Response:
    return await client.post(f"{API}/auth/refresh", json={"refresh_token": token})


def bearer(auth: dict[str, Any]) -> dict[str, str]:
    """Cabeçalho Authorization a partir da resposta de cadastro ou login."""
    return {"Authorization": f"Bearer {auth['tokens']['access_token']}"}


def event(
    type_: str, ref_id: str, occurred_at: str = "2026-11-06T10:00:00-03:00", **extra: Any
) -> dict[str, Any]:
    return {"id": str(uuid.uuid4()), "type": type_, "ref_id": ref_id, "occurred_at": occurred_at, **extra}


async def send(client: AsyncClient, auth: dict[str, Any], *events: dict[str, Any]) -> Response:
    return await client.post(f"{API}/progress/events", json={"events": list(events)}, headers=bearer(auth))


async def summary(client: AsyncClient, auth: dict[str, Any], today: str | None = None) -> dict[str, Any]:
    params = {"today": today} if today else None
    response = await client.get(f"{API}/progress/summary", params=params, headers=bearer(auth))
    assert response.status_code == 200, response.text
    body: dict[str, Any] = response.json()
    return body
