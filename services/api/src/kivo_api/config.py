"""Configuração por variáveis de ambiente (prefixo KIVO_). Ver .env.example."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Só para desenvolvimento local. Em produção a API se recusa a subir com ele.
DEV_JWT_SECRET = "dev-only-secret-troque-em-producao-0123456789"  # noqa: S105


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="KIVO_", env_file=".env", extra="ignore")

    env: Literal["dev", "test", "prod"] = "dev"
    database_url: str = "sqlite+aiosqlite:///./kivo-dev.db"

    jwt_secret: SecretStr = SecretStr(DEV_JWT_SECRET)
    jwt_issuer: str = "kivo-api"
    access_token_minutes: int = Field(15, ge=1, le=60)
    refresh_token_days: int = Field(30, ge=1, le=90)
    # Duas renovações quase juntas com o mesmo token (abas, pedidos em paralelo) não são roubo:
    # dentro deste intervalo, o reuso ganha outro par em vez de derrubar a sessão.
    refresh_reuse_seconds: int = Field(30, ge=0, le=300)

    # Origens do app em desenvolvimento (Expo Web). Em produção, só os domínios oficiais.
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:8081", "http://127.0.0.1:8081"]
    )

    # Argon2id (RFC 9106). Os padrões seguem a recomendação; os testes usam valores baixos.
    argon2_time_cost: int = Field(3, ge=1)
    argon2_memory_kib: int = Field(65536, ge=8)
    argon2_parallelism: int = Field(4, ge=1)

    # Tentativas de login erradas por e-mail+IP dentro da janela.
    login_max_attempts: int = Field(5, ge=1)
    login_window_seconds: int = Field(300, ge=1)

    max_events_per_request: int = Field(100, ge=1, le=500)

    # Voz do app em português (leitura em voz alta), gerada aqui com o modelo Kokoro.
    # Sem a pasta do modelo, /speech responde 503 e o app usa a voz do aparelho.
    tts_model_dir: Path | None = None
    #: Vozes do Kokoro em português: pm_alex e pm_santa (masculinas), pf_dora (feminina).
    tts_voice: str = "pm_alex"
    tts_speed: float = Field(1.0, ge=0.5, le=2.0)
    tts_max_chars: int = Field(300, ge=20, le=1000)
    #: Trechos novos (fora do cache) que um mesmo IP pode pedir por minuto.
    tts_new_per_minute: int = Field(30, ge=1)

    @field_validator("database_url")
    @classmethod
    def _async_driver(cls, url: str) -> str:
        """
        Provedores de hospedagem (Render, Railway, Heroku, Neon…) entregam `postgres://…` ou
        `postgresql://…`. A API usa o driver assíncrono: a URL vira `postgresql+asyncpg://…`.
        O asyncpg não entende `sslmode=`; ele vira `ssl=` (mesmo significado).
        """
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                url = "postgresql+asyncpg://" + url.removeprefix(prefix)
        if url.startswith("postgresql+asyncpg://") and "sslmode=" in url:
            url = url.replace("sslmode=", "ssl=")
        return url

    @model_validator(mode="after")
    def _safe_in_production(self) -> "Settings":
        if self.env == "prod":
            secret = self.jwt_secret.get_secret_value()
            if secret == DEV_JWT_SECRET or len(secret) < 32:
                raise ValueError("Defina KIVO_JWT_SECRET com um segredo forte (32+ caracteres) em produção.")
            if self.database_url.startswith("sqlite"):
                raise ValueError("Use PostgreSQL em produção (KIVO_DATABASE_URL=postgresql+asyncpg://...).")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
