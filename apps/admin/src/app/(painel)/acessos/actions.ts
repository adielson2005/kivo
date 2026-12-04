'use server';

import { revalidatePath } from 'next/cache';

import { ApiError } from '@/lib/api-core';
import { ASSIGNABLE_ROLES, ROLE_LABELS } from '@/lib/labels';
import { api } from '@/lib/session';
import type { ActionState, Role } from '@/lib/types';

/** Concede, muda ou remove (role=student) o acesso de uma conta pelo e-mail. */
async function setAccess(email: string, role: string, done: string): Promise<ActionState> {
  if (!(ASSIGNABLE_ROLES as readonly string[]).includes(role)) return { message: 'Escolha um perfil.' };
  try {
    await api('/api/v1/admin/access', { method: 'POST', body: { email, role } });
  } catch (error) {
    if (error instanceof ApiError) return { message: error.message };
    throw error;
  }
  revalidatePath('/acessos');
  revalidatePath('/usuarios');
  return { ok: true, message: done };
}

/** Dar acesso a uma conta já existente (formulário "Dar acesso"). */
export async function grantAccess(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = (form.get('email') ?? '').toString().trim().toLowerCase();
  const role = (form.get('role') ?? '').toString();
  if (!email || !email.includes('@')) return { errors: { email: 'Digite o e-mail da conta.' } };
  return setAccess(email, role, `Acesso concedido a ${email} como ${ROLE_LABELS[role as Role] ?? role}.`);
}

/** Mudar o perfil de quem já tem acesso (seletor na linha). */
export async function changeAccessRole(email: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const role = (form.get('role') ?? '').toString();
  return setAccess(email, role, `Perfil de ${email} alterado para ${ROLE_LABELS[role as Role] ?? role}.`);
}

/** Tirar o acesso ao painel: a conta volta a ser aluno comum. */
export async function removeAccess(email: string): Promise<ActionState> {
  return setAccess(email, 'student', `${email} não tem mais acesso ao painel.`);
}
