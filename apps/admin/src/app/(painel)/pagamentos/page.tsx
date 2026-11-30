import type { Metadata } from 'next';
import Link from 'next/link';

import { ActionButton } from '@/components/ActionForms';
import { Alert, EmptyState, inputClass, PageHeader, Stat, Tag, type TagTone } from '@/components/ui';
import {
  daysSince,
  formatDate,
  formatMoney,
  PAYMENT_STATUS_LABELS,
  planLabel,
  SUBSCRIPTION_STATUS_LABELS,
} from '@/lib/labels';
import { one } from '@/lib/schemas';
import { api, can, requirePermission } from '@/lib/session';
import type { PaymentRow, SubscriptionRow } from '@/lib/types';

import { refundPayment } from './actions';

export const metadata: Metadata = { title: 'Pagamentos' };

const PAYMENT_TONES: Record<string, TagTone> = { approved: 'teal', refunded: 'gray', rejected: 'red', charged_back: 'red' };
const SUB_TONES: Record<string, TagTone> = { active: 'teal', past_due: 'amber', pending: 'gray', expired: 'gray', canceled: 'amber' };
/** Direito de arrependimento (CDC, art. 49): 7 dias. Depois disso o painel ainda deixa, mas avisa. */
const REGRET_DAYS = 7;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const me = await requirePermission('billing.read');
  const q = one((await searchParams).q)?.trim().toLowerCase().slice(0, 100) || undefined;
  const [payments, subscriptions] = await Promise.all([
    api<PaymentRow[]>('/api/v1/admin/billing/payments', { query: { limit: 500 } }),
    api<SubscriptionRow[]>('/api/v1/admin/billing/subscriptions', { query: { limit: 500 } }),
  ]);
  const match = (email: string | null) => !q || (email ?? '').toLowerCase().includes(q);
  const shownPayments = payments.filter((p) => match(p.email));
  const shownSubs = subscriptions.filter((s) => match(s.email));
  const manage = can(me, 'billing.manage');

  const approved = payments.filter((p) => p.status === 'approved');
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const thisMonth = approved.filter((p) => new Date(p.created_at) >= monthStart);
  const activeSubs = subscriptions.filter((s) => s.status === 'active' || s.status === 'past_due');

  return (
    <>
      <PageHeader
        title="Pagamentos"
        description="Assinaturas e pagamentos confirmados pelo Mercado Pago. Nenhum dado de cartão passa pelo Kivo Lab."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Assinaturas ativas" value={activeSubs.length} />
        <Stat label="Recebido este mês" value={formatMoney(thisMonth.reduce((sum, p) => sum + p.amount_cents, 0))} hint={`${thisMonth.length} pagamento(s)`} />
        <Stat label="Recebido no total" value={formatMoney(approved.reduce((sum, p) => sum + p.amount_cents, 0))} hint={`${approved.length} pagamento(s) aprovados`} />
        <Stat label="Reembolsados" value={payments.filter((p) => p.status === 'refunded').length} />
      </div>

      <form method="get" className="mb-6 flex flex-wrap gap-3">
        <input name="q" defaultValue={q ?? ''} placeholder="E-mail da conta" aria-label="Buscar por e-mail" className={inputClass(false, 'w-full max-w-sm')} />
        <button type="submit" className="min-h-11 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-ivory-50">
          Buscar
        </button>
        {q ? (
          <Link href="/pagamentos" className="min-h-11 content-center px-2 text-sm font-semibold text-blue-600 hover:underline">
            Limpar
          </Link>
        ) : null}
      </form>

      <h2 className="mb-3 text-lg font-bold text-navy-900">Assinaturas</h2>
      {shownSubs.length ? (
        <div className="mb-8 overflow-x-auto rounded-2xl border border-ivory-300 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-ivory-300 bg-ivory-50 text-xs font-bold text-graphite-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Conta</th>
                <th scope="col" className="px-4 py-3">Plano</th>
                <th scope="col" className="px-4 py-3">Situação</th>
                <th scope="col" className="px-4 py-3">Vale até</th>
                <th scope="col" className="px-4 py-3">Desde</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {shownSubs.map((sub) => (
                <tr key={sub.id}>
                  <td className="px-4 py-3">{sub.email ?? 'Conta excluída'}</td>
                  <td className="px-4 py-3">
                    {planLabel(sub.plan_id)}
                    <span className="block text-xs text-graphite-500">{sub.mode === 'recurring' ? 'Mensal no cartão' : 'Pré-pago'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Tag tone={SUB_TONES[sub.status] ?? 'gray'}>{SUBSCRIPTION_STATUS_LABELS[sub.status] ?? sub.status}</Tag>
                    {sub.renews ? <span className="block pt-1 text-xs text-graphite-500">Renova sozinha</span> : null}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(sub.current_period_end)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-graphite-500">{formatDate(sub.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mb-8">
          <EmptyState>{q ? 'Nenhuma assinatura para essa busca.' : 'Nenhuma assinatura ainda.'}</EmptyState>
        </div>
      )}

      <h2 className="mb-3 text-lg font-bold text-navy-900">Pagamentos</h2>
      {manage ? (
        <div className="mb-3">
          <Alert>
            Reembolso: o Mercado Pago devolve o valor e o acesso pago sai quando ele confirmar. Até {REGRET_DAYS} dias da compra é
            direito de arrependimento (CDC, art. 49).
          </Alert>
        </div>
      ) : null}
      {shownPayments.length ? (
        <div className="overflow-x-auto rounded-2xl border border-ivory-300 bg-white">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="border-b border-ivory-300 bg-ivory-50 text-xs font-bold text-graphite-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Quando</th>
                <th scope="col" className="px-4 py-3">Quem pagou</th>
                <th scope="col" className="px-4 py-3 text-right">Valor</th>
                <th scope="col" className="px-4 py-3">Situação</th>
                <th scope="col" className="px-4 py-3">Id no Mercado Pago</th>
                {manage ? <th scope="col" className="px-4 py-3"><span className="sr-only">Ações</span></th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {shownPayments.map((payment) => {
                const days = daysSince(payment.created_at);
                return (
                  <tr key={payment.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-graphite-500">{formatDate(payment.created_at)}</td>
                    <td className="px-4 py-3">
                      {payment.email ?? (payment.org_id ? 'Escola' : 'Conta excluída')}
                      {payment.method ? <span className="block text-xs text-graphite-500">{payment.method}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatMoney(payment.amount_cents)}</td>
                    <td className="px-4 py-3">
                      <Tag tone={PAYMENT_TONES[payment.status] ?? 'gray'}>{PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}</Tag>
                    </td>
                    <td className="px-4 py-3">
                      <code className="font-mono text-xs">{payment.provider_payment_id}</code>
                    </td>
                    {manage ? (
                      <td className="px-4 py-3">
                        {payment.status === 'approved' ? (
                          <ActionButton
                            action={refundPayment.bind(null, payment.id)}
                            label="Reembolsar"
                            tone="danger"
                            confirmText={`Reembolsar ${formatMoney(payment.amount_cents)}${payment.email ? ` de ${payment.email}` : ''}?${days > REGRET_DAYS ? ` A compra tem ${days} dias (passou dos ${REGRET_DAYS} do arrependimento).` : ''}`}
                          />
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState>{q ? 'Nenhum pagamento para essa busca.' : 'Nenhum pagamento ainda.'}</EmptyState>
      )}
    </>
  );
}
