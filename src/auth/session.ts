import {
  ApiError,
  callApi,
  type Account,
  type DeleteBusinessInput,
  type GoogleJoinInput,
  type GoogleLoginInput,
  type JoinInput,
  type LoginInput,
  type Session,
  type SignupInput,
} from '../api/client';
import { wakeServer } from '../api/wake';

/**
 * The access token lives only in memory. The refresh token is in a cookie that scripts
 * cannot read, so this flag remembers that asking for a new access token makes sense.
 */
const FLAG = 'logged-in';

let accessToken: string | null = null;
let refreshing: Promise<void> | null = null;

export const mayHaveSession = () => localStorage.getItem(FLAG) !== null;

function start(session: Session) {
  accessToken = session.accessToken;
  localStorage.setItem(FLAG, '1');
}

function end() {
  accessToken = null;
  localStorage.removeItem(FLAG);
}

export async function signUp(input: SignupInput): Promise<Account> {
  await wakeServer();
  start(await callApi<Session>('/auth/signup', { method: 'POST', body: input }));
  return fetchAccount();
}

export async function logIn(input: LoginInput): Promise<Account> {
  await wakeServer();
  start(await callApi<Session>('/auth/login', { method: 'POST', body: input }));
  return fetchAccount();
}

export async function logInWithGoogle(input: GoogleLoginInput): Promise<Account> {
  await wakeServer();
  start(await callApi<Session>('/auth/google', { method: 'POST', body: input }));
  return fetchAccount();
}

export async function join(input: JoinInput): Promise<Account> {
  await wakeServer();
  start(await callApi<Session>('/auth/join', { method: 'POST', body: input }));
  return fetchAccount();
}

export async function joinWithGoogle(input: GoogleJoinInput): Promise<Account> {
  await wakeServer();
  start(await callApi<Session>('/auth/google/join', { method: 'POST', body: input }));
  return fetchAccount();
}

/** Connects Google to the logged-in account and returns the account as it is afterwards. */
export async function linkGoogle(credential: string): Promise<Account> {
  await wakeServer();
  await callAsUser('/auth/google/link', { method: 'POST', body: { credential } });
  return fetchAccount();
}

/** Continues an earlier login. Resolves with null when there is none. */
export async function restoreSession(): Promise<Account | null> {
  if (!mayHaveSession()) return null;
  await wakeServer();
  try {
    return await fetchAccount();
  } catch (error) {
    if (isLoggedOut(error)) return null;
    throw error;
  }
}

/** Throws when the server cannot be reached, because then the login has not ended. */
export async function logOut(): Promise<void> {
  await wakeServer();
  await callApi('/auth/logout', { method: 'POST' });
  end();
}

export async function deleteBusiness(input: DeleteBusinessInput): Promise<void> {
  await wakeServer();
  await callAsUser('/business', { method: 'DELETE', body: input });
  end();
  // Only removes the cookie, which opens nothing any more.
  await callApi('/auth/logout', { method: 'POST' }).catch(() => {});
}

const fetchAccount = () => callAsUser<Account>('/me');

/** Calls the API as the logged-in user and renews the access token when it has expired. */
export async function callAsUser<T>(...[path, options]: Parameters<typeof callApi>): Promise<T> {
  if (accessToken) {
    try {
      return await callApi<T>(path, { ...options, accessToken });
    } catch (error) {
      if (!isLoggedOut(error)) throw error;
    }
  }
  await refresh();
  return callApi<T>(path, { ...options, accessToken: accessToken ?? undefined });
}

/** The same, for pages that a visitor can open while the server sleeps. */
export async function callAwake<T>(...request: Parameters<typeof callApi>): Promise<T> {
  await wakeServer();
  return callAsUser<T>(...request);
}

/** Many calls can find an expired token at once. They share one refresh. */
function refresh(): Promise<void> {
  refreshing ??= callApi<Session>('/auth/refresh', { method: 'POST' })
    .then(start, (error: unknown) => {
      if (isLoggedOut(error)) end();
      throw error;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

export function isLoggedOut(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** Tells this tab when another tab logs out. Returns a function that stops listening. */
export function onLogoutElsewhere(callback: () => void): () => void {
  const listener = (event: StorageEvent) => {
    if (event.key !== FLAG || event.newValue !== null) return;
    accessToken = null;
    callback();
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
