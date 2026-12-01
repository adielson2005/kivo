"""CPF da conta: uma pessoa, uma conta — sem guardar o CPF — e o rastro de quem tenta duplicar."""

from typing import Any

from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy import select, update

from kivo_api import documents
from kivo_api.db import utcnow
from kivo_api.legal import TERMS_VERSION
from kivo_api.models import DocumentAttempt, User
from support import API, PASSWORD, bearer, login, make_settings, refresh, signup


def make_cpf(base: str) -> str:
    """CPF válido a partir de 9 dígitos (calcula os dois verificadores)."""
    first = documents._check_digit(base)
    second = documents._check_digit(base + str(first))
    return f"{base}{first}{second}"


CPF = make_cpf("529982247")  # 529.982.247-25
OTHER = make_cpf("111444777")


def formatted(cpf: str) -> str:
    return f"{cpf[:3]}.{cpf[3:6]}.{cpf[6:9]}-{cpf[9:]}"


async def put_cpf(client: AsyncClient, auth: dict[str, Any], cpf: str) -> Any:
    return await client.put(f"{API}/me/document", json={"cpf": cpf}, headers=bearer(auth))


def test_cpf_rules() -> None:
    assert CPF == "52998224725"
    assert documents.cpf_error(CPF) is None
    assert documents.cpf_error(formatted(CPF)) is None
    assert documents.cpf_error("") == "Informe o seu CPF."
    assert documents.cpf_error("123") == "O CPF tem 11 números."
    assert documents.cpf_error("111.111.111-11") is not None  # repetido: não existe
    assert documents.cpf_error("529.982.247-24") is not None  # dígito verificador errado


def test_fingerprint_depends_on_the_secret() -> None:
    one = documents.digest(make_settings(document_pepper="a" * 40), CPF)
    same = documents.digest(make_settings(document_pepper="a" * 40), formatted(CPF))
    other = documents.digest(make_settings(document_pepper="b" * 40), CPF)
    assert one == same
    assert one != other
    assert CPF not in one


async def test_signup_does_not_ask_cpf_but_the_account_must_add_it(client: AsyncClient) -> None:
    auth = await signup(client)
    user = auth["user"]
    assert user["document_required"] is True
    assert user["document_masked"] is None
    assert 100_000_000 <= user["public_id"] <= 999_999_999

    response = await put_cpf(client, auth, formatted(CPF))
    assert response.status_code == 200, response.text
    me = response.json()
    assert me["document_required"] is False
    assert me["document_masked"] == "•••.•••.•••-25"

    # Uma vez só: trocar é com o suporte.
    again = await put_cpf(client, auth, OTHER)
    assert again.status_code == 409


async def test_cpf_is_never_stored(client: AsyncClient, app: FastAPI) -> None:
    auth = await signup(client)
    await put_cpf(client, auth, CPF)
    async with app.state.sessionmaker() as session:
        user = await session.scalar(select(User))
        assert user is not None
        stored = " ".join(str(v) for v in vars(user).values())
    assert CPF not in stored
    assert formatted(CPF) not in stored
    assert user.document_hint == "25"
    assert user.document_digest == documents.digest(app.state.settings, CPF)


async def test_one_cpf_one_account_and_the_attempt_is_tracked(client: AsyncClient, app: FastAPI) -> None:
    ana = await signup(client)
    assert (await put_cpf(client, ana, CPF)).status_code == 200

    # A mesma pessoa cria outra conta (outro e-mail): a conta nasce, mas o CPF não entra.
    copy = await signup(client, email="ana.de.novo@exemplo.com")
    response = await put_cpf(client, copy, formatted(CPF))
    assert response.status_code == 409
    body = response.json()["detail"]
    assert body["code"] == "document_taken"
    assert "outra conta" in body["errors"]["cpf"]
    me = (await client.get(f"{API}/me", headers=bearer(copy))).json()
    assert me["document_required"] is True

    async with app.state.sessionmaker() as session:
        attempt = await session.scalar(select(DocumentAttempt))
        assert attempt is not None
        assert str(attempt.user_id) == copy["user"]["id"]
        assert str(attempt.owner_id) == ana["user"]["id"]
        assert attempt.outcome == "duplicate"
        assert attempt.digest == documents.digest(app.state.settings, CPF)


async def test_insisting_with_other_peoples_cpf_locks_the_account(client: AsyncClient, app: FastAPI) -> None:
    owners = []
    for i, base in enumerate(("111222333", "222333444", "333444555", "444555666")):
        owner = await signup(client, email=f"dono{i}@exemplo.com")
        assert (await put_cpf(client, owner, make_cpf(base))).status_code == 200
        owners.append(make_cpf(base))

    intruder = await signup(client, email="intruso@exemplo.com")
    for cpf in owners[:3]:
        assert (await put_cpf(client, intruder, cpf)).status_code == 409
    locked = await put_cpf(client, intruder, owners[3])
    assert locked.status_code == 429
    assert locked.json()["detail"]["code"] == "document_locked"
    # Travada, nem um CPF livre entra (até passar o prazo ou a equipe olhar).
    assert (await put_cpf(client, intruder, make_cpf("987654321"))).status_code == 429

    async with app.state.sessionmaker() as session:
        outcomes = [
            a.outcome for a in await session.scalars(select(DocumentAttempt).order_by(DocumentAttempt.at))
        ]
    assert outcomes == ["duplicate", "duplicate", "duplicate", "locked", "locked"]


async def test_typos_are_limited_too(client: AsyncClient) -> None:
    auth = await signup(client)
    for _ in range(5):
        response = await put_cpf(client, auth, "529.982.247-24")
        assert response.status_code == 422
        assert response.json()["detail"]["errors"]["cpf"] == "Esse CPF não é válido. Confira os números."
    assert (await put_cpf(client, auth, CPF)).status_code == 429


async def test_children_do_not_give_cpf(client: AsyncClient) -> None:
    payload = {
        "name": "Bia",
        "email": "bia@exemplo.com",
        "password": PASSWORD,
        "accept_terms": True,
        "terms_version": TERMS_VERSION,
        "age_group": "kids",
        "guardian_consent": True,
    }
    auth = (await client.post(f"{API}/auth/signup", json=payload)).json()
    assert auth["user"]["document_required"] is False
    assert (await put_cpf(client, auth, CPF)).status_code == 403


async def test_deleting_the_account_frees_the_cpf(client: AsyncClient) -> None:
    ana = await signup(client)
    await put_cpf(client, ana, CPF)
    deleted = await client.request("DELETE", f"{API}/me", json={"password": PASSWORD}, headers=bearer(ana))
    assert deleted.status_code == 204

    again = await signup(client, email="ana.nova@exemplo.com")
    assert (await put_cpf(client, again, CPF)).status_code == 200


async def test_each_account_gets_its_own_public_id(client: AsyncClient) -> None:
    ids = {(await signup(client, email=f"p{i}@exemplo.com"))["user"]["public_id"] for i in range(5)}
    assert len(ids) == 5


async def test_suspended_account_cannot_sign_in_or_use_the_api(client: AsyncClient, app: FastAPI) -> None:
    auth = await signup(client)
    async with app.state.sessionmaker() as session:
        await session.execute(update(User).values(suspended_at=utcnow(), suspended_reason="Conta duplicada"))
        await session.commit()

    me = await client.get(f"{API}/me", headers=bearer(auth))
    assert me.status_code == 403
    assert me.json()["detail"]["code"] == "account_suspended"
    assert (await refresh(client, auth["tokens"]["refresh_token"])).status_code == 403
    response = await login(client)
    assert response.status_code == 403
    assert response.json()["detail"]["code"] == "account_suspended"
    # Senha errada continua dizendo só "e-mail ou senha incorretos" (não revela a suspensão).
    assert (await login(client, password="outra-senha")).status_code == 401
