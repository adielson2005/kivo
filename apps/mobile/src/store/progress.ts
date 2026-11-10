import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  type Activity,
  type ActivityType,
  emptyProgress,
  newId,
  type ProgressSnapshot,
} from '@/domain/activity';
import { dayKey, nextStreak } from '@/domain/streak';

import { persistStorage, STORAGE_VERSION } from './storage';

const ACTIVITY_LIMIT = 400;

export type ActivityInput = {
  type: ActivityType;
  refId: string;
  xp: number;
  gameId?: string;
  correct?: boolean;
  baseXp?: number;
  mistakes?: number;
  total?: number;
};

type ProgressState = ProgressSnapshot & {
  claimedMissions: Record<string, string>;
  /** Índice do próximo desafio rápido exibido no Início. */
  quickIndex: number;
  /** Registra uma atividade. `id`: o mesmo do evento no servidor (ao restaurar o histórico). */
  log: (input: ActivityInput, now?: Date, id?: string) => Activity;
  addXp: (xp: number) => void;
  markLesson: (lessonId: string, now?: Date) => void;
  markNode: (nodeId: string, now?: Date) => void;
  markGameLevel: (gameId: string, levelId: string, xp: number, mistakes: number, now?: Date) => void;
  answer: (conceptId: string, correct: boolean, now?: Date) => void;
  unlock: (achievementIds: string[], now?: Date) => void;
  claimMission: (key: string, now?: Date) => void;
  advanceQuick: () => void;
  reset: () => void;
};

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      ...emptyProgress,
      claimedMissions: {},
      quickIndex: 0,

      log: (input, now = new Date(), id = newId()) => {
        const activity: Activity = { id, at: now.toISOString(), ...input };
        set((s) => ({
          xp: s.xp + Math.max(0, input.xp),
          activities: [activity, ...s.activities].slice(0, ACTIVITY_LIMIT),
          streak: nextStreak(s.streak, dayKey(now)),
        }));
        return activity;
      },

      addXp: (xp) => set((s) => ({ xp: s.xp + Math.max(0, xp) })),

      markLesson: (lessonId, now = new Date()) =>
        set((s) => ({
          completedLessons: { ...s.completedLessons, [lessonId]: s.completedLessons[lessonId] ?? now.toISOString() },
        })),

      markNode: (nodeId, now = new Date()) =>
        set((s) => ({
          completedNodes: { ...s.completedNodes, [nodeId]: s.completedNodes[nodeId] ?? now.toISOString() },
        })),

      markGameLevel: (gameId, levelId, xp, mistakes, now = new Date()) =>
        set((s) => {
          const prev = s.gameLevels[gameId]?.[levelId];
          // Guarda o melhor resultado demonstrado.
          const best = !prev || xp > prev.xp ? { xp, mistakes, at: now.toISOString() } : prev;
          return { gameLevels: { ...s.gameLevels, [gameId]: { ...s.gameLevels[gameId], [levelId]: best } } };
        }),

      answer: (conceptId, correct, now = new Date()) =>
        set((s) => {
          const prev = s.concepts[conceptId] ?? { correct: 0, wrong: 0, lastWrongAt: null };
          const next = correct
            ? { ...prev, correct: prev.correct + 1 }
            : { ...prev, wrong: prev.wrong + 1, lastWrongAt: now.toISOString() };
          return { concepts: { ...s.concepts, [conceptId]: next } };
        }),

      unlock: (ids, now = new Date()) =>
        set((s) => {
          const next = { ...s.achievements };
          for (const id of ids) next[id] = next[id] ?? now.toISOString();
          return { achievements: next };
        }),

      claimMission: (key, now = new Date()) =>
        set((s) => ({ claimedMissions: { ...s.claimedMissions, [key]: now.toISOString() } })),

      advanceQuick: () => set((s) => ({ quickIndex: s.quickIndex + 1 })),

      reset: () => set({ ...emptyProgress, claimedMissions: {}, quickIndex: 0 }),
    }),
    { name: 'kivo.progress', storage: persistStorage, version: STORAGE_VERSION },
  ),
);

export function snapshot(): ProgressSnapshot {
  const s = useProgress.getState();
  return {
    xp: s.xp,
    activities: s.activities,
    completedLessons: s.completedLessons,
    completedNodes: s.completedNodes,
    gameLevels: s.gameLevels,
    concepts: s.concepts,
    streak: s.streak,
    achievements: s.achievements,
  };
}
