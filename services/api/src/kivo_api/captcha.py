"""
Captcha adaptativo (Cloudflare Turnstile).

Quem parece de confiança entra sem captcha. Quem parece suspeito (senhas erradas seguidas,
muitos cadastros do mesmo IP, chamada feita por script e não por navegador ou app) recebe
403 com `code: "captcha_required"` e a chave pública do widget (`site_key`). O app mostra o
captcha e manda de novo com `captcha_token`, que a API confere com a Cloudflare antes de
gastar um Argon2 com a senha.

- Sem as chaves (KIVO_TURNSTILE_SITE_KEY e KIVO_TURNSTILE_SECRET_KEY), nada muda: não há captcha.
- `captcha_token` enviado sempre é conferido (o painel manda sempre); se não valer, 403
  `captcha_invalid`.
- Se a Cloudflare não responder, o captcha conta como não resolvido: quem é suspeito espera.
"""

import logging
from collections.abc import Awaitable, Callable

import httpx
from fastapi import HTTPException, Request, status

from .config import Settings
from .deps import client_ip

logger = logging.getLogger("kivo_api.captcha")

SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"

#: Assinatura do conferidor (trocável nos testes): (token, IP de quem chama) -> válido?
CaptchaVerifier = Callable[[str, str], Awaitable[bool]]

#: Bibliotecas de script e navegadores automatizados: um app ou navegador de verdade não se
#: apresenta assim. Não bloqueia ninguém sozinho: só pede o captcha.
AUTOMATION_AGENTS = (
    "curl/",
    "wget",
    "python-requests",
    "python-httpx",
    "python-urllib",
    "aiohttp",
    "go-http-client",
    "java/",
    "libwww-perl",
    "scrapy",
    "headlesschrome",
    "phantomjs",
    "selenium",
    "puppeteer",
    "playwright",
)

REQUIRED_MESSAGE = "Por segurança, confirme que você não é um robô."
INVALID_MESSAGE = "Não deu para confirmar que você não é um robô. Tente de novo."


def make_turnstile_verifier(
    secret: str, timeout: float = 8.0, transport: httpx.AsyncBaseTransport | None = None
) -> CaptchaVerifier:
    async def verify(token: str, ip: str) -> bool:
        data = {"secret": secret, "response": token}
        if ip and ip != "desconhecido":
            data["remoteip"] = ip
        try:
            async with httpx.AsyncClient(timeout=timeout, transport=transport) as http:
                response = await http.post(SITEVERIFY_URL, data=data)
            result = response.json()
        except (httpx.HTTPError, ValueError):
            logger.warning("Turnstile não respondeu; o captcha conta como não resolvido.")
            return False
        if result.get("success") is not True:
            logger.info("Captcha recusado: %s", result.get("error-codes"))
            return False
        return True

    return verify


def make_captcha_verifier(settings: Settings) -> CaptchaVerifier | None:
    if not settings.captcha_enabled or settings.turnstile_secret_key is None:
        return None
    return make_turnstile_verifier(settings.turnstile_secret_key.get_secret_value().strip())


def looks_automated(request: Request) -> bool:
    """Sem User-Agent, ou com o de uma biblioteca de script: provavelmente não é uma pessoa."""
    agent = request.headers.get("user-agent", "").strip().lower()
    return not agent or any(marker in agent for marker in AUTOMATION_AGENTS)


def _challenge(code: str, message: str, site_key: str) -> HTTPException:
    return HTTPException(
        status.HTTP_403_FORBIDDEN, detail={"code": code, "message": message, "site_key": site_key}
    )


async def check_captcha(request: Request, token: str | None, *, suspicious: bool) -> None:
    """
    Confere o captcha quando ele vale para este pedido. Levanta 403 (`captcha_required` ou
    `captcha_invalid`) se faltar ou não valer. Sem captcha configurado, não faz nada.
    """
    settings: Settings = request.app.state.settings
    verifier: CaptchaVerifier | None = request.app.state.captcha_verifier
    if verifier is None or not settings.turnstile_site_key:
        return
    site_key = settings.turnstile_site_key
    token = (token or "").strip()
    if token:
        if not await verifier(token, client_ip(request)):
            raise _challenge("captcha_invalid", INVALID_MESSAGE, site_key)
        return
    if settings.captcha_mode == "always" or suspicious or looks_automated(request):
        raise _challenge("captcha_required", REQUIRED_MESSAGE, site_key)
