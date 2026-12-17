import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { type CardState, type Grade, schedule } from '@/domain/flashcards';

import { persistStorage, STORAGE_VERSION } from './storage';

type FlashcardsState = {
  /** Estado de revisão por carta (id do termo → caixa, data de revisão, etc.). */
  states: Record<string, CardState>;
  /** Registra uma revisão e reagenda a carta. */
  review: (cardId: string, grade: Grade, now?: Date) => void;
  reset: () => void;
};

export const useFlashcards = create<FlashcardsState>()(
  persist(
    (set) => ({
      states: {},
      review: (cardId, grade, now = new Date()) =>
        set((s) => ({ states: { ...s.states, [cardId]: schedule(s.states[cardId], grade, now) } })),
      reset: () => set({ states: {} }),
    }),
    { name: 'kivo.flashcards', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
