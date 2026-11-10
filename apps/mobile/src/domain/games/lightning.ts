/**
 * Motor do "Desafio Relâmpago": rodadas de perguntas rápidas.
 * O tempo é OPCIONAL (desligado por padrão) — velocidade nunca é requisito
 * para aprender. Toda resposta tem explicação, inclusive quando o tempo acaba.
 */
import type { CodeLang } from '../highlight';

export type LightningQuestion = {
  id: string;
  prompt: string;
  code?: { lang: CodeLang; lines: string[] };
  options: { id: string; text: string }[];
  correct: string;
  explanation: string;
  conceptId: string;
};

export type LightningRound = {
  id: string;
  title: string;
  concept: string;
  story: string;
  questions: LightningQuestion[];
  xp: number;
};

/** Segundos por pergunta quando o modo com tempo está ligado. */
export const SECONDS_PER_QUESTION = 20;

/** Fração mínima de acertos para a rodada contar como concluída. */
export const ROUND_PASS = 0.6;

export type RoundScore = { correct: number; total: number; passed: boolean; xp: number; bestStreak: number };

/** XP de uma rodada: proporcional aos acertos; abaixo de 60% não vale. O servidor usa a mesma regra. */
export function roundXp(base: number, correct: number, total: number): number {
  return total > 0 && correct / total >= ROUND_PASS ? Math.round((base * correct) / total) : 0;
}

export function roundScore(round: LightningRound, results: boolean[]): RoundScore {
  const correct = results.filter(Boolean).length;
  const total = round.questions.length;
  const passed = total > 0 && correct / total >= ROUND_PASS;
  const xp = roundXp(round.xp, correct, total);
  let streak = 0;
  let bestStreak = 0;
  for (const r of results) {
    streak = r ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  return { correct, total, passed, xp, bestStreak };
}
