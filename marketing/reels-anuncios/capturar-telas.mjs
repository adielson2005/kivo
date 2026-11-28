// Telas reais do app publicado (modo visitante, perfil de 13 a 17 anos) para os celulares dos
// vídeos: 390x844 em 3x.   node capturar-telas.mjs
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(HERE, '..', '..', 'apps', 'admin', 'package.json'));
const { chromium } = require('@playwright/test');
const SITE = process.env.SITE ?? 'https://kivo-delta-lilac.vercel.app';
const OUT = join(HERE, 'telas');
mkdirSync(OUT, { recursive: true });

const now = new Date().toISOString();
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'pt-BR' });
await ctx.addInitScript(`
  localStorage.setItem('kivo.session', JSON.stringify({ state: { session: { kind: 'guest', since: '${now}' } }, version: 1 }));
  localStorage.setItem('kivo.profile', JSON.stringify({ state: { onboarded: true, nickname: 'Ana', ageGroup: 'teens', knowledge: 'some', goal: 'build', interests: ['web', 'ai'], dailyMinutes: 10, diagnosisScore: 2 }, version: 1 }));
`);
const p = await ctx.newPage();
const id = (t) => p.locator(`[data-testid="${t}"]`);
const open = async (path) => {
  await p.goto(`${SITE}${path}`, { waitUntil: 'networkidle', timeout: 90000 });
  await p.getByText('Tecnologia se aprende fazendo.').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => undefined);
  await p.waitForTimeout(1800);
};
const shot = async (name) => {
  await p.screenshot({ path: join(OUT, `${name}.png`) });
  console.log('ok', name);
};
/** Só o "vídeo" do episódio (o palco), rolado para o meio da tela. */
const stage = async (name) => {
  await id('video-stage').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await p.waitForTimeout(400);
  await shot(name);
  await id('video-stage').screenshot({ path: join(OUT, `${name}-palco.png`) });
};
const step = async (name, fn) => {
  try {
    await fn();
  } catch (e) {
    console.log('falhou', name, e.message.split('\n')[0]);
  }
};

await step('aprender', async () => { await open('/learn'); await shot('aprender'); });
await step('materia', async () => { await open('/subject/python'); await shot('materia'); });
await step('episodio', async () => {
  await open('/video/python-aula');
  await shot('ep-capa');
  // Toca, espera a abertura e pausa num momento com o quadro animado.
  await id('video-play').click();
  for (const [wait, name] of [[2600, 'ep-abertura'], [5200, 'ep-cena']]) {
    await p.waitForTimeout(wait);
    await stage(name);
  }
  // Capítulo 2 (mão na massa): o código digitando.
  await id('video-chapter-2').click().catch(() => undefined);
  for (const [wait, name] of [[2400, 'ep-cap2'], [3000, 'ep-codigo'], [4000, 'ep-codigo2']]) {
    await p.waitForTimeout(wait);
    await stage(name);
  }
  // Pausa interativa: pula para o capítulo 3 e espera a pergunta.
  await id('video-chapter-3').click().catch(() => undefined);
  for (let k = 0; k < 40; k += 1) {
    if (await id('video-pause').count()) break;
    await p.waitForTimeout(1000);
  }
  await p.waitForTimeout(1500);
  await stage('ep-pausa');
  const opt = p.locator('[data-testid^="video-pause-option-"]').first();
  if (await opt.count()) {
    await opt.click();
    await p.waitForTimeout(1600);
    await stage('ep-pausa-resposta');
  }
});
await step('jogo', async () => { await open('/game/lightning'); await shot('jogo-relampago'); });
await step('inicio', async () => { await open('/'); await shot('inicio'); });
await b.close();
