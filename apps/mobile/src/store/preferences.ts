import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';
export type TermLanguage = 'en' | 'es' | 'fr' | 'zh';

type PreferencesState = {
  theme: ThemePreference;
  /** Reduz animações além da preferência do sistema. */
  reduceMotion: boolean;
  haptics: boolean;
  notifications: boolean;
  /** Ranking e elementos de competição (opcional, desligado para crianças). */
  competition: boolean;
  /** Idioma secundário para consultar termos técnicos. */
  termLanguage: TermLanguage;
  setTheme: (theme: ThemePreference) => void;
  set: (patch: Partial<Omit<PreferencesState, 'set' | 'setTheme'>>) => void;
};

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      reduceMotion: false,
      haptics: true,
      notifications: false,
      competition: true,
      termLanguage: 'en',
      setTheme: (theme) => set({ theme }),
      set: (patch) => set(patch),
    }),
    { name: 'kivo.preferences', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
