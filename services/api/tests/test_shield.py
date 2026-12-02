"""Escudo contra abuso e DoS: pedidos por IP, sobrecarga, corpo grande demais e prazo."""

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from kivo_api.db import Base
from kivo_api.main import create_app
from kivo_api.security import Passwords, ServerBusy
from support import API, login, make_settings, signup


@asynccontextmanager
async def app_with(**overrides: Any) -> AsyncIterator[tuple[FastAPI, AsyncClient]]:
    app = create_app(make_settings(**overrides))
    async with app.state.engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as http:
        yield app, http
    await app.state.engine.dispose()


async def test_too_many_requests_from_one_ip_get_429() -> None:
    async with app_with(requests_per_minute_per_ip=5) as (_, http):
        codes = [(await http.get(f"{API}/meta")).status_code for _ in range(7)]
        assert codes == [200] * 5 + [429, 429]
        blocked = await http.get(f"{API}/meta")
        assert int(blocked.headers["retry-after"]) >= 1
        assert "Muitos pedidos" in blocked.json()["detail"]["message"]


async def test_health_is_never_limited() -> None:
    async with app_with(requests_per_minute_per_ip=1) as (_, http):
        codes = [(await http.get("/health")).status_code for _ in range(5)]
        assert codes == [200] * 5


async def test_each_real_ip_has_its_own_count() -> None:
    async with app_with(requests_per_minute_per_ip=2, trusted_proxy_hops=1) as (_, http):
        for ip in ("10.0.0.1", "10.0.0.2"):
            codes = [
                (await http.get(f"{API}/meta", headers={"X-Forwarded-For": f"6.6.6.6, {ip}"})).status_code
                for _ in range(3)
            ]
            assert codes == [200, 200, 429]


async def test_account_routes_have_a_tighter_limit() -> None:
    async with app_with(auth_requests_per_minute_per_ip=3, login_max_attempts=100) as (_, http):
        codes = [(await login(http, "ninguem@exemplo.com", "qualquer1")).status_code for _ in range(5)]
        assert codes == [401, 401, 401, 429, 429]
        # O resto da API continua respondendo para o mesmo IP.
        assert (await http.get(f"{API}/meta")).status_code == 200


async def test_speech_has_its_own_limit_per_ip() -> None:
    async with app_with(speech_requests_per_minute_per_ip=3) as (_, http):
        codes = [(await http.get(f"{API}/speech/status")).status_code for _ in range(5)]
        assert codes == [200, 200, 200, 429, 429]
        assert (await http.get(f"{API}/meta")).status_code == 200


async def test_overload_answers_503_instead_of_queueing() -> None:
    async with app_with(max_concurrent_requests=1) as (app, http):
        gate = asyncio.Event()

        @app.get("/lento")
        async def slow() -> dict[str, bool]:
            await gate.wait()
            return {"ok": True}

        first = asyncio.create_task(http.get("/lento"))
        await asyncio.sleep(0.05)
        busy = await http.get(f"{API}/meta")
        assert busy.status_code == 503
        assert busy.headers["retry-after"] == "5"
        gate.set()
        assert (await first).status_code == 200
        assert (await http.get(f"{API}/meta")).status_code == 200


async def test_streamed_body_without_length_is_cut_at_the_limit() -> None:
    async with app_with(max_body_bytes=10_000) as (_, http):

        async def chunks() -> AsyncIterator[bytes]:
            for _ in range(50):
                yield b"x" * 1000

        response = await http.post(
            f"{API}/auth/login", content=chunks(), headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 413
        assert response.json()["detail"]["message"] == "Requisição grande demais."


async def test_a_request_that_takes_too_long_gets_504() -> None:
    async with app_with(request_timeout_seconds=0.1) as (app, http):

        @app.get("/travado")
        async def stuck() -> None:
            await asyncio.sleep(5)

        response = await http.get("/travado")
        assert response.status_code == 504


async def test_password_queue_gives_up_with_503_when_full() -> None:
    passwords = Passwords(make_settings(max_concurrent_password_hashes=1, password_queue_seconds=0.05))
    await passwords._slots.acquire()  # alguém ocupando o único lugar
    with pytest.raises(ServerBusy):
        await passwords.ahash("segredo123")
    passwords._slots.release()
    assert passwords.verify(await passwords.ahash("segredo123"), "segredo123")


async def test_busy_password_queue_becomes_503_for_the_app(monkeypatch: pytest.MonkeyPatch) -> None:
    async with app_with() as (app, http):
        await signup(http)

        async def full(*_args: Any) -> bool:
            raise ServerBusy

        monkeypatch.setattr(app.state.passwords, "averify", full)
        response = await login(http)
        assert response.status_code == 503
        assert response.headers["retry-after"] == "5"
