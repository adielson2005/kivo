/**
 * Mentor Kivo: transforma o progresso real do aluno num "plano da semana" simples e
 * explicável — meta de dias, o que já andou, sequência e os próximos passos. Nada aqui
 * bloqueia conteúdo nem inventa número: tudo vem do histórico local de atividades.
 *
 * Funções puras, testáveis, sobre tipos primitivos — a tela liga os passos ao conteúdo.
 */
import type { MascotFace } from '@/components/mascot/mascotSvg';

import type { Activity, ConceptStat } from './activity';
import { dayKey, type Streak, visibleStreak } from './streak';

export type NextStepKind = 'lesson' | 'game' | 'project' | 'assessment';

export type MentorInput = {
  now: Date;
  /** Meta diária escolhida no onboarding (minutos). */
  dailyMinutes: number;
  activities: Activity[];
  concepts: Record<string, ConceptStat>;
  streak: Streak;
  /** Próxima etapa da trilha (título e tipo), quando houver. */
  next?: { title: string; kind: NextStepKind } | null;
};

export type WeeklyPlan = {
  /** Meta de dias de estudo nesta semana, derivada da meta diária. */
  goalDays: number;
  /** Dias distintos em que estudou nesta semana (segunda a domingo). */
  studiedDays: number;
  /** XP somado nos últimos 7 dias. */
  xpThisWeek: number;
  /** Atividades registradas nos últimos 7 dias. */
  activitiesThisWeek: number;
  /** Sequência visível (zera se faltou ontem e hoje). */
  streak: number;
  /** Já bateu a meta de dias da semana? */
  onTrack: boolean;
  /** Frase curta de status. */
  headline: string;
  /** Recado do mentor, sempre citando um dado real. */
  message: string;
  /** Rosto do mascote que combina com o momento. */
  face: MascotFace;
  /** Conceitos para revisar (ids), do que mais atrapalha para o que menos. */
  reviewConceptIds: string[];
};

/** Começo da semana (segunda-feira) no horário local. */
export function weekStart(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekday = (d.getDay() + 6) % 7; // 0 = segunda
  d.setDate(d.getDate() - weekday);
  return d;
}

/** Meta de dias de estudo na semana a partir da meta diária em minutos. */
export function goalDaysFor(dailyMinutes: number): number {
  if (dailyMinutes <= 5) return 3;
  if (dailyMinutes <= 15) return 4;
  if (dailyMinutes <= 30) return 5;
  return 6;
}

/** Conceitos que mais pesam para revisar: erros acima dos acertos, pior primeiro. */
export function reviewConcepts(concepts: Record<string, ConceptStat>, limit = 5): string[] {
  return Object.entries(concepts)
    .filter(([, s]) => s.wrong > 0 && s.wrong >= s.correct)
    .sort((a, b) => b[1].wrong - b[1].correct - (a[1].wrong - a[1].correct))
    .slice(0, limit)
    .map(([id]) => id);
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** XP somado nos últimos `days` dias (padrão: 7). Usado no plano e no mutirão. */
export function xpInLastDays(activities: Pick<Activity, 'at' | 'xp'>[], now: Date, days = 7): number {
  const since = now.getTime() - days * 86_400_000;
  return activities.reduce((sum, a) => (new Date(a.at).getTime() >= since ? sum + Math.max(0, a.xp) : sum), 0);
}

/** Monta o plano da semana. Puro: mesma entrada, mesma saída. */
export function weeklyPlan(input: MentorInput): WeeklyPlan {
  const { now, activities, concepts, streak, dailyMinutes } = input;
  const start = weekStart(now).getTime();
  const weekAgo = now.getTime() - 7 * 86_400_000;

  const days = new Set<string>();
  let activitiesThisWeek = 0;
  for (const a of activities) {
    const t = new Date(a.at).getTime();
    if (t >= start) days.add(dayKey(new Date(a.at)));
    if (t >= weekAgo) activitiesThisWeek += 1;
  }
  const xpThisWeek = xpInLastDays(activities, now);

  const goalDays = goalDaysFor(dailyMinutes);
  const studiedDays = days.size;
  const streakN = visibleStreak(streak, dayKey(now));
  const onTrack = studiedDays >= goalDays;
  const reviewConceptIds = reviewConcepts(concepts);

  let headline: string;
  let message: string;
  let face: MascotFace;

  if (activities.length === 0) {
    headline = 'Vamos montar sua primeira semana';
    message = `Sua meta é estudar um pouco em ${plural(goalDays, 'dia', 'dias')} nesta semana. Dá para começar com ${plural(Math.max(5, dailyMinutes), 'minuto', 'minutos')} hoje — eu fico aqui com você.`;
    face = 'happy';
  } else if (onTrack) {
    headline = 'Meta da semana batida!';
    message = `Você estudou em ${plural(studiedDays, 'dia', 'dias')} e somou ${plural(xpThisWeek, 'XP', 'XP')}. Isso é constância de quem vai longe. Que tal garantir mais um passo para turbinar?`;
    face = 'joy';
  } else if (studiedDays === 0) {
    headline = streakN > 0 ? 'Bora manter a sequência' : 'Comece a semana com o pé direito';
    message =
      streakN > 0
        ? `Sua sequência está em ${plural(streakN, 'dia', 'dias')}. Um passo rápido hoje já conta para a meta de ${goalDays} dias.`
        : `Meta desta semana: estudar em ${plural(goalDays, 'dia', 'dias')}. Começa com um passo curto — eu escolhi alguns para você.`;
    face = 'wink';
  } else {
    const faltam = goalDays - studiedDays;
    headline = 'Você está no caminho';
    message = `Já foram ${plural(studiedDays, 'dia', 'dias')} e ${plural(xpThisWeek, 'XP', 'XP')} nesta semana. Faltam ${plural(faltam, 'dia', 'dias')} para bater a meta — ${reviewConceptIds.length > 0 ? 'inclusive revisando o que ficou pela metade.' : 'siga no embalo.'}`;
    face = reviewConceptIds.length > 0 ? 'focus' : 'curious';
  }

  return {
    goalDays,
    studiedDays,
    xpThisWeek,
    activitiesThisWeek,
    streak: streakN,
    onTrack,
    headline,
    message,
    face,
    reviewConceptIds,
  };
}
