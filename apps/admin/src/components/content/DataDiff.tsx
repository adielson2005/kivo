import { diffCounts, diffLines, withContext } from '@/lib/diff';
import { prettyJson } from '@/lib/schemas';

const SIGN = { added: '+', removed: '−', same: ' ' } as const;
const TONE = {
  added: 'bg-teal-100 text-teal-700',
  removed: 'bg-red-100 text-red-600',
  same: 'text-graphite-700',
} as const;

/** O que muda no app se este rascunho for aprovado: versão publicada × rascunho, linha a linha. */
export function DataDiff({
  published,
  draft,
  publishedTitle,
  draftTitle,
}: {
  published: Record<string, unknown>;
  draft: Record<string, unknown>;
  publishedTitle: string | null;
  draftTitle: string;
}) {
  const lines = diffLines(prettyJson(published), prettyJson(draft));
  const { added, removed } = diffCounts(lines);
  const titleChanged = publishedTitle !== null && publishedTitle !== draftTitle;

  if (!added && !removed && !titleChanged) {
    return <p className="text-sm text-graphite-500">O rascunho é igual à versão publicada.</p>;
  }
  return (
    <>
      <p className="mb-3 text-sm text-graphite-500">
        <span className="font-semibold text-teal-700">+{added} linha(s)</span> no rascunho ·{' '}
        <span className="font-semibold text-red-600">−{removed} linha(s)</span> da versão publicada
        {titleChanged ? (
          <>
            {' '}
            · nome: “{publishedTitle}” → “{draftTitle}”
          </>
        ) : null}
      </p>
      <div className="max-h-[32rem] overflow-auto rounded-xl border border-ivory-300 bg-ivory-50 font-mono text-xs leading-5">
        <table className="w-full border-collapse">
          <tbody>
            {withContext(lines).map((chunk, i) =>
              chunk.kind === 'skip' ? (
                <tr key={i}>
                  <td colSpan={4} className="bg-ivory-200 px-3 py-1 text-center text-graphite-500">
                    … {chunk.count} linha(s) sem mudança …
                  </td>
                </tr>
              ) : (
                <tr key={i} className={TONE[chunk.kind]}>
                  <td className="w-10 px-2 text-right text-graphite-400 select-none">{chunk.oldNo ?? ''}</td>
                  <td className="w-10 px-2 text-right text-graphite-400 select-none">{chunk.newNo ?? ''}</td>
                  <td className="w-4 select-none" aria-label={chunk.kind === 'added' ? 'adicionada' : chunk.kind === 'removed' ? 'removida' : undefined}>
                    {SIGN[chunk.kind]}
                  </td>
                  <td className="pr-3 break-all whitespace-pre-wrap">{chunk.text}</td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
