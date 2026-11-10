'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { startTransition, useActionState } from 'react';
import { useForm } from 'react-hook-form';

import { Alert, Button, Field, inputClass } from '@/components/ui';
import { type LoginValues, loginSchema } from '@/lib/schemas';
import type { ActionState } from '@/lib/types';

import { login } from './actions';

export function LoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(login, {});
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit((values) => {
    const data = new FormData();
    data.set('email', values.email);
    data.set('password', values.password);
    startTransition(() => action(data));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-label="Entrar no painel">
      {state.message ? <Alert tone="error">{state.message}</Alert> : null}
      <Field label="E-mail" htmlFor="email" error={errors.email?.message ?? state.errors?.email}>
        <input
          id="email"
          type="email"
          autoComplete="username"
          className={inputClass(!!errors.email)}
          aria-invalid={!!errors.email}
          {...register('email')}
        />
      </Field>
      <Field label="Senha" htmlFor="password" error={errors.password?.message ?? state.errors?.password}>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className={inputClass(!!errors.password)}
          aria-invalid={!!errors.password}
          {...register('password')}
        />
      </Field>
      <Button type="submit" tone="accent" disabled={pending} className="mt-2">
        {pending ? 'Entrando…' : 'Entrar no painel'}
      </Button>
    </form>
  );
}
