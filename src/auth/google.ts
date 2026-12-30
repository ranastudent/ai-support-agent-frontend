// The rest of the site is in English, so the button should be too.
const SCRIPT_URL = 'https://accounts.google.com/gsi/client?hl=en';

type ButtonOptions = {
  theme: 'outline';
  size: 'large';
  text: 'continue_with';
  width: number;
};

/** The part of Google's script that this site uses. */
export type GoogleApi = {
  initialize: (options: {
    client_id: string;
    ux_mode: 'popup';
    callback: (response: { credential: string }) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: ButtonOptions) => void;
};

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleApi } };
  }
}

/** Without a client id, the site shows no Google button. */
export const googleClientId = () => import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || null;

let loading: Promise<GoogleApi> | null = null;
let receive: ((credential: string) => void) | null = null;

/** Loads Google's script on first use. Rejects when the browser blocks it. */
export function loadGoogle(): Promise<GoogleApi> {
  loading ??= addScript().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

function addScript(): Promise<GoogleApi> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      script.remove();
      reject(new Error("Google's script did not load"));
    };
    script.src = SCRIPT_URL;
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      const api = window.google?.accounts?.id;
      const clientId = googleClientId();
      if (!api || !clientId) return fail();
      // Google expects one call per page load, so the callback looks up the current button.
      api.initialize({
        client_id: clientId,
        ux_mode: 'popup',
        callback: ({ credential }) => receive?.(credential),
      });
      resolve(api);
    };
    document.head.append(script);
  });
}

/** Sends the next Google logins to `callback`. Returns a function that stops it. */
export function onGoogleCredential(callback: (credential: string) => void): () => void {
  receive = callback;
  return () => {
    if (receive === callback) receive = null;
  };
}

/** For tests: forget that the script was ever loaded. */
export function resetGoogle() {
  loading = null;
  receive = null;
}
