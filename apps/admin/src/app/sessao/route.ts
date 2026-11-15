/**
 * Renova a sessão do painel e volta para a página pedida (`?volta=`).
 * É um Route Handler (roda como função), então pode chamar a API pelo binding da Vercel.
 */
import { type NextRequest, NextResponse } from 'next/server';

import { ApiError, callApi } from '@/lib/api-core';
import { ACCESS_COOKIE, accessCookie, expiredCookie, REFRESH_COOKIE, refreshCookie } from '@/lib/cookies';
import { panelUrl, safeReturnPath } from '@/lib/paths';
import type { TokenPair } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Redireciona para um caminho do painel (o prefixo /painel entra aqui). */
const to = (request: NextRequest, path: string) => NextResponse.redirect(panelUrl(path, request.url));

export async function GET(request: NextRequest) {
  const back = safeReturnPath(request.nextUrl.searchParams.get('volta'));
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return to(request, '/entrar');

  try {
    const pair = await callApi<TokenPair>('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
    });
    const response = to(request, back);
    response.cookies.set(ACCESS_COOKIE, pair.access_token, accessCookie(pair.expires_in));
    response.cookies.set(REFRESH_COOKIE, pair.refresh_token, refreshCookie());
    return response;
  } catch (error) {
    const expired = error instanceof ApiError && error.status === 401;
    // Sem a API, voltar para a página faria o proxy mandar de novo para cá: vai para a entrada.
    const response = to(request, `/entrar?motivo=${expired ? 'expirou' : 'indisponivel'}`);
    if (expired) {
      response.cookies.set(ACCESS_COOKIE, '', expiredCookie());
      response.cookies.set(REFRESH_COOKIE, '', expiredCookie());
    }
    return response;
  }
}
