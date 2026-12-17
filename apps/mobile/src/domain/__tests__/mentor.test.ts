import type { Activity, ConceptStat } from '../activity';
import { goalDaysFor, reviewConcepts, weeklyPlan, weekStart, xpInLastDays } from '../mentor';
import type { Streak } from '../streak';

function act(at: string, xp = 10): Activity {
  return { id: at, type: 'lesson_completed', refId: 'x', at, xp };
}

describe('goalDaysFor', () => {
  it.each([
    [5, 3],
    [10, 4],
    [15, 4],
    [30, 5],
    [60, 6],
  ])('%d min/dia → meta de %d dias', (min, days) => {
    expect(goalDaysFor(min)).toBe(days);
  });
});

describe('weekStart', () => {
  it('leva para a segunda-feira da semana', () => {
    // 2026-12-16 é uma quarta-feira.
    const start = weekStart(new Date(2026, 11, 16, 15, 0));
    expect(start.getDay()).toBe(1); // segunda
    expect(start.getDate()).toBe(14);
  });

  it('numa segunda, começa no próprio dia à meia-noite', () => {
    const start = weekStart(new Date(2026, 11, 14, 23, 0));
    expect(start.getDate()).toBe(14);
    expect(start.getHours()).toBe(0);
  });
});

describe('reviewConcepts', () => {
  it('traz conceitos com mais erros que acertos, pior primeiro', () => {
    const concepts: Record<string, ConceptStat> = {
      a: { correct: 0, wrong: 3, lastWrongAt: null }, // líquido 3
      b: { correct: 1, wrong: 5, lastWrongAt: null }, // líquido 4
      c: { correct: 5, wrong: 0, lastWrongAt: null }, // domina: fora
      d: { correct: 2, wrong: 1, lastWrongAt: null }, // acertos > erros: fora
    };
    expect(reviewConcepts(concepts)).toEqual(['b', 'a']);
  });

  it('respeita o limite', () => {
    const concepts: Record<string, ConceptStat> = {
      a: { correct: 0, wrong: 3, lastWrongAt: null },
      b: { correct: 0, wrong: 2, lastWrongAt: null },
      c: { correct: 0, wrong: 1, lastWrongAt: null },
    };
    expect(reviewConcepts(concepts, 2)).toHaveLength(2);
  });
});

describe('xpInLastDays', () => {
  it('soma só o XP dentro da janela', () => {
    const now = new Date(2026, 11, 16, 12, 0);
    const acts = [
      act(new Date(2026, 11, 16, 9).toISOString(), 30), // hoje
      act(new Date(2026, 11, 12, 9).toISOString(), 20), // 4 dias atrás
      act(new Date(2026, 11, 1, 9).toISOString(), 99), // 15 dias atrás: fora
    ];
    expect(xpInLastDays(acts, now)).toBe(50);
    expect(xpInLastDays(acts, now, 30)).toBe(149);
  });
});

describe('weeklyPlan', () => {
  const noStreak: Streak = { count: 0, lastDay: null };

  it('aluno sem histórico recebe o convite inicial', () => {
    const plan = weeklyPlan({
      now: new Date(2026, 11, 16),
      dailyMinutes: 10,
      activities: [],
      concepts: {},
      streak: noStreak,
    });
    expect(plan.goalDays).toBe(4);
    expect(plan.studiedDays).toBe(0);
    expect(plan.onTrack).toBe(false);
    expect(plan.headline).toMatch(/primeira semana/i);
  });

  it('conta dias distintos de estudo na semana e marca meta batida', () => {
    const now = new Date(2026, 11, 16, 12, 0); // quarta
    const activities = [
      act(new Date(2026, 11, 14, 9).toISOString()), // seg
      act(new Date(2026, 11, 15, 9).toISOString()), // ter
      act(new Date(2026, 11, 16, 9).toISOString()), // qua (2 no mesmo dia)
      act(new Date(2026, 11, 16, 20).toISOString()),
    ];
    const plan = weeklyPlan({ now, dailyMinutes: 5, activities, concepts: {}, streak: { count: 3, lastDay: '2026-12-16' } });
    expect(plan.goalDays).toBe(3);
    expect(plan.studiedDays).toBe(3);
    expect(plan.onTrack).toBe(true);
    expect(plan.headline).toMatch(/batida/i);
    expect(plan.xpThisWeek).toBe(40);
  });

  it('a meta ainda não batida mostra que está no caminho', () => {
    const now = new Date(2026, 11, 16, 12, 0);
    const activities = [act(new Date(2026, 11, 16, 9).toISOString())];
    const plan = weeklyPlan({
      now,
      dailyMinutes: 15,
      activities,
      concepts: { algoritmo: { correct: 0, wrong: 2, lastWrongAt: null } },
      streak: { count: 1, lastDay: '2026-12-16' },
    });
    expect(plan.onTrack).toBe(false);
    expect(plan.studiedDays).toBe(1);
    expect(plan.reviewConceptIds).toEqual(['algoritmo']);
    expect(plan.headline).toMatch(/caminho/i);
  });

  it('não conta atividades de semanas anteriores', () => {
    const now = new Date(2026, 11, 16, 12, 0);
    const activities = [act(new Date(2026, 11, 7, 9).toISOString())]; // semana passada
    const plan = weeklyPlan({ now, dailyMinutes: 10, activities, concepts: {}, streak: noStreak });
    expect(plan.studiedDays).toBe(0);
  });
});
