"""Tabelas. Tipos portáveis: os mesmos modelos rodam em PostgreSQL e em SQLite."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base

ROLES = ("student", "guardian", "editor", "admin")
AGE_GROUPS = ("kids", "teens", "adults")
EVENT_TYPES = (
    "lesson_completed",
    "game_level_completed",
    "quick_challenge",
    "term_viewed",
    "profession_viewed",
    "answer",
)

JsonType = JSON().with_variant(JSONB(), "postgresql")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('student', 'guardian', 'editor', 'admin')", name="role"),
        CheckConstraint("age_group IS NULL OR age_group IN ('kids', 'teens', 'adults')", name="age_group"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    # Sempre minúsculo e sem espaços (normalizado antes de gravar).
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(24))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(16), default="student")
    age_group: Mapped[str | None] = mapped_column(String(8), default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class RefreshToken(Base):
    """Token de renovação (opaco). Guardamos só o hash SHA-256; o valor vai uma vez para o app."""

    __tablename__ = "refresh_tokens"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # Todos os tokens de uma mesma sessão compartilham a família: reuso derruba a família inteira.
    family_id: Mapped[uuid.UUID] = mapped_column(Uuid, index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=None)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=None)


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
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    xp: Mapped[int] = mapped_column(Integer, default=0)
    data: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
