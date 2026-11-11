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
from support import API, bearer, event, send, signup, with_role


def test_every_item_of_the_app_is_valid_for_the_server() -> None:
    items = load_catalog()
    kinds = Counter(i["kind"] for i in items)
    assert set(kinds) == {"lesson", "assessment", "game_level", "term", "profession", "quick_challenge"}
    for item in items:
        assert validate_data(item["kind"], item["ref"], item["data"]) == {}, item["ref"]


async def test_import_publishes_once_and_keeps_panel_edits(app: FastAPI, client: AsyncClient) -> None:
    items = load_catalog()
    async with app.state.sessionmaker() as session:
        assert await import_catalog(session, items) == (len(items), 0)
        assert await import_catalog(session, items) == (0, 0)  # de novo: nada muda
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


async def test_import_follows_the_app_until_someone_edits_in_the_panel(
    app: FastAPI, client: AsyncClient
) -> None:
    """Texto mudou no app: muda no servidor — menos no que alguém já editou ou arquivou no painel."""
    items = load_catalog()
    refs = [i["ref"] for i in items if i["kind"] == "term"][:3]
    untouched, edited_ref, archived_ref = refs
    async with app.state.sessionmaker() as session:
        await import_catalog(session, items)

    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    listed = (
        await client.get(
            f"{API}/admin/content", params={"kind": "term", "limit": 200}, headers=bearer(editor)
        )
    ).json()
    ids = {i["ref"]: i["id"] for i in listed["items"]}
    mine = next(i for i in items if i["kind"] == "term" and i["ref"] == edited_ref)
    panel_text = mine["data"] | {"simple": "Texto escrito no painel."}
    saved = await client.patch(
        f"{API}/admin/content/{ids[edited_ref]}",
        json={"title": mine["title"], "data": panel_text, "version": 1},
        headers=bearer(editor),
    )
    assert saved.status_code == 200, saved.text
    archive = await client.post(f"{API}/admin/content/{ids[archived_ref]}/archive", headers=bearer(admin))
    assert archive.status_code == 200

    # Uma versão nova do app chega com os três termos reescritos.
    newer = [
        i | {"data": i["data"] | {"simple": "Texto novo do app."}}
        if i["kind"] == "term" and i["ref"] in refs
        else i
        for i in items
    ]
    before = (await client.get(f"{API}/content/catalog")).json()["version"]
    async with app.state.sessionmaker() as session:
        assert await import_catalog(session, newer) == (0, 1)

    catalog = (await client.get(f"{API}/content/catalog", params={"have": before})).json()
    assert catalog["changed"] is True  # o app fica sabendo que tem novidade
    live = {i["ref"]: i["data"] for i in catalog["items"] if i["kind"] == "term"}
    assert live[untouched]["simple"] == "Texto novo do app."
    # O que está no ar do termo editado continua sendo a versão antiga (o rascunho do painel espera revisão).
    assert live[edited_ref]["simple"] == mine["data"]["simple"]
    assert archived_ref not in live
    draft = (await client.get(f"{API}/admin/content/{ids[edited_ref]}", headers=bearer(editor))).json()
    assert draft["draft_data"]["simple"] == "Texto escrito no painel."
