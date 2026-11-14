"""Atalhos dos testes: configuração, cadastro, login, eventos de progresso, catálogo e perfis."""

import os
import uuid
from typing import Any

from fastapi import FastAPI
from httpx import AsyncClient, Response
from sqlalchemy import update

from kivo_api.config import Settings
from kivo_api.db import utcnow
from kivo_api.legal import TERMS_VERSION
from kivo_api.models import ContentItem, User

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
    client: AsyncClient,
    email: str = "ana@exemplo.com",
    name: str = "Ana",
    password: str = PASSWORD,
    profile: dict[str, Any] | None = None,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "name": name,
        "email": email,
        "password": password,
        "accept_terms": True,
        "terms_version": TERMS_VERSION,
    }
    if profile is not None:
        payload["profile"] = profile
    response = await client.post(f"{API}/auth/signup", json=payload)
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


# ── Catálogo e perfis ───────────────────────────────────────────────

# A aula passa pela API (que confere o formato inteiro). Os outros entram direto no banco
# com `seed_content`: basta o que o cálculo de XP lê.
LESSON = {
    "title": "Aula",
    "subtitle": "",
    "minutes": 3,
    "level": "Básico",
    "kind": "lesson",
    "steps": [{"kind": "summary", "points": ["x"], "whereToUse": "y"}],
}
TERM = {"name": "Termo", "simple": "Explicação simples."}
PROFESSION = {"name": "Profissão", "area": "dev"}
QUICK = {"question": "Pergunta?", "options": [{"id": "a"}, {"id": "b"}], "correct": "a", "conceptId": "c"}


def game_level(xp: int, questions: int = 0) -> dict[str, Any]:
    level: dict[str, Any] = {"title": "Fase", "xp": xp}
    if questions:
        level["questions"] = [{"id": f"p{i}"} for i in range(questions)]
    return level


async def seed_content(app: FastAPI, items: list[tuple[str, str, dict[str, Any]]]) -> None:
    """Itens já publicados no catálogo (como depois da importação)."""
    now = utcnow()
    async with app.state.sessionmaker() as session:
        for kind, ref, data in items:
            session.add(
                ContentItem(
                    kind=kind,
                    ref=ref,
                    title=str(data.get("title") or data.get("name") or ref),
                    status="published",
                    draft_data=data,
                    published_data=data,
                    published_title=str(data.get("title") or data.get("name") or ref),
                    created_at=now,
                    updated_at=now,
                    published_at=now,
                )
            )
        await session.commit()


async def with_role(app: FastAPI, client: AsyncClient, email: str, role: str) -> dict[str, Any]:
    """Conta nova com um perfil do painel (o perfil vale a partir do banco, já no próximo pedido)."""
    auth = await signup(client, email=email, name=role.title())
    async with app.state.sessionmaker() as session:
        await session.execute(update(User).where(User.email == email).values(role=role))
        await session.commit()
    return auth
