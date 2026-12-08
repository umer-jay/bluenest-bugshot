import { defineConfig } from 'vitest/config';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
export default defineConfig(async () => ({
  plugins: [cloudflareTest({
    wrangler: { configPath: './wrangler.test.jsonc' },
    miniflare: { bindings: { AUTH_MIGRATIONS: await readD1Migrations('./migrations') } },
  })],
  test: { include: ['tests/**/*.test.ts'] },
}));
