'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { startTransition, useActionState, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Alert, Button, Field, inputClass } from '@/components/ui';
import { type LoginValues, loginSchema } from '@/lib/schemas';
import type { ActionState } from '@/lib/types';

import { login } from './actions';
import { Turnstile } from './Turnstile';

/** `siteKey`: captcha (Cloudflare Turnstile) obrigatório no login; null quando não está configurado. */
export function LoginForm({ siteKey = null }: { siteKey?: string | null }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(login, {});
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const waitingCaptcha = siteKey !== null && captcha === null;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit((values) => {
    const data = new FormData();
    data.set('email', values.email);
    data.set('password', values.password);
    if (captcha) data.set('captcha', captcha);
    startTransition(() => action(data));
    if (siteKey) {
      // O token vale uma tentativa só: o widget começa de novo para a próxima.
      setCaptcha(null);
      setRound((r) => r + 1);
    }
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
      {siteKey ? <Turnstile key={round} siteKey={siteKey} onToken={setCaptcha} /> : null}
      <Button type="submit" tone="accent" disabled={pending || waitingCaptcha} className="mt-2">
        {pending ? 'Entrando…' : 'Entrar no painel'}
      </Button>
    </form>
  );
}
