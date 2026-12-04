"""Formatos de entrada e saída da API (validados pelo Pydantic)."""

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

from .avatar import AVATAR_BODY_BYTES
from .permissions import permissions_of
from .rules import MAX_GAME_LEVEL_BASE_XP, MAX_LIGHTNING_QUESTIONS

AgeGroup = Literal["kids", "teens", "adults"]
Role = Literal[
    "student", "guardian", "teacher", "editor", "reviewer", "moderator", "support", "admin", "owner"
]
#: Perfis que o painel pode conceder. `owner` fica de fora: só nasce do KIVO_OWNER_EMAIL.
AssignableRole = Literal[
    "student", "guardian", "teacher", "editor", "reviewer", "moderator", "support", "admin"
]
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
#: Id de conteúdo guardado pelo app (aula, termo, profissão).
SavedRef = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9_:-]{0,127}$")]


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
    #: Criança (até 12 anos): um responsável autoriza (LGPD, art. 14 §1º).
    guardian_consent: bool = False


class Preferences(BaseModel):
    """Ajustes do app (tema, leitura, voz…). Os mesmos de apps/mobile/src/store/preferences.ts."""

    model_config = ConfigDict(extra="ignore")

    theme: Literal["system", "light", "dark"] = "system"
    reduce_motion: bool = False
    haptics: bool = True
    #: Barulhinho ao passar de fase nos jogos.
    sounds: bool = True
    notifications: bool = False
    #: Ranking e competição (desligado para crianças).
    competition: bool = True
    term_language: Literal["en", "es", "fr", "zh"] = "en"
    reading_scale: float = 1
    easy_reading: bool = False
    voice_speed: float = 1

    @field_validator("reading_scale")
    @classmethod
    def _scale(cls, value: float) -> float:
        if value not in (1, 1.15, 1.3):
            raise ValueError("Use 1, 1.15 ou 1.3.")
        return value

    @field_validator("voice_speed")
    @classmethod
    def _speed(cls, value: float) -> float:
        if value not in (0.85, 1, 1.15):
            raise ValueError("Use 0.85, 1 ou 1.15.")
        return value


class Library(BaseModel):
    """O que a pessoa guardou: favoritos e termos consultados (ids do conteúdo)."""

    model_config = ConfigDict(extra="ignore")

    saved_professions: list[SavedRef] = Field(default_factory=list, max_length=500)
    favorite_lessons: list[SavedRef] = Field(default_factory=list, max_length=500)
    favorite_terms: list[SavedRef] = Field(default_factory=list, max_length=500)
    #: Do mais recente para o mais antigo.
    term_history: list[SavedRef] = Field(default_factory=list, max_length=30)

    @field_validator("saved_professions", "favorite_lessons", "favorite_terms", "term_history")
    @classmethod
    def _unique(cls, value: list[str]) -> list[str]:
        return list(dict.fromkeys(value))


class ConsentIn(BaseModel):
    """Aceitar uma versão nova dos Termos e da Política (a que o servidor tem agora)."""

    terms_version: str = Field(max_length=16)


class SignUpIn(BaseModel):
    name: str = Field(max_length=64)
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)
    age_group: AgeGroup | None = None
    #: Quem fez o onboarding antes de criar a conta (como visitante) já manda as escolhas.
    profile: StudyProfile | None = None
    #: A caixinha do cadastro: leu e aceita os Termos de Uso e a Política de Privacidade.
    accept_terms: bool = False
    #: A versão dos documentos que a pessoa viu (tem de ser a atual).
    terms_version: str | None = Field(default=None, max_length=16)
    #: Criança (até 12 anos): um responsável autoriza (LGPD, art. 14 §1º).
    guardian_consent: bool = False
    #: Preferências e biblioteca de quem usou o app como visitante antes de criar a conta.
    preferences: Preferences | None = None
    library: Library | None = None
    #: Resposta do captcha (Turnstile), quando a API pediu (`code: "captcha_required"`).
    captcha_token: str | None = Field(default=None, max_length=2048)
    #: Pistas de onde a pessoa está, para decidir o CPF (geo.py): fuso horário IANA do aparelho
    #: (ex.: "America/Sao_Paulo") e idioma (ex.: "pt-BR"). O servidor cruza com o país do IP.
    timezone: str | None = Field(default=None, max_length=64)
    locale: str | None = Field(default=None, max_length=35)


class GoogleSignInIn(BaseModel):
    """Entrar com Google. Na primeira vez (conta nova), vêm também os campos do cadastro."""

    id_token: str = Field(min_length=20, max_length=4096)
    name: str | None = Field(default=None, max_length=64)
    age_group: AgeGroup | None = None
    profile: StudyProfile | None = None
    accept_terms: bool = False
    terms_version: str | None = Field(default=None, max_length=16)
    guardian_consent: bool = False
    preferences: Preferences | None = None
    library: Library | None = None
    #: Pistas de onde a pessoa está, para decidir o CPF (geo.py): ver SignUpIn.
    timezone: str | None = Field(default=None, max_length=64)
    locale: str | None = Field(default=None, max_length=35)


class SignInIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)
    #: Resposta do captcha (Turnstile), quando a API pediu (`code: "captcha_required"`).
    captcha_token: str | None = Field(default=None, max_length=2048)


class RefreshIn(BaseModel):
    #: Vazio no app web: o token vem do cookie HttpOnly (webcookie.py).
    refresh_token: str | None = Field(None, min_length=20, max_length=200)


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
    preferences: Preferences | None = None
    library: Library | None = None
    #: Versão dos Termos/Política aceita e quando; autorização do responsável (crianças).
    terms_version: str | None = None
    terms_accepted_at: datetime | None = None
    guardian_consent_at: datetime | None = None
    created_at: datetime
    #: Perfil: nome de usuário (@), "sobre você" e a versão da foto (None: sem foto;
    #: a foto em si vem de GET /me/avatar).
    username: str | None = None
    bio: str | None = None
    avatar_version: str | None = None
    #: Como a conta entra: com senha e/ou com a conta Google ligada.
    has_password: bool = True
    google_linked: bool = False
    #: ID público (9 dígitos): para os amigos acharem a conta.
    public_id: int
    #: CPF: falta informar (adolescentes e adultos, depois de criar a conta) e como aparece
    #: (•••.•••.•••-12). O CPF em si nunca sai do servidor — nem fica guardado nele.
    document_required: bool = False
    document_masked: str | None = None
    #: País da conta (ISO-3166-1 alfa-2; None: não se sabe). Quem é de fora é dispensado do CPF.
    country: str | None = None
    document_exempt: bool = False
    #: Pediu isenção ("moro fora, sem CPF") e ainda espera a equipe liberar.
    document_waiver_pending: bool = False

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
    """Editar o perfil. Só o que veio no pedido muda; `username` ou `bio` null apagam."""

    name: str | None = Field(default=None, max_length=64)
    age_group: AgeGroup | None = None
    username: str | None = Field(default=None, max_length=40)
    bio: str | None = Field(default=None, max_length=400)


class DocumentIn(BaseModel):
    """CPF (com ou sem pontos e traço)."""

    cpf: str = Field(min_length=1, max_length=20)


class AvatarIn(BaseModel):
    """Foto do perfil em base64 (ou data URL). O servidor refaz a imagem (avatar.py)."""

    image: str = Field(min_length=16, max_length=AVATAR_BODY_BYTES)


class AvatarOut(BaseModel):
    avatar_version: str
    #: A foto já tratada, como data URL (image/jpeg), para o app mostrar sem baixar de novo.
    image: str


class DeleteAccountIn(BaseModel):
    """Confirmação para apagar a conta: a senha ou, em conta só do Google, entrar com o Google de novo."""

    password: str | None = Field(default=None, max_length=256, description="Senha atual, para confirmar.")
    google_id_token: str | None = Field(default=None, min_length=20, max_length=4096)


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


class DayCountOut(BaseModel):
    #: Dia no fuso de Brasília (AAAA-MM-DD).
    day: str
    signups: int
    #: Contas com alguma ação de aprendizagem naquele dia.
    active: int


class SignupsOut(BaseModel):
    today: int
    week: int
    month: int


class SpeechStatsOut(BaseModel):
    """Voz do app: quanto já foi gerado e qual voz está ativa agora."""

    #: Áudios já gerados e guardados no banco (cada trecho gerado uma vez).
    audios: int
    #: Trechos que o app pediu e não tinham voz (anotados; a ação "Voz do app" gera depois).
    pending: int
    #: Provedor ativo: "kokoro" (roda na API) ou "elevenlabs" (nuvem).
    provider: str
    #: Voz ativa (identifica o áudio): voz e modelo.
    voice: str
    model: str
    #: A API gera voz na hora (True) ou só entrega o que já está no banco (False).
    generating: bool


class AdminStatsOut(BaseModel):
    users: int
    events: int
    #: Itens do catálogo por situação (draft, review, published, archived).
    content: dict[str, int]
    #: Cadastros hoje, nos últimos 7 e 30 dias (fuso de Brasília).
    signups: SignupsOut
    #: Contas com alguma ação de aprendizagem nos últimos 7 dias.
    active_week: int
    #: Contas que já fizeram pelo menos uma ação de aprendizagem.
    ever_active: int
    #: Contas que terminaram o onboarding.
    onboarded: int
    #: Contas ligadas ao Google.
    google: int
    #: Contas por faixa etária ("unknown": sem faixa).
    age_groups: dict[str, int]
    #: Contas por perfil (aluno, editor...).
    roles: dict[str, int]
    #: Assinaturas válidas agora, por plano.
    plans: dict[str, int]
    #: Pedidos de escolas ainda sem resposta.
    open_org_requests: int
    #: Voz do app: áudios gerados, pendentes e a voz ativa.
    speech: SpeechStatsOut
    #: Os últimos 30 dias, do mais antigo para hoje.
    daily: list[DayCountOut]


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
    username: str | None = None
    age_group: AgeGroup | None = None
    onboarded: bool = False
    google_linked: bool = False
    has_password: bool = True
    #: XP somado, ações de aprendizagem e a última delas (None: nunca usou).
    xp: int = 0
    events: int = 0
    last_active_at: datetime | None = None
    #: Plano pago válido agora (assinatura própria); None: Free.
    plan: str | None = None
    #: ID público, CPF já confirmado e se a conta está suspensa.
    public_id: int = 0
    has_document: bool = False
    suspended: bool = False
    #: País da conta (ISO-3166-1 alfa-2; None: não se sabe), dispensa do CPF por ser de fora, e
    #: se há um pedido de isenção à espera da equipe.
    country: str | None = None
    document_exempt: bool = False
    document_waiver_pending: bool = False


class AdminUsersPage(BaseModel):
    items: list[AdminUserOut]
    total: int


class RoleUpdateIn(BaseModel):
    #: `owner` não entra: o dono só nasce do KIVO_OWNER_EMAIL, não da tela.
    role: AssignableRole


class AdminStaffOut(BaseModel):
    """Quem tem acesso ao painel (tela de Gestão de acessos)."""

    id: uuid.UUID
    name: str
    email: str
    role: Role
    created_at: datetime
    suspended: bool = False
    #: True no próprio dono: o painel mostra protegido, sem botões de mudar.
    protected: bool = False


class AccessGrantIn(BaseModel):
    """Conceder, mudar ou remover (role=student) o acesso de uma conta pelo e-mail."""

    email: str
    role: AssignableRole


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


class AdminEventOut(BaseModel):
    type: str
    ref_id: str
    occurred_at: datetime
    xp: int


class AdminUserDetailOut(AdminUserOut):
    bio: str | None = None
    profile: dict[str, Any] | None = None
    onboarded_at: datetime | None = None
    terms_version: str | None = None
    terms_accepted_at: datetime | None = None
    guardian_consent_at: datetime | None = None
    #: Mesmo resumo que o app mostra (nível, aulas, fases, sequência).
    summary: dict[str, Any]
    #: Quantas ações de cada tipo (aulas, fases, respostas...).
    events_by_type: dict[str, int]
    recent_events: list[AdminEventOut]
    #: O plano como o app vê (própria, Família ou escola).
    plan_detail: dict[str, Any]
    #: Alterações administrativas feitas nesta conta.
    history: list[AuditOut]
    #: CPF: como aparece (•••.•••.•••-12) e quando foi confirmado. O CPF em si não é guardado.
    document_masked: str | None = None
    document_added_at: datetime | None = None
    #: Isenção do CPF: como foi dada ("geo" automática, "manual" pela equipe) e, se há pedido em
    #: aberto, quando foi feito.
    document_exempt_reason: str | None = None
    document_waiver_requested_at: datetime | None = None
    suspended_at: datetime | None = None
    suspended_reason: str | None = None
    #: Tentativas de usar o CPF de outra conta: feitas por esta conta ou contra o CPF dela.
    document_attempts: list["DocumentAttemptOut"] = Field(default_factory=list)


class AttemptAccountOut(BaseModel):
    id: uuid.UUID
    name: str
    email: str
    public_id: int
    suspended: bool = False


class DocumentAttemptOut(BaseModel):
    """Uma tentativa de conta duplicada pelo CPF (painel > Segurança)."""

    id: uuid.UUID
    at: datetime
    #: `duplicate`: CPF já estava em outra conta. `locked`: a conta já estava travada e insistiu.
    outcome: str
    ip: str | None = None
    #: Quem tentou e a conta que já tem o CPF (None: excluída).
    user: AttemptAccountOut | None = None
    owner: AttemptAccountOut | None = None
    #: Quantas contas diferentes já tentaram este mesmo CPF (sem contar a dona).
    accounts_tried: int = 1


class DocumentAttemptsPage(BaseModel):
    items: list[DocumentAttemptOut]
    total: int


class DocumentWaiverOut(BaseModel):
    """Um pedido de isenção do CPF à espera da equipe ("moro fora, não tenho CPF")."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: str
    public_id: int
    age_group: AgeGroup | None = None
    #: País que o cadastro estimou (ISO-3166-1 alfa-2; None: não se sabe).
    country: str | None = None
    #: Quando a pessoa pediu a isenção.
    requested_at: datetime


class DocumentWaiversPage(BaseModel):
    items: list[DocumentWaiverOut]
    total: int


class SuspendIn(BaseModel):
    reason: str = Field(min_length=3, max_length=200)


AdminUserDetailOut.model_rebuild()


class SubscriptionAdminOut(BaseModel):
    id: uuid.UUID
    email: str | None
    plan_id: str
    mode: str
    status: str
    current_period_end: datetime | None
    canceled_at: datetime | None
    created_at: datetime


class OrgRequestUpdateIn(BaseModel):
    status: Literal["new", "contacted", "closed"]


# ── Amigos (routers/friends.py) ──────────────────────────────────────

Relation = Literal["self", "friend", "incoming", "outgoing", "none"]


class PublicUserOut(BaseModel):
    """O que outra pessoa vê de uma conta: nada de e-mail, idade ou CPF."""

    public_id: int
    name: str
    username: str | None = None
    #: Caminho da foto (relativo à API), ou None. Muda quando a foto muda.
    avatar_url: str | None = None
    #: Como esta conta se liga a quem pergunta.
    relation: Relation = "none"


class PublicProfileOut(PublicUserOut):
    bio: str | None = None
    friends: int = 0
    #: Amigos em comum com quem pergunta.
    mutual: int = 0
    friends_since: datetime | None = None


class FriendOut(PublicUserOut):
    since: datetime


class FriendRequestOut(PublicUserOut):
    at: datetime


class FriendsOut(BaseModel):
    friends: list[FriendOut]
    #: Pedidos recebidos (esperando sua resposta) e enviados (esperando a outra pessoa).
    incoming: list[FriendRequestOut]
    outgoing: list[FriendRequestOut]


class FriendRequestIn(BaseModel):
    public_id: int = Field(ge=100_000_000, le=999_999_999)


class BlockedOut(BaseModel):
    public_id: int
    name: str
    username: str | None = None
    since: datetime
