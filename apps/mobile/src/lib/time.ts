const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/**
 * ISO 8601 com o fuso do aparelho (ex.: `2026-11-09T21:30:00.000-03:00`).
 * O servidor usa esse fuso para saber o dia LOCAL de quem estudou (sequência de dias).
 */
export function isoLocal(date: Date): string {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}
