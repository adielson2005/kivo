/**
 * Diferença linha a linha entre dois textos (o JSON publicado e o do rascunho), para o
 * revisor ver só o que muda. LCS clássico; textos muito grandes caem num modo simples.
 */

export type DiffLine = { kind: 'same' | 'added' | 'removed'; text: string; oldNo?: number; newNo?: number };

const MAX_CELLS = 4_000_000;

export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  // Começo e fim iguais saem da conta (a maior parte de um JSON editado não muda).
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const out: DiffLine[] = [];
  for (let i = 0; i < start; i++) out.push({ kind: 'same', text: a[i]!, oldNo: i + 1, newNo: i + 1 });

  if (midA.length * midB.length > MAX_CELLS) {
    midA.forEach((text, i) => out.push({ kind: 'removed', text, oldNo: start + i + 1 }));
    midB.forEach((text, i) => out.push({ kind: 'added', text, newNo: start + i + 1 }));
  } else {
    const n = midA.length;
    const m = midB.length;
    // Tabela (n+1)×(m+1) num vetor só: lcs(i, j) = maior trecho comum de midA[i..] e midB[j..].
    const table = new Int32Array((n + 1) * (m + 1));
    const lcs = (i: number, j: number) => table[i * (m + 1) + j]!;
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        table[i * (m + 1) + j] = midA[i] === midB[j] ? lcs(i + 1, j + 1) + 1 : Math.max(lcs(i + 1, j), lcs(i, j + 1));
      }
    }
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && midA[i] === midB[j]) {
        out.push({ kind: 'same', text: midA[i]!, oldNo: start + i + 1, newNo: start + j + 1 });
        i++;
        j++;
      } else if (i < n && (j >= m || lcs(i + 1, j) >= lcs(i, j + 1))) {
        // Na dúvida, o que saiu vem antes do que entrou (como no git).
        out.push({ kind: 'removed', text: midA[i]!, oldNo: start + i + 1 });
        i++;
      } else {
        out.push({ kind: 'added', text: midB[j]!, newNo: start + j + 1 });
        j++;
      }
    }
  }
  for (let k = 0; k < a.length - endA; k++) {
    out.push({ kind: 'same', text: a[endA + k]!, oldNo: endA + k + 1, newNo: endB + k + 1 });
  }
  return out;
}

export type DiffChunk = DiffLine | { kind: 'skip'; count: number };

/** Esconde trechos longos sem mudança, deixando `context` linhas em volta de cada mudança. */
export function withContext(lines: DiffLine[], context = 3): DiffChunk[] {
  const keep = lines.map(() => false);
  lines.forEach((line, i) => {
    if (line.kind === 'same') return;
    for (let k = Math.max(0, i - context); k <= Math.min(lines.length - 1, i + context); k++) keep[k] = true;
  });
  const out: DiffChunk[] = [];
  let skipped = 0;
  lines.forEach((line, i) => {
    if (keep[i]) {
      if (skipped) out.push({ kind: 'skip', count: skipped });
      skipped = 0;
      out.push(line);
    } else skipped++;
  });
  if (skipped) out.push({ kind: 'skip', count: skipped });
  return out;
}

export const diffCounts = (lines: DiffLine[]) => ({
  added: lines.filter((l) => l.kind === 'added').length,
  removed: lines.filter((l) => l.kind === 'removed').length,
});
