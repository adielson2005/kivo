// Exporta cada tela (<section class="slide" data-post="..." data-n="...">) em PNG 2160x2700
// (o dobro de 1080x1350, o formato 4:5 do feed; fica nítido no Instagram).
//   node render.mjs              -> saida/<post>/<n>.png
//   SO=c1 node render.mjs        -> só os posts cujo nome começa com "c1"
//   SCALE=1 node render.mjs      -> prévia em 1080x1350
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(HERE, '..', '..', 'apps', 'admin', 'package.json'));
const { chromium } = require('@playwright/test');
const OUT = join(HERE, 'saida');
const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  const path = normalize(join(HERE, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!path.startsWith(HERE) || !existsSync(path) || statSync(path).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' });
  createReadStream(path).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 1400 }, deviceScaleFactor: Number(process.env.SCALE ?? 2) });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
for (const slide of await page.locator('section.slide').all()) {
  const post = await slide.getAttribute('data-post');
  const n = await slide.getAttribute('data-n');
  if (process.env.SO && !post.startsWith(process.env.SO)) continue;
  mkdirSync(join(OUT, post), { recursive: true });
  await slide.screenshot({ path: join(OUT, post, `${n}.png`) });
  console.log('ok', post, n);
}
await browser.close();
server.close();
