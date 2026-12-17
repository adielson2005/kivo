import {
  buildSession,
  type CardState,
  dueCount,
  INTERVALS_DAYS,
  isDue,
  newCardState,
  schedule,
  studiedCount,
} from '../flashcards';

const now = new Date(2026, 11, 16, 12, 0);
const day = 86_400_000;

describe('schedule', () => {
  it('carta nova com "good" sobe para a caixa 1 (revisão em 1 dia)', () => {
    const s = schedule(undefined, 'good', now);
    expect(s.box).toBe(1);
    expect(s.seen).toBe(1);
    expect(new Date(s.due).getTime()).toBe(now.getTime() + INTERVALS_DAYS[1] * day);
  });

  it('"easy" pula uma caixa', () => {
    const s = schedule(undefined, 'easy', now);
    expect(s.box).toBe(2);
    expect(new Date(s.due).getTime()).toBe(now.getTime() + INTERVALS_DAYS[2] * day);
  });

  it('"again" zera a caixa e conta um lapso', () => {
    const prev: CardState = { box: 4, due: now.toISOString(), seen: 9, lapses: 1, last: null };
    const s = schedule(prev, 'again', now);
    expect(s.box).toBe(0);
    expect(s.lapses).toBe(2);
    expect(new Date(s.due).getTime()).toBe(now.getTime()); // volta no mesmo dia
  });

  it('não passa da última caixa', () => {
    const prev: CardState = { box: 5, due: now.toISOString(), seen: 20, lapses: 0, last: null };
    const s = schedule(prev, 'easy', now);
    expect(s.box).toBe(INTERVALS_DAYS.length - 1);
  });
});

describe('isDue', () => {
  it('carta nova (sem estado) está sempre disponível', () => {
    expect(isDue(undefined, now)).toBe(true);
  });

  it('respeita a data de revisão', () => {
    const future: CardState = { ...newCardState(now), due: new Date(now.getTime() + day).toISOString() };
    expect(isDue(future, now)).toBe(false);
    const past: CardState = { ...newCardState(now), due: new Date(now.getTime() - day).toISOString() };
    expect(isDue(past, now)).toBe(true);
  });
});

describe('contagens', () => {
  const states: Record<string, CardState> = {
    a: { box: 0, due: new Date(now.getTime() - day).toISOString(), seen: 2, lapses: 1, last: null },
    b: { box: 3, due: new Date(now.getTime() + day).toISOString(), seen: 4, lapses: 0, last: null },
  };
  it('dueCount conta novas + vencidas', () => {
    expect(dueCount(['a', 'b', 'c'], states, now)).toBe(2); // a (vencida) + c (nova)
  });
  it('studiedCount conta só as já vistas', () => {
    expect(studiedCount(['a', 'b', 'c'], states)).toBe(2);
  });
});

describe('buildSession', () => {
  it('prioriza esquecidas, depois prioridade, depois novas', () => {
    const states: Record<string, CardState> = {
      forgot: { box: 0, due: new Date(now.getTime() - day).toISOString(), seen: 3, lapses: 2, last: null },
      known: { box: 2, due: new Date(now.getTime() - day).toISOString(), seen: 5, lapses: 0, last: null },
    };
    const order = buildSession(['known', 'nova', 'forgot', 'prio'], states, now, { priority: ['prio'] });
    expect(order[0]).toBe('forgot');
    expect(order[1]).toBe('prio');
    expect(order[2]).toBe('nova');
    expect(order[3]).toBe('known');
  });

  it('não inclui cartas que ainda não venceram e respeita o tamanho', () => {
    const states: Record<string, CardState> = {
      future: { box: 2, due: new Date(now.getTime() + day).toISOString(), seen: 1, lapses: 0, last: null },
    };
    const order = buildSession(['future', 'a', 'b', 'c'], states, now, { size: 2 });
    expect(order).not.toContain('future');
    expect(order).toHaveLength(2);
  });
});
