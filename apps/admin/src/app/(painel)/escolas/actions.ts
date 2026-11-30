'use server';

/**
 * Escolas (plano escolar): cadastrar, gerar o código dos alunos, ativar à mão (pagamento fora
 * do Mercado Pago), gerar link de pagamento e responder pedidos. A API confere a permissão
 * (billing.manage) e registra tudo na auditoria.
 */
import { revalidatePath } from 'next/cache';

import { ApiError } from '@/lib/api-core';
import { formatMoney } from '@/lib/labels';
import {
  formValues,
  isId,
  issuesToErrors,
  ORG_REQUEST_STATUSES,
  orgActivateSchema,
  orgCheckoutSchema,
  orgSchema,
} from '@/lib/schemas';
import { api } from '@/lib/session';
import type { ActionState } from '@/lib/types';

const INVALID: ActionState = { message: 'Pedido inválido. Recarregue a página e tente de novo.' };

const failed = (error: unknown): ActionState => {
  if (error instanceof ApiError) return { message: error.message, errors: error.fields };
  throw error;
};

export async function createOrg(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = orgSchema.safeParse(formValues(form, ['name', 'kind', 'plan_id', 'seats', 'contact_email']));
  if (!parsed.success) return { message: 'Confira os campos.', errors: issuesToErrors(parsed.error) };
  try {
    await api('/api/v1/admin/orgs', { method: 'POST', body: parsed.data });
  } catch (error) {
    return failed(error);
  }
  revalidatePath('/escolas');
  return { ok: true, message: `${parsed.data.name} cadastrada. Agora gere o código dos alunos e ative as vagas.` };
}

export async function newOrgCode(orgId: string): Promise<ActionState> {
  if (!isId(orgId)) return INVALID;
  try {
    const { code } = await api<{ code: string }>(`/api/v1/admin/orgs/${orgId}/code`, { method: 'POST' });
    revalidatePath('/escolas');
    return { ok: true, message: 'Código novo (o anterior deixou de valer). Ele só aparece agora: copie e mande para a escola.', secret: code };
  } catch (error) {
    return failed(error);
  }
}

export async function activateOrg(orgId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isId(orgId)) return INVALID;
  const parsed = orgActivateSchema.safeParse(formValues(form, ['months', 'note']));
  if (!parsed.success) return { message: 'Confira os campos.', errors: issuesToErrors(parsed.error) };
  try {
    await api(`/api/v1/admin/orgs/${orgId}/activate`, { method: 'POST', body: parsed.data });
  } catch (error) {
    return failed(error);
  }
  revalidatePath('/escolas');
  return { ok: true, message: `Vagas ativadas por mais ${parsed.data.months} ${parsed.data.months === 1 ? 'mês' : 'meses'}.` };
}

export async function orgCheckout(orgId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isId(orgId)) return INVALID;
  const parsed = orgCheckoutSchema.safeParse(formValues(form, ['months']));
  if (!parsed.success) return { message: 'Confira os campos.', errors: issuesToErrors(parsed.error) };
  try {
    const { url, amount_cents } = await api<{ url: string; amount_cents: number }>(`/api/v1/admin/orgs/${orgId}/checkout`, {
      method: 'POST',
      body: parsed.data,
    });
    return {
      ok: true,
      message: `Link de ${formatMoney(amount_cents)} (Pix, cartão ou boleto). As vagas ativam sozinhas quando o Mercado Pago confirmar.`,
      secret: url,
    };
  } catch (error) {
    return failed(error);
  }
}

export async function setRequestStatus(requestId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isId(requestId)) return INVALID;
  const status = form.get('status');
  if (!ORG_REQUEST_STATUSES.includes(status as (typeof ORG_REQUEST_STATUSES)[number])) return { message: 'Escolha a situação.' };
  try {
    await api(`/api/v1/admin/org-requests/${requestId}`, { method: 'PATCH', body: { status } });
  } catch (error) {
    return failed(error);
  }
  revalidatePath('/escolas');
  revalidatePath('/');
  return { ok: true, message: 'Salvo.' };
}
