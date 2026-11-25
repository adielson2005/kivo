"""Abusos: força bruta com IP falso, cadastros em massa, enxurrada de eventos e de voz."""

from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from typing import Any

from httpx import ASGITransport, AsyncClient

from kivo_api.db import Base
from kivo_api.legal import TERMS_VERSION
from kivo_api.main import create_app
from support import API, PASSWORD, bearer, event, make_settings, signup

Client = Callable[..., Any]


@asynccontextmanager
async def client_with(**overrides: Any) -> AsyncIterator[AsyncClient]:
    app = create_app(make_settings(**overrides))
    async with app.state.engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as http:
        yield http
    await app.state.engine.dispose()


async def wrong_login(http: AsyncClient, email: str, forwarded: str | None = None) -> int:
    headers = {"X-Forwarded-For": forwarded} if forwarded else {}
    response = await http.post(
        f"{API}/auth/login", json={"email": email, "password": "errada123"}, headers=headers
    )
    return response.status_code


async def test_fake_forwarded_ip_does_not_bypass_the_password_limit() -> None:
    """Quem chama escreve o que quiser no começo do X-Forwarded-For; só vale o que o proxy anotou."""
    async with client_with(trusted_proxy_hops=1, login_max_attempts=3) as http:
        await signup(http)
        # O proxy do provedor sempre anota o IP real (10.0.0.7) no fim; o resto é inventado.
        codes = [await wrong_login(http, "ana@exemplo.com", f"203.0.113.{i}, 10.0.0.7") for i in range(5)]
        assert codes == [401, 401, 401, 429, 429]


async def test_without_a_trusted_proxy_the_header_is_ignored() -> None:
    async with client_with(trusted_proxy_hops=0, login_max_attempts=3) as http:
        await signup(http)
        codes = [await wrong_login(http, "ana@exemplo.com", f"198.51.100.{i}") for i in range(4)]
        assert codes == [401, 401, 401, 429]


async def test_same_email_from_many_real_ips_is_still_limited() -> None:
    async with client_with(
        trusted_proxy_hops=1, login_max_attempts=100, login_max_attempts_per_email=4
    ) as http:
        await signup(http)
        codes = [await wrong_login(http, "ana@exemplo.com", f"10.1.0.{i}") for i in range(6)]
        assert codes == [401, 401, 401, 401, 429, 429]


async def test_one_ip_trying_many_emails_is_limited() -> None:
    async with client_with(login_max_attempts=100, login_max_failures_per_ip=3) as http:
        codes = [await wrong_login(http, f"pessoa{i}@exemplo.com") for i in range(5)]
        assert codes == [401, 401, 401, 429, 429]


async def test_mass_signup_from_one_ip_is_limited() -> None:
    async with client_with(signup_max_per_ip_per_hour=2) as http:
        statuses = []
        for i in range(3):
            response = await http.post(
                f"{API}/auth/signup",
                json={
                    "name": "Robô",
                    "email": f"robo{i}@exemplo.com",
                    "password": PASSWORD,
                    "accept_terms": True,
                    "terms_version": TERMS_VERSION,
                },
            )
            statuses.append(response.status_code)
        assert statuses == [201, 201, 429]


async def test_flood_of_progress_requests_is_limited() -> None:
    async with client_with(events_requests_per_minute=2) as http:
        auth = await signup(http)
        sent = [
            (
                await http.post(
                    f"{API}/progress/events",
                    json={"events": [event("term_viewed", "api")]},
                    headers=bearer(auth),
                )
            ).status_code
            for _ in range(3)
        ]
        assert sent == [200, 200, 429]


async def test_new_speech_has_a_global_ceiling() -> None:
    class Engine:
        voice = "pf_dora"
        speed = 1.0
        model_name = "kokoro-v1.0.fp16.onnx"

        def load(self) -> None:
            pass

        def synthesize(self, text: str, lang: str = "pt-BR") -> bytes:
            return b"ID3" + text.encode()

    app = create_app(make_settings(tts_new_per_hour=2, tts_new_per_minute=100))
    app.state.speech.engine = Engine()
    async with app.state.engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as http:
        codes = [
            (await http.get(f"{API}/speech", params={"text": f"frase {i}"})).status_code for i in range(3)
        ]
        assert codes == [200, 200, 429]
        # O que já foi gerado continua saindo.
        assert (await http.get(f"{API}/speech", params={"text": "frase 0"})).status_code == 200
    await app.state.engine.dispose()
