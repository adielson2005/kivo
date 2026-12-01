import type { BaseLevel } from '../level';

/**
 * Suéter Pixelado (imagens e compressão): o desenho do suéter vem compactado, linha por linha.
 * "3B 2V 3B" quer dizer 3 pontos brancos, 2 vermelhos e 3 brancos. Em vez de guardar cada
 * ponto, guarda-se quantos se repetem — a ideia de muitos formatos de imagem (RLE).
 */
export type Yarn = 'B' | 'V' | 'G' | 'D' | 'A' | 'P';
export const YARNS: readonly Yarn[] = ['B', 'V', 'G', 'D', 'A', 'P'];
export const YARN_NAMES: Record<Yarn, string> = {
  B: 'branco',
  V: 'vermelho',
  G: 'verde',
  D: 'dourado',
  A: 'azul',
  P: 'preto',
};

export type Sweater = {
  id: string;
  name: string;
  /** Cores de lã que a pessoa pode usar (a primeira é o fundo). */
  palette: string[];
  rows: string[];
  hint: string;
  explanation: string;
};

export type SweaterLevel = BaseLevel & { sweaters: Sweater[] };

export const MIN_SIZE = 3;
export const MAX_SIZE = 10;

export const isYarn = (v: unknown): v is Yarn => typeof v === 'string' && (YARNS as readonly string[]).includes(v);

/** "3B 2V 3B" → ['B','B','B','V','V','B','B','B'] (null se não entende). */
export function decodeRow(row: string): Yarn[] | null {
  const parts = row.trim().split(/\s+/);
  const out: Yarn[] = [];
  for (const part of parts) {
    const m = part.match(/^(\d{1,2})([A-Z])$/);
    if (!m || !isYarn(m[2]) || Number(m[1]) < 1) return null;
    for (let i = 0; i < Number(m[1]); i++) out.push(m[2]);
  }
  return out.length ? out : null;
}

/** O caminho de volta: ['B','B','V'] → "2B 1V". */
export function encodeRow(cells: readonly Yarn[]): string {
  const out: string[] = [];
  let i = 0;
  while (i < cells.length) {
    let j = i;
    while (j < cells.length && cells[j] === cells[i]) j++;
    out.push(`${j - i}${cells[i]}`);
    i = j;
  }
  return out.join(' ');
}

export const decodeAll = (rows: readonly string[]) => rows.map(decodeRow);

/** Casas pintadas diferente do código (linha, coluna). */
export function wrongStitches(rows: readonly string[], grid: readonly (readonly Yarn[])[]): [number, number][] {
  const out: [number, number][] = [];
  rows.forEach((row, r) => {
    (decodeRow(row) ?? []).forEach((yarn, col) => {
      if (grid[r]?.[col] !== yarn) out.push([r, col]);
    });
  });
  return out;
}

/** Quantos caracteres o código usa contra um por ponto: a economia da compressão. */
export function savings(rows: readonly string[]) {
  const raw = rows.reduce((sum, r) => sum + (decodeRow(r)?.length ?? 0), 0);
  const packed = rows.reduce((sum, r) => sum + r.replace(/\s+/g, '').length, 0);
  return { raw, packed };
}
