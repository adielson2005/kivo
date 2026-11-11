import type { Metadata } from 'next';
import Link from 'next/link';

import { NewContentForm } from '@/components/content/NewContentForm';
import { Card, PageHeader } from '@/components/ui';
import { requirePermission } from '@/lib/session';

import { createContent } from '../actions';

export const metadata: Metadata = { title: 'Novo conteúdo' };

export default async function NewContentPage() {
  await requirePermission('content.edit');
  return (
    <>
      <nav aria-label="Caminho" className="mb-3 text-sm text-graphite-500">
        <Link href="/conteudo" className="font-semibold text-blue-600 hover:underline">
          Conteúdo
        </Link>{' '}
        / Novo
      </nav>
      <PageHeader
        title="Novo conteúdo"
        description="Começa como rascunho. Só aparece no app depois que outra pessoa revisar e aprovar."
      />
      <Card className="max-w-4xl">
        <NewContentForm create={createContent} />
      </Card>
    </>
  );
}
