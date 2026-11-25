import type { BaseLevel } from './level';

export type SortRound = {
  id: string;
  /** Números fora de ordem, sem repetir. O objetivo é deixar do menor para o maior. */
  values: number[];
  explanation: string;
};

export type SortLevel = BaseLevel & { rounds: SortRound[] };

export const MIN_SORT = 3;
export const MAX_SORT = 7;

export const isSorted = (values: readonly number[]) => values.every((v, i) => i === 0 || values[i - 1] < v);

/**
 * Pares fora de ordem. Cada troca de vizinhos desfaz no máximo um, então este é o menor
 * número de trocas que resolve a fila (e é o que o bubble sort faz).
 */
export function inversions(values: readonly number[]): number {
  let n = 0;
  for (let i = 0; i < values.length; i++) for (let j = i + 1; j < values.length; j++) if (values[i] > values[j]) n++;
  return n;
}

/** Troca o item `i` com o de baixo (`i + 1`). */
export function swapAt(values: readonly number[], i: number): number[] {
  const next = [...values];
  [next[i], next[i + 1]] = [next[i + 1], next[i]];
  return next;
}
