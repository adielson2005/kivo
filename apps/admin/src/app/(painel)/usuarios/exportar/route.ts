/**
 * Baixa a planilha com todas as contas (CSV). Só administradores: a API confere e registra
 * cada exportação na auditoria. O arquivo passa pelo servidor do painel (o navegador nunca
 * vê o token).
 */
import { type NextRequest, NextResponse } from 'next/server';

import { ApiError, callApiFile } from '@/lib/api-core';
import { ACCESS_COOKIE } from '@/lib/cookies';
import { panelUrl } from '@/lib/paths';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) return NextResponse.redirect(panelUrl('/entrar?motivo=expirou', request.url));
  try {
    const file = await callApiFile('/api/v1/admin/users/export.csv', token);
    return new NextResponse(file.body, {
      headers: {
        'Content-Type': file.headers.get('Content-Type') ?? 'text/csv; charset=utf-8',
        'Content-Disposition': file.headers.get('Content-Disposition') ?? 'attachment; filename="kivo-contas.csv"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return NextResponse.redirect(panelUrl('/entrar?motivo=expirou', request.url));
    }
    const message = error instanceof ApiError ? error.message : 'Não deu para gerar a planilha.';
    return NextResponse.redirect(panelUrl(`/usuarios?erro=${encodeURIComponent(message)}`, request.url));
  }
}
