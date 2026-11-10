"""
Aplicação FastAPI. Para rodar:

    uvicorn kivo_api.main:create_app --factory --reload

A documentação interativa fica em /docs.
"""

from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from . import __version__
from .config import Settings, get_settings
from .db import make_engine, make_sessionmaker
from .ratelimit import LoginLimiter
from .routers import admin, auth, health, me, progress
from .security import Passwords

API_PREFIX = "/api/v1"


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or get_settings()
    engine = make_engine(config.database_url)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        yield
        await engine.dispose()

    app = FastAPI(
        title="Kivo Lab API",
        version=__version__,
        description="Contas, sessões, progresso e XP do Kivo Lab. O servidor é a fonte de verdade do XP.",
        lifespan=lifespan,
    )
    app.state.settings = config
    app.state.engine = engine
    app.state.sessionmaker = make_sessionmaker(engine)
    app.state.passwords = Passwords(config)
    app.state.login_limiter = LoginLimiter(config.login_max_attempts, config.login_window_seconds)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.middleware("http")
    async def security_headers(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault("X-Frame-Options", "DENY")
        # Respostas com dados de conta não devem ficar em cache intermediário.
        if request.url.path.startswith(API_PREFIX):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    app.include_router(health.router)
    for module in (auth, me, progress, admin):
        app.include_router(module.router, prefix=API_PREFIX)
    return app
