"""Importação do conteúdo do app (catalog.json) para o catálogo do servidor."""

import logging
from collections import Counter

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import func, select

from kivo_api.catalog import validate_data
from kivo_api.main import warn_if_catalog_is_empty
from kivo_api.models import AuditEntry, ContentItem
from kivo_api.seed import import_catalog, load_catalog
from support import API, event, send, signup


def test_every_item_of_the_app_is_valid_for_the_server() -> None:
    items = load_catalog()
    kinds = Counter(i["kind"] for i in items)
    assert set(kinds) == {"lesson", "assessment", "game_level", "term", "profession", "quick_challenge"}
    for item in items:
        assert validate_data(item["kind"], item["ref"], item["data"]) == {}, item["ref"]


async def test_import_publishes_once_and_keeps_panel_edits(app: FastAPI, client: AsyncClient) -> None:
    items = load_catalog()
    async with app.state.sessionmaker() as session:
        assert await import_catalog(session, items) == len(items)
        assert await import_catalog(session, items) == 0  # de novo: nada muda
        published = await session.scalar(
            select(func.count()).select_from(ContentItem).where(ContentItem.status == "published")
        )
        imports = await session.scalar(select(func.count()).select_from(AuditEntry))
    assert published == len(items)
    assert imports == 1

    # Com o catálogo importado, as aulas de verdade do app dão XP.
    ana = await signup(client)
    body = (await send(client, ana, event("lesson_completed", "algoritmos"))).json()
    assert body["xp_awarded"] == 30
    lessons = (await client.get(f"{API}/content", params={"kind": "lesson"})).json()
    assert "algoritmos" in {i["ref"] for i in lessons}


async def test_api_warns_at_startup_while_nothing_is_published(
    app: FastAPI, caplog: pytest.LogCaptureFixture
) -> None:
    """Sem catálogo, toda ação vale 0 XP: melhor um aviso alto do que alguém descobrir pelo aluno."""
    with caplog.at_level(logging.WARNING, logger="kivo_api"):
        await warn_if_catalog_is_empty(app.state.sessionmaker)
    assert "Catálogo vazio" in caplog.text
    assert "python -m kivo_api.seed" in caplog.text

    caplog.clear()
    async with app.state.sessionmaker() as session:
        await import_catalog(session, load_catalog())
    with caplog.at_level(logging.WARNING, logger="kivo_api"):
        await warn_if_catalog_is_empty(app.state.sessionmaker)
    assert caplog.text == ""
