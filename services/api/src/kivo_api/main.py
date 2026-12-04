"""
Aplicação FastAPI. Para rodar:

    uvicorn kivo_api.main:create_app --factory --reload

A documentação interativa fica em /docs.
"""

import asyncio
import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from . import __version__, avatar, catalog, errors
from .billing.mercadopago import MercadoPago
from .captcha import make_captcha_verifier
from .config import Settings, get_settings
from .db import make_engine, make_sessionmaker
from .google import make_google_verifier
from .models import User
from .ratelimit import LoginLimiter
from .routers import admin, auth, billing, content, friends, health, me, meta, progress, speech
from .security import Passwords, ServerBusy
from .shield import Shield, body_limit
from .speech import SpeechService

API_PREFIX = "/api/v1"

logger = logging.getLogger("kivo_api")


async def warn_if_catalog_is_empty(sessionmaker: async_sessionmaker[AsyncSession]) -> None:
    """
    Só conteúdo publicado dá XP. Com o catálogo vazio, toda ação valeria 0 XP sem ninguém
    entender por quê — então a API avisa alto ao subir.
    """
    try:
        async with sessionmaker() as session:
            published = await catalog.published_count(session)
    except SQLAlchemyError:
        logger.warning("Não deu para ler o catálogo. As migrações rodaram? (alembic upgrade head)")
        return
    if published == 0:
        logger.warning(
            "Catálogo vazio: nenhum conteúdo publicado, então nenhuma ação dá XP. "
            "Importe o conteúdo do app com: python -m kivo_api.seed"
        )


async def load_voice(service: SpeechService) -> None:
    """Carrega o modelo de voz por trás, ao subir: a primeira fala não espera por ele."""
    if not service.generates:
        logger.info("Voz do servidor: só áudio já guardado (KIVO_TTS_GENERATE=false).")
        return
    if service.engine is None:
        logger.info("Voz do servidor desligada (sem KIVO_TTS_MODEL_DIR): o app usa a voz do aparelho.")
        return
    try:
        await asyncio.to_thread(service.engine.load)
        logger.info("Voz do servidor pronta: %s.", service.engine.voice)
    except Exception:
        logger.exception("Não deu para carregar o modelo de voz; o app vai usar a voz do aparelho.")
        service.engine = None


async def ensure_owner(sessionmaker: async_sessionmaker[AsyncSession], owner_email: str) -> None:
    """
    Acesso exclusivo do dono: dá o perfil `owner` à conta de KIVO_OWNER_EMAIL (depois que ela
    existir) e rebaixa qualquer outro dono a admin, para que só esse e-mail seja o dono. Roda ao
    subir; é seguro repetir. Sem o e-mail, não faz nada.
    """
    if not owner_email:
        return
    try:
        async with sessionmaker() as session:
            demoted = (
                await session.execute(select(User).where(User.role == "owner", User.email != owner_email))
            ).scalars()
            for stray in demoted:
                catalog.audit(
                    session,
                    None,
                    "user.role",
                    "user",
                    stray.email,
                    {"from": "owner", "to": "admin", "via": "owner_email"},
                )
                stray.role = "admin"
            owner = await session.scalar(select(User).where(User.email == owner_email))
            if owner is None:
                logger.warning(
                    "KIVO_OWNER_EMAIL=%s ainda não tem conta. Crie a conta pelo app e reinicie "
                    "(ou ela vira dona no próximo reinício depois de existir).",
                    owner_email,
                )
            elif owner.role != "owner":
                catalog.audit(
                    session,
                    None,
                    "user.role",
                    "user",
                    owner.email,
                    {"from": owner.role, "to": "owner", "via": "owner_email"},
                )
                owner.role = "owner"
                logger.info("Dono do painel: %s.", owner.email)
            await session.commit()
    except SQLAlchemyError:
        logger.warning("Não deu para definir o dono do painel. As migrações rodaram? (alembic upgrade head)")


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or get_settings()
    engine = make_engine(config.database_url)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        await warn_if_catalog_is_empty(app.state.sessionmaker)
        await ensure_owner(app.state.sessionmaker, config.owner_email)
        warm = asyncio.create_task(load_voice(app.state.speech))
        yield
        warm.cancel()
        if app.state.mercadopago is not None:
            await app.state.mercadopago.aclose()
        await engine.dispose()

    app = FastAPI(
        title="Kivo Lab API",
        version=__version__,
        description="Contas, sessões, progresso e XP do Kivo Lab. O servidor é a fonte de verdade do XP.",
        lifespan=lifespan,
        # Num servidor de teste ou produção, o mapa da API não fica aberto a qualquer um.
        docs_url="/docs" if config.show_docs else None,
        redoc_url=None,
        openapi_url="/openapi.json" if config.show_docs else None,
    )
    app.state.settings = config
    app.state.engine = engine
    app.state.sessionmaker = make_sessionmaker(engine)
    app.state.passwords = Passwords(config)
    app.state.login_limiter = LoginLimiter(config.login_max_attempts, config.login_window_seconds)
    app.state.speech = SpeechService.from_settings(config)
    app.state.speech_limiter = LoginLimiter(config.tts_new_per_minute, 60)
    app.state.speech_total_limiter = LoginLimiter(config.tts_new_per_hour, 3600)
    # Travas extras contra força bruta e abuso (ver config.py).
    app.state.login_email_limiter = LoginLimiter(
        config.login_max_attempts_per_email, config.login_email_window_seconds
    )
    app.state.login_ip_limiter = LoginLimiter(config.login_max_failures_per_ip, config.login_window_seconds)
    app.state.signup_limiter = LoginLimiter(config.signup_max_per_ip_per_hour, 3600)
    app.state.document_limiter = LoginLimiter(config.document_max_failures, config.document_window_seconds)
    app.state.friend_limiter = LoginLimiter(config.friend_requests_per_day, 86_400)
    app.state.lookup_limiter = LoginLimiter(config.friend_lookups_per_hour, 3600)
    # Entrar com Google (google.py): None quando não há ID de cliente configurado.
    app.state.google_verifier = make_google_verifier(config.google_client_ids)
    app.state.events_limiter = LoginLimiter(config.events_requests_per_minute, 60)
    # Planos pagos (billing/): sem Access Token, nada é cobrado e as rotas respondem 503.
    app.state.mercadopago = (
        MercadoPago(config.mercadopago_access_token.get_secret_value().strip())
        if config.mercadopago_access_token
        else None
    )
    app.state.checkout_limiter = LoginLimiter(config.checkout_per_hour, 3600)
    app.state.webhook_limiter = LoginLimiter(config.webhook_per_minute, 60)
    app.state.invite_limiter = LoginLimiter(10, 3600)
    # Códigos de família e escola: poucas tentativas (contra adivinhação).
    app.state.code_limiter = LoginLimiter(8, 900)
    app.state.school_request_limiter = LoginLimiter(3, 3600)
    # Captcha para quem parece suspeito (captcha.py): None sem as chaves do Turnstile.
    app.state.captcha_verifier = make_captcha_verifier(config)
    if config.deployed and not config.captcha_enabled and config.captcha_mode != "off":
        logger.warning(
            "Captcha desligado: defina KIVO_TURNSTILE_SITE_KEY e KIVO_TURNSTILE_SECRET_KEY "
            "(ver docs/seguranca.md)."
        )

    errors.install(app)

    @app.exception_handler(ServerBusy)
    async def server_busy(_request: Request, _error: ServerBusy) -> JSONResponse:
        return JSONResponse(
            {"detail": {"message": "O servidor está ocupado agora. Tente de novo em alguns segundos."}},
            status_code=503,
            headers={"Retry-After": "5"},
        )

    # Escudo contra abuso e DoS (shield.py), por dentro do CORS: as recusas dele também
    # chegam ao app web com os cabeçalhos certos.
    # A foto do perfil (até 2 MB, em base64) é a única rota com corpo maior que o normal.
    large_bodies = {f"{API_PREFIX}/me/avatar": avatar.AVATAR_BODY_BYTES}
    app.add_middleware(
        Shield,
        settings=config,
        auth_prefix=f"{API_PREFIX}/auth/",
        speech_prefix=f"{API_PREFIX}/speech",
        large_bodies=large_bodies,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        # Só as origens listadas (nunca "*"): o app web manda o cookie da sessão (webcookie.py).
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Kivo-Client"],
        max_age=600,
    )

    @app.middleware("http")
    async def security_headers(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        # Corpo grande demais é recusado antes de ser lido (proteção contra abuso de memória).
        length = request.headers.get("content-length")
        max_body = body_limit(config.max_body_bytes, large_bodies, request.url.path)
        if length is not None and (not length.isdigit() or int(length) > max_body):
            return JSONResponse({"detail": {"message": "Requisição grande demais."}}, status_code=413)
        response = await call_next(request)
        if config.deployed:
            # Só HTTPS daqui em diante (o provedor termina o TLS na frente da API).
            response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault("X-Frame-Options", "DENY")
        # Respostas da API não são lidas por outros sites (fotos e áudio incluídos).
        response.headers.setdefault("Cross-Origin-Resource-Policy", "same-origin")
        response.headers.setdefault("X-Permitted-Cross-Domain-Policies", "none")
        # Respostas com dados de conta não devem ficar em cache intermediário.
        if request.url.path.startswith(API_PREFIX):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    if config.allowed_hosts:
        # Recusa chamadas com outro Host (proteção contra DNS rebinding e cabeçalho forjado).
        app.add_middleware(
            TrustedHostMiddleware, allowed_hosts=[*config.allowed_hosts, "127.0.0.1", "localhost"]
        )

    app.include_router(health.router)
    app.include_router(health.public, prefix=API_PREFIX)
    for module in (auth, me, friends, progress, content, admin, speech, meta, billing):
        app.include_router(module.router, prefix=API_PREFIX)
    return app
