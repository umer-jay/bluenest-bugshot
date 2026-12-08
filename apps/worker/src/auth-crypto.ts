import { z } from 'zod';

export const opaque = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const tokenPairSchema = z.object({
  access_token: z.string().min(1).max(8192),
  refresh_token: z.string().min(1).max(8192),
});
export type TokenPair = z.infer<typeof tokenPairSchema>;
export interface KeyConfig { TOKEN_ENCRYPTION_KEY: string; TOKEN_ENCRYPTION_KEY_ID: string }
export function encode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}
export const randomCredential = () => encode(crypto.getRandomValues(new Uint8Array(32)));
export async function digest(value: string): Promise<string> {
  return encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}
export function validKey(config: KeyConfig): boolean {
  if (!opaque.safeParse(config.TOKEN_ENCRYPTION_KEY).success || !/^[a-zA-Z0-9_-]{1,32}$/.test(config.TOKEN_ENCRYPTION_KEY_ID || '')) return false;
  try { const bytes = decode(config.TOKEN_ENCRYPTION_KEY); return bytes.length === 32 && encode(bytes) === config.TOKEN_ENCRYPTION_KEY; }
  catch { return false; }
}
async function key(config: KeyConfig) {
  if (!validKey(config)) throw new Error('Token key configuration is unavailable.');
  return crypto.subtle.importKey('raw', decode(config.TOKEN_ENCRYPTION_KEY), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
const envelope = z.strictObject({ v: z.literal(1), keyId: z.string(), iv: z.string().max(32), ciphertext: z.string().max(50000) });
export async function encryptTokens(pair: TokenPair, context: string, config: KeyConfig): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const additionalData = new TextEncoder().encode(`chirp:notion:1:${config.TOKEN_ENCRYPTION_KEY_ID}:${context}`);
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, await key(config), new TextEncoder().encode(JSON.stringify(tokenPairSchema.parse(pair))));
  return JSON.stringify({ v: 1, keyId: config.TOKEN_ENCRYPTION_KEY_ID, iv: encode(iv), ciphertext: encode(new Uint8Array(ciphertext)) });
}
export async function decryptTokens(value: string, context: string, config: KeyConfig): Promise<TokenPair> {
  const parsed = envelope.parse(JSON.parse(value));
  if (parsed.keyId !== config.TOKEN_ENCRYPTION_KEY_ID) throw new Error('Reconnect is required for this token key.');
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(parsed.iv), additionalData: new TextEncoder().encode(`chirp:notion:1:${parsed.keyId}:${context}`) }, await key(config), decode(parsed.ciphertext));
  return tokenPairSchema.parse(JSON.parse(new TextDecoder().decode(plaintext)));
}
