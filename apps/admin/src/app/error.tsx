'use client';

import { ErrorNotice, type ErrorProps } from '@/components/ErrorNotice';

/**
 * Erro antes de a página existir — por exemplo, a API caiu e nem o menu do painel montou
 * (o erro de um layout sobe para cá, não para o error.tsx do mesmo nível).
 */
export default function RootError(props: ErrorProps) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <ErrorNotice {...props} />
    </main>
  );
}
