"""
Escudo da API contra abuso e negação de serviço (DoS). Fica na frente de todas as rotas,
antes de qualquer banco ou Argon2, e custa quase nada por pedido:

1. **Pedidos por IP**: um teto por minuto em toda a API e outros, menores, nas rotas de
   conta (/auth) e na voz (/speech). Acima: 429 com Retry-After.
2. **Corte de sobrecarga**: com pedidos demais sendo atendidos ao mesmo tempo, os novos
   recebem 503 na hora, em vez de enfileirar até a instância cair (quem já estava sendo
   atendido termina normalmente).
3. **Corpo grande demais**, mesmo sem Content-Length (envio em pedaços): para de ler e
   responde 413. Algumas rotas têm um teto próprio, maior (a foto do perfil: `large_bodies`).
4. **Prazo por pedido**: quem manda o corpo devagar de propósito (slowloris) ou um pedido
   que travou não seguram a instância para sempre: 504.

/health fica de fora: o provedor confere a saúde da API mesmo sob ataque.

Contra um ataque distribuído (DDoS) de verdade, o primeiro escudo é a borda (Vercel
Firewall ou Cloudflare, ver docs/seguranca.md): o que chega aqui já passou por ela.
"""

import asyncio
import json
from typing import Any

from fastapi import HTTPException
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from .config import Settings
from .ratelimit import RequestCounter

EXEMPT_PATHS = ("/health", "/health/db")

TOO_MANY = "Muitos pedidos em pouco tempo. Espere um pouco e tente de novo."
BUSY = "O servidor está ocupado agora. Tente de novo em alguns segundos."
TOO_LARGE = "Requisição grande demais."
TIMEOUT = "O pedido demorou demais. Tente de novo."


def ip_from(hops: int, peer: str | None, forwarded_for: str) -> str:
    """
    IP de quem chama. Atrás do proxy do provedor, é o que o último proxy de confiança anotou
    no X-Forwarded-For — contado da direita, porque os primeiros quem chama inventa à vontade.
    """
    peer = peer or "desconhecido"
    if hops <= 0:
        return peer
    chain = [h.strip() for h in forwarded_for.split(",") if h.strip()]
    return chain[-hops] if len(chain) >= hops else peer


def body_limit(default: int, large_bodies: dict[str, int], path: str) -> int:
    """Teto do corpo para esta rota: o da API, ou o próprio da rota se for maior."""
    return max(default, large_bodies.get(path.rstrip("/"), 0))


def _header(scope: Scope, name: bytes) -> str:
    for key, value in scope.get("headers", ()):
        if key == name:
            return str(value.decode("latin-1"))
    return ""


class Shield:
    def __init__(
        self,
        app: ASGIApp,
        settings: Settings,
        auth_prefix: str,
        large_bodies: dict[str, int] | None = None,
        speech_prefix: str | None = None,
    ) -> None:
        self.app = app
        self.settings = settings
        self.auth_prefix = auth_prefix
        self.speech_prefix = speech_prefix
        self.speech_per_ip = RequestCounter(settings.speech_requests_per_minute_per_ip, 60)
        self.large_bodies = large_bodies or {}
        self.per_ip = RequestCounter(settings.requests_per_minute_per_ip, 60)
        self.auth_per_ip = RequestCounter(settings.auth_requests_per_minute_per_ip, 60)
        self.in_flight = 0

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["path"] in EXEMPT_PATHS:
            await self.app(scope, receive, send)
            return
        config = self.settings
        client = scope.get("client")
        ip = ip_from(
            config.trusted_proxy_hops, client[0] if client else None, _header(scope, b"x-forwarded-for")
        )

        if config.requests_per_minute_per_ip and (wait := self.per_ip.hit(ip)) is not None:
            await _reply(send, 429, TOO_MANY, retry_after=wait)
            return
        if (
            config.auth_requests_per_minute_per_ip
            and scope["path"].startswith(self.auth_prefix)
            and (wait := self.auth_per_ip.hit(ip)) is not None
        ):
            await _reply(send, 429, TOO_MANY, retry_after=wait)
            return
        if (
            config.speech_requests_per_minute_per_ip
            and self.speech_prefix is not None
            and scope["path"].startswith(self.speech_prefix)
            and (wait := self.speech_per_ip.hit(ip)) is not None
        ):
            await _reply(send, 429, TOO_MANY, retry_after=wait)
            return
        if config.max_concurrent_requests and self.in_flight >= config.max_concurrent_requests:
            await _reply(send, 503, BUSY, retry_after=5)
            return

        self.in_flight += 1
        started = False
        received = 0
        max_body = body_limit(config.max_body_bytes, self.large_bodies, scope["path"])

        async def limited_receive() -> Message:
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > max_body:
                    # A rota para de ler e o FastAPI responde 413 com esta mensagem.
                    raise HTTPException(413, detail={"message": TOO_LARGE})
            return message

        async def tracked_send(message: Message) -> None:
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        try:
            async with asyncio.timeout(config.request_timeout_seconds):
                await self.app(scope, limited_receive, tracked_send)
        except TimeoutError:
            if not started:
                await _reply(send, 504, TIMEOUT)
        finally:
            self.in_flight -= 1


async def _reply(send: Send, code: int, message: str, retry_after: int | None = None) -> None:
    body = json.dumps({"detail": {"message": message}}, ensure_ascii=False).encode()
    headers: list[tuple[bytes, bytes]] = [
        (b"content-type", b"application/json"),
        (b"content-length", str(len(body)).encode()),
        (b"cache-control", b"no-store"),
    ]
    if retry_after is not None:
        headers.append((b"retry-after", str(retry_after).encode()))
    start: dict[str, Any] = {"type": "http.response.start", "status": code, "headers": headers}
    await send(start)
    await send({"type": "http.response.body", "body": body})
