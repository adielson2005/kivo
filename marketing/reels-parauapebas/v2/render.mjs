// Grava o Reels v2: abre index.html no Chrome, mostra cada quadro (window.__seek) e manda para o ffmpeg.
//
//   node render.mjs                 -> saida/kivo-lab-reels-parauapebas-v2.mp4 (1080x1920, 60 fps)
//   node render.mjs --quadros 1,5,9 -> saida/quadro-<t>.jpg (revisão rápida)
//
// LINHA=<arquivo> usa outra linha do tempo (prévia antes da narração final).
// SS=2 renderiza em 2x e reduz (bordas mais suaves; mais lento).
//
// Variável FFMPEG: caminho do ffmpeg (padrão: o do pacote imageio-ffmpeg).
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(HERE, '..', '..', '..', 'apps', 'admin', 'package.json'));
const { chromium } = require('@playwright/test');
const OUT = join(HERE, 'saida');
mkdirSync(OUT, { recursive: true });

const linha = JSON.parse(readFileSync(process.env.LINHA ?? join(HERE, 'linha.json'), 'utf8'));
const envelope = JSON.parse(readFileSync(process.env.ENVELOPE ?? join(HERE, 'envelope.json'), 'utf8'));
const mascote = JSON.parse(readFileSync(join(HERE, 'mascote.json'), 'utf8'));
const SS = Number(process.env.SS ?? 1);

// Servidor só desta pasta (o Chrome não carrega fontes de file://).
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = createServer((req, res) => {
  // Arquivos da v2 primeiro; fontes e marca vêm da pasta da v1.
  const ROOT = dirname(HERE);
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const own = normalize(join(HERE, rel));
  const path = existsSync(own) ? own : normalize(join(ROOT, rel));
  if (!path.startsWith(ROOT) || !existsSync(path) || statSync(path).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' });
  createReadStream(path).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: SS });
await page.addInitScript(([l, e, m]) => { window.__LINHA = l; window.__ENV = e; window.__MASCOTE = m; }, [linha, envelope, mascote]);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
if (errors.length) console.log('erros na página:', errors);

const frame = async (t) => {
  await page.evaluate((x) => window.__seek(x), t);
  return page.screenshot({ type: 'jpeg', quality: 95 });
};

const arg = process.argv.indexOf('--quadros');
if (arg > 0) {
  const { writeFileSync } = await import('node:fs');
  for (const t of process.argv[arg + 1].split(',').map(Number)) {
    writeFileSync(join(OUT, `quadro-${t.toFixed(2)}.jpg`), await frame(t));
  }
  console.log('quadros prontos em', OUT);
} else {
  const ffmpeg = process.env.FFMPEG;
  const file = join(OUT, 'kivo-lab-reels-parauapebas-v2.mp4');
  const total = Math.round(linha.total * linha.fps);
  const enc = spawn(ffmpeg, [
    '-y', '-v', 'error',
    '-f', 'image2pipe', '-framerate', String(linha.fps), '-c:v', 'mjpeg', '-i', '-',
    '-i', join(HERE, 'trilha.wav'),
    // JPEG vem em faixa cheia (pc); vídeo para redes sociais usa a faixa de TV (bt709).
    '-vf', `${SS > 1 ? 'scale=1080:1920:flags=lanczos,' : ''}scale=in_range=pc:out_range=tv,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'animation', '-profile:v', 'high', '-level', '5.1',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-r', String(linha.fps), '-g', String(linha.fps * 2),
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
    '-movflags', '+faststart', '-shortest', file,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const started = Date.now();
  for (let i = 0; i < total; i += 1) {
    const buf = await frame(i / linha.fps);
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`quadro ${i}/${total} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  }
  enc.stdin.end();
  const code = await new Promise((r) => enc.on('close', r));
  console.log(code === 0 ? `pronto: ${file}` : `ffmpeg terminou com código ${code}`);
}
await browser.close();
server.close();
