import type { BaseLevel } from './level';

export type PatternQuestion = {
  id: string;
  /** A sequência mostrada; a pessoa escolhe o que vem depois. */
  sequence: string[];
  options: { id: string; text: string }[];
  correct: string;
  hint: string;
  explanation: string;
};

export type PatternLevel = BaseLevel & { questions: PatternQuestion[] };

export const MIN_SEQUENCE = 3;

export const answerOf = (q: PatternQuestion) => q.options.find((o) => o.id === q.correct)?.text ?? '';
