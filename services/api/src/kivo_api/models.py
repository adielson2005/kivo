"""Tabelas. Tipos portáveis: os mesmos modelos rodam em PostgreSQL e em SQLite."""

import secrets
import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
    Uuid,
    false,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base, UtcDateTime, utcnow
from .permissions import STAFF_ROLES

#: Perfis da especificação: aluno, responsável, professor, editor, revisor técnico,
#: moderador, suporte e administrador. `owner` (dono) é o administrador protegido: pode tudo,
#: mas o painel não rebaixa, suspende nem cria outro — nasce só do KIVO_OWNER_EMAIL. O que cada
#: perfil pode fazer: permissions.py.
ROLES = ("student", "guardian", "teacher", "editor", "reviewer", "moderator", "support", "admin", "owner")
AGE_GROUPS = ("kids", "teens", "adults")
CONTENT_KINDS = ("lesson", "assessment", "game_level", "term", "profession", "quick_challenge")
CONTENT_STATUSES = ("draft", "review", "published", "archived")


def _one_of(column: str, values: tuple[str, ...]) -> str:
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


EVENT_TYPES = (
    "lesson_completed",
    "game_level_completed",
    "quick_challenge",
    "term_viewed",
    "profession_viewed",
    "answer",
)

JsonType = JSON().with_variant(JSONB(), "postgresql")
#: Para colunas que podem não ter valor: None vira NULL do SQL, não o JSON `null`.
NullableJson = JSON(none_as_null=True).with_variant(JSONB(none_as_null=True), "postgresql")


#: ID público: 9 dígitos, aleatório (não revela a ordem nem quantas contas existem).
PUBLIC_ID_MIN = 100_000_000
PUBLIC_ID_MAX = 999_999_999
_random = secrets.SystemRandom()


def new_public_id() -> int:
    return _random.randint(PUBLIC_ID_MIN, PUBLIC_ID_MAX)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(_one_of("role", ROLES), name="role"),
        CheckConstraint("age_group IS NULL OR age_group IN ('kids', 'teens', 'adults')", name="age_group"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    #: ID público (como o do Facebook): para achar a pessoa e mandar pedido de amizade.
    public_id: Mapped[int] = mapped_column(Integer, unique=True, default=new_public_id)
    # Sempre minúsculo e sem espaços (normalizado antes de gravar).
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(24))
    #: Nome de usuário (@), único, sempre minúsculo. Opcional.
    username: Mapped[str | None] = mapped_column(String(20), unique=True, default=None)
    #: "Sobre você", curto e opcional (crianças não têm: minimização de dados).
    bio: Mapped[str | None] = mapped_column(String(160), default=None)
    #: Muda a cada foto nova (o app sabe quando baixar de novo). None: sem foto.
    avatar_version: Mapped[str | None] = mapped_column(String(32), default=None, index=True)
    #: Argon2id. Vazio em conta criada com Google (que entra só pelo Google).
    password_hash: Mapped[str | None] = mapped_column(String(255), default=None)
    #: Identificador fixo da conta Google ligada (`sub` do ID token).
    google_sub: Mapped[str | None] = mapped_column(String(64), unique=True, default=None)
    role: Mapped[str] = mapped_column(String(16), default="student")
    age_group: Mapped[str | None] = mapped_column(String(8), default=None)
    #: Escolhas do onboarding (formato: schemas.StudyProfile). Saem junto com a conta.
    profile: Mapped[dict[str, Any] | None] = mapped_column(NullableJson, default=None)
    onboarded_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    #: Ajustes do app e o que a pessoa guardou (formatos: schemas.Preferences e schemas.Library).
    preferences: Mapped[dict[str, Any] | None] = mapped_column(NullableJson, default=None)
    library: Mapped[dict[str, Any] | None] = mapped_column(NullableJson, default=None)
    #: LGPD: versão dos Termos/Política aceita, quando, e a autorização do responsável.
    terms_version: Mapped[str | None] = mapped_column(String(16), default=None)
    terms_accepted_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    guardian_consent_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    #: CPF (documents.py): só a impressão (HMAC), única no banco — uma pessoa, uma conta — e os
    #: 2 últimos dígitos. O CPF em si nunca é guardado. Sai junto com a conta (libera o CPF).
    document_digest: Mapped[str | None] = mapped_column(String(64), unique=True, default=None)
    document_hint: Mapped[str | None] = mapped_column(String(2), default=None)
    document_added_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    #: País da conta (ISO-3166-1 alfa-2), o palpite do cadastro (geo.py). None: não deu para
    #: saber. "BR" ou qualquer sinal de Brasil mantém o CPF obrigatório.
    country: Mapped[str | None] = mapped_column(String(2), default=None)
    #: Dispensada do CPF por ser de fora: automática (geo.py, sem nenhum sinal de Brasil) ou
    #: liberada à mão pela equipe (pedido de quem mora fora e não tem CPF).
    document_exempt: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    #: Como a isenção foi dada: "geo" (automática no cadastro) ou "manual" (equipe aprovou).
    document_exempt_reason: Mapped[str | None] = mapped_column(String(8), default=None)
    #: Quando a pessoa pediu isenção ("moro fora, não tenho CPF"), à espera da equipe. None: sem
    #: pedido em aberto (nunca pediu, ou já foi decidido).
    document_waiver_requested_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    #: Conta suspensa pela equipe (painel): não entra nem usa a API.
    suspended_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    suspended_reason: Mapped[str | None] = mapped_column(String(200), default=None)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, server_default=func.now())

    @property
    def has_document(self) -> bool:
        return self.document_digest is not None

    @property
    def document_masked(self) -> str | None:
        """O CPF como aparece na tela: •••.•••.•••-12 (só os 2 últimos dígitos são guardados)."""
        return f"•••.•••.•••-{self.document_hint}" if self.document_hint else None

    @property
    def document_required(self) -> bool:
        """
        Adolescentes e adultos informam o CPF depois de criar a conta (crianças, não; quem é de
        fora, dispensado — geo.py). Uma vez isenta ou com CPF, não pede mais. Contas da equipe
        (painel), inclusive o dono, não precisam: o CPF é para o controle "uma pessoa, uma conta"
        entre os alunos, não para quem opera o Kivo Lab.
        """
        if self.role in STAFF_ROLES:
            return False
        return self.age_group != "kids" and self.document_digest is None and not self.document_exempt

    @property
    def document_waiver_pending(self) -> bool:
        """Pediu isenção ("moro fora, sem CPF") e ainda espera a equipe."""
        return (
            self.document_waiver_requested_at is not None
            and not self.document_exempt
            and self.document_digest is None
        )

    @property
    def has_password(self) -> bool:
        return self.password_hash is not None

    @property
    def google_linked(self) -> bool:
        return self.google_sub is not None


class UserAvatar(Base):
    """
    Foto do perfil, já tratada pelo servidor (avatar.py): quadrada, pequena, em JPEG e sem
    metadados (nada de localização ou modelo do celular). Sai junto com a conta.
    """

    __tablename__ = "user_avatars"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    content_type: Mapped[str] = mapped_column(String(32), default="image/jpeg")
    data: Mapped[bytes] = mapped_column(LargeBinary)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


DOCUMENT_OUTCOMES = ("duplicate", "locked")


class DocumentAttempt(Base):
    """
    Tentativa de usar um CPF que já está em outra conta (ou de insistir depois da trava).
    Fica para a equipe acompanhar no painel: a mesma impressão vinda de várias contas é
    sinal de contas duplicadas. Nunca guarda o CPF, só a impressão (documents.py).
    """

    __tablename__ = "document_attempts"
    __table_args__ = (CheckConstraint(_one_of("outcome", DOCUMENT_OUTCOMES), name="outcome"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    #: Quem tentou (sai junto com a conta dela).
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    #: A conta que já tem o CPF (vazio se ela foi excluída depois).
    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), default=None, index=True
    )
    kind: Mapped[str] = mapped_column(String(8), default="cpf")
    digest: Mapped[str] = mapped_column(String(64), index=True)
    outcome: Mapped[str] = mapped_column(String(16))
    ip: Mapped[str | None] = mapped_column(String(64), default=None)
    at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow, index=True)


FRIENDSHIP_STATUSES = ("pending", "accepted")


class Friendship(Base):
    """
    Pedido de amizade (`pending`) ou amizade (`accepted`). Uma linha por par, nos dois
    sentidos: `user_low` é sempre o menor id (o banco garante um só registro por par).
    """

    __tablename__ = "friendships"
    __table_args__ = (
        UniqueConstraint("user_low", "user_high"),
        CheckConstraint(_one_of("status", FRIENDSHIP_STATUSES), name="status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_low: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    user_high: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    #: Quem mandou o pedido.
    requester_id: Mapped[uuid.UUID] = mapped_column(Uuid)
    status: Mapped[str] = mapped_column(String(10), default="pending")
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    accepted_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)


class UserBlock(Base):
    """Bloqueio: quem bloqueou some para quem foi bloqueado (busca, perfil, pedidos)."""

    __tablename__ = "user_blocks"

    blocker_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    blocked_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class RefreshToken(Base):
    """Token de renovação (opaco). Guardamos só o hash SHA-256; o valor vai uma vez para o app."""

    __tablename__ = "refresh_tokens"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # Todos os tokens de uma mesma sessão compartilham a família: reuso derruba a família inteira.
    family_id: Mapped[uuid.UUID] = mapped_column(Uuid, index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime)
    expires_at: Mapped[datetime] = mapped_column(UtcDateTime)
    used_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    revoked_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)


class ProgressEvent(Base):
    """Uma ação de aprendizagem. O XP é calculado pelo servidor — nunca aceito do app."""

    __tablename__ = "progress_events"
    __table_args__ = (
        UniqueConstraint("user_id", "client_event_id", name="uq_progress_events_user_client"),
        Index("ix_progress_events_user_type_ref", "user_id", "type", "ref_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # Gerado no app: reenviar o mesmo evento não conta duas vezes (idempotência).
    client_event_id: Mapped[uuid.UUID] = mapped_column(Uuid)
    type: Mapped[str] = mapped_column(String(32))
    ref_id: Mapped[str] = mapped_column(String(128))
    occurred_at: Mapped[datetime] = mapped_column(UtcDateTime)
    received_at: Mapped[datetime] = mapped_column(UtcDateTime, server_default=func.now())
    xp: Mapped[int] = mapped_column(Integer, default=0)
    data: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)


class ContentItem(Base):
    """
    Conteúdo editado no painel: aulas, provas, fases dos jogos, termos, profissões e desafios.

    `draft_data` é a cópia de trabalho; `published_data`, o que está no ar. Editar algo já
    publicado não tira a versão publicada do ar: ela só muda quando a revisão aprova.
    """

    __tablename__ = "content_items"
    __table_args__ = (
        UniqueConstraint("kind", "ref", name="uq_content_items_kind_ref"),
        CheckConstraint(_one_of("kind", CONTENT_KINDS), name="kind"),
        CheckConstraint(_one_of("status", CONTENT_STATUSES), name="status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    kind: Mapped[str] = mapped_column(String(32))
    #: Id usado pelo app e pelos eventos de progresso (ex.: "algoritmos", "bug-hunt:3").
    ref: Mapped[str] = mapped_column(String(128))
    title: Mapped[str] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(16), default="draft")
    draft_data: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
    published_data: Mapped[dict[str, Any] | None] = mapped_column(NullableJson, default=None)
    #: Título da versão no ar (o `title` acompanha o rascunho).
    published_title: Mapped[str | None] = mapped_column(String(200), default=None)
    #: Sobe a cada edição: quem salva com uma versão antiga recebe 409 em vez de apagar o trabalho alheio.
    version: Mapped[int] = mapped_column(Integer, default=1)
    review_note: Mapped[str | None] = mapped_column(String(1000), default=None)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    #: Quem fez a última edição (a revisão precisa ser de outra pessoa).
    updated_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), default=None
    )
    published_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    published_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), default=None
    )


class AuditEntry(Base):
    """Registro das alterações administrativas: quem fez, o quê, em quê e quando."""

    __tablename__ = "audit_log"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow, index=True)
    actor_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), default=None, index=True
    )
    #: E-mail de quem fez, guardado na hora (a conta pode deixar de existir depois).
    actor_email: Mapped[str | None] = mapped_column(String(254), default=None)
    action: Mapped[str] = mapped_column(String(48))
    target_type: Mapped[str] = mapped_column(String(32))
    target_id: Mapped[str] = mapped_column(String(160))
    details: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)


class SpeechAudio(Base):
    """Áudio já gerado da voz do app (speech.py), por voz + velocidade + texto."""

    __tablename__ = "speech_audio"

    #: SHA-256 de voz, velocidade e texto.
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    voice: Mapped[str] = mapped_column(String(32))
    text: Mapped[str] = mapped_column(String(1000))
    audio: Mapped[bytes] = mapped_column(LargeBinary)
    #: Formas da boca do mascote ao longo do áudio (lipsync.py), em JSON. Vazio: o app improvisa.
    mouth: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, server_default=func.now())


class SpeechMiss(Base):
    """
    Trecho que o app pediu e não tinha áudio (saiu na voz do aparelho). A ação "Voz do app"
    gera esses trechos de tempos em tempos (`speech_warm --faltando`): a voz do app se completa
    sozinha, mesmo para textos fora da lista (um app antigo, um texto novo do catálogo).
    """

    __tablename__ = "speech_miss"

    #: SHA-256 de idioma + texto (não depende da voz: vale depois de uma troca de voz).
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    lang: Mapped[str] = mapped_column(String(8))
    text: Mapped[str] = mapped_column(String(1000))
    hits: Mapped[int] = mapped_column(Integer, default=1)
    last_seen: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow, index=True)


# ── Planos e pagamentos (billing/) ────────────────────────────────────────
PLAN_IDS = ("pro", "high", "max", "family")
SUBSCRIPTION_STATUSES = ("pending", "active", "past_due", "canceled", "expired")


class Organization(Base):
    """Escola ou empresa com vagas do plano (plano escolar / institucional)."""

    __tablename__ = "organizations"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(120))
    kind: Mapped[str] = mapped_column(String(16), default="school")
    plan_id: Mapped[str] = mapped_column(String(16), default="pro")
    seats: Mapped[int] = mapped_column(Integer, default=30)
    #: Até quando as vagas valem (None: ainda não ativada / sem pagamento).
    active_until: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    #: Código para os alunos entrarem: só o hash (SHA-256) fica no banco.
    join_code_hash: Mapped[str | None] = mapped_column(String(64), unique=True, default=None)
    contact_email: Mapped[str | None] = mapped_column(String(254), default=None)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class OrgMember(Base):
    __tablename__ = "org_members"
    __table_args__ = (UniqueConstraint("org_id", "user_id"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    joined_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class OrgRequest(Base):
    """Pedido de proposta do plano escolar (o painel mostra; a equipe entra em contato)."""

    __tablename__ = "org_requests"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), default=None
    )
    institution: Mapped[str] = mapped_column(String(120))
    contact_name: Mapped[str] = mapped_column(String(80))
    contact_email: Mapped[str] = mapped_column(String(254))
    city: Mapped[str] = mapped_column(String(80))
    students: Mapped[int] = mapped_column(Integer)
    message: Mapped[str | None] = mapped_column(String(600), default=None)
    status: Mapped[str] = mapped_column(String(16), default="new")
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class BillingCheckout(Base):
    """
    Uma compra iniciada: o `id` vai para o Mercado Pago como `external_reference` (nada da
    conta vai junto). O preço é o do servidor (billing/offers.py), nunca o que o app mandar.
    """

    __tablename__ = "billing_checkouts"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, default=None
    )
    org_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("organizations.id", ondelete="CASCADE"), index=True, default=None
    )
    offer_id: Mapped[str] = mapped_column(String(32))
    #: "subscription" (mensal recorrente no cartão) ou "payment" (pagamento único).
    kind: Mapped[str] = mapped_column(String(16))
    amount_cents: Mapped[int] = mapped_column(Integer)
    months: Mapped[int] = mapped_column(Integer)
    provider_id: Mapped[str | None] = mapped_column(String(64), index=True, default=None)
    status: Mapped[str] = mapped_column(String(16), default="created")
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class Subscription(Base):
    """O plano de uma conta: recorrente (cartão, renova sozinho) ou pré-pago (até `current_period_end`)."""

    __tablename__ = "subscriptions"
    __table_args__ = (
        CheckConstraint(_one_of("plan_id", PLAN_IDS), name="plan_id"),
        CheckConstraint(_one_of("status", SUBSCRIPTION_STATUSES), name="status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    plan_id: Mapped[str] = mapped_column(String(16))
    mode: Mapped[str] = mapped_column(String(16))  # recurring | prepaid
    status: Mapped[str] = mapped_column(String(16), default="pending")
    #: Assinatura recorrente: id do "preapproval" no Mercado Pago.
    provider_ref: Mapped[str | None] = mapped_column(String(64), unique=True, default=None)
    current_period_end: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    canceled_at: Mapped[datetime | None] = mapped_column(UtcDateTime, default=None)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class Payment(Base):
    """Pagamento confirmado pelo Mercado Pago (só o necessário: nada de dados do cartão)."""

    __tablename__ = "payments"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    provider_payment_id: Mapped[str] = mapped_column(String(64), unique=True)
    checkout_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("billing_checkouts.id", ondelete="SET NULL"), index=True, default=None
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True, default=None
    )
    org_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("organizations.id", ondelete="SET NULL"), index=True, default=None
    )
    amount_cents: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(24))
    method: Mapped[str | None] = mapped_column(String(24), default=None)
    #: Já aplicado (prazo estendido)? Um pagamento nunca vale duas vezes.
    applied: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class WebhookEvent(Base):
    """Avisos recebidos do Mercado Pago (para não processar o mesmo aviso duas vezes)."""

    __tablename__ = "webhook_events"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    #: tipo + id do recurso + request-id do aviso.
    key: Mapped[str] = mapped_column(String(160), unique=True)
    topic: Mapped[str] = mapped_column(String(48))
    resource_id: Mapped[str] = mapped_column(String(64))
    received_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    outcome: Mapped[str | None] = mapped_column(String(48), default=None)


class FamilyMember(Base):
    """Conta que usa o plano família de outra (o dono paga; até 4 membros)."""

    __tablename__ = "family_members"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    member_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    joined_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class FamilyInvite(Base):
    """Convite do plano família: código de uso único, guardado só como hash, com validade."""

    __tablename__ = "family_invites"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    code_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(UtcDateTime)
    used_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), default=None
    )
