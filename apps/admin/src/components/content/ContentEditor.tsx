'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { startTransition, useActionState } from 'react';
import { useForm } from 'react-hook-form';

import { Alert, Button, Field, inputClass } from '@/components/ui';
import { type ContentValues, contentSchema, parseJsonObject, prettyJson } from '@/lib/schemas';
import type { ActionState, ContentDetail } from '@/lib/types';

/** Erros da API para dentro dos dados (ex.: "data.steps") viram uma lista legível. */
export function DataErrors({ errors }: { errors?: Record<string, string> }) {
  const list = Object.entries(errors ?? {}).filter(([key]) => key.startsWith('data') || key === 'ref');
  if (!list.length) return null;
  return (
    <ul role="alert" className="list-disc space-y-1 rounded-xl bg-red-100 py-3 pr-4 pl-8 text-sm text-red-600">
      {list.map(([key, message]) => (
        <li key={key}>
          <code className="font-mono text-xs">{key}</code>: {message}
        </li>
      ))}
    </ul>
  );
}

export function ContentEditor({
  item,
  save,
}: {
  item: ContentDetail;
  save: (prev: ActionState, form: FormData) => Promise<ActionState>;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(save, {});
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ContentValues>({
    resolver: zodResolver(contentSchema),
    defaultValues: { title: item.title, data: prettyJson(item.draft_data) },
  });

  const onSubmit = handleSubmit((values) => {
    const form = new FormData();
    form.set('title', values.title);
    form.set('data', values.data);
    startTransition(() => action(form));
  });

  const format = () => {
    const parsed = parseJsonObject(getValues('data'));
    if (parsed.ok) setValue('data', prettyJson(parsed.value), { shouldDirty: true, shouldValidate: true });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-label="Editar rascunho">
      {state.message ? <Alert tone="error">{state.message}</Alert> : null}
      {item.status === 'review' ? (
        <Alert>Este item está em revisão. Salvar uma mudança tira da fila e volta para rascunho.</Alert>
      ) : null}
      <Field label="Título" htmlFor="title" error={errors.title?.message ?? state.errors?.title}>
        <input id="title" className={inputClass(!!errors.title)} aria-invalid={!!errors.title} {...register('title')} />
      </Field>
      <Field
        label="Dados (JSON, no mesmo formato do app)"
        htmlFor="data"
        error={errors.data?.message}
        hint="A API confere o mínimo de cada tipo (ex.: uma aula precisa de etapas) e avisa o que faltar.">
        <textarea
          id="data"
          spellCheck={false}
          rows={22}
          className={`${inputClass(!!errors.data)} py-3 font-mono text-sm leading-6`}
          aria-invalid={!!errors.data}
          {...register('data')}
        />
      </Field>
      <DataErrors errors={state.errors} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Salvando…' : 'Salvar rascunho'}
        </Button>
        <Button type="button" tone="quiet" onClick={format}>
          Formatar JSON
        </Button>
        {isDirty ? <span className="text-sm text-amber-700">Alterações não salvas</span> : null}
      </div>
    </form>
  );
}
