import type { AgeGroup, ContentKind, ContentStatus, OrgRequestStatus, Role } from './types';

export const KIND_LABELS: Record<ContentKind, string> = {
  lesson: 'Aula',
  assessment: 'Prova',
  game_level: 'Fase de jogo',
  term: 'Termo do dicionário',
  profession: 'Profissão',
  quick_challenge: 'Desafio rápido',
};

export const STATUS_LABELS: Record<ContentStatus, string> = {
  draft: 'Rascunho',
  review: 'Em revisão',
  published: 'Publicado',
  archived: 'Arquivado',
};

export const ROLE_LABELS: Record<Role, string> = {
  student: 'Aluno',
  guardian: 'Responsável',
  teacher: 'Professor',
  editor: 'Editor',
  reviewer: 'Revisor técnico',
  moderator: 'Moderador',
  support: 'Suporte',
  admin: 'Administrador',
  owner: 'Dono',
};

/** Perfis que o painel pode conceder (o dono só nasce do KIVO_OWNER_EMAIL). */
export const ASSIGNABLE_ROLES = (Object.keys(ROLE_LABELS) as Role[]).filter((role) => role !== 'owner');

/** O que cada perfil faz no painel (mostrado na tela de usuários). */
export const ROLE_HINTS: Record<Role, string> = {
  student: 'Usa o app. Sem acesso ao painel.',
  guardian: 'Acompanha um aluno. Sem acesso ao painel.',
  teacher: 'Cria e edita conteúdo; envia para revisão.',
  editor: 'Cria e edita conteúdo; envia para revisão.',
  reviewer: 'Revisa: aprova e publica, ou devolve com um comentário.',
  moderator: 'Lê o conteúdo.',
  support: 'Lê o conteúdo e consulta usuários.',
  admin: 'Tudo, inclusive perfis, arquivo e auditoria. Também não aprova o que editou.',
  owner: 'Dono: pode tudo e é protegido (o painel não mexe nele). Nasce do KIVO_OWNER_EMAIL.',
};

const AUDIT_LABELS: Record<string, string> = {
  'content.create': 'criou',
  'content.update': 'editou',
  'content.submit': 'enviou para revisão',
  'content.approve': 'aprovou e publicou',
  'content.reject': 'devolveu para ajustes',
  'content.archive': 'arquivou',
  'content.restore': 'restaurou',
  'content.import': 'importou o conteúdo do app',
  'user.role': 'mudou o perfil de',
  'user.export': 'exportou a planilha de',
  'user.suspend': 'suspendeu',
  'user.unsuspend': 'reativou',
  'user.document.release': 'liberou o CPF de',
  'billing.refund': 'pediu o reembolso do pagamento',
  'org.create': 'cadastrou a escola',
  'org.code': 'gerou um código novo para a escola',
  'org.checkout': 'gerou um link de pagamento para a escola',
  'org.activate': 'ativou manualmente a escola',
  'org.request': 'atualizou o pedido de escola',
};

/** Filtros da auditoria: o começo da ação. */
export const AUDIT_FILTERS: { value: string; label: string }[] = [
  { value: 'content.', label: 'Conteúdo' },
  { value: 'user.', label: 'Usuários' },
  { value: 'billing.', label: 'Pagamentos' },
  { value: 'org.', label: 'Escolas' },
];

export const AGE_LABELS: Record<AgeGroup | 'unknown', string> = {
  kids: 'Criança (até 12)',
  teens: 'Adolescente (13 a 17)',
  adults: 'Adulto (18+)',
  unknown: 'Não informada',
};

export const PLAN_LABELS: Record<string, string> = {
  free: 'Free',
  pro: 'Pro',
  high: 'High',
  max: 'Max',
  family: 'Família',
};

export const planLabel = (plan: string | null | undefined) => PLAN_LABELS[plan ?? 'free'] ?? plan ?? 'Free';

export const EVENT_LABELS: Record<string, string> = {
  lesson_completed: 'Aula concluída',
  game_level_completed: 'Fase de jogo',
  quick_challenge: 'Desafio rápido',
  term_viewed: 'Termo do dicionário',
  profession_viewed: 'Profissão',
  answer: 'Resposta',
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  pending: 'Aguardando pagamento',
  active: 'Ativa',
  past_due: 'Pagamento atrasado',
  canceled: 'Cancelada (vale até o fim do período)',
  expired: 'Encerrada',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  approved: 'Aprovado',
  pending: 'Pendente',
  in_process: 'Em análise',
  rejected: 'Recusado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
  charged_back: 'Contestado',
};

export const ORG_REQUEST_LABELS: Record<OrgRequestStatus, string> = {
  new: 'Novo',
  contacted: 'Respondido',
  closed: 'Encerrado',
};

export const formatMoney = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);

/** "Hoje", "ontem", "há 5 dias", ou a data. */
export function formatAgo(iso: string | null, now: Date = new Date()): string {
  if (!iso) return 'Nunca';
  const then = new Date(iso);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 1) return 'Agora';
  if (minutes < 60) return `Há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Ontem';
  if (days < 30) return `Há ${days} dias`;
  return formatDay(iso);
}

export const formatDay = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(iso))
    : '—';

export const auditLabel = (action: string) => AUDIT_LABELS[action] ?? action;

/** Porcentagem inteira, sem dividir por zero. */
export const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export const formatDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(
        new Date(iso),
      )
    : '—';

/** Escolhas do onboarding (os mesmos ids de apps/mobile/src/domain/profile.ts). */
export const KNOWLEDGE_LABELS: Record<string, string> = {
  none: 'Nunca programou',
  basic: 'Já viu um pouco',
  some: 'Já escreve código',
  pro: 'Trabalha com tecnologia',
};

export const GOAL_LABELS: Record<string, string> = {
  understand: 'Entender como a tecnologia funciona',
  build: 'Criar os próprios projetos',
  'first-job': 'Primeiro emprego na área',
  'switch-career': 'Mudar de carreira',
  deepen: 'Se aprofundar no que já faz',
};

export const INTEREST_LABELS: Record<string, string> = {
  web: 'Sites e sistemas',
  mobile: 'Apps de celular',
  games: 'Jogos',
  ai: 'Inteligência artificial',
  security: 'Segurança digital',
  data: 'Dados',
  infra: 'Redes e nuvem',
  design: 'Design de interfaces',
};

export const PLAN_SOURCE_LABELS: Record<string, string> = {
  subscription: 'assinatura própria',
  family: 'plano Família de outra conta',
  school: 'vaga de escola',
};

/** A data ainda não chegou? (prazo de escola, plano) */
export const isFuture = (iso: string | null) => (iso ? new Date(iso).getTime() > Date.now() : false);

/** Dias inteiros desde a data. */
export const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
