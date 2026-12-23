import { defineConfig } from '@playwright/test';

const PORT = 3100;

// Тесты поднимают собственный сервер с базой в памяти: рабочие данные и демо они не трогают.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'chromium',
    locale: 'ru-RU',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run start:prod',
    url: `http://localhost:${PORT}/api/health`,
    env: { PORT: String(PORT), DB_PATH: ':memory:' },
    reuseExistingServer: false,
  },
});
