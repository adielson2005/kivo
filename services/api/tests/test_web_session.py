"""
Sessão do app web: o token de renovação só num cookie HttpOnly (nunca no JSON nem no
localStorage). Ver kivo_api/webcookie.py.
"""

from typing import Any

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from kivo_api.db import Base
from kivo_api.legal import TERMS_VERSION
from kivo_api.main import create_app
from support import API, PASSWORD, make_settings, signup

WEB = {"X-Kivo-Client": "web"}
COOKIE = "kivo_refresh"


async def web_signup(client: AsyncClient) -> Any:
    payload = {
        "name": "Ana",
        "email": "ana@exemplo.com",
        "password": PASSWORD,
        "accept_terms": True,
        "terms_version": TERMS_VERSION,
    }
    return await client.post(f"{API}/auth/signup", json=payload, headers=WEB)


async def test_web_gets_the_refresh_token_only_in_an_httponly_cookie(client: AsyncClient) -> None:
    response = await web_signup(client)
    assert response.status_code == 201
    assert response.json()["tokens"]["refresh_token"] == ""
    cookie = response.headers["set-cookie"]
    assert cookie.startswith(f"{COOKIE}=")
    for flag in ("HttpOnly", "Path=/api/v1/auth", "SameSite=strict", "Max-Age="):
        assert flag.lower() in cookie.lower(), flag

    # Renova pelo cookie, com o corpo vazio; o cookie troca a cada renovação.
    old = client.cookies.get(COOKIE)
    renewed = await client.post(f"{API}/auth/refresh", json={}, headers=WEB)
    assert renewed.status_code == 200
    assert renewed.json()["refresh_token"] == ""
    assert renewed.json()["access_token"]
    assert client.cookies.get(COOKIE) != old

    # Sair revoga a sessão e apaga o cookie.
    current = client.cookies.get(COOKIE)
    assert (await client.post(f"{API}/auth/logout", headers=WEB)).status_code == 204
    assert client.cookies.get(COOKIE) is None
    client.cookies.set(COOKIE, current or "", path="/api/v1/auth")
    assert (await client.post(f"{API}/auth/refresh", json={}, headers=WEB)).status_code == 401


async def test_cookie_is_ignored_without_the_web_header(client: AsyncClient) -> None:
    """Sem o cabeçalho (que outro site não consegue mandar, por causa do CORS), o cookie não vale."""
    assert (await web_signup(client)).status_code == 201
    response = await client.post(f"{API}/auth/refresh", json={})
    assert response.status_code == 401


async def test_phones_keep_getting_the_token_in_the_body(client: AsyncClient) -> None:
    auth = await signup(client)
    assert len(auth["tokens"]["refresh_token"]) > 20


async def test_old_site_token_moves_into_the_cookie(client: AsyncClient) -> None:
    """Quem tinha o token no localStorage (site antigo) troca por um par novo e passa ao cookie."""
    legacy = (await signup(client))["tokens"]["refresh_token"]
    response = await client.post(f"{API}/auth/refresh", json={"refresh_token": legacy}, headers=WEB)
    assert response.status_code == 200
    assert response.json()["refresh_token"] == ""
    assert client.cookies.get(COOKIE)


async def test_expired_session_clears_the_cookie(client: AsyncClient) -> None:
    client.cookies.set(COOKIE, "x" * 40, path="/api/v1/auth")
    response = await client.post(f"{API}/auth/refresh", json={}, headers=WEB)
    assert response.status_code == 401
    assert (
        'kivo_refresh=""' in response.headers["set-cookie"] or "Max-Age=0" in response.headers["set-cookie"]
    )


async def test_cookie_is_secure_on_a_server() -> None:
    # Como num servidor (staging), mas no banco dos testes.
    settings = make_settings().model_copy(update={"env": "staging"})
    app: FastAPI = create_app(settings)
    async with app.state.engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="https://test") as http:
        response = await web_signup(http)
        cookie = response.headers["set-cookie"]
        assert cookie.startswith("__Secure-kivo_refresh=")
        assert "secure" in cookie.lower()
    await app.state.engine.dispose()


async def test_cors_lets_the_site_send_the_cookie(client: AsyncClient) -> None:
    response = await client.options(
        f"{API}/auth/refresh",
        headers={
            "Origin": "http://localhost:8081",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-kivo-client",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-credentials"] == "true"
    other = await client.options(
        f"{API}/auth/refresh",
        headers={"Origin": "https://outro.site", "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in other.headers
