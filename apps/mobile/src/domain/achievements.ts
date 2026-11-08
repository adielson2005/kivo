import type { CategoryKey } from '@/theme/tokens';

import { type LibrarySnapshot, type ProgressSnapshot, uniqueRefs } from './activity';
import { levelInfo } from './levels';

export type BadgeShape = 'hex' | 'circle' | 'shield' | 'diamond';
export type BadgeGlyph =
  | 'footprints'
  | 'list-ordered'
  | 'bug'
  | 'book-open'
  | 'flame'
  | 'compass'
  | 'sprout'
  | 'trophy'
  | 'bookmark'
  | 'route';

export type Achievement = {
  id: string;
  title: string;
  description: string;
  criterion: string;
  shape: BadgeShape;
  glyph: BadgeGlyph;
  category: CategoryKey;
  target: number;
  current: (ctx: AchievementContext) => number;
};

export type AchievementContext = { progress: ProgressSnapshot; library: LibrarySnapshot };

const algorithmLevels = (p: ProgressSnapshot) => Object.keys(p.gameLevels.algorithm ?? {}).length;
const bugLevels = (p: ProgressSnapshot) => Object.keys(p.gameLevels['bug-hunt'] ?? {}).length;

export const achievements: Achievement[] = [
  {
    id: 'first-step',
    title: 'Primeiro passo',
    description: 'Você concluiu sua primeira aula no Kivo Lab.',
    criterion: 'Concluir 1 aula.',
    shape: 'circle',
    glyph: 'footprints',
    category: 'career',
    target: 1,
    current: ({ progress }) => Object.keys(progress.completedLessons).length,
  },
  {
    id: 'algorithmist',
    title: 'Algoritmista',
    description: 'Do café ao código: você organizou todos os algoritmos.',
    criterion: 'Concluir as 4 fases de Organize o Algoritmo.',
    shape: 'hex',
    glyph: 'list-ordered',
    category: 'logic',
    target: 4,
    current: ({ progress }) => algorithmLevels(progress),
  },
  {
    id: 'bug-hunter',
    title: 'Caça-bugs',
    description: 'Encontrou e corrigiu erros de sintaxe, lógica e de código gerado por IA.',
    criterion: 'Concluir 5 fases de Encontre o Erro.',
    shape: 'shield',
    glyph: 'bug',
    category: 'security',
    target: 5,
    current: ({ progress }) => bugLevels(progress),
  },
  {
    id: 'curious',
    title: 'Curiosidade ativada',
    description: 'Consultou o dicionário sempre que uma palavra apareceu.',
    criterion: 'Abrir 10 termos diferentes do dicionário.',
    shape: 'circle',
    glyph: 'book-open',
    category: 'ai',
    target: 10,
    current: ({ progress }) => uniqueRefs(progress.activities, 'term_viewed'),
  },
  {
    id: 'streak-3',
    title: 'Três dias seguidos',
    description: 'Constância vale mais do que maratona.',
    criterion: 'Estudar em 3 dias consecutivos.',
    shape: 'diamond',
    glyph: 'flame',
    category: 'career',
    target: 3,
    current: ({ progress }) => progress.streak.count,
  },
  {
    id: 'explorer',
    title: 'Explorador(a)',
    description: 'Conheceu profissões diferentes antes de escolher um caminho.',
    criterion: 'Abrir a página de 5 profissões.',
    shape: 'hex',
    glyph: 'compass',
    category: 'infra',
    target: 5,
    current: ({ progress }) => uniqueRefs(progress.activities, 'profession_viewed'),
  },
  {
    id: 'learn-from-mistakes',
    title: 'Errar faz parte',
    description: 'Errou, entendeu o motivo e acertou depois. É assim que se aprende.',
    criterion: 'Acertar um conceito que você já tinha errado antes.',
    shape: 'circle',
    glyph: 'sprout',
    category: 'data',
    target: 1,
    current: ({ progress }) =>
      Object.values(progress.concepts).some((c) => c.wrong > 0 && c.correct > 0) ? 1 : 0,
  },
  {
    id: 'roadmap-5',
    title: 'Caminho aberto',
    description: 'Cinco etapas do roadmap concluídas.',
    criterion: 'Concluir 5 etapas de qualquer roadmap.',
    shape: 'diamond',
    glyph: 'route',
    category: 'dev',
    target: 5,
    current: ({ progress }) => Object.keys(progress.completedNodes).length,
  },
  {
    id: 'level-3',
    title: 'Nível 3',
    description: 'Conhecimento demonstrado em aulas, jogos e desafios.',
    criterion: 'Somar 300 XP e chegar ao nível 3.',
    shape: 'shield',
    glyph: 'trophy',
    category: 'logic',
    target: 300,
    current: ({ progress }) => (levelInfo(progress.xp).level >= 3 ? 300 : progress.xp),
  },
  {
    id: 'collector',
    title: 'Biblioteca própria',
    description: 'Começou a montar sua coleção de estudo.',
    criterion: 'Salvar 3 itens na biblioteca (profissões, aulas ou termos).',
    shape: 'hex',
    glyph: 'bookmark',
    category: 'design',
    target: 3,
    current: ({ library }) =>
      library.savedProfessions.length + library.favoriteLessons.length + library.favoriteTerms.length,
  },
];

export function achievementProgress(a: Achievement, ctx: AchievementContext) {
  const current = Math.min(a.target, a.current(ctx));
  return { current, target: a.target, ratio: current / a.target, done: current >= a.target };
}

/** Conquistas que acabaram de ser alcançadas e ainda não estão registradas. */
export function newlyUnlocked(ctx: AchievementContext): Achievement[] {
  return achievements.filter(
    (a) => !ctx.progress.achievements[a.id] && achievementProgress(a, ctx).done,
  );
}

/** Próxima conquista: a bloqueada mais próxima de ser concluída. */
export function nextAchievement(ctx: AchievementContext): Achievement | null {
  const locked = achievements.filter((a) => !ctx.progress.achievements[a.id]);
  if (locked.length === 0) return null;
  return [...locked].sort(
    (x, y) => achievementProgress(y, ctx).ratio - achievementProgress(x, ctx).ratio,
  )[0];
}
