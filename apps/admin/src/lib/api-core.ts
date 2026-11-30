/**
 * Chamadas à API do Kivo Lab. Roda só no servidor do painel (Server Components, Server
 * Actions e Route Handlers): o navegador nunca vê os tokens nem fala direto com a API.
 *
 * O endereço vem de KIVO_API_URL. Na Vercel (Services), é o binding do serviço da API:
 * a Vercel injeta o endereço interno na hora de rodar — por isso é lido a cada chamada,
 * nunca no build, e nunca no proxy (o binding não existe lá).
 */

export const apiUrl = () => (process.env.KIVO_API_URL ?? 'http://127.0.0.1:8000').replace(/\/+$/, '');

/** Prazo de cada chamada: se a API travar, o painel avisa em vez de esperar para sempre. */
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
    /** `detail.code` da API, quando ela manda (ex.: `signup_required`). */
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const fallback = (status: number) =>
  status >= 500 ? 'A API teve um problema. Tente de novo daqui a pouco.' : 'Algo deu errado. Tente de novo.';

/** A API manda `detail.message` e, por campo, `detail.errors`; a validação automática manda uma lista. */
export function toApiError(status: number, data: unknown): ApiError {
  const detail = (data as { detail?: unknown } | null)?.detail;
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    for (const item of detail as { loc?: unknown[] }[]) {
      const path = (item.loc ?? []).filter((part) => part !== 'body' && part !== 'query').join('.');
      if (path) fields[path] = 'Confira este campo.';
    }
    return new ApiError(status, 'Confira os campos.', fields);
  }
  if (detail && typeof detail === 'object') {
    const { message, errors, code } = detail as { message?: unknown; errors?: unknown; code?: unknown };
    const fields: Record<string, string> = {};
    if (errors && typeof errors === 'object') {
      for (const [key, value] of Object.entries(errors)) if (typeof value === 'string') fields[key] = value;
    }
    return new ApiError(
      status,
      typeof message === 'string' ? message : fallback(status),
      fields,
      typeof code === 'string' ? code : undefined,
    );
  }
  return new ApiError(status, fallback(status));
}

export type CallOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  token?: string;
};

export async function callApi<T>(path: string, { method = 'GET', body, query, token }: CallOptions = {}): Promise<T> {
  const url = new URL(`${apiUrl()}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(503, 'A API não respondeu. Confira se ela está no ar.');
  }
  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(response.status, data);
  return data as T;
}

/** Para arquivos (ex.: a planilha CSV): devolve a resposta crua, sem ler como JSON. */
export async function callApiFile(path: string, token: string): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new ApiError(503, 'A API não respondeu. Confira se ela está no ar.');
  }
  if (!response.ok) throw toApiError(response.status, await response.json().catch(() => null));
  return response;
}
