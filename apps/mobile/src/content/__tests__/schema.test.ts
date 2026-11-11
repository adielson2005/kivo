import { buildCatalog } from '../catalog';
import { contentProblems } from '../schema';

type Fs = { readFileSync(path: string, encoding: 'utf8'): string };
type PathModule = { resolve(...parts: string[]): string };

const fs = jest.requireActual<Fs>('fs');
const path = jest.requireActual<PathModule>('path');

/**
 * Os mesmos casos rodam na API (services/api/tests/test_content_schema.py): um item do
 * conteúdo de verdade, com uma mudança, e o campo que as regras devem apontar.
 */
type Case = { name: string; path: (string | number)[]; value?: unknown; remove?: boolean; error?: string };
type Group = { kind: string; ref: string; cases: Case[] };

// O Jest roda dentro de apps/mobile.
const CASES_FILE = path.resolve('..', '..', 'services', 'api', 'tests', 'content_cases.json');
const groups = JSON.parse(fs.readFileSync(CASES_FILE, 'utf8')) as Group[];

const catalog = buildCatalog();
const find = (kind: string, ref: string) => catalog.find((item) => item.kind === kind && item.ref === ref);

/** Cópia do item com um campo trocado ou removido. */
function changed(data: unknown, change: Case): unknown {
  const copy = JSON.parse(JSON.stringify(data)) as unknown;
  const keys = [...change.path];
  const last = keys.pop()!;
  let target = copy as Record<string | number, unknown>;
  for (const key of keys) target = target[key] as Record<string | number, unknown>;
  if (!change.remove) target[last] = change.value;
  else if (Array.isArray(target)) target.splice(last as number, 1);
  else delete target[last];
  return copy;
}

describe('formato do conteúdo', () => {
  it('todo o conteúdo que vem com o app passa nas regras', () => {
    const problems = catalog
      .map((item) => ({ item: `${item.kind}:${item.ref}`, problems: contentProblems(item.kind, item.ref, item.data) }))
      .filter((entry) => entry.problems.length > 0);
    expect(problems).toEqual([]);
  });

  it('tipo desconhecido, dados que não são objeto e fase de jogo sem jogo são recusados', () => {
    expect(contentProblems('video', 'x', {})).toEqual(['kind']);
    expect(contentProblems('term', 'x', [])).toEqual(['data']);
    expect(contentProblems('term', 'x', null)).toEqual(['data']);
    expect(contentProblems('game_level', 'xadrez:1', { title: 'Fase', xp: 10 })).toEqual(['ref']);
    expect(contentProblems('game_level', 'memory', { title: 'Fase', xp: 10 })).toEqual(['ref']);
  });

  describe.each(groups)('$kind $ref', ({ kind, ref, cases }) => {
    const base = find(kind, ref);

    it('o item usado como base existe no conteúdo do app', () => {
      expect(base).toBeDefined();
    });

    it.each(cases)('$name', (change) => {
      const problems = contentProblems(kind, ref, changed(base!.data, change));
      if (change.error) expect(problems).toContain(change.error);
      else expect(problems).toEqual([]);
    });
  });
});
