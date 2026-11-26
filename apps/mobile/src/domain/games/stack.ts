import type { BaseLevel } from './level';

export const STACK_MODES = ['pilha', 'fila'] as const;
export type StackMode = (typeof STACK_MODES)[number];

/**
 * Pilha e Fila: uma lista de operações. "A" põe o item A; "-" tira um item. Na pilha sai o
 * último que entrou (como pratos); na fila, o primeiro (como a fila do lanche).
 */
export type StackPuzzle = {
  id: string;
  mode: StackMode;
  ops: string[];
  hint: string;
  explanation: string;
};

export type StackLevel = BaseLevel & { puzzles: StackPuzzle[] };

export const isPop = (op: string) => op === '-';

/** O que sai, na ordem; `null` se alguma operação tira de um recipiente vazio. */
export function outputs(p: Pick<StackPuzzle, 'mode' | 'ops'>): string[] | null {
  const box: string[] = [];
  const out: string[] = [];
  for (const op of p.ops) {
    if (!isPop(op)) {
      box.push(op);
      continue;
    }
    const item = p.mode === 'pilha' ? box.pop() : box.shift();
    if (item === undefined) return null;
    out.push(item);
  }
  return out;
}

/** Os itens que entram (os botões da tela), na ordem em que entram. */
export const pushed = (p: Pick<StackPuzzle, 'ops'>) => p.ops.filter((op) => !isPop(op));

/** A operação como aparece na tela. */
export const opText = (mode: StackMode, op: string) =>
  isPop(op) ? (mode === 'pilha' ? 'tira de cima' : 'tira da frente') : `${mode === 'pilha' ? 'empilha' : 'entra na fila'} ${op}`;
