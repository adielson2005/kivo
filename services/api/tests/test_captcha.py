"""Captcha adaptativo: só quem parece suspeito precisa resolver."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any
from urllib.parse import parse_qsl

import httpx
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from kivo_api.captcha import make_turnstile_verifier
from kivo_api.db import Base
from kivo_api.legal import TERMS_VERSION
from kivo_api.main import create_app
from support import API, PASSWORD, make_settings

BROWSER = {"User-Agent": "Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36"}
KEYS = {"turnstile_site_key": "0x4AAAAAAA-site", "turnstile_secret_key": "0x4AAAAAAA-secret"}


@asynccontextmanager
async def app_with(**overrides: Any) -> AsyncIterator[tuple[FastAPI, AsyncClient, list[str]]]:
    app = create_app(make_settings(**(KEYS | overrides)))
    seen: list[str] = []

    async def verifier(token: str, _ip: str) -> bool:
        seen.append(token)
        return token == "ok"

    if app.state.captcha_verifier is not None:
        app.state.captcha_verifier = verifier
    async with app.state.engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test", headers=BROWSER) as http:
        yield app, http, seen
    await app.state.engine.dispose()


def signup_body(email: str, captcha: str | None = None) -> dict[str, Any]:
    body: dict[str, Any] = {
        "name": "Ana",
        "email": email,
        "password": PASSWORD,
        "accept_terms": True,
        "terms_version": TERMS_VERSION,
    }
    if captcha is not None:
        body["captcha_token"] = captcha
    return body


async def login(http: AsyncClient, password: str, captcha: str | None = None, **headers: str) -> Any:
    body = {"email": "ana@exemplo.com", "password": password}
    if captcha is not None:
        body["captcha_token"] = captcha
    return await http.post(f"{API}/auth/login", json=body, headers=headers or None)


async def test_trusted_people_never_see_a_captcha() -> None:
    async with app_with() as (_, http, seen):
        assert (await http.post(f"{API}/auth/signup", json=signup_body("ana@exemplo.com"))).status_code == 201
        assert (await login(http, PASSWORD)).status_code == 200
        assert seen == []


async def test_wrong_passwords_in_a_row_ask_for_a_captcha() -> None:
    async with app_with(captcha_after_email_failures=2, login_max_attempts=10) as (_, http, _seen):
        await http.post(f"{API}/auth/signup", json=signup_body("ana@exemplo.com"))
        assert [(await login(http, "errada123")).status_code for _ in range(2)] == [401, 401]

        asked = await login(http, PASSWORD)
        assert asked.status_code == 403
        detail = asked.json()["detail"]
        assert detail["code"] == "captcha_required"
        assert detail["site_key"] == KEYS["turnstile_site_key"]

        wrong = await login(http, PASSWORD, captcha="falso")
        assert wrong.status_code == 403
        assert wrong.json()["detail"]["code"] == "captcha_invalid"

        assert (await login(http, PASSWORD, captcha="ok")).status_code == 200


async def test_captcha_comes_before_the_password_is_checked() -> None:
    """Sem captcha, a senha nem é conferida: o robô não descobre se acertou."""
    async with app_with(captcha_after_email_failures=1, login_max_attempts=10) as (app, http, _seen):
        await http.post(f"{API}/auth/signup", json=signup_body("ana@exemplo.com"))
        await login(http, "errada123")
        calls = 0
        original = app.state.passwords.averify

        async def counting(*args: Any) -> bool:
            nonlocal calls
            calls += 1
            return bool(await original(*args))

        app.state.passwords.averify = counting
        assert (await login(http, PASSWORD)).status_code == 403
        assert calls == 0


async def test_scripts_are_asked_for_a_captcha() -> None:
    async with app_with() as (_, http, _seen):
        await http.post(f"{API}/auth/signup", json=signup_body("ana@exemplo.com"))
        response = await login(http, PASSWORD, **{"User-Agent": "python-requests/2.32"})
        assert response.status_code == 403
        assert response.json()["detail"]["code"] == "captcha_required"


async def test_many_signups_from_one_ip_ask_for_a_captcha() -> None:
    async with app_with(captcha_after_signups_per_ip=2) as (_, http, _seen):
        for i in range(2):
            created = await http.post(f"{API}/auth/signup", json=signup_body(f"a{i}@exemplo.com"))
            assert created.status_code == 201
        asked = await http.post(f"{API}/auth/signup", json=signup_body("a2@exemplo.com"))
        assert asked.status_code == 403
        assert asked.json()["detail"]["code"] == "captcha_required"
        solved = await http.post(f"{API}/auth/signup", json=signup_body("a2@exemplo.com", captcha="ok"))
        assert solved.status_code == 201


async def test_always_mode_and_a_sent_token_is_always_checked() -> None:
    async with app_with(captcha_mode="always") as (_, http, seen):
        assert (await http.post(f"{API}/auth/signup", json=signup_body("ana@exemplo.com"))).status_code == 403
        ok = await http.post(f"{API}/auth/signup", json=signup_body("ana@exemplo.com", captcha="ok"))
        assert ok.status_code == 201
        assert seen == ["ok"]


async def test_without_keys_there_is_no_captcha() -> None:
    async with app_with(turnstile_site_key=None, turnstile_secret_key=None, captcha_mode="always") as (
        app,
        http,
        _seen,
    ):
        assert app.state.captcha_verifier is None
        response = await http.post(
            f"{API}/auth/signup", json=signup_body("ana@exemplo.com"), headers={"User-Agent": "curl/8"}
        )
        assert response.status_code == 201


async def test_turnstile_verifier_talks_to_cloudflare() -> None:
    sent: list[dict[str, str]] = []

    def cloudflare(request: httpx.Request) -> httpx.Response:
        form = dict(parse_qsl(request.content.decode()))
        sent.append(form)
        return httpx.Response(200, json={"success": form["response"] == "bom"})

    verify = make_turnstile_verifier("segredo", transport=httpx.MockTransport(cloudflare))
    assert await verify("bom", "203.0.113.9") is True
    assert await verify("ruim", "desconhecido") is False
    assert sent[0] == {"secret": "segredo", "response": "bom", "remoteip": "203.0.113.9"}
    assert "remoteip" not in sent[1]


async def test_turnstile_down_counts_as_not_solved() -> None:
    def offline(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("sem rede", request=request)

    verify = make_turnstile_verifier("segredo", transport=httpx.MockTransport(offline))
    assert await verify("bom", "203.0.113.9") is False
