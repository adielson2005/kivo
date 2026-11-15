/**
 * Caminhos do painel. Na Vercel (Services) o painel fica em /painel, no mesmo domínio do
 * app web e da API: `KIVO_ADMIN_BASE_PATH` define o prefixo no build (ver next.config.ts).
 * Rodando sozinho (local, Render), não há prefixo.
 */

export const BASE_PATH = process.env.KIVO_ADMIN_BASE_PATH ?? '';

/** Caminho dentro do painel, sem o prefixo ("/painel/conteudo" → "/conteudo"). */
export function withoutBase(pathname: string): string {
  if (!BASE_PATH || !pathname.startsWith(BASE_PATH)) return pathname;
  return pathname.slice(BASE_PATH.length) || '/';
}

/** Endereço absoluto de um caminho do painel ("/entrar?x=1"), com o prefixo. */
export function panelUrl(path: string, requestUrl: string): URL {
  return new URL(`${BASE_PATH}${path}`, requestUrl);
}

/**
 * Para onde voltar depois de renovar a sessão: só caminhos deste painel. Recusa endereços
 * de fora ("//site.com", "https://…", "/\\site.com") — senão o link viraria um redirecionador
 * aberto para phishing.
 */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  return value;
}
