import type { BaseLevel } from '../level';

/**
 * Fábrica do Duende (funções): a máquina recebe um número, faz as mesmas operações, na mesma
 * ordem, e devolve outro. Pelos exemplos de entrada e saída, a pessoa descobre quais peças
 * montar. É uma função: f(entrada) = saída, sempre do mesmo jeito.
 */
export type MachineExample = { input: number; output: number };

export type Machine = {
  id: string;
  ask: string;
  examples: MachineExample[];
  /** Peças disponíveis: "+2", "-1", "x3", "/2". Cada uma pode ser usada mais de uma vez. */
  palette: string[];
  /** Quantas peças a máquina tem. */
  slots: number;
  hint: string;
  explanation: string;
};

export type FactoryLevel = BaseLevel & { machines: Machine[] };

export const OP_PATTERN = /^[+\-x/][1-9]$/;
export const MAX_SLOTS = 3;

export const isOp = (value: unknown): value is string => typeof value === 'string' && OP_PATTERN.test(value);

/** Uma peça aplicada a um número. Divisão que não dá exata: a peça trava (null). */
export function applyOp(op: string, n: number): number | null {
  const k = Number(op.slice(1));
  switch (op[0]) {
    case '+':
      return n + k;
    case '-':
      return n - k;
    case 'x':
      return n * k;
    default:
      return n % k === 0 ? n / k : null;
  }
}

/** Os números por onde a entrada passa, peça por peça (null: travou). */
export function trail(ops: readonly string[], input: number): (number | null)[] {
  const out: (number | null)[] = [input];
  let n: number | null = input;
  for (const op of ops) {
    n = n === null ? null : applyOp(op, n);
    out.push(n);
  }
  return out;
}

export const output = (ops: readonly string[], input: number) => trail(ops, input).at(-1) ?? null;

export const works = (ops: readonly string[], examples: readonly MachineExample[]) =>
  examples.every((e) => output(ops, e.input) === e.output);

/** Alguma montagem com as peças resolve? (Tenta todas: são poucas.) */
export function findOps(palette: readonly string[], slots: number, examples: readonly MachineExample[]): string[] | null {
  const tryFrom = (prefix: string[]): string[] | null => {
    if (prefix.length === slots) return works(prefix, examples) ? prefix : null;
    for (const op of palette) {
      const found = tryFrom([...prefix, op]);
      if (found) return found;
    }
    return null;
  };
  return tryFrom([]);
}

/** Como a peça aparece na tela: "×3", "÷2", "−1". */
export const opLabel = (op: string) => op.replace('x', '×').replace('/', '÷').replace('-', '−');
