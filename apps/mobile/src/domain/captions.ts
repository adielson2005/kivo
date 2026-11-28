/**
 * Legendas coloridas das videoaulas: a fala é dividida nas mesmas frases que a voz toca (uma
 * por vez na tela) e cada palavra ganha um tom — termo de código, número, nome de tecnologia,
 * alerta ou algo que deu certo — como nas legendas animadas de vídeos editados.
 */
import type { Board } from '@/content/videoLessons';

export type WordTone = 'plain' | 'code' | 'number' | 'brand' | 'alert' | 'good';
export type CaptionWord = { text: string; tone: WordTone };

/** As frases, cortadas onde a voz corta (lib/voices, sentences). */
export function captionSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (const end of text.matchAll(/[.!?]+(?=\s|$)/g)) {
    const stop = (end.index ?? 0) + end[0].length;
    const piece = text.slice(start, stop).trim();
    if (piece) out.push(piece);
    start = stop;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out.length ? out : [text];
}

const BRANDS = new Set([
  'python', 'javascript', 'typescript', 'html', 'css', 'sql', 'json', 'microsoft', 'google', 'netflix', 'instagram', 'nasa', 'ibm', 'netscape', 'java', 'kivo',
]);
const ALERT = new Set([
  'erro', 'erros', 'errado', 'errada', 'cuidado', 'nunca', 'perigo', 'perigoso', 'atenção', 'importante', 'segredo', 'quebra', 'trava', 'travado', 'travar', 'esquecer', 'esqueça', 'esquecido', 'falha', 'falhar', 'susto', 'apagou', 'apaga',
]);
const GOOD = new Set(['pronto', 'certo', 'certa', 'funciona', 'resultado', 'resolvido', 'acertou', 'fácil', 'rápido', 'melhor', 'segurança', 'seguro', 'protege', 'ótimo', 'legal', 'superpoder']);
/** Palavras do português que também aparecem em código: não pintam como termo de código. */
const COMMON = new Set(['a', 'o', 'e', 'de', 'da', 'do', 'em', 'no', 'na', 'um', 'uma', 'para', 'com', 'que', 'se', 'for', 'os', 'as', 'é', 'ou', 'pelo', 'ao', 'mais', 'nome', 'in', 'on', 'set']);

const core = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

/** Os termos de código que o quadro mostra (nomes de variáveis, funções, palavras do SQL). */
export function boardTerms(board: Board | undefined): Set<string> {
  const terms = new Set<string>();
  if (!board) return terms;
  const lines =
    board.kind === 'code'
      ? board.lines
      : board.kind === 'compare'
        ? [...board.left.items, ...board.right.items]
        : board.kind === 'flow'
          ? board.steps.filter((s) => /[._()]/.test(s))
          : [];
  for (const line of lines) {
    for (const m of line.matchAll(/[A-Za-z_][A-Za-z0-9_-]*/g)) {
      const t = m[0].toLowerCase();
      if (t.length >= 2 && !COMMON.has(t)) terms.add(t);
    }
  }
  return terms;
}

export function toneOf(word: string, terms: Set<string>): WordTone {
  const w = core(word);
  if (!w) return 'plain';
  const low = w.toLowerCase();
  if (/\d/.test(w)) return 'number';
  if (BRANDS.has(low)) return 'brand';
  if (terms.has(low)) return 'code';
  // Palavras do SQL e siglas em maiúsculas: SELECT, WHERE, DESC.
  if (w.length >= 3 && w === w.toUpperCase() && /[A-Z]/.test(w)) return 'code';
  if (ALERT.has(low)) return 'alert';
  if (GOOD.has(low)) return 'good';
  return 'plain';
}

export function captionWords(sentence: string, terms: Set<string>): CaptionWord[] {
  return sentence
    .split(/\s+/)
    .filter(Boolean)
    .map((text) => ({ text, tone: toneOf(text, terms) }));
}

/**
 * Quantas palavras da frase já foram ditas (contando a que está sendo dita), de 0 a `total`: pelo andamento do áudio, quando
 * ele diz a duração; senão, pelo tempo (a voz do app fala perto de 14 caracteres por segundo).
 */
export function spokenWords(sentence: string, total: number, clock: { ms: number; progress: number | null }, rate = 1) {
  const progress = clock.progress ?? clock.ms / ((sentence.length / 14 / rate) * 1000);
  // A palavra da vez já conta como dita (ela fica em destaque na legenda).
  return progress <= 0 ? 0 : Math.min(total, Math.floor(progress * total) + 1);
}
