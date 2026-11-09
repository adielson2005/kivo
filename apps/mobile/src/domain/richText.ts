import { termById } from '@/content/dictionary';

export type Segment = { text: string; termId?: string; code?: boolean; strong?: boolean };

const MARKUP = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]|`([^`]+)`|\*\*([^*]+)\*\*/g;

/**
 * Marcação leve do conteúdo:
 *  - `[[id]]` / `[[id|texto]]` → termo do dicionário (tocável)
 *  - `` `código` `` → código inline (fonte mono, sem ligaduras)
 *  - `**destaque**` → palavra-chave em negrito (ajuda a achar o essencial)
 */
export function parseTerms(source: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of source.matchAll(MARKUP)) {
    const index = m.index ?? 0;
    if (index > last) out.push({ text: source.slice(last, index) });
    if (m[3] !== undefined) {
      out.push({ text: m[3], code: true });
    } else if (m[4] !== undefined) {
      out.push({ text: m[4], strong: true });
    } else {
      const term = termById(m[1]);
      out.push({ text: m[2] ?? term?.name.toLowerCase() ?? m[1], termId: term ? m[1] : undefined });
    }
    last = index + m[0].length;
  }
  if (last < source.length) out.push({ text: source.slice(last) });
  return out;
}

/** Texto sem marcação (para leitores de tela e buscas). */
export function plainText(source: string): string {
  return parseTerms(source)
    .map((s) => s.text)
    .join('');
}
