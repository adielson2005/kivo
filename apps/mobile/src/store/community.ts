import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

/** Meta semanal de XP do grupo (o quanto a turma quer somar junto). */
export type MutiraoGoal = 1000 | 2500 | 5000 | 10000;

export type Mutirao = {
  /** Nome do mutirão (comunidade, turma, grupo de amigos). */
  name: string;
  /** Meta semanal de XP do grupo. */
  weeklyGoalXp: MutiraoGoal;
  /** Quando entrou (ISO). */
  since: string;
};

type CommunityState = {
  mutirao: Mutirao | null;
  join: (name: string, weeklyGoalXp: MutiraoGoal, now?: Date) => void;
  leave: () => void;
};

export const useCommunity = create<CommunityState>()(
  persist(
    (set) => ({
      mutirao: null,
      join: (name, weeklyGoalXp, now = new Date()) =>
        set({ mutirao: { name: name.trim().slice(0, 40), weeklyGoalXp, since: now.toISOString() } }),
      leave: () => set({ mutirao: null }),
    }),
    { name: 'kivo.community', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
