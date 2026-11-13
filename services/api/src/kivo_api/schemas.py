"""Formatos de entrada e saída da API (validados pelo Pydantic)."""

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

from .permissions import permissions_of
from .rules import MAX_GAME_LEVEL_BASE_XP, MAX_LIGHTNING_QUESTIONS

AgeGroup = Literal["kids", "teens", "adults"]
Role = Literal["student", "guardian", "teacher", "editor", "reviewer", "moderator", "support", "admin"]
ContentKind = Literal["lesson", "assessment", "game_level", "term", "profession", "quick_challenge"]
ContentStatus = Literal["draft", "review", "published", "archived"]
ContentAction = Literal["edit", "submit", "approve", "reject", "archive", "restore"]
#: Ids do app: minúsculas, números e hífens; fases levam o jogo antes (ex.: "bug-hunt:3").
REF_PATTERN = r"^[a-z0-9][a-z0-9_-]*(:[a-z0-9][a-z0-9_-]*)?$"
EventType = Literal[
    "lesson_completed",
    "game_level_completed",
    "quick_challenge",
    "term_viewed",
    "profession_viewed",
    "answer",
]


Knowledge = Literal["none", "basic", "some", "pro"]
Goal = Literal["understand", "build", "first-job", "switch-career", "deepen"]
Interest = Literal["web", "mobile", "games", "ai", "security", "data", "infra", "design"]
DailyMinutes = Literal[5, 10, 15, 30]


# ── Contas ──────────────────────────────────────────────────────────


class StudyProfile(BaseModel):
    """
    As escolhas do começo (onboarding): apelido, nível, objetivo, interesses, meta diária
    e o resultado do diagnóstico. Ficam na conta para não serem pedidas de novo a cada login
    nem em outro aparelho. Os ids são os mesmos de apps/mobile/src/domain/profile.ts.
    """

    model_config = ConfigDict(extra="ignore")

    nickname: str = Field(default="", max_length=64)
    knowledge: Knowledge | None = None
    goal: Goal | None = None
    interests: list[Interest] = Field(default_factory=list, max_length=8)
    daily_minutes: DailyMinutes = 10
    #: Acertos no diagnóstico inicial (null: pulou).
    diagnosis_score: int | None = Field(default=None, ge=0, le=20)

    @field_validator("nickname")
    @classmethod
    def _nickname(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) > 24:
            raise ValueError("Use até 24 caracteres.")
        return value

    @field_validator("interests")
    @classmethod
    def _unique(cls, value: list[str]) -> list[str]:
        return list(dict.fromkeys(value))


class ProfileIn(StudyProfile):
    """Onboarding concluído: o perfil inteiro de uma vez (substitui o anterior)."""

    age_group: AgeGroup | None = None


class SignUpIn(BaseModel):
    name: str = Field(max_length=64)
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)
    age_group: AgeGroup | None = None
    #: Quem fez o onboarding antes de criar a conta (como visitante) já manda as escolhas.
    profile: StudyProfile | None = None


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
    #: Escolhas do onboarding (null: a conta ainda não fez).
    profile: StudyProfile | None = None
    onboarded_at: datetime | None = None
    created_at: datetime

    @computed_field  # type: ignore[prop-decorator]
    @property
    def onboarded(self) -> bool:
        return self.onboarded_at is not None

    @computed_field  # type: ignore[prop-decorator]
    @property
    def permissions(self) -> list[str]:
        """O que este perfil pode fazer no painel (a API confere de novo em cada rota)."""
        return sorted(permissions_of(self.role))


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


# ── Painel administrativo ───────────────────────────────────────────


class AdminStatsOut(BaseModel):
    users: int
    events: int
    #: Itens do catálogo por situação (draft, review, published, archived).
    content: dict[str, int]


class ContentCreateIn(BaseModel):
    """O nome do item vem de dentro dos dados (`title`, `name` ou `question`): é o que o app mostra."""

    kind: ContentKind
    ref: str = Field(min_length=1, max_length=128, pattern=REF_PATTERN)
    data: dict[str, Any]


class ContentUpdateIn(BaseModel):
    data: dict[str, Any]
    version: int = Field(
        ge=1, description="Versão que você abriu. Se alguém salvou depois, a API responde 409."
    )


class ApproveIn(BaseModel):
    version: int = Field(
        ge=1, description="Versão que você revisou. Se o item mudou depois, a API responde 409."
    )


class ReviewNoteIn(BaseModel):
    note: str = Field(min_length=1, max_length=1000, description="O que precisa mudar.")


class ContentSummaryOut(BaseModel):
    id: uuid.UUID
    kind: ContentKind
    ref: str
    title: str
    status: ContentStatus
    version: int
    updated_at: datetime
    updated_by_email: str | None
    published_at: datetime | None
    review_note: str | None


class ContentOut(ContentSummaryOut):
    draft_data: dict[str, Any]
    published_data: dict[str, Any] | None
    published_title: str | None
    #: Ações que quem pediu pode fazer agora (o painel mostra só esses botões).
    actions: list[ContentAction]


class ContentPage(BaseModel):
    items: list[ContentSummaryOut]
    total: int


class PublicContentOut(BaseModel):
    """Conteúdo publicado, como o app vai consumir."""

    kind: ContentKind
    ref: str
    title: str
    data: dict[str, Any]
    published_at: datetime | None


class ContentRefOut(BaseModel):
    kind: ContentKind
    ref: str


class AppCatalogOut(BaseModel):
    """Tudo o que o app precisa para ficar igual ao que foi publicado no painel."""

    #: Muda quando algo é publicado, arquivado ou restaurado.
    version: str
    #: Falso quando o app já tem esta versão (`?have=`): as listas vêm vazias e nada é baixado.
    changed: bool
    items: list[PublicContentOut]
    #: Já estiveram no ar e saíram: o app esconde, mesmo que venham instalados nele.
    withdrawn: list[ContentRefOut]


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: str
    role: Role
    created_at: datetime


class AdminUsersPage(BaseModel):
    items: list[AdminUserOut]
    total: int


class RoleUpdateIn(BaseModel):
    role: Role


class AuditOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    at: datetime
    actor_email: str | None
    action: str
    target_type: str
    target_id: str
    details: dict[str, Any]


class AuditPage(BaseModel):
    items: list[AuditOut]
    total: int
