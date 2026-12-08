import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  retries: 0,
  timeout: 30_000,
  // Credential-free foundation smoke only; real staging sends belong to P0-D.
  reporter: 'list',
});
