import { fetchStatus, UnreachableError } from './client';

/** The free server sleeps when idle and needs about a minute to wake up. */
export const SLOW_AFTER_MS = 4_000;
/** In the chat, a customer sees earlier why they wait. */
export const CHAT_SLOW_AFTER_MS = 1_500;
export const RETRY_EVERY_MS = 5_000;
export const GIVE_UP_AFTER_MS = 120_000;

const TRUST_ANSWER_FOR_MS = 5 * 60_000;

let lastAnswerAt = -Infinity;
let waking: Promise<void> | null = null;
let askedAt: number | null = null;

/**
 * Resolves once the server answers. Pages with a form call this when they open, so the
 * server is usually awake before the visitor has finished typing.
 */
export function wakeServer(): Promise<void> {
  if (Date.now() - lastAnswerAt < TRUST_ANSWER_FOR_MS) return Promise.resolve();
  waking ??= keepAsking().finally(() => (waking = null));
  return waking;
}

/** Counts the time in which the website around the chat already waited for the server. */
export function waitedEarlier(ms: number) {
  if (ms > 0 && ms < GIVE_UP_AFTER_MS) askedAt = Date.now() - ms;
}

/** How long the server has been waking up. */
export const waitedMs = () => (askedAt === null ? 0 : Date.now() - askedAt);

async function keepAsking() {
  askedAt ??= Date.now();
  let deadline = Date.now() + GIVE_UP_AFTER_MS;
  while (Date.now() < deadline) {
    try {
      await fetchStatus(AbortSignal.timeout(deadline - Date.now()));
      lastAnswerAt = Date.now();
      askedAt = null;
      return;
    } catch {
      if (navigator.onLine) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_EVERY_MS));
      } else {
        // Without a connection, nobody is waiting for the server yet.
        await new Promise((resolve) => window.addEventListener('online', resolve, { once: true }));
        askedAt = Date.now();
        deadline = askedAt + GIVE_UP_AFTER_MS;
      }
    }
  }
  askedAt = null;
  throw new UnreachableError();
}

/** For tests: forget that the server ever answered. */
export function resetWakeState() {
  lastAnswerAt = -Infinity;
  waking = null;
  askedAt = null;
}
