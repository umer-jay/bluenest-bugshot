import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const original = read('../bluenest-bugshot/manifest.json');
const built = read('../apps/extension/.output/chrome-mv3/manifest.json');

describe('built extension identity and grant policy', () => {
  it('preserves the existing key and release version', () => {
    expect(built.manifest_version).toBe(3);
    expect(built.key).toBe(original.key);
    expect(built.version).toBe(original.version);
  });
  it('requests only the approved isolated staging permissions and exposes only the in-page frame/static assets', () => {
    expect(built.permissions ?? []).toEqual([
      'activeTab',
      'storage',
      'identity',
      'scripting',
      'notifications',
    ]);
    expect(built.host_permissions ?? []).toEqual([
      'https://chirp-v2-staging.axel-ece.workers.dev/*',
      'https://api.notion.com/*',
    ]);
    expect(built.action.default_popup).toBe('launch.html');
    expect(built.web_accessible_resources).toEqual([{resources:['inpage.html','chunks/*','assets/*'],matches:['http://*/*','https://*/*']}]);
    expect(built.optional_permissions ?? []).toEqual([]);
    expect(built.optional_host_permissions ?? []).toEqual([]);
    expect(built.content_scripts ?? []).toEqual([]);
    expect(built.externally_connectable).toBeUndefined();
    expect(built.content_security_policy.extension_pages).toBe(
      "script-src 'self'; object-src 'self'",
    );
  });
});
