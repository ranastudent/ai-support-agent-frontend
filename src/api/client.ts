import type { paths } from './schema';

type Json<T> = T extends { content: { 'application/json': infer Body } } ? Body : never;

export type StatusReport = Json<paths['/api/v1/status']['get']['responses'][200]>;
export type Session = Json<paths['/api/v1/auth/login']['post']['responses'][200]>;
export type Account = Json<paths['/api/v1/me']['get']['responses'][200]>;
export type DocumentInfo = Json<paths['/api/v1/documents']['post']['responses'][201]>;
export type Report = Json<paths['/api/v1/report']['get']['responses'][200]>;
export type Teaching = Json<paths['/api/v1/teaching']['get']['responses'][200]>;
export type WidgetSettings = Json<paths['/api/v1/widget-settings']['get']['responses'][200]>;
export type WidgetChange = Json<paths['/api/v1/widget-settings']['put']['requestBody']>;
export type StartedChat = Json<paths['/api/v1/chat']['post']['responses'][201]>;
export type Chat = Json<paths['/api/v1/chat/messages']['get']['responses'][200]>;
export type ChatMessage = Chat['messages'][number];
export type SentMessage = Json<paths['/api/v1/chat/messages']['post']['responses'][201]>;
export type LiveSession = Json<paths['/api/v1/chat/live-voice']['post']['responses'][201]>;
export type VoiceLanguage = NonNullable<
  NonNullable<paths['/api/v1/chat/transcript']['post']['parameters']['query']>['language']
>;
export type SentVoice = Json<paths['/api/v1/chat/voice-messages']['post']['responses'][201]>;
export type ChannelInfo = Json<paths['/api/v1/channels/telegram']['post']['responses'][201]>;
export type FormInput =
  | { type: 'order'; body: Json<paths['/api/v1/chat/order']['post']['requestBody']> }
  | { type: 'ticket'; body: Json<paths['/api/v1/chat/ticket']['post']['requestBody']> }
  | {
      type: 'purchase';
      body: Json<paths['/api/v1/chat/purchase']['post']['requestBody']>;
      /** What the chat shows, without the address. */
      text: string;
    };
export type Shop = Json<paths['/api/v1/shop']['get']['responses'][200]>;
export type ShopSettings = Json<paths['/api/v1/shop']['put']['requestBody']>;
export type ProductInfo = Shop['products'][number];
export type OrderInfo = Json<paths['/api/v1/orders']['get']['responses'][200]>['orders'][number];
export type ImportResult = Json<paths['/api/v1/orders/csv']['post']['responses'][200]>;
export type TicketList = Json<paths['/api/v1/tickets']['get']['responses'][200]>;
export type Usage = Json<paths['/api/v1/usage']['get']['responses'][200]>;
export type ConversationList = Json<paths['/api/v1/conversations']['get']['responses'][200]>;
export type ConversationDetail = Json<paths['/api/v1/conversations/{id}']['get']['responses'][200]>;
export type SignupInput = Json<paths['/api/v1/auth/signup']['post']['requestBody']>;
export type GoogleLoginInput = Json<paths['/api/v1/auth/google']['post']['requestBody']>;
export type Role = Account['user']['role'];
export type InvitationInfo = Json<paths['/api/v1/auth/invitation']['post']['responses'][200]>;
export type JoinInput = Json<paths['/api/v1/auth/join']['post']['requestBody']>;
export type GoogleJoinInput = Json<paths['/api/v1/auth/google/join']['post']['requestBody']>;
export type Team = Json<paths['/api/v1/team']['get']['responses'][200]>;
export type InviteInput = Json<paths['/api/v1/team/invitations']['post']['requestBody']>;
export type NewInvitation = Json<paths['/api/v1/team/invitations']['post']['responses'][201]>;
export type MemberRole = InviteInput['role'];
export type DeleteBusinessInput = Json<paths['/api/v1/business']['delete']['requestBody']>;
export type LoginInput = Json<paths['/api/v1/auth/login']['post']['requestBody']>;

type ErrorBody = Json<paths['/api/v1/auth/signup']['post']['responses'][400]>;

/** The API answered and said no. The message can be shown to the visitor. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, { error }: ErrorBody) {
    super(error.message);
    this.status = status;
    this.code = error.code;
    this.fields = error.fields ?? {};
  }
}

/** Nothing useful came back: no network, or the free server is still asleep. */
export class UnreachableError extends Error {
  constructor() {
    super('The server did not answer. Please try again.');
  }
}

/** What to tell the visitor. Anything unexpected gets a general message. */
export function errorMessage(error: unknown): string {
  const known = error instanceof ApiError || error instanceof UnreachableError;
  return known ? error.message : 'Something went wrong. Please try again.';
}

const REQUEST_TIMEOUT_MS = 60_000;
/** Enough for 10 MB on a slow connection. */
const UPLOAD_TIMEOUT_MS = 5 * 60_000;

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** A file is sent as it is. Anything else becomes JSON. */
  body?: unknown;
  accessToken?: string;
  /** What a customer wrote with a picture. The body is the picture itself. */
  caption?: string;
};

/** The API is served under this site's own address, so the login cookie works in every browser. */
export async function callApi<T>(path: string, options: Options = {}): Promise<T> {
  const { body: input } = options;
  const isFile = input instanceof Blob;
  const headers = new Headers();
  if (input !== undefined)
    headers.set('Content-Type', isFile ? 'application/octet-stream' : 'application/json');
  if (options.accessToken) headers.set('Authorization', `Bearer ${options.accessToken}`);

  // A header holds only Latin letters.
  if (options.caption) headers.set('X-Caption', encodeURIComponent(options.caption));

  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: isFile || input === undefined ? input : JSON.stringify(input),
      signal: AbortSignal.timeout(isFile ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
    });
    body = await readBody(response);
  } catch {
    throw new UnreachableError();
  }
  if (response.ok) return body as T;
  if (isErrorBody(body)) throw new ApiError(response.status, body);
  throw new UnreachableError();
}

function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return Promise.resolve(undefined);
  const isFile = /^(audio\/|image\/|text\/csv)/.test(response.headers.get('Content-Type') ?? '');
  return isFile ? response.blob() : response.json();
}

function isErrorBody(body: unknown): body is ErrorBody {
  return typeof body === 'object' && body !== null && 'error' in body;
}

function isStatusReport(body: unknown): body is StatusReport {
  return typeof body === 'object' && body !== null && 'status' in body && 'checks' in body;
}

/** Resolves with the report even when a service is down. Rejects when the API cannot be reached. */
export async function fetchStatus(signal?: AbortSignal): Promise<StatusReport> {
  const response = await fetch('/api/v1/status', { signal });
  const body: unknown = await response.json();
  if (!isStatusReport(body)) throw new Error(`Unexpected answer (${response.status})`);
  return body;
}
