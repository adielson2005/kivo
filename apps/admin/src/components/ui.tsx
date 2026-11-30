/**
 * Peças de interface do painel, com os tokens da marca. Acessíveis por padrão: rótulo sempre
 * visível, erro com texto (não só cor), foco visível e áreas de toque confortáveis.
 */
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

import { STATUS_LABELS } from '@/lib/labels';
import type { ContentStatus } from '@/lib/types';

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

type Tone = 'primary' | 'accent' | 'quiet' | 'danger';

const TONES: Record<Tone, string> = {
  primary: 'bg-navy-900 text-ivory-50 hover:bg-navy-800',
  accent: 'bg-orange-500 text-navy-900 hover:bg-orange-600',
  quiet: 'bg-white text-graphite-900 border border-ivory-300 hover:bg-ivory-200',
  danger: 'bg-white text-red-600 border border-red-100 hover:bg-red-100',
};

const buttonClass = (tone: Tone) =>
  cx(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-60',
    TONES[tone],
  );

export function Button({ tone = 'primary', className, ...props }: ComponentProps<'button'> & { tone?: Tone }) {
  return <button {...props} className={cx(buttonClass(tone), className)} />;
}

export function ButtonLink({ tone = 'primary', className, ...props }: ComponentProps<typeof Link> & { tone?: Tone }) {
  return <Link {...props} className={cx(buttonClass(tone), className)} />;
}

export function Field({
  label,
  error,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-graphite-900">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-graphite-500">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-600">
          ⚠ {error}
        </p>
      ) : null}
    </div>
  );
}

/** Campo de formulário. Ocupa a linha toda, a não ser que `width` diga outra coisa (ex.: 'w-auto'). */
export const inputClass = (invalid?: boolean, width = 'w-full') =>
  cx(
    'min-h-11 rounded-xl border bg-white px-3 text-base text-graphite-900 placeholder:text-graphite-400',
    width,
    invalid ? 'border-red-600' : 'border-ivory-300',
  );

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section {...props} className={cx('rounded-2xl border border-ivory-300 bg-white p-5', className)} />;
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
          {title}
          <span className="text-orange-500">.</span>
        </h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-graphite-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

const STATUS_TONES: Record<ContentStatus, string> = {
  draft: 'bg-ivory-200 text-graphite-700',
  review: 'bg-amber-100 text-amber-700',
  published: 'bg-teal-100 text-teal-700',
  archived: 'bg-ivory-300 text-graphite-500',
};

export function StatusBadge({ status }: { status: ContentStatus }) {
  return (
    <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-bold', STATUS_TONES[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Alert({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  const tones = {
    info: 'border-blue-100 bg-blue-100/60 text-navy-800',
    error: 'border-red-100 bg-red-100 text-red-600',
    success: 'border-teal-100 bg-teal-100 text-teal-700',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('rounded-xl border px-4 py-3 text-sm', tones[tone])}>
      {children}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-ivory-400 bg-ivory-50 px-6 py-10 text-center text-sm text-graphite-500">
      {children}
    </div>
  );
}

const TAG_TONES = {
  blue: 'bg-blue-100 text-navy-800',
  amber: 'bg-amber-100 text-amber-700',
  teal: 'bg-teal-100 text-teal-700',
  red: 'bg-red-100 text-red-600',
  gray: 'bg-ivory-200 text-graphite-700',
} as const;

export type TagTone = keyof typeof TAG_TONES;

/** Etiqueta curta (sempre com texto: a cor nunca é a única pista). */
export function Tag({ children, tone = 'blue' }: { children: ReactNode; tone?: TagTone }) {
  return (
    <span className={cx('inline-flex rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap', TAG_TONES[tone])}>
      {children}
    </span>
  );
}

/** Número de destaque, com rótulo e uma dica opcional; vira link quando há `href`. */
export function Stat({ label, value, href, hint }: { label: string; value: number | string; href?: string; hint?: string }) {
  const body = (
    <>
      <p className="text-sm font-semibold text-graphite-500">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-navy-900 tabular-nums">
        {typeof value === 'number' ? value.toLocaleString('pt-BR') : value}
      </p>
      {hint ? <p className="mt-1 text-xs text-graphite-500">{hint}</p> : null}
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border border-ivory-300 bg-white p-5 transition-colors hover:border-navy-600">
      {body}
    </Link>
  ) : (
    <Card>{body}</Card>
  );
}
