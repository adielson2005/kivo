/**
 * CPF da conta e amigos (API: routers/friends.py e PUT /me/document).
 *
 * - O CPF vai uma vez para a API, que guarda só uma impressão dele; aqui não fica nada além
 *   de "•••.•••.•••-12". Uma pessoa, uma conta: CPF de outra conta é recusado.
 * - Amigos só existem com a API (conta online), para adolescentes e adultos com CPF.
 */
import { onlyDigits } from '@/domain/identity';
import { useProfile } from '@/store/profile';
import { isRemoteAccount, useSession } from '@/store/session';

import type { ServerUser } from './accountData';
import { ApiError, authed, messageOf } from './api';
import { apiUrl } from './config';

export type Relation = 'self' | 'friend' | 'incoming' | 'outgoing' | 'none';

export type Person = {
  public_id: number;
  name: string;
  username: string | null;
  /** Caminho da foto na API (ou null). Use `photoUri` para mostrar. */
  avatar_url: string | null;
  relation: Relation;
};

export type PersonProfile = Person & { bio: string | null; friends: number; mutual: number; friends_since: string | null };
export type Friend = Person & { since: string };
export type FriendRequest = Person & { at: string };
export type FriendLists = { friends: Friend[]; incoming: FriendRequest[]; outgoing: FriendRequest[] };
export type Blocked = { public_id: number; name: string; username: string | null; since: string };

/** `code`: por que não deu (ex.: `document_taken`, `document_locked`, `document_required`). */
export type Failure = { ok: false; message: string; code?: string };
export type Result<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | Failure;

function fail(error: unknown): Failure {
  if (error instanceof ApiError) {
    const code = typeof error.detail.code === 'string' ? error.detail.code : undefined;
    // Sem CPF (ex.: a equipe liberou o CPF desta conta): o app volta a pedir.
    if (code === 'document_required') useProfile.getState().update({ documentRequired: true });
    const field = error.fields.cpf;
    return { ok: false, message: field ?? error.message, code };
  }
  return { ok: false, message: messageOf(error) };
}

/** Endereço completo da foto de outra pessoa. */
export const photoUri = (path: string | null): string | null => {
  const base = apiUrl();
  return path && base !== null ? `${base}${path}` : null;
};

/** Por que esta conta não usa amigos (ou null: usa). */
export function friendsBlockedReason(): string | null {
  const session = useSession.getState().session;
  const { ageGroup, documentRequired } = useProfile.getState();
  if (!session || session.kind === 'guest') return 'Crie uma conta para adicionar amigos.';
  if (!isRemoteAccount(session)) return 'Amigos precisam de uma conta online (este aparelho está sem servidor).';
  if (ageGroup === 'kids') return 'Contas de crianças não usam amigos. É para a segurança delas.';
  if (documentRequired) return 'Confirme seu CPF para usar amigos.';
  return null;
}

async function call<T>(path: string, options: Parameters<typeof authed>[1] = {}): Promise<Result<T>> {
  try {
    const data = await authed<T>(path, options);
    return { ok: true, data } as Result<T>;
  } catch (error) {
    return fail(error);
  }
}

export const identity = {
  /** Informa o CPF (uma vez). Com sucesso, o app libera a conta. */
  async saveDocument(cpf: string): Promise<Result> {
    try {
      const user = await authed<ServerUser>('/api/v1/me/document', { method: 'PUT', body: { cpf: onlyDigits(cpf) } });
      useProfile.getState().update({
        documentRequired: user.document_required ?? false,
        documentMasked: user.document_masked ?? null,
        documentWaiverPending: user.document_waiver_pending ?? false,
        publicId: user.public_id ?? useProfile.getState().publicId,
      });
      return { ok: true };
    } catch (error) {
      return fail(error);
    }
  },

  /**
   * Pedir isenção do CPF (quem mora fora e não tem CPF, mas foi visto como do Brasil). Registra
   * o pedido; a equipe libera à mão. Até lá, o CPF continua sendo pedido.
   */
  async requestWaiver(): Promise<Result> {
    try {
      const user = await authed<ServerUser>('/api/v1/me/document/waiver', { method: 'POST' });
      useProfile.getState().update({
        documentRequired: user.document_required ?? true,
        documentWaiverPending: user.document_waiver_pending ?? true,
      });
      return { ok: true };
    } catch (error) {
      return fail(error);
    }
  },
};

export const friends = {
  search: (q: string) => call<Person[]>('/api/v1/users/search', { query: { q } }),
  profile: (publicId: number) => call<PersonProfile>(`/api/v1/users/${publicId}`),
  list: () => call<FriendLists>('/api/v1/friends'),
  request: (publicId: number) => call<Person>('/api/v1/friends/requests', { method: 'POST', body: { public_id: publicId } }),
  accept: (publicId: number) => call<Person>(`/api/v1/friends/requests/${publicId}/accept`, { method: 'POST' }),
  /** Recusar um pedido recebido ou cancelar um enviado. */
  drop: (publicId: number) => call<undefined>(`/api/v1/friends/requests/${publicId}`, { method: 'DELETE' }),
  unfriend: (publicId: number) => call<undefined>(`/api/v1/friends/${publicId}`, { method: 'DELETE' }),
  block: (publicId: number) => call<undefined>(`/api/v1/users/${publicId}/block`, { method: 'POST' }),
  unblock: (publicId: number) => call<undefined>(`/api/v1/users/${publicId}/block`, { method: 'DELETE' }),
  blocks: () => call<Blocked[]>('/api/v1/me/blocks'),
};
