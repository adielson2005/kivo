'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { startTransition, useActionState } from 'react';
import { useForm } from 'react-hook-form';

import { Alert, Button, Field, inputClass } from '@/components/ui';
import { KIND_LABELS } from '@/lib/labels';
import { KINDS, type NewContentValues, newContentSchema, prettyJson, templateFor } from '@/lib/schemas';
import type { ActionState, ContentKind } from '@/lib/types';

import { DataErrors } from './ContentEditor';

export function NewContentForm({ create }: { create: (prev: ActionState, form: FormData) => Promise<ActionState> }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(create, {});
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, dirtyFields },
  } = useForm<NewContentValues>({
    resolver: zodResolver(newContentSchema),
    defaultValues: { kind: 'lesson', ref: '', title: '', data: prettyJson(templateFor('lesson', '')) },
  });

  // Trocar o tipo (ou o id) atualiza o modelo dos dados, enquanto ninguém mexeu neles.
  const refreshTemplate = () => {
    if (dirtyFields.data) return;
    setValue('data', prettyJson(templateFor(getValues('kind') as ContentKind, getValues('ref'))));
  };

  const onSubmit = handleSubmit((values) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(values)) form.set(key, value);
    startTransition(() => action(form));
  });

  const serverError = (key: string) => state.errors?.[key];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-label="Novo conteúdo">
      {state.message ? <Alert tone="error">{state.message}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo" htmlFor="kind" error={errors.kind?.message ?? serverError('kind')}>
          <select id="kind" className={inputClass(!!errors.kind)} {...register('kind', { onChange: refreshTemplate })}>
            {KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Id"
          htmlFor="ref"
          error={errors.ref?.message ?? serverError('ref')}
          hint="Como o app chama o item. Fases: jogo:fase (ex.: bug-hunt:7).">
          <input
            id="ref"
            className={`${inputClass(!!errors.ref)} font-mono`}
            aria-invalid={!!errors.ref}
            {...register('ref', { onBlur: refreshTemplate })}
          />
        </Field>
      </div>
      <Field label="Título" htmlFor="title" error={errors.title?.message ?? serverError('title')}>
        <input id="title" className={inputClass(!!errors.title)} aria-invalid={!!errors.title} {...register('title')} />
      </Field>
      <Field label="Dados (JSON, no mesmo formato do app)" htmlFor="data" error={errors.data?.message}>
        <textarea
          id="data"
          rows={18}
          spellCheck={false}
          className={`${inputClass(!!errors.data)} py-3 font-mono text-sm leading-6`}
          aria-invalid={!!errors.data}
          {...register('data')}
        />
      </Field>
      <DataErrors errors={state.errors} />
      <div>
        <Button type="submit" tone="accent" disabled={pending}>
          {pending ? 'Criando…' : 'Criar rascunho'}
        </Button>
      </div>
    </form>
  );
}
