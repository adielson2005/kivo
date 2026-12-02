"""Saúde, cabeçalhos de segurança e CORS."""

from httpx import AsyncClient

from support import API


async def test_health(client: AsyncClient) -> None:
    response = await client.get("/health")
    assert response.status_code == 200
    # Sem versão: não ajuda quem tenta descobrir o que roda aqui.
    assert response.json() == {"status": "ok"}
    assert (await client.get(f"{API}/health")).json() == {"status": "ok"}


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


async def test_framework_errors_do_not_leak_internals(client: AsyncClient) -> None:
    missing = await client.get(f"{API}/nada-aqui")
    assert missing.status_code == 404
    assert missing.json() == {"detail": {"code": "not_found", "message": "Não encontrado."}}

    wrong = await client.delete(f"{API}/meta")
    assert wrong.status_code == 405
    assert wrong.json()["detail"]["code"] == "method_not_allowed"

    # Validação: só o campo, sem o valor enviado (poderia ser uma senha), o tipo ou o contexto.
    bad = await client.post(f"{API}/auth/login", json={"email": "a@b.com", "password": 123456789})
    assert bad.status_code == 422
    body = bad.json()
    assert body["detail"] == [{"loc": ["body", "password"], "msg": "Valor inválido."}]
    assert "123456789" not in bad.text
    speech = await client.get(f"{API}/speech", params={"text": "oi", "lang": "xx"})
    assert speech.status_code == 422
    assert "expected" not in speech.text and "literal_error" not in speech.text


async def test_api_errors_keep_their_message(client: AsyncClient) -> None:
    response = await client.get(f"{API}/me")
    assert response.status_code == 401
    assert response.json() == {"detail": {"message": "Faça login para continuar."}}
