import { readFileSync } from 'node:fs';
import preact from '@preact/preset-vite';
import { defineConfig } from 'wxt';

// The public key and release version have one source; v2 must remain the same extension.
const legacy = JSON.parse(readFileSync(new URL('../../bluenest-bugshot/manifest.json', import.meta.url), 'utf8')) as {
  key: string;
  version: string;
};

export default defineConfig({
  manifest: {
    name: 'Chirp',
    description: 'Capture a bug and help your team fix it.',
    key: legacy.key,
    version: legacy.version,
    permissions: [],
    host_permissions: [],
    content_security_policy: { extension_pages: "script-src 'self'; object-src 'self'" },
    action: { default_title: 'Open Chirp' },
  },
  vite: () => ({ plugins: [preact()] }),
});
