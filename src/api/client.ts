import type { paths } from './schema';

type Json<T> = T extends { content: { 'application/json': infer Body } } ? Body : never;

export type StatusReport = Json<paths['/api/v1/status']['get']['responses'][200]>;
export type Session = Json<paths['/api/v1/auth/login']['post']['responses'][200]>;
export type Account = Json<paths['/api/v1/me']['get']['responses'][200]>;
export type SignupInput = Json<paths['/api/v1/auth/signup']['post']['requestBody']>;
export type GoogleLoginInput = Json<paths['/api/v1/auth/google']['post']['requestBody']>;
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

type Options = { method?: 'GET' | 'POST'; body?: unknown; accessToken?: string };

/** The API is served under this site's own address, so the login cookie works in every browser. */
export async function callApi<T>(path: string, options: Options = {}): Promise<T> {
  const headers = new Headers();
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (options.accessToken) headers.set('Authorization', `Bearer ${options.accessToken}`);

  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    body = response.status === 204 ? undefined : await response.json();
  } catch {
    throw new UnreachableError();
  }
  if (response.ok) return body as T;
  if (isErrorBody(body)) throw new ApiError(response.status, body);
  throw new UnreachableError();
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
