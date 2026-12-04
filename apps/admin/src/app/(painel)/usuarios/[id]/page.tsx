import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ActionButton, ActionForm } from '@/components/ActionForms';
import { AttemptsTable } from '@/components/AttemptsTable';
import { RoleForm } from '@/components/RoleForm';
import { Card, inputClass, PageHeader, Stat, Tag } from '@/components/ui';
import { ApiError } from '@/lib/api-core';
import {
  AGE_LABELS,
  auditLabel,
  EVENT_LABELS,
  formatAgo,
  formatDate,
  GOAL_LABELS,
  INTEREST_LABELS,
  KNOWLEDGE_LABELS,
  PLAN_SOURCE_LABELS,
  planLabel,
  ROLE_HINTS,
  ROLE_LABELS,
} from '@/lib/labels';
import { api, can, requirePermission } from '@/lib/session';
import type { AdminUserDetail } from '@/lib/types';

import { approveWaiver, changeRole, denyWaiver, releaseDocument, suspendUser, unsuspendUser } from '../actions';

export const metadata: Metadata = { title: 'Conta' };

async function load(id: string): Promise<AdminUserDetail> {
  try {
    return await api<AdminUserDetail>(`/api/v1/admin/users/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) notFound();
    throw error;
  }
}

const text = (value: unknown) => (typeof value === 'string' && value ? value : null);

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-graphite-500">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePermission('users.read');
  const { id } = await params;
  const user = await load(id);
  const profile = user.profile ?? {};
  const interests = Array.isArray(profile.interests) ? (profile.interests as string[]) : [];
  const plan = user.plan_detail;
  const source = text(plan.source);
  const until = text(plan.until);
  const kid = user.age_group === 'kids';

  return (
    <>
      <nav aria-label="Caminho" className="mb-3 text-sm text-graphite-500">
        <Link href="/usuarios" className="font-semibold text-blue-600 hover:underline">
          Usuários
        </Link>{' '}
        / {user.name}
      </nav>
      <PageHeader
        title={user.name}
        description={`${user.username ? `@${user.username} · ` : ''}${user.email}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Tag tone="gray">{ROLE_LABELS[user.role]}</Tag>
            <Tag tone={user.plan_detail.plan && user.plan_detail.plan !== 'free' ? 'teal' : 'gray'}>
              {planLabel(text(plan.plan))}
            </Tag>
            {user.google_linked ? <Tag>Google</Tag> : null}
            {user.suspended ? <Tag tone="red">Suspensa</Tag> : null}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="XP" value={user.summary.xp} hint={`Nível ${user.summary.level.level}`} />
        <Stat label="Aulas concluídas" value={user.summary.lessons_completed} />
        <Stat label="Fases de jogo" value={user.summary.game_levels_completed} />
        <Stat
          label="Sequência"
          value={`${user.summary.streak} ${user.summary.streak === 1 ? 'dia' : 'dias'}`}
          hint={`Último uso: ${formatAgo(user.last_active_at).toLowerCase()}`}
        />
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="mb-3 font-bold text-navy-900">O que a pessoa fez no app</h2>
            {Object.keys(user.events_by_type).length ? (
              <ul className="mb-4 flex flex-wrap gap-2">
                {Object.entries(user.events_by_type).map(([type, n]) => (
                  <li key={type} className="rounded-xl bg-ivory-100 px-3 py-2 text-sm">
                    {EVENT_LABELS[type] ?? type}: <strong className="tabular-nums">{n.toLocaleString('pt-BR')}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-graphite-500">Ainda não fez nenhuma atividade (ou o app não sincronizou).</p>
            )}
            {user.recent_events.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <caption className="mb-2 text-left text-xs font-bold text-graphite-500 uppercase">Últimas ações</caption>
                  <thead className="border-b border-ivory-300 text-xs text-graphite-500">
                    <tr>
                      <th scope="col" className="py-2 pr-3">Quando</th>
                      <th scope="col" className="py-2 pr-3">O quê</th>
                      <th scope="col" className="py-2 pr-3">Item</th>
                      <th scope="col" className="py-2 text-right">XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-200">
                    {user.recent_events.map((event, i) => (
                      <tr key={`${event.occurred_at}-${i}`}>
                        <td className="py-2 pr-3 whitespace-nowrap text-graphite-500">{formatDate(event.occurred_at)}</td>
                        <td className="py-2 pr-3">{EVENT_LABELS[event.type] ?? event.type}</td>
                        <td className="py-2 pr-3">
                          <code className="rounded bg-ivory-200 px-1.5 py-0.5 font-mono text-xs">{event.ref_id}</code>
                        </td>
                        <td className="py-2 text-right tabular-nums">{event.xp ? `+${event.xp}` : '0'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Começo no app (onboarding)</h2>
            {user.onboarded ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <Row label="Apelido">{text(profile.nickname) ?? '—'}</Row>
                <Row label="Já sabia">{KNOWLEDGE_LABELS[text(profile.knowledge) ?? ''] ?? '—'}</Row>
                <Row label="Objetivo">{GOAL_LABELS[text(profile.goal) ?? ''] ?? '—'}</Row>
                <Row label="Interesses">
                  {interests.length ? interests.map((i) => INTEREST_LABELS[i] ?? i).join(', ') : '—'}
                </Row>
                <Row label="Meta diária">
                  {typeof profile.daily_minutes === 'number' ? `${profile.daily_minutes} min` : '—'}
                </Row>
                <Row label="Diagnóstico">
                  {typeof profile.diagnosis_score === 'number' ? `${profile.diagnosis_score} acertos` : 'Pulou'}
                </Row>
                <Row label="Concluído em">{formatDate(user.onboarded_at)}</Row>
              </dl>
            ) : (
              <p className="text-sm text-graphite-500">Ainda não terminou as perguntas do começo.</p>
            )}
            {user.bio ? (
              <p className="mt-4 rounded-xl bg-ivory-100 p-3 text-sm">
                <span className="block text-xs font-bold text-graphite-500 uppercase">Sobre</span>
                {user.bio}
              </p>
            ) : null}
          </Card>

          {user.document_attempts.length ? (
            <section aria-labelledby="tentativas">
              <h2 id="tentativas" className="mb-3 font-bold text-navy-900">
                Tentativas de conta duplicada ligadas a esta conta
              </h2>
              <AttemptsTable items={user.document_attempts} />
            </section>
          ) : null}

          {can(me, 'audit.read') || user.history.length ? (
            <Card>
              <h2 className="mb-3 font-bold text-navy-900">Alterações feitas pela equipe</h2>
              {user.history.length ? (
                <ul className="divide-y divide-ivory-200 text-sm">
                  {user.history.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-2">
                      <span>
                        <strong>{entry.actor_email ?? 'Sistema'}</strong> {auditLabel(entry.action)} esta conta
                        {typeof entry.details.from === 'string' && typeof entry.details.to === 'string'
                          ? `: ${ROLE_LABELS[entry.details.from as keyof typeof ROLE_LABELS] ?? entry.details.from} → ${ROLE_LABELS[entry.details.to as keyof typeof ROLE_LABELS] ?? entry.details.to}`
                          : ''}
                      </span>
                      <span className="text-graphite-500">{formatDate(entry.at)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-graphite-500">Nenhuma.</p>
              )}
            </Card>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Perfil no painel</h2>
            {can(me, 'users.roles') && user.id !== me.id && user.role !== 'owner' ? (
              <RoleForm current={user.role} label={`Perfil de ${user.name}`} action={changeRole.bind(null, user.id)} />
            ) : (
              <p className="text-sm">
                <strong>{ROLE_LABELS[user.role]}</strong>
                {user.id === me.id ? ' (você não muda o próprio perfil)' : null}
                {user.role === 'owner' && user.id !== me.id ? ' (dono: protegido, não dá para mudar aqui)' : null}
              </p>
            )}
            <p className="mt-3 text-xs text-graphite-500">{ROLE_HINTS[user.role]}</p>
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Conta</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <Row label="Cadastro">{formatDate(user.created_at)}</Row>
              <Row label="Idade">{AGE_LABELS[user.age_group ?? 'unknown']}</Row>
              <Row label="Entra com">
                {[user.has_password ? 'e-mail e senha' : null, user.google_linked ? 'Google' : null].filter(Boolean).join(' e ') ||
                  '—'}
              </Row>
              <Row label="Ações">{user.events.toLocaleString('pt-BR')}</Row>
            </dl>
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Identidade e segurança</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <Row label="ID público">
                <span className="font-mono">{String(user.public_id).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}</span>
              </Row>
              <Row label="País">
                {user.country ? (
                  <span className="font-mono">{user.country}</span>
                ) : (
                  <span className="text-graphite-500">Não se sabe</span>
                )}
              </Row>
              <Row label="CPF">
                {kid ? (
                  'Não se aplica (criança)'
                ) : user.document_masked ? (
                  <>
                    <span className="font-mono">{user.document_masked}</span>
                    <span className="block text-xs text-graphite-500">Confirmado em {formatDate(user.document_added_at)}</span>
                  </>
                ) : user.document_exempt ? (
                  <>
                    <Tag tone="teal">Isento (mora fora)</Tag>
                    <span className="block text-xs text-graphite-500">
                      {user.document_exempt_reason === 'manual' ? 'Liberado pela equipe' : 'Automático, pelo país'}
                    </span>
                  </>
                ) : user.document_waiver_pending ? (
                  <Tag tone="amber">Pediu isenção · aguardando a equipe</Tag>
                ) : (
                  <Tag tone="amber">Ainda não informou</Tag>
                )}
              </Row>
              <Row label="Situação">
                {user.suspended_at ? (
                  <>
                    <Tag tone="red">Suspensa</Tag>
                    <span className="block text-xs text-graphite-500">
                      {formatDate(user.suspended_at)}
                      {user.suspended_reason ? ` · “${user.suspended_reason}”` : ''}
                    </span>
                  </>
                ) : (
                  'Ativa'
                )}
              </Row>
            </dl>
            <p className="mt-3 text-xs text-graphite-500">
              O CPF não é guardado: só uma impressão dele e os 2 últimos dígitos. Uma pessoa, uma conta.
            </p>
            {can(me, 'users.roles') && user.id !== me.id && user.role !== 'owner' ? (
              <div className="mt-4 flex flex-col gap-4 border-t border-ivory-200 pt-4">
                {user.suspended_at ? (
                  <ActionButton action={unsuspendUser.bind(null, user.id)} label="Reativar conta" tone="primary" />
                ) : (
                  <ActionForm
                    action={suspendUser.bind(null, user.id)}
                    submit="Suspender conta"
                    tone="danger"
                    confirmText={`Suspender ${user.name}? A pessoa sai de todos os aparelhos e não entra mais até ser reativada.`}>
                    <label className="flex flex-col gap-1 text-sm font-semibold">
                      Motivo da suspensão
                      <input name="reason" required minLength={3} maxLength={200} placeholder="Ex.: conta duplicada" className={inputClass()} />
                    </label>
                  </ActionForm>
                )}
                {user.document_masked ? (
                  <ActionButton
                    action={releaseDocument.bind(null, user.id)}
                    label="Liberar o CPF desta conta"
                    tone="danger"
                    confirmText="Liberar o CPF? Ele fica livre para outra conta e esta conta vai pedir um CPF de novo. Use quando a dona do CPF pedir ajuda."
                  />
                ) : null}
                {!kid && !user.document_masked && user.document_waiver_pending ? (
                  <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <p className="text-sm text-graphite-700">
                      Esta conta pediu isenção do CPF (diz que mora fora e não tem CPF). Aprove só se fizer sentido —
                      quem está no Brasil deve informar o CPF.
                    </p>
                    <ActionButton
                      action={approveWaiver.bind(null, user.id)}
                      label="Aprovar isenção (não pede mais CPF)"
                      tone="primary"
                      confirmText="Aprovar a isenção? A conta deixa de pedir o CPF. Use para quem realmente mora fora."
                    />
                    <ActionButton
                      action={denyWaiver.bind(null, user.id)}
                      label="Negar o pedido"
                      tone="danger"
                      confirmText="Negar o pedido? A conta volta a precisar informar o CPF."
                    />
                  </div>
                ) : null}
                {!kid && !user.document_masked && user.document_exempt ? (
                  <ActionButton
                    action={denyWaiver.bind(null, user.id)}
                    label="Revogar a isenção do CPF"
                    tone="danger"
                    confirmText="Revogar a isenção? A conta volta a precisar informar o CPF."
                  />
                ) : null}
              </div>
            ) : null}
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Plano</h2>
            <p className="text-sm">
              <strong>{planLabel(text(plan.plan))}</strong>
              {source ? ` · ${PLAN_SOURCE_LABELS[source] ?? source}` : null}
              {until ? <span className="block text-graphite-500">Vale até {formatDate(until)}</span> : null}
            </p>
            {can(me, 'billing.read') ? (
              <Link
                href={`/pagamentos?q=${encodeURIComponent(user.email)}`}
                className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline">
                Ver pagamentos desta conta
              </Link>
            ) : null}
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">LGPD</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <Row label="Termos">
                {user.terms_version ? `versão ${user.terms_version}` : 'Não aceitou'}
                {user.terms_accepted_at ? (
                  <span className="block text-xs text-graphite-500">{formatDate(user.terms_accepted_at)}</span>
                ) : null}
              </Row>
              {kid ? (
                <Row label="Responsável">
                  {user.guardian_consent_at ? `Autorizou em ${formatDate(user.guardian_consent_at)}` : 'Sem autorização'}
                </Row>
              ) : null}
            </dl>
            <p className="mt-3 text-xs text-graphite-500">
              Baixar ou excluir os dados é a própria pessoa que faz, pelo app (direitos da LGPD).
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
