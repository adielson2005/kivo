import { buildCatalog } from '@/content/catalog';
import { applyCatalog, bundled, bundleFingerprint, content, termById } from '@/content/live';
import { useCatalog } from '@/store/catalog';
import { createFakeApi, type FakeApi } from '@/testing/fakeApi';

import { syncCatalog } from '../catalog';
import { setApiUrl } from '../config';

const realFetch = globalThis.fetch;
const installed = buildCatalog().map(({ kind, ref, data }) => ({ kind, ref, data }));
const term = (ref: string) => installed.find((i) => i.kind === 'term' && i.ref === ref)!;
const withChanges = (ref: string, changes: Record<string, unknown>) => {
  const item = term(ref);
  return { ...item, data: { ...(item.data as Record<string, unknown>), ...changes } };
};

/** O que o painel publicou: um termo editado, um novo e um retirado. */
const EDITED = withChanges('variavel', { simple: 'Uma caixa com nome.' });
const NEW = { ...withChanges('api', { name: 'Webhook' }), ref: 'webhook' };
NEW.data = { ...(NEW.data as Record<string, unknown>), id: 'webhook' };
const WITHDRAWN = [{ kind: 'term', ref: 'bug' }];

let api: FakeApi;

beforeEach(() => {
  api = createFakeApi();
  globalThis.fetch = api.handle;
  setApiUrl('http://api.test');
  useCatalog.getState().reset();
  applyCatalog(null);
});

afterEach(() => {
  globalThis.fetch = realFetch;
  setApiUrl(null);
  applyCatalog(null);
});

describe('catálogo do servidor', () => {
  it('sem API configurada, o app usa só o conteúdo instalado e não chama ninguém', async () => {
    setApiUrl(null);
    expect(await syncCatalog()).toBe('off');
    expect(api.calls).toEqual([]);
    expect(content()).toBe(bundled);
  });

  it('servidor com o mesmo conteúdo do app: nada muda e nada é guardado além da versão', async () => {
    api.publish('v1', installed);
    expect(await syncCatalog()).toBe('updated');
    expect(content()).toEqual(bundled);
    expect(useCatalog.getState()).toMatchObject({ version: 'v1', items: [], withdrawn: [], bundle: bundleFingerprint() });

    // Da segunda vez o app manda a versão que tem, e o servidor não manda o catálogo de novo.
    expect(await syncCatalog()).toBe('same');
    expect(useCatalog.getState().checkedAt).not.toBeNull();
  });

  it('o que foi publicado no painel aparece no app, e só a diferença fica guardada', async () => {
    api.publish('v2', [...installed.filter((i) => i.ref !== 'variavel' && i.ref !== 'bug'), EDITED, NEW], WITHDRAWN);
    expect(await syncCatalog()).toBe('updated');

    expect(termById('variavel')?.simple).toBe('Uma caixa com nome.');
    expect(termById('webhook')?.name).toBe('Webhook');
    expect(termById('bug')).toBeUndefined();
    expect(termById('algoritmo')).toBe(bundled.terms.find((t) => t.id === 'algoritmo'));

    const stored = useCatalog.getState();
    expect(stored.items.map((i) => i.ref).sort()).toEqual(['variavel', 'webhook']);
    expect(stored.withdrawn).toEqual(WITHDRAWN);
  });

  it('item publicado fora do formato não entra: fica o que veio com o app', async () => {
    api.publish('v3', [withChanges('variavel', { name: '' }), { kind: 'term', ref: 'quebrado', data: { name: 'Só o nome' } }]);
    expect(await syncCatalog()).toBe('updated');
    expect(content()).toEqual(bundled);
    expect(useCatalog.getState().items).toEqual([]);
  });

  it('sem conexão, vale o que já estava guardado', async () => {
    api.publish('v2', [EDITED]);
    await syncCatalog();
    api.setOnline(false);
    api.publish('v9', []);
    expect(await syncCatalog()).toBe('offline');
    expect(termById('variavel')?.simple).toBe('Uma caixa com nome.');
    expect(useCatalog.getState().version).toBe('v2');
  });

  it('resposta que não parece o catálogo é ignorada', async () => {
    globalThis.fetch = (async () => ({ status: 200, ok: true, json: async () => ({ items: 'tudo' }) })) as unknown as typeof fetch;
    expect(await syncCatalog()).toBe('offline');
    expect(content()).toBe(bundled);
    expect(useCatalog.getState().version).toBeNull();
  });

  it('ao reabrir o app sem internet, o que foi publicado já está lá', async () => {
    api.publish('v2', [EDITED, NEW], WITHDRAWN);
    await syncCatalog();

    // Outro processo: o conteúdo começa como o instalado, e a store carrega do armazenamento.
    applyCatalog(null);
    api.setOnline(false);
    await useCatalog.persist.rehydrate();

    expect(termById('variavel')?.simple).toBe('Uma caixa com nome.');
    expect(termById('webhook')).toBeDefined();
    expect(termById('bug')).toBeUndefined();
  });

  it('app atualizado com outro conteúdo: baixa o catálogo inteiro de novo, mesmo com a versão igual', async () => {
    api.publish('v2', [EDITED]);
    await syncCatalog();
    expect(await syncCatalog()).toBe('same');

    // A diferença guardada foi calculada com o conteúdo de uma versão anterior do app.
    useCatalog.setState({ bundle: 'conteudo-antigo' });
    expect(await syncCatalog()).toBe('updated');
    expect(useCatalog.getState().bundle).toBe(bundleFingerprint());
  });

  it('duas conferências ao mesmo tempo viram uma só', async () => {
    api.publish('v2', [EDITED]);
    const [a, b] = await Promise.all([syncCatalog(), syncCatalog()]);
    expect([a, b]).toEqual(['updated', 'updated']);
    expect(api.calls.filter((c) => c.path === '/api/v1/content/catalog')).toHaveLength(1);
  });
});
