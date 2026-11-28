// Exporta cada post (<section class="post">) em PNG 2160x2700 (o dobro de 1080x1350, nítido no Instagram).
//   node render.mjs            -> saida/<id>.png
//   SCALE=1 node render.mjs     -> prévia em 1080x1350
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(HERE, '..', '..', 'apps', 'admin', 'package.json'));
const { chromium } = require('@playwright/test');
const OUT = join(HERE, 'saida');
mkdirSync(OUT, { recursive: true });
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
for (const post of await page.locator('section.post').all()) {
  const id = await post.getAttribute('id');
  await post.screenshot({ path: join(OUT, `${id}.png`) });
  console.log('ok', id);
}
await browser.close();
server.close();
