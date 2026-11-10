'use client';

import { useActionState } from 'react';

import { inputClass } from '@/components/ui';
import { ROLE_LABELS } from '@/lib/labels';
import type { ActionState, Role } from '@/lib/types';

export function RoleForm({
  current,
  label,
  action,
}: {
  current: Role;
  label: string;
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
}) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={run} className="flex flex-wrap items-center gap-2">
      {/* key: depois de salvar, o React devolve o formulário ao valor inicial; com a chave, o
          campo nasce de novo já com o perfil que ficou gravado (senão mostraria o antigo). */}
      <select key={current} name="role" defaultValue={current} aria-label={label} className={inputClass(false, 'w-auto')}>
        {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
          <option key={role} value={role}>
            {ROLE_LABELS[role]}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-xl border border-ivory-300 px-3 text-sm font-semibold hover:bg-ivory-200 disabled:opacity-60">
        {pending ? 'Salvando…' : 'Salvar'}
      </button>
      {state.message ? (
        <span role={state.ok ? 'status' : 'alert'} className={`text-sm ${state.ok ? 'text-teal-700' : 'text-red-600'}`}>
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
