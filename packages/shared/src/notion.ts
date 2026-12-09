export class AuthFailure extends Error {
  constructor(readonly status: number, readonly code: 'INVALID_REQUEST' | 'ORIGIN_DENIED' | 'RECONNECT_REQUIRED' | 'UNAVAILABLE' | 'PAYLOAD_TOO_LARGE', message: string) { super(message); }
}
export class NotionFailure extends Error {
  constructor(
    readonly status: number,
    readonly uncertain = false,
  ) {
    super('Notion request failed. Your screenshot is saved. Retry.');
  }
}

export type NotionClient = (path:string,method?:string,body?:object|FormData)=>Promise<unknown>;
