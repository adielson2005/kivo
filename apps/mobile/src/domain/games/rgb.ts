import type { BaseLevel } from './level';

export type Rgb = [number, number, number];

export type RgbTarget = {
  id: string;
  name: string;
  rgb: Rgb;
  /** Mostrar só o código (#RRGGBB), sem a amostra da cor: a pessoa lê o hexadecimal. */
  hexOnly?: boolean;
  explanation: string;
};

export type RgbLevel = BaseLevel & {
  /** As intensidades que cada canal pode ter nesta fase, em ordem (ex.: [0, 255]). */
  values: number[];
  targets: RgbTarget[];
};

export const CHANNELS = ['Vermelho', 'Verde', 'Azul'] as const;
export const MAX_RGB_VALUES = 6;

const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');

export const hex = (rgb: readonly number[]) => `#${rgb.map(hex2).join('')}`;

export const sameColor = (a: readonly number[], b: readonly number[]) => a.every((v, i) => v === b[i]);

/** Texto para leitores de tela e para a fala: "vermelho 255, verde 0, azul 0". */
export const rgbText = (rgb: readonly number[]) => CHANNELS.map((name, i) => `${name.toLowerCase()} ${rgb[i]}`).join(', ');

/** Canais diferentes do alvo, pelo nome ("Verde e Azul"). */
export function offChannels(mine: readonly number[], target: readonly number[]): string {
  const names = CHANNELS.filter((_, i) => mine[i] !== target[i]);
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

/** Cor do texto que fica legível sobre a cor (luminância simples). */
export const inkOn = (rgb: readonly number[]) => (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 150 ? '#000000' : '#FFFFFF');
