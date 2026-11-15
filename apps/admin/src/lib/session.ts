import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { ApiError, callApi, type CallOptions } from './api-core';
import { ACCESS_COOKIE, accessCookie, expiredCookie, REFRESH_COOKIE, refreshCookie } from './cookies';
import type { Me, Perm, TokenPair } from './types';

/** Guarda os tokens em cookies HttpOnly (só em Server Actions e Route Handlers). */
export async function saveTokens(pair: TokenPair) {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, pair.access_token, accessCookie(pair.expires_in));
  jar.set(REFRESH_COOKIE, pair.refresh_token, refreshCookie());
}

export async function clearTokens() {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, '', expiredCookie());
  jar.set(REFRESH_COOKIE, '', expiredCookie());
}

export async function refreshTokenValue() {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}

/**
 * Chamada autenticada à API com o token da sessão. Sessão inválida → tela de entrada.
 * (Se o token tinha vencido, o proxy já passou por /sessao para renovar.)
 */
export async function api<T>(path: string, options: Omit<CallOptions, 'token'> = {}): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) redirect('/entrar?motivo=expirou');
  try {
    return await callApi<T>(path, { ...options, token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/entrar?motivo=expirou');
    throw error;
  }
}

/** Quem está usando o painel (uma consulta por requisição). Sem acesso ao painel → entrada. */
export const currentUser = cache(async (): Promise<Me> => {
  const me = await api<Me>('/api/v1/me');
  if (!me.permissions.includes('panel')) redirect('/entrar?motivo=sem-acesso');
  return me;
});

export const can = (me: Me, perm: Perm) => me.permissions.includes(perm);

/** Para páginas inteiras: sem a permissão, volta ao início (a API recusaria de qualquer jeito). */
export async function requirePermission(perm: Perm): Promise<Me> {
  const me = await currentUser();
  if (!can(me, perm)) redirect('/');
  return me;
}
