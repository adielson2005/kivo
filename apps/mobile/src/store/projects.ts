import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

type ProjectsState = {
  /** Projeto concluído → quando (ISO). */
  done: Record<string, string>;
  toggle: (id: string, now?: Date) => void;
  reset: () => void;
};

export const useProjects = create<ProjectsState>()(
  persist(
    (set) => ({
      done: {},
      toggle: (id, now = new Date()) =>
        set((s) => {
          const done = { ...s.done };
          if (done[id]) delete done[id];
          else done[id] = now.toISOString();
          return { done };
        }),
      reset: () => set({ done: {} }),
    }),
    { name: 'kivo.projects', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
