import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

type VideosState = {
  /** Videoaulas assistidas até o fim → quando (ISO). Fica só no aparelho. */
  watched: Record<string, string>;
  markWatched: (id: string) => void;
  reset: () => void;
};

export const useVideos = create<VideosState>()(
  persist(
    (set) => ({
      watched: {},
      markWatched: (id) => set((s) => ({ watched: { ...s.watched, [id]: new Date().toISOString() } })),
      reset: () => set({ watched: {} }),
    }),
    { name: 'kivo.videos', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
