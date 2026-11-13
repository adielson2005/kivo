"""Saúde, cabeçalhos de segurança e CORS."""

from httpx import AsyncClient

from kivo_api import __version__
from support import API


async def test_health(client: AsyncClient) -> None:
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": __version__}


async def test_health_checks_the_database(client: AsyncClient) -> None:
    response = await client.get("/health/db")
    assert response.json() == {"status": "ok"}


async def test_security_headers(client: AsyncClient) -> None:
    response = await client.get(f"{API}/me")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"
    # Dados de conta nunca ficam em cache intermediário.
    assert response.headers["Cache-Control"] == "no-store"


async def test_cors_allows_only_the_app(client: AsyncClient) -> None:
    preflight = {"Access-Control-Request-Method": "POST"}
    allowed = await client.options(
        f"{API}/auth/login", headers={"Origin": "http://localhost:8081", **preflight}
    )
    assert allowed.headers["Access-Control-Allow-Origin"] == "http://localhost:8081"

    other = await client.options(f"{API}/auth/login", headers={"Origin": "https://outro.site", **preflight})
    assert "Access-Control-Allow-Origin" not in other.headers


async def test_cors_lets_the_app_use_every_method_it_calls(client: AsyncClient) -> None:
    """O app web usa estes métodos: o navegador pergunta antes (preflight) e precisa ouvir sim."""
    origin = {"Origin": "http://localhost:8081"}
    for method, path in (
        ("POST", "/progress/events"),
        ("PUT", "/me/profile"),
        ("PATCH", "/me"),
        ("DELETE", "/me"),
    ):
        headers = {
            **origin,
            "Access-Control-Request-Method": method,
            "Access-Control-Request-Headers": "authorization,content-type",
        }
        response = await client.options(f"{API}{path}", headers=headers)
        assert response.status_code == 200, (method, path)
