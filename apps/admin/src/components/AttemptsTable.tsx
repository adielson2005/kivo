import Link from 'next/link';

import { Tag } from '@/components/ui';
import { formatDate } from '@/lib/labels';
import type { AttemptAccount, DocumentAttempt } from '@/lib/types';

const id = (n: number) => String(n).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');

function Account({ account, missing }: { account: AttemptAccount | null; missing: string }) {
  if (!account) return <span className="text-graphite-500">{missing}</span>;
  return (
    <>
      <Link href={`/usuarios/${account.id}`} className="font-semibold text-navy-900 hover:text-blue-600 hover:underline">
        {account.name}
      </Link>
      {account.suspended ? (
        <span className="ml-1">
          <Tag tone="red">Suspensa</Tag>
        </span>
      ) : null}
      <span className="block text-xs text-graphite-500">
        {account.email} · ID {id(account.public_id)}
      </span>
    </>
  );
}

/**
 * Tentativas de conta duplicada pelo CPF: quem tentou, a conta que já tem o CPF e quantas contas
 * já tentaram o mesmo CPF. O CPF em si nunca chega aqui (nem a impressão dele).
 */
export function AttemptsTable({ items, caption }: { items: DocumentAttempt[]; caption?: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-ivory-300 bg-white">
      <table className="w-full min-w-[760px] text-left text-sm">
        {caption ? <caption className="px-4 pt-3 text-left text-xs font-bold text-graphite-500 uppercase">{caption}</caption> : null}
        <thead className="border-b border-ivory-300 bg-ivory-50 text-xs font-bold text-graphite-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">Quando</th>
            <th scope="col" className="px-4 py-3">Quem tentou</th>
            <th scope="col" className="px-4 py-3">Conta dona do CPF</th>
            <th scope="col" className="px-4 py-3">Resultado</th>
            <th scope="col" className="px-4 py-3 text-right">Contas no mesmo CPF</th>
            <th scope="col" className="px-4 py-3">IP</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ivory-200">
          {items.map((a) => (
            <tr key={a.id} className="align-top hover:bg-ivory-50">
              <td className="px-4 py-3 whitespace-nowrap text-graphite-700">{formatDate(a.at)}</td>
              <td className="px-4 py-3">
                <Account account={a.user} missing="Conta excluída" />
              </td>
              <td className="px-4 py-3">
                <Account account={a.owner} missing="Conta excluída (CPF livre)" />
              </td>
              <td className="px-4 py-3">
                {a.outcome === 'locked' ? <Tag tone="red">Travada (insistiu)</Tag> : <Tag tone="amber">CPF já em uso</Tag>}
              </td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums">
                {a.accounts_tried}
                {a.accounts_tried > 1 ? <span className="block text-xs font-normal text-red-600">várias contas</span> : null}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-graphite-700">{a.ip ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
