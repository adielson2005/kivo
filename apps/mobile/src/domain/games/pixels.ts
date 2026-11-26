import type { BaseLevel } from './level';

/** Pixel a Pixel: cada linha do desenho é um código de zeros e uns. 1 pinta, 0 deixa vazio. */
export type PixelArt = {
  id: string;
  name: string;
  rows: string[];
  hint: string;
  explanation: string;
};

export type PixelLevel = BaseLevel & { arts: PixelArt[] };

export const MIN_PIXELS = 3;
export const MAX_PIXELS = 8;

export const isBits = (row: unknown): row is string => typeof row === 'string' && /^[01]+$/.test(row);

/** As casas que não batem com o código (linha, coluna). */
export function wrongCells(rows: readonly string[], painted: readonly boolean[][]): [number, number][] {
  const out: [number, number][] = [];
  rows.forEach((row, r) => {
    for (let col = 0; col < row.length; col++) if ((row[col] === '1') !== !!painted[r]?.[col]) out.push([r, col]);
  });
  return out;
}
