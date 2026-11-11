import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { applyCatalog, type CatalogItem, type CatalogRef, isCatalogRef, type ServerCatalog } from '@/content/live';

import { persistStorage, STORAGE_VERSION } from './storage';

/**
 * O catálogo do servidor guardado neste aparelho, para o app abrir sem internet já com o
 * que foi publicado no painel. Guarda só a diferença para o conteúdo instalado: itens
 * novos ou editados, e o que saiu do ar.
 */
type CatalogState = {
  /** Versão do catálogo do servidor que este aparelho já tem (null: nunca baixou). */
  version: string | null;
  /** Marca do conteúdo instalado com que a diferença foi calculada (muda quando o app é atualizado). */
  bundle: string | null;
  items: CatalogItem[];
  withdrawn: CatalogRef[];
  /** Última vez que o servidor respondeu (com ou sem novidade). */
  checkedAt: string | null;
  save: (version: string, bundle: string, catalog: ServerCatalog, at: Date) => void;
  touch: (at: Date) => void;
  reset: () => void;
};

const initial = { version: null, bundle: null, items: [], withdrawn: [], checkedAt: null };

export const useCatalog = create<CatalogState>()(
  persist(
    (set) => ({
      ...initial,
      save: (version, bundle, catalog, at) =>
        set({ version, bundle, items: catalog.items, withdrawn: catalog.withdrawn, checkedAt: at.toISOString() }),
      touch: (at) => set({ checkedAt: at.toISOString() }),
      reset: () => set(initial),
    }),
    {
      name: 'kivo.catalog',
      storage: persistStorage,
      version: STORAGE_VERSION,
      partialize: (s) => ({
        version: s.version,
        bundle: s.bundle,
        items: s.items,
        withdrawn: s.withdrawn,
        checkedAt: s.checkedAt,
      }),
      // Ao abrir o app: o que estava guardado já vale, antes de qualquer tela aparecer.
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // O que estava guardado pode ser de outra versão do app: só entra o que tem cara de catálogo.
        const items = Array.isArray(state.items) ? state.items.filter(isCatalogRef) : [];
        const withdrawn = Array.isArray(state.withdrawn) ? state.withdrawn.filter(isCatalogRef) : [];
        if (items.length > 0 || withdrawn.length > 0) applyCatalog({ items, withdrawn });
      },
    },
  ),
);
