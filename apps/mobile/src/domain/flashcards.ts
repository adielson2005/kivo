/**
 * Flashcards com revisão espaçada (sistema de Leitner simplificado).
 *
 * Cada carta tem uma "caixa" (0 a 5): acertar sobe de caixa e empurra a próxima revisão
 * para mais longe; errar volta para a caixa 0. Assim o app repete mais o que você erra e
 * menos o que já domina — sem repetir o conteúdo inteiro. Tudo local e offline.
 *
 * Funções puras e testáveis sobre tipos primitivos.
 */

export type Grade = 'again' | 'good' | 'easy';

export type CardState = {
  /** Caixa de Leitner: 0 (recém-errada) a 5 (dominada). */
  box: number;
  /** Quando a carta volta para revisão (ISO 8601). */
  due: string;
  /** Quantas vezes já foi revisada. */
  seen: number;
  /** Quantas vezes foi esquecida (voltou para a caixa 0). */
  lapses: number;
  /** Última revisão (ISO 8601) ou null. */
  last: string | null;
};

/** Dias até a próxima revisão por caixa. A caixa 0 volta no mesmo dia. */
export const INTERVALS_DAYS = [0, 1, 3, 7, 16, 35];

const MAX_BOX = INTERVALS_DAYS.length - 1;

function addDays(now: Date, days: number): string {
  return new Date(now.getTime() + days * 86_400_000).toISOString();
}

export function newCardState(now: Date): CardState {
  return { box: 0, due: now.toISOString(), seen: 0, lapses: 0, last: null };
}

/**
 * Agenda a próxima revisão a partir da nota.
 * - again: esquecida → caixa 0, volta no mesmo dia.
 * - good: lembrou → sobe uma caixa.
 * - easy: fácil → sobe duas caixas (pula uma revisão).
 */
export function schedule(prev: CardState | undefined, grade: Grade, now: Date): CardState {
  const base = prev ?? newCardState(now);
  let box: number;
  let lapses = base.lapses;
  if (grade === 'again') {
    box = 0;
    lapses += 1;
  } else if (grade === 'easy') {
    box = Math.min(MAX_BOX, base.box + 2);
  } else {
    box = Math.min(MAX_BOX, base.box + 1);
  }
  return {
    box,
    due: addDays(now, INTERVALS_DAYS[box]),
    seen: base.seen + 1,
    lapses,
    last: now.toISOString(),
  };
}

/** Uma carta está disponível para revisar se é nova ou se a data de revisão já chegou. */
export function isDue(state: CardState | undefined, now: Date): boolean {
  if (!state) return true;
  return new Date(state.due).getTime() <= now.getTime();
}

/** Quantas cartas, entre os ids dados, estão disponíveis para revisar agora. */
export function dueCount(ids: string[], states: Record<string, CardState>, now: Date): number {
  return ids.reduce((n, id) => (isDue(states[id], now) ? n + 1 : n), 0);
}

/** Quantas cartas já foram vistas ao menos uma vez (para mostrar o quanto o baralho andou). */
export function studiedCount(ids: string[], states: Record<string, CardState>): number {
  return ids.reduce((n, id) => ((states[id]?.seen ?? 0) > 0 ? n + 1 : n), 0);
}

export type SessionOptions = {
  /** Tamanho máximo da rodada. */
  size?: number;
  /** Ids que devem vir primeiro (ex.: conceitos que o aluno errou). */
  priority?: string[];
};

/**
 * Monta a rodada de revisão: só cartas disponíveis, priorizando as esquecidas, depois as
 * de prioridade (erros recentes), depois as novas, depois o resto por data de revisão.
 */
export function buildSession(
  ids: string[],
  states: Record<string, CardState>,
  now: Date,
  { size = 12, priority = [] }: SessionOptions = {},
): string[] {
  const prioritySet = new Set(priority);
  const due = ids.filter((id) => isDue(states[id], now));
  const rank = (id: string): number => {
    const s = states[id];
    if (s && s.box === 0 && s.seen > 0) return 0; // esquecidas voltam primeiro
    if (prioritySet.has(id)) return 1; // conceitos que o aluno errou
    if (!s) return 2; // novas
    return 3; // demais vencidas
  };
  const dueAt = (id: string): number => (states[id] ? new Date(states[id].due).getTime() : 0);
  return due
    .map((id, i) => ({ id, i }))
    .sort((a, b) => rank(a.id) - rank(b.id) || dueAt(a.id) - dueAt(b.id) || a.i - b.i)
    .slice(0, size)
    .map((x) => x.id);
}
