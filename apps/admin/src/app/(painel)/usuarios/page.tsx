import type { Metadata } from 'next';

import { RoleForm } from '@/components/RoleForm';
import { Card, EmptyState, inputClass, PageHeader } from '@/components/ui';
import { formatDate, ROLE_HINTS, ROLE_LABELS } from '@/lib/labels';
import { one } from '@/lib/schemas';
import { api, can, requirePermission } from '@/lib/session';
import type { AdminUser, Page, Role } from '@/lib/types';

import { changeRole } from './actions';

export const metadata: Metadata = { title: 'Usuários e perfis' };

const ROLES = Object.keys(ROLE_LABELS) as Role[];

type Search = Record<'q' | 'perfil', string | string[] | undefined>;

export default async function UsersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requirePermission('users.read');
  const search = await searchParams;
  const q = one(search.q);
  const perfil = one(search.perfil);
  const role = ROLES.includes(perfil as Role) ? (perfil as Role) : undefined;
  const users = await api<Page<AdminUser>>('/api/v1/admin/users', {
    query: { q: q?.trim().slice(0, 100) || undefined, role, limit: 100 },
  });
  const manage = can(me, 'users.roles');

  return (
    <>
      <PageHeader
        title="Usuários e perfis"
        description="O perfil decide o que cada pessoa faz no painel. Toda mudança entra na auditoria."
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <form method="get" className="mb-4 flex flex-wrap gap-3">
            <input name="q" defaultValue={q ?? ''} placeholder="Nome ou e-mail" className={inputClass(false, 'w-full max-w-xs')} aria-label="Buscar" />
            <select name="perfil" defaultValue={role ?? ''} className={inputClass(false, 'w-auto')} aria-label="Perfil">
              <option value="">Todos os perfis</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
            <button type="submit" className="min-h-11 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-ivory-50">
              Filtrar
            </button>
          </form>
          {users.items.length ? (
            <ul className="divide-y divide-ivory-200 rounded-2xl border border-ivory-300 bg-white">
              {users.items.map((user) => (
                <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-navy-900">{user.name}</p>
                    <p className="text-sm text-graphite-500">
                      {user.email} · desde {formatDate(user.created_at)}
                    </p>
                  </div>
                  {manage && user.id !== me.id ? (
                    <RoleForm current={user.role} label={`Perfil de ${user.name}`} action={changeRole.bind(null, user.id)} />
                  ) : (
                    <span className="rounded-full bg-ivory-200 px-3 py-1 text-sm font-semibold">
                      {ROLE_LABELS[user.role]}
                      {user.id === me.id ? ' (você)' : ''}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>Ninguém com esses filtros.</EmptyState>
          )}
          {users.total > users.items.length ? (
            <p className="mt-3 text-sm text-graphite-500">
              Mostrando {users.items.length} de {users.total.toLocaleString('pt-BR')}. Use a busca para achar alguém.
            </p>
          ) : null}
        </div>
        <Card>
          <h2 className="mb-3 font-bold text-navy-900">O que cada perfil faz</h2>
          <dl className="flex flex-col gap-3 text-sm">
            {ROLES.map((r) => (
              <div key={r}>
                <dt className="font-semibold">{ROLE_LABELS[r]}</dt>
                <dd className="text-graphite-500">{ROLE_HINTS[r]}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </>
  );
}
