import { fetchStatus, UnreachableError } from './client';

/** The free server sleeps when idle and needs about a minute to wake up. */
export const SLOW_AFTER_MS = 4_000;
export const RETRY_EVERY_MS = 5_000;
export const GIVE_UP_AFTER_MS = 120_000;

const TRUST_ANSWER_FOR_MS = 5 * 60_000;

let lastAnswerAt = -Infinity;
let waking: Promise<void> | null = null;

/**
 * Resolves once the server answers. Pages with a form call this when they open, so the
 * server is usually awake before the visitor has finished typing.
 */
export function wakeServer(): Promise<void> {
  if (Date.now() - lastAnswerAt < TRUST_ANSWER_FOR_MS) return Promise.resolve();
  waking ??= keepAsking().finally(() => (waking = null));
  return waking;
}

async function keepAsking() {
  const deadline = Date.now() + GIVE_UP_AFTER_MS;
  while (Date.now() < deadline) {
    try {
      await fetchStatus(AbortSignal.timeout(deadline - Date.now()));
      lastAnswerAt = Date.now();
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, RETRY_EVERY_MS));
    }
  }
  throw new UnreachableError();
}

/** For tests: forget that the server ever answered. */
export function resetWakeState() {
  lastAnswerAt = -Infinity;
  waking = null;
}
