import type { ReactNode } from 'react';

import { NavLink } from '@/components/NavLink';
import { ROLE_LABELS } from '@/lib/labels';
import { navFor } from '@/lib/navigation';
import { currentUser } from '@/lib/session';

import { logout } from '../entrar/actions';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const me = await currentUser();

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 z-20 bg-navy-900 text-ivory-50 shadow-sm lg:flex lg:h-screen lg:w-64 lg:flex-col lg:p-5 lg:shadow-none">
        <div className="flex items-center justify-between gap-4 px-4 py-3 lg:px-2 lg:py-0">
          <p className="text-lg font-extrabold tracking-tight">
            kivo lab<span className="text-orange-500">.</span> <span className="font-semibold text-blue-400">painel</span>
          </p>
        </div>
        <nav aria-label="Seções do painel" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-8 lg:flex-col lg:px-0">
          {navFor(me).map((item) => (
            <NavLink key={item.href} href={item.href}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden border-t border-navy-700 pt-4 lg:mt-auto lg:block">
          <p className="truncate text-sm font-semibold">{me.name}</p>
          <p className="truncate text-xs text-graphite-400">{me.email}</p>
          <p className="mt-2 inline-flex rounded-full bg-navy-800 px-2.5 py-1 text-xs font-bold text-blue-400">
            {ROLE_LABELS[me.role]}
          </p>
          <form action={logout} className="mt-4">
            <button
              type="submit"
              className="min-h-11 w-full rounded-xl border border-navy-700 text-sm font-semibold text-ivory-300 hover:bg-navy-800">
              Sair
            </button>
          </form>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 lg:py-10">
        {children}
        <form action={logout} className="mt-10 lg:hidden">
          <button type="submit" className="text-sm font-semibold text-graphite-500 underline">
            Sair ({me.email})
          </button>
        </form>
      </main>
    </div>
  );
}
