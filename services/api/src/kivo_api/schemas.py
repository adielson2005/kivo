"""Formatos de entrada e saída da API (validados pelo Pydantic)."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from .rules import MAX_GAME_LEVEL_BASE_XP, MAX_LIGHTNING_QUESTIONS

AgeGroup = Literal["kids", "teens", "adults"]
Role = Literal["student", "guardian", "editor", "admin"]
EventType = Literal[
    "lesson_completed",
    "game_level_completed",
    "quick_challenge",
    "term_viewed",
    "profession_viewed",
    "answer",
]


# ── Contas ──────────────────────────────────────────────────────────


class SignUpIn(BaseModel):
    name: str = Field(max_length=64)
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)
    age_group: AgeGroup | None = None


class SignInIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)


class RefreshIn(BaseModel):
    refresh_token: str = Field(min_length=20, max_length=200)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: str
    role: Role
    age_group: AgeGroup | None
    created_at: datetime


class UserUpdateIn(BaseModel):
    name: str | None = Field(default=None, max_length=64)
    age_group: AgeGroup | None = None


class DeleteAccountIn(BaseModel):
    password: str = Field(max_length=256, description="Senha atual, para confirmar.")


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: Literal["bearer"] = "bearer"  # noqa: S105 — tipo do token (OAuth2), não é segredo
    #: Segundos até o token de acesso expirar.
    expires_in: int


class AuthOut(BaseModel):
    user: UserOut
    tokens: TokenPair


# ── Progresso ───────────────────────────────────────────────────────


class EventIn(BaseModel):
    """Uma ação de aprendizagem. O XP NÃO vem do app: o servidor calcula."""

    id: uuid.UUID = Field(description="Gerado no app; reenviar o mesmo id não conta duas vezes.")
    type: EventType
    ref_id: str = Field(
        min_length=1, max_length=128, description="Aula, `jogo:fase`, termo, profissão, desafio ou conceito."
    )
    occurred_at: datetime
    correct: bool | None = Field(default=None, description="Desafio rápido e respostas.")
    mistakes: int | None = Field(default=None, ge=0, le=99, description="Fase de jogo.")
    base_xp: int | None = Field(
        default=None, ge=1, le=MAX_GAME_LEVEL_BASE_XP, description="XP-base da fase de jogo."
    )
    total: int | None = Field(
        default=None, ge=1, le=MAX_LIGHTNING_QUESTIONS, description="Desafio Relâmpago: perguntas da rodada."
    )


class EventsIn(BaseModel):
    # Teto rígido; o limite efetivo é KIVO_MAX_EVENTS_PER_REQUEST (padrão 100).
    events: list[EventIn] = Field(min_length=1, max_length=500)


class LevelOut(BaseModel):
    level: int
    xp_into_level: int
    xp_for_next: int
    xp_to_next: int
    progress: float


class SummaryOut(BaseModel):
    xp: int
    level: LevelOut
    lessons_completed: int
    game_levels_completed: int
    streak: int


class EventResult(BaseModel):
    id: uuid.UUID
    status: Literal["accepted", "duplicate"]
    xp: int


class EventsOut(BaseModel):
    results: list[EventResult]
    xp_awarded: int
    summary: SummaryOut


class EventOut(BaseModel):
    """Evento já registrado, com o XP que o servidor deu. Serve para restaurar o progresso no app."""

    id: uuid.UUID
    type: EventType
    ref_id: str
    occurred_at: datetime
    xp: int
    correct: bool | None = None
    mistakes: int | None = None
    base_xp: int | None = None
    total: int | None = None


class EventsPage(BaseModel):
    events: list[EventOut]
    #: Passe em `cursor` para buscar a próxima página; `null` quando acabou.
    next_cursor: str | None


class AdminStatsOut(BaseModel):
    users: int
    events: int
