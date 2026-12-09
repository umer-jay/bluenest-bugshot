import { browser } from 'wxt/browser';
import { samePerson } from '@chirp/shared/auth';
import { getConnection } from './auth';
import { readProof, writeProof, type ProofDraft } from './proof-store';
import { sendSavedProof } from './proof';
import { fieldsEqual, type EditorMessage, type EditorReply, type SavedEditorView } from './editor-contract';

class EditorFailure extends Error {}
export function isEditorSender(sender: { id?: string; url?: string; origin?: string; frameId?: number; tab?: unknown }, message: EditorMessage): boolean {
  if (sender.id !== browser.runtime.id || !sender.url || (sender.frameId !== undefined && sender.frameId !== 0)) return false;
  try {
    const url = new URL(sender.url);
    const expected = new URL(browser.runtime.getURL('/editor.html'));
    // Native Chrome also sets sender.tab for extension tabs. Verify the actual extension document,
    // its browser-supplied origin and top frame; a content script's page URL/origin cannot match.
    return sender.origin === `${expected.protocol}//${expected.host}` && url.protocol === expected.protocol && url.host === expected.host && !url.username && !url.password && url.pathname === expected.pathname && !url.hash &&
      [...url.searchParams.keys()].length === 2 &&
      url.searchParams.get('tabId') === String(message.tabId) &&
      url.searchParams.get('chirpId') === message.chirpId;
  } catch { return false; }
}

async function ownedDraft(message: EditorMessage) {
  const draft = await readProof(message.tabId);
  if (!draft || draft.request.chirpId !== message.chirpId) throw new EditorFailure('This saved screenshot changed. Reopen its editor from the capture page.');
  const connection = await getConnection();
  if (!connection || !samePerson(connection.session, draft.identity)) throw new EditorFailure('Reconnect with the person and workspace that captured this draft.');
  return draft;
}
function view(draft: ProofDraft): SavedEditorView {
  return {
    tabId: draft.tabId, chirpId: draft.request.chirpId,
    revision: draft.editor?.revision ?? 0,
    fields: draft.editor?.fields ?? { title: draft.request.title, description: draft.request.description, priority: draft.request.priority },
    destination: draft.request.destination,
    reporter: { id: draft.identity.notionUserId, name: draft.identity.personName },
    locked: Boolean(draft.requestFrozen || draft.state !== 'draft'),
    state: draft.state === 'sending' ? 'failed' : draft.state,
    message: draft.state === 'sending' ? 'The previous send was interrupted. Retry with this saved report.' : draft.message ?? '',
    pageUrl: draft.pageUrl ?? '',
  };
}

// The background router holds chirp-proof-flow for this whole read/save/send operation.
export async function handleEditorMessage(message: EditorMessage): Promise<EditorReply> {
  try {
    let draft = await ownedDraft(message);
    if (message.type !== 'EDITOR_LOAD' && message.revision !== (draft.editor?.revision ?? 0)) throw new EditorFailure('Another editor saved a newer version. Your local edits are kept open; reload the saved draft before continuing.');
    if (message.type === 'EDITOR_SAVE') {
      if (draft.requestFrozen || draft.state !== 'draft') throw new EditorFailure('This report is locked after its first send attempt. Retry the saved version.');
      const previous = draft.editor?.fields ?? draft.request;
      if (!fieldsEqual(previous, message.fields)) {
        const revision = message.revision + 1;
        if (!Number.isSafeInteger(revision)) throw new EditorFailure('This draft cannot accept another revision.');
        draft = { ...draft, editor: { revision, fields: message.fields } };
        await writeProof(draft);
      }
    } else if (message.type === 'EDITOR_SEND') {
      if (!(draft.editor?.fields.title ?? draft.request.title).trim()) throw new EditorFailure('Add a title before creating the card.');
      try { await sendSavedProof(message.tabId); }
      catch { /* Return the persisted failure/lock state; never echo arbitrary exception text. */ }
      draft = await ownedDraft(message);
      if (draft.state === 'draft') throw new EditorFailure('Could not start sending. Your report is saved.');
    }
    return { ok: true, view: view(draft) };
  } catch (error) {
    return { ok: false, message: error instanceof EditorFailure ? error.message : 'Could not open or save this report. Your saved screenshot was not erased.' };
  }
}
