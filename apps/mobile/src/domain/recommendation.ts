import type { AgeGroup, Goal, Interest, Knowledge } from './profile';

export type RecommendationInput = {
  ageGroup: AgeGroup | null;
  knowledge: Knowledge | null;
  goal: Goal | null;
  interests: Interest[];
  dailyMinutes: number;
  diagnosisScore: number | null;
};

export type Recommendation = {
  /** Profissão sugerida para explorar (roadmap). */
  professionId: string;
  /** Sempre começamos pelos Fundamentos, com ponto de entrada ajustado ao diagnóstico. */
  startNodeId: string;
  skipBasics: boolean;
  reasons: string[];
  firstActivities: { title: string; detail: string }[];
};

const interestToProfession: Record<Interest, string> = {
  web: 'frontend',
  mobile: 'cross-platform',
  games: 'game-dev',
  ai: 'ai-engineer',
  security: 'security-analyst',
  data: 'data-science',
  infra: 'devops',
  design: 'ux-designer',
};

const interestLabel: Record<Interest, string> = {
  web: 'sites e sistemas',
  mobile: 'apps de celular',
  games: 'jogos',
  ai: 'inteligência artificial',
  security: 'segurança digital',
  data: 'dados',
  infra: 'redes e nuvem',
  design: 'design de interfaces',
};

/**
 * Recomendação inicial. Regras simples e explicáveis — o aluno vê o porquê.
 * Nenhum conteúdo é bloqueado: a recomendação só ordena o caminho.
 */
export function recommend(input: RecommendationInput): Recommendation {
  const first = input.interests[0];
  const professionId = first
    ? interestToProfession[first]
    : input.goal === 'build'
      ? 'vibe-coder'
      : 'frontend';

  const experienced = input.knowledge === 'some' || input.knowledge === 'pro';
  const skipBasics = experienced && (input.diagnosisScore ?? 0) >= 3;
  const startNodeId = skipBasics ? 'f-bugs' : 'f-algoritmos';

  const reasons: string[] = [];
  if (first) reasons.push(`Você se interessa por ${interestLabel[first]}.`);
  if (input.knowledge === 'none' || input.knowledge === 'basic' || input.knowledge === null) {
    reasons.push('Começamos pela lógica, com exemplos do dia a dia — sem pressupor nada.');
  } else if (skipBasics) {
    reasons.push('Seu diagnóstico mostrou domínio da base: você pode pular para os desafios.');
  } else {
    reasons.push('Uma revisão rápida da base deixa o resto do caminho mais leve.');
  }
  reasons.push(`Metas de ${input.dailyMinutes} minutos por dia, no seu ritmo.`);

  const firstActivities = skipBasics
    ? [
        { title: 'Encontre o Erro', detail: 'Mini-jogo · 6 min' },
        { title: 'Checkpoint de lógica', detail: 'Avaliação · 4 min' },
        { title: 'Organize o Algoritmo: fase 4', detail: 'Do algoritmo ao código' },
      ]
    : [
        { title: 'Algoritmos no dia a dia', detail: 'Microaula · 4 min' },
        { title: 'Organize o Algoritmo', detail: 'Mini-jogo · 5 min' },
        { title: 'Variáveis', detail: 'Microaula · 5 min' },
      ];

  return { professionId, startNodeId, skipBasics, reasons, firstActivities };
}
