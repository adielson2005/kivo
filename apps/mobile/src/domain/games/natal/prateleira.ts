import type { BaseLevel } from '../level';

/**
 * Prateleira de Brinquedos (listas): o programa mexe numa lista de brinquedos com append,
 * insert, pop, remove e troca pela posição. A pessoa arruma a prateleira do jeito que a lista
 * fica no fim. As posições começam em 0, como no Python.
 */
export const TOYS = ['urso', 'bola', 'trem', 'boneca', 'robo', 'piao', 'carrinho', 'pipa', 'livro', 'tambor'] as const;
export type Toy = (typeof TOYS)[number];
export const TOY_NAMES: Record<Toy, string> = {
  urso: 'urso',
  bola: 'bola',
  trem: 'trem',
  boneca: 'boneca',
  robo: 'robô',
  piao: 'pião',
  carrinho: 'carrinho',
  pipa: 'pipa',
  livro: 'livro',
  tambor: 'tambor',
};
export const isToy = (v: unknown): v is Toy => typeof v === 'string' && (TOYS as readonly string[]).includes(v);

export type ShelfProgram = {
  id: string;
  lines: string[];
  /** Brinquedos da caixa (a pessoa escolhe daqui; pode usar mais de uma vez). */
  box: string[];
  hint: string;
  explanation: string;
};

export type ShelfLevel = BaseLevel & { programs: ShelfProgram[] };

export const MAX_SHELF = 6;

export type ListRun = { states: string[][]; error: string | null };

const STR = /^"([a-z]+)"$/;
const toyArg = (s: string | undefined) => {
  const m = (s ?? '').trim().match(STR);
  if (!m?.[1]) throw new Error(`esperava um brinquedo entre aspas: ${s}`);
  return m[1];
};
const intArg = (s: string | undefined) => {
  const t = (s ?? '').trim();
  if (!/^-?\d+$/.test(t)) throw new Error(`esperava uma posição: ${s}`);
  return Number(t);
};

export function runList(lines: readonly string[]): ListRun {
  const states: string[][] = [];
  let list: string[] | null = null;
  let name = '';
  try {
    for (const raw of lines) {
      const line = raw.trim();
      if (list === null) {
        const m = line.match(/^([a-z_][a-z0-9_]*)\s*=\s*\[(.*)\]$/);
        if (!m) throw new Error('a primeira linha cria a lista');
        const [, listName = '', items = ''] = m;
        name = listName;
        list = items.trim() === '' ? [] : items.split(',').map(toyArg);
      } else {
        const l: string[] = list;
        const at = (i: number, forInsert = false) => {
          const n = l.length;
          const k = i < 0 ? n + i : i;
          if (forInsert) return Math.max(0, Math.min(n, k));
          if (k < 0 || k >= n) throw new Error(`posição ${i} não existe`);
          return k;
        };
        const call = line.match(new RegExp(`^${name}\\.(append|insert|pop|remove|reverse)\\((.*)\\)$`));
        const assign = line.match(new RegExp(`^${name}\\[(-?\\d+)\\]\\s*=\\s*(.+)$`));
        if (call) {
          const [, method, args = ''] = call;
          const parts = args.trim() === '' ? [] : args.split(',');
          if (method === 'append' && parts.length === 1) l.push(toyArg(parts[0]));
          else if (method === 'insert' && parts.length === 2) l.splice(at(intArg(parts[0]), true), 0, toyArg(parts[1]));
          else if (method === 'pop' && parts.length <= 1) {
            if (l.length === 0) throw new Error('lista vazia');
            l.splice(parts.length ? at(intArg(parts[0])) : l.length - 1, 1);
          } else if (method === 'remove' && parts.length === 1) {
            const i = l.indexOf(toyArg(parts[0]));
            if (i === -1) throw new Error(`${parts[0]} não está na lista`);
            l.splice(i, 1);
          } else if (method === 'reverse' && parts.length === 0) l.reverse();
          else throw new Error(`não entendi: ${line}`);
        } else if (assign) {
          l[at(Number(assign[1]))] = toyArg(assign[2]);
        } else throw new Error(`não entendi: ${line}`);
      }
      states.push([...(list ?? [])]);
    }
  } catch (e) {
    return { states, error: (e as Error).message };
  }
  return { states, error: list === null ? 'falta criar a lista' : null };
}

export const finalShelf = (lines: readonly string[]) => runList(lines).states.at(-1) ?? [];
