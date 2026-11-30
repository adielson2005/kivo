'use server';

import { revalidatePath } from 'next/cache';

import { ApiError } from '@/lib/api-core';
import { isId } from '@/lib/schemas';
import { api } from '@/lib/session';
import type { ActionState } from '@/lib/types';

/** Reembolso pelo Mercado Pago. A API confere a permissão e registra na auditoria. */
export async function refundPayment(paymentId: string): Promise<ActionState> {
  if (!isId(paymentId)) return { message: 'Pedido inválido. Recarregue a página e tente de novo.' };
  try {
    const result = await api<{ message: string }>(`/api/v1/admin/billing/payments/${paymentId}/refund`, { method: 'POST' });
    revalidatePath('/pagamentos');
    return { ok: true, message: result.message };
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message };
    throw error;
  }
}
