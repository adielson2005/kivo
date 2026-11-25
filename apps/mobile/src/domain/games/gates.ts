import type { BaseLevel } from './level';

export type GateOp = 'AND' | 'OR' | 'XOR' | 'NOT';
/** Uma entrada (pelo nome) ou uma porta com suas entradas. NOT tem uma; as outras, duas. */
export type GateExpr = string | { op: GateOp; args: GateExpr[] };

export type GatePuzzle = {
  id: string;
  /** Nomes dos interruptores, na ordem da tela (de 1 a 3). */
  inputs: string[];
  expr: GateExpr;
  /** true: acender a lâmpada de saída; false: deixar apagada. */
  want: boolean;
  hint: string;
  explanation: string;
};

export type GatesLevel = BaseLevel & { puzzles: GatePuzzle[] };

export const GATE_OPS: readonly GateOp[] = ['AND', 'OR', 'XOR', 'NOT'];
export const MAX_GATE_INPUTS = 3;
export const MAX_GATE_DEPTH = 3;

const WORD: Record<GateOp, string> = { AND: 'E', OR: 'OU', XOR: 'XOR', NOT: 'NÃO' };

export function evaluate(expr: GateExpr, values: Record<string, boolean>): boolean {
  if (typeof expr === 'string') return !!values[expr];
  const [a, b] = expr.args.map((arg) => evaluate(arg, values));
  switch (expr.op) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'XOR':
      return a !== b;
    case 'NOT':
      return !a;
  }
}

/** "(A OU B) E NÃO C": a expressão em palavras, com parênteses só onde precisa. */
export function exprText(expr: GateExpr, nested = false): string {
  if (typeof expr === 'string') return expr;
  if (expr.op === 'NOT') return `NÃO ${exprText(expr.args[0], true)}`;
  const text = `${exprText(expr.args[0], true)} ${WORD[expr.op]} ${exprText(expr.args[1], true)}`;
  return nested ? `(${text})` : text;
}

/** Valores dos interruptores como 0/1: "A = 1, B = 0". */
export const valuesText = (inputs: readonly string[], values: Record<string, boolean>) =>
  inputs.map((name) => `${name} = ${values[name] ? 1 : 0}`).join(', ');

/** Todas as combinações de liga/desliga das entradas. */
export function combinations(inputs: readonly string[]): Record<string, boolean>[] {
  return Array.from({ length: 2 ** inputs.length }, (_, n) =>
    Object.fromEntries(inputs.map((name, i) => [name, ((n >> (inputs.length - 1 - i)) & 1) === 1])),
  );
}

/** Existe um jeito de ligar os interruptores que deixa a saída como pedido? */
export const solvable = (p: Pick<GatePuzzle, 'inputs' | 'expr' | 'want'>) =>
  combinations(p.inputs).some((values) => evaluate(p.expr, values) === p.want);
