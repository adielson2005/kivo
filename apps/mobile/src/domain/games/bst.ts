import type { BaseLevel } from './level';

/**
 * Árvore de Busca: menores à esquerda, maiores à direita. A árvore nasce inserindo `tree` na
 * ordem; a pessoa insere `insert`, decidindo esquerda ou direita em cada nó.
 */
export type BstRound = {
  id: string;
  tree: number[];
  insert: number[];
  hint: string;
  explanation: string;
};

export type BstLevel = BaseLevel & { rounds: BstRound[] };

export const MAX_BST_DEPTH = 4;

export type BstNode = { value: number; left: BstNode | null; right: BstNode | null };

export function insertValue(root: BstNode | null, value: number): BstNode {
  if (!root) return { value, left: null, right: null };
  if (value < root.value) return { ...root, left: insertValue(root.left, value) };
  return { ...root, right: insertValue(root.right, value) };
}

export const build = (values: readonly number[]) => values.reduce<BstNode | null>((t, v) => insertValue(t, v), null);

/** Os nós visitados até achar a vaga do valor, e se cada passo foi para a esquerda. */
export function route(root: BstNode | null, value: number): { node: BstNode; left: boolean }[] {
  const out: { node: BstNode; left: boolean }[] = [];
  let at = root;
  while (at) {
    const left = value < at.value;
    out.push({ node: at, left });
    at = left ? at.left : at.right;
  }
  return out;
}

export function depth(root: BstNode | null): number {
  return root ? 1 + Math.max(depth(root.left), depth(root.right)) : 0;
}

/** Os nós com a posição para desenhar: coluna pela ordem (menor à esquerda) e linha pela altura. */
export function layout(root: BstNode | null): { value: number; col: number; row: number; parent: number | null }[] {
  const out: { value: number; col: number; row: number; parent: number | null }[] = [];
  let col = 0;
  const walk = (n: BstNode | null, row: number, parent: number | null) => {
    if (!n) return;
    walk(n.left, row + 1, n.value);
    out.push({ value: n.value, col: col++, row, parent });
    walk(n.right, row + 1, n.value);
  };
  walk(root, 0, null);
  return out;
}
