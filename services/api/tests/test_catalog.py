"""Catálogo no painel: perfis, revisão antes de publicar, versão, arquivo e auditoria."""

from datetime import datetime, timedelta
from typing import Any

from fastapi import FastAPI
from httpx import AsyncClient

from support import API, LESSON, bearer, event, send, signup, with_role

NEW = {"kind": "lesson", "ref": "funcoes", "title": "Funções", "data": LESSON | {"title": "Funções"}}


async def create(client: AsyncClient, auth: dict[str, Any], **changes: Any) -> dict[str, Any]:
    response = await client.post(f"{API}/admin/content", json=NEW | changes, headers=bearer(auth))
    assert response.status_code == 201, response.text
    body: dict[str, Any] = response.json()
    return body


async def act(client: AsyncClient, auth: dict[str, Any], item_id: str, action: str, **body: Any) -> Any:
    return await client.post(
        f"{API}/admin/content/{item_id}/{action}", json=body or None, headers=bearer(auth)
    )


async def approve(client: AsyncClient, auth: dict[str, Any], item_id: str, version: int = 1) -> Any:
    """Aprovar vale para a versão que a pessoa revisou."""
    return await act(client, auth, item_id, "approve", version=version)


async def public(client: AsyncClient) -> list[dict[str, Any]]:
    response = await client.get(f"{API}/content", params={"kind": "lesson"})
    items: list[dict[str, Any]] = response.json()
    return items


async def test_only_staff_profiles_use_the_panel(app: FastAPI, client: AsyncClient) -> None:
    student = await signup(client)
    assert (await client.get(f"{API}/admin/content", headers=bearer(student))).status_code == 403
    assert (await client.get(f"{API}/admin/stats", headers=bearer(student))).status_code == 403

    moderator = await with_role(app, client, "mod@exemplo.com", "moderator")
    assert (await client.get(f"{API}/admin/content", headers=bearer(moderator))).status_code == 200
    # Pode ler, mas não escrever.
    denied = await client.post(f"{API}/admin/content", json=NEW, headers=bearer(moderator))
    assert denied.status_code == 403

    me = (await client.get(f"{API}/me", headers=bearer(moderator))).json()
    assert me["permissions"] == ["content.read", "panel"]


async def test_content_goes_through_review_before_publishing(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    reviewer = await with_role(app, client, "revisor@exemplo.com", "reviewer")

    draft = await create(client, editor)
    assert draft["status"] == "draft"
    assert draft["actions"] == ["edit", "submit"]
    assert draft["updated_by_email"] == "editor@exemplo.com"
    assert await public(client) == []  # rascunho não aparece para o app

    # O editor não aprova; o revisor não edita.
    assert (await approve(client, editor, draft["id"])).status_code == 403
    assert (await act(client, reviewer, draft["id"], "submit")).status_code == 403

    in_review = (await act(client, editor, draft["id"], "submit")).json()
    assert in_review["status"] == "review"
    detail = (await client.get(f"{API}/admin/content/{draft['id']}", headers=bearer(reviewer))).json()
    assert detail["actions"] == ["approve", "reject"]

    published = (await approve(client, reviewer, draft["id"])).json()
    assert published["status"] == "published"
    assert published["published_data"] == NEW["data"]
    assert [i["ref"] for i in await public(client)] == ["funcoes"]


async def test_nobody_approves_their_own_edit(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    item = await create(client, admin)
    await act(client, admin, item["id"], "submit")

    detail = (await client.get(f"{API}/admin/content/{item['id']}", headers=bearer(admin))).json()
    assert "approve" not in detail["actions"]
    own = await approve(client, admin, item["id"])
    assert own.status_code == 403
    assert (
        own.json()["detail"]["message"]
        == "A revisão precisa ser feita por outra pessoa, não por quem editou."
    )

    reviewer = await with_role(app, client, "revisor@exemplo.com", "reviewer")
    assert (await approve(client, reviewer, item["id"])).json()["status"] == "published"


async def test_published_version_stays_live_while_a_new_draft_is_reviewed(
    app: FastAPI, client: AsyncClient
) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    reviewer = await with_role(app, client, "revisor@exemplo.com", "reviewer")
    item = await create(client, editor)
    await act(client, editor, item["id"], "submit")
    await approve(client, reviewer, item["id"])

    changed = LESSON | {"title": "Funções (nova versão)"}
    edit = await client.patch(
        f"{API}/admin/content/{item['id']}",
        json={"title": "Funções 2", "data": changed, "version": 1},
        headers=bearer(editor),
    )
    assert edit.status_code == 200
    assert edit.json()["status"] == "draft"
    assert edit.json()["version"] == 2

    live = await public(client)
    assert live[0]["title"] == "Funções" and live[0]["data"] == NEW["data"]

    await act(client, editor, item["id"], "submit")
    assert (await approve(client, reviewer, item["id"], version=2)).status_code == 200
    assert (await public(client))[0]["data"] == changed


async def test_approval_is_for_the_version_the_reviewer_read(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    reviewer = await with_role(app, client, "revisor@exemplo.com", "reviewer")
    item = await create(client, editor)
    await act(client, editor, item["id"], "submit")

    # O revisor abriu a versão 1. Enquanto lê, o editor troca o texto e reenvia.
    swapped = LESSON | {"title": "Texto trocado depois"}
    await client.patch(
        f"{API}/admin/content/{item['id']}",
        json={"title": "Funções", "data": swapped, "version": 1},
        headers=bearer(editor),
    )
    await act(client, editor, item["id"], "submit")

    stale = await approve(client, reviewer, item["id"], version=1)
    assert stale.status_code == 409
    assert await public(client) == []  # o texto que ninguém revisou não foi ao ar

    assert (await act(client, reviewer, item["id"], "approve")).status_code == 422  # precisa dizer a versão
    assert (await approve(client, reviewer, item["id"], version=2)).json()["published_data"] == swapped


async def test_stale_edit_is_refused_instead_of_overwriting(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    item = await create(client, editor)
    first = {"title": "Funções", "data": NEW["data"], "version": 1}
    assert (
        await client.patch(f"{API}/admin/content/{item['id']}", json=first, headers=bearer(editor))
    ).status_code == 200
    stale = await client.patch(f"{API}/admin/content/{item['id']}", json=first, headers=bearer(editor))
    assert stale.status_code == 409


async def test_invalid_content_and_duplicate_ids(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    bad = await client.post(
        f"{API}/admin/content",
        json={"kind": "game_level", "ref": "xadrez:1", "title": "Fase", "data": {"title": "Fase", "xp": 80}},
        headers=bearer(editor),
    )
    assert bad.status_code == 422
    assert set(bad.json()["detail"]["errors"]) == {"ref", "data.xp"}

    await create(client, editor)
    again = await client.post(f"{API}/admin/content", json=NEW, headers=bearer(editor))
    assert again.status_code == 409


async def test_reviewer_sends_back_with_a_note(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    reviewer = await with_role(app, client, "revisor@exemplo.com", "reviewer")
    item = await create(client, editor)
    await act(client, editor, item["id"], "submit")

    assert (await act(client, reviewer, item["id"], "reject")).status_code == 422  # precisa dizer o quê
    back = (await act(client, reviewer, item["id"], "reject", note="Faltou um exemplo.")).json()
    assert back["status"] == "draft"
    assert back["review_note"] == "Faltou um exemplo."


async def test_archived_content_leaves_the_app_and_gives_no_xp(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    reviewer = await with_role(app, client, "revisor@exemplo.com", "reviewer")
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    item = await create(client, editor)
    await act(client, editor, item["id"], "submit")
    await approve(client, reviewer, item["id"])

    student = await signup(client, email="aluna@exemplo.com", name="Aluna")
    assert (await send(client, student, event("lesson_completed", "funcoes"))).json()["xp_awarded"] == 30

    assert (await act(client, editor, item["id"], "archive")).status_code == 403
    archived = (await act(client, admin, item["id"], "archive")).json()
    assert archived["status"] == "archived"
    assert archived["actions"] == ["restore"]
    assert await public(client) == []
    other = await signup(client, email="outra@exemplo.com", name="Outra")
    assert (await send(client, other, event("lesson_completed", "funcoes"))).json()["xp_awarded"] == 0

    restored = (await act(client, admin, item["id"], "restore")).json()
    assert restored["status"] == "draft"


async def test_list_filters_and_search(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    await create(client, editor)
    await create(client, editor, ref="lacos", title="Laços de repetição")
    headers = bearer(editor)

    found = (await client.get(f"{API}/admin/content", params={"q": "laço"}, headers=headers)).json()
    assert [i["ref"] for i in found["items"]] == ["lacos"]
    assert found["total"] == 1
    drafts = (await client.get(f"{API}/admin/content", params={"status": "draft"}, headers=headers)).json()
    assert drafts["total"] == 2
    none = (await client.get(f"{API}/admin/content", params={"kind": "term"}, headers=headers)).json()
    assert none == {"items": [], "total": 0}


async def test_admin_manages_roles_and_everything_is_audited(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    support = await with_role(app, client, "suporte@exemplo.com", "support")
    ana = await signup(client)
    ana_id = ana["user"]["id"]

    users = (await client.get(f"{API}/admin/users", params={"q": "ana@"}, headers=bearer(support))).json()
    assert [u["email"] for u in users["items"]] == ["ana@exemplo.com"]
    # Suporte vê, mas não muda perfis.
    denied = await client.patch(
        f"{API}/admin/users/{ana_id}", json={"role": "editor"}, headers=bearer(support)
    )
    assert denied.status_code == 403

    changed = await client.patch(
        f"{API}/admin/users/{ana_id}", json={"role": "editor"}, headers=bearer(admin)
    )
    assert changed.json()["role"] == "editor"
    own = await client.patch(
        f"{API}/admin/users/{admin['user']['id']}", json={"role": "student"}, headers=bearer(admin)
    )
    assert own.status_code == 409

    item = await create(client, ana)  # agora a Ana é editora
    await act(client, ana, item["id"], "submit")

    log = (await client.get(f"{API}/admin/audit", headers=bearer(admin))).json()
    assert [(e["action"], e["actor_email"]) for e in log["items"]] == [
        ("content.submit", "ana@exemplo.com"),
        ("content.create", "ana@exemplo.com"),
        ("user.role", "admin@exemplo.com"),
    ]
    assert log["items"][2]["details"] == {"from": "student", "to": "editor"}
    assert (await client.get(f"{API}/admin/audit", headers=bearer(support))).status_code == 403


async def test_stats_for_the_panel_home(app: FastAPI, client: AsyncClient) -> None:
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    await create(client, editor)
    stats = (await client.get(f"{API}/admin/stats", headers=bearer(editor))).json()
    assert stats == {
        "users": 1,
        "events": 0,
        "content": {"draft": 1, "review": 0, "published": 0, "archived": 0},
    }


async def test_dates_always_say_they_are_utc(app: FastAPI, client: AsyncClient) -> None:
    """O SQLite guarda a hora sem fuso; a API responde com fuso mesmo assim (senão o painel erra a hora)."""
    editor = await with_role(app, client, "editor@exemplo.com", "editor")
    item = await create(client, editor)
    me = (await client.get(f"{API}/me", headers=bearer(editor))).json()
    listed = (await client.get(f"{API}/admin/content", headers=bearer(editor))).json()["items"][0]

    for moment in (item["updated_at"], listed["updated_at"], me["created_at"]):
        assert datetime.fromisoformat(moment).utcoffset() == timedelta(0), moment
