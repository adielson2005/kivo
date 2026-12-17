import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';
export type TermLanguage = 'en' | 'es' | 'fr' | 'zh';
/** Tamanho do texto de estudo (aulas, provas e jogos). */
export type ReadingScale = 1 | 1.15 | 1.3;
/** Velocidade da leitura em voz alta (multiplica a velocidade de cada idioma). */
export type VoiceSpeed = 0.85 | 1 | 1.15;

type PreferencesState = {
  theme: ThemePreference;
  /** Reduz animações além da preferência do sistema. */
  reduceMotion: boolean;
  haptics: boolean;
  /** Barulhinho ao passar de fase nos jogos. */
  sounds: boolean;
  notifications: boolean;
  /** Ranking e elementos de competição (opcional, desligado para crianças). */
  competition: boolean;
  /** Idioma secundário para consultar termos técnicos. */
  termLanguage: TermLanguage;
  /** Texto maior nas aulas, provas e jogos. */
  readingScale: ReadingScale;
  /** Leitura facilitada: mais espaço entre letras e linhas (ajuda na dislexia). */
  easyReading: boolean;
  voiceSpeed: VoiceSpeed;
  /** Modo baixo consumo: a voz usa o aparelho (sem baixar áudio) e o app não acorda a voz do servidor. */
  dataSaver: boolean;
  setTheme: (theme: ThemePreference) => void;
  set: (patch: Partial<Omit<PreferencesState, 'set' | 'setTheme'>>) => void;
};

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      reduceMotion: false,
      haptics: true,
      sounds: true,
      notifications: false,
      competition: true,
      termLanguage: 'en',
      readingScale: 1,
      easyReading: false,
      voiceSpeed: 1,
      dataSaver: false,
      setTheme: (theme) => set({ theme }),
      set: (patch) => set(patch),
    }),
    { name: 'kivo.preferences', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
