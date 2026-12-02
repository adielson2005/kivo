/**
 * Arquivos do site que não são o app: escritos em dist/ depois do `expo export`, para a Vercel
 * servir antes da regra "tudo vai para o index.html".
 *
 * - /.well-known/assetlinks.json (Android) e /.well-known/apple-app-site-association (iOS):
 *   provam que o domínio é do app. Com eles, os links https://www.kivolab.app.br/... abrem o
 *   app verificado — outro app não consegue se passar pelo Kivo Lab (o esquema kivolab:// não
 *   tem dono). Precisam da impressão SHA-256 da chave que assina o app no Google Play
 *   (Play Console → Integridade do app → Assinatura de apps) e do Team ID da Apple:
 *     KIVO_ANDROID_SHA256=AA:BB:…  (várias separadas por vírgula: a do Play e a do upload/EAS)
 *     KIVO_APPLE_TEAM_ID=ABCDE12345
 *   Sem elas, os arquivos saem válidos e vazios (nenhum app verificado).
 * - /.well-known/security.txt (RFC 9116): onde avisar de uma falha de segurança. Contato:
 *   KIVO_SECURITY_EMAIL, senão EXPO_PUBLIC_PRIVACY_EMAIL, senão a página de privacidade.
 *   Vence em 1 ano a partir de cada publicação.
 * - /robots.txt e /sitemap.xml: as páginas abertas, para os buscadores.
 *
 * Uso: node scripts/site-files.mjs [pasta de saída, padrão dist]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE = (process.env.KIVO_SITE_URL || 'https://www.kivolab.app.br').replace(/\/+$/, '');
const PACKAGE = 'app.kivolab.mobile';
const out = process.argv[2] || 'dist';
const env = (name) => process.env[name]?.trim() || '';

/** Caminhos que abrem no app quando o link é tocado no celular (o resto fica no navegador). */
const APP_PATHS = ['/user/*', '/lesson/*', '/practice/*', '/game/*', '/video/*', '/subject/*', '/roadmap/*', '/career/*'];

/** Páginas abertas a qualquer um (visitante), para o sitemap. */
const PUBLIC_PAGES = ['/', '/login', '/legal/terms', '/legal/privacy', '/plans', '/games', '/dictionary'];

export function assetLinks(fingerprints) {
  if (!fingerprints.length) return [];
  return [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: PACKAGE, sha256_cert_fingerprints: fingerprints },
    },
  ];
}

export function appleAssociation(teamId) {
  const details = teamId ? [{ appIDs: [`${teamId}.${PACKAGE}`], components: APP_PATHS.map((p) => ({ '/': p })) }] : [];
  return { applinks: { details } };
}

export function securityTxt(now = new Date()) {
  const email = env('KIVO_SECURITY_EMAIL') || env('EXPO_PUBLIC_PRIVACY_EMAIL');
  const expires = new Date(now.getTime() + 365 * 86_400_000);
  return [
    `Contact: ${email ? `mailto:${email}` : `${SITE}/privacy`}`,
    `Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, 'Z')}`,
    'Preferred-Languages: pt, en',
    `Canonical: ${SITE}/.well-known/security.txt`,
    `Policy: ${SITE}/legal/privacy`,
    '',
  ].join('\n');
}

export const robotsTxt = () =>
  ['User-agent: *', 'Allow: /', 'Disallow: /api/', 'Disallow: /painel', '', `Sitemap: ${SITE}/sitemap.xml`, ''].join('\n');

export function sitemapXml(today = new Date().toISOString().slice(0, 10)) {
  const urls = PUBLIC_PAGES.map((p) => `  <url><loc>${SITE}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod></url>`);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''].join('\n');
}

function main() {
  const fingerprints = env('KIVO_ANDROID_SHA256')
    .split(',')
    .map((f) => f.trim().toUpperCase())
    .filter((f) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f));
  const wellKnown = join(out, '.well-known');
  mkdirSync(wellKnown, { recursive: true });
  writeFileSync(join(wellKnown, 'assetlinks.json'), JSON.stringify(assetLinks(fingerprints), null, 2) + '\n');
  writeFileSync(join(wellKnown, 'apple-app-site-association'), JSON.stringify(appleAssociation(env('KIVO_APPLE_TEAM_ID'))) + '\n');
  writeFileSync(join(wellKnown, 'security.txt'), securityTxt());
  writeFileSync(join(out, 'robots.txt'), robotsTxt());
  writeFileSync(join(out, 'sitemap.xml'), sitemapXml());
  if (!fingerprints.length) console.warn('site-files: sem KIVO_ANDROID_SHA256, o assetlinks.json sai vazio.');
  console.log(`site-files: .well-known, robots.txt e sitemap.xml em ${out}/`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
