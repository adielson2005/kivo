"""Entrar com Google: token conferido, conta nova com consentimento, ligação e exclusão."""

import time
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import FastAPI
from httpx import AsyncClient

from kivo_api import google as google_module
from kivo_api.google import GoogleIdentity, GoogleTokenError, identity_from_claims, make_google_verifier
from kivo_api.legal import TERMS_VERSION
from support import API, bearer, login, signup

ANA = GoogleIdentity(sub="google-ana-123", email="Ana@Exemplo.com", name="Ana")
BIA = GoogleIdentity(
    sub="google-bia-456", email="bia@exemplo.com", name="Beatriz Souza Lima da Silva Pereira"
)
#: Token falso -> identidade (o verificador de verdade confere a assinatura do Google).
TOKENS = {
    "token-ana-xxxxxxxxxxxx": ANA,
    "token-bia-xxxxxxxxxxxx": BIA,
    "token-ana-outra-xxxxxx": GoogleIdentity(sub="google-outra-789", email="ana@exemplo.com", name="Ana"),
}
CONSENT: dict[str, Any] = {"accept_terms": True, "terms_version": TERMS_VERSION, "age_group": "adults"}


def fake_verifier(token: str) -> GoogleIdentity:
    if token not in TOKENS:
        raise GoogleTokenError("token inválido")
    return TOKENS[token]


@pytest.fixture
def google_on(app: FastAPI) -> None:
    app.state.google_verifier = fake_verifier


async def google(client: AsyncClient, token: str, **extra: Any) -> Any:
    return await client.post(f"{API}/auth/google", json={"id_token": token, **extra})


async def test_off_without_client_id(client: AsyncClient) -> None:
    response = await google(client, "token-ana-xxxxxxxxxxxx")
    assert response.status_code == 503
    assert make_google_verifier([]) is None
    assert make_google_verifier([""]) is None


async def test_invalid_token_is_refused(client: AsyncClient, google_on: None) -> None:
    response = await google(client, "token-falso-xxxxxxxxxx")
    assert response.status_code == 401
    assert "Google" in response.json()["detail"]["message"]


async def test_first_time_asks_for_the_signup_fields(client: AsyncClient, google_on: None) -> None:
    """LGPD: conta nova pelo Google também precisa do aceite dos Termos e da faixa etária."""
    first = await google(client, "token-bia-xxxxxxxxxxxx")
    assert first.status_code == 409
    detail = first.json()["detail"]
    assert detail["code"] == "signup_required"
    assert detail["email"] == "bia@exemplo.com"
    assert detail["name"] == "Beatriz Souza Lima da Silv"[:24]  # o nome sugerido cabe no limite

    old_terms = await google(client, "token-bia-xxxxxxxxxxxx", accept_terms=True, terms_version="velha")
    assert old_terms.status_code == 422
    assert set(old_terms.json()["detail"]["errors"]) == {"terms"}

    kid = await google(client, "token-bia-xxxxxxxxxxxx", **(CONSENT | {"age_group": "kids"}))
    assert kid.status_code == 422
    assert "guardian_consent" in kid.json()["detail"]["errors"]

    created = await google(client, "token-bia-xxxxxxxxxxxx", **(CONSENT | {"name": "Bia"}))
    assert created.status_code == 200, created.text
    user = created.json()["user"]
    assert user["name"] == "Bia"
    assert user["email"] == "bia@exemplo.com"
    assert user["has_password"] is False
    assert user["google_linked"] is True
    assert user["terms_version"] == TERMS_VERSION

    again = await google(client, "token-bia-xxxxxxxxxxxx")
    assert again.status_code == 200
    assert again.json()["user"]["id"] == user["id"]

    # Conta só do Google não entra por senha (e a resposta não revela isso).
    no_password = await login(client, "bia@exemplo.com", "qualquer-coisa")
    assert no_password.status_code == 401
    assert no_password.json()["detail"]["message"] == "E-mail ou senha incorretos."


async def test_links_google_to_an_existing_account_with_the_same_email(
    client: AsyncClient, google_on: None
) -> None:
    created = await signup(client, email="ana@exemplo.com")
    linked = await google(client, "token-ana-xxxxxxxxxxxx")
    assert linked.status_code == 200
    user = linked.json()["user"]
    assert user["id"] == created["user"]["id"]
    assert user["has_password"] is True
    assert user["google_linked"] is True
    assert (await login(client)).status_code == 200  # a senha continua valendo

    # Outra conta Google com o mesmo e-mail não toma a ligação.
    other = await google(client, "token-ana-outra-xxxxxx")
    assert other.status_code == 409


async def test_google_only_account_is_deleted_by_signing_in_again(
    client: AsyncClient, google_on: None
) -> None:
    auth = (await google(client, "token-bia-xxxxxxxxxxxx", **CONSENT)).json()
    headers = bearer(auth)

    no_proof = await client.request("DELETE", f"{API}/me", json={}, headers=headers)
    assert no_proof.status_code == 403
    wrong = await client.request(
        "DELETE", f"{API}/me", json={"google_id_token": "token-ana-xxxxxxxxxxxx"}, headers=headers
    )
    assert wrong.status_code == 403
    gone = await client.request(
        "DELETE", f"{API}/me", json={"google_id_token": "token-bia-xxxxxxxxxxxx"}, headers=headers
    )
    assert gone.status_code == 204
    assert (await google(client, "token-bia-xxxxxxxxxxxx")).status_code == 409  # conta nova de novo


def test_claims_need_a_verified_email_from_google() -> None:
    base = {"iss": "https://accounts.google.com", "sub": "1", "email": "a@b.com", "email_verified": True}
    assert identity_from_claims(base).email == "a@b.com"
    for bad in ({"email_verified": False}, {"iss": "https://evil.example"}, {"email": ""}, {"sub": ""}):
        with pytest.raises(GoogleTokenError):
            identity_from_claims(base | bad)


def test_real_verifier_checks_signature_audience_and_expiry(monkeypatch: pytest.MonkeyPatch) -> None:
    """O verificador de verdade, com chaves geradas aqui no lugar das do Google."""
    google_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    attacker_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    class FakeKeys:
        def __init__(self, *_: Any, **__: Any) -> None:
            pass

        def get_signing_key_from_jwt(self, _token: str) -> Any:
            return type("Key", (), {"key": google_key.public_key()})()

    monkeypatch.setattr(google_module.jwt, "PyJWKClient", FakeKeys)
    verify = make_google_verifier(["web-client-id"])
    assert verify is not None

    now = int(time.time())
    claims = {
        "iss": "https://accounts.google.com",
        "aud": "web-client-id",
        "sub": "123",
        "email": "a@b.com",
        "email_verified": True,
        "iat": now,
        "exp": now + 600,
        "given_name": "Ana",
    }
    assert verify(jwt.encode(claims, google_key, algorithm="RS256")) == GoogleIdentity(
        "123", "a@b.com", "Ana"
    )
    for key, override in [
        (attacker_key, {}),  # assinatura de outra chave
        (google_key, {"aud": "outro-app"}),  # token feito para outro app
        (google_key, {"exp": now - 3600}),  # vencido
    ]:
        with pytest.raises(GoogleTokenError):
            verify(jwt.encode(claims | override, key, algorithm="RS256"))
