export type Streak = { count: number; lastDay: string | null };

/** Chave de dia local no formato AAAA-MM-DD. */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDay(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDay(b) - parseDay(a)) / 86_400_000);
}

/**
 * Atualiza a sequência ao estudar em `today`.
 * Mesmo dia: mantém. Dia seguinte: soma 1. Intervalo maior: recomeça em 1.
 */
export function nextStreak(prev: Streak, today: string): Streak {
  if (!prev.lastDay) return { count: 1, lastDay: today };
  const gap = daysBetween(prev.lastDay, today);
  if (gap <= 0) return prev;
  if (gap === 1) return { count: prev.count + 1, lastDay: today };
  return { count: 1, lastDay: today };
}

/** Sequência exibida: zera se o último estudo foi antes de ontem. */
export function visibleStreak(streak: Streak, today: string): number {
  if (!streak.lastDay) return 0;
  return daysBetween(streak.lastDay, today) <= 1 ? streak.count : 0;
}
