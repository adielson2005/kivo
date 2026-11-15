/**
 * Antes de cada página do painel: sem sessão, vai para a entrada; com o token de acesso
 * vencido e o de renovação ainda lá, passa por /sessao, que renova e volta para a página.
 *
 * O proxy NÃO chama a API: na Vercel (Services) ele roda como Routing Middleware, onde o
 * binding da API (KIVO_API_URL) não existe. Quem renova é o Route Handler de /sessao.
 * É só a checagem rápida: quem decide o acesso de verdade é a API, em cada chamada.
 *
 * Os endereços são montados com o prefixo do painel (/painel na Vercel) explicitamente.
 */
import { type NextRequest, NextResponse } from 'next/server';

import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/cookies';
import { panelUrl, withoutBase } from '@/lib/paths';

export function proxy(request: NextRequest) {
  const path = withoutBase(request.nextUrl.pathname);
  if (path.startsWith('/entrar') || path.startsWith('/sessao')) return NextResponse.next();
  if (request.cookies.get(ACCESS_COOKIE)) return NextResponse.next();
  if (!request.cookies.get(REFRESH_COOKIE)) return NextResponse.redirect(panelUrl('/entrar', request.url));
  const back = `${path}${request.nextUrl.search}`;
  return NextResponse.redirect(panelUrl(`/sessao?volta=${encodeURIComponent(back)}`, request.url));
}

export const config = {
  // '/' à parte: com o prefixo (/painel), a raiz exata não casa com o padrão de baixo.
  matcher: ['/', '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|ico|webp)$).*)'],
};
