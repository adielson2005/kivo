import type { BaseLevel } from './level';

/** Uma fase é uma torre: mover todos os discos da primeira para a última haste. */
export type HanoiLevel = BaseLevel & { discs: number };

export const MIN_DISCS = 2;
export const MAX_DISCS = 6;

/** Hastes, de baixo para cima; o disco é o tamanho (1 é o menor). */
export type Pegs = number[][];

export const startPegs = (discs: number): Pegs => [Array.from({ length: discs }, (_, i) => discs - i), [], []];

/** Menor número de movimentos: 2ⁿ − 1 (resolver n−1, mover o maior, resolver n−1 de novo). */
export const minMoves = (discs: number) => 2 ** discs - 1;

export const top = (peg: readonly number[]) => peg[peg.length - 1];

/** Pode pôr o disco do topo de `from` em `to`? (nunca um maior sobre um menor) */
export const canMove = (pegs: Pegs, from: number, to: number) =>
  from !== to && pegs[from].length > 0 && (pegs[to].length === 0 || top(pegs[to]) > top(pegs[from]));

export function move(pegs: Pegs, from: number, to: number): Pegs {
  const next = pegs.map((p) => [...p]);
  next[to].push(next[from].pop()!);
  return next;
}

export const solved = (pegs: Pegs, discs: number) => pegs[2].length === discs;
