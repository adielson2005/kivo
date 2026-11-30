/**
 * Captcha (Cloudflare Turnstile) no login do painel. Como o painel é restrito, o captcha
 * aparece sempre que a chave pública estiver configurada (KIVO_TURNSTILE_SITE_KEY, a mesma da
 * API). O token vai para a API, que confere com a Cloudflare (KIVO_TURNSTILE_SECRET_KEY lá).
 *
 * Lido a cada pedido, nunca no build: a chave pode mudar sem novo build.
 */
export const turnstileSiteKey = (): string | null => process.env.KIVO_TURNSTILE_SITE_KEY?.trim() || null;

/** O token que o navegador mandou, se parecer um token (texto ASCII visível, sem espaços, até 2048). */
export function captchaTokenFrom(value: FormDataEntryValue | null): string | null {
  if (typeof value !== 'string') return null;
  const token = value.trim();
  return token.length > 0 && token.length <= 2048 && /^[\x21-\x7e]+$/.test(token) ? token : null;
}
