import type { Me, Perm } from './types';

type NavItem = { href: string; label: string; needs: Perm[] };

/** Menu do painel. Cada item aparece para quem tem pelo menos uma das permissões. */
const NAV: NavItem[] = [
  { href: '/', label: 'Início', needs: ['panel'] },
  { href: '/conteudo', label: 'Conteúdo', needs: ['content.read'] },
  { href: '/revisao', label: 'Revisão', needs: ['content.review', 'content.edit'] },
  { href: '/usuarios', label: 'Usuários e perfis', needs: ['users.read'] },
  { href: '/acessos', label: 'Acessos', needs: ['users.roles'] },
  { href: '/seguranca', label: 'Segurança', needs: ['users.read'] },
  { href: '/pagamentos', label: 'Pagamentos', needs: ['billing.read'] },
  { href: '/escolas', label: 'Escolas', needs: ['billing.read'] },
  { href: '/auditoria', label: 'Auditoria', needs: ['audit.read'] },
];

export const navFor = (me: Pick<Me, 'permissions'>) =>
  NAV.filter((item) => item.needs.some((perm) => me.permissions.includes(perm)));
