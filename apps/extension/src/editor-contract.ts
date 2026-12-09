import { validAnnotations, type AnnotationDocument } from './editor/annotations';
export interface EditableReport {
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
}
export interface SavedEditorFields { revision: number; fields: EditableReport }
export type EditorMessage =
  | { type: 'EDITOR_LOAD'; tabId: number; chirpId: string }
  | { type: 'EDITOR_SAVE'; tabId: number; chirpId: string; revision: number; fields: EditableReport }
  | { type: 'EDITOR_ANNOTATE'; tabId: number; chirpId: string; revision: number; annotations: AnnotationDocument; png: string; originalPng: string; privacyRedacted: boolean }
  | { type: 'EDITOR_SEND'; tabId: number; chirpId: string; revision: number };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const exactKeys = (value: Record<string, unknown>, keys: string[]) =>
  Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
export const validRevision = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
export function validEditableReport(value: unknown): value is EditableReport {
  return record(value) && exactKeys(value, ['title', 'description', 'priority']) &&
    typeof value.title === 'string' && value.title.length <= 200 &&
    typeof value.description === 'string' && value.description.length <= 2000 &&
    typeof value.priority === 'string' && ['Low', 'Medium', 'High', 'Critical'].includes(value.priority);
}
function validPngMessage(value:unknown):value is string { return typeof value === 'string' && value.length>=44 && value.length<=6_990_508 && value.length%4===0 && /^[A-Za-z0-9+/]*={0,2}$/.test(value); }
export function parseEditorMessage(value: unknown): EditorMessage | null {
  if (!record(value) || typeof value.tabId !== 'number' || !Number.isSafeInteger(value.tabId) || value.tabId < 0 ||
    typeof value.chirpId !== 'string' || !/^[A-Za-z0-9_-]{16,32}$/.test(value.chirpId)) return null;
  if (value.type === 'EDITOR_LOAD' && exactKeys(value, ['type', 'tabId', 'chirpId'])) return value as EditorMessage;
  if (value.type === 'EDITOR_SAVE' && exactKeys(value, ['type', 'tabId', 'chirpId', 'revision', 'fields']) && validRevision(value.revision) && validEditableReport(value.fields)) return value as EditorMessage;
  if (value.type === 'EDITOR_ANNOTATE' && exactKeys(value, ['type', 'tabId', 'chirpId', 'revision', 'annotations', 'png', 'originalPng', 'privacyRedacted']) && validRevision(value.revision) && validAnnotations(value.annotations) && validPngMessage(value.png) && validPngMessage(value.originalPng) && typeof value.privacyRedacted === 'boolean') return value as EditorMessage;
  if (value.type === 'EDITOR_SEND' && exactKeys(value, ['type', 'tabId', 'chirpId', 'revision']) && validRevision(value.revision)) return value as EditorMessage;
  return null;
}
export function fieldsEqual(a: EditableReport, b: EditableReport) {
  return a.title === b.title && a.description === b.description && a.priority === b.priority;
}

export interface SavedEditorView {
  tabId: number;
  chirpId: string;
  revision: number;
  fields: EditableReport;
  destination: { dataSourceId: string; project: string };
  reporter: { id: string; name: string };
  locked: boolean;
  state: 'draft' | 'failed' | 'sent';
  message: string;
  pageUrl: string;
}
export type EditorReply = { ok: true; view: SavedEditorView } | { ok: false; message: string };
