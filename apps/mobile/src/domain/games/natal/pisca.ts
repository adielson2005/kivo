import type { BaseLevel } from '../level';

/**
 * Pisca-pisca (padrões e resto da divisão): cada lâmpada da árvore segue uma regra do tipo
 * "acende quando passo % 3 == 1". A pessoa olha o desenho do pisca-pisca no tempo e escolhe
 * a regra de cada lâmpada.
 */
export type BulbColor = 'vermelho' | 'verde' | 'dourado' | 'azul' | 'branco';
export type BlinkRule = { every: number; offset: number };
export type Bulb = { id: string; color: BulbColor; rule: BlinkRule };

export type BlinkPuzzle = {
  id: string;
  /** Quantos passos de tempo o desenho mostra (0, 1, 2…). */
  steps: number;
  bulbs: Bulb[];
  /** Regras que a pessoa pode escolher. */
  choices: BlinkRule[];
  hint: string;
  explanation: string;
};

export type BlinkLevel = BaseLevel & { puzzles: BlinkPuzzle[] };

export const BULB_COLORS: readonly BulbColor[] = ['vermelho', 'verde', 'dourado', 'azul', 'branco'];
export const MAX_EVERY = 6;
export const MIN_STEPS = 4;
export const MAX_STEPS = 12;

export const validRule = (r: BlinkRule) =>
  Number.isInteger(r.every) && Number.isInteger(r.offset) && r.every >= 1 && r.every <= MAX_EVERY && r.offset >= 0 && r.offset < r.every;

/** Acesa neste passo? */
export const lit = (rule: BlinkRule, step: number) => step % rule.every === rule.offset;

export const pattern = (rule: BlinkRule | null, steps: number) => Array.from({ length: steps }, (_, s) => (rule ? lit(rule, s) : false));

export const samePattern = (a: BlinkRule | null, b: BlinkRule | null, steps: number) =>
  pattern(a, steps).every((on, s) => on === pattern(b, steps)[s]);

/** A regra como código: "passo % 2 == 0" (de 1 em 1: "sempre"). */
export const ruleText = (r: BlinkRule) => (r.every === 1 ? 'sempre' : `passo % ${r.every} == ${r.offset}`);

/** A regra em palavras, para ouvir. */
export const ruleSpoken = (r: BlinkRule) =>
  r.every === 1 ? 'sempre acesa' : `acende quando o resto de passo por ${r.every} é ${r.offset}`;

/** Lâmpadas cuja escolha não bate com o desenho. */
export const wrongBulbs = (p: BlinkPuzzle, chosen: Record<string, BlinkRule | null>) =>
  p.bulbs.filter((b) => !samePattern(b.rule, chosen[b.id] ?? null, p.steps)).map((b) => b.id);
