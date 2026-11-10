import { defineConfig, devices } from '@playwright/test';

/**
 * Ponta a ponta: o painel de verdade (next start, depois do build) falando com a API de
 * verdade. Antes de rodar: API no ar com as contas de teste — o passo a passo está em
 * apps/admin/README.md, e o job "Painel" do CI faz o mesmo.
 *
 * E2E_BROWSER_CHANNEL=chrome (ou msedge) usa o navegador já instalado na máquina, sem
 * precisar de `playwright install`.
 */
const PORT = 3100;
const channel = process.env.E2E_BROWSER_CHANNEL;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  // Os testes dividem as mesmas contas e a mesma fila de revisão: um de cada vez.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, locale: 'pt-BR', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], ...(channel ? { channel } : {}) } }],
  webServer: {
    command: `node node_modules/next/dist/bin/next start --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/entrar`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { KIVO_API_URL: process.env.KIVO_API_URL ?? 'http://127.0.0.1:8000' },
  },
});
