import { useSyncExternalStore } from 'react';

/** Chrome and Edge send this event when the site can be installed. */
type InstallOffer = Event & { prompt: () => Promise<unknown> };

let offer: InstallOffer | null = null;
const listeners = new Set<() => void>();

function setOffer(next: InstallOffer | null) {
  offer = next;
  for (const listener of listeners) listener();
}

/** Must run before the browser sends its offer, so the first script of the page calls it. */
export function prepareApp() {
  window.addEventListener('beforeinstallprompt', (event) => {
    // The app has its own button.
    event.preventDefault();
    setOffer(event as InstallOffer);
  });
  window.addEventListener('appinstalled', () => setOffer(null));
  // Without the worker, everything still works online.
  if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js').catch(() => {});
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useInstallOffer() {
  const current = useSyncExternalStore(subscribe, () => offer);
  if (!current) return null;
  return async () => {
    // An offer works only once.
    setOffer(null);
    await current.prompt();
  };
}

export const APK = '/download/ai-support-agent.apk';

/** An Android phone that shows the site in a browser can also take the app as a file. */
export const canTakeApk = () =>
  navigator.userAgent.includes('Android') &&
  !window.matchMedia?.('(display-mode: standalone)').matches;

/** Safari on an iPhone or iPad sends no offer. The visitor must use its Share menu. */
export function needsShareMenu(): boolean {
  if (!('standalone' in navigator) || navigator.standalone) return false;
  return navigator.maxTouchPoints > 0;
}
