'use server';

/**
 * Ações de conteúdo. Cada uma só repassa à API, que confere permissão, revisão por outra
 * pessoa, versão e registro de auditoria — o painel não repete essas regras.
 * Deu certo: volta para a página do item com um aviso (`?feito=`). Deu errado: devolve o
 * erro para o formulário mostrar.
 */
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { ApiError } from '@/lib/api-core';
import { contentSchema, issuesToErrors, newContentSchema, parseJsonObject, reviewNoteSchema } from '@/lib/schemas';
import { api } from '@/lib/session';
import type { ActionState, ContentDetail } from '@/lib/types';

const failed = (error: unknown): ActionState => {
  if (error instanceof ApiError) return { message: error.message, errors: error.fields };
  throw error;
};

function done(id: string, what: string): never {
  revalidatePath('/', 'layout');
  redirect(`/conteudo/${id}?feito=${what}`);
}

export async function createContent(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = newContentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: 'Confira os campos.', errors: issuesToErrors(parsed.error) };
  const data = parseJsonObject(parsed.data.data);
  if (!data.ok) return { errors: { data: data.message } };

  let item: ContentDetail;
  try {
    item = await api<ContentDetail>('/api/v1/admin/content', {
      method: 'POST',
      body: { kind: parsed.data.kind, ref: parsed.data.ref, title: parsed.data.title, data: data.value },
    });
  } catch (error) {
    return failed(error);
  }
  done(item.id, 'criado');
}

export async function saveContent(id: string, version: number, _prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = contentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: 'Confira os campos.', errors: issuesToErrors(parsed.error) };
  const data = parseJsonObject(parsed.data.data);
  if (!data.ok) return { errors: { data: data.message } };
  try {
    await api(`/api/v1/admin/content/${id}`, {
      method: 'PATCH',
      body: { title: parsed.data.title, data: data.value, version },
    });
  } catch (error) {
    return failed(error);
  }
  done(id, 'salvo');
}

export async function moveContent(id: string, step: 'submit' | 'archive' | 'restore'): Promise<ActionState> {
  try {
    await api(`/api/v1/admin/content/${id}/${step}`, { method: 'POST' });
  } catch (error) {
    return failed(error);
  }
  done(id, step);
}

/** Aprovar vale para a versão que a pessoa leu: se o texto mudou depois, a API recusa. */
export async function approveContent(id: string, version: number): Promise<ActionState> {
  try {
    await api(`/api/v1/admin/content/${id}/approve`, { method: 'POST', body: { version } });
  } catch (error) {
    return failed(error);
  }
  done(id, 'approve');
}

export async function rejectContent(id: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = reviewNoteSchema.safeParse({ note: form.get('note') });
  if (!parsed.success) return { errors: issuesToErrors(parsed.error) };
  try {
    await api(`/api/v1/admin/content/${id}/reject`, { method: 'POST', body: parsed.data });
  } catch (error) {
    return failed(error);
  }
  done(id, 'reject');
}
