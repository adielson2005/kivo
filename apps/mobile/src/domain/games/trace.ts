/**
 * Motor do jogo "Siga a Variável".
 *
 * Cada pergunta mostra um código curto. A pessoa lê linha por linha, acompanha o valor das
 * variáveis e escolhe o que o programa mostra no fim. Sem tempo; errou, tenta de novo (a
 * partir do segundo erro, ganha uma dica). Ao acertar, vê o caminho do valor, passo a passo.
 */
import type { CodeLang } from '../highlight';

export type TraceQuestion = {
  id: string;
  code: { lang: CodeLang; lines: string[] };
  /** O que a pessoa precisa descobrir (ex.: "O que aparece na tela?"). */
  ask: string;
  options: { id: string; text: string }[];
  correct: string;
  /** Dica mostrada a partir do segundo erro. */
  hint: string;
  /** O caminho do valor, um passo por item (mostrado depois do acerto). */
  steps: string[];
  explanation: string;
};

export type TraceLevel = {
  id: string;
  title: string;
  concept: string;
  conceptId: string;
  story: string;
  questions: TraceQuestion[];
  success: string;
  xp: number;
};

/** A opção escolhida é a certa? */
export const isRight = (question: TraceQuestion, optionId: string) => question.correct === optionId;

/** O texto da resposta certa. */
export const answerText = (question: TraceQuestion) => question.options.find((o) => o.id === question.correct)?.text ?? '';
