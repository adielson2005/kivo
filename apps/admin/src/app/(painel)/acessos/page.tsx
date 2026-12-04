import type { Metadata } from 'next';

import { ActionButton, ActionForm } from '@/components/ActionForms';
import { RoleForm } from '@/components/RoleForm';
import { Card, EmptyState, PageHeader, Tag, inputClass } from '@/components/ui';
import { ASSIGNABLE_ROLES, ROLE_HINTS, ROLE_LABELS } from '@/lib/labels';
import { api, requirePermission } from '@/lib/session';
import type { AdminStaff } from '@/lib/types';

import { changeAccessRole, grantAccess, removeAccess } from './actions';

export const metadata: Metadata = { title: 'Acessos' };

export default async function AcessosPage() {
  const me = await requirePermission('users.roles');
  const staff = await api<AdminStaff[]>('/api/v1/admin/staff');

  return (
    <>
      <PageHeader
        title="Acessos"
        description="Quem pode entrar no painel e com qual perfil. O dono é protegido: só muda pela variável KIVO_OWNER_EMAIL do servidor."
      />

      <Card className="mb-6">
        <h2 className="mb-1 font-bold text-navy-900">Dar acesso a uma conta</h2>
        <p className="mb-4 text-sm text-graphite-500">
          A pessoa precisa já ter criado a conta no app ou no site. Aqui você define o perfil dela no painel.
        </p>
        <ActionForm action={grantAccess} submit="Dar acesso" className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-graphite-900">
            E-mail da conta
            <input
              name="email"
              type="email"
              required
              autoComplete="off"
              placeholder="pessoa@exemplo.com"
              className={inputClass()}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-graphite-900">
            Perfil
            <select name="role" defaultValue="editor" aria-label="Perfil" className={inputClass(false, 'w-auto')}>
              {ASSIGNABLE_ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </label>
        </ActionForm>
      </Card>

      <h2 className="mb-3 text-sm font-bold tracking-wide text-graphite-500 uppercase">
        Quem tem acesso ({staff.length})
      </h2>
      {staff.length ? (
        <ul className="flex flex-col gap-3">
          {staff.map((member) => (
            <li key={member.id}>
              <Card className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
                    <span className="truncate">{member.name}</span>
                    {member.protected ? <Tag tone="amber">Dono · protegido</Tag> : <Tag tone="gray">{ROLE_LABELS[member.role]}</Tag>}
                    {member.id === me.id ? <Tag tone="blue">você</Tag> : null}
                    {member.suspended ? <Tag tone="red">Suspensa</Tag> : null}
                  </p>
                  <p className="truncate text-sm text-graphite-500">{member.email}</p>
                  <p className="mt-1 text-xs text-graphite-500">{ROLE_HINTS[member.role]}</p>
                </div>

                {member.protected ? (
                  <p className="shrink-0 text-xs text-graphite-500">Definido por KIVO_OWNER_EMAIL.</p>
                ) : member.id === me.id ? (
                  <p className="shrink-0 text-xs text-graphite-500">Você não muda o próprio acesso.</p>
                ) : (
                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                    <RoleForm
                      current={member.role}
                      label={`Perfil de ${member.name}`}
                      action={changeAccessRole.bind(null, member.email)}
                    />
                    <ActionButton
                      action={removeAccess.bind(null, member.email)}
                      label="Remover acesso"
                      tone="danger"
                      confirmText={`Remover o acesso de ${member.name}? A conta volta a ser aluno comum.`}
                    />
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>Ninguém com acesso ao painel ainda.</EmptyState>
      )}
    </>
  );
}
