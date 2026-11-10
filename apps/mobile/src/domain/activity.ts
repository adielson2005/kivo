import { uuid } from '@/lib/id';

import type { Streak } from './streak';

export type ActivityType =
  | 'lesson_completed'
  | 'node_completed'
  | 'game_level_completed'
  | 'quick_challenge'
  | 'term_viewed'
  | 'profession_viewed';

export type Activity = {
  id: string;
  type: ActivityType;
  /** Id do item: aula, nó, `jogo:fase`, termo, profissão ou desafio. */
  refId: string;
  /** ISO 8601 */
  at: string;
  xp: number;
  gameId?: string;
  correct?: boolean;
  /** Fase de jogo: XP-base da fase, erros e (Relâmpago) total de perguntas — o servidor recalcula com eles. */
  baseXp?: number;
  mistakes?: number;
  total?: number;
};

export type ConceptStat = { correct: number; wrong: number; lastWrongAt: string | null };

export type GameLevelRecord = { xp: number; mistakes: number; at: string };

export type ProgressSnapshot = {
  xp: number;
  activities: Activity[];
  completedLessons: Record<string, string>;
  completedNodes: Record<string, string>;
  gameLevels: Record<string, Record<string, GameLevelRecord>>;
  concepts: Record<string, ConceptStat>;
  streak: Streak;
  achievements: Record<string, string>;
};

export type LibrarySnapshot = {
  savedProfessions: string[];
  favoriteLessons: string[];
  favoriteTerms: string[];
};

export const emptyProgress: ProgressSnapshot = {
  xp: 0,
  activities: [],
  completedLessons: {},
  completedNodes: {},
  gameLevels: {},
  concepts: {},
  streak: { count: 0, lastDay: null },
  achievements: {},
};

export function uniqueRefs(activities: Activity[], type: ActivityType, gameId?: string): number {
  const set = new Set<string>();
  for (const a of activities) {
    if (a.type !== type) continue;
    if (gameId && a.gameId !== gameId) continue;
    if (type === 'quick_challenge' && !a.correct) continue;
    set.add(a.refId);
  }
  return set.size;
}

export function countActivities(activities: Activity[], type: ActivityType, gameId?: string): number {
  return activities.filter(
    (a) =>
      a.type === type &&
      (!gameId || a.gameId === gameId) &&
      (type !== 'quick_challenge' || a.correct === true),
  ).length;
}

/** Id de uma atividade: UUID, o mesmo que vai para o servidor (envio idempotente). */
export function newId(): string {
  return uuid();
}
