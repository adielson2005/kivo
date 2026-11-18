/** Formatos da API do Kivo Lab (services/api/src/kivo_api/schemas.py) usados pelo painel. */

export type Role = 'student' | 'guardian' | 'teacher' | 'editor' | 'reviewer' | 'moderator' | 'support' | 'admin';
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

export type AdminUser = { id: string; name: string; email: string; role: Role; created_at: string };

export type AuditEntry = {
  id: string;
  at: string;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
};

export type Stats = { users: number; events: number; content: Record<ContentStatus, number> };

/** Resultado de uma ação de formulário (Server Action). */
export type ActionState = { ok?: boolean; message?: string; errors?: Record<string, string> };
