/**
 * Motor do jogo "Banco de Dados".
 *
 * Cada fase mostra uma tabela pequena e uma sequência de consultas. Para cada consulta, a
 * pessoa toca nas linhas que ela devolve e confere. Não há tempo: o desafio é ler a consulta
 * (em SQL e em português) e aplicar o filtro com calma.
 */

export type DbRow = { id: string; cells: string[] };

export type DbTable = {
  /** Nome da tabela, como aparece no SQL (ex.: `alunos`). */
  name: string;
  columns: string[];
  rows: DbRow[];
};

export type DbQuery = {
  id: string;
  /** A pergunta em português. */
  ask: string;
  /** A mesma pergunta em SQL. */
  sql: string;
  /** Ids das linhas que a consulta devolve (pode ser nenhuma). */
  rows: string[];
  /** Dica mostrada a partir do segundo erro. */
  hint: string;
  explanation: string;
};

export type DbLevel = {
  id: string;
  title: string;
  concept: string;
  conceptId: string;
  story: string;
  table: DbTable;
  queries: DbQuery[];
  success: string;
  xp: number;
};

export type RowsCheck = {
  correct: boolean;
  /** Linhas que a consulta devolve e não foram marcadas. */
  missing: string[];
  /** Linhas marcadas que a consulta não devolve. */
  extra: string[];
};

/** Confere as linhas marcadas com as que a consulta devolve (a ordem não importa). */
export function checkRows(query: DbQuery, selected: readonly string[]): RowsCheck {
  const picked = new Set(selected);
  const expected = new Set(query.rows);
  const missing = query.rows.filter((id) => !picked.has(id));
  const extra = [...picked].filter((id) => !expected.has(id));
  return { correct: missing.length === 0 && extra.length === 0, missing, extra };
}

/** Marca ou desmarca uma linha. */
export function toggleRow(selected: readonly string[], id: string): string[] {
  return selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
}
