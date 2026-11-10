'use client';

import { useActionState } from 'react';

import { Button, inputClass } from '@/components/ui';
import type { ActionState } from '@/lib/types';

type Tone = 'primary' | 'accent' | 'quiet' | 'danger';

/** Um passo do fluxo (enviar, aprovar, arquivar…): um botão que chama a ação no servidor. */
export function StepButton({
  action,
  label,
  tone = 'primary',
  confirmText,
}: {
  action: (prev: ActionState) => Promise<ActionState>;
  label: string;
  tone?: Tone;
  confirmText?: string;
}) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  return (
    <form
      action={run}
      onSubmit={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}>
      <Button type="submit" tone={tone} disabled={pending} className="w-full">
        {pending ? 'Aguarde…' : label}
      </Button>
      {state.message ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

/** Devolver para ajustes: o comentário é obrigatório (quem editou precisa saber o que mudar). */
export function RejectForm({ action }: { action: (prev: ActionState, form: FormData) => Promise<ActionState> }) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  const error = state.errors?.note ?? state.message;
  return (
    <form action={run} className="flex flex-col gap-2">
      <label htmlFor="note" className="text-sm font-semibold">
        O que precisa mudar?
      </label>
      <textarea
        id="note"
        name="note"
        rows={3}
        maxLength={1000}
        className={`${inputClass(!!error)} py-2`}
        aria-invalid={!!error}
      />
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
      <Button type="submit" tone="danger" disabled={pending}>
        {pending ? 'Aguarde…' : 'Devolver para ajustes'}
      </Button>
    </form>
  );
}
