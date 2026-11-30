import type { Metadata } from 'next';
import Link from 'next/link';

import { EmptyState, inputClass, PageHeader } from '@/components/ui';
import { AUDIT_FILTERS, auditLabel, formatDate, formatMoney, ORG_REQUEST_LABELS, ROLE_LABELS } from '@/lib/labels';
import { one } from '@/lib/schemas';
import { api, requirePermission } from '@/lib/session';
import type { AuditEntry, OrgRequestStatus, Page, Role } from '@/lib/types';

export const metadata: Metadata = { title: 'Auditoria' };

const PAGE_SIZE = 50;

/** Detalhes legíveis: mudança de perfil vira "Aluno → Editor", devolução mostra o comentário. */
function describe(entry: AuditEntry): string {
  const { details } = entry;
  if (entry.action === 'user.role' && typeof details.from === 'string' && typeof details.to === 'string') {
    return `${ROLE_LABELS[details.from as Role] ?? details.from} → ${ROLE_LABELS[details.to as Role] ?? details.to}`;
  }
  if (entry.action === 'org.request' && typeof details.to === 'string') {
    const name = typeof details.institution === 'string' ? `${details.institution}: ` : '';
    return `${name}${ORG_REQUEST_LABELS[details.to as OrgRequestStatus] ?? details.to}`;
  }
  if (entry.action === 'org.activate' && typeof details.months === 'number') {
    return `${details.months} ${details.months === 1 ? 'mês' : 'meses'}${typeof details.note === 'string' ? ` · “${details.note}”` : ''}`;
  }
  if (entry.action === 'org.create' && typeof details.name === 'string') {
    return `${details.name}${typeof details.seats === 'number' ? ` · ${details.seats} vagas` : ''}`;
  }
  if (typeof details.amount_cents === 'number') {
    const months = typeof details.months === 'number' ? ` · ${details.months} meses` : '';
    return `${formatMoney(details.amount_cents)}${months}`;
  }
  if (entry.action === 'user.export' && typeof details.rows === 'number') return `${details.rows} contas`;
  if (typeof details.note === 'string') return `“${details.note}”`;
  if (typeof details.added === 'number') {
    const updated = typeof details.updated === 'number' && details.updated > 0 ? `, ${details.updated} atualizados` : '';
    return `${details.added} novos${updated}`;
  }
  return '';
}

type Search = Record<'pagina' | 'tipo' | 'quem', string | string[] | undefined>;

export default async function AuditPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requirePermission('audit.read');
  const search = await searchParams;
  const page = Math.max(1, Math.floor(Number(one(search.pagina))) || 1);
  const tipo = AUDIT_FILTERS.find((f) => f.value === one(search.tipo))?.value;
  const quem = one(search.quem)?.trim().toLowerCase().slice(0, 254) || undefined;
  const log = await api<Page<AuditEntry>>('/api/v1/admin/audit', {
    query: { action: tipo, actor: quem, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
  });
  const pages = Math.max(1, Math.ceil(log.total / PAGE_SIZE));
  const link = (p: number) => {
    const params = new URLSearchParams();
    if (tipo) params.set('tipo', tipo);
    if (quem) params.set('quem', quem);
    if (p > 1) params.set('pagina', String(p));
    const query = params.toString();
    return query ? `/auditoria?${query}` : '/auditoria';
  };

  return (
    <>
      <PageHeader title="Auditoria" description="Toda alteração administrativa: quem fez, o quê e quando. Não dá para apagar daqui." />
      <form method="get" className="mb-4 flex flex-wrap gap-3">
        <select name="tipo" defaultValue={tipo ?? ''} aria-label="Tipo de alteração" className={inputClass(false, 'w-auto')}>
          <option value="">Todas as alterações</option>
          {AUDIT_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <input name="quem" defaultValue={quem ?? ''} placeholder="E-mail de quem fez" aria-label="Quem fez" className={inputClass(false, 'w-full max-w-xs')} />
        <button type="submit" className="min-h-11 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-ivory-50">
          Filtrar
        </button>
        {tipo || quem ? (
          <Link href="/auditoria" className="min-h-11 content-center px-2 text-sm font-semibold text-blue-600 hover:underline">
            Limpar
          </Link>
        ) : null}
      </form>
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
          {page > 1 ? <Link href={link(page - 1)} className="font-semibold text-blue-600">← Mais novas</Link> : <span />}
          <span className="text-graphite-500">
            Página {page} de {pages}
          </span>
          {page < pages ? <Link href={link(page + 1)} className="font-semibold text-blue-600">Mais antigas →</Link> : <span />}
        </nav>
      ) : null}
    </>
  );
}
