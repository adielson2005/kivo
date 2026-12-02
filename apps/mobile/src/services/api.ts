/**
 * Cliente HTTP da API do Kivo Lab.
 *
 * - Erros viram mensagens prontas para a tela: a API manda `detail.message` e, por campo,
 *   `detail.errors`, nas mesmas palavras do app.
 * - Sem conexão, ou sem resposta em 15 s: `OfflineError`.
 * - Rotas autenticadas (`authed`) renovam o token de acesso sozinhas, **uma renovação por
 *   vez**: duas renovações com o mesmo token contam como reuso e derrubam a sessão (ADR 0010).
 *   Se a renovação for recusada, a sessão termina e a tela de entrada mostra um aviso.
 */
import { Platform } from 'react-native';

import { isRemoteAccount, useSession } from '@/store/session';

import { apiUrl } from './config';
import { refreshBody, type TokenPair, tokens } from './tokens';

const TIMEOUT_MS = 15_000;

export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: FieldErrors = {},
    /** O `detail` da resposta, para quem precisa de mais que a mensagem (ex.: `code`). */
    readonly detail: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class OfflineError extends Error {
  constructor() {
    super('Sem conexão com o servidor. Confira a internet e tente de novo.');
    this.name = 'OfflineError';
  }
}

export class SessionExpiredError extends Error {
  constructor() {
    super('Sua sessão terminou. Entre de novo.');
    this.name = 'SessionExpiredError';
  }
}

export const messageOf = (error: unknown) =>
  error instanceof Error && error.message ? error.message : 'Algo deu errado. Tente de novo.';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type RequestOptions = { method?: Method; body?: unknown; query?: Record<string, string> };

const fallback = (status: number) =>
  status >= 500 ? 'O servidor teve um problema. Tente de novo daqui a pouco.' : 'Algo deu errado. Tente de novo.';

function toApiError(status: number, data: unknown): ApiError {
  const detail = (data as { detail?: unknown } | null)?.detail;
  if (Array.isArray(detail)) {
    // Validação automática do FastAPI: uma entrada por campo, com o caminho dele.
    const fields: FieldErrors = {};
    for (const item of detail as { loc?: unknown[] }[]) {
      const path = (item.loc ?? []).filter((part) => part !== 'body').join('.');
      if (path) fields[path] = 'Confira este campo.';
    }
    return new ApiError(status, 'Confira os campos.', fields);
  }
  if (detail && typeof detail === 'object') {
    const { message, errors } = detail as { message?: unknown; errors?: unknown };
    const fields =
      errors && typeof errors === 'object'
        ? Object.fromEntries(Object.entries(errors).filter(([, v]) => typeof v === 'string'))
        : {};
    return new ApiError(
      status,
      typeof message === 'string' ? message : fallback(status),
      fields as FieldErrors,
      detail as Record<string, unknown>,
    );
  }
  return new ApiError(status, fallback(status));
}

const queryString = (query?: Record<string, string>) => {
  const parts = Object.entries(query ?? {}).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

/** Chamada sem autenticação (ou com um token já em mãos). */
export async function request<T>(
  path: string,
  { method = 'GET', body, query, token }: RequestOptions & { token?: string } = {},
): Promise<T> {
  const base = apiUrl();
  // '' é a API no mesmo domínio do site (chamadas relativas): só null é "sem API".
  if (base === null) throw new OfflineError();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${base}${path}${queryString(query)}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        // No site, a sessão fica num cookie HttpOnly que só vale com este cabeçalho (services/tokens.ts).
        ...(Platform.OS === 'web' ? { 'X-Kivo-Client': 'web' } : {}),
      },
      // Manda o cookie da sessão também quando a API está em outro endereço (desenvolvimento).
      credentials: Platform.OS === 'web' ? 'include' : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new OfflineError();
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(response.status, data);
  return data as T;
}

/** A sessão acabou de vez (renovação recusada): limpa os tokens e volta para a entrada com um aviso. */
async function endSession(notice = 'Sua sessão terminou. Entre de novo.') {
  await tokens.clear();
  const { session, end } = useSession.getState();
  if (isRemoteAccount(session)) end(notice);
}

/** Conta suspensa pela equipe: a API recusa tudo. Sai da conta com o aviso dela. */
const isSuspended = (error: unknown): error is ApiError =>
  error instanceof ApiError && error.status === 403 && error.detail.code === 'account_suspended';

let refreshing: Promise<string> | null = null;

async function renew(): Promise<string> {
  const refreshToken = await tokens.refreshToken();
  if (!refreshToken) {
    await endSession();
    throw new SessionExpiredError();
  }
  try {
    const pair = await request<TokenPair>('/api/v1/auth/refresh', {
      method: 'POST',
      body: refreshBody(refreshToken),
    });
    await tokens.save(pair);
    return pair.access_token;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await endSession();
      throw new SessionExpiredError();
    }
    if (isSuspended(error)) await endSession(error.message);
    throw error; // sem conexão: os tokens continuam guardados para a próxima tentativa
  }
}

async function accessToken(): Promise<string> {
  const current = tokens.access();
  if (current) return current;
  refreshing ??= renew().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Chamada autenticada: renova o token se preciso e tenta de novo uma vez se ele vencer no caminho. */
export async function authed<T>(path: string, options: RequestOptions = {}): Promise<T> {
  try {
    return await request<T>(path, { ...options, token: await accessToken() });
  } catch (error) {
    if (isSuspended(error)) await endSession(error.message);
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    tokens.forgetAccess();
    try {
      return await request<T>(path, { ...options, token: await accessToken() });
    } catch (retry) {
      if (retry instanceof ApiError && retry.status === 401) {
        await endSession();
        throw new SessionExpiredError();
      }
      throw retry;
    }
  }
}
