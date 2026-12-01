import type { BaseLevel } from '../level';

/**
 * Meias na Lareira (variáveis): cada meia é uma variável e os doces dentro dela são o valor.
 * O programa muda as meias linha por linha; a pessoa diz quantos doces cada meia tem no fim.
 *
 * Entende um pedaço pequeno de Python: `ana = 3`, `leo = ana + 2`, `ana += 1`,
 * `ana, leo = leo, ana` e contas com + - * (a multiplicação primeiro).
 */
export type StockingProgram = {
  id: string;
  lines: string[];
  hint: string;
  explanation: string;
};
export type StockingLevel = BaseLevel & { programs: StockingProgram[] };

export const MAX_CANDIES = 20;
export const MIN_VARS = 2;
export const MAX_VARS = 4;

export type Snapshot = Record<string, number>;
export type Execution = {
  /** Os valores depois de cada linha. */
  snapshots: Snapshot[];
  /** As variáveis na ordem em que aparecem. */
  names: string[];
  error: string | null;
};

const NAME = /^[a-z_][a-z0-9_]*$/;

/** Conta de inteiros com + - * (multiplicação primeiro), números e variáveis. */
function evaluate(expr: string, vars: Snapshot): number {
  const tokens = expr.match(/\s*([a-z_][a-z0-9_]*|\d+|[+\-*])\s*/g)?.map((t) => t.trim());
  if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) throw new Error(`não entendi: ${expr}`);
  const value = (t: string | undefined): number => {
    if (t === undefined) throw new Error('falta um valor');
    if (/^\d+$/.test(t)) return Number(t);
    if (!NAME.test(t)) throw new Error(`esperava um valor: ${t}`);
    const known = vars[t];
    if (known === undefined) throw new Error(`${t} ainda não existe`);
    return known;
  };
  // Primeiro as multiplicações, depois somas e subtrações, da esquerda para a direita.
  // Cada termo é um produto; os termos são somados ou subtraídos no fim.
  const terms: { sign: 1 | -1; value: number }[] = [{ sign: 1, value: value(tokens[0]) }];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const v = value(tokens[i + 1]);
    const last = terms[terms.length - 1];
    if (op === '*' && last) last.value *= v;
    else if (op === '+' || op === '-') terms.push({ sign: op === '+' ? 1 : -1, value: v });
    else throw new Error(`esperava + - ou *: ${op}`);
  }
  return terms.reduce((acc, t) => acc + t.sign * t.value, 0);
}

export function execute(lines: readonly string[]): Execution {
  const vars: Snapshot = {};
  const names: string[] = [];
  const snapshots: Snapshot[] = [];
  const set = (name: string, v: number) => {
    if (!names.includes(name)) names.push(name);
    vars[name] = v;
  };
  try {
    for (const raw of lines) {
      const line = raw.trim();
      const aug = line.match(/^([a-z_][a-z0-9_]*)\s*([+\-*])=\s*(.+)$/);
      if (aug) {
        const [, name = '', op = '', expr = ''] = aug;
        if (!(name in vars)) throw new Error(`${name} ainda não existe`);
        set(name, evaluate(`${name} ${op} ${expr}`, vars));
      } else {
        const [lhs = '', rhs = '', ...extra] = line.split('=');
        if (extra.length || !line.includes('=')) throw new Error(`não entendi: ${line}`);
        const left = lhs.split(',').map((s) => s.trim());
        const right = rhs.split(',').map((s) => s.trim());
        if (left.length !== right.length || left.some((n) => !NAME.test(n))) throw new Error(`não entendi: ${line}`);
        // Do lado direito, tudo é calculado antes de guardar (a troca a, b = b, a funciona).
        const values = right.map((expr) => evaluate(expr, vars));
        left.forEach((n, i) => set(n, values[i] ?? 0));
      }
      snapshots.push({ ...vars });
    }
  } catch (e) {
    return { snapshots, names, error: (e as Error).message };
  }
  return { snapshots, names, error: null };
}

/** Os valores no fim do programa. */
export const finalValues = (lines: readonly string[]): Snapshot => execute(lines).snapshots.at(-1) ?? {};

/** Meias com o número errado de doces. */
export const wrongStockings = (lines: readonly string[], guess: Snapshot) => {
  const end = finalValues(lines);
  return Object.keys(end).filter((n) => guess[n] !== end[n]);
};
