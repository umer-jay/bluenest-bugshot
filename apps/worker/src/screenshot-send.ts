import { resolveAttachments } from './attachment-assets';
import type { AttachmentReference } from '@chirp/shared/attachments';
import { z } from 'zod';
import { captureSchema, proofConfigSchema, sha256 } from '@chirp/shared/auth';
import {
  sendResultSchema,
  type SendRequest,
  type SendResult,
} from '@chirp/shared/send';
import { readDestination, assertDestination } from './destinations';
import { assertWorkspaceAssignee } from './composer-fields';
import { AuthFailure } from './auth';
import { createNotionClient, NotionFailure, type NotionClient } from './notion';
import type { Env, Session } from './session';
const MAX_IMAGE = 5 * 1024 * 1024;
const PROOF_URL = 'http://127.0.0.1:4173/fixture.html';
const expectedProperties: Record<string, string> = {
  Name: 'title',
  Project: 'select',
  Priority: 'select',
  Deadline: 'date',
  Assignee: 'people',
  Status: 'select',
  'Reported by': 'people',
  'Page URL': 'url',
  Environment: 'rich_text',
  'Console errors': 'number',
  'Failed requests': 'number',
  'Chirp ID': 'rich_text',
};
const uuid = z.uuid();
export function proofConfig(env: Env) {
  if (
    env.SCREENSHOT_SEND_ENABLED !== 'phase0-proof' ||
    !uuid.safeParse(env.PROOF_WORKSPACE_ID).success
  )
    throw new AuthFailure(
      501,
      'UNAVAILABLE',
      'The screenshot proof is not enabled. Your draft is saved.',
    );
  const parsed = proofConfigSchema.safeParse({
    dataSourceId: env.PROOF_DATA_SOURCE_ID,
    project: env.PROOF_PROJECT,
  });
  if (!parsed.success)
    throw new AuthFailure(
      503,
      'UNAVAILABLE',
      'The screenshot proof is not configured.',
    );
  return parsed.data;
}
function authorize(env: Env, session: Session) {
  const config = proofConfig(env);
  if (session.workspaceId !== env.PROOF_WORKSPACE_ID)
    throw new AuthFailure(
      403,
      'INVALID_REQUEST',
      'Connect to the staging workspace. Your draft is saved.',
    );
  return config;
}
export function proofDestination(env: Env, session: Session) {
  return authorize(env, session);
}
interface Asset {
  id: string;
  connection_id: string;
  chirp_id: string;
  digest: string;
  bytes: number;
  notion_upload_id: string;
  expires_at: number;
}
export async function uploadAsset(
  request: Request,
  env: Env,
  session: Session,
  id: string,
): Promise<Response> {
  authorize(env, session);
  if (!uuid.safeParse(id).success)
    throw new AuthFailure(400, 'INVALID_REQUEST', 'Invalid screenshot.');
  const chirpId = request.headers.get('X-Chirp-ID');
  if (
    !chirpId ||
    !/^[A-Za-z0-9_-]{16,32}$/.test(chirpId) ||
    request.headers.get('Content-Type') !== 'image/png'
  )
    throw new AuthFailure(400, 'INVALID_REQUEST', 'Send a PNG screenshot.');
  if (!request.body)
    throw new AuthFailure(400, 'INVALID_REQUEST', 'A screenshot is required.');
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_IMAGE) {
        await reader.cancel();
        throw new AuthFailure(
          413,
          'PAYLOAD_TOO_LARGE',
          'The proof screenshot exceeds 5 MiB.',
        );
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  if (
    bytes.length < 33 ||
    ![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v) ||
    String.fromCharCode(...bytes.slice(12, 16)) !== 'IHDR'
  )
    throw new AuthFailure(400, 'INVALID_REQUEST', 'Invalid PNG screenshot.');
  const view = new DataView(bytes.buffer);
  const width = view.getUint32(16),
    height = view.getUint32(20);
  if (
    !width ||
    !height ||
    width > 40000 ||
    height > 40000 ||
    width * height > 100_000_000
  )
    throw new AuthFailure(
      400,
      'INVALID_REQUEST',
      'Invalid screenshot dimensions.',
    );
  const digest = await sha256(bytes);
  const existing = await env.AUTH_DB.prepare(
    'SELECT * FROM screenshot_assets WHERE id=?',
  )
    .bind(id)
    .first<Asset>();
  if (
    existing &&
    (existing.connection_id !== session.connectionId ||
      existing.chirp_id !== chirpId ||
      existing.digest !== digest)
  )
    throw new AuthFailure(
      409,
      'INVALID_REQUEST',
      'This screenshot ID is already in use.',
    );
  // Reserve the immutable owner/hash binding before contacting Notion. A failed or concurrent
  // upload may leave an unattached Notion file, but must never let this ID change its bytes/owner.
  await env.AUTH_DB.prepare(
    `INSERT INTO screenshot_assets(id,connection_id,chirp_id,digest,bytes,notion_upload_id,expires_at)
    VALUES(?,?,?,?,?,'',0) ON CONFLICT DO NOTHING`,
  ).bind(id, session.connectionId, chirpId, digest, total).run();
  const reserved = await env.AUTH_DB.prepare('SELECT * FROM screenshot_assets WHERE id=?')
    .bind(id).first<Asset>();
  if (!reserved || reserved.connection_id !== session.connectionId ||
      reserved.chirp_id !== chirpId || reserved.digest !== digest || reserved.bytes !== total)
    throw new AuthFailure(409, 'INVALID_REQUEST', 'This screenshot ID is already in use.');
  if (!uuid.safeParse(reserved.notion_upload_id).success || reserved.expires_at <= Date.now()) {
    const uploaded = await uploadFile(createNotionClient(env, session), 'screenshot.png', 'image/png', bytes);
    await env.AUTH_DB.prepare(
      `UPDATE screenshot_assets SET notion_upload_id=?,expires_at=?
       WHERE id=? AND connection_id=? AND chirp_id=? AND digest=?`,
    ).bind(uploaded.id, uploaded.expiresAt, id, session.connectionId, chirpId, digest).run();
  }
  const confirmed = await env.AUTH_DB.prepare(
    'SELECT * FROM screenshot_assets WHERE id=?',
  )
    .bind(id)
    .first<Asset>();
  if (
    confirmed?.connection_id !== session.connectionId ||
    confirmed.digest !== digest ||
    confirmed.chirp_id !== chirpId ||
    !uuid.safeParse(confirmed.notion_upload_id).success ||
    confirmed.expires_at <= Date.now()
  )
    throw new AuthFailure(
      409,
      'INVALID_REQUEST',
      'Could not confirm the screenshot.',
    );
  return Response.json({ ok: true, assetId: id, bytes: total, digest });
}
const option = z.object({ name: z.string() });
const property = z.object({
  type: z.string(),
  select: z.object({ options: z.array(option) }).optional(),
  status: z.object({ options: z.array(option) }).optional(),
});
async function checkDestination(
  env: Env,
  session: Session,
  report: SendRequest,
  notion: NotionClient,
) {
  const configured = authorize(env, session);
  if(report.destinationVersion===1){
    const info=await readDestination(notion,report.destination.dataSourceId);assertDestination(info,report.destination.project,report);
    const user=z.object({id:uuid,type:z.literal('person')}).parse(await notion(`/users/${session.notionUserId}`));
    if(user.id!==session.notionUserId)throw new AuthFailure(403,'INVALID_REQUEST','Could not verify the reporting person.');
    return {statusType:info.statusType!,editable:info.editable};
  }
  if (
    report.destination.dataSourceId !== configured.dataSourceId ||
    report.destination.project !== configured.project
  )
    throw new AuthFailure(
      403,
      'INVALID_REQUEST',
      'Choose the approved staging destination.',
    );
  const source = z
    .object({ id: uuid, properties: z.record(z.string(), property) })
    .parse(
      await notion(`/data_sources/${configured.dataSourceId}`),
    );
  if (source.id !== configured.dataSourceId) throw new NotionFailure(502);
  for (const [name, type] of Object.entries(expectedProperties)) {
    const actual = source.properties[name]?.type;
    if (actual !== type && !(name === 'Status' && actual === 'status'))
      throw new AuthFailure(
        422,
        'INVALID_REQUEST',
        'The staging Bugs schema needs repair before sending.',
      );
  }
  const names = (name: string) => {
    const p = source.properties[name]!;
    return (p.select?.options || p.status?.options || []).map((v) => v.name);
  };
  if (
    !['Low', 'Medium', 'High', 'Critical'].every((x) =>
      names('Priority').includes(x),
    ) ||
    !['Triage', 'In review'].every((x) => names('Status').includes(x)) ||
    !names('Project').includes(configured.project)
  )
    throw new AuthFailure(
      422,
      'INVALID_REQUEST',
      'The staging select options need repair before sending.',
    );
  const user = z
    .object({ id: uuid, type: z.literal('person') })
    .parse(await notion(`/users/${session.notionUserId}`));
  if (user.id !== session.notionUserId)
    throw new AuthFailure(
      403,
      'INVALID_REQUEST',
      'Could not verify the reporting person.',
    );
  return {statusType:source.properties.Status!.type,editable:['priority','deadline','assignee']};
}
const pageSchema = z.object({
  id: uuid,
  url: z.string(),
  parent: z.object({ type: z.literal('data_source_id'), data_source_id: uuid }),
  properties: z.object({
    'Reported by': z.object({ people: z.array(z.object({ id: uuid })) }),
    'Chirp ID': z.object({
      rich_text: z.array(
        z.object({
          plain_text: z.string().optional(),
          text: z.object({ content: z.string() }).optional(),
        }),
      ),
    }),
  }),
});
function receipt(
  value: unknown,
  report: SendRequest,
  session: Session,
): SendResult {
  const page = pageSchema.parse(value);
  if (
    page.parent.data_source_id !== report.destination.dataSourceId ||
    !page.properties['Reported by'].people.some(
      (p) => p.id === session.notionUserId,
    ) ||
    page.properties['Chirp ID'].rich_text
      .map((v) => v.plain_text ?? v.text?.content ?? '')
      .join('') !== report.chirpId
  )
    throw new AuthFailure(
      409,
      'INVALID_REQUEST',
      'The card identity does not match this draft.',
    );
  return sendResultSchema.parse({
    ok: true,
    chirpId: report.chirpId,
    pageUrl: page.url,
  });
}
async function existingPage(
  notion: NotionClient,
  session: Session,
  report: SendRequest,
): Promise<SendResult | null> {
  const result = z
    .object({ results: z.array(z.unknown()), has_more: z.boolean() })
    .parse(
      await notion(
        `/data_sources/${report.destination.dataSourceId}/query`,
        'POST',
        {
          filter: {
            property: 'Chirp ID',
            rich_text: { equals: report.chirpId },
          },
          page_size: 2,
        },
      ),
    );
  if (result.has_more || result.results.length > 1)
    throw new AuthFailure(
      409,
      'INVALID_REQUEST',
      'More than one card matches this ID. Review the staging database.',
    );
  return result.results.length
    ? receipt(result.results[0], report, session)
    : null;
}
async function uploadFile(
  notion: NotionClient,
  filename: string,
  type: string,
  bytes: Uint8Array<ArrayBuffer>,
) {
  const created = z.object({ id: uuid, expiry_time: z.iso.datetime({ offset: true }) }).parse(
    await notion('/file_uploads', 'POST', {
      mode: 'single_part',
      filename,
      content_type: type,
    }),
  );
  const data = new FormData();
  data.set('file', new File([bytes], filename, { type }));
  const uploaded = z
    .object({ id: uuid, status: z.literal('uploaded') })
    .parse(
      await notion(
        `/file_uploads/${created.id}/send`,
        'POST',
        data,
      ),
    );
  if (uploaded.id !== created.id) throw new NotionFailure(502);
  // Keep a safety margin for attaching; expired/unattached files require re-upload from Chrome.
  const expiresAt = Date.parse(created.expiry_time) - 60_000;
  if (expiresAt <= Date.now()) throw new NotionFailure(502);
  return { id: created.id, expiresAt };
}
const text = (content: string) => [{ type: 'text', text: { content } }];
const paragraph = (content: string) => ({
  object: 'block',
  type: 'paragraph',
  paragraph: { rich_text: text(content) },
});
function pageBody(
  report: SendRequest,
  session: Session,
  screenshot: string,
  context: string,
  statusType: string,
  original = screenshot,
  editable: string[] = ['priority','deadline','assignee'],
  extras:{reference:AttachmentReference;uploadId:string}[]=[],
) {
  const c = captureSchema.parse(report.capture);
  const values = [
    ['URL', report.page.url],
    ['Captured at', `${c.capturedAt} (${c.timezone})`],
    ['Browser', c.browser],
    ['OS', c.os],
    ['Window size', `${c.width}×${c.height}; DPR ${c.pixelRatio}`],
    ['Network speed', 'Not captured in Phase 0'],
    ['Locale', c.locale],
    ['Custom logs', 'Not captured in Phase 0'],
    ['Shopify theme/template', 'Not captured in Phase 0'],
  ];
  const children = [
    {
      object: 'block',
      type: 'image',
      image: { type: 'file_upload', file_upload: { id: screenshot } },
    },
    ...extras.map(({reference,uploadId})=>reference.contentType.startsWith('image/')?{object:'block',type:'image',image:{type:'file_upload',file_upload:{id:uploadId},caption:text(reference.name)}}:{object:'block',type:'file',file:{type:'file_upload',file_upload:{id:uploadId},name:reference.name}}),
    paragraph(report.description),
    {
      object: 'block',
      type: 'callout',
      callout: {
        rich_text: text(
          'For AI agents: read this page, then download chirp-context.json for the full logs. Fix, then comment on this page with the cause and the change.',
        ),
        color: 'gray_background',
      },
    },
    paragraph(
      'Phase 0 screenshot proof. Context capture is not enabled; no console, network or action observations are claimed.',
    ),
    {
      object: 'block',
      type: 'table',
      table: {
        table_width: 2,
        has_column_header: false,
        has_row_header: false,
        children: values.map((row) => ({
          object: 'block',
          type: 'table_row',
          table_row: { cells: row.map((v) => text(v)) },
        })),
      },
    },
    ...['Errors', 'Failed requests', 'Timeline'].map((name) => ({
      object: 'block',
      type: 'toggle',
      toggle: {
        rich_text: text(name),
        children: [
          {
            object: 'block',
            type: 'code',
            code: {
              rich_text: text('Not captured in this Phase 0 proof.'),
              language: 'plain text',
            },
          },
        ],
      },
    })),
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: text('Files') },
    },
    {
      object: 'block',
      type: 'file',
      file: {
        type: 'file_upload',
        file_upload: { id: original },
        name: 'screenshot.png',
      },
    },
    {
      object: 'block',
      type: 'file',
      file: {
        type: 'file_upload',
        file_upload: { id: context },
        name: 'chirp-context.json',
      },
    },
  ];
  if (report.transportVersion === 2) children.splice(children.length-2, 0, paragraph(report.originalScreenshot.privacyRedacted
    ? 'screenshot.png is the full capture without drawing annotations. Privacy pixelation is applied in both images.'
    : 'screenshot.png is the full original capture without drawing annotations; cropping affects the annotated image only.'));
  return {
    parent: {
      type: 'data_source_id',
      data_source_id: report.destination.dataSourceId,
    },
    properties: {
      Name: { title: text(report.title) },
      Project: { select: { name: report.destination.project } },
      ...(editable.includes('priority')?{Priority: { select: { name: report.priority } }}:{}),
      ...(report.deadline ? { Deadline: { date: { start:report.deadline } } } : {}),
      ...(report.assigneeId ? { Assignee: { people: [{id:report.assigneeId}] } } : {}),
      Status: { [statusType]: { name: 'Triage' } },
      'Reported by': { people: [{ id: session.notionUserId }] },
      'Page URL': { url: report.page.url },
      Environment: {
        rich_text: text(`${c.browser} · ${c.os} · ${c.width}×${c.height}`),
      },
      'Console errors': { number: 0 },
      'Failed requests': { number: 0 },
      'Chirp ID': { rich_text: text(report.chirpId) },
    },
    children,
  };
}
function contextFile(report: SendRequest, session: Session) {
  const c = captureSchema.parse(report.capture);
  return {
    chirp: {
      id: report.chirpId,
      version: 2,
      capturedAt: c.capturedAt,
      reporter: {
        name: session.personName,
        notionUserId: session.notionUserId,
      },
    },
    report: {
      title: report.title,
      description: report.description,
      project: report.destination.project,
      priority: report.priority,
      ...(report.deadline ? {deadline:report.deadline} : {}),
      ...(report.assigneeId ? {assigneeId:report.assigneeId} : {}),
    },
    page: { ...report.page, referrer: '' },
    ...(report.attachments?.length?{attachments:report.attachments}:{}),
    environment: {
      browser: c.browser,
      os: c.os,
      viewport: { width: c.width, height: c.height, dpr: c.pixelRatio },
      locale: c.locale,
      timezone: c.timezone,
      network: null,
    },
    customLogs: null,
    shopify: null,
    media: { type: 'screenshot', ...(report.transportVersion === 2 ? {originalPrivacyRedacted:report.originalScreenshot.privacyRedacted} : {}) },
    element: null,
    events: [],
    truncated: { events: false, bodiesOverBytes: 51200, pageSections: [] },
    captureAvailability: {
      console: false,
      network: false,
      actions: false,
      element: false,
      shopify: false,
      customLogs: false,
    },
  };
}
interface SendRow {
  connection_id: string;
  request_hash: string;
  state: string;
  page_url: string | null;
}
export async function sendScreenshot(
  env: Env,
  session: Session,
  input: SendRequest,
): Promise<SendResult> {
  const configured = authorize(env, session);
  const notion = createNotionClient(env, session);
  if (
    input.destinationVersion!==1 && (input.destination.dataSourceId !== configured.dataSourceId ||
    input.destination.project !== configured.project)
  )
    throw new AuthFailure(
      403,
      'INVALID_REQUEST',
      'Choose the approved staging destination.',
    );
  const capture = captureSchema.safeParse(input.capture);
  const url = new URL(input.page.url);
  if (
    !capture.success ||
    url.origin + url.pathname !== PROOF_URL ||
    input.title.length > 200 ||
    input.description.length > 2000
  )
    throw new AuthFailure(
      422,
      'INVALID_REQUEST',
      'Use the owned fixture and complete capture metadata for this proof.',
    );
  url.search = '';
  url.hash = '';
  const report = {
    ...input,
    page: { url: url.href, title: 'Chirp proof fixture' },
    capture: capture.data,
  };
  const hash = await sha256(JSON.stringify(report));
  // The atomic reservation also prevents replaying one Chirp ID into a different database.
  // RETURNING avoids a second D1 round trip for a fresh reservation. Conflicts still read and
  // validate the existing immutable owner/hash/state before any provider action.
  const inserted = await env.AUTH_DB.prepare(
    `INSERT INTO chirp_sends(data_source_id,chirp_id,connection_id,request_hash,state) SELECT ?,?,?,?,'prepared' WHERE NOT EXISTS(SELECT 1 FROM chirp_sends WHERE chirp_id=? AND data_source_id<>?) ON CONFLICT DO NOTHING RETURNING connection_id,request_hash,state,page_url`,
  )
    .bind(
      report.destination.dataSourceId,
      report.chirpId,
      session.connectionId,
      hash,
      report.chirpId,
      report.destination.dataSourceId,
    )
    .first<SendRow>();
  const row = inserted ?? await env.AUTH_DB.prepare(
    'SELECT * FROM chirp_sends WHERE data_source_id=? AND chirp_id=?',
  )
    .bind(report.destination.dataSourceId, report.chirpId)
    .first<SendRow>();
  if (
    !row ||
    row.connection_id !== session.connectionId ||
    row.request_hash !== hash
  )
    throw new AuthFailure(
      409,
      'INVALID_REQUEST',
      'This Chirp ID belongs to another saved report.',
    );
  const {statusType,editable} = await checkDestination(env, session, report, notion);
  if (row.state === 'done')
    return sendResultSchema.parse({
      ok: true,
      chirpId: report.chirpId,
      pageUrl: row.page_url,
    });
  const found = await existingPage(notion, session, report);
  const saveReceipt = async (result: SendResult) => {
    if (!result.ok) return result;
    await env.AUTH_DB.prepare(
      `UPDATE chirp_sends SET state='done',page_url=?,lease=NULL,lease_expires=NULL WHERE data_source_id=? AND chirp_id=? AND connection_id=? AND request_hash=?`,
    )
      .bind(
        result.pageUrl,
        report.destination.dataSourceId,
        report.chirpId,
        session.connectionId,
        hash,
      )
      .run();
    return result;
  };
  if (found) return saveReceipt(found);
  if (row.state === 'creating' || row.state === 'uncertain')
    throw new AuthFailure(
      503,
      'UNAVAILABLE',
      'The card result is uncertain. Your screenshot is saved. Retry to check again.',
    );
  const lease = crypto.randomUUID();
  const acquired = await env.AUTH_DB.prepare(
    `UPDATE chirp_sends SET lease=?,lease_expires=? WHERE data_source_id=? AND chirp_id=? AND state='prepared' AND (lease IS NULL OR lease_expires<?) RETURNING chirp_id`,
  )
    .bind(
      lease,
      Date.now() + 5 * 60_000,
      report.destination.dataSourceId,
      report.chirpId,
      Date.now(),
    )
    .first();
  if (!acquired)
    throw new AuthFailure(
      503,
      'UNAVAILABLE',
      'The card is already being sent. Your screenshot is saved. Retry.',
    );
  let creating = false;
  try {
    const references = report.transportVersion === 2 ? [report.screenshot,report.originalScreenshot] : [report.screenshot];
    const uploads:string[]=[];
    // Read both roles in one statement; validate every reference independently in role order.
    const assets = await env.AUTH_DB.prepare(
      `SELECT * FROM screenshot_assets WHERE id IN (${references.map(() => '?').join(',')})`,
    ).bind(...references.map(reference => reference.assetId)).all<Asset>();
    for (const reference of references) {
      const asset = assets.results.find(asset => asset.id === reference.assetId);
      if (!asset || asset.connection_id !== session.connectionId || asset.chirp_id !== report.chirpId || asset.bytes !== reference.bytes || asset.expires_at < Date.now() || !uuid.safeParse(asset.notion_upload_id).success)
        throw new AuthFailure(422,'INVALID_REQUEST','Upload the saved screenshots again.');
      uploads.push(asset.notion_upload_id);
    }
    const extras=await resolveAttachments(env,session,report.chirpId,report.attachments??[]);
    if (report.assigneeId) await assertWorkspaceAssignee(notion,report.assigneeId);
    const screenshot = uploads[0]!;
    const original = uploads[1] ?? screenshot;
    const context = await uploadFile(
      notion,
      'chirp-context.json',
      'application/json',
      new TextEncoder().encode(JSON.stringify(contextFile(report, session))),
    );
    const ready = await env.AUTH_DB.prepare(
      `UPDATE chirp_sends SET state='creating' WHERE data_source_id=? AND chirp_id=? AND state='prepared' AND lease=? RETURNING chirp_id`,
    )
      .bind(report.destination.dataSourceId, report.chirpId, lease)
      .first();
    if (!ready) throw new NotionFailure(503);
    creating = true;
    // There is exactly one page-create attempt for this ledger row. Unknown outcomes are reconciled
    // by query on retry, never by another blind create, even across process restarts.
    const created = await notion(
      '/pages',
      'POST',
      pageBody(report, session, screenshot, context.id, statusType, original, editable, extras),
    );
    const result = await saveReceipt(receipt(created, report, session));
    return result;
  } catch (error) {
    await env.AUTH_DB.prepare(
      `UPDATE chirp_sends SET state=?,lease=NULL,lease_expires=NULL WHERE data_source_id=? AND chirp_id=? AND lease=? AND state!='done'`,
    )
      .bind(
        creating &&
          !(error instanceof AuthFailure) &&
          !(error instanceof NotionFailure && !error.uncertain)
          ? 'uncertain'
          : 'prepared',
        report.destination.dataSourceId,
        report.chirpId,
        lease,
      )
      .run();
    throw error;
  }
}
