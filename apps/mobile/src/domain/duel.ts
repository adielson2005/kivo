/**
 * Duelo relâmpago: uma disputa rápida de perguntas, você contra um amigo (no mesmo
 * aparelho) ou contra o Kivo (robô). Sem servidor — a diversão acontece aqui.
 *
 * Funções puras e testáveis; a tela cuida do jogo e dos turnos.
 */
import type { QuickChallenge } from '@/content/quickChallenges';

export type DuelMode = 'friend' | 'kivo';
export type DuelOutcome = 'you' | 'rival' | 'tie';

/** Perguntas por duelo. */
export const DUEL_QUESTIONS = 5;
/** Chance de o Kivo acertar cada pergunta (robô justo, erra de vez em quando). */
export const KIVO_SKILL = 0.68;

/** Alternativa escolhida pelo Kivo: acerta com probabilidade `skill`, senão erra ao acaso. */
export function botChoice(q: QuickChallenge, skill: number, rand: () => number): string {
  if (rand() < skill) return q.correct;
  const wrong = q.options.filter((o) => o.id !== q.correct);
  if (wrong.length === 0) return q.correct;
  return wrong[Math.floor(rand() * wrong.length)].id;
}

/** Quem venceu a partida. */
export function duelWinner(you: number, rival: number): DuelOutcome {
  if (you > rival) return 'you';
  if (rival > you) return 'rival';
  return 'tie';
}

/** Frase do placar final, conforme o modo e quem ganhou. */
export function duelHeadline(mode: DuelMode, you: number, rival: number): string {
  const outcome = duelWinner(you, rival);
  if (mode === 'kivo') {
    if (outcome === 'you') return 'Você venceu o Kivo! 🏆';
    if (outcome === 'rival') return 'O Kivo levou essa. Bora a revanche!';
    return 'Empate com o Kivo!';
  }
  if (outcome === 'tie') return 'Empate! Que duelo equilibrado.';
  return outcome === 'you' ? 'Jogador 1 venceu! 🏆' : 'Jogador 2 venceu! 🏆';
}

/** Texto para compartilhar o resultado de um duelo contra o Kivo. */
export function duelShareText(you: number, rival: number): string {
  return (
    `Joguei um Duelo Relâmpago na Kivo Lab e fiz ${you} de ${DUEL_QUESTIONS} contra o Kivo (${rival})! 🚀\n` +
    'Topa um duelo de tecnologia?'
  );
}
