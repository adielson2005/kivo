"""Painel > Segurança: tentativas de conta duplicada pelo CPF, suspender e liberar o CPF."""

from fastapi import FastAPI
from httpx import AsyncClient

from support import API, bearer, login, signup, with_role
from test_documents import CPF, put_cpf


async def test_panel_sees_duplicate_attempts(app: FastAPI, client: AsyncClient) -> None:
    support = await with_role(app, client, "suporte@exemplo.com", "support")
    student = await with_role(app, client, "aluno@exemplo.com", "student")
    ana = await signup(client, email="ana@exemplo.com")
    await put_cpf(client, ana, CPF)
    copy1 = await signup(client, email="copia1@exemplo.com")
    copy2 = await signup(client, email="copia2@exemplo.com")
    await put_cpf(client, copy1, CPF)
    await put_cpf(client, copy2, CPF)

    assert (await client.get(f"{API}/admin/identity/attempts", headers=bearer(student))).status_code == 403
    page = (await client.get(f"{API}/admin/identity/attempts", headers=bearer(support))).json()
    assert page["total"] == 2
    newest = page["items"][0]
    assert newest["user"]["email"] == "copia2@exemplo.com"
    assert newest["owner"]["email"] == "ana@exemplo.com"
    assert newest["accounts_tried"] == 2  # duas contas diferentes tentaram o mesmo CPF
    assert newest["outcome"] == "duplicate"
    assert "digest" not in newest  # nem a impressão sai da API

    detail = (await client.get(f"{API}/admin/users/{ana['user']['id']}", headers=bearer(support))).json()
    assert detail["document_masked"] == "•••.•••.•••-25"
    assert detail["has_document"] is True
    assert len(detail["document_attempts"]) == 2  # contra o CPF dela

    listed = (
        await client.get(
            f"{API}/admin/users", params={"q": str(ana["user"]["public_id"])}, headers=bearer(support)
        )
    ).json()
    assert [u["email"] for u in listed["items"]] == ["ana@exemplo.com"]


async def test_admin_suspends_and_reactivates(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    support = await with_role(app, client, "suporte@exemplo.com", "support")
    ana = await signup(client, email="ana@exemplo.com")
    path = f"{API}/admin/users/{ana['user']['id']}"

    denied = await client.post(f"{path}/suspend", json={"reason": "Conta duplicada"}, headers=bearer(support))
    assert denied.status_code == 403
    me = await client.post(
        f"{API}/admin/users/{admin['user']['id']}/suspend", json={"reason": "teste"}, headers=bearer(admin)
    )
    assert me.status_code == 409  # a própria conta, não

    done = await client.post(f"{path}/suspend", json={"reason": "Conta duplicada"}, headers=bearer(admin))
    assert done.status_code == 200, done.text
    assert done.json()["suspended"] is True
    assert (await client.get(f"{API}/me", headers=bearer(ana))).status_code == 403
    assert (await login(client, "ana@exemplo.com")).status_code == 403
    detail = (await client.get(path, headers=bearer(admin))).json()
    assert detail["suspended_reason"] == "Conta duplicada"
    assert detail["history"][0]["action"] == "user.suspend"

    assert (await client.post(f"{path}/unsuspend", headers=bearer(admin))).json()["suspended"] is False
    assert (await login(client, "ana@exemplo.com")).status_code == 200


async def test_admin_releases_a_cpf(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    thief = await signup(client, email="usou@exemplo.com")
    await put_cpf(client, thief, CPF)
    owner = await signup(client, email="dona@exemplo.com")
    assert (await put_cpf(client, owner, CPF)).status_code == 409

    released = await client.delete(f"{API}/admin/users/{thief['user']['id']}/document", headers=bearer(admin))
    assert released.json()["has_document"] is False
    assert (await put_cpf(client, owner, CPF)).status_code == 200
    me = (await client.get(f"{API}/me", headers=bearer(thief))).json()
    assert me["document_required"] is True
