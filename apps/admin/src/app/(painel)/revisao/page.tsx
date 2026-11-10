import type { Metadata } from 'next';
import Link from 'next/link';

import { Alert, EmptyState, PageHeader } from '@/components/ui';
import { formatDate, KIND_LABELS } from '@/lib/labels';
import { api, can, currentUser } from '@/lib/session';
import type { ContentSummary, Page } from '@/lib/types';

export const metadata: Metadata = { title: 'Revisão' };

export default async function ReviewPage() {
  const me = await currentUser();
  const queue = await api<Page<ContentSummary>>('/api/v1/admin/content', { query: { status: 'review', limit: 100 } });

  return (
    <>
      <PageHeader
        title="Revisão"
        description="Conteúdo esperando aprovação. A revisão é sempre de outra pessoa: ninguém aprova o que editou."
      />
      {!can(me, 'content.review') ? (
        <div className="mb-4">
          <Alert>Seu perfil escreve e envia para revisão; quem aprova é um revisor técnico ou um administrador.</Alert>
        </div>
      ) : null}
      {queue.items.length ? (
        <ul className="flex flex-col gap-3">
          {queue.items.map((item) => {
            const mine = item.updated_by_email === me.email;
            return (
              <li key={item.id}>
                <Link
                  href={`/conteudo/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white p-4 hover:border-navy-600">
                  <span>
                    <span className="block font-semibold text-navy-900">{item.title}</span>
                    <span className="text-sm text-graphite-500">
                      {KIND_LABELS[item.kind]} · <code className="font-mono text-xs">{item.ref}</code>
                    </span>
                  </span>
                  <span className="text-right text-sm text-graphite-500">
                    {mine ? <span className="block font-semibold text-amber-700">Você editou — outra pessoa aprova</span> : null}
                    {item.updated_by_email ?? '—'} · {formatDate(item.updated_at)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>Nada esperando revisão agora.</EmptyState>
      )}
      {queue.total > queue.items.length ? (
        <p className="mt-3 text-sm text-graphite-500">
          Mostrando os {queue.items.length} mais recentes de {queue.total.toLocaleString('pt-BR')}. Os demais estão em Conteúdo,
          com o filtro “Em revisão”.
        </p>
      ) : null}
    </>
  );
}
