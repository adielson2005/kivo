/**
 * Planos de assinatura (seção 19 da especificação).
 *
 * Preços e benefícios são DADOS: no produto final vêm do backend e são
 * editados no painel administrativo. Regras que nunca mudam:
 *  - nenhuma profissão, roadmap, aula essencial, avaliação ou conteúdo avançado é bloqueado;
 *  - XP, ranking e certificados não dependem de plano;
 *  - limites só existem para recursos com custo operacional (IA, armazenamento, laboratórios).
 */

export type PlanId = 'free' | 'pro' | 'high' | 'max';
export type Billing = 'monthly' | 'annual';

export type Plan = {
  id: PlanId;
  name: string;
  pitch: string;
  /** Preço em centavos de real. */
  monthlyCents: number;
  annualCents: number;
  highlights: string[];
};

export const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    pitch: 'Todo o conhecimento fundamental, para sempre.',
    monthlyCents: 0,
    annualCents: 0,
    highlights: [
      'Todas as profissões e roadmaps',
      'Aulas, exercícios, mini-jogos e avaliações',
      'Dicionário completo',
      'Certificados internos',
      'Tutor de IA com limite diário',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    pitch: 'Estude offline e organize do seu jeito.',
    monthlyCents: 1490,
    annualCents: 14900,
    highlights: ['Tudo do Free', 'Downloads para estudar offline', 'Coleções personalizadas', 'Mais uso do tutor de IA', 'Relatórios detalhados'],
  },
  {
    id: 'high',
    name: 'High',
    pitch: 'Mais capacidade para projetos e entrevistas.',
    monthlyCents: 2490,
    annualCents: 24900,
    highlights: ['Tudo do Pro', 'Limites maiores de IA e armazenamento', 'Simulador de entrevistas ampliado', 'Mais capacidade de laboratório', 'Organização avançada de projetos'],
  },
  {
    id: 'max',
    name: 'Max',
    pitch: 'A maior capacidade para preparação profissional.',
    monthlyCents: 3990,
    annualCents: 39900,
    highlights: ['Tudo do High', 'Maior limite de IA e armazenamento', 'Capacidade máxima de laboratório', 'Relatórios completos', 'Acesso antecipado a novidades'],
  },
];

/**
 * Plano Família: os benefícios do Pro para o titular e até 4 contas (filhos, por exemplo).
 * Um adulto assina e convida as outras contas por código. Mesmo preço do servidor
 * (services/api/src/kivo_api/billing/offers.py — um teste confere).
 */
export const familyPlan = {
  id: 'family',
  name: 'Família',
  pitch: 'O Pro para até 5 contas: você e mais 4.',
  monthlyCents: 2990,
  annualCents: 29900,
  highlights: ['Benefícios do Pro em cada conta', 'Até 4 contas convidadas por código', 'Ideal para responsáveis com filhos'],
} as const;

/** Plano escolar: por aluno (vaga) por mês. A escola recebe um código para os alunos entrarem. */
export const SCHOOL_SEAT_MONTHLY_CENTS = 490;

/** Comparação lado a lado. `true` = incluído; `false` = não incluído; texto = nível. */
export type FeatureValue = boolean | string;
export type Feature = { label: string; values: Record<PlanId, FeatureValue> };

export const features: Feature[] = [
  { label: 'Profissões, roadmaps e aulas', values: { free: true, pro: true, high: true, max: true } },
  { label: 'Mini-jogos e avaliações', values: { free: true, pro: true, high: true, max: true } },
  { label: 'Dicionário completo', values: { free: true, pro: true, high: true, max: true } },
  { label: 'Certificados internos', values: { free: true, pro: true, high: true, max: true } },
  { label: 'Tutor de IA', values: { free: 'Limitado', pro: 'Maior', high: 'Ampliado', max: 'Máximo' } },
  { label: 'Downloads offline', values: { free: false, pro: true, high: true, max: true } },
  { label: 'Armazenamento', values: { free: 'Básico', pro: 'Mais', high: 'Maior', max: 'Máximo' } },
  { label: 'Laboratórios', values: { free: 'Gratuitos', pro: 'Gratuitos', high: 'Mais capacidade', max: 'Capacidade máxima' } },
  { label: 'Relatórios', values: { free: false, pro: 'Detalhados', high: 'Avançados', max: 'Completos' } },
  { label: 'Simulador de entrevistas', values: { free: 'Básico', pro: 'Básico', high: 'Ampliado', max: 'Ampliado' } },
  { label: 'Acesso antecipado', values: { free: false, pro: false, high: false, max: true } },
];

/** O que nunca depende de assinatura — mostrado na tela de planos. */
export const alwaysFree = [
  'Profissões e roadmaps',
  'Aulas essenciais e conteúdos avançados',
  'Avaliações e certificados (mesmos critérios em todos os planos)',
  'Dicionário completo',
  'XP e ranking — nunca à venda',
];

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Formata centavos em reais, ex.: 1490 → "R$ 14,90". */
export function formatBRL(cents: number): string {
  return brl.format(cents / 100).replace(/ /g, ' ');
}

/** Preço exibido para o ciclo escolhido. */
export function priceFor(plan: Plan, billing: Billing): { main: string; suffix: string; note?: string } {
  if (plan.monthlyCents === 0) return { main: 'Grátis', suffix: '' };
  if (billing === 'monthly') return { main: formatBRL(plan.monthlyCents), suffix: '/mês' };
  return {
    main: formatBRL(plan.annualCents),
    suffix: '/ano',
    note: `equivale a ${formatBRL(Math.round(plan.annualCents / 12))}/mês`,
  };
}

/** Economia do plano anual em relação a 12 meses no mensal (0–1). */
export function annualSavings(plan: Plan): number {
  if (plan.monthlyCents === 0) return 0;
  return 1 - plan.annualCents / (plan.monthlyCents * 12);
}

export const planById = (id: PlanId) => plans.find((p) => p.id === id)!;
