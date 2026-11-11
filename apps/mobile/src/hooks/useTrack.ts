import { useMemo } from 'react';

import { useContent } from '@/content/live';
import { allNodes, fundamentalsRoadmap, nextNode, nodeStatuses, roadmapProgress } from '@/content/roadmaps';
import { achievementProgress, nextAchievement } from '@/domain/achievements';
import { levelInfo } from '@/domain/levels';
import { recommend } from '@/domain/recommendation';
import { dayKey, visibleStreak } from '@/domain/streak';
import { useLibrary } from '@/store/library';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';

/** Trilha atual do aluno: roadmap de Fundamentos + profissão recomendada. */
export function useTrack() {
  const profile = useProfile();
  const completedNodes = useProgress((s) => s.completedNodes);
  // O estado dos nós depende do conteúdo de agora (aula retirada no painel volta a "em produção").
  const all = useContent();
  return useMemo(() => {
    const rec = recommend(profile);
    const roadmap = fundamentalsRoadmap;
    const start = rec.skipBasics ? rec.startNodeId : undefined;
    const statuses = nodeStatuses(roadmap, completedNodes, start);
    return {
      rec,
      roadmap,
      profession: all.professions.find((p) => p.id === rec.professionId),
      next: nextNode(roadmap, completedNodes, start),
      statuses,
      progress: roadmapProgress(roadmap, completedNodes),
      stage: roadmap.stages.find((s) => s.nodes.some((n) => statuses[n.id] === 'current')) ?? roadmap.stages[0],
      nodes: allNodes(roadmap),
      startAt: start,
    };
  }, [profile, completedNodes, all]);
}

/** Números do aluno para cabeçalhos e perfil. */
export function useStats() {
  const xp = useProgress((s) => s.xp);
  const streak = useProgress((s) => s.streak);
  const completedLessons = useProgress((s) => s.completedLessons);
  const gameLevels = useProgress((s) => s.gameLevels);
  const activities = useProgress((s) => s.activities);
  return useMemo(
    () => ({
      level: levelInfo(xp),
      xp,
      streak: visibleStreak(streak, dayKey(new Date())),
      lessons: Object.keys(completedLessons).length,
      gameLevels: Object.values(gameLevels).reduce((n, g) => n + Object.keys(g).length, 0),
      terms: new Set(activities.filter((a) => a.type === 'term_viewed').map((a) => a.refId)).size,
    }),
    [xp, streak, completedLessons, gameLevels, activities],
  );
}

export function useAchievementContext() {
  const progress = useProgress();
  const savedProfessions = useLibrary((s) => s.savedProfessions);
  const favoriteLessons = useLibrary((s) => s.favoriteLessons);
  const favoriteTerms = useLibrary((s) => s.favoriteTerms);
  return useMemo(
    () => ({
      progress: {
        xp: progress.xp,
        activities: progress.activities,
        completedLessons: progress.completedLessons,
        completedNodes: progress.completedNodes,
        gameLevels: progress.gameLevels,
        concepts: progress.concepts,
        streak: progress.streak,
        achievements: progress.achievements,
      },
      library: { savedProfessions, favoriteLessons, favoriteTerms },
    }),
    [progress, savedProfessions, favoriteLessons, favoriteTerms],
  );
}

export function useNextAchievement() {
  const ctx = useAchievementContext();
  return useMemo(() => {
    const a = nextAchievement(ctx);
    return a ? { achievement: a, progress: achievementProgress(a, ctx) } : null;
  }, [ctx]);
}
