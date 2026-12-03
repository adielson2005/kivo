"""CPF por país: quem é de fora cria conta sem CPF; brasileiro de VPN não escapa; pedido de
isenção revisado pela equipe."""

from typing import Any

from fastapi import FastAPI
from httpx import AsyncClient

from kivo_api.legal import TERMS_VERSION
from support import API, PASSWORD, bearer, login, with_role
from test_documents import CPF, put_cpf


async def signup_from(
    client: AsyncClient,
    email: str,
    *,
    country: str | None = None,
    timezone: str | None = None,
    locale: str | None = None,
    age_group: str | None = None,
) -> Any:
    payload: dict[str, Any] = {
        "name": "Teste",
        "email": email,
        "password": PASSWORD,
        "accept_terms": True,
        "terms_version": TERMS_VERSION,
    }
    if timezone:
        payload["timezone"] = timezone
    if locale:
        payload["locale"] = locale
    if age_group:
        payload["age_group"] = age_group
        if age_group == "kids":
            payload["guardian_consent"] = True
    headers = {"x-vercel-ip-country": country} if country else {}
    r = await client.post(f"{API}/auth/signup", json=payload, headers=headers)
    assert r.status_code == 201, r.text
    return r.json()


async def test_foreigner_signs_up_without_cpf(client: AsyncClient) -> None:
    body = await signup_from(
        client, "foreign@example.com", country="US", timezone="America/New_York", locale="en-US"
    )
    user = body["user"]
    assert user["country"] == "US"
    assert user["document_exempt"] is True
    assert user["document_required"] is False


async def test_brazilian_still_needs_cpf(client: AsyncClient) -> None:
    body = await signup_from(
        client, "br@example.com", country="BR", timezone="America/Sao_Paulo", locale="pt-BR"
    )
    user = body["user"]
    assert user["country"] == "BR"
    assert user["document_exempt"] is False
    assert user["document_required"] is True


async def test_vpn_brazilian_does_not_escape(client: AsyncClient) -> None:
    # IP nos EUA (VPN), mas o celular está no fuso de Brasília: CPF continua obrigatório.
    body = await signup_from(
        client, "vpn@example.com", country="US", timezone="America/Sao_Paulo", locale="pt-BR"
    )
    user = body["user"]
    assert user["country"] == "BR"
    assert user["document_exempt"] is False
    assert user["document_required"] is True


async def test_no_geo_defaults_to_requiring_cpf(client: AsyncClient) -> None:
    body = await signup_from(client, "nogeo@example.com", timezone="America/New_York", locale="en-US")
    user = body["user"]
    assert user["country"] is None
    assert user["document_required"] is True  # sem país na borda, não isenta


async def test_exempt_foreigner_can_use_friends(client: AsyncClient) -> None:
    body = await signup_from(
        client, "amigo@example.com", country="PT", timezone="Europe/Lisbon", locale="pt-PT"
    )
    # Amigos exige adolescente/adulto com CPF OU isento: o de fora entra sem CPF.
    r = await client.get(f"{API}/friends", headers=bearer(body))
    assert r.status_code == 200


async def test_waiver_flow_request_then_admin_approves(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    # Brasileiro por sinal, mas diz que mora fora e não tem CPF.
    body = await signup_from(
        client, "semcpf@example.com", country="BR", timezone="America/Sao_Paulo", locale="pt-BR"
    )
    assert body["user"]["document_required"] is True
    uid = body["user"]["id"]

    asked = await client.post(f"{API}/me/document/waiver", headers=bearer(body))
    assert asked.status_code == 200
    me = asked.json()
    assert me["document_waiver_pending"] is True
    assert me["document_required"] is True  # ainda pede, até a equipe decidir

    # Pedir de novo não cria outro pedido.
    again = await client.post(f"{API}/me/document/waiver", headers=bearer(body))
    assert again.status_code == 200

    waivers = (await client.get(f"{API}/admin/identity/waivers", headers=bearer(admin))).json()
    assert waivers["total"] == 1
    assert waivers["items"][0]["email"] == "semcpf@example.com"
    assert waivers["items"][0]["country"] == "BR"

    approved = await client.post(f"{API}/admin/users/{uid}/document/waiver/approve", headers=bearer(admin))
    assert approved.status_code == 200
    assert approved.json()["document_exempt"] is True

    # A conta deixa de pedir o CPF.
    fresh = (await login(client, "semcpf@example.com")).json()
    assert fresh["user"]["document_required"] is False
    assert fresh["user"]["document_exempt"] is True
    # Some da fila.
    empty = (await client.get(f"{API}/admin/identity/waivers", headers=bearer(admin))).json()
    assert empty["total"] == 0


async def test_waiver_deny_keeps_cpf_required(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    body = await signup_from(
        client, "nega@example.com", country="BR", timezone="America/Sao_Paulo", locale="pt-BR"
    )
    uid = body["user"]["id"]
    await client.post(f"{API}/me/document/waiver", headers=bearer(body))
    denied = await client.post(f"{API}/admin/users/{uid}/document/waiver/deny", headers=bearer(admin))
    assert denied.status_code == 200
    assert denied.json()["document_exempt"] is False
    fresh = (await login(client, "nega@example.com")).json()
    assert fresh["user"]["document_required"] is True
    assert fresh["user"]["document_waiver_pending"] is False


async def test_waiver_rejected_when_not_needed(client: AsyncClient) -> None:
    # Já isento (de fora): não há o que pedir.
    foreign = await signup_from(
        client, "ja-isento@example.com", country="US", timezone="America/New_York", locale="en-US"
    )
    r = await client.post(f"{API}/me/document/waiver", headers=bearer(foreign))
    assert r.status_code == 409


async def test_admin_release_also_revokes_exemption(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    foreign = await signup_from(
        client, "revoga@example.com", country="US", timezone="America/New_York", locale="en-US"
    )
    uid = foreign["user"]["id"]
    assert foreign["user"]["document_exempt"] is True
    released = await client.request("DELETE", f"{API}/admin/users/{uid}/document", headers=bearer(admin))
    assert released.status_code == 200
    assert released.json()["document_exempt"] is False
    fresh = (await login(client, "revoga@example.com")).json()
    assert fresh["user"]["document_required"] is True


async def test_approve_rejected_when_cpf_already_set(app: FastAPI, client: AsyncClient) -> None:
    admin = await with_role(app, client, "admin@exemplo.com", "admin")
    body = await signup_from(
        client, "comcpf@example.com", country="BR", timezone="America/Sao_Paulo", locale="pt-BR"
    )
    await put_cpf(client, body, CPF)
    uid = body["user"]["id"]
    r = await client.post(f"{API}/admin/users/{uid}/document/waiver/approve", headers=bearer(admin))
    assert r.status_code == 409
