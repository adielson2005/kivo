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
  return openPanel(out);
}

/**
 * Entrar com Google: o navegador recebe do Google o token de identidade (`credential`) e o
 * entrega aqui; quem confere o token é a API. O painel nunca cria conta: sem cadastro no app,
 * a API pede o aceite dos Termos (409 `signup_required`) e o painel só avisa.
 */
export async function loginWithGoogle(credential: string): Promise<ActionState> {
  if (typeof credential !== 'string' || !credential || credential.length > 8192) {
    return { message: 'Não deu para entrar com Google. Tente de novo.' };
  }
  let out: AuthOut;
  try {
    out = await callApi<AuthOut>('/api/v1/auth/google', { method: 'POST', body: { id_token: credential } });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'signup_required') {
      return { message: 'Essa conta Google ainda não tem cadastro no Kivo Lab. Crie a conta pelo app e peça acesso ao painel.' };
    }
    return { message: error instanceof ApiError ? error.message : 'Não deu para entrar agora. Tente de novo.' };
  }
  return openPanel(out);
}

/** Só quem tem um perfil do painel fica com a sessão; os outros têm a sessão encerrada. */
async function openPanel(out: AuthOut): Promise<ActionState> {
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
