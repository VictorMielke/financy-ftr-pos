import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:5174', viewport: { width: 1280, height: 900 }, trace: 'retain-on-failure', screenshot: 'only-on-failure', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' },
  webServer: [
    { command: 'node scripts/e2e-server.mjs', url: 'http://127.0.0.1:4001/health', reuseExistingServer: false, timeout: 60_000 },
    { command: 'npm run dev -w frontend -- --port 5174', url: 'http://127.0.0.1:5174', env: { VITE_BACKEND_URL: 'http://127.0.0.1:4001/graphql' }, reuseExistingServer: false, timeout: 30_000 },
  ],
});
