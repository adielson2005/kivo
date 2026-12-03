import type { Metadata } from 'next';
import Link from 'next/link';

import { AttemptsTable } from '@/components/AttemptsTable';
import { Card, EmptyState, PageHeader, Tag } from '@/components/ui';
import { one } from '@/lib/schemas';
import { api, requirePermission } from '@/lib/session';
import type { DocumentAttempt, DocumentWaiver, Page } from '@/lib/types';

const DATE = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

export const metadata: Metadata = { title: 'Segurança' };

const PAGE_SIZE = 50;

type Search = Record<'pagina', string | string[] | undefined>;

/**
 * Contas duplicadas: cada vez que uma conta tenta usar um CPF que já está em outra, aparece
 * aqui. Daqui se abre a conta para suspender ou liberar o CPF (Usuários → conta).
 */
export default async function SecurityPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requirePermission('users.read');
  const search = await searchParams;
  const page = Math.max(1, Math.floor(Number(one(search.pagina))) || 1);
  const attempts = await api<Page<DocumentAttempt>>('/api/v1/admin/identity/attempts', {
    query: { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
  });
  const waivers = await api<Page<DocumentWaiver>>('/api/v1/admin/identity/waivers', { query: { limit: 50 } });
  const pages = Math.max(1, Math.ceil(attempts.total / PAGE_SIZE));
  const link = (p: number) => (p > 1 ? `/seguranca?pagina=${p}` : '/seguranca');

  return (
    <>
      <PageHeader
        title="Segurança"
        description="Tentativas de criar conta duplicada: alguém tentou usar um CPF que já está em outra conta. Uma pessoa, uma conta."
      />

      <Card className="mb-6 text-sm text-graphite-700">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            O cadastro não pede CPF; depois de criada, a conta (adolescentes e adultos) precisa informar o CPF para continuar. CPF já
            usado em outra conta é recusado e registrado aqui.
          </li>
          <li>Três tentativas com CPF de outras contas em 24 h travam a conta que tenta por 24 h (aparece como “Travada”).</li>
          <li>
            O CPF não é guardado: só uma impressão dele, que não revela o número. Por isso, “Contas no mesmo CPF” mostra quantas
            contas diferentes tentaram o mesmo número, sem mostrar qual é.
          </li>
          <li>
            Na conta, um administrador pode <strong>suspender</strong> (a pessoa sai de todos os aparelhos e não entra mais) ou{' '}
            <strong>liberar o CPF</strong> (quando a dona do CPF pede ajuda porque alguém usou o número dela).
          </li>
        </ul>
      </Card>

      {waivers.items.length ? (
        <Card className="mb-6">
          <h2 className="mb-1 font-bold text-navy-900">Pedidos de isenção do CPF</h2>
          <p className="mb-3 text-sm text-graphite-500">
            Contas que dizem morar fora e não ter CPF. Abra a conta para aprovar (deixa de pedir CPF) ou negar.
          </p>
          <ul className="divide-y divide-ivory-200">
            {waivers.items.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Link href={`/usuarios/${w.id}`} className="font-semibold text-blue-600">
                  {w.name} <span className="font-normal text-graphite-500">· {w.email}</span>
                </Link>
                <span className="flex items-center gap-2 text-graphite-500">
                  <Tag tone="gray">{w.country ?? '—'}</Tag>
                  {DATE.format(new Date(w.requested_at))}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <p className="mb-3 text-sm text-graphite-500" role="status">
        <strong className="text-navy-900">{attempts.total.toLocaleString('pt-BR')}</strong> tentativa(s) registrada(s).
      </p>

      {attempts.items.length ? (
        <AttemptsTable items={attempts.items} />
      ) : (
        <EmptyState>Nenhuma tentativa de conta duplicada até agora.</EmptyState>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={link(page - 1)} className="font-semibold text-blue-600">
              ← Mais novas
            </Link>
          ) : (
            <span />
          )}
          <span className="text-graphite-500">
            Página {page} de {pages}
          </span>
          {page < pages ? (
            <Link href={link(page + 1)} className="font-semibold text-blue-600">
              Mais antigas →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </>
  );
}
