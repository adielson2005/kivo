import type { NextConfig } from 'next';

// Na Vercel (Services) o painel mora em /painel, no mesmo domínio do app web e da API.
const basePath = process.env.KIVO_ADMIN_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  basePath,
  // O mesmo prefixo para o código do servidor (cookies, caminhos).
  env: { KIVO_ADMIN_BASE_PATH: basePath ?? '' },
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Painel interno: nunca dentro de outro site, sem vazar a URL de origem.
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ],
      },
      {
        // "Entrar com Google": o botão do Google precisa saber a origem da página (só a origem,
        // nunca o caminho). Vem depois, então vale no lugar do no-referrer acima só aqui.
        source: '/entrar',
        headers: [{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }],
      },
    ];
  },
};

export default nextConfig;
