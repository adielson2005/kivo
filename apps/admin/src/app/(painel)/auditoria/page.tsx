import type { Metadata } from 'next';
import Link from 'next/link';

import { EmptyState, PageHeader } from '@/components/ui';
import { auditLabel, formatDate, ROLE_LABELS } from '@/lib/labels';
import { one } from '@/lib/schemas';
import { api, requirePermission } from '@/lib/session';
import type { AuditEntry, Page, Role } from '@/lib/types';

export const metadata: Metadata = { title: 'Auditoria' };

const PAGE_SIZE = 50;

/** Detalhes legíveis: mudança de perfil vira "Aluno → Editor", devolução mostra o comentário. */
function describe(entry: AuditEntry): string {
  const { details } = entry;
  if (entry.action === 'user.role' && typeof details.from === 'string' && typeof details.to === 'string') {
    return `${ROLE_LABELS[details.from as Role] ?? details.from} → ${ROLE_LABELS[details.to as Role] ?? details.to}`;
  }
  if (typeof details.note === 'string') return `“${details.note}”`;
  if (typeof details.added === 'number') {
    const updated = typeof details.updated === 'number' && details.updated > 0 ? `, ${details.updated} atualizados` : '';
    return `${details.added} novos${updated}`;
  }
  return '';
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  await requirePermission('audit.read');
  const page = Math.max(1, Math.floor(Number(one((await searchParams).pagina))) || 1);
  const log = await api<Page<AuditEntry>>('/api/v1/admin/audit', {
    query: { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
  });
  const pages = Math.max(1, Math.ceil(log.total / PAGE_SIZE));

  return (
    <>
      <PageHeader title="Auditoria" description="Toda alteração administrativa: quem fez, o quê e quando. Não dá para apagar daqui." />
      {log.items.length ? (
        <div className="overflow-x-auto rounded-2xl border border-ivory-300 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-ivory-300 bg-ivory-50 text-xs font-bold text-graphite-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Quando</th>
                <th scope="col" className="px-4 py-3">Quem</th>
                <th scope="col" className="px-4 py-3">O quê</th>
                <th scope="col" className="px-4 py-3">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {log.items.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-graphite-500">{formatDate(entry.at)}</td>
                  <td className="px-4 py-3">{entry.actor_email ?? 'Sistema'}</td>
                  <td className="px-4 py-3">
                    {auditLabel(entry.action)} <code className="rounded bg-ivory-200 px-1.5 py-0.5 font-mono text-xs">{entry.target_id}</code>
                  </td>
                  <td className="px-4 py-3 text-graphite-500">{describe(entry)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState>Nenhuma alteração registrada ainda.</EmptyState>
      )}
      {pages > 1 ? (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={`/auditoria?pagina=${page - 1}`} className="font-semibold text-blue-600">← Mais novas</Link> : <span />}
          <span className="text-graphite-500">
            Página {page} de {pages}
          </span>
          {page < pages ? <Link href={`/auditoria?pagina=${page + 1}`} className="font-semibold text-blue-600">Mais antigas →</Link> : <span />}
        </nav>
      ) : null}
    </>
  );
}
