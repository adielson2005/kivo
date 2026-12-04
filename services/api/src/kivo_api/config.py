"""Configuração por variáveis de ambiente (prefixo KIVO_). Ver .env.example."""

import hashlib
import hmac
import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from .validation import normalize_email

# Só para desenvolvimento local. Em produção a API se recusa a subir com ele.
DEV_JWT_SECRET = "dev-only-secret-troque-em-producao-0123456789"  # noqa: S105


class Settings(BaseSettings):
    # hide_input_in_errors: um erro de configuração nunca mostra o valor recebido (segredo,
    # senha do banco) nos registros.
    model_config = SettingsConfigDict(
        env_prefix="KIVO_", env_file=".env", extra="ignore", hide_input_in_errors=True
    )

    #: `staging` é o servidor de teste: as mesmas travas de produção, com outro banco e endereço.
    #: Na Vercel (que sempre define VERCEL=1), o padrão é `staging`: um deploy sem configuração
    #: não sobe com o segredo de desenvolvimento nem com banco em arquivo — ele avisa o que falta.
    env: Literal["dev", "test", "staging", "prod"] = Field(
        default_factory=lambda: "staging" if os.environ.get("VERCEL") else "dev"
    )
    database_url: str = "sqlite+aiosqlite:///./kivo-dev.db"

    jwt_secret: SecretStr = SecretStr(DEV_JWT_SECRET)
    #: Segredo da impressão do CPF (documents.py). Defina uma vez e NUNCA troque: com outro
    #: segredo, os CPFs já guardados deixam de bater e a mesma pessoa conseguiria outra conta.
    #: Sem ele, a impressão usa um segredo derivado do KIVO_JWT_SECRET (então não troque aquele).
    document_pepper: SecretStr | None = None
    #: Entrar com Google: IDs de cliente OAuth aceitos como audiência do ID token (lista JSON).
    #: Basta o cliente "Web" (o Android pede o token para ele). Vazio: entrar com Google desligado.
    google_client_ids: list[str] = Field(default_factory=list)
    #: Conta dona do painel (acesso exclusivo). Ponha aqui o seu e-mail: ao subir, a API dá o
    #: perfil `owner` a essa conta (depois que ela existir — crie-a pelo app/painel) e rebaixa
    #: qualquer outro dono a admin, para que só este e-mail seja o dono. O painel não mexe no
    #: dono. Vazio: ninguém é promovido automaticamente.
    owner_email: str = ""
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
    #: Senhas erradas para um mesmo e-mail, de qualquer IP (trava contra quem troca de IP).
    login_max_attempts_per_email: int = Field(20, ge=1)
    login_email_window_seconds: int = Field(900, ge=1)
    #: Senhas erradas vindas de um mesmo IP, para qualquer e-mail (na janela de login_window_seconds).
    login_max_failures_per_ip: int = Field(50, ge=1)
    #: Cadastros por IP por hora (cada um custa um Argon2 pesado de propósito).
    signup_max_per_ip_per_hour: int = Field(10, ge=1)
    #: CPF (documents.py): tentativas erradas (inválido ou de outra conta) por conta na janela.
    document_max_failures: int = Field(5, ge=1)
    document_window_seconds: int = Field(900, ge=1)
    #: Tentativas com CPF de OUTRA conta em 24 h a partir das quais a conta fica travada por 24 h
    #: (e a equipe vê no painel). Errar a digitação não conta aqui; usar o CPF de alguém, sim.
    document_duplicates_per_day: int = Field(3, ge=1)
    #: Amizades: pedidos novos por conta por dia, pedidos esperando resposta e amigos no máximo.
    #: Buscas de pessoas e perfis abertos por conta, por hora (contra varrer os IDs).
    friend_lookups_per_hour: int = Field(300, ge=1)
    friend_requests_per_day: int = Field(40, ge=1)
    friend_pending_max: int = Field(100, ge=1)
    friends_max: int = Field(1000, ge=1)
    #: Envios de progresso por conta por minuto (o app junta as ações em lotes).
    events_requests_per_minute: int = Field(120, ge=1)

    #: Proxies de confiança na frente da API. O IP de quem chama é o que o último deles anotou
    #: no X-Forwarded-For (contando da direita). 0: o IP da conexão (API exposta direto).
    #: Nunca confie no primeiro IP do cabeçalho: quem chama escreve o que quiser ali.
    trusted_proxy_hops: int = Field(0, ge=0, le=5)

    max_events_per_request: int = Field(100, ge=1, le=500)

    # ── Captcha (Cloudflare Turnstile, captcha.py) ───────────────────────
    #: Chaves do widget criado em dash.cloudflare.com > Turnstile. Sem as duas, não há captcha.
    turnstile_site_key: str | None = None
    turnstile_secret_key: SecretStr | None = None
    #: `adaptive`: só quem parece suspeito resolve o captcha (senhas erradas, muitos cadastros do
    #: mesmo IP, chamada sem navegador). `always`: todo login e cadastro. `off`: nunca.
    captcha_mode: Literal["off", "adaptive", "always"] = "adaptive"
    #: Senhas erradas para um e-mail (de qualquer IP) a partir das quais o login pede captcha.
    captcha_after_email_failures: int = Field(3, ge=1)
    #: Senhas erradas vindas de um IP (para qualquer e-mail) a partir das quais ele pede captcha.
    captcha_after_ip_failures: int = Field(8, ge=1)
    #: Cadastros do mesmo IP na hora a partir dos quais o próximo pede captcha.
    captcha_after_signups_per_ip: int = Field(2, ge=0)

    # ── Escudo contra abuso e DoS (shield.py) ────────────────────────────
    #: Pedidos por minuto de um mesmo IP, em toda a API (escolas e famílias dividem o IP: folgado).
    #: 0 desliga.
    requests_per_minute_per_ip: int = Field(900, ge=0)
    #: Pedidos por minuto de um mesmo IP nas rotas de conta (/auth: entrar, cadastrar, renovar).
    auth_requests_per_minute_per_ip: int = Field(40, ge=0)
    #: Pedidos por minuto de um mesmo IP na voz (/speech). O app guarda cada áudio para sempre,
    #: então quem passa disso está pedindo texto à toa. 0 desliga.
    speech_requests_per_minute_per_ip: int = Field(240, ge=0)
    #: Pedidos sendo atendidos ao mesmo tempo nesta instância. Acima disso: 503 na hora, em vez
    #: de enfileirar até cair. 0 desliga.
    max_concurrent_requests: int = Field(80, ge=0)
    #: Senhas (Argon2, 64 MiB cada) conferidas ao mesmo tempo. Protege a memória contra uma
    #: enxurrada de logins; o resto espera na fila até `password_queue_seconds`, depois 503.
    max_concurrent_password_hashes: int = Field(2, ge=1, le=32)
    password_queue_seconds: float = Field(10, gt=0, le=60)
    #: Prazo de um pedido inteiro (inclusive o envio do corpo). Acima disso: 504.
    request_timeout_seconds: float = Field(60, gt=0, le=600)

    @property
    def captcha_enabled(self) -> bool:
        return self.captcha_mode != "off" and bool(self.turnstile_site_key and self.turnstile_secret_key)

    # Segurança de borda.
    #: Tamanho máximo do corpo de uma requisição (bytes). Acima disso: 413.
    max_body_bytes: int = Field(1_000_000, ge=10_000)
    #: Endereços pelos quais a API pode ser chamada (ex.: ["kivo-api.onrender.com"]). Vazio: qualquer um.
    allowed_hosts: list[str] = Field(default_factory=list)
    #: Documentação interativa (/docs). Padrão: ligada em dev/test, desligada em staging/prod.
    docs_enabled: bool | None = None

    @property
    def document_key(self) -> bytes:
        """Chave do HMAC do CPF: o KIVO_DOCUMENT_PEPPER, ou uma derivada do segredo dos tokens."""
        if self.document_pepper is not None and self.document_pepper.get_secret_value():
            return self.document_pepper.get_secret_value().encode()
        base = self.jwt_secret.get_secret_value().encode()
        return hmac.new(base, b"kivo/document-pepper/v1", hashlib.sha256).digest()

    @property
    def deployed(self) -> bool:
        """Rodando num servidor de verdade (teste ou produção)."""
        return self.env in ("staging", "prod")

    @property
    def show_docs(self) -> bool:
        return self.docs_enabled if self.docs_enabled is not None else not self.deployed

    # Voz do app em português (leitura em voz alta), gerada aqui com o modelo Kokoro.
    # Sem a pasta do modelo, /speech responde 503 e o app usa a voz do aparelho.
    tts_model_dir: Path | None = None
    #: Voz do app: `kivo` (menino adolescente, a padrão; ver speech.TIMBRES) ou uma voz do
    #: Kokoro em português: pf_dora (feminina), pm_alex e pm_santa (masculinas).
    tts_voice: str = "kivo"
    #: 1,1: o ritmo de quem conversa (em 1,0 a voz lia devagar, como quem dita).
    tts_speed: float = Field(1.1, ge=0.5, le=2.0)
    #: O arquivo do modelo na pasta (o mesmo da imagem Docker e da ação "Voz do app").
    tts_model_file: str = "kokoro-v1.0.fp16.onnx"
    tts_max_chars: int = Field(300, ge=20, le=1000)
    #: Trechos novos (fora do cache) que um mesmo IP pode pedir por minuto.
    tts_new_per_minute: int = Field(30, ge=1)
    #: Teto de trechos novos por hora, somando todo mundo (protege a CPU e o tamanho do banco).
    tts_new_per_hour: int = Field(600, ge=1)
    #: False: o servidor não gera voz, só entrega o áudio já guardado no banco (gerado antes por
    #: `python -m kivo_api.speech_warm`). Para planos sem CPU nem memória para o modelo (o
    #: gratuito do Render): o modelo nem é carregado. Trecho sem áudio: 404, e o app lê aquele
    #: trecho com a voz do aparelho.
    tts_generate: bool = True
    #: Quem gera a voz: `kokoro` (modelo aberto, roda aqui, nada sai para fora — o padrão) ou
    #: `elevenlabs` (TTS neural em nuvem, voz mais natural). No ElevenLabs, o TEXTO DO CONTEÚDO do
    #: app (lições, episódios) é enviado ao serviço para virar áudio; nunca dado de usuário. O
    #: áudio é guardado no banco igual, então paga-se uma vez por trecho novo, não por reprodução.
    #: Trocar de provedor (ou de voz/modelo) muda a chave de cada áudio: a ação "Voz do app" gera
    #: tudo de novo. A identidade (voz/modelo) tem de ser a MESMA em quem gera e em quem entrega.
    tts_provider: Literal["kokoro", "elevenlabs"] = "kokoro"
    #: Chave da API do ElevenLabs (xi-api-key). Sem ela (ou sem a voz), o provedor `elevenlabs`
    #: fica desligado: a API responde 503 e o app usa a voz do aparelho. Guarde como segredo.
    elevenlabs_api_key: SecretStr | None = None
    #: ID da voz do ElevenLabs (o "Voice ID" no painel deles). Escolha uma voz de menino/jovem
    #: para combinar com o `kivo`. Precisa ser a mesma na ação "Voz do app" e na API.
    elevenlabs_voice_id: str = ""
    #: Modelo do ElevenLabs. `eleven_multilingual_v2` é o mais natural (detecta o idioma pelo
    #: texto); `eleven_turbo_v2_5`/`eleven_flash_v2_5` são mais baratos e aceitam forçar o idioma.
    elevenlabs_model: str = "eleven_multilingual_v2"
    #: Endereço da API do ElevenLabs (trocável só para teste).
    elevenlabs_base_url: str = "https://api.elevenlabs.io"

    # ── Pagamentos (Mercado Pago, billing/) ──────────────────────────────
    #: Access Token da conta Mercado Pago (de teste: começa com TEST-). Sem ele, os planos pagos
    #: ficam desligados: a API responde 503 e nada é cobrado nem "simulado".
    mercadopago_access_token: SecretStr | None = None
    #: Assinatura secreta dos avisos (Webhooks > Assinatura secreta, no painel do Mercado Pago).
    mercadopago_webhook_secret: SecretStr | None = None
    #: Endereço público desta API. O aviso (webhook) é cadastrado no painel do Mercado Pago com
    #: <public_api_url>/api/v1/billing/webhook; aqui ele só aparece para conferência. Ex.: https://kivo-api.onrender.com
    public_api_url: str | None = None
    #: Endereço do app web (para onde a pessoa volta depois de pagar). Ex.: https://kivo.vercel.app
    app_url: str | None = None
    #: Planos pagos à venda? Fechados por padrão: novas compras recebem 403 e as ofertas saem
    #: com `enabled: false`. Avisos (webhook), conferência e cancelamento de compras antigas
    #: continuam funcionando. Para abrir: KIVO_PAID_PLANS_OPEN=true.
    paid_plans_open: bool = False
    #: Compras que uma conta pode iniciar por hora (protege contra abuso e robôs).
    checkout_per_hour: int = Field(8, ge=1)
    #: Avisos do Mercado Pago aceitos por minuto, por IP (antes de conferir a assinatura).
    webhook_per_minute: int = Field(240, ge=10)

    @property
    def billing_enabled(self) -> bool:
        return bool(self.mercadopago_access_token and self.mercadopago_webhook_secret and self.app_url)

    @field_validator("public_api_url", "app_url")
    @classmethod
    def _no_trailing_slash(cls, url: str | None) -> str | None:
        return url.strip().rstrip("/") or None if url else None

    @field_validator("owner_email")
    @classmethod
    def _normalize_owner_email(cls, email: str) -> str:
        return normalize_email(email)

    @field_validator("database_url")
    @classmethod
    def _async_driver(cls, url: str) -> str:
        """
        Provedores de hospedagem (Render, Railway, Heroku, Neon…) entregam `postgres://…` ou
        `postgresql://…`. A API usa o driver assíncrono: a URL vira `postgresql+asyncpg://…`.
        O asyncpg não entende `sslmode=`; ele vira `ssl=` (mesmo significado).
        Espaços e quebras de linha nas pontas (comuns ao colar num painel de segredos) saem.
        """
        url = url.strip()
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                url = "postgresql+asyncpg://" + url.removeprefix(prefix)
        if url.startswith("postgresql+asyncpg://") and "sslmode=" in url:
            url = url.replace("sslmode=", "ssl=")
        return url

    @model_validator(mode="after")
    def _safe_in_production(self) -> "Settings":
        if self.deployed:
            secret = self.jwt_secret.get_secret_value()
            if secret == DEV_JWT_SECRET or len(secret) < 32:
                raise ValueError("Defina KIVO_JWT_SECRET com um segredo forte (32+ caracteres) em produção.")
            if self.database_url.startswith("sqlite"):
                raise ValueError("Use PostgreSQL em produção (KIVO_DATABASE_URL=postgresql+asyncpg://...).")
            pepper = self.document_pepper.get_secret_value() if self.document_pepper else ""
            if pepper and len(pepper) < 32:
                raise ValueError("KIVO_DOCUMENT_PEPPER precisa de 32+ caracteres.")
            if "*" in self.cors_origins:
                raise ValueError(
                    "KIVO_CORS_ORIGINS não pode ser '*' num servidor: liste o endereço do app web."
                )
            local = ("http://localhost", "http://127.0.0.1")
            if any(not o.startswith(("https://", *local)) for o in self.cors_origins):
                raise ValueError("KIVO_CORS_ORIGINS: use https:// nos endereços do app web.")
            if self.mercadopago_access_token:
                if not self.mercadopago_webhook_secret:
                    raise ValueError(
                        "Defina KIVO_MERCADOPAGO_WEBHOOK_SECRET: sem ela os avisos de pagamento "
                        "não são conferidos."
                    )
                for name, url in (("KIVO_APP_URL", self.app_url),):
                    if not url or not url.startswith("https://"):
                        raise ValueError(f"{name}: use o endereço https:// (necessário para os pagamentos).")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
