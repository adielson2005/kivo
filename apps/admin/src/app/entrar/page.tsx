import type { Metadata } from 'next';

import { Alert } from '@/components/ui';
import { googleClientId } from '@/lib/google';
import { one } from '@/lib/schemas';

import { GoogleLogin } from './GoogleLogin';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Entrar' };

const REASONS: Record<string, string> = {
  expirou: 'Sua sessão terminou. Entre de novo.',
  'sem-acesso': 'Sua conta não tem acesso ao painel. Peça um perfil a um administrador.',
  indisponivel: 'Não deu para falar com a API agora. Tente entrar de novo daqui a pouco.',
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ motivo?: string | string[] }> }) {
  const motivo = one((await searchParams).motivo);
  const reason = motivo ? REASONS[motivo] : undefined;
  const clientId = googleClientId();

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-navy-900 p-12 text-ivory-50 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-blue-500/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-orange-500/20 blur-3xl"
        />
        <p className="relative text-xl font-extrabold tracking-tight">
          kivo lab<span className="text-orange-500">.</span> <span className="font-semibold text-blue-400">painel</span>
        </p>
        <div className="relative max-w-md">
          <h1 className="text-4xl leading-tight font-extrabold">
            Conteúdo bom passa por revisão<span className="text-orange-500">.</span>
          </h1>
          <p className="mt-4 text-ivory-300">
            Aqui a equipe escreve, revisa e publica as aulas, as fases e o dicionário do Kivo Lab. Nada vai para o app
            sem que outra pessoa aprove.
          </p>
        </div>
        <p className="relative text-sm text-graphite-400">Acesso restrito à equipe. Toda alteração fica registrada.</p>
      </section>

      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <p className="mb-8 text-lg font-extrabold tracking-tight text-navy-900 lg:hidden">
            kivo lab<span className="text-orange-500">.</span> painel
          </p>
          <h2 className="text-2xl font-extrabold text-navy-900">Entrar</h2>
          <p className="mt-1 mb-6 text-sm text-graphite-500">Use a mesma conta do app. O acesso depende do seu perfil.</p>
          {reason ? (
            <div className="mb-4">
              <Alert>{reason}</Alert>
            </div>
          ) : null}
          {clientId ? (
            <>
              <GoogleLogin clientId={clientId} />
              <p className="my-5 flex items-center gap-3 text-xs font-semibold text-graphite-500 uppercase before:h-px before:flex-1 before:bg-ivory-300 after:h-px after:flex-1 after:bg-ivory-300">
                ou com e-mail e senha
              </p>
            </>
          ) : null}
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
