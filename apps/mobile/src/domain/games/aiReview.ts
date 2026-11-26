import type { BaseLevel } from './level';

export type AiCase = {
  id: string;
  /** O pedido feito à IA. */
  prompt: string;
  /** O que a IA respondeu. */
  reply: string;
  /** Código que veio na resposta (opcional). */
  code?: string[];
  /** A pergunta para quem joga. */
  ask: string;
  options: { id: string; text: string }[];
  correct: string;
  hint: string;
  explanation: string;
};

export type AiReviewLevel = BaseLevel & { cases: AiCase[] };
