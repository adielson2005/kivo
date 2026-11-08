import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

const HISTORY_LIMIT = 30;

export type SavedKind = 'profession' | 'roadmap' | 'lesson' | 'term';

type LibraryState = {
  savedProfessions: string[];
  favoriteLessons: string[];
  favoriteTerms: string[];
  /** Termos consultados, do mais recente para o mais antigo. */
  termHistory: string[];
  toggle: (kind: Exclude<SavedKind, 'roadmap'>, id: string) => boolean;
  pushTermHistory: (id: string) => void;
  clearTermHistory: () => void;
  reset: () => void;
};

const listFor = {
  profession: 'savedProfessions',
  lesson: 'favoriteLessons',
  term: 'favoriteTerms',
} as const;

const initial = {
  savedProfessions: [] as string[],
  favoriteLessons: [] as string[],
  favoriteTerms: [] as string[],
  termHistory: [] as string[],
};

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      ...initial,
      /** Alterna o item e devolve `true` se ele ficou salvo. */
      toggle: (kind, id) => {
        const key = listFor[kind];
        const list = get()[key];
        const saved = !list.includes(id);
        set({ [key]: saved ? [id, ...list] : list.filter((x) => x !== id) } as Pick<
          LibraryState,
          typeof key
        >);
        return saved;
      },
      pushTermHistory: (id) =>
        set((s) => ({
          termHistory: [id, ...s.termHistory.filter((x) => x !== id)].slice(0, HISTORY_LIMIT),
        })),
      clearTermHistory: () => set({ termHistory: [] }),
      reset: () => set(initial),
    }),
    { name: 'kivo.library', storage: persistStorage, version: STORAGE_VERSION },
  ),
);

export function useIsSaved(kind: Exclude<SavedKind, 'roadmap'>, id: string) {
  return useLibrary((s) => s[listFor[kind]].includes(id));
}
