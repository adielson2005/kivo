import type { BaseLevel } from './level';

export type GuessRound = {
  id: string;
  min: number;
  max: number;
  /** O número escondido (fixo na fase: a mesma rodada é a mesma para todo mundo). */
  secret: number;
  /** Chutes que bastam chutando sempre no meio. Passou disso, conta como tentativa a mais. */
  maxTries: number;
  explanation: string;
};

export type GuessLevel = BaseLevel & { rounds: GuessRound[] };

export const GUESS_LIMIT = 1000;

/** Quantos chutes a busca binária precisa, no pior caso, para achar um número entre min e max. */
export const optimalTries = (min: number, max: number) => Math.ceil(Math.log2(max - min + 1));

export type Clue = 'higher' | 'lower' | 'right';

export const clueFor = (guess: number, secret: number): Clue => (guess === secret ? 'right' : guess < secret ? 'higher' : 'lower');

/** O intervalo que sobra depois do chute (o chute em si já sai). */
export function narrow(range: { lo: number; hi: number }, guess: number, clue: Clue) {
  if (clue === 'higher') return { lo: Math.max(range.lo, guess + 1), hi: range.hi };
  if (clue === 'lower') return { lo: range.lo, hi: Math.min(range.hi, guess - 1) };
  return { lo: guess, hi: guess };
}

export const middle = (range: { lo: number; hi: number }) => Math.floor((range.lo + range.hi) / 2);
