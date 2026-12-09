import { readFileSync } from 'node:fs';
import preact from '@preact/preset-vite';
import { defineConfig } from 'wxt';

// The public key and release version have one source; v2 must remain the same extension.
const legacy = JSON.parse(
  readFileSync(
    new URL('../../bluenest-bugshot/manifest.json', import.meta.url),
    'utf8',
  ),
) as {
  key: string;
  version: string;
};

export default defineConfig({
  manifest: {
    name: 'Chirp',
    description: 'Capture a bug and help your team fix it.',
    key: legacy.key,
    version: legacy.version,
    permissions: ['activeTab', 'storage', 'identity', 'scripting', 'notifications'],
    host_permissions: ['https://chirp-v2-staging.axel-ece.workers.dev/*', 'https://api.notion.com/*'],
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'",
    },
    options_ui: { page: 'settings.html', open_in_tab: true },
    action: { default_title: 'Open Chirp', default_popup: 'launch.html' },
    commands: { _execute_action: { suggested_key: { default: 'Ctrl+Shift+U', mac: 'Command+Shift+U' } } },
    web_accessible_resources: [{ resources: ['inpage.html','chunks/*','assets/*'], matches: ['http://*/*','https://*/*'] }],
  },
  hooks: {
    // WXT's popup entrypoint metadata overrides manifest.action during generation.
    // Apply the approved proof action after that automatic metadata has been assembled.
    'build:manifestGenerated': (_wxt, manifest) => {
      manifest.action = {
        ...manifest.action,
        default_title: 'Open Chirp',
        default_popup: 'launch.html',
      };
    },
  },
  vite: () => ({ plugins: [preact()] }),
});
