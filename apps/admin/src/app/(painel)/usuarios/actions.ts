'use server';

import { revalidatePath } from 'next/cache';

import { ApiError } from '@/lib/api-core';
import { ROLE_LABELS } from '@/lib/labels';
import { isId } from '@/lib/schemas';
import { api } from '@/lib/session';
import type { ActionState, Role } from '@/lib/types';

const ROLES = Object.keys(ROLE_LABELS) as Role[];

export async function changeRole(userId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isId(userId)) return { message: 'Pedido inválido. Recarregue a página e tente de novo.' };
  const role = form.get('role');
  if (typeof role !== 'string' || !ROLES.includes(role as Role)) return { message: 'Escolha um perfil.' };
  try {
    await api(`/api/v1/admin/users/${userId}`, { method: 'PATCH', body: { role } });
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message };
    throw error;
  }
  revalidatePath('/usuarios');
  revalidatePath(`/usuarios/${userId}`);
  return { ok: true, message: `Perfil alterado para ${ROLE_LABELS[role as Role]}.` };
}

async function run(userId: string, path: string, init: { method: 'POST' | 'DELETE'; body?: unknown }, done: string): Promise<ActionState> {
  if (!isId(userId)) return { message: 'Pedido inválido. Recarregue a página e tente de novo.' };
  try {
    await api(`/api/v1/admin/users/${userId}${path}`, init);
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message };
    throw error;
  }
  revalidatePath('/usuarios');
  revalidatePath(`/usuarios/${userId}`);
  revalidatePath('/seguranca');
  return { ok: true, message: done };
}

/** Suspender: a conta sai de todos os aparelhos, não entra mais e some para os amigos. */
export async function suspendUser(userId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const reason = form.get('reason');
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text.length < 3 || text.length > 200) return { errors: { reason: 'Escreva o motivo (3 a 200 letras).' } };
  return run(userId, '/suspend', { method: 'POST', body: { reason: text } }, 'Conta suspensa.');
}

export async function unsuspendUser(userId: string): Promise<ActionState> {
  return run(userId, '/unsuspend', { method: 'POST' }, 'Conta reativada.');
}

/** Liberar o CPF desta conta (ex.: alguém usou o CPF de outra pessoa). A conta volta a pedir CPF. */
export async function releaseDocument(userId: string): Promise<ActionState> {
  return run(userId, '/document', { method: 'DELETE' }, 'CPF liberado. A conta vai pedir um CPF de novo.');
}

/** Aprovar a isenção do CPF (a pessoa mora fora e não tem CPF). A conta deixa de pedir CPF. */
export async function approveWaiver(userId: string): Promise<ActionState> {
  return run(userId, '/document/waiver/approve', { method: 'POST' }, 'Isenção aprovada. A conta não pede mais CPF.');
}

/** Negar o pedido (ou revogar a isenção manual): a conta volta a precisar do CPF. */
export async function denyWaiver(userId: string): Promise<ActionState> {
  return run(userId, '/document/waiver/deny', { method: 'POST' }, 'Pedido negado. A conta vai pedir o CPF.');
}
