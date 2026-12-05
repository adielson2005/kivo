/**
 * Especial de Natal: a janela única que liga (e desliga sozinha) a temporada.
 *
 * Tudo o que é natalino no app — os jogos especiais, o banner, a neve, o gorro
 * do mascote e do logo, o ícone do site — pergunta a `isHolidaySeason()`. Fora
 * da janela, o especial some sem precisar de novo build nem de mexer no servidor.
 *
 * Janela (no fuso do aparelho): de 01/12/2026 até o fim de 01/01/2027. Ou seja,
 * decorado durante todo o dia 1º de janeiro e, a partir de 02/01/2027, volta ao
 * normal automaticamente.
 */

/** Começo da temporada (meia-noite local). */
export const HOLIDAY_START = '2026-12-01T00:00:00';
/** Fim da temporada, exclusivo (meia-noite local de 02/01): 01/01 ainda é festivo. */
export const HOLIDAY_END = '2027-01-02T00:00:00';

type HolidayGlobal = { __KIVO_HOLIDAY__?: boolean };

/** Lógica pura da janela, no fuso local do aparelho. Não consulta o relógio. */
export function inHolidayWindow(now: Date): boolean {
  const t = now.getTime();
  return t >= new Date(HOLIDAY_START).getTime() && t < new Date(HOLIDAY_END).getTime();
}

/**
 * Apenas testes: força a temporada ligada/desligada (como `__KIVO_STATIC_MASCOT__`).
 * `null` restaura o relógio de verdade. O jest.setup liga por padrão, para os
 * testes não dependerem da data em que o CI roda.
 */
export function __setHolidaySeason(value: boolean | null): void {
  if (value === null) delete (globalThis as HolidayGlobal).__KIVO_HOLIDAY__;
  else (globalThis as HolidayGlobal).__KIVO_HOLIDAY__ = value;
}

/** A temporada de Natal está no ar agora? É a pergunta que todo enfeite faz. */
export function isHolidaySeason(now: Date = new Date()): boolean {
  const forced = (globalThis as HolidayGlobal).__KIVO_HOLIDAY__;
  if (typeof forced === 'boolean') return forced;
  return inHolidayWindow(now);
}
