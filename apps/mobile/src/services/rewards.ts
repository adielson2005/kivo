/**
 * Progresso e recompensas: toda ação de aprendizagem da interface passa por aqui.
 *
 * O app calcula na hora (resposta instantânea e funciona offline), com as mesmas regras
 * do servidor. Com uma conta da API, cada ação também vira um evento com UUID na fila de
 * sincronização (store/sync): o servidor recebe, ignora repetidos, recalcula o XP e guarda
 * o histórico oficial. Ao entrar em outro aparelho, `replayEvents` reconstrói o progresso
 * a partir desse histórico — mesmos ids, sem avisos e sem reenviar nada.
 */
import type { GameId } from '@/content/games';
import { content } from '@/content/live';
import { nodesCompletedByGame, nodesForLesson } from '@/content/roadmaps';
import { newlyUnlocked } from '@/domain/achievements';
import { roundXp } from '@/domain/games/lightning';
import { gameLevelXp, levelInfo, XP_RULES } from '@/domain/levels';
import { missionProgress, missions, periodStart } from '@/domain/missions';
import { dayKey } from '@/domain/streak';
import { uuid } from '@/lib/id';
import { playLevelPassed } from '@/lib/sounds';
import { isoLocal } from '@/lib/time';
import { useLibrary } from '@/store/library';
import { snapshot, useProgress } from '@/store/progress';
import { type ServerEvent, useSync } from '@/store/sync';
import { useToasts } from '@/store/toasts';

import { apiEnabled } from './config';

const REPLAY_LESSON_XP = 5;

/** Restaurando o histórico do servidor: sem avisos na tela e sem mandar de volta. */
let replaying = false;

type ToastInput = Parameters<ReturnType<typeof useToasts.getState>['push']>[0];

function notify(toast: ToastInput) {
  if (!replaying) useToasts.getState().push(toast);
}

/** Com uma conta da API, a ação entra na fila de sincronização. */
function track(event: Omit<ServerEvent, 'occurred_at'>, at: Date) {
  if (replaying || !apiEnabled() || !useSync.getState().ownerId) return;
  useSync.getState().enqueue([{ ...event, occurred_at: isoLocal(at) }]);
}

function missionKey(id: string, period: 'daily' | 'weekly' | 'track', now: Date) {
  const start = periodStart(period, now);
  return `${id}:${start ? dayKey(new Date(start)) : 'once'}`;
}

/** Verifica nível, missões e conquistas depois de cada ação. */
function settle(levelBefore: number, now: Date) {
  const progress = useProgress.getState();

  for (const m of missions) {
    const key = missionKey(m.id, m.period, now);
    if (progress.claimedMissions[key]) continue;
    if (missionProgress(m, useProgress.getState().activities, now).done) {
      progress.claimMission(key, now);
      progress.addXp(m.rewardXp);
      notify({ kind: 'mission', title: 'Missão concluída', body: `${m.title} · +${m.rewardXp} XP` });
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
      notify({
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
    notify({ kind: 'level', title: `Nível ${levelAfter}`, body: 'Seu conhecimento demonstrado subiu de nível.' });
  }
}

function currentLevel() {
  return levelInfo(useProgress.getState().xp).level;
}

/** Resultado de uma fase: XP-base da fase, erros e, no Relâmpago, o total de perguntas. */
export type GameResult = { base: number; mistakes: number; total?: number };

/** XP de uma fase. O Relâmpago é proporcional aos acertos; os outros jogos têm piso de 40%. */
export function gameResultXp(gameId: GameId, { base, mistakes, total }: GameResult): number {
  if (gameId === 'lightning') {
    const questions = total ?? 0;
    return roundXp(base, Math.max(0, questions - mistakes), questions);
  }
  return gameLevelXp(base, mistakes);
}

export const rewards = {
  /** Resposta dentro de aula ou jogo: alimenta a revisão inteligente. */
  answer(conceptId: string, correct: boolean, now = new Date(), id = uuid()) {
    useProgress.getState().answer(conceptId, correct, now);
    track({ id, type: 'answer', ref_id: conceptId, correct }, now);
    if (correct) settle(currentLevel(), now);
  },

  lessonCompleted(lessonId: string, now = new Date(), id = uuid()): number {
    const before = currentLevel();
    const p = useProgress.getState();
    const firstTime = !p.completedLessons[lessonId];
    const xp = firstTime ? XP_RULES.lessonCompleted : REPLAY_LESSON_XP;
    p.markLesson(lessonId, now);
    p.log({ type: 'lesson_completed', refId: lessonId, xp }, now, id);
    track({ id, type: 'lesson_completed', ref_id: lessonId }, now);
    for (const node of nodesForLesson(lessonId)) completeNode(node.id, now);
    settle(before, now);
    return xp;
  },

  /** XP da fase = melhora sobre o melhor resultado anterior (sem farm de XP). */
  gameLevelCompleted(gameId: GameId, levelId: string, result: GameResult, now = new Date(), id = uuid()): number {
    const before = currentLevel();
    const p = useProgress.getState();
    const xp = gameResultXp(gameId, result);
    const prevBest = p.gameLevels[gameId]?.[levelId]?.xp ?? 0;
    const gained = Math.max(0, xp - prevBest);
    const refId = `${gameId}:${levelId}`;
    p.markGameLevel(gameId, levelId, xp, result.mistakes, now);
    p.log(
      { type: 'game_level_completed', refId, gameId, xp: gained, baseXp: result.base, mistakes: result.mistakes, total: result.total },
      now,
      id,
    );
    track(
      {
        id,
        type: 'game_level_completed',
        ref_id: refId,
        base_xp: result.base,
        mistakes: result.mistakes,
        ...(result.total !== undefined ? { total: result.total } : {}),
      },
      now,
    );
    const levels = Object.keys(useProgress.getState().gameLevels[gameId] ?? {});
    for (const node of nodesCompletedByGame(gameId, levels)) completeNode(node.id, now);
    settle(before, now);
    // Fase passada: o barulhinho (nunca ao restaurar o histórico do servidor).
    if (!replaying) playLevelPassed();
    return gained;
  },

  quickChallenge(questionId: string, conceptId: string, correct: boolean, now = new Date(), id = uuid()): number {
    const before = currentLevel();
    const p = useProgress.getState();
    const already = p.activities.some(
      (a) => a.type === 'quick_challenge' && a.refId === questionId && a.correct,
    );
    const xp = correct && !already ? XP_RULES.quickChallengeCorrect : 0;
    p.answer(conceptId, correct, now);
    p.log({ type: 'quick_challenge', refId: questionId, xp, correct }, now, id);
    track({ id, type: 'quick_challenge', ref_id: questionId, correct }, now);
    settle(before, now);
    return xp;
  },

  termViewed(termId: string, now = new Date(), id = uuid()) {
    const before = currentLevel();
    const p = useProgress.getState();
    const first = !p.activities.some((a) => a.type === 'term_viewed' && a.refId === termId);
    useLibrary.getState().pushTermHistory(termId);
    p.log({ type: 'term_viewed', refId: termId, xp: first ? XP_RULES.firstTermView : 0 }, now, id);
    track({ id, type: 'term_viewed', ref_id: termId }, now);
    settle(before, now);
  },

  professionViewed(professionId: string, now = new Date(), id = uuid()) {
    const before = currentLevel();
    const p = useProgress.getState();
    const first = !p.activities.some((a) => a.type === 'profession_viewed' && a.refId === professionId);
    if (!first) return;
    p.log({ type: 'profession_viewed', refId: professionId, xp: XP_RULES.firstProfessionView }, now, id);
    track({ id, type: 'profession_viewed', ref_id: professionId }, now);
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

/** Evento do histórico do servidor (`GET /api/v1/progress/events`); campos ausentes vêm como null. */
export type HistoryEvent = Pick<ServerEvent, 'id' | 'type' | 'ref_id' | 'occurred_at'> & {
  correct?: boolean | null;
  mistakes?: number | null;
  base_xp?: number | null;
  total?: number | null;
};

/**
 * Reconstrói o progresso a partir do histórico do servidor, em ordem cronológica, com as
 * mesmas regras de sempre (missões e conquistas incluídas). Não avisa nada na tela e não
 * coloca nada na fila: tudo isso já está no servidor, com os mesmos ids.
 */
export function replayEvents(events: HistoryEvent[]) {
  const ordered = [...events].sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at));
  const conceptOfQuestion = new Map(content().quickChallenges.map((q) => [q.id, q.conceptId]));
  replaying = true;
  try {
    for (const e of ordered) {
      const at = new Date(e.occurred_at);
      switch (e.type) {
        case 'lesson_completed':
          rewards.lessonCompleted(e.ref_id, at, e.id);
          break;
        case 'game_level_completed': {
          const split = e.ref_id.indexOf(':');
          if (split > 0 && e.base_xp) {
            const result = { base: e.base_xp, mistakes: e.mistakes ?? 0, total: e.total ?? undefined };
            rewards.gameLevelCompleted(e.ref_id.slice(0, split) as GameId, e.ref_id.slice(split + 1), result, at, e.id);
          }
          break;
        }
        case 'quick_challenge':
          rewards.quickChallenge(e.ref_id, conceptOfQuestion.get(e.ref_id) ?? e.ref_id, !!e.correct, at, e.id);
          break;
        case 'term_viewed':
          rewards.termViewed(e.ref_id, at, e.id);
          break;
        case 'profession_viewed':
          rewards.professionViewed(e.ref_id, at, e.id);
          break;
        case 'answer':
          rewards.answer(e.ref_id, !!e.correct, at, e.id);
          break;
      }
    }
  } finally {
    replaying = false;
  }
}
