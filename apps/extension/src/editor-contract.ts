import type { SlackReportPreference } from '@chirp/shared/slack';
import { databasePeopleCursorSchema,type databasePeoplePageSchema } from '@chirp/shared/database-people';
import { type AttachmentReference } from '@chirp/shared/attachments';
import { selectedDestinationSchema,type DestinationInfo,type destinationPageSchema } from '@chirp/shared/destinations';
import { deadlineSchema, assigneeSchema, cursorSchema, type ProofFieldOptions } from '@chirp/shared/fields';
import { validAnnotations, type AnnotationDocument } from './editor/annotations';
export interface EditableReport {
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  deadline?: string | undefined;
  assigneeId?: string | undefined;
}
export interface SavedEditorFields { revision: number; fields: EditableReport }
export type EditorMessage =
  | {type:'EDITOR_SLACK';tabId:number;chirpId:string;revision:number;enabled:boolean}
  | {type:'EDITOR_DATABASE_PEOPLE';tabId:number;chirpId:string;cursor?:string}
  | { type: 'EDITOR_DESTINATION';tabId:number;chirpId:string;revision:number;destination:{dataSourceId:string;project:string} }
  | { type:'EDITOR_DESTINATIONS';tabId:number;chirpId:string;cursor?:string }
  | { type:'EDITOR_ATTACH'|'EDITOR_REMOVE_ATTACHMENT';tabId:number;chirpId:string;revision:number;assetId:string }
  | { type: 'EDITOR_LOAD'; tabId: number; chirpId: string }
  | { type: 'EDITOR_OPTIONS'; tabId: number; chirpId: string; cursor?: string }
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
  return record(value) && ['title','description','priority'].every(key=>Object.hasOwn(value,key)) && Object.keys(value).every(key=>['title','description','priority','deadline','assigneeId'].includes(key)) &&
    typeof value.title === 'string' && value.title.length <= 200 &&
    typeof value.description === 'string' && value.description.length <= 2000 &&
    typeof value.priority === 'string' && ['Low', 'Medium', 'High', 'Critical'].includes(value.priority) &&
    (value.deadline===undefined||deadlineSchema.safeParse(value.deadline).success) &&
    (value.assigneeId===undefined||assigneeSchema.safeParse(value.assigneeId).success);
}
function validPngMessage(value:unknown):value is string { return typeof value === 'string' && value.length>=44 && value.length<=6_990_508 && value.length%4===0 && /^[A-Za-z0-9+/]*={0,2}$/.test(value); }
export function parseEditorMessage(value: unknown): EditorMessage | null {
  if (!record(value) || typeof value.tabId !== 'number' || !Number.isSafeInteger(value.tabId) || value.tabId < 0 ||
    typeof value.chirpId !== 'string' || !/^[A-Za-z0-9_-]{16,32}$/.test(value.chirpId)) return null;
  if(value.type==='EDITOR_SLACK'&&exactKeys(value,['type','tabId','chirpId','revision','enabled'])&&validRevision(value.revision)&&typeof value.enabled==='boolean')return value as EditorMessage;
  if(value.type==='EDITOR_DATABASE_PEOPLE'&&exactKeys(value,value.cursor===undefined?['type','tabId','chirpId']:['type','tabId','chirpId','cursor'])&&(value.cursor===undefined||databasePeopleCursorSchema.safeParse(value.cursor).success))return value as EditorMessage;
  if((value.type==='EDITOR_ATTACH'||value.type==='EDITOR_REMOVE_ATTACHMENT')&&exactKeys(value,['type','tabId','chirpId','revision','assetId'])&&validRevision(value.revision)&&typeof value.assetId==='string'&&/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value.assetId))return value as EditorMessage;
  if(value.type==='EDITOR_DESTINATION'&&exactKeys(value,['type','tabId','chirpId','revision','destination'])&&validRevision(value.revision)&&selectedDestinationSchema.safeParse(value.destination).success)return value as EditorMessage;
  if ((value.type==='EDITOR_DESTINATIONS'||value.type==='EDITOR_OPTIONS') && exactKeys(value,value.cursor===undefined?['type','tabId','chirpId']:['type','tabId','chirpId','cursor']) && (value.cursor===undefined||cursorSchema.safeParse(value.cursor).success)) return value as EditorMessage;
  if (value.type === 'EDITOR_LOAD' && exactKeys(value, ['type', 'tabId', 'chirpId'])) return value as EditorMessage;
  if (value.type === 'EDITOR_SAVE' && exactKeys(value, ['type', 'tabId', 'chirpId', 'revision', 'fields']) && validRevision(value.revision) && validEditableReport(value.fields)) return value as EditorMessage;
  if (value.type === 'EDITOR_ANNOTATE' && exactKeys(value, ['type', 'tabId', 'chirpId', 'revision', 'annotations', 'png', 'originalPng', 'privacyRedacted']) && validRevision(value.revision) && validAnnotations(value.annotations) && validPngMessage(value.png) && validPngMessage(value.originalPng) && typeof value.privacyRedacted === 'boolean') return value as EditorMessage;
  if (value.type === 'EDITOR_SEND' && exactKeys(value, ['type', 'tabId', 'chirpId', 'revision']) && validRevision(value.revision)) return value as EditorMessage;
  return null;
}
export function fieldsEqual(a: EditableReport, b: EditableReport) {
  return a.title === b.title && a.description === b.description && a.priority === b.priority && (a.deadline??'')===(b.deadline??'') && (a.assigneeId??'')===(b.assigneeId??'');
}

export interface SavedEditorView {
  slackPreference?:SlackReportPreference;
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
  attachments?:AttachmentReference[];
  destinationVersion?:1;
  options?: ProofFieldOptions;
  databasePeopleAvailable?:boolean;
  databasePeople?:typeof databasePeoplePageSchema._output;
  selectedDestination?:DestinationInfo;
  catalog?:typeof destinationPageSchema._output;
}
export type EditorReply = { ok: true; view: SavedEditorView } | { ok: false; message: string };
