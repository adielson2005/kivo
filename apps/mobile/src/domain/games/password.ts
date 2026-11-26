import type { BaseLevel } from './level';

/** Cofre de Senhas: três senhas, qual é a mais forte? */
export type PasswordRound = {
  id: string;
  ask: string;
  options: { id: string; text: string }[];
  correct: string;
  hint: string;
  explanation: string;
};

export type PasswordLevel = BaseLevel & { rounds: PasswordRound[] };

/** Senhas que todo mundo tenta primeiro: força zero, por maior que pareçam. */
const COMMON = ['123456', '12345678', 'senha', 'password', 'qwerty', 'abc123', '111111', 'brasil', 'futebol', 'iloveyou'];

/**
 * Força de 0 a 4, só para o medidor da tela: tamanho, mistura de tipos de caractere e se não é
 * uma senha comum. (Na vida real, o que mais pesa é o tamanho e não repetir senha.)
 */
export function strength(password: string): number {
  const p = password.trim();
  if (!p || COMMON.some((c) => p.toLowerCase().includes(c))) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(p)).length;
  let score = 0;
  if (p.length >= 8) score += 1;
  if (p.length >= 12) score += 1;
  if (p.length >= 16) score += 1;
  if (kinds >= 3) score += 1;
  return Math.min(4, score);
}

export const STRENGTH_LABEL = ['Muito fraca', 'Fraca', 'Média', 'Forte', 'Muito forte'];
