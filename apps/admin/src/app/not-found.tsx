import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-2xl font-extrabold text-navy-900">
        Não encontramos esta página<span className="text-orange-500">.</span>
      </h1>
      <p className="mt-2 text-graphite-500">O item pode ter sido removido, ou o endereço está errado.</p>
      <Link href="/conteudo" className="mt-6 inline-block font-semibold text-blue-600 hover:underline">
        Voltar para o conteúdo
      </Link>
    </main>
  );
}
