import type { Metadata } from 'next';
import Link from 'next/link';

import { Card, PageHeader } from '@/components/ui';
import { auditLabel, formatDate } from '@/lib/labels';
import { api, can, currentUser } from '@/lib/session';
import type { AuditEntry, Page, Stats } from '@/lib/types';

export const metadata: Metadata = { title: 'Início' };

function Stat({ label, value, href, hint }: { label: string; value: number; href?: string; hint?: string }) {
  const body = (
    <>
      <p className="text-sm font-semibold text-graphite-500">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-navy-900 tabular-nums">{value.toLocaleString('pt-BR')}</p>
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

export default async function HomePage() {
  const me = await currentUser();
  const stats = await api<Stats>('/api/v1/admin/stats');
  const audit = can(me, 'audit.read') ? await api<Page<AuditEntry>>('/api/v1/admin/audit', { query: { limit: 6 } }) : null;

  return (
    <>
      <PageHeader
        title={`Olá, ${me.name.split(' ')[0]}`}
        description="O conteúdo do app passa por aqui: rascunho, revisão por outra pessoa e publicação."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Em revisão" value={stats.content.review} href="/revisao" hint="Esperando outra pessoa aprovar" />
        <Stat
          label="Publicados"
          value={stats.content.published}
          href="/conteudo?situacao=published"
          hint="O que a API entrega e o que dá XP"
        />
        <Stat label="Rascunhos" value={stats.content.draft} href="/conteudo?situacao=draft" />
        <Stat label="Arquivados" value={stats.content.archived} href="/conteudo?situacao=archived" />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Stat label="Contas" value={stats.users} hint="Pessoas cadastradas no app" />
        <Stat label="Ações de aprendizagem" value={stats.events} hint="Eventos de progresso recebidos" />
      </div>

      {audit ? (
        <Card className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-navy-900">Últimas alterações</h2>
            <Link href="/auditoria" className="text-sm font-semibold text-blue-600 hover:underline">
              Ver tudo
            </Link>
          </div>
          {audit.items.length ? (
            <ul className="divide-y divide-ivory-200">
              {audit.items.map((entry) => (
                <li key={entry.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <strong>{entry.actor_email ?? 'Sistema'}</strong> {auditLabel(entry.action)}{' '}
                    <code className="rounded bg-ivory-200 px-1.5 py-0.5 text-xs">{entry.target_id}</code>
                  </span>
                  <span className="text-graphite-500">{formatDate(entry.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-graphite-500">Nenhuma alteração ainda.</p>
          )}
        </Card>
      ) : null}
    </>
  );
}
