'use server';

import { redirect } from 'next/navigation';

import { ApiError, callApi } from '@/lib/api-core';
import { captchaTokenFrom, turnstileSiteKey } from '@/lib/captcha';
import { issuesToErrors, loginSchema } from '@/lib/schemas';
import { clearTokens, refreshTokenValue, saveTokens } from '@/lib/session';
import type { ActionState, Me, TokenPair } from '@/lib/types';

type AuthOut = { user: Me; tokens: TokenPair };

const endSession = (refreshToken: string) =>
  callApi('/api/v1/auth/logout', { method: 'POST', body: { refresh_token: refreshToken } }).catch(() => undefined);

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: form.get('email'), password: form.get('password') });
  if (!parsed.success) return { message: 'Confira os campos.', errors: issuesToErrors(parsed.error) };

  // Painel restrito: com o captcha configurado, nenhum login vai para a API sem ele.
  const captcha = captchaTokenFrom(form.get('captcha'));
  if (turnstileSiteKey() && !captcha) return { message: 'Confirme que você não é um robô e tente de novo.' };

  let out: AuthOut;
  try {
    out = await callApi<AuthOut>('/api/v1/auth/login', {
      method: 'POST',
      body: { ...parsed.data, ...(captcha ? { captcha_token: captcha } : {}) },
    });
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
