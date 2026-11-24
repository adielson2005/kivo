import { act, renderHook } from '@testing-library/react-native';

import { buildCatalog } from '../catalog';
import {
  applyCatalog,
  bundled,
  bundleFingerprint,
  type CatalogItem,
  content,
  lessonById,
  mergeCatalog,
  professionById,
  termById,
  trimCatalog,
  useContent,
} from '../live';
import { allNodes, fundamentalsRoadmap, hrefForNode, nodesCompletedByGame, nodeStatuses } from '../roadmaps';
import type { ContentKind } from '../schema';

const installed = buildCatalog();

/** Um item do conteúdo instalado, como o servidor mandaria. */
function original(kind: ContentKind, ref: string): CatalogItem & { data: Record<string, unknown> } {
  const item = installed.find((i) => i.kind === kind && i.ref === ref)!;
  return { kind, ref, data: JSON.parse(JSON.stringify(item.data)) as Record<string, unknown> };
}

/** O mesmo item, editado no painel. */
const edited = (kind: ContentKind, ref: string, changes: Record<string, unknown>) => {
  const item = original(kind, ref);
  return { ...item, data: { ...item.data, ...changes } };
};

/** Um item novo, criado no painel a partir de outro (sem o id dentro dos dados). */
function created(kind: ContentKind, from: string, ref: string, changes: Record<string, unknown> = {}): CatalogItem {
  const { id: _id, ...data } = original(kind, from).data;
  return { kind, ref, data: { ...data, ...changes } };
}

const merge = (items: CatalogItem[], withdrawn: { kind: ContentKind; ref: string }[] = []) =>
  mergeCatalog(bundled, { items, withdrawn });

afterEach(() => applyCatalog(null));

describe('conteúdo vivo', () => {
  it('sem catálogo do servidor, vale o que veio com o app', () => {
    expect(content()).toBe(bundled);
    expect(merge([])).toEqual(bundled);
    // O servidor com o mesmo conteúdo do app não muda nada.
    expect(merge(installed.map((i) => original(i.kind, i.ref)))).toEqual(bundled);
  });

  it('item editado no painel substitui o do app, no mesmo lugar', () => {
    const merged = merge([edited('term', 'variavel', { simple: 'Uma caixa com nome.' })]);
    const at = bundled.terms.findIndex((t) => t.id === 'variavel');
    expect(merged.terms[at]).toMatchObject({ id: 'variavel', name: 'Variável', simple: 'Uma caixa com nome.' });
    expect(merged.terms).toHaveLength(bundled.terms.length);
    expect(merged.terms[0]).toBe(bundled.terms[0]);
  });

  it('item novo entra no fim da lista, com o id do catálogo', () => {
    const merged = merge([
      created('term', 'api', 'webhook', { name: 'Webhook' }),
      created('lesson', 'variaveis', 'recursao', { title: 'Recursão' }),
      created('assessment', 'prova-variaveis', 'prova-recursao', { title: 'Prova: Recursão' }),
      created('game_level', 'memory:computador', 'memory:satelites', { title: 'Satélites' }),
      created('quick_challenge', 'q-ordem', 'q-nova'),
      created('profession', 'backend', 'devrel', { name: 'DevRel' }),
    ]);
    expect(merged.terms.at(-1)).toMatchObject({ id: 'webhook', name: 'Webhook' });
    expect(merged.lessons.slice(-2).map((l) => [l.id, l.kind])).toEqual([
      ['recursao', 'lesson'],
      ['prova-recursao', 'assessment'],
    ]);
    expect(merged.levels.memory.at(-1)).toMatchObject({ id: 'satelites', title: 'Satélites' });
    expect(merged.levels.memory).toHaveLength(bundled.levels.memory.length + 1);
    expect(merged.quickChallenges.at(-1)?.id).toBe('q-nova');
    expect(merged.professions.at(-1)).toMatchObject({ id: 'devrel', name: 'DevRel' });
  });

  it('o que saiu do ar some; o que o servidor nem conhece continua como veio', () => {
    const merged = merge([], [
      { kind: 'term', ref: 'api' },
      { kind: 'assessment', ref: 'prova-variaveis' },
      { kind: 'game_level', ref: 'bug-hunt:dois-pontos' },
    ]);
    expect(merged.terms.some((t) => t.id === 'api')).toBe(false);
    expect(merged.terms).toHaveLength(bundled.terms.length - 1);
    expect(merged.lessons.some((l) => l.id === 'prova-variaveis')).toBe(false);
    expect(merged.levels['bug-hunt'].some((l) => l.id === 'dois-pontos')).toBe(false);
    // Nada mais mudou.
    expect(merged.professions).toEqual(bundled.professions);
    expect(merged.levels.algorithm).toEqual(bundled.levels.algorithm);
  });

  it('retirar uma aula não tira a prova de mesmo id (e vice-versa): o tipo conta', () => {
    const merged = merge([], [{ kind: 'lesson', ref: 'prova-variaveis' }]);
    expect(merged.lessons.some((l) => l.id === 'prova-variaveis')).toBe(true);
  });

  it('item fora do formato é ignorado: fica o que veio com o app', () => {
    const merged = merge([
      edited('term', 'variavel', { name: '' }),
      edited('lesson', 'algoritmos', { steps: [] }),
      created('term', 'api', 'quebrado', { translations: 'nenhuma' }),
      { kind: 'game_level', ref: 'xadrez:1', data: { title: 'Fase', xp: 10 } },
    ]);
    expect(merged).toEqual(bundled);
  });

  it('um jogo nunca fica sem fases, e o desafio rápido nunca fica sem pergunta', () => {
    const merged = merge([], [
      ...bundled.levels.memory.map((l) => ({ kind: 'game_level' as const, ref: `memory:${l.id}` })),
      ...bundled.quickChallenges.map((q) => ({ kind: 'quick_challenge' as const, ref: q.id })),
    ]);
    expect(merged.levels.memory).toEqual(bundled.levels.memory);
    expect(merged.quickChallenges).toEqual(bundled.quickChallenges);
  });

  it('aplicar o catálogo muda o que as buscas por id devolvem — e voltar ao instalado desfaz', () => {
    applyCatalog({
      items: [edited('profession', 'backend', { name: 'Backend (novo nome)' }), created('lesson', 'variaveis', 'recursao')],
      withdrawn: [{ kind: 'term', ref: 'api' }],
    });
    expect(professionById('backend')?.name).toBe('Backend (novo nome)');
    expect(lessonById('recursao')?.id).toBe('recursao');
    expect(termById('api')).toBeUndefined();

    applyCatalog(null);
    expect(content()).toBe(bundled);
    expect(termById('api')).toBeDefined();
  });

  it('a tela que usa useContent é avisada quando o catálogo muda', async () => {
    const { result } = await renderHook(() => useContent());
    expect(result.current).toBe(bundled);
    await act(async () => applyCatalog({ items: [created('term', 'api', 'webhook', { name: 'Webhook' })], withdrawn: [] }));
    expect(result.current.terms.at(-1)?.name).toBe('Webhook');
  });
});

describe('o que fica guardado no aparelho', () => {
  it('catálogo igual ao instalado não ocupa nada — mesmo com as chaves em outra ordem', () => {
    const reordered = installed.map((i) => {
      const item = original(i.kind, i.ref);
      return { ...item, data: Object.fromEntries(Object.entries(item.data).reverse()) };
    });
    expect(trimCatalog({ items: reordered, withdrawn: [] })).toEqual({ items: [], withdrawn: [] });
  });

  it('guarda só o que é novo ou diferente, no formato certo, e o que saiu do ar', () => {
    const changed = edited('term', 'variavel', { simple: 'Uma caixa com nome.' });
    const fresh = created('term', 'api', 'webhook', { name: 'Webhook' });
    const trimmed = trimCatalog({
      items: [original('term', 'algoritmo'), changed, fresh, edited('term', 'api', { name: '' })],
      withdrawn: [{ kind: 'term', ref: 'bug' }],
    });
    expect(trimmed.items).toEqual([changed, fresh]);
    expect(trimmed.withdrawn).toEqual([{ kind: 'term', ref: 'bug' }]);
  });

  it('a marca do conteúdo instalado é sempre a mesma para o mesmo conteúdo', () => {
    expect(bundleFingerprint()).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
    expect(bundleFingerprint()).toBe(bundleFingerprint());
  });
});

describe('trilha com conteúdo retirado no painel', () => {
  const node = (id: string) => allNodes(fundamentalsRoadmap).find((n) => n.id === id)!;

  it('aula retirada: a etapa volta a "em produção" e não abre nada', () => {
    expect(nodeStatuses(fundamentalsRoadmap, {})['f-algoritmos']).toBe('current');
    applyCatalog({ items: [], withdrawn: [{ kind: 'lesson', ref: 'algoritmos' }] });
    expect(nodeStatuses(fundamentalsRoadmap, {})['f-algoritmos']).toBe('soon');
    expect(hrefForNode(node('f-algoritmos'))).toBeNull();
  });

  it('fase retirada: a etapa do jogo segue com as fases que sobraram', () => {
    applyCatalog({ items: [], withdrawn: [{ kind: 'game_level', ref: 'algorithm:cafe' }] });
    expect(hrefForNode(node('f-sequencia'))).toEqual({ pathname: '/game/algorithm', params: { level: 'planta' } });
    expect(nodesCompletedByGame('algorithm', ['planta']).map((n) => n.id)).toContain('f-sequencia');

    // Sem nenhuma das fases da etapa, ela volta a "em produção".
    applyCatalog({
      items: [],
      withdrawn: [
        { kind: 'game_level', ref: 'algorithm:cafe' },
        { kind: 'game_level', ref: 'algorithm:planta' },
      ],
    });
    expect(nodeStatuses(fundamentalsRoadmap, {})['f-sequencia']).toBe('soon');
    expect(nodesCompletedByGame('algorithm', ['cafe', 'planta']).map((n) => n.id)).not.toContain('f-sequencia');
  });
});
