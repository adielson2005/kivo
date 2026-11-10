'use server';

import { redirect } from 'next/navigation';

import { ApiError, callApi } from '@/lib/api-core';
import { issuesToErrors, loginSchema } from '@/lib/schemas';
import { clearTokens, refreshTokenValue, saveTokens } from '@/lib/session';
import type { ActionState, Me, TokenPair } from '@/lib/types';

type AuthOut = { user: Me; tokens: TokenPair };

const endSession = (refreshToken: string) =>
  callApi('/api/v1/auth/logout', { method: 'POST', body: { refresh_token: refreshToken } }).catch(() => undefined);

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: form.get('email'), password: form.get('password') });
  if (!parsed.success) return { message: 'Confira os campos.', errors: issuesToErrors(parsed.error) };

  let out: AuthOut;
  try {
    out = await callApi<AuthOut>('/api/v1/auth/login', { method: 'POST', body: parsed.data });
  } catch (error) {
    return { message: error instanceof ApiError ? error.message : 'Não deu para entrar agora. Tente de novo.' };
  }
  if (!out.user.permissions.includes('panel')) {
    // Conta sem perfil do painel: encerra a sessão que acabou de abrir.
    await endSession(out.tokens.refresh_token);
    return { message: 'Sua conta não tem acesso ao painel. Peça um perfil a um administrador.' };
  }
  await saveTokens(out.tokens);
  redirect('/');
}

export async function logout(): Promise<void> {
  const refreshToken = await refreshTokenValue();
  if (refreshToken) await endSession(refreshToken);
  await clearTokens();
  redirect('/entrar');
}
