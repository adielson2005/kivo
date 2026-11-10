import { useLibrary } from '@/store/library';
import { useProgress } from '@/store/progress';
import { useToasts } from '@/store/toasts';

import { rewards } from '../rewards';

const now = new Date(2026, 10, 8, 10);

beforeEach(() => {
  useProgress.getState().reset();
  useLibrary.getState().reset();
  useToasts.setState({ queue: [] });
});

describe('serviço de recompensas', () => {
  it('primeira conclusão de aula vale mais que refazer', () => {
    expect(rewards.lessonCompleted('algoritmos', now)).toBe(30);
    expect(rewards.lessonCompleted('algoritmos', now)).toBe(5);
  });

  it('concluir a aula conclui o nó do roadmap e libera "Primeiro passo"', () => {
    rewards.lessonCompleted('algoritmos', now);
    const s = useProgress.getState();
    expect(s.completedNodes['f-algoritmos']).toBeDefined();
    expect(s.achievements['first-step']).toBeDefined();
    expect(useToasts.getState().queue.some((t) => t.kind === 'achievement' && t.title === 'Primeiro passo')).toBe(true);
  });

  it('missão diária é recompensada uma única vez por dia', () => {
    rewards.lessonCompleted('algoritmos', now);
    const xpAfterFirst = useProgress.getState().xp;
    // 30 da aula + 20 da missão "Aprenda um conceito novo"
    expect(xpAfterFirst).toBe(50);
    rewards.lessonCompleted('variaveis', now);
    expect(useProgress.getState().xp).toBe(80);
    expect(useToasts.getState().queue.filter((t) => t.kind === 'mission')).toHaveLength(1);
  });

  it('XP de jogo só soma a melhora sobre o melhor resultado (sem farm)', () => {
    // XP-base 25: 2 erros = 15; 1 erro = 20.
    expect(rewards.gameLevelCompleted('algorithm', 'cafe', { base: 25, mistakes: 2 }, now)).toBe(15);
    expect(rewards.gameLevelCompleted('algorithm', 'cafe', { base: 25, mistakes: 2 }, now)).toBe(0);
    expect(rewards.gameLevelCompleted('algorithm', 'cafe', { base: 25, mistakes: 1 }, now)).toBe(5);
    expect(useProgress.getState().gameLevels.algorithm.cafe.xp).toBe(20);
  });

  it('o Relâmpago tem regra própria: XP proporcional aos acertos', () => {
    // Mesma regra do servidor (services/api/src/kivo_api/rules.py): 3 de 5 = 60% de 20 XP.
    expect(rewards.gameLevelCompleted('lightning', 'logica', { base: 20, mistakes: 2, total: 5 }, now)).toBe(12);
    expect(rewards.gameLevelCompleted('lightning', 'logica', { base: 20, mistakes: 0, total: 5 }, now)).toBe(8);
  });

  it('nó de jogo só conclui quando todas as fases dele foram vencidas', () => {
    rewards.gameLevelCompleted('algorithm', 'cafe', { base: 20, mistakes: 0 }, now);
    expect(useProgress.getState().completedNodes['f-sequencia']).toBeUndefined();
    rewards.gameLevelCompleted('algorithm', 'planta', { base: 25, mistakes: 0 }, now);
    expect(useProgress.getState().completedNodes['f-sequencia']).toBeDefined();
  });

  it('desafio rápido repetido não gera XP de novo, mas alimenta a revisão', () => {
    expect(rewards.quickChallenge('q-ordem', 'sequencia', true, now)).toBe(5);
    expect(rewards.quickChallenge('q-ordem', 'sequencia', true, now)).toBe(0);
    rewards.quickChallenge('q-else', 'condicional', false, now);
    expect(useProgress.getState().concepts.condicional).toMatchObject({ wrong: 1, correct: 0 });
  });

  it('salvar 3 itens libera "Biblioteca própria"', () => {
    const lib = useLibrary.getState();
    lib.toggle('profession', 'frontend');
    lib.toggle('term', 'api');
    lib.toggle('lesson', 'variaveis');
    rewards.librarySaved(now);
    expect(useProgress.getState().achievements.collector).toBeDefined();
  });

  it('atualiza a sequência de estudo', () => {
    rewards.lessonCompleted('algoritmos', now);
    expect(useProgress.getState().streak.count).toBe(1);
  });
});
