/**
 * Serviço de progresso e recompensas do protótipo.
 *
 * Toda ação de aprendizagem da interface passa por aqui. Hoje calcula
 * localmente; na Fase 5 este módulo passa a chamar a API (`/api/v1/progress`)
 * e o backend vira a fonte de verdade de XP, missões e conquistas.
 * A interface não precisa mudar: ela só conhece estas funções.
 */
import type { GameId } from '@/content/games';
import { nodesCompletedByGame, nodesForLesson } from '@/content/roadmaps';
import { newlyUnlocked } from '@/domain/achievements';
import { levelInfo, XP_RULES } from '@/domain/levels';
import { missionProgress, missions, periodStart } from '@/domain/missions';
import { dayKey } from '@/domain/streak';
import { useLibrary } from '@/store/library';
import { snapshot, useProgress } from '@/store/progress';
import { useToasts } from '@/store/toasts';

const REPLAY_LESSON_XP = 5;

function missionKey(id: string, period: 'daily' | 'weekly' | 'track', now: Date) {
  const start = periodStart(period, now);
  return `${id}:${start ? dayKey(new Date(start)) : 'once'}`;
}

/** Verifica nível, missões e conquistas depois de cada ação. */
function settle(levelBefore: number, now: Date) {
  const progress = useProgress.getState();
  const { push } = useToasts.getState();

  for (const m of missions) {
    const key = missionKey(m.id, m.period, now);
    if (progress.claimedMissions[key]) continue;
    if (missionProgress(m, useProgress.getState().activities, now).done) {
      progress.claimMission(key, now);
      progress.addXp(m.rewardXp);
      push({ kind: 'mission', title: 'Missão concluída', body: `${m.title} · +${m.rewardXp} XP` });
    }
  }

  const lib = useLibrary.getState();
  const unlocked = newlyUnlocked({
    progress: snapshot(),
    library: {
      savedProfessions: lib.savedProfessions,
      favoriteLessons: lib.favoriteLessons,
      favoriteTerms: lib.favoriteTerms,
    },
  });
  if (unlocked.length > 0) {
    progress.unlock(unlocked.map((a) => a.id), now);
    for (const a of unlocked) {
      push({
        kind: 'achievement',
        title: a.title,
        body: a.description,
        shape: a.shape,
        glyph: a.glyph,
        category: a.category,
      });
    }
  }

  const levelAfter = levelInfo(useProgress.getState().xp).level;
  if (levelAfter > levelBefore) {
    push({ kind: 'level', title: `Nível ${levelAfter}`, body: 'Seu conhecimento demonstrado subiu de nível.' });
  }
}

function currentLevel() {
  return levelInfo(useProgress.getState().xp).level;
}

export const rewards = {
  /** Resposta dentro de aula ou jogo: alimenta a revisão inteligente. */
  answer(conceptId: string, correct: boolean, now = new Date()) {
    useProgress.getState().answer(conceptId, correct, now);
    if (correct) settle(currentLevel(), now);
  },

  lessonCompleted(lessonId: string, now = new Date()): number {
    const before = currentLevel();
    const p = useProgress.getState();
    const firstTime = !p.completedLessons[lessonId];
    const xp = firstTime ? XP_RULES.lessonCompleted : REPLAY_LESSON_XP;
    p.markLesson(lessonId, now);
    p.log({ type: 'lesson_completed', refId: lessonId, xp }, now);
    for (const node of nodesForLesson(lessonId)) completeNode(node.id, now);
    settle(before, now);
    return xp;
  },

  /** XP da fase = melhora sobre o melhor resultado anterior (sem farm de XP). */
  gameLevelCompleted(gameId: GameId, levelId: string, xp: number, mistakes: number, now = new Date()): number {
    const before = currentLevel();
    const p = useProgress.getState();
    const prevBest = p.gameLevels[gameId]?.[levelId]?.xp ?? 0;
    const gained = Math.max(0, xp - prevBest);
    p.markGameLevel(gameId, levelId, xp, mistakes, now);
    p.log({ type: 'game_level_completed', refId: `${gameId}:${levelId}`, gameId, xp: gained }, now);
    const levels = Object.keys(useProgress.getState().gameLevels[gameId] ?? {});
    for (const node of nodesCompletedByGame(gameId, levels)) completeNode(node.id, now);
    settle(before, now);
    return gained;
  },

  quickChallenge(questionId: string, conceptId: string, correct: boolean, now = new Date()): number {
    const before = currentLevel();
    const p = useProgress.getState();
    const already = p.activities.some(
      (a) => a.type === 'quick_challenge' && a.refId === questionId && a.correct,
    );
    const xp = correct && !already ? XP_RULES.quickChallengeCorrect : 0;
    p.answer(conceptId, correct, now);
    p.log({ type: 'quick_challenge', refId: questionId, xp, correct }, now);
    settle(before, now);
    return xp;
  },

  termViewed(termId: string, now = new Date()) {
    const before = currentLevel();
    const p = useProgress.getState();
    const first = !p.activities.some((a) => a.type === 'term_viewed' && a.refId === termId);
    useLibrary.getState().pushTermHistory(termId);
    p.log({ type: 'term_viewed', refId: termId, xp: first ? XP_RULES.firstTermView : 0 }, now);
    settle(before, now);
  },

  professionViewed(professionId: string, now = new Date()) {
    const before = currentLevel();
    const p = useProgress.getState();
    const first = !p.activities.some((a) => a.type === 'profession_viewed' && a.refId === professionId);
    if (!first) return;
    p.log({ type: 'profession_viewed', refId: professionId, xp: XP_RULES.firstProfessionView }, now);
    settle(before, now);
  },

  /** Salvar itens também pode liberar conquistas. */
  librarySaved(now = new Date()) {
    settle(currentLevel(), now);
  },
};

function completeNode(nodeId: string, now: Date) {
  const p = useProgress.getState();
  if (p.completedNodes[nodeId]) return;
  p.markNode(nodeId, now);
  p.log({ type: 'node_completed', refId: nodeId, xp: 0 }, now);
}
