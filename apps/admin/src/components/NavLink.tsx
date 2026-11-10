'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLink({ href, children }: { href: string; children: string }) {
  const pathname = usePathname();
  const active = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={[
        'relative flex min-h-11 shrink-0 items-center rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-colors',
        active ? 'bg-navy-800 text-ivory-50' : 'text-ivory-300 hover:bg-navy-800/60 hover:text-ivory-50',
      ].join(' ')}>
      {active ? <span aria-hidden className="absolute left-1 size-1.5 rounded-full bg-orange-500" /> : null}
      <span className="pl-2">{children}</span>
    </Link>
  );
}
