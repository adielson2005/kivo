import type { BaseLevel } from './level';

export type CipherMessage = {
  id: string;
  /** A mensagem em claro. O app tira acentos e passa para maiúsculas antes de cifrar. */
  plain: string;
  /** Quantas letras cada letra andou para a frente (1 a 25). */
  shift: number;
  /** Mostrar a chave (fases iniciais) ou deixar a pessoa descobrir lendo. */
  showKey?: boolean;
  hint: string;
  explanation: string;
};

export type CipherLevel = BaseLevel & { messages: CipherMessage[] };

const A = 'A'.charCodeAt(0);

/** Maiúsculas, sem acentos: só A–Z mudam ao cifrar; espaço e pontuação ficam como estão. */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();

export const shiftText = (text: string, n: number) =>
  normalize(text).replace(/[A-Z]/g, (ch) => String.fromCharCode(A + ((((ch.charCodeAt(0) - A + n) % 26) + 26) % 26)));

export const encrypt = (m: Pick<CipherMessage, 'plain' | 'shift'>) => shiftText(m.plain, m.shift);

/** A chave certa é a mesma volta, a menos de 26 (andar 29 é andar 3). */
export const isKey = (m: Pick<CipherMessage, 'shift'>, dial: number) => (((dial - m.shift) % 26) + 26) % 26 === 0;

export const hasLetters = (text: string) => /[A-Z]/.test(normalize(text));

/** "A→D": como a primeira letra do alfabeto fica com a chave. */
export const keyExample = (n: number) => `A → ${shiftText('A', n)}`;
