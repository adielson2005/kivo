import type { Metadata } from 'next';
import Link from 'next/link';

import { Alert, ButtonLink, Card, EmptyState, inputClass, PageHeader, Tag } from '@/components/ui';
import { AGE_LABELS, formatAgo, formatDay, planLabel, ROLE_HINTS, ROLE_LABELS } from '@/lib/labels';
import { one } from '@/lib/schemas';
import { api, can, requirePermission } from '@/lib/session';
import type { AdminUser, AgeGroup, Page, Role } from '@/lib/types';

export const metadata: Metadata = { title: 'Usuários e perfis' };

const PAGE_SIZE = 50;
const ROLES = Object.keys(ROLE_LABELS) as Role[];
const AGES = Object.keys(AGE_LABELS) as (AgeGroup | 'unknown')[];
const SORTS = {
  recent: 'Mais novos',
  oldest: 'Mais antigos',
  active: 'Uso recente',
  xp: 'Mais XP',
  name: 'Nome (A–Z)',
} as const;
const ACTIVITY = { ativos: 'Usaram nos últimos 7 dias', nunca: 'Nunca usaram' } as const;

type Sort = keyof typeof SORTS;
type Activity = keyof typeof ACTIVITY;
type Search = Record<'q' | 'perfil' | 'faixa' | 'uso' | 'ordem' | 'pagina' | 'erro', string | string[] | undefined>;

const pick = <T extends string>(value: string | undefined, allowed: readonly T[]) =>
  allowed.includes(value as T) ? (value as T) : undefined;

export default async function UsersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requirePermission('users.read');
  const search = await searchParams;
  const q = one(search.q)?.trim().slice(0, 100) || undefined;
  const role = pick(one(search.perfil), ROLES);
  const age = pick(one(search.faixa), AGES);
  const uso = pick(one(search.uso), Object.keys(ACTIVITY) as Activity[]);
  const sort = pick(one(search.ordem), Object.keys(SORTS) as Sort[]) ?? 'recent';
  const page = Math.max(1, Math.floor(Number(one(search.pagina))) || 1);
  const error = one(search.erro)?.slice(0, 200);

  const users = await api<Page<AdminUser>>('/api/v1/admin/users', {
    query: {
      q,
      role,
      age_group: age,
      active: uso === 'ativos' ? 'true' : uso === 'nunca' ? 'false' : undefined,
      sort,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    },
  });
  const pages = Math.max(1, Math.ceil(users.total / PAGE_SIZE));
  const filtered = Boolean(q || role || age || uso);
  const link = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (role) params.set('perfil', role);
    if (age) params.set('faixa', age);
    if (uso) params.set('uso', uso);
    if (sort !== 'recent') params.set('ordem', sort);
    if (p > 1) params.set('pagina', String(p));
    const query = params.toString();
    return query ? `/usuarios?${query}` : '/usuarios';
  };
  const from = users.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = (page - 1) * PAGE_SIZE + users.items.length;

  return (
    <>
      <PageHeader
        title="Usuários e perfis"
        description="Todas as pessoas que se cadastraram no app, com o uso de cada uma. Abra uma conta para ver o progresso e mudar o perfil."
        actions={
          can(me, 'users.roles') ? (
            <ButtonLink href="/usuarios/exportar" tone="quiet" prefetch={false}>
              Baixar planilha (CSV)
            </ButtonLink>
          ) : null
        }
      />
      {error ? (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      <form
        method="get"
        className="mb-4 grid gap-3 rounded-2xl border border-ivory-300 bg-white p-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Buscar
          <input name="q" defaultValue={q ?? ''} placeholder="Nome, e-mail, @usuário ou ID" className={inputClass()} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Perfil
          <select name="perfil" defaultValue={role ?? ''} className={inputClass()}>
            <option value="">Todos</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Idade
          <select name="faixa" defaultValue={age ?? ''} className={inputClass()}>
            <option value="">Todas</option>
            {AGES.map((a) => (
              <option key={a} value={a}>
                {AGE_LABELS[a]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Uso
          <select name="uso" defaultValue={uso ?? ''} className={inputClass()}>
            <option value="">Todos</option>
            {(Object.keys(ACTIVITY) as Activity[]).map((a) => (
              <option key={a} value={a}>
                {ACTIVITY[a]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Ordem
          <select name="ordem" defaultValue={sort} className={inputClass()}>
            {(Object.keys(SORTS) as Sort[]).map((s) => (
              <option key={s} value={s}>
                {SORTS[s]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className="min-h-11 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-ivory-50">
            Filtrar
          </button>
          {filtered ? (
            <Link href="/usuarios" className="min-h-11 content-center px-2 text-sm font-semibold text-blue-600 hover:underline">
              Limpar
            </Link>
          ) : null}
        </div>
      </form>

      <p className="mb-3 text-sm text-graphite-500" role="status">
        {filtered ? (
          <>
            <strong className="text-navy-900">{users.total.toLocaleString('pt-BR')}</strong> conta(s) com esses filtros.
          </>
        ) : (
          <>
            <strong className="text-navy-900">{users.total.toLocaleString('pt-BR')}</strong> pessoas cadastradas até agora.
          </>
        )}{' '}
        {users.total > PAGE_SIZE ? `Mostrando ${from} a ${to}.` : null}
      </p>

      {users.items.length ? (
        <div className="overflow-x-auto rounded-2xl border border-ivory-300 bg-white">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-ivory-300 bg-ivory-50 text-xs font-bold text-graphite-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Pessoa</th>
                <th scope="col" className="px-4 py-3">Idade</th>
                <th scope="col" className="px-4 py-3">Cadastro</th>
                <th scope="col" className="px-4 py-3">Último uso</th>
                <th scope="col" className="px-4 py-3 text-right">XP</th>
                <th scope="col" className="px-4 py-3">Plano</th>
                <th scope="col" className="px-4 py-3">Perfil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {users.items.map((user) => (
                <tr key={user.id} className="hover:bg-ivory-50">
                  <td className="px-4 py-3">
                    <Link href={`/usuarios/${user.id}`} className="font-semibold text-navy-900 hover:text-blue-600 hover:underline">
                      {user.name}
                    </Link>
                    {user.id === me.id ? <span className="ml-1 text-xs text-graphite-500">(você)</span> : null}
                    <span className="block text-xs text-graphite-500">
                      {user.username ? `@${user.username} · ` : ''}
                      {user.email}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {user.google_linked ? <Tag>Google</Tag> : null}
                      {!user.onboarded ? <Tag tone="amber">Sem onboarding</Tag> : null}
                      {user.suspended ? <Tag tone="red">Suspensa</Tag> : null}
                      {!user.has_document && user.age_group !== 'kids' ? <Tag tone="gray">Sem CPF</Tag> : null}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-graphite-700">{AGE_LABELS[user.age_group ?? 'unknown']}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-graphite-700">{formatDay(user.created_at)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-graphite-700">
                    {formatAgo(user.last_active_at)}
                    {user.events ? <span className="block text-xs text-graphite-500">{user.events.toLocaleString('pt-BR')} {user.events === 1 ? 'ação' : 'ações'}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{user.xp.toLocaleString('pt-BR')}</td>
                  <td className="px-4 py-3">{user.plan ? <Tag tone="teal">{planLabel(user.plan)}</Tag> : <span className="text-graphite-500">Free</span>}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-ivory-200 px-2.5 py-1 text-xs font-bold whitespace-nowrap">{ROLE_LABELS[user.role]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState>{filtered ? 'Ninguém com esses filtros.' : 'Ninguém se cadastrou ainda.'}</EmptyState>
      )}

      {pages > 1 ? (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={link(page - 1)} className="font-semibold text-blue-600">
              ← Anteriores
            </Link>
          ) : (
            <span />
          )}
          <span className="text-graphite-500">
            Página {page} de {pages}
          </span>
          {page < pages ? (
            <Link href={link(page + 1)} className="font-semibold text-blue-600">
              Próximas →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}

      <Card className="mt-8">
        <details>
          <summary className="cursor-pointer font-bold text-navy-900">O que cada perfil faz</summary>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {ROLES.map((r) => (
              <div key={r}>
                <dt className="font-semibold">{ROLE_LABELS[r]}</dt>
                <dd className="text-graphite-500">{ROLE_HINTS[r]}</dd>
              </div>
            ))}
          </dl>
        </details>
      </Card>
    </>
  );
}
