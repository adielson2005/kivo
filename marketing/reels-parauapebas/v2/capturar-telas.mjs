// Telas reais do app (modo visitante) para os celulares do vídeo: 390x844 em 3x.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(HERE, '..', '..', '..', 'apps', 'admin', 'package.json'));
const { chromium } = require('@playwright/test');
const SITE = process.env.SITE ?? 'https://kivo-delta-lilac.vercel.app';
const OUT = join(HERE, 'telas');
mkdirSync(OUT, { recursive: true });

const now = new Date().toISOString();
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'pt-BR' });
await ctx.addInitScript(`
  localStorage.setItem('kivo.session', JSON.stringify({ state: { session: { kind: 'guest', since: '${now}' } }, version: 1 }));
  localStorage.setItem('kivo.profile', JSON.stringify({ state: { onboarded: true, nickname: 'Ana', ageGroup: 'teens', knowledge: 'some', goal: 'build', interests: ['web', 'ai'], dailyMinutes: 10, diagnosisScore: 2 }, version: 1 }));
`);
const p = await ctx.newPage();
const ready = async () => {
  await p.getByText('Tecnologia se aprende fazendo.').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => undefined);
  await p.waitForTimeout(1800);
};
const shot = async (name) => {
  await p.screenshot({ path: join(OUT, `${name}.png`) });
  console.log('ok', name);
};

for (const [path, name, act] of [
  ['/', 'inicio'],
  ['/lesson/algoritmos', 'aula'],
  ['/lesson/algoritmos', 'aula-explica', async () => {
    await p.locator('text=Começar').last().click();
    await p.waitForTimeout(1500);
  }],
  ['/game/bug-hunt', 'jogo-bug'],
  ['/game/algorithm', 'jogo-algoritmo'],
  ['/dictionary/algoritmo', 'dicionario'],
  ['/dictionary/algoritmo', 'dicionario-idiomas', async () => {
    await p.mouse.wheel(0, 900);
    await p.waitForTimeout(900);
  }],
  ['/explore', 'explorar'],
  ['/learn', 'aprender'],
  ['/missions', 'missoes'],
  ['/game/memory', 'jogo-memoria'],
  ['/game/lightning', 'jogo-relampago'],
]) {
  await p.goto(`${SITE}${path}`, { waitUntil: 'networkidle', timeout: 90000 });
  await ready();
  if (act) await act().catch((e) => console.log('ação falhou em', name, e.message));
  await shot(name);
}
await b.close();
