import type { Term, TermCategory } from '@/content/dictionary';

/** Minúsculas, sem acentos e sem tons do pinyin ("Variável" → "variavel", "biànliàng" → "bianliang"). */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Busca instantânea do dicionário: nome, traduções (inclusive chinês e pinyin)
 * e definições. Resultados ordenados por relevância.
 */
export function searchTerms(all: Term[], query: string, category?: TermCategory | null): Term[] {
  const pool = category ? all.filter((t) => t.category === category) : all;
  const q = normalize(query);
  if (!q) return [...pool].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const scored: { term: Term; score: number }[] = [];
  for (const term of pool) {
    const name = normalize(term.name);
    const tr = term.translations;
    const translations = [tr.en, tr.es, tr.fr, tr.zh.pinyin].map(normalize);
    let score = 0;
    if (name === q) score = 100;
    else if (name.startsWith(q)) score = 80;
    else if (name.split(/[\s(]+/).some((w) => w.startsWith(q))) score = 70;
    else if (name.includes(q)) score = 60;
    else if (translations.some((t) => t.startsWith(q)) || tr.zh.hanzi.includes(query.trim())) score = 50;
    else if (translations.some((t) => t.includes(q))) score = 40;
    else if (normalize(term.simple).includes(q) || normalize(term.technical).includes(q)) score = 20;
    if (score > 0) scored.push({ term, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.term.name.localeCompare(b.term.name, 'pt-BR'))
    .map((s) => s.term);
}
