import type { Href } from 'expo-router';

import { type Activity, countActivities, uniqueRefs } from './activity';
import { dayKey } from './streak';

export type MissionPeriod = 'daily' | 'weekly' | 'track';
export type Difficulty = 'Fácil' | 'Média' | 'Desafiadora';

export type Mission = {
  id: string;
  period: MissionPeriod;
  /** Objetivo, em forma de ação. */
  title: string;
  description: string;
  minutes: number;
  difficulty: Difficulty;
  target: number;
  rewardXp: number;
  /** Critério de conclusão, explicado ao aluno. */
  criterion: string;
  href: Href;
  metric: (activities: Activity[]) => number;
};

export const missions: Mission[] = [
  {
    id: 'daily-concept',
    period: 'daily',
    title: 'Aprenda um conceito novo',
    description: 'Uma microaula curta com exemplo do dia a dia e prática no final.',
    minutes: 5,
    difficulty: 'Fácil',
    target: 1,
    rewardXp: 20,
    criterion: 'Concluir 1 aula hoje, até a avaliação final.',
    href: '/learn',
    metric: (a) => countActivities(a, 'lesson_completed'),
  },
  {
    id: 'daily-quick',
    period: 'daily',
    title: 'Acerte 3 desafios rápidos',
    description: 'Perguntas de um minuto para recuperar o que você já estudou.',
    minutes: 3,
    difficulty: 'Fácil',
    target: 3,
    rewardXp: 15,
    criterion: 'Responder corretamente 3 desafios rápidos diferentes hoje.',
    href: '/',
    metric: (a) => uniqueRefs(a, 'quick_challenge'),
  },
  {
    id: 'daily-bug',
    period: 'daily',
    title: 'Corrija um código com erro',
    description: 'Leia o código, encontre a linha com problema e escolha a correção.',
    minutes: 4,
    difficulty: 'Média',
    target: 1,
    rewardXp: 20,
    criterion: 'Concluir 1 fase de Encontre o Erro hoje.',
    href: '/game/bug-hunt',
    metric: (a) => countActivities(a, 'game_level_completed', 'bug-hunt'),
  },
  {
    id: 'weekly-logic',
    period: 'weekly',
    title: 'Resolva 3 desafios de lógica',
    description: 'Organize blocos até formar algoritmos que funcionam.',
    minutes: 10,
    difficulty: 'Média',
    target: 3,
    rewardXp: 40,
    criterion: 'Concluir 3 fases diferentes de Organize o Algoritmo nesta semana.',
    href: '/game/algorithm',
    metric: (a) => uniqueRefs(a, 'game_level_completed', 'algorithm'),
  },
  {
    id: 'weekly-terms',
    period: 'weekly',
    title: 'Descubra 10 termos tecnológicos',
    description: 'Consulte o dicionário — dentro das aulas também conta.',
    minutes: 10,
    difficulty: 'Fácil',
    target: 10,
    rewardXp: 30,
    criterion: 'Abrir 10 termos diferentes do dicionário nesta semana.',
    href: '/dictionary',
    metric: (a) => uniqueRefs(a, 'term_viewed'),
  },
  {
    id: 'weekly-roadmap',
    period: 'weekly',
    title: 'Avance 3 etapas no roadmap',
    description: 'Cada etapa é uma aula, um jogo ou uma avaliação do seu mapa.',
    minutes: 20,
    difficulty: 'Média',
    target: 3,
    rewardXp: 50,
    criterion: 'Concluir 3 etapas do roadmap nesta semana.',
    href: '/roadmap/fundamentos',
    metric: (a) => uniqueRefs(a, 'node_completed'),
  },
  {
    id: 'track-first-algorithm',
    period: 'track',
    title: 'Crie seu primeiro algoritmo',
    description: 'Transforme o preparo de um café em uma sequência de passos.',
    minutes: 5,
    difficulty: 'Fácil',
    target: 1,
    rewardXp: 25,
    criterion: 'Concluir a fase 1 de Organize o Algoritmo.',
    href: '/game/algorithm',
    metric: (a) => (a.some((x) => x.refId === 'algorithm:cafe') ? 1 : 0),
  },
  {
    id: 'track-explore',
    period: 'track',
    title: 'Conheça 3 profissões',
    description: 'Veja o que cada profissional faz, ferramentas e caminhos.',
    minutes: 6,
    difficulty: 'Fácil',
    target: 3,
    rewardXp: 15,
    criterion: 'Abrir a página de 3 profissões diferentes.',
    href: '/explore',
    metric: (a) => uniqueRefs(a, 'profession_viewed'),
  },
];

/** Início do período (ISO) — dia local ou semana iniciando na segunda-feira. */
export function periodStart(period: MissionPeriod, now: Date): string | null {
  if (period === 'track') return null;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (period === 'weekly') {
    const weekday = (start.getDay() + 6) % 7; // segunda = 0
    start.setDate(start.getDate() - weekday);
  }
  return start.toISOString();
}

export type MissionProgress = { current: number; target: number; done: boolean; ratio: number };

export function missionProgress(
  mission: Mission,
  activities: Activity[],
  now: Date = new Date(),
): MissionProgress {
  const since = periodStart(mission.period, now);
  const scoped = since ? activities.filter((a) => a.at >= since) : activities;
  const current = Math.min(mission.target, mission.metric(scoped));
  return {
    current,
    target: mission.target,
    done: current >= mission.target,
    ratio: current / mission.target,
  };
}

/** Missão do dia: a primeira diária ainda aberta (estável ao longo do dia). */
export function missionOfTheDay(activities: Activity[], now: Date = new Date()): Mission {
  const daily = missions.filter((m) => m.period === 'daily');
  const open = daily.filter((m) => !missionProgress(m, activities, now).done);
  if (open.length === 0) return daily[0];
  const seed = Number(dayKey(now).replace(/-/g, ''));
  return open[seed % open.length];
}

export const periodLabel: Record<MissionPeriod, string> = {
  daily: 'Diárias',
  weekly: 'Semanais',
  track: 'Da sua trilha',
};
