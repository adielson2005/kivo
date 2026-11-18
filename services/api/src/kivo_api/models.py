"""Tabelas. Tipos portáveis: os mesmos modelos rodam em PostgreSQL e em SQLite."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    String,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base, UtcDateTime, utcnow

#: Perfis da especificação: aluno, responsável, professor, editor, revisor técnico,
#: moderador, suporte e administrador. O que cada um pode fazer: permissions.py.
ROLES = ("student", "guardian", "teacher", "editor", "reviewer", "moderator", "support", "admin")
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


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(_one_of("role", ROLES), name="role"),
        CheckConstraint("age_group IS NULL OR age_group IN ('kids', 'teens', 'adults')", name="age_group"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    # Sempre minúsculo e sem espaços (normalizado antes de gravar).
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(24))
    #: Nome de usuário (@), único, sempre minúsculo. Opcional.
    username: Mapped[str | None] = mapped_column(String(20), unique=True, default=None)
    #: "Sobre você", curto e opcional (crianças não têm: minimização de dados).
    bio: Mapped[str | None] = mapped_column(String(160), default=None)
    #: Muda a cada foto nova (o app sabe quando baixar de novo). None: sem foto.
    avatar_version: Mapped[str | None] = mapped_column(String(32), default=None)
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
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, server_default=func.now())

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
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, server_default=func.now())
