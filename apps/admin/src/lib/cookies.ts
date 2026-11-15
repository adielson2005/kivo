/**
 * Cookies da sessão do painel. HttpOnly: o JavaScript da página não lê os tokens.
 * O de acesso vence 1 minuto antes do token, para a sessão ser renovada a tempo (/sessao).
 */

export const ACCESS_COOKIE = 'kivo_access';
export const REFRESH_COOKIE = 'kivo_refresh';

import { BASE_PATH } from './paths';

const secure = process.env.NODE_ENV === 'production';
// Só o painel recebe estes cookies: no mesmo domínio, o app web e a API não os veem.
const base = { httpOnly: true, secure, sameSite: 'lax' as const, path: BASE_PATH || '/' };

export const accessCookie = (expiresIn: number) => ({ ...base, maxAge: Math.max(60, expiresIn - 60) });

export const refreshCookie = () => ({ ...base, maxAge: 60 * 60 * 24 * 30 });

/** Para apagar: o mesmo caminho dos cookies (senão o navegador não apaga). */
export const expiredCookie = () => ({ ...base, maxAge: 0 });
