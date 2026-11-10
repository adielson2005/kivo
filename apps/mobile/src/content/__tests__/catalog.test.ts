import { buildCatalog } from '../catalog';

type Fs = { readFileSync(path: string, encoding: 'utf8'): string; writeFileSync(path: string, data: string): void };
type PathModule = { resolve(...parts: string[]): string };

const fs = jest.requireActual<Fs>('fs');
const path = jest.requireActual<PathModule>('path');

// O Jest roda dentro de apps/mobile; o catálogo do servidor fica em services/api.
const FILE = path.resolve('..', '..', 'services', 'api', 'src', 'kivo_api', 'catalog.json');
const serialized = () => `${JSON.stringify(buildCatalog(), null, 2)}\n`;

describe('catálogo do servidor', () => {
  it('cada item tem um id único por tipo, no formato aceito pela API', () => {
    const items = buildCatalog();
    const keys = items.map((i) => `${i.kind}:${i.ref}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const i of items) {
      expect(i.ref).toMatch(/^[a-z0-9][a-z0-9_-]*(:[a-z0-9][a-z0-9_-]*)?$/);
      expect(i.title.length).toBeGreaterThan(0);
    }
  });

  it('services/api/src/kivo_api/catalog.json está igual ao conteúdo do app', () => {
    // Depois de mudar o conteúdo do app: UPDATE_CATALOG=1 jest catalog (gera o arquivo de novo).
    if (process.env.UPDATE_CATALOG) fs.writeFileSync(FILE, serialized());
    const committed = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
    expect(committed).toBe(serialized());
  });
});
