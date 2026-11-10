import type { ContentKind, ContentStatus, Role } from './types';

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
};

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
};

export const auditLabel = (action: string) => AUDIT_LABELS[action] ?? action;

export const formatDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(
        new Date(iso),
      )
    : '—';
