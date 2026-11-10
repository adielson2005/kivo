import type { Metadata } from 'next';
import Link from 'next/link';

import { ButtonLink, EmptyState, inputClass, PageHeader, StatusBadge } from '@/components/ui';
import { formatDate, KIND_LABELS, STATUS_LABELS } from '@/lib/labels';
import { KINDS, one } from '@/lib/schemas';
import { api, can, requirePermission } from '@/lib/session';
import type { ContentStatus, ContentSummary, Page } from '@/lib/types';

export const metadata: Metadata = { title: 'Conteúdo' };

const PAGE_SIZE = 25;
const STATUSES: ContentStatus[] = ['draft', 'review', 'published', 'archived'];

type Search = Record<'tipo' | 'situacao' | 'q' | 'pagina', string | string[] | undefined>;

const pick = <T extends string>(value: string | undefined, allowed: readonly T[]) =>
  allowed.includes(value as T) ? (value as T) : undefined;

export default async function ContentListPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requirePermission('content.read');
  const search = await searchParams;
  const kind = pick(one(search.tipo), KINDS);
  const status = pick(one(search.situacao), STATUSES);
  const q = one(search.q)?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Math.floor(Number(one(search.pagina))) || 1);

  const data = await api<Page<ContentSummary>>('/api/v1/admin/content', {
    query: { kind, status, q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
  });
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const link = (p: number) => {
    const params = new URLSearchParams();
    if (kind) params.set('tipo', kind);
    if (status) params.set('situacao', status);
    if (q) params.set('q', q);
    if (p > 1) params.set('pagina', String(p));
    const query = params.toString();
    return query ? `/conteudo?${query}` : '/conteudo';
  };

  return (
    <>
      <PageHeader
        title="Conteúdo"
        description="O catálogo do Kivo Lab. Editar cria um rascunho; só é publicado depois de aprovado por outra pessoa."
        actions={can(me, 'content.edit') ? <ButtonLink href="/conteudo/novo" tone="accent">Novo conteúdo</ButtonLink> : null}
      />

      <form method="get" className="mb-5 grid gap-3 rounded-2xl border border-ivory-300 bg-white p-4 sm:grid-cols-[1fr_1fr_2fr_auto]">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Tipo
          <select name="tipo" defaultValue={kind ?? ''} className={inputClass()}>
            <option value="">Todos</option>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Situação
          <select name="situacao" defaultValue={status ?? ''} className={inputClass()}>
            <option value="">Todas</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Buscar
          <input name="q" defaultValue={q ?? ''} placeholder="Título ou id" className={inputClass()} />
        </label>
        <button type="submit" className="min-h-11 self-end rounded-xl bg-navy-900 px-5 text-sm font-semibold text-ivory-50">
          Filtrar
        </button>
      </form>

      <p className="mb-3 text-sm text-graphite-500" aria-live="polite">
        {data.total.toLocaleString('pt-BR')} {data.total === 1 ? 'item' : 'itens'}
      </p>

      {data.items.length ? (
        <div className="overflow-x-auto rounded-2xl border border-ivory-300 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-ivory-300 bg-ivory-50 text-xs font-bold text-graphite-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Título</th>
                <th scope="col" className="px-4 py-3">Tipo</th>
                <th scope="col" className="px-4 py-3">Situação</th>
                <th scope="col" className="px-4 py-3">Última edição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {data.items.map((item) => (
                <tr key={item.id} className="hover:bg-ivory-50">
                  <td className="px-4 py-3">
                    <Link href={`/conteudo/${item.id}`} className="font-semibold text-navy-900 hover:underline">
                      {item.title}
                    </Link>
                    <p className="font-mono text-xs text-graphite-500">{item.ref}</p>
                  </td>
                  <td className="px-4 py-3">{KIND_LABELS[item.kind]}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3 text-graphite-500">
                    {formatDate(item.updated_at)}
                    {item.updated_by_email ? <span className="block text-xs">{item.updated_by_email}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState>Nenhum conteúdo com esses filtros.</EmptyState>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={link(page - 1)} className="font-semibold text-blue-600">← Anterior</Link> : <span />}
          <span className="text-graphite-500">
            Página {page} de {pages}
          </span>
          {page < pages ? <Link href={link(page + 1)} className="font-semibold text-blue-600">Próxima →</Link> : <span />}
        </nav>
      ) : null}
    </>
  );
}
