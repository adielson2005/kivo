import type { Metadata } from 'next';
import Link from 'next/link';

import { DailyBars } from '@/components/DailyBars';
import { Alert, Card, PageHeader, Stat } from '@/components/ui';
import { AGE_LABELS, auditLabel, formatAgo, formatDate, percent, planLabel } from '@/lib/labels';
import { api, can, currentUser } from '@/lib/session';
import type { AdminUser, AuditEntry, Page, Stats } from '@/lib/types';

export const metadata: Metadata = { title: 'Início' };

const AGE_ORDER = ['kids', 'teens', 'adults', 'unknown'] as const;

function Share({ label, value, total, href }: { label: string; value: number; total: number; href?: string }) {
  const share = percent(value, total);
  const text = (
    <span className="flex justify-between gap-3 text-sm">
      <span>{label}</span>
      <span className="font-semibold tabular-nums">
        {value.toLocaleString('pt-BR')} <span className="font-normal text-graphite-500">({share}%)</span>
      </span>
    </span>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className="block hover:text-blue-600">
          {text}
        </Link>
      ) : (
        text
      )}
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-ivory-200" aria-hidden>
        <div className="h-full rounded-full bg-blue-500" style={{ width: `${share}%` }} />
      </div>
    </li>
  );
}

export default async function HomePage() {
  const me = await currentUser();
  const [stats, audit, recent] = await Promise.all([
    api<Stats>('/api/v1/admin/stats'),
    can(me, 'audit.read') ? api<Page<AuditEntry>>('/api/v1/admin/audit', { query: { limit: 6 } }) : null,
    can(me, 'users.read') ? api<Page<AdminUser>>('/api/v1/admin/users', { query: { limit: 6, sort: 'recent' } }) : null,
  ]);
  const paid = Object.values(stats.plans).reduce((a, b) => a + b, 0);
  const usersLink = (query: string) => (can(me, 'users.read') ? `/usuarios?${query}` : undefined);

  return (
    <>
      <PageHeader
        title={`Olá, ${me.name.split(' ')[0]}`}
        description="Quem está usando o Kivo Lab e o que passa pela revisão antes de chegar ao app."
      />

      {stats.open_org_requests && can(me, 'billing.read') ? (
        <div className="mb-6">
          <Alert>
            <Link href="/escolas" className="font-semibold underline">
              {stats.open_org_requests === 1
                ? '1 escola pediu uma proposta e ainda não teve resposta.'
                : `${stats.open_org_requests} escolas pediram uma proposta e ainda não tiveram resposta.`}
            </Link>
          </Alert>
        </div>
      ) : null}

      <h2 className="mb-3 text-sm font-bold tracking-wide text-graphite-500 uppercase">Pessoas</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Contas cadastradas" value={stats.users} href={usersLink('')} hint="Todas, desde o começo" />
        <Stat label="Novas hoje" value={stats.signups.today} hint={`${stats.signups.week.toLocaleString('pt-BR')} nos últimos 7 dias`} />
        <Stat label="Novas em 30 dias" value={stats.signups.month} />
        <Stat
          label="Usaram nos últimos 7 dias"
          value={stats.active_week}
          href={usersLink('uso=ativos')}
          hint={`${percent(stats.active_week, stats.users)}% das contas`}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <DailyBars title="Cadastros por dia" days={stats.daily} field="signups" unit="cadastros" />
        <DailyBars title="Pessoas que usaram o app, por dia" days={stats.daily} field="active" unit="pessoas" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <h3 className="mb-3 font-bold text-navy-900">Idade</h3>
          <ul className="flex flex-col gap-3">
            {AGE_ORDER.map((age) => (
              <Share key={age} label={AGE_LABELS[age]} value={stats.age_groups[age] ?? 0} total={stats.users} href={usersLink(`faixa=${age}`)} />
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="mb-3 font-bold text-navy-900">Como entraram</h3>
          <ul className="flex flex-col gap-3">
            <Share label="Terminaram o onboarding" value={stats.onboarded} total={stats.users} />
            <Share label="Com conta Google" value={stats.google} total={stats.users} />
            <Share label="Nunca fizeram uma atividade" value={stats.users - stats.ever_active} total={stats.users} href={usersLink('uso=nunca')} />
          </ul>
        </Card>
        <Card>
          <h3 className="mb-3 font-bold text-navy-900">Planos pagos</h3>
          {paid ? (
            <ul className="flex flex-col gap-3">
              {Object.entries(stats.plans).map(([plan, n]) => (
                <Share key={plan} label={planLabel(plan)} value={n} total={stats.users} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-graphite-500">Ninguém com plano pago agora. Todas as contas estão no Free.</p>
          )}
          {can(me, 'billing.read') ? (
            <Link href="/pagamentos" className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline">
              Ver pagamentos
            </Link>
          ) : null}
        </Card>
      </div>

      {recent ? (
        <Card className="mt-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-navy-900">Últimos cadastros</h3>
            <Link href="/usuarios" className="text-sm font-semibold text-blue-600 hover:underline">
              Ver todos
            </Link>
          </div>
          {recent.items.length ? (
            <ul className="divide-y divide-ivory-200">
              {recent.items.map((user) => (
                <li key={user.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <Link href={`/usuarios/${user.id}`} className="font-semibold text-navy-900 hover:text-blue-600 hover:underline">
                    {user.name} <span className="font-normal text-graphite-500">· {user.email}</span>
                  </Link>
                  <span className="text-graphite-500">
                    {formatDate(user.created_at)} · último uso: {formatAgo(user.last_active_at).toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-graphite-500">Ninguém se cadastrou ainda.</p>
          )}
        </Card>
      ) : null}

      <h2 className="mt-10 mb-3 text-sm font-bold tracking-wide text-graphite-500 uppercase">Conteúdo</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Em revisão" value={stats.content.review} href="/revisao" hint="Esperando outra pessoa aprovar" />
        <Stat label="Publicados" value={stats.content.published} href="/conteudo?situacao=published" hint="O que aparece no app e dá XP" />
        <Stat label="Rascunhos" value={stats.content.draft} href="/conteudo?situacao=draft" />
        <Stat label="Arquivados" value={stats.content.archived} href="/conteudo?situacao=archived" />
      </div>
      <p className="mt-3 text-sm text-graphite-500">
        {stats.events.toLocaleString('pt-BR')} ações de aprendizagem recebidas até hoje (aulas, fases, respostas…).
      </p>

      <h2 className="mt-10 mb-3 text-sm font-bold tracking-wide text-graphite-500 uppercase">Voz do app</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Áudios gerados" value={stats.speech.audios} hint="Cada trecho é gerado uma vez e fica guardado" />
        <Stat label="Trechos a gerar" value={stats.speech.pending} hint="Pediram e não tinham voz; a ação “Voz do app” gera" />
        <Card className="sm:col-span-2">
          <p className="text-sm font-semibold text-graphite-500">Voz ativa</p>
          <p className="mt-1 text-lg font-extrabold text-navy-900">
            {stats.speech.provider === 'elevenlabs' ? 'ElevenLabs (nuvem)' : 'Kokoro (na API)'}
          </p>
          <p className="mt-1 truncate text-xs text-graphite-500">
            {stats.speech.voice} · {stats.speech.model}
            {stats.speech.generating ? '' : ' · servindo só o que está no banco'}
          </p>
        </Card>
      </div>

      {audit ? (
        <Card className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-navy-900">Últimas alterações da equipe</h2>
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

