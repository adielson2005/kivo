import type { BaseLevel } from '../level';

/**
 * Lista do Bom Velhinho (consultas): a tabela das crianças está aberta e algumas linhas estão
 * marcadas. A pessoa monta o filtro (WHERE) que devolve exatamente as linhas marcadas. É o
 * caminho inverso do jogo Banco de Dados: em vez de ler a consulta, escrever a consulta.
 */
export type ListColumn = { id: string; label: string; kind: 'text' | 'number' };
export type ListValue = string | number;
export type ListRow = { id: string; cells: Record<string, ListValue> };
export type ListTable = {
  name: string;
  columns: ListColumn[];
  rows: ListRow[];
};
export type ListOp = '=' | '!=' | '>' | '<' | '>=' | '<=';
export type ListCond = { col: string; op: ListOp; value: ListValue };
export type ListJoin = 'AND' | 'OR';

export type ListQuery = {
  id: string;
  ask: string;
  /** Linhas que a consulta precisa devolver. */
  target: string[];
  /** Quantas condições o filtro pode ter (1 ou 2). */
  maxConds: number;
  hint: string;
  explanation: string;
};

export type ListLevel = BaseLevel & { table: ListTable; queries: ListQuery[] };

export const TEXT_OPS: readonly ListOp[] = ['=', '!='];
export const NUMBER_OPS: readonly ListOp[] = ['=', '!=', '>', '<', '>=', '<='];
export const opsFor = (kind: ListColumn['kind']) => (kind === 'number' ? NUMBER_OPS : TEXT_OPS);

export function holds(row: ListRow, cond: ListCond): boolean {
  const v = row.cells[cond.col];
  if (v === undefined) return false;
  switch (cond.op) {
    case '=':
      return v === cond.value;
    case '!=':
      return v !== cond.value;
    case '>':
      return v > cond.value;
    case '<':
      return v < cond.value;
    case '>=':
      return v >= cond.value;
    default:
      return v <= cond.value;
  }
}

export function select(rows: readonly ListRow[], conds: readonly ListCond[], join: ListJoin): string[] {
  if (conds.length === 0) return rows.map((r) => r.id);
  return rows.filter((r) => (join === 'AND' ? conds.every((c) => holds(r, c)) : conds.some((c) => holds(r, c)))).map((r) => r.id);
}

export const sameRows = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

/** Valores diferentes de uma coluna, em ordem. */
export function valuesOf(table: ListTable, col: string): ListValue[] {
  const values = [...new Set(table.rows.map((r) => r.cells[col]).filter((v): v is ListValue => v !== undefined))];
  return values.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
}

const valueText = (v: ListValue) => (typeof v === 'number' ? String(v) : `'${v}'`);
export const condText = (c: ListCond) => `${c.col} ${c.op === '!=' ? '<>' : c.op} ${valueText(c.value)}`;

export function sqlText(table: ListTable, conds: readonly ListCond[], join: ListJoin): string {
  const first = table.columns[0]?.id ?? '*';
  const where = conds.length ? ` WHERE ${conds.map(condText).join(` ${join} `)}` : '';
  return `SELECT ${first} FROM ${table.name}${where};`;
}

/** Algum filtro com até `maxConds` condições devolve exatamente o alvo? (Tenta todos.) */
export function findFilter(table: ListTable, target: readonly string[], maxConds: number): { conds: ListCond[]; join: ListJoin } | null {
  const singles: ListCond[] = [];
  for (const col of table.columns) {
    for (const value of valuesOf(table, col.id)) for (const op of opsFor(col.kind)) singles.push({ col: col.id, op, value });
  }
  for (const c of singles) if (sameRows(select(table.rows, [c], 'AND'), target)) return { conds: [c], join: 'AND' };
  if (maxConds < 2) return null;
  for (const [i, a] of singles.entries()) {
    for (const b of singles.slice(i + 1)) {
      for (const join of ['AND', 'OR'] as const) {
        const conds = [a, b];
        if (sameRows(select(table.rows, conds, join), target)) return { conds, join };
      }
    }
  }
  return null;
}
