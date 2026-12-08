import { sendRequestSchema, type SendRequest } from '@chirp/shared/send';
import { identitySchema, type Identity } from '@chirp/shared/auth';
export interface ProofDraft {
  tabId: number;
  request: SendRequest;
  screenshot: Blob;
  identity: Identity;
  state: 'draft' | 'sending' | 'failed' | 'sent';
  message?: string;
  pageUrl?: string;
}
const DATABASE = 'chirp-proof';
async function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore('drafts', { keyPath: 'tabId' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(Error('Could not open the saved screenshot.'));
  });
}
function validate(value: ProofDraft): ProofDraft {
  if (
    !Number.isSafeInteger(value.tabId) ||
    value.tabId < 0 ||
    !(value.screenshot instanceof Blob) ||
    value.screenshot.type !== 'image/png' ||
    value.screenshot.size !== value.request.screenshot.bytes ||
    !['draft', 'sending', 'failed', 'sent'].includes(value.state)
  )
    throw Error('Saved screenshot is invalid.');
  sendRequestSchema.parse(value.request);
  identitySchema.parse(value.identity);
  return value;
}
export async function writeProof(value: ProofDraft): Promise<void> {
  validate(value);
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readwrite');
      tx.objectStore('drafts').put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(Error('Could not save the screenshot.'));
      tx.onabort = () => reject(Error('Could not save the screenshot.'));
    });
  } finally {
    db.close();
  }
}
export async function readProof(tabId: number): Promise<ProofDraft | null> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('drafts', 'readonly');
      const request = tx.objectStore('drafts').get(tabId);
      request.onsuccess = () => {
        try {
          resolve(
            request.result ? validate(request.result as ProofDraft) : null,
          );
        } catch {
          reject(Error('Saved screenshot is invalid; it was not erased.'));
        }
      };
      request.onerror = () =>
        reject(Error('Could not read the saved screenshot.'));
    });
  } finally {
    db.close();
  }
}
