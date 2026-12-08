import {mkdtemp, readFile, writeFile, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';

// Credentials come from a private local file, never CLI values or committed configuration.
const filename = process.argv[2];
if (!filename) throw Error('Usage: node prepare-live.mjs /absolute/private/auth.json');
const info = await stat(filename);
if ((info.mode & 0o077) || !info.isFile()) throw Error('Auth file must have mode0600 or stricter');
const auth = JSON.parse(await readFile(filename, 'utf8'));
if (!/^[a-zA-Z0-9_-]{20,}$/.test(auth.token || '') || !/^[a-f0-9-]{36}$/i.test(auth.pageId || '')) throw Error('Auth file needs token and pageId');
const directory = await mkdtemp(join(tmpdir(), 'chirp-live-relay-'));
const key = randomBytes(32).toString('hex');
const config = join(directory, 'wrangler.jsonc');
await writeFile(config, JSON.stringify({name:'chirp-live-local-research', main:fileURLToPath(new URL('./worker/live.mjs', import.meta.url)), compatibility_date:'2026-12-03', workers_dev:false, vars:{ALLOW_LIVE_NOTION:'research-only', NOTION_PAGE_ID:auth.pageId}}, null, 2), {mode:0o600});
await writeFile(join(directory, '.dev.vars'), `NOTION_TOKEN=${JSON.stringify(auth.token)}\nLOCAL_KEY=${JSON.stringify(key)}\n`, {mode:0o600});
await writeFile(join(directory, 'client.json'), JSON.stringify({localKey:key}), {mode:0o600});
console.log(JSON.stringify({config:resolve(config), client:join(directory, 'client.json'), cleanupDirectory:directory}));
