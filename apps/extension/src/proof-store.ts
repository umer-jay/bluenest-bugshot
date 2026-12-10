import { slackReportPreferenceSchema,type SlackReportPreference } from '@chirp/shared/slack';
import { openProofDatabase } from './local-attachments';
import { attachmentListSchema,type AttachmentReference } from '@chirp/shared/attachments';
import { validAnnotations, sceneOf, type AnnotationDocument } from './editor/annotations';
import { sendRequestSchema, type SendRequest } from '@chirp/shared/send';
import { identitySchema, type Identity } from '@chirp/shared/auth';
import { fieldsEqual, validEditableReport, validRevision, type SavedEditorFields } from './editor-contract';
export interface ProofDraft {
  tabId: number;
  slackPreference?:SlackReportPreference;
  requiresDestination?:boolean;
  delivery?: 'direct' | 'relay';
  request: SendRequest;
  screenshot: Blob;
  identity: Identity;
  state: 'draft' | 'sending' | 'failed' | 'sent';
  message?: string;
  pageUrl?: string;
  editor?: SavedEditorFields;
  sourceScreenshot?: Blob;
  originalOutput?: Blob;
  annotations?: AnnotationDocument;
  requestFrozen?: boolean;
  attachments?:AttachmentReference[];
}
const open=openProofDatabase;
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
  if ((value.annotations !== undefined || value.sourceScreenshot !== undefined) && (!validAnnotations(value.annotations) || !(value.sourceScreenshot instanceof Blob) || value.sourceScreenshot.type !== 'image/png' || value.sourceScreenshot.size > 5*1024*1024)) throw Error('Saved annotations are invalid; they were not erased.');
  if(value.delivery!==undefined&&!['direct','relay'].includes(value.delivery))throw Error('Saved delivery mode is invalid.');
  if(value.requiresDestination!==undefined&&typeof value.requiresDestination!=='boolean')throw Error('Saved destination confirmation is invalid.');
  sendRequestSchema.parse(value.request);
  if(value.slackPreference!==undefined){slackReportPreferenceSchema.parse(value.slackPreference);if(value.slackPreference.destination.dataSourceId!==value.request.destination.dataSourceId||value.slackPreference.destination.project!==value.request.destination.project)throw Error('Saved Slack preference belongs to a different destination; the report was kept.');}
  if(value.attachments!==undefined)attachmentListSchema.parse(value.attachments);
  if((value.requestFrozen||value.state!=='draft')&&JSON.stringify(value.attachments??[])!==JSON.stringify(value.request.attachments??[]))throw Error('Saved attachment references changed; files were not erased.');
  if(value.request.transportVersion===2 && (!(value.originalOutput instanceof Blob) || value.originalOutput.type!=='image/png' || value.originalOutput.size!==value.request.originalScreenshot.bytes || value.originalOutput.size>5*1024*1024 || (value.annotations && sceneOf(value.annotations).shapes.some(shape=>shape.type==='pixelate')!==value.request.originalScreenshot.privacyRedacted))) throw Error('The protected original screenshot is invalid; it was not erased.');
  identitySchema.parse(value.identity);
  if (value.requestFrozen !== undefined && typeof value.requestFrozen !== 'boolean') throw Error('Saved screenshot is invalid.');
  if (value.editor !== undefined && (!value.editor || !validRevision(value.editor.revision) || !validEditableReport(value.editor.fields) ||
    ((value.requestFrozen || value.state !== 'draft') && !fieldsEqual(value.editor.fields, value.request)))) {
    throw Error('Saved report fields are invalid; they were not erased.');
  }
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
