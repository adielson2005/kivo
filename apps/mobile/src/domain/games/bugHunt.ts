/**
 * Motor do jogo "Encontre o Erro": 1) tocar a linha com problema; 2) escolher a correção.
 * Dicas graduais antes de revelar; XP diminui com tentativas, sem zerar.
 */
import type { CodeLang } from '../highlight';
import { gameLevelXp } from '../levels';

export type BugFix = { id: string; line: string; correct?: boolean; why: string };

export type BugLevel = {
  id: string;
  title: string;
  lang: CodeLang;
  /** O que o código DEVERIA fazer. */
  goal: string;
  lines: string[];
  bugLine: number;
  /** Dicas graduais, da mais geral para a mais específica. */
  hints: string[];
  fixes: BugFix[];
  concept: string;
  conceptId: string;
  kind: 'Sintaxe' | 'Lógica' | 'Código de IA';
  explanation: string;
  aiGenerated?: boolean;
  xp: number;
};

export type LineCheck = { found: boolean; hint?: string };

/** `wrongAttempts` = erros anteriores nesta fase (define qual dica mostrar). */
export function checkLine(level: BugLevel, index: number, wrongAttempts: number): LineCheck {
  if (index === level.bugLine) return { found: true };
  const hint = level.hints[Math.min(wrongAttempts, level.hints.length - 1)];
  return { found: false, hint };
}

export function checkFix(level: BugLevel, fixId: string): { correct: boolean; why: string } {
  const fix = level.fixes.find((f) => f.id === fixId);
  if (!fix) return { correct: false, why: 'Opção inválida.' };
  return { correct: !!fix.correct, why: fix.why };
}

export function bugLevelXp(level: BugLevel, wrongLines: number, wrongFixes: number): number {
  return gameLevelXp(level.xp, wrongLines + wrongFixes);
}

/** Linhas corrigidas após aplicar a correção (para mostrar o código final). */
export function applyFix(level: BugLevel, fixId: string): string[] {
  const fix = level.fixes.find((f) => f.id === fixId);
  if (!fix) return level.lines;
  return level.lines.map((l, i) => (i === level.bugLine ? fix.line : l));
}
