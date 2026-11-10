import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Painel · Kivo Lab', template: '%s · Painel Kivo Lab' },
  description: 'Painel administrativo do Kivo Lab: conteúdo com revisão, perfis e auditoria.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={manrope.variable}>
      <body className="min-h-screen bg-ivory-100 font-sans text-graphite-900 antialiased">{children}</body>
    </html>
  );
}
