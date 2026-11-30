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
