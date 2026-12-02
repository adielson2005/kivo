"""Amigos: achar pelo @ ou pelo ID, pedir, aceitar, recusar, desfazer e bloquear — com segurança."""

from typing import Any

from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import update

from kivo_api.db import utcnow
from kivo_api.legal import TERMS_VERSION
from kivo_api.models import User
from support import API, PASSWORD, bearer, signup
from test_documents import make_cpf

_next = iter(range(100_000_000, 100_001_000))


async def person(
    client: AsyncClient, name: str, username: str | None = None, cpf: bool = True
) -> dict[str, Any]:
    """Conta pronta para amigos: CPF confirmado (e um @, se pedido)."""
    auth = await signup(client, email=f"{name.lower()}@exemplo.com", name=name)
    if cpf:
        response = await client.put(
            f"{API}/me/document", json={"cpf": make_cpf(str(next(_next)))}, headers=bearer(auth)
        )
        assert response.status_code == 200, response.text
    if username:
        assert (
            await client.patch(f"{API}/me", json={"username": username}, headers=bearer(auth))
        ).status_code == 200
    auth["pid"] = auth["user"]["public_id"]
    return auth


async def ask(client: AsyncClient, me: dict[str, Any], other: dict[str, Any]) -> Any:
    return await client.post(f"{API}/friends/requests", json={"public_id": other["pid"]}, headers=bearer(me))


async def lists(client: AsyncClient, me: dict[str, Any]) -> dict[str, list[int]]:
    body = (await client.get(f"{API}/friends", headers=bearer(me))).json()
    return {k: [p["public_id"] for p in body[k]] for k in ("friends", "incoming", "outgoing")}


async def test_find_by_username_or_public_id(client: AsyncClient) -> None:
    ana = await person(client, "Ana", "ana.dev")
    bia = await person(client, "Bia", "bia_code")
    await person(client, "Caio", "caio")

    found = (await client.get(f"{API}/users/search", params={"q": "@bia"}, headers=bearer(ana))).json()
    assert [p["username"] for p in found] == ["bia_code"]
    assert found[0]["relation"] == "none"
    assert set(found[0]) == {"public_id", "name", "username", "avatar_url", "relation"}  # nada de e-mail

    pid = str(bia["pid"])
    for q in (pid, f"#{pid}", f"{pid[:3]} {pid[3:6]} {pid[6:]}", f"{pid[:3]}.{pid[3:6]}.{pid[6:]}"):
        found = (await client.get(f"{API}/users/search", params={"q": q}, headers=bearer(ana))).json()
        assert [p["public_id"] for p in found] == [bia["pid"]], q

    # Curto demais não busca; a própria conta não aparece; "_" é letra, não curinga.
    assert (await client.get(f"{API}/users/search", params={"q": "bi"}, headers=bearer(ana))).json() == []
    assert (await client.get(f"{API}/users/search", params={"q": "ana"}, headers=bearer(ana))).json() == []
    assert (await client.get(f"{API}/users/search", params={"q": "b_a"}, headers=bearer(ana))).json() == []


async def test_request_accept_and_unfriend(client: AsyncClient) -> None:
    ana = await person(client, "Ana", "ana.dev")
    bia = await person(client, "Bia", "bia.dev")

    sent = await ask(client, ana, bia)
    assert sent.status_code == 200, sent.text
    assert sent.json()["relation"] == "outgoing"
    assert (await ask(client, ana, bia)).status_code == 409  # de novo, não
    assert await lists(client, ana) == {"friends": [], "incoming": [], "outgoing": [bia["pid"]]}
    assert await lists(client, bia) == {"friends": [], "incoming": [ana["pid"]], "outgoing": []}

    # Quem mandou não aceita o próprio pedido.
    assert (
        await client.post(f"{API}/friends/requests/{bia['pid']}/accept", headers=bearer(ana))
    ).status_code == 404
    accepted = await client.post(f"{API}/friends/requests/{ana['pid']}/accept", headers=bearer(bia))
    assert accepted.json()["relation"] == "friend"
    assert await lists(client, ana) == {"friends": [bia["pid"]], "incoming": [], "outgoing": []}

    profile = (await client.get(f"{API}/users/{bia['pid']}", headers=bearer(ana))).json()
    assert profile["relation"] == "friend"
    assert profile["friends"] == 1
    assert profile["friends_since"] is not None

    assert (await client.delete(f"{API}/friends/{bia['pid']}", headers=bearer(ana))).status_code == 204
    assert await lists(client, bia) == {"friends": [], "incoming": [], "outgoing": []}


async def test_crossed_requests_become_friendship(client: AsyncClient) -> None:
    ana = await person(client, "Ana")
    bia = await person(client, "Bia")
    await ask(client, ana, bia)
    both = await ask(client, bia, ana)
    assert both.json()["relation"] == "friend"


async def test_decline_and_cancel(client: AsyncClient) -> None:
    ana = await person(client, "Ana")
    bia = await person(client, "Bia")
    await ask(client, ana, bia)
    assert (
        await client.delete(f"{API}/friends/requests/{ana['pid']}", headers=bearer(bia))
    ).status_code == 204
    assert await lists(client, ana) == {"friends": [], "incoming": [], "outgoing": []}
    await ask(client, ana, bia)
    assert (
        await client.delete(f"{API}/friends/requests/{bia['pid']}", headers=bearer(ana))
    ).status_code == 204
    assert await lists(client, bia) == {"friends": [], "incoming": [], "outgoing": []}


async def test_mutual_friends(client: AsyncClient) -> None:
    ana, bia, caio = await person(client, "Ana"), await person(client, "Bia"), await person(client, "Caio")
    for a, b in ((ana, caio), (bia, caio)):
        await ask(client, a, b)
        await client.post(f"{API}/friends/requests/{a['pid']}/accept", headers=bearer(b))
    profile = (await client.get(f"{API}/users/{bia['pid']}", headers=bearer(ana))).json()
    assert (profile["mutual"], profile["relation"]) == (1, "none")


async def test_blocking_hides_both_ways_and_ends_the_friendship(client: AsyncClient) -> None:
    ana = await person(client, "Ana", "ana.dev")
    bia = await person(client, "Bia", "bia.dev")
    await ask(client, ana, bia)
    await client.post(f"{API}/friends/requests/{ana['pid']}/accept", headers=bearer(bia))

    assert (await client.post(f"{API}/users/{bia['pid']}/block", headers=bearer(ana))).status_code == 204
    assert await lists(client, ana) == {"friends": [], "incoming": [], "outgoing": []}
    for me, other in ((ana, bia), (bia, ana)):
        assert (await client.get(f"{API}/users/{other['pid']}", headers=bearer(me))).status_code == 404
        search = await client.get(f"{API}/users/search", params={"q": str(other["pid"])}, headers=bearer(me))
        assert search.json() == []
        assert (await ask(client, me, other)).status_code == 404
    blocks = (await client.get(f"{API}/me/blocks", headers=bearer(ana))).json()
    assert [b["public_id"] for b in blocks] == [bia["pid"]]

    assert (await client.delete(f"{API}/users/{bia['pid']}/block", headers=bearer(ana))).status_code == 204
    assert (await client.get(f"{API}/users/{bia['pid']}", headers=bearer(ana))).status_code == 200


async def test_friends_need_cpf_and_accounts_without_cpf_are_hidden(client: AsyncClient) -> None:
    ana = await person(client, "Ana", "ana.dev")
    sem = await person(client, "Sem", "sem.cpf", cpf=False)

    response = await client.get(f"{API}/friends", headers=bearer(sem))
    assert response.status_code == 403
    assert response.json()["detail"]["code"] == "document_required"
    assert (
        await client.get(f"{API}/users/search", params={"q": "sem.cpf"}, headers=bearer(ana))
    ).json() == []
    assert (await ask(client, ana, sem)).status_code == 404
    # Mesmo sem CPF, dá para bloquear (proteção vale sempre).
    assert (await client.post(f"{API}/users/{ana['pid']}/block", headers=bearer(sem))).status_code == 204


async def test_children_stay_out(client: AsyncClient) -> None:
    ana = await person(client, "Ana")
    payload = {
        "name": "Bia",
        "email": "bia@exemplo.com",
        "password": PASSWORD,
        "accept_terms": True,
        "terms_version": TERMS_VERSION,
        "age_group": "kids",
        "guardian_consent": True,
    }
    kid = (await client.post(f"{API}/auth/signup", json=payload)).json()
    response = await client.get(f"{API}/friends", headers=bearer(kid))
    assert response.json()["detail"]["code"] == "kids_no_friends"
    search = await client.get(
        f"{API}/users/search", params={"q": str(kid["user"]["public_id"])}, headers=bearer(ana)
    )
    assert search.json() == []


async def test_suspended_accounts_disappear(client: AsyncClient, app: FastAPI) -> None:
    ana = await person(client, "Ana")
    bia = await person(client, "Bia")
    await ask(client, ana, bia)
    await client.post(f"{API}/friends/requests/{ana['pid']}/accept", headers=bearer(bia))
    async with app.state.sessionmaker() as session:
        await session.execute(update(User).where(User.public_id == bia["pid"]).values(suspended_at=utcnow()))
        await session.commit()
    assert (await lists(client, ana))["friends"] == []
    assert (await client.get(f"{API}/users/{bia['pid']}", headers=bearer(ana))).status_code == 404


async def test_friend_photo_by_version(client: AsyncClient) -> None:
    from test_profile_edit import photo

    ana = await person(client, "Ana", "ana.dev")
    bia = await person(client, "Bia", "bia.dev")
    await client.put(f"{API}/me/avatar", json={"image": photo()}, headers=bearer(bia))
    found = (await client.get(f"{API}/users/search", params={"q": "bia.dev"}, headers=bearer(ana))).json()
    url = found[0]["avatar_url"]
    assert url.startswith("/api/v1/avatars/")
    image = await client.get(url)
    assert image.status_code == 200
    assert image.headers["content-type"] == "image/jpeg"
    assert (await client.get("/api/v1/avatars/" + "0" * 32)).status_code == 404
    assert (await client.get("/api/v1/avatars/nada")).status_code == 404


async def test_limits_against_spam(client: AsyncClient, app: FastAPI) -> None:
    app.state.settings.friend_pending_max = 2
    ana = await person(client, "Ana")
    others = [await person(client, f"P{i}") for i in range(3)]
    assert (await ask(client, ana, others[0])).status_code == 200
    assert (await ask(client, ana, others[1])).status_code == 200
    assert (await ask(client, ana, others[2])).status_code == 429


async def test_export_includes_friends(client: AsyncClient) -> None:
    ana = await person(client, "Ana", "ana.dev")
    bia = await person(client, "Bia", "bia.dev")
    await ask(client, ana, bia)
    data = (await client.get(f"{API}/me/export", headers=bearer(ana))).json()
    assert data["conta"]["public_id"] == ana["pid"]
    assert data["conta"]["document_masked"].startswith("•••.•••.•••-")
    assert data["amigos"]["pedidos_enviados"][0]["id_publico"] == bia["pid"]


async def test_looking_people_up_has_a_limit(app: FastAPI, client: AsyncClient) -> None:
    """Ninguém varre os IDs de 9 dígitos para listar quem usa o app."""
    app.state.lookup_limiter.max_attempts = 3
    me = await person(client, "Ana")
    codes = [
        (await client.get(f"{API}/users/{100_000_000 + i}", headers=bearer(me))).status_code for i in range(4)
    ]
    assert codes == [404, 404, 404, 429]
    assert (
        await client.get(f"{API}/users/search", params={"q": "@bia"}, headers=bearer(me))
    ).status_code == 429
