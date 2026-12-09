import { z } from 'zod';
import { captureSchema, type Identity } from './auth';
import { sendResultSchema, type SendRequest, type SendResult } from './send';
import type { AttachmentReference } from './attachments';
import { AuthFailure, type NotionClient } from './notion';
const uuid=z.uuid();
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
export function receipt(
  value: unknown,
  report: SendRequest,
  session: Identity,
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
export async function existingPage(
  notion: NotionClient,
  session: Identity,
  report: SendRequest,
): Promise<SendResult | null> {
  const result = z
    .object({ results: z.array(z.unknown()), has_more: z.boolean() })
    .parse(
      await notion(
        // Current Notion queries may return only the title unless these identity fields are projected.
        `/data_sources/${report.destination.dataSourceId}/query?filter_properties=Reported%20by&filter_properties=Chirp%20ID`,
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
const text = (content: string) => [{ type: 'text', text: { content } }];
const paragraph = (content: string) => ({
  object: 'block',
  type: 'paragraph',
  paragraph: { rich_text: text(content) },
});
export function pageBody(
  report: SendRequest,
  session: Identity,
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
export function contextFile(report: SendRequest, session: Identity) {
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
