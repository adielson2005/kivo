/**
 * Cookies da sessão do painel. HttpOnly: o JavaScript da página não lê os tokens.
 * O de acesso vence 1 minuto antes do token, para o proxy renovar a tempo.
 */

export const ACCESS_COOKIE = 'kivo_access';
export const REFRESH_COOKIE = 'kivo_refresh';

const secure = process.env.NODE_ENV === 'production';
const base = { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' };

export const accessCookie = (expiresIn: number) => ({ ...base, maxAge: Math.max(60, expiresIn - 60) });

export const refreshCookie = () => ({ ...base, maxAge: 60 * 60 * 24 * 30 });
