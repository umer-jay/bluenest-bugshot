import { browser } from 'wxt/browser';
import { draftSchema, sendResultSchema, type ScreenshotDraft, type SendRequest } from '@chirp/shared/send';

const keyFor = (tabId: number) => {
  if (!Number.isSafeInteger(tabId) || tabId < 0) throw new Error('Invalid draft tab');
  return `chirp:draft:${tabId}`;
};

// Storage access is intentionally not wired into the preview until its permission is approved.
// Persist media references/context/annotations, never session credentials, in this record.
export async function saveDraft(tabId: number, draft: ScreenshotDraft): Promise<void> {
  const checked = draftSchema.parse(draft);
  await browser.storage.session.set({ [keyFor(tabId)]: checked });
}
export async function loadDraft(tabId: number): Promise<ScreenshotDraft | null> {
  const key = keyFor(tabId);
  const stored = (await browser.storage.session.get(key))[key];
  if (stored === undefined) return null;
  // Corruption is reported, not silently deleted or converted into an empty draft.
  return draftSchema.parse(stored);
}
export async function sendSavedDraft(tabId: number, transport: (request: SendRequest) => Promise<unknown>): Promise<void> {
  const draft = await loadDraft(tabId);
  if (!draft) throw new Error('Draft not found');
  if (draft.state === 'sending' || draft.state === 'sent') throw new Error('Draft is already being sent or sent');
  await saveDraft(tabId, { ...draft, state: 'sending' });
  let result;
  try { result = sendResultSchema.parse(await transport(draft.request)); }
  catch { result = { ok: false as const, error: { code: 'UNAVAILABLE' as const, message: 'Could not send. Your draft is saved. Try again.', retryable: true } }; }
  if (!result.ok) {
    await saveDraft(tabId, { ...draft, state: 'failed', error: result.error });
    return;
  }
  if (result.chirpId !== draft.request.chirpId) {
    await saveDraft(tabId, { ...draft, state: 'failed', error: { code: 'UNAVAILABLE', message: 'Could not confirm the card. Your draft is saved.', retryable: true } });
    return;
  }
  const { error: _oldError, ...kept } = draft;
  await saveDraft(tabId, { ...kept, state: 'sent', pageUrl: result.pageUrl });
}

// Keep the same Chirp ID after an interrupted send; retry remains an explicit user action.
export async function recoverDraft(tabId: number): Promise<ScreenshotDraft | null> {
  const draft = await loadDraft(tabId);
  if (!draft || draft.state !== 'sending') return draft;
  const recovered: ScreenshotDraft = { ...draft, state: 'failed', error: { code: 'UNAVAILABLE', message: 'The previous send could not be confirmed. Your draft is saved.', retryable: true } };
  await saveDraft(tabId, recovered);
  return recovered;
}
