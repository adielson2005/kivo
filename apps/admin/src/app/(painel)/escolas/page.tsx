import type { Metadata } from 'next';

import { ActionButton, ActionForm } from '@/components/ActionForms';
import { Card, EmptyState, inputClass, PageHeader, Tag } from '@/components/ui';
import { formatDate, formatDay, isFuture, ORG_REQUEST_LABELS, percent, planLabel } from '@/lib/labels';
import { ORG_REQUEST_STATUSES } from '@/lib/schemas';
import { api, can, requirePermission } from '@/lib/session';
import type { Org, OrgRequest } from '@/lib/types';

import { activateOrg, createOrg, newOrgCode, orgCheckout, setRequestStatus } from './actions';

export const metadata: Metadata = { title: 'Escolas' };

const label = 'flex flex-col gap-1 text-sm font-semibold';

export default async function SchoolsPage() {
  const me = await requirePermission('billing.read');
  const manage = can(me, 'billing.manage');
  const [orgs, requests] = await Promise.all([
    api<Org[]>('/api/v1/admin/orgs'),
    api<OrgRequest[]>('/api/v1/admin/org-requests'),
  ]);
  const open = requests.filter((r) => r.status === 'new');

  return (
    <>
      <PageHeader
        title="Escolas"
        description="Plano escolar: cada escola tem vagas, um código para os alunos entrarem e um prazo. Pedidos de proposta chegam pelo app."
      />

      <section aria-labelledby="pedidos" className="mb-10">
        <h2 id="pedidos" className="mb-3 text-lg font-bold text-navy-900">
          Pedidos de proposta {open.length ? <Tag tone="amber">{`${open.length} sem resposta`}</Tag> : null}
        </h2>
        {requests.length ? (
          <ul className="flex flex-col gap-3">
            {requests.map((request) => (
              <li key={request.id}>
                <Card className={request.status === 'new' ? 'border-amber-700/40' : undefined}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-bold text-navy-900">
                        {request.institution} <span className="font-normal text-graphite-500">· {request.city}</span>
                      </p>
                      <p className="text-sm text-graphite-700">
                        {request.contact_name} ·{' '}
                        <a href={`mailto:${request.contact_email}`} className="font-semibold text-blue-600 hover:underline">
                          {request.contact_email}
                        </a>{' '}
                        · {request.students.toLocaleString('pt-BR')} alunos
                      </p>
                      {request.message ? <p className="mt-2 rounded-xl bg-ivory-100 p-3 text-sm">“{request.message}”</p> : null}
                      <p className="mt-2 text-xs text-graphite-500">Pedido em {formatDate(request.created_at)}</p>
                    </div>
                    {manage ? (
                      <ActionForm
                        action={setRequestStatus.bind(null, request.id)}
                        submit="Salvar"
                        tone="quiet"
                        className="flex flex-wrap items-center gap-2">
                        <select
                          key={request.status}
                          name="status"
                          defaultValue={request.status}
                          aria-label={`Situação do pedido de ${request.institution}`}
                          className={inputClass(false, 'w-auto')}>
                          {ORG_REQUEST_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {ORG_REQUEST_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </ActionForm>
                    ) : (
                      <Tag tone={request.status === 'new' ? 'amber' : 'gray'}>{ORG_REQUEST_LABELS[request.status]}</Tag>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>Nenhum pedido ainda.</EmptyState>
        )}
      </section>

      <section aria-labelledby="escolas" className="mb-10">
        <h2 id="escolas" className="mb-3 text-lg font-bold text-navy-900">
          Escolas cadastradas
        </h2>
        {orgs.length ? (
          <ul className="flex flex-col gap-4">
            {orgs.map((org) => {
              const active = isFuture(org.active_until);
              return (
                <li key={org.id}>
                  <Card>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-bold text-navy-900">{org.name}</p>
                        <p className="text-sm text-graphite-500">
                          {org.kind === 'school' ? 'Escola' : 'Empresa'} · plano {planLabel(org.plan_id)}
                          {org.contact_email ? ` · ${org.contact_email}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Tag tone={active ? 'teal' : 'amber'}>
                          {active ? `Ativa até ${formatDay(org.active_until)}` : org.active_until ? 'Vencida' : 'Ainda não ativada'}
                        </Tag>
                        <Tag tone={org.has_code ? 'blue' : 'gray'}>{org.has_code ? 'Tem código' : 'Sem código'}</Tag>
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold">Vagas usadas</span>
                        <span className="tabular-nums">
                          {org.used.toLocaleString('pt-BR')} de {org.seats.toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <div
                        className="mt-1 h-2 overflow-hidden rounded-full bg-ivory-200"
                        role="meter"
                        aria-label="Vagas usadas"
                        aria-valuemin={0}
                        aria-valuemax={org.seats}
                        aria-valuenow={org.used}>
                        <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, percent(org.used, org.seats))}%` }} />
                      </div>
                    </div>
                    {manage ? (
                      <div className="mt-5 grid gap-5 border-t border-ivory-200 pt-5 lg:grid-cols-3">
                        <div>
                          <h3 className="mb-2 text-sm font-bold">Código dos alunos</h3>
                          <ActionButton
                            action={newOrgCode.bind(null, org.id)}
                            label={org.has_code ? 'Gerar código novo' : 'Gerar código'}
                            confirmText={org.has_code ? 'O código atual deixa de valer (quem já entrou continua). Gerar outro?' : undefined}
                          />
                        </div>
                        <ActionForm action={orgCheckout.bind(null, org.id)} submit="Gerar link de pagamento" tone="quiet">
                          <h3 className="text-sm font-bold">Cobrar pelo Mercado Pago</h3>
                          <label className={label}>
                            Meses
                            <input name="months" type="number" min={1} max={24} defaultValue={12} className={inputClass()} />
                          </label>
                        </ActionForm>
                        <ActionForm
                          action={activateOrg.bind(null, org.id)}
                          submit="Ativar vagas"
                          tone="quiet"
                          confirmText="Ativar as vagas sem passar pelo Mercado Pago? Fica registrado na auditoria.">
                          <h3 className="text-sm font-bold">Pagou por fora (empenho, transferência)</h3>
                          <label className={label}>
                            Meses
                            <input name="months" type="number" min={1} max={36} defaultValue={12} className={inputClass()} />
                          </label>
                          <label className={label}>
                            Como foi pago
                            <input name="note" maxLength={200} placeholder="Ex.: nota de empenho nº 123" className={inputClass()} />
                          </label>
                        </ActionForm>
                      </div>
                    ) : null}
                  </Card>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState>Nenhuma escola cadastrada.</EmptyState>
        )}
      </section>

      {manage ? (
        <Card>
          <h2 className="mb-4 text-lg font-bold text-navy-900">Cadastrar escola</h2>
          <ActionForm action={createOrg} submit="Cadastrar" className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Nome
              <input name="name" required maxLength={120} className={inputClass()} />
            </label>
            <label className={label}>
              E-mail de contato (opcional)
              <input name="contact_email" type="email" maxLength={254} className={inputClass()} />
            </label>
            <label className={label}>
              Tipo
              <select name="kind" defaultValue="school" className={inputClass()}>
                <option value="school">Escola</option>
                <option value="company">Empresa</option>
              </select>
            </label>
            <label className={label}>
              Plano
              <select name="plan_id" defaultValue="pro" className={inputClass()}>
                <option value="pro">Pro</option>
                <option value="high">High</option>
                <option value="max">Max</option>
              </select>
            </label>
            <label className={label}>
              Vagas
              <input name="seats" type="number" min={1} max={100000} defaultValue={30} className={inputClass()} />
            </label>
          </ActionForm>
        </Card>
      ) : null}
    </>
  );
}
