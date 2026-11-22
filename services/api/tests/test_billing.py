"""
Planos pagos com o Mercado Pago, sem rede: um Mercado Pago falso (httpx.MockTransport) responde
como a API real. Cobre a segurança: preço do servidor, assinatura dos avisos, aviso repetido,
valor adulterado, estorno, menores de idade, família, escola e permissões do painel.
"""

import hashlib
import hmac
import itertools
import json
import re
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import httpx
import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import select, update

from kivo_api.billing.mercadopago import MercadoPago, verify_signature
from kivo_api.billing.offers import PRICES
from kivo_api.config import Settings
from kivo_api.models import AuditEntry, User
from support import API, PASSWORD, bearer, make_settings, signup, with_role

SECRET = "segredo-dos-avisos"
APP_PLANS = Path(__file__).resolve().parents[3] / "apps" / "mobile" / "src" / "content" / "plans.ts"


class FakeMercadoPago:
    """O pedaço da API do Mercado Pago que a API do Kivo Lab usa."""

    def __init__(self) -> None:
        self.ids = itertools.count(1000)
        self.preferences: dict[str, dict[str, Any]] = {}
        self.preapprovals: dict[str, dict[str, Any]] = {}
        self.payments: dict[str, dict[str, Any]] = {}
        self.refunds: list[str] = []
        self.down = False

    def handler(self, request: httpx.Request) -> httpx.Response:
        if self.down:
            return httpx.Response(503)
        assert request.headers["Authorization"] == "Bearer TEST-token"
        path, method = request.url.path, request.method
        body = json.loads(request.content) if request.content else {}
        if method == "POST" and path == "/checkout/preferences":
            assert request.headers.get("X-Idempotency-Key")
            pid = f"pref-{next(self.ids)}"
            self.preferences[pid] = body
            return httpx.Response(201, json={"id": pid, "init_point": f"https://mp.test/checkout/{pid}"})
        if method == "POST" and path == "/preapproval":
            assert request.headers.get("X-Idempotency-Key")
            pid = f"pa{next(self.ids)}"
            self.preapprovals[pid] = {**body, "id": pid}
            return httpx.Response(
                201, json={"id": pid, "init_point": f"https://mp.test/sub/{pid}", "status": "pending"}
            )
        if path == "/v1/payments/search":
            ref = request.url.params["external_reference"]
            found = [p for p in self.payments.values() if p["external_reference"] == ref]
            return httpx.Response(200, json={"results": found[::-1]})
        if match := re.fullmatch(r"/v1/payments/(\w+)/refunds", path):
            self.refunds.append(match.group(1))
            self.payments[match.group(1)]["status"] = "refunded"
            return httpx.Response(201, json={"id": 1})
        if match := re.fullmatch(r"/v1/payments/(\w+)", path):
            payment = self.payments.get(match.group(1))
            return httpx.Response(200, json=payment) if payment else httpx.Response(404)
        if match := re.fullmatch(r"/preapproval/(\w+)", path):
            item = self.preapprovals.get(match.group(1))
            if item is None:
                return httpx.Response(404)
            if method == "PUT":
                item["status"] = body["status"]
            return httpx.Response(200, json=item)
        return httpx.Response(404)

    def pay(self, reference: str, amount_cents: int, status: str = "approved", currency: str = "BRL") -> str:
        pid = str(next(self.ids))
        self.payments[pid] = {
            "id": pid,
            "status": status,
            "external_reference": reference,
            "currency_id": currency,
            "transaction_amount": amount_cents / 100,
            "payment_type_id": "bank_transfer",
        }
        return pid

    def authorize(self, preapproval_id: str) -> None:
        nxt = (datetime.now(UTC) + timedelta(days=30)).isoformat()
        self.preapprovals[preapproval_id].update({"status": "authorized", "next_payment_date": nxt})


@pytest.fixture
def settings() -> Settings:
    return make_settings(
        mercadopago_access_token="TEST-token",
        mercadopago_webhook_secret=SECRET,
        app_url="https://app.test",
        paid_plans_open=True,
    )


@pytest.fixture
async def mp(app: FastAPI) -> AsyncIterator[FakeMercadoPago]:
    fake = FakeMercadoPago()
    app.state.mercadopago = MercadoPago("TEST-token", transport=httpx.MockTransport(fake.handler))
    yield fake
    await app.state.mercadopago.aclose()


async def adult(client: AsyncClient, email: str = "ana@exemplo.com", age: str = "adults") -> dict[str, str]:
    headers = bearer(await signup(client, email=email))
    await client.put(f"{API}/me/profile", json={"age_group": age, "guardian_consent": True}, headers=headers)
    return headers


def signed(data_id: str, request_id: str = "req-1", secret: str = SECRET) -> dict[str, str]:
    ts = "1700000000"
    manifest = f"id:{data_id.lower()};request-id:{request_id};ts:{ts};"
    v1 = hmac.new(secret.encode(), manifest.encode(), hashlib.sha256).hexdigest()
    return {"x-signature": f"ts={ts},v1={v1}", "x-request-id": request_id}


async def notify(
    client: AsyncClient, topic: str, data_id: str, request_id: str = "req-1", secret: str = SECRET
) -> int:
    response = await client.post(
        f"{API}/billing/webhook?type={topic}&data.id={data_id}",
        json={"type": topic, "data": {"id": data_id}},
        headers=signed(data_id, request_id, secret),
    )
    return response.status_code


async def buy(client: AsyncClient, mp: FakeMercadoPago, headers: dict[str, str], offer: str) -> str:
    response = await client.post(
        f"{API}/billing/checkout", json={"offer_id": offer, "amount_cents": 1}, headers=headers
    )
    assert response.status_code == 200, response.text
    pref = response.json()["url"].rsplit("/", 1)[1]
    # Compra única: a referência da compra. Mensal: o id da assinatura no Mercado Pago.
    return str(mp.preferences[pref]["external_reference"]) if pref in mp.preferences else pref


def test_signature_check() -> None:
    headers = signed("123")
    assert verify_signature(SECRET, headers["x-signature"], "req-1", "123")
    assert not verify_signature(SECRET, headers["x-signature"], "req-2", "123")  # outro aviso
    assert not verify_signature(SECRET, headers["x-signature"], "req-1", "124")  # outro pagamento
    assert not verify_signature("outra", headers["x-signature"], "req-1", "123")
    assert not verify_signature(SECRET, None, "req-1", "123")
    assert not verify_signature(SECRET, "ts=1", "req-1", "123")


def test_server_prices_match_the_app() -> None:
    """Se só um lado mudar o preço, o app mostraria um valor e cobraria outro."""
    text = APP_PLANS.read_text(encoding="utf-8")
    for plan, (monthly, annual) in PRICES.items():
        block = re.search(rf"id: '{plan}',[\s\S]*?monthlyCents: (\d+),\s*annualCents: (\d+)", text)
        assert block, f"plano {plan} não está em plans.ts"
        assert (int(block.group(1)), int(block.group(2))) == (monthly, annual), plan


async def test_offers_are_public_and_priced_by_the_server(client: AsyncClient) -> None:
    data = (await client.get(f"{API}/billing/offers")).json()
    assert data["enabled"] is True
    offers = {o["id"]: o for o in data["offers"]}
    assert offers["pro-mensal"] == {
        "id": "pro-mensal",
        "plan": "pro",
        "plan_name": "Pro",
        "kind": "subscription",
        "months": 1,
        "amount_cents": 1490,
        "methods": ["card"],
        "label": "mensal",
    }
    assert offers["max-pix-3m"]["amount_cents"] == 3990 * 3
    assert offers["family-anual"]["months"] == 12


async def test_nothing_is_charged_or_faked_without_credentials(client: AsyncClient) -> None:
    client_app: Any = client._transport.app  # type: ignore[attr-defined]
    client_app.state.mercadopago = None
    headers = await adult(client)
    response = await client.post(f"{API}/billing/checkout", json={"offer_id": "pro-anual"}, headers=headers)
    assert response.status_code == 503
    assert "Nada foi cobrado" in response.json()["detail"]["message"]
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["plan"] == "free"


async def test_only_adults_buy(client: AsyncClient, mp: FakeMercadoPago) -> None:
    for i, age in enumerate(["teens", "kids"]):
        headers = await adult(client, email=f"menor{i}@exemplo.com", age=age)
        response = await client.post(
            f"{API}/billing/checkout", json={"offer_id": "pro-anual"}, headers=headers
        )
        assert response.status_code == 403
        assert "responsável" in response.json()["detail"]["message"]
    assert not mp.preferences


async def test_checkout_uses_server_price_and_methods(client: AsyncClient, mp: FakeMercadoPago) -> None:
    headers = await adult(client)
    ref = await buy(client, mp, headers, "pro-anual")
    pref = next(iter(mp.preferences.values()))
    assert pref["items"][0]["unit_price"] == 149.0  # o "amount_cents": 1 do pedido foi ignorado
    assert pref["external_reference"] == ref
    assert "ana@exemplo.com" not in json.dumps(pref)  # nada da conta vai na compra única
    excluded = {t["id"] for t in pref["payment_methods"]["excluded_payment_types"]}
    assert excluded == {"atm"}
    assert pref["back_urls"]["success"].startswith("https://app.test/plans?pagamento=")

    await buy(client, mp, headers, "high-pix-1m")
    pix = list(mp.preferences.values())[-1]
    excluded = {t["id"] for t in pix["payment_methods"]["excluded_payment_types"]}
    assert "bank_transfer" not in excluded and {"credit_card", "ticket"} <= excluded
    assert pix["items"][0]["unit_price"] == 24.9

    unknown = await client.post(f"{API}/billing/checkout", json={"offer_id": "pro-gratis"}, headers=headers)
    assert unknown.status_code == 404


async def test_paid_notification_grants_the_plan_once(client: AsyncClient, mp: FakeMercadoPago) -> None:
    headers = await adult(client)
    ref = await buy(client, mp, headers, "pro-anual")
    payment = mp.pay(ref, 14900)

    assert await notify(client, "payment", payment, secret="forjado") == 401
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["plan"] == "free"

    assert await notify(client, "payment", payment) == 200
    plan = (await client.get(f"{API}/me/plan", headers=headers)).json()
    assert plan["plan"] == "pro" and plan["source"] == "subscription"
    until = plan["until"]
    assert datetime.fromisoformat(until) > datetime.now(UTC) + timedelta(days=360)

    # O mesmo aviso de novo, e outro aviso do mesmo pagamento: o prazo não estende duas vezes.
    assert await notify(client, "payment", payment) == 200
    assert await notify(client, "payment", payment, request_id="req-2") == 200
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["until"] == until
    status = (await client.get(f"{API}/billing/checkout/{ref}", headers=headers)).json()["status"]
    assert status == "paid"


async def test_return_from_checkout_confirms_without_webhook(
    client: AsyncClient, mp: FakeMercadoPago
) -> None:
    """O aviso não chegou: ao voltar do checkout, o servidor confere direto no Mercado Pago."""
    headers = await adult(client)
    ref = await buy(client, mp, headers, "pro-pix-1m")
    url = f"{API}/billing/checkout/{ref}"
    assert (await client.get(url, headers=headers)).json()["status"] != "paid"

    mp.pay(ref, 999, status="approved")  # valor errado: não libera
    assert (await client.get(url, headers=headers)).json()["status"] != "paid"
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["plan"] == "free"

    mp.pay(ref, 1490)
    assert (await client.get(url, headers=headers)).json()["status"] == "paid"
    plan = (await client.get(f"{API}/me/plan", headers=headers)).json()
    assert plan["plan"] == "pro"
    until = plan["until"]
    assert (await client.get(url, headers=headers)).json()["status"] == "paid"
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["until"] == until

    # Compra de outra conta: não aparece.
    other = await adult(client, email="bia@exemplo.com")
    assert (await client.get(url, headers=other)).status_code == 404

    # Mercado Pago fora do ar: a consulta responde do mesmo jeito, sem mudar nada.
    ref2 = await buy(client, mp, headers, "high-pix-1m")
    mp.down = True
    assert (await client.get(f"{API}/billing/checkout/{ref2}", headers=headers)).status_code == 200
    mp.down = False


async def test_signature_with_id_only_in_body(client: AsyncClient, mp: FakeMercadoPago) -> None:
    """Aviso sem data.id na URL: a assinatura é conferida com o id do corpo."""
    response = await client.post(
        f"{API}/billing/webhook", json={"type": "payment", "data": {"id": "555"}}, headers=signed("555")
    )
    assert response.status_code == 200


async def test_unknown_resource_is_acknowledged(client: AsyncClient, mp: FakeMercadoPago) -> None:
    """Aviso de um pagamento que o Mercado Pago não conhece (ex.: simulação do painel): 200, nada muda."""
    assert await notify(client, "payment", "123456789") == 200
    mp.down = True  # Mercado Pago fora do ar: 500, para o aviso vir de novo depois.
    assert await notify(client, "payment", "987654321") == 500


async def test_tampered_amount_is_refused(app: FastAPI, client: AsyncClient, mp: FakeMercadoPago) -> None:
    headers = await adult(client)
    ref = await buy(client, mp, headers, "max-anual")
    payment = mp.pay(ref, 100)  # alguém pagou R$ 1,00 por um plano de R$ 399
    assert await notify(client, "payment", payment) == 200
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["plan"] == "free"
    async with app.state.sessionmaker() as session:
        actions = (await session.scalars(select(AuditEntry.action))).all()
    assert "billing.mismatch" in actions


async def test_refund_removes_access(app: FastAPI, client: AsyncClient, mp: FakeMercadoPago) -> None:
    headers = await adult(client)
    ref = await buy(client, mp, headers, "pro-pix-1m")
    payment = mp.pay(ref, 1490)
    await notify(client, "payment", payment)
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["plan"] == "pro"

    admin = bearer(await with_role(app, client, "admin@exemplo.com", "admin"))
    support = bearer(await with_role(app, client, "suporte@exemplo.com", "support"))
    payments = (await client.get(f"{API}/admin/billing/payments", headers=support)).json()
    assert payments[0]["amount_cents"] == 1490
    forbidden = await client.post(f"{API}/admin/billing/payments/{payments[0]['id']}/refund", headers=support)
    assert forbidden.status_code == 403
    refunded = await client.post(f"{API}/admin/billing/payments/{payments[0]['id']}/refund", headers=admin)
    assert refunded.status_code == 200
    assert mp.refunds == [payment]
    assert (await client.get(f"{API}/me/plan", headers=headers)).json()["plan"] == "free"


async def test_monthly_subscription_and_cancel(client: AsyncClient, mp: FakeMercadoPago) -> None:
    headers = await adult(client)
    pa = await buy(client, mp, headers, "high-mensal")
    created = mp.preapprovals[pa]
    assert created["auto_recurring"]["transaction_amount"] == 24.9
    assert created["payer_email"] == "ana@exemplo.com"

    mp.authorize(pa)
    assert await notify(client, "subscription_preapproval", pa) == 200
    plan = (await client.get(f"{API}/me/plan", headers=headers)).json()
    assert plan["plan"] == "high"
    sub = plan["subscriptions"][0]
    assert sub["renews"] is True

    again = await client.post(f"{API}/billing/checkout", json={"offer_id": "max-mensal"}, headers=headers)
    assert again.status_code == 409

    canceled = await client.post(
        f"{API}/billing/cancel", json={"subscription_id": sub["id"]}, headers=headers
    )
    assert canceled.status_code == 200
    assert mp.preapprovals[pa]["status"] == "cancelled"
    plan = (await client.get(f"{API}/me/plan", headers=headers)).json()
    assert plan["plan"] == "high"  # vale até o fim do período pago
    assert plan["subscriptions"][0]["renews"] is False


async def test_family_plan(client: AsyncClient, mp: FakeMercadoPago) -> None:
    owner = await adult(client, email="mae@exemplo.com")
    kid = await adult(client, email="filho@exemplo.com", age="kids")
    no_plan = await client.post(f"{API}/family/invites", headers=owner)
    assert no_plan.status_code == 403

    ref = await buy(client, mp, owner, "family-anual")
    await notify(client, "payment", mp.pay(ref, 29900))
    code = (await client.post(f"{API}/family/invites", headers=owner)).json()["code"]

    assert (
        await client.post(f"{API}/family/join", json={"code": "ZZZZ-ZZZZ"}, headers=kid)
    ).status_code == 404
    joined = await client.post(f"{API}/family/join", json={"code": code.lower()}, headers=kid)
    assert joined.status_code == 200, joined.text
    assert joined.json()["plan"] == "pro" and joined.json()["source"] == "family"
    # Convite é de uso único.
    other = await adult(client, email="tio@exemplo.com")
    assert (await client.post(f"{API}/family/join", json={"code": code}, headers=other)).status_code == 404

    family = (await client.get(f"{API}/me/plan", headers=owner)).json()["family"]
    assert family["role"] == "owner" and len(family["members"]) == 1
    assert (await client.post(f"{API}/family/leave", headers=kid)).status_code == 204
    assert (await client.get(f"{API}/me/plan", headers=kid)).json()["plan"] == "free"


async def test_codes_cannot_be_guessed(client: AsyncClient) -> None:
    headers = await adult(client)
    codes = [
        (
            await client.post(f"{API}/family/join", json={"code": f"AAAA-AA{i:02d}"}, headers=headers)
        ).status_code
        for i in range(10)
    ]
    assert codes[:8] == [404] * 8
    assert codes[-1] == 429


async def test_school_plan(app: FastAPI, client: AsyncClient, mp: FakeMercadoPago) -> None:
    admin = bearer(await with_role(app, client, "admin@exemplo.com", "admin"))
    student_a = await adult(client, email="a@escola.com", age="teens")
    student_b = await adult(client, email="b@escola.com", age="kids")

    assert (
        await client.post(f"{API}/admin/orgs", json={"name": "Escola", "seats": 1}, headers=student_a)
    ).status_code == 403
    org = (
        await client.post(
            f"{API}/admin/orgs",
            json={"name": "EMEF Parauapebas", "seats": 1, "plan_id": "pro"},
            headers=admin,
        )
    ).json()
    code = (await client.post(f"{API}/admin/orgs/{org['id']}/code", headers=admin)).json()["code"]

    # Sem pagamento ainda: o código não vale.
    assert (
        await client.post(f"{API}/school/join", json={"code": code}, headers=student_a)
    ).status_code == 404
    link = await client.post(f"{API}/admin/orgs/{org['id']}/checkout", json={"months": 10}, headers=admin)
    assert link.status_code == 200
    assert link.json()["amount_cents"] == 1 * 490 * 10
    ref = next(iter(mp.preferences.values()))["external_reference"]
    await notify(client, "payment", mp.pay(ref, 4900))

    joined = await client.post(f"{API}/school/join", json={"code": code}, headers=student_a)
    assert joined.status_code == 200 and joined.json()["source"] == "school"
    full = await client.post(f"{API}/school/join", json={"code": code}, headers=student_b)
    assert full.status_code == 409

    manual = await client.post(
        f"{API}/admin/orgs/{org['id']}/activate", json={"months": 2, "note": "empenho 123"}, headers=admin
    )
    assert manual.status_code == 200
    async with app.state.sessionmaker() as session:
        actions = set((await session.scalars(select(AuditEntry.action))).all())
    assert {"org.create", "org.code", "org.checkout", "org.activate"} <= actions


async def test_school_request(client: AsyncClient) -> None:
    headers = await adult(client)
    body = {
        "institution": "EMEF X",
        "contact_name": "Diretora",
        "contact_email": "dir@escola.com",
        "city": "Parauapebas",
        "students": 300,
    }
    assert (await client.post(f"{API}/school/requests", json=body, headers=headers)).status_code == 201
    bad = await client.post(
        f"{API}/school/requests", json={**body, "contact_email": "sem-arroba"}, headers=headers
    )
    assert bad.status_code == 422


async def test_deleting_the_account_cancels_the_renewal_first(
    app: FastAPI, client: AsyncClient, mp: FakeMercadoPago
) -> None:
    headers = await adult(client)
    pa = await buy(client, mp, headers, "pro-mensal")
    mp.authorize(pa)
    await notify(client, "subscription_preapproval", pa)

    mp.down = True
    kept = await client.request("DELETE", f"{API}/me", json={"password": PASSWORD}, headers=headers)
    assert kept.status_code == 502
    async with app.state.sessionmaker() as session:
        assert await session.scalar(select(User).where(User.email == "ana@exemplo.com")) is not None

    mp.down = False
    export = (await client.get(f"{API}/me/export", headers=headers)).json()
    assert export["assinaturas"][0]["plano"] == "pro"
    gone = await client.request("DELETE", f"{API}/me", json={"password": PASSWORD}, headers=headers)
    assert gone.status_code == 204
    assert mp.preapprovals[pa]["status"] == "cancelled"


async def test_checkout_is_rate_limited(app: FastAPI, client: AsyncClient, mp: FakeMercadoPago) -> None:
    headers = await adult(client)
    async with app.state.sessionmaker() as session:
        await session.execute(update(User).values(age_group="adults"))
        await session.commit()
    codes = [
        (
            await client.post(f"{API}/billing/checkout", json={"offer_id": "pro-pix-1m"}, headers=headers)
        ).status_code
        for _ in range(9)
    ]
    assert codes[:8] == [200] * 8 and codes[8] == 429


async def test_closed_paid_plans_refuse_new_purchases(
    app: FastAPI, client: AsyncClient, mp: FakeMercadoPago
) -> None:
    """Planos fechados: nenhuma compra nova chega ao Mercado Pago; as ofertas saem desligadas."""
    app.state.settings = app.state.settings.model_copy(update={"paid_plans_open": False})
    headers = await adult(client)
    offers = (await client.get(f"{API}/billing/offers")).json()
    assert offers["enabled"] is False
    response = await client.post(f"{API}/billing/checkout", json={"offer_id": "pro-anual"}, headers=headers)
    assert response.status_code == 403
    assert "fechados" in response.json()["detail"]["message"]
    assert not mp.preferences and not mp.preapprovals
