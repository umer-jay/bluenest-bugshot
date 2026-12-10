import { slackMappingsRoute } from './slack-mapping-route';
import { slackDirectory } from './slack-route';
import { siteMappings } from './site-mappings';
import { directSendRoute } from './direct-send';
import { directProofAccess } from './direct-proof';
import { startAttachment, uploadAttachmentPart, completeAttachment } from './attachment-assets';
import { attachmentDescriptorSchema,attachmentCapabilitySchema,ATTACHMENT_PART_BYTES,ATTACHMENT_MAX_BYTES,ATTACHMENT_MAX_FILES } from '@chirp/shared/attachments';
import { APP_NAME } from '@chirp/shared';
import {
  sendRequestSchema,
  type SendError,
  type SendResult,
} from '@chirp/shared/send';
import { authenticate, type Env } from './session';
import { authRoute, AuthFailure } from './auth';
import {
  proofConfig,
  proofDestination,
  uploadAsset,
  sendScreenshot,
} from './screenshot-send';
import { listDestinations, readDestination } from './destinations';
import { peoplePage } from './composer-fields';
import { destinationFieldsSchema } from '@chirp/shared/destinations';
import { composerFields } from './composer-fields';
import { createNotionClient } from './notion';
import { cursorSchema } from '@chirp/shared/fields';
const MAX_JSON_BYTES = 64 * 1024;
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/v1/auth/')) return authRoute(request, env);
    const origin = request.headers.get('Origin');
    const headers = new Headers({
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    });
    const fail = (
      code: SendError['code'],
      message: string,
      status: number,
      retryable = false,
    ) =>
      Response.json(
        { ok: false, error: { code, message, retryable } } satisfies SendResult,
        { status, headers },
      );
    if (origin && origin !== env.EXTENSION_ORIGIN)
      return fail('ORIGIN_DENIED', 'This origin is not allowed.', 403);
    if (origin) headers.set('Access-Control-Allow-Origin', origin);
    if (request.method === 'GET' && path === '/health')
      return Response.json(
        { service: APP_NAME, stage: 'foundation', sendingAvailable: false },
        { headers },
      );
    const directRoute = /^\/v1\/direct\/(access|refresh|backoff|reserve|claim|release|receipt)$/.test(path);
    const directProofRoute = path === '/v1/direct-proof/access';
    const attachmentConfig=path==='/v1/attachments/config';
    const attachmentMatch=path.match(/^\/v1\/attachments\/([a-fA-F0-9-]{36})(?:\/(parts)\/(\d+)|\/(complete))?$/);
    const assetMatch = path.match(/^\/v1\/assets\/([a-fA-F0-9-]{36})$/);
    const slackRoute=path==='/v1/slack/channels';
    const mappingsRoute=path==='/v1/site-mappings';
    const slackMappings=path==='/v1/slack/mappings';
    const multiMethodRoute=mappingsRoute||slackMappings;
    const destinationsRoute=path==='/v1/destinations';
    const destinationMatch=path.match(/^\/v1\/destinations\/([a-fA-F0-9-]{36})(\/fields)?$/);
    const fieldsRoute = path === '/v1/proof/fields';
    const configRoute = slackRoute || attachmentConfig || destinationsRoute || Boolean(destinationMatch) || fieldsRoute || path === '/v1/proof/config' || path === '/v1/proof/outputs';
    if (!multiMethodRoute && !directRoute && !directProofRoute && path !== '/v1/chirps' && !assetMatch && !attachmentMatch && !configRoute)
      return fail('INVALID_REQUEST', 'Route not found.', 404);
    if (
      !env.AUTH_DB ||
      !/^chrome-extension:\/\/[a-p]{32}$/.test(env.EXTENSION_ORIGIN || '')
    )
      return fail('UNAVAILABLE', 'Chirp is not configured yet.', 503, true);
    if (request.method === 'OPTIONS') {
      if (!origin)
        return fail('ORIGIN_DENIED', 'An extension origin is required.', 403);
      headers.set(
        'Access-Control-Allow-Methods',
        multiMethodRoute ? 'GET, POST' : assetMatch || attachmentMatch?.[2] ? 'PUT' : configRoute ? 'GET' : 'POST',
      );
      headers.set(
        'Access-Control-Allow-Headers',
        'Authorization, Content-Type, X-Chirp-ID, X-Chirp-Cursor, X-Chirp-Upload, X-Chirp-Mapping-Version',
      );
      return new Response(null, { status: 204, headers });
    }
    if (!(multiMethodRoute && ['GET','POST'].includes(request.method)) && request.method !== (assetMatch || attachmentMatch?.[2] ? 'PUT' : configRoute ? 'GET' : 'POST'))
      return fail('INVALID_REQUEST', 'Use POST for this route.', 405);
    try {
      const session = await authenticate(request, env);
      if (!session)
        return fail(
          'RECONNECT_REQUIRED',
          'Reconnect to Notion. Your draft is saved.',
          401,
        );
      if (slackMappings) return await slackMappingsRoute(request,env,session,headers);
      if (slackRoute) return await slackDirectory(request,env,session,headers);
      if (mappingsRoute) return await siteMappings(request,env,session,headers);
      if (directRoute) return await directSendRoute(request, env, session, headers);
      if (directProofRoute) return await directProofAccess(request, env, session, headers);
      if(attachmentConfig){proofDestination(env,session);return Response.json(attachmentCapabilitySchema.parse({attachmentVersion:1,partBytes:ATTACHMENT_PART_BYTES,maxBytes:ATTACHMENT_MAX_BYTES,maxFiles:ATTACHMENT_MAX_FILES}),{headers});}
      if(attachmentMatch){
        proofDestination(env,session);
        if(attachmentMatch[2])return Response.json(await uploadAttachmentPart(request,env,session,attachmentMatch[1]!,Number(attachmentMatch[3])),{headers});
        if(attachmentMatch[4])return Response.json(await completeAttachment(request,env,session,attachmentMatch[1]!),{headers});
      }
      if(destinationsRoute||destinationMatch){
        proofDestination(env,session); // Retain the approved workspace/staging feature gate.
        const raw=request.headers.get('X-Chirp-Cursor');const parsed=raw===null?null:cursorSchema.safeParse(raw);
        if(parsed&&!parsed.success)return fail('INVALID_REQUEST','Invalid database-list cursor.',400);
        const cursor=parsed?.success?parsed.data:undefined,notion=createNotionClient(env,session);
        if(destinationsRoute)return Response.json(await listDestinations(notion,cursor),{headers});
        const id=destinationMatch![1]!;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return fail('INVALID_REQUEST','Invalid database.',400);
        const info=await readDestination(notion,id);
        return Response.json(destinationMatch![2]?destinationFieldsSchema.parse({...info,...(info.editable.includes('assignee')?await peoplePage(notion,cursor):{people:[],nextCursor:null})}):info,{headers});
      }
      if (fieldsRoute) {
        const raw=request.headers.get('X-Chirp-Cursor');
        const parsedCursor=raw===null?null:cursorSchema.safeParse(raw);
        if(parsedCursor&&!parsedCursor.success)return fail('INVALID_REQUEST','Invalid people-list cursor.',400);
        const cursor=parsedCursor?.success?parsedCursor.data:undefined;
        return Response.json(await composerFields(createNotionClient(env,session),proofDestination(env,session),cursor),{headers});
      }
      if (configRoute)
        return Response.json(path === '/v1/proof/outputs' ? { ...proofDestination(env, session), outputVersion:2, ...(env.DIRECT_SEND_ENABLED==='1'?{directSendVersion:1}:{}) } : proofDestination(env, session), { headers });
      if (assetMatch) {
        const response = await uploadAsset(
          request,
          env,
          session,
          assetMatch[1]!,
        );
        response.headers.forEach((value, name) => headers.set(name, value));
        return new Response(response.body, {
          status: response.status,
          headers: headers,
        });
      }
      if (
        request.headers
          .get('Content-Type')
          ?.split(';')[0]
          ?.trim()
          .toLowerCase() !== 'application/json'
      )
        return fail('INVALID_REQUEST', 'Send the report as JSON.', 415);
      if (!request.body)
        return fail('INVALID_REQUEST', 'A report is required.', 400);
      const reader = request.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > MAX_JSON_BYTES) {
            await reader.cancel();
            return fail(
              'PAYLOAD_TOO_LARGE',
              'Report metadata exceeds the request limit.',
              413,
            );
          }
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
      const bytes = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
      }
      let input: unknown;
      try {
        input = JSON.parse(
          new TextDecoder('utf-8', { fatal: true }).decode(bytes),
        );
      } catch {
        return fail('INVALID_REQUEST', 'The report JSON is invalid.', 400);
      }
      if(attachmentMatch){const descriptor=attachmentDescriptorSchema.safeParse(input);if(!descriptor.success)return fail('INVALID_REQUEST','Check the attachment filename, type and size.',422);return Response.json(await startAttachment(env,session,attachmentMatch[1]!,descriptor.data),{headers});}
      const parsed = sendRequestSchema.safeParse(input);
      if (!parsed.success)
        return fail(
          'INVALID_REQUEST',
          'Check the report fields and try again.',
          422,
        );
      proofConfig(env);
      return Response.json(await sendScreenshot(env, session, parsed.data), {
        headers,
      });
    } catch (error) {
      if (error instanceof AuthFailure)
        return fail(
          error.code,
          error.message,
          error.status,
          error.status >= 500,
        );
      // Do not echo storage contents, credentials, validation values or arbitrary exception messages.
      return fail(
        'UNAVAILABLE',
        'Could not send. Your draft is saved. Try again.',
        503,
        true,
      );
    }
  },
};
