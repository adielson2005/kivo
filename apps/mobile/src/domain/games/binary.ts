/**
 * Motor do jogo "Código Binário".
 *
 * Cada fase mostra uma fileira de lâmpadas; cada lâmpada vale o dobro da que está à direita
 * (1, 2, 4, 8...). A pessoa acende as lâmpadas que somam o número pedido e confere. A soma não
 * aparece enquanto joga: o desafio é pensar no valor de cada posição. Ao conferir, o jogo
 * mostra a conta que as lâmpadas acesas formaram.
 */

export const MAX_BITS = 8;

export type BinaryTarget = {
  id: string;
  /** O número que as lâmpadas acesas precisam formar. */
  value: number;
  /** Dica mostrada a partir do segundo erro. */
  hint: string;
  explanation: string;
};

export type BinaryLevel = {
  id: string;
  title: string;
  concept: string;
  conceptId: string;
  story: string;
  /** Quantas lâmpadas a fileira tem (1 a 8). */
  bits: number;
  targets: BinaryTarget[];
  success: string;
  xp: number;
};

/** Valor de cada lâmpada, da esquerda para a direita (ex.: 3 lâmpadas → 4, 2, 1). */
export const placeValues = (bits: number): number[] => Array.from({ length: bits }, (_, i) => 2 ** (bits - 1 - i));

/** O número que as lâmpadas acesas formam (`on[i]` é a lâmpada da posição i, da esquerda). */
export function valueOf(on: readonly boolean[]): number {
  const places = placeValues(on.length);
  return on.reduce((sum, lit, i) => (lit ? sum + places[i] : sum), 0);
}

/** As lâmpadas que formam `value`, da esquerda para a direita. */
export function bitsFor(value: number, bits: number): boolean[] {
  return placeValues(bits).map((place) => (value & place) !== 0);
}

/** O número escrito em zeros e uns (ex.: 5 em 4 lâmpadas → "0101"). */
export const binaryString = (on: readonly boolean[]) => on.map((lit) => (lit ? '1' : '0')).join('');

/** A conta das lâmpadas acesas, para mostrar ao conferir (ex.: "8 + 2 = 10"). */
export function sumText(on: readonly boolean[]): string {
  const places = placeValues(on.length).filter((_, i) => on[i]);
  if (places.length === 0) return 'nenhuma lâmpada acesa = 0';
  if (places.length === 1) return `só a lâmpada ${places[0]} = ${places[0]}`;
  return `${places.join(' + ')} = ${valueOf(on)}`;
}

/** Maior número que a fileira consegue formar (todas acesas). */
export const maxValue = (bits: number) => 2 ** bits - 1;

/** Acende ou apaga a lâmpada da posição `i`. */
export function toggleBit(on: readonly boolean[], i: number): boolean[] {
  return on.map((lit, k) => (k === i ? !lit : lit));
}
