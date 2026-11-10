/**
 * Antes de cada página do painel: sem sessão, vai para a entrada; com o token de acesso
 * vencido, renova com o de renovação e repassa os cookies novos para esta mesma requisição.
 * É só a checagem rápida: quem decide o acesso de verdade é a API, em cada chamada.
 * (Renovações quase juntas, como em pedidos paralelos, são toleradas pela API.)
 */
import { type NextRequest, NextResponse } from 'next/server';

import { ApiError, callApi } from '@/lib/api-core';
import { ACCESS_COOKIE, accessCookie, REFRESH_COOKIE, refreshCookie } from '@/lib/cookies';
import type { TokenPair } from '@/lib/types';

function toLogin(request: NextRequest, motivo?: string) {
  const url = new URL('/entrar', request.url);
  if (motivo) url.searchParams.set('motivo', motivo);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/entrar')) return NextResponse.next();
  if (request.cookies.get(ACCESS_COOKIE)) return NextResponse.next();

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return toLogin(request);

  try {
    const pair = await callApi<TokenPair>('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
    });
    request.cookies.set(ACCESS_COOKIE, pair.access_token);
    request.cookies.set(REFRESH_COOKIE, pair.refresh_token);
    const response = NextResponse.next({ request: { headers: request.headers } });
    response.cookies.set(ACCESS_COOKIE, pair.access_token, accessCookie(pair.expires_in));
    response.cookies.set(REFRESH_COOKIE, pair.refresh_token, refreshCookie());
    return response;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const response = toLogin(request, 'expirou');
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
      return response;
    }
    // API fora do ar: segue, e a página mostra o erro com calma.
    return NextResponse.next();
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|ico|webp)$).*)'],
};
