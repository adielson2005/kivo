/**
 * Planos pagos (Mercado Pago), pela API do Kivo Lab.
 *
 * - O app só escolhe a oferta (`offer_id`): preço, prazo e formas de pagamento vêm do servidor.
 * - O pagamento acontece no checkout do Mercado Pago: dados de cartão nunca passam pelo app nem
 *   pela API do Kivo Lab.
 * - O plano só muda quando o Mercado Pago confirma para o servidor (aviso assinado). O app nunca
 *   "libera" um plano sozinho — e, sem a API, não há compra (nada é simulado).
 */
import { isRemoteAccount, useSession } from '@/store/session';

import { ApiError, authed, messageOf, request } from './api';
import { apiEnabled, paidPlansOpen } from './config';

export type OfferKind = 'subscription' | 'payment';
export type PayMethod = 'card' | 'pix' | 'boleto';
export type PaidPlanId = 'pro' | 'high' | 'max' | 'family';

export type Offer = {
  id: string;
  plan: PaidPlanId;
  plan_name: string;
  kind: OfferKind;
  months: number;
  amount_cents: number;
  methods: PayMethod[];
  label: string;
};

export type Offers = { enabled: boolean; offers: Offer[]; family_max_members: number; school_seat_monthly_cents: number };

export type SubscriptionInfo = {
  id: string;
  plan_id: PaidPlanId;
  plan_name: string;
  mode: 'recurring' | 'prepaid';
  status: 'pending' | 'active' | 'past_due' | 'canceled' | 'expired';
  current_period_end: string | null;
  renews: boolean;
  canceled_at: string | null;
};

export type MyPlan = {
  plan: 'free' | 'pro' | 'high' | 'max';
  plan_name: string;
  source: 'subscription' | 'family' | 'school' | null;
  until: string | null;
  subscriptions: SubscriptionInfo[];
  family:
    | { role: 'owner'; members: { id: string; name: string }[]; max: number; active: boolean }
    | { role: 'member'; owner_name: string; active: boolean }
    | null;
  school: { name: string; until: string | null; active: boolean } | null;
  billing_enabled: boolean;
};

export type Result<T> = { ok: true; value: T } | { ok: false; message: string; errors?: Record<string, string> };

async function attempt<T>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, value: await work() };
  } catch (error) {
    return { ok: false, message: messageOf(error), errors: error instanceof ApiError ? error.fields : undefined };
  }
}

const signedIn = () => isRemoteAccount(useSession.getState().session);

export const billing = {
  available: () => apiEnabled(),

  offers: () => attempt(() => request<Offers>('/api/v1/billing/offers')),

  /** Plano da conta (null: visitante, conta só do aparelho ou sem API). */
  async myPlan(): Promise<MyPlan | null> {
    if (!signedIn()) return null;
    const out = await attempt(() => authed<MyPlan>('/api/v1/me/plan'));
    return out.ok ? out.value : null;
  },

  /** Endereço do checkout do Mercado Pago para a oferta escolhida. */
  checkout: (offerId: string): Promise<Result<string>> =>
    paidPlansOpen()
      ? attempt(async () => (await authed<{ url: string }>('/api/v1/billing/checkout', { method: 'POST', body: { offer_id: offerId } })).url)
      : Promise.resolve({ ok: false, message: 'Os planos pagos estão fechados por enquanto.' }),

  checkoutStatus: (id: string) => attempt(() => authed<{ id: string; status: string }>(`/api/v1/billing/checkout/${encodeURIComponent(id)}`)),

  cancel: (subscriptionId: string) =>
    attempt(() => authed<SubscriptionInfo>('/api/v1/billing/cancel', { method: 'POST', body: { subscription_id: subscriptionId } })),

  familyInvite: () => attempt(() => authed<{ code: string; expires_at: string }>('/api/v1/family/invites', { method: 'POST' })),
  familyRemove: (memberId: string) => attempt(() => authed(`/api/v1/family/members/${encodeURIComponent(memberId)}`, { method: 'DELETE' })),
  familyLeave: () => attempt(() => authed('/api/v1/family/leave', { method: 'POST' })),
  schoolLeave: () => attempt(() => authed('/api/v1/school/leave', { method: 'POST' })),

  /** Código de convite: família (8 caracteres) ou escola (10). */
  redeem(code: string) {
    const clean = code.replace(/[^0-9a-z]/gi, '').toUpperCase();
    const path = clean.length === 10 ? '/api/v1/school/join' : '/api/v1/family/join';
    return attempt(() => authed<MyPlan>(path, { method: 'POST', body: { code: clean } }));
  },

  schoolRequest: (body: { institution: string; contact_name: string; contact_email: string; city: string; students: number; message?: string }) =>
    attempt(() => authed<{ message: string }>('/api/v1/school/requests', { method: 'POST', body })),
};

const DATE = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
export const formatDate = (iso: string | null) => (iso ? DATE.format(new Date(iso)) : '');

export const METHOD_LABEL: Record<PayMethod, string> = { card: 'cartão', pix: 'Pix', boleto: 'boleto' };
