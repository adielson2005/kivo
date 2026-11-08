import { emptyProgress, type ProgressSnapshot } from '../activity';
import { achievementProgress, achievements, newlyUnlocked, nextAchievement } from '../achievements';
import { tokenize } from '../highlight';
import { gameLevelXp, levelInfo, xpForLevel } from '../levels';
import { missionOfTheDay, missionProgress, missions, periodStart } from '../missions';
import { recommend } from '../recommendation';
import { normalize, searchTerms } from '../search';
import { nextStreak, visibleStreak } from '../streak';
import { terms } from '@/content/dictionary';

const lib = { savedProfessions: [], favoriteLessons: [], favoriteTerms: [] };
const progress = (patch: Partial<ProgressSnapshot>): ProgressSnapshot => ({ ...emptyProgress, ...patch });

describe('níveis e XP', () => {
  it('usa a curva 0 / 100 / 300 / 600', () => {
    expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 100, 300, 600]);
  });

  it('calcula nível e progresso nos limites', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, xpToNext: 100, progress: 0 });
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100)).toMatchObject({ level: 2, xpIntoLevel: 0 });
    expect(levelInfo(450)).toMatchObject({ level: 3, xpIntoLevel: 150, progress: 0.5 });
  });

  it('reduz XP por erro sem zerar (errar faz parte)', () => {
    expect(gameLevelXp(25, 0)).toBe(25);
    expect(gameLevelXp(25, 2)).toBe(15);
    expect(gameLevelXp(25, 99)).toBe(10);
  });
});

describe('sequência de estudo', () => {
  it('mantém no mesmo dia, soma no dia seguinte e recomeça após pausa', () => {
    const s1 = nextStreak({ count: 0, lastDay: null }, '2026-11-02');
    expect(s1).toEqual({ count: 1, lastDay: '2026-11-02' });
    expect(nextStreak(s1, '2026-11-02')).toEqual(s1);
    expect(nextStreak(s1, '2026-11-03')).toEqual({ count: 2, lastDay: '2026-11-03' });
    expect(nextStreak({ count: 5, lastDay: '2026-11-03' }, '2026-11-06')).toEqual({ count: 1, lastDay: '2026-11-06' });
  });

  it('atravessa a virada de mês', () => {
    expect(nextStreak({ count: 3, lastDay: '2026-10-31' }, '2026-11-01').count).toBe(4);
  });

  it('esconde sequência antiga', () => {
    expect(visibleStreak({ count: 4, lastDay: '2026-11-05' }, '2026-11-06')).toBe(4);
    expect(visibleStreak({ count: 4, lastDay: '2026-11-03' }, '2026-11-06')).toBe(0);
  });
});

describe('missões', () => {
  it('semana começa na segunda-feira', () => {
    const sunday = new Date(2026, 10, 8, 15); // domingo
    const start = new Date(periodStart('weekly', sunday)!);
    expect(start.getDay()).toBe(1);
    expect(start.getDate()).toBe(2);
  });

  it('conta só atividades do período', () => {
    const now = new Date(2026, 10, 8, 12);
    const daily = missions.find((m) => m.id === 'daily-concept')!;
    const today = { id: '1', type: 'lesson_completed' as const, refId: 'algoritmos', xp: 30, at: new Date(2026, 10, 8, 9).toISOString() };
    const yesterday = { ...today, id: '2', at: new Date(2026, 10, 7, 9).toISOString() };
    expect(missionProgress(daily, [yesterday], now).done).toBe(false);
    expect(missionProgress(daily, [today, yesterday], now)).toMatchObject({ current: 1, done: true });
  });

  it('desafios rápidos só contam quando corretos e diferentes', () => {
    const now = new Date(2026, 10, 8, 12);
    const m = missions.find((x) => x.id === 'daily-quick')!;
    const at = now.toISOString();
    const acts = [
      { id: 'a', type: 'quick_challenge' as const, refId: 'q1', xp: 5, at, correct: true },
      { id: 'b', type: 'quick_challenge' as const, refId: 'q1', xp: 0, at, correct: true },
      { id: 'c', type: 'quick_challenge' as const, refId: 'q2', xp: 0, at, correct: false },
    ];
    expect(missionProgress(m, acts, now).current).toBe(1);
  });

  it('missão do dia é sempre uma diária', () => {
    expect(missionOfTheDay([], new Date(2026, 10, 8)).period).toBe('daily');
  });

  it('toda missão tem objetivo, duração, dificuldade, recompensa e critério', () => {
    for (const m of missions) {
      expect(m.title && m.description && m.criterion).toBeTruthy();
      expect(m.minutes).toBeGreaterThan(0);
      expect(m.rewardXp).toBeGreaterThan(0);
      expect(m.target).toBeGreaterThan(0);
    }
  });
});

describe('conquistas', () => {
  it('libera "Primeiro passo" ao concluir uma aula', () => {
    const ctx = { progress: progress({ completedLessons: { algoritmos: '2026-11-08' } }), library: lib };
    expect(newlyUnlocked(ctx).map((a) => a.id)).toContain('first-step');
  });

  it('não libera de novo o que já foi registrado', () => {
    const ctx = {
      progress: progress({ completedLessons: { algoritmos: 'x' }, achievements: { 'first-step': 'x' } }),
      library: lib,
    };
    expect(newlyUnlocked(ctx).map((a) => a.id)).not.toContain('first-step');
  });

  it('"Errar faz parte" exige erro e acerto no mesmo conceito', () => {
    const a = achievements.find((x) => x.id === 'learn-from-mistakes')!;
    const only = { progress: progress({ concepts: { sintaxe: { correct: 0, wrong: 2, lastWrongAt: null } } }), library: lib };
    const both = { progress: progress({ concepts: { sintaxe: { correct: 1, wrong: 2, lastWrongAt: null } } }), library: lib };
    expect(achievementProgress(a, only).done).toBe(false);
    expect(achievementProgress(a, both).done).toBe(true);
  });

  it('próxima conquista é a mais próxima de concluir', () => {
    const ctx = { progress: progress({ xp: 280 }), library: lib };
    expect(nextAchievement(ctx)?.id).toBe('level-3');
  });
});

describe('busca do dicionário', () => {
  it('normaliza acentos e tons do pinyin', () => {
    expect(normalize('Variável')).toBe('variavel');
    expect(normalize('biànliàng')).toBe('bianliang');
  });

  it('encontra por português, inglês, chinês e pinyin', () => {
    expect(searchTerms(terms, 'variavel')[0].id).toBe('variavel');
    expect(searchTerms(terms, 'loop')[0].id).toBe('laco');
    expect(searchTerms(terms, '变量')[0].id).toBe('variavel');
    expect(searchTerms(terms, 'suanfa')[0].id).toBe('algoritmo');
  });

  it('filtra por categoria e retorna vazio sem correspondência', () => {
    expect(searchTerms(terms, '', 'Redes').every((t) => t.category === 'Redes')).toBe(true);
    expect(searchTerms(terms, 'xyzxyz')).toHaveLength(0);
  });
});

describe('realce de sintaxe', () => {
  it('separa palavras-chave, textos, números e comentários', () => {
    const tokens = tokenize('if nota >= 6:  # aprovado', 'python');
    expect(tokens.find((t) => t.kind === 'keyword')?.text).toBe('if');
    expect(tokens.find((t) => t.kind === 'number')?.text).toBe('6');
    expect(tokens.at(-1)).toEqual({ text: '# aprovado', kind: 'comment' });
  });

  it('não confunde marcador de comentário dentro de texto', () => {
    const tokens = tokenize('print("# não é comentário")', 'python');
    expect(tokens.some((t) => t.kind === 'comment')).toBe(false);
    expect(tokens.find((t) => t.kind === 'string')?.text).toBe('"# não é comentário"');
  });
});

describe('recomendação inicial', () => {
  const base = { ageGroup: 'adults' as const, goal: 'build' as const, dailyMinutes: 10 };

  it('começa do zero para quem nunca programou e explica o porquê', () => {
    const r = recommend({ ...base, knowledge: 'none', interests: ['security'], diagnosisScore: null });
    expect(r.professionId).toBe('security-analyst');
    expect(r.skipBasics).toBe(false);
    expect(r.startNodeId).toBe('f-algoritmos');
    expect(r.reasons.join(' ')).toMatch(/segurança digital/);
  });

  it('pula a base só com experiência E diagnóstico completo', () => {
    expect(recommend({ ...base, knowledge: 'some', interests: [], diagnosisScore: 3 }).skipBasics).toBe(true);
    expect(recommend({ ...base, knowledge: 'some', interests: [], diagnosisScore: 2 }).skipBasics).toBe(false);
    expect(recommend({ ...base, knowledge: 'none', interests: [], diagnosisScore: 3 }).skipBasics).toBe(false);
  });
});
