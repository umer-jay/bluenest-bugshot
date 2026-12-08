import { defineConfig } from '@playwright/test';

// Action popups use Chrome's 'other' target type. Include them in the owned test driver.
process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  retries: 0,
  timeout: 30_000,
  // Credential-free foundation smoke only; real staging sends belong to P0-D.
  reporter: 'list',
});
