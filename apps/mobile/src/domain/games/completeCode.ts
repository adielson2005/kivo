/**
 * Motor do jogo "Complete o Código": programas curtos com lacunas `{{n}}`
 * e um banco de peças (respostas + distratores). Cada peça é usada uma vez.
 */
import type { CodeLang } from '../highlight';

export type CompleteLevel = {
  id: string;
  title: string;
  concept: string;
  conceptId: string;
  story: string;
  lang: CodeLang;
  /** Linhas com lacunas marcadas como {{0}}, {{1}}… */
  lines: string[];
  /** Resposta de cada lacuna, na ordem dos números. */
  answers: string[];
  /** Peças disponíveis: todas as respostas e alguns distratores. */
  bank: string[];
  /** Dica mostrada a partir do segundo erro. */
  hint: string;
  /** O que a fase ensinou, mostrado ao acertar. */
  success: string;
  xp: number;
};

export type LinePart = { text: string } | { blank: number };

const BLANK = /\{\{(\d+)\}\}/g;

/** Divide uma linha em trechos de código e lacunas. */
export function splitLine(line: string): LinePart[] {
  const parts: LinePart[] = [];
  let last = 0;
  for (const m of line.matchAll(BLANK)) {
    const at = m.index ?? 0;
    if (at > last) parts.push({ text: line.slice(last, at) });
    parts.push({ blank: Number(m[1]) });
    last = at + m[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}

/** Quantidade de lacunas encontradas no código. */
export function countBlanks(level: CompleteLevel): number {
  return level.lines.reduce((n, l) => n + splitLine(l).filter((p) => 'blank' in p).length, 0);
}

export type BlankCheck = { correct: boolean; wrong: number[] };

/** Confere cada lacuna; lacuna vazia conta como errada. */
export function checkBlanks(level: CompleteLevel, filled: (string | null)[]): BlankCheck {
  const wrong = level.answers.map((a, i) => (filled[i] === a ? -1 : i)).filter((i) => i >= 0);
  return { correct: wrong.length === 0, wrong };
}

/** Próxima lacuna vazia depois de `from` (dá a volta); -1 se todas estiverem preenchidas. */
export function nextEmpty(filled: (string | null)[], from: number): number {
  for (let k = 1; k <= filled.length; k++) {
    const i = (from + k) % filled.length;
    if (filled[i] === null) return i;
  }
  return -1;
}
