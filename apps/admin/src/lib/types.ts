/** Formatos da API do Kivo Lab (services/api/src/kivo_api/schemas.py) usados pelo painel. */

export type Role =
  | 'student'
  | 'guardian'
  | 'teacher'
  | 'editor'
  | 'reviewer'
  | 'moderator'
  | 'support'
  | 'admin'
  | 'owner';

/** Conta com acesso ao painel (tela de Acessos). `protected`: é o dono, não dá para mexer. */
export type AdminStaff = {
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
  suspended: boolean;
  protected: boolean;
};
export type Perm =
  | 'panel'
  | 'content.read'
  | 'content.edit'
  | 'content.review'
  | 'content.archive'
  | 'users.read'
  | 'users.roles'
  | 'audit.read'
  | 'billing.read'
  | 'billing.manage';
export type ContentKind = 'lesson' | 'assessment' | 'game_level' | 'term' | 'profession' | 'quick_challenge';
export type ContentStatus = 'draft' | 'review' | 'published' | 'archived';
export type ContentAction = 'edit' | 'submit' | 'approve' | 'reject' | 'archive' | 'restore';

export type TokenPair = { access_token: string; refresh_token: string; expires_in: number };

export type Me = {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: Perm[];
};

export type ContentSummary = {
  id: string;
  kind: ContentKind;
  ref: string;
  title: string;
  status: ContentStatus;
  version: number;
  updated_at: string;
  updated_by_email: string | null;
  published_at: string | null;
  review_note: string | null;
};

export type ContentDetail = ContentSummary & {
  draft_data: Record<string, unknown>;
  published_data: Record<string, unknown> | null;
  published_title: string | null;
  actions: ContentAction[];
};

export type Page<T> = { items: T[]; total: number };

export type AgeGroup = 'kids' | 'teens' | 'adults';

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
  username: string | null;
  age_group: AgeGroup | null;
  onboarded: boolean;
  google_linked: boolean;
  has_password: boolean;
  xp: number;
  events: number;
  last_active_at: string | null;
  /** Plano pago válido agora (assinatura própria); null: Free. */
  plan: string | null;
  /** ID público (amigos), CPF já confirmado e se a conta está suspensa. */
  public_id: number;
  has_document: boolean;
  suspended: boolean;
  /** País da conta (ISO-3166-1 alfa-2; null: não se sabe), dispensa do CPF (de fora) e se há um
   *  pedido de isenção à espera da equipe. */
  country: string | null;
  document_exempt: boolean;
  document_waiver_pending: boolean;
};

export type AttemptAccount = { id: string; name: string; email: string; public_id: number; suspended: boolean };

/** Tentativa de usar um CPF que já está em outra conta (o CPF em si nunca chega ao painel). */
export type DocumentAttempt = {
  id: string;
  at: string;
  /** `duplicate`: o CPF já estava em outra conta. `locked`: a conta já estava travada e insistiu. */
  outcome: 'duplicate' | 'locked' | string;
  ip: string | null;
  user: AttemptAccount | null;
  owner: AttemptAccount | null;
  /** Quantas contas diferentes já tentaram este mesmo CPF (sem contar a dona). */
  accounts_tried: number;
};

export type AdminEvent = { type: string; ref_id: string; occurred_at: string; xp: number };

export type AdminUserDetail = AdminUser & {
  bio: string | null;
  profile: Record<string, unknown> | null;
  onboarded_at: string | null;
  terms_version: string | null;
  terms_accepted_at: string | null;
  guardian_consent_at: string | null;
  summary: {
    xp: number;
    level: { level: number; xp_into_level: number; xp_for_next: number; progress: number };
    lessons_completed: number;
    game_levels_completed: number;
    streak: number;
  };
  events_by_type: Record<string, number>;
  recent_events: AdminEvent[];
  plan_detail: Record<string, unknown> & { plan?: string; source?: string | null; until?: string | null };
  history: AuditEntry[];
  /** CPF como aparece (•••.•••.•••-12) e quando entrou; suspensão; tentativas ligadas a esta conta. */
  document_masked: string | null;
  document_added_at: string | null;
  /** Isenção do CPF: como foi dada ("geo" automática, "manual" pela equipe) e, se há pedido em
   *  aberto, quando foi feito. */
  document_exempt_reason: string | null;
  document_waiver_requested_at: string | null;
  suspended_at: string | null;
  suspended_reason: string | null;
  document_attempts: DocumentAttempt[];
};

/** Um pedido de isenção do CPF à espera da equipe ("moro fora, não tenho CPF"). */
export type DocumentWaiver = {
  id: string;
  name: string;
  email: string;
  public_id: number;
  age_group: AgeGroup | null;
  country: string | null;
  requested_at: string;
};

export type AuditEntry = {
  id: string;
  at: string;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
};

export type DayCount = { day: string; signups: number; active: number };

export type SpeechStats = {
  /** Áudios da voz do app já gerados e guardados. */
  audios: number;
  /** Trechos que o app pediu e não tinham voz (a ação "Voz do app" gera depois). */
  pending: number;
  /** Provedor ativo: 'kokoro' (roda na API) ou 'elevenlabs' (nuvem). */
  provider: string;
  voice: string;
  model: string;
  /** A API gera voz na hora, ou só entrega o que já está no banco. */
  generating: boolean;
};

export type Stats = {
  users: number;
  events: number;
  content: Record<ContentStatus, number>;
  signups: { today: number; week: number; month: number };
  active_week: number;
  ever_active: number;
  onboarded: number;
  google: number;
  age_groups: Record<string, number>;
  roles: Record<string, number>;
  plans: Record<string, number>;
  open_org_requests: number;
  speech: SpeechStats;
  daily: DayCount[];
};

export type PaymentRow = {
  id: string;
  provider_payment_id: string;
  email: string | null;
  org_id: string | null;
  amount_cents: number;
  status: string;
  method: string | null;
  created_at: string;
};

export type SubscriptionRow = {
  id: string;
  email: string | null;
  plan_id: string;
  plan_name: string;
  mode: string;
  status: string;
  current_period_end: string | null;
  renews: boolean;
  canceled_at: string | null;
  created_at: string;
};

export type Org = {
  id: string;
  name: string;
  kind: 'school' | 'company';
  plan_id: string;
  seats: number;
  used: number;
  active_until: string | null;
  contact_email: string | null;
  has_code: boolean;
};

export type OrgRequestStatus = 'new' | 'contacted' | 'closed';

export type OrgRequest = {
  id: string;
  institution: string;
  contact_name: string;
  contact_email: string;
  city: string;
  students: number;
  message: string | null;
  status: OrgRequestStatus;
  created_at: string;
};

/** Resultado de uma ação de formulário (Server Action). */
export type ActionState = { ok?: boolean; message?: string; errors?: Record<string, string>; secret?: string };
