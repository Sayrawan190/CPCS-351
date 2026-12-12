import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: process.env.PREDICTAI_QA_URL
    ? '../qa-evidence/test-results/production'
    : '../qa-evidence/test-results/development',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.PREDICTAI_QA_URL ?? 'http://127.0.0.1:5173',
    channel: process.env.PREDICTAI_QA_BROWSER ?? 'chrome',
    launchOptions: { chromiumSandbox: true },
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
});
