'use client';

import { Alert, Button } from '@/components/ui';

export type ErrorProps = { error: unknown; retry: () => void };

/**
 * Aviso de erro ao montar uma página — quase sempre a API fora do ar. Em produção o Next
 * troca a mensagem original por um texto genérico em inglês, então a explicação fica aqui;
 * o código (digest) serve para achar o erro nos registros do servidor.
 */
export function ErrorNotice({ error, retry }: ErrorProps) {
  const known = error instanceof Error ? (error as Error & { digest?: string }) : null;
  const detail = process.env.NODE_ENV === 'production' ? null : known?.message;
  return (
    <div className="max-w-xl">
      <h1 className="mb-4 text-2xl font-extrabold text-navy-900">Algo não carregou</h1>
      <Alert tone="error">
        O painel não conseguiu buscar os dados na API. Confira se ela está no ar e tente de novo.
        {detail ? <span className="mt-1 block font-mono text-xs">{detail}</span> : null}
        {known?.digest ? <span className="mt-1 block text-xs">Código para o suporte: {known.digest}</span> : null}
      </Alert>
      <Button className="mt-4" onClick={() => retry()}>
        Tentar de novo
      </Button>
    </div>
  );
}
