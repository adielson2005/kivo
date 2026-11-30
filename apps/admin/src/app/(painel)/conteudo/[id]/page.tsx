import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ContentEditor } from '@/components/content/ContentEditor';
import { DataDiff } from '@/components/content/DataDiff';
import { RejectForm, StepButton } from '@/components/content/Workflow';
import { Alert, Card, PageHeader, StatusBadge } from '@/components/ui';
import { ApiError } from '@/lib/api-core';
import { formatDate, KIND_LABELS } from '@/lib/labels';
import { one, prettyJson } from '@/lib/schemas';
import { api, requirePermission } from '@/lib/session';
import type { ContentDetail } from '@/lib/types';

import { approveContent, moveContent, rejectContent, saveContent } from '../actions';

export const metadata: Metadata = { title: 'Conteúdo' };

const DONE: Record<string, string> = {
  criado: 'Rascunho criado. Quando estiver pronto, envie para revisão.',
  salvo: 'Rascunho salvo.',
  submit: 'Enviado para revisão. Agora outra pessoa precisa aprovar.',
  approve: 'Aprovado e publicado. O app recebe na próxima vez que for aberto.',
  reject: 'Devolvido para ajustes, com o seu comentário.',
  archive: 'Arquivado: sai do app na próxima vez que ele for aberto.',
  restore: 'Restaurado como rascunho. Para voltar ao app, passa pela revisão de novo.',
};

async function load(id: string): Promise<ContentDetail> {
  try {
    return await api<ContentDetail>(`/api/v1/admin/content/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) notFound();
    throw error;
  }
}

export default async function ContentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ feito?: string | string[] }>;
}) {
  await requirePermission('content.read');
  const { id } = await params;
  const feito = one((await searchParams).feito);
  const item = await load(id);
  const has = (action: ContentDetail['actions'][number]) => item.actions.includes(action);
  const done = feito ? DONE[feito] : undefined;
  // No ar = aprovado e não arquivado. Um rascunho restaurado guarda a última versão publicada, mas fora do ar.
  const live = item.status !== 'archived' && item.published_at !== null;

  return (
    <>
      <nav aria-label="Caminho" className="mb-3 text-sm text-graphite-500">
        <Link href="/conteudo" className="font-semibold text-blue-600 hover:underline">
          Conteúdo
        </Link>{' '}
        / {KIND_LABELS[item.kind]}
      </nav>
      <PageHeader title={item.title} description={`${KIND_LABELS[item.kind]} · id ${item.ref}`} actions={<StatusBadge status={item.status} />} />

      <div className="mb-5 flex flex-col gap-3">
        {done ? <Alert tone="success">{done}</Alert> : null}
        {item.review_note && item.status === 'draft' ? (
          <Alert>
            <strong>Devolvido na revisão:</strong> “{item.review_note}”
          </Alert>
        ) : null}
        {item.status === 'review' && has('reject') && !has('approve') ? (
          <Alert>Você fez a última edição deste item: a aprovação precisa ser de outra pessoa.</Alert>
        ) : null}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
        {item.published_data && item.status !== 'published' ? (
          <Card>
            <h2 className="mb-1 font-bold text-navy-900">{live ? 'O que muda no app se for aprovado' : 'Diferença para a última versão publicada'}</h2>
            <DataDiff
              published={item.published_data}
              draft={item.draft_data}
              publishedTitle={item.published_title}
              draftTitle={item.title}
            />
          </Card>
        ) : null}
        <Card>
          {has('edit') ? (
            <ContentEditor key={item.version} item={item} save={saveContent.bind(null, item.id, item.version)} />
          ) : (
            <>
              <h2 className="mb-3 font-bold text-navy-900">Dados do rascunho</h2>
              <pre className="max-h-[32rem] overflow-auto rounded-xl bg-ivory-50 p-4 font-mono text-xs leading-5 break-words whitespace-pre-wrap">
                {prettyJson(item.draft_data)}
              </pre>
            </>
          )}
        </Card>
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Próximos passos</h2>
            <div className="flex flex-col gap-3">
              {has('submit') ? (
                <StepButton action={moveContent.bind(null, item.id, 'submit')} label="Enviar para revisão" tone="accent" />
              ) : null}
              {has('approve') ? (
                <StepButton action={approveContent.bind(null, item.id, item.version)} label="Aprovar e publicar" tone="accent" />
              ) : null}
              {has('reject') ? <RejectForm action={rejectContent.bind(null, item.id)} /> : null}
              {has('restore') ? (
                <StepButton action={moveContent.bind(null, item.id, 'restore')} label="Restaurar como rascunho" tone="quiet" />
              ) : null}
              {has('archive') ? (
                <StepButton
                  action={moveContent.bind(null, item.id, 'archive')}
                  label={live ? 'Arquivar (tirar do app)' : 'Arquivar'}
                  tone="danger"
                  confirmText={
                    live
                      ? 'Arquivar tira este item do app. Para voltar, ele passa pela revisão de novo. Continuar?'
                      : 'Arquivar este item? Dá para restaurar depois.'
                  }
                />
              ) : null}
              {!item.actions.some((a) => a !== 'edit') ? (
                <p className="text-sm text-graphite-500">Nada a fazer agora com o seu perfil.</p>
              ) : null}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Detalhes</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <dt className="text-graphite-500">Versão</dt>
              <dd className="tabular-nums">{item.version}</dd>
              <dt className="text-graphite-500">Editado</dt>
              <dd>
                {formatDate(item.updated_at)}
                {item.updated_by_email ? <span className="block text-xs text-graphite-500">{item.updated_by_email}</span> : null}
              </dd>
              <dt className="text-graphite-500">No app desde</dt>
              <dd>{formatDate(item.published_at)}</dd>
            </dl>
          </Card>

          {item.published_data ? (
            <Card>
              <details>
                <summary className="cursor-pointer font-bold text-navy-900">
                  {live ? 'Versão no app' : 'Última versão publicada (hoje fora do app)'}
                </summary>
                <p className="mt-2 text-sm text-graphite-500">{item.published_title ?? item.title}</p>
                <pre className="mt-2 max-h-96 overflow-auto rounded-xl bg-ivory-50 p-3 font-mono text-xs leading-5 break-words whitespace-pre-wrap">
                  {prettyJson(item.published_data)}
                </pre>
              </details>
            </Card>
          ) : null}
        </aside>
      </div>
    </>
  );
}
