'use client';

import { useActionState, type ReactNode } from 'react';

import { Button, inputClass } from '@/components/ui';
import type { ActionState } from '@/lib/types';

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;
type Tone = 'primary' | 'accent' | 'quiet' | 'danger';

/** Resultado de uma ação: erro em vermelho; sucesso em verde, com o segredo (código, link) para copiar. */
export function ActionResult({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <div role={state.ok ? 'status' : 'alert'} className={`text-sm ${state.ok ? 'text-teal-700' : 'font-medium text-red-600'}`}>
      {state.message}
      {state.secret ? (
        <input
          readOnly
          value={state.secret}
          aria-label="Copie e guarde"
          onFocus={(event) => event.currentTarget.select()}
          className={`${inputClass(false)} mt-2 font-mono text-sm`}
        />
      ) : null}
    </div>
  );
}

/** Um botão que roda uma ação no servidor (com confirmação opcional) e mostra o resultado. */
export function ActionButton({
  action,
  label,
  tone = 'quiet',
  confirmText,
}: {
  action: Action;
  label: string;
  tone?: Tone;
  confirmText?: string;
}) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  return (
    <form
      action={run}
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}>
      <Button type="submit" tone={tone} disabled={pending}>
        {pending ? 'Aguarde…' : label}
      </Button>
      <ActionResult state={state} />
    </form>
  );
}

/** Formulário com campos livres (passados como filhos) e o resultado embaixo. */
export function ActionForm({
  action,
  submit,
  tone = 'primary',
  children,
  className = 'flex flex-col gap-3',
  confirmText,
}: {
  action: Action;
  submit: string;
  tone?: Tone;
  children: ReactNode;
  className?: string;
  confirmText?: string;
}) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  return (
    <form
      action={run}
      className={className}
      onSubmit={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}>
      {children}
      {state.errors && Object.keys(state.errors).length ? (
        <ul role="alert" className="list-disc pl-5 text-sm text-red-600">
          {Object.entries(state.errors).map(([field, message]) => (
            <li key={field}>{message}</li>
          ))}
        </ul>
      ) : null}
      <div>
        <Button type="submit" tone={tone} disabled={pending}>
          {pending ? 'Aguarde…' : submit}
        </Button>
      </div>
      <ActionResult state={state} />
    </form>
  );
}
