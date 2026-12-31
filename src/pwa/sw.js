/*
 * Lets the installed app open at once, and without internet. It keeps only the files of the
 * dashboard. Answers of the API are never kept, because they are private.
 */
const CACHE = 'app';
/** The build puts the names of the files here. */
const FILES = self.__FILES__;
/** On a weak connection, the kept page is better than a long wait. */
const PATIENCE_MS = 4_000;

async function keepFiles() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    FILES.map(async (file) => {
      const response = await fetch(file, { cache: 'reload' });
      const isPage = response.headers.get('content-type')?.includes('text/html') ?? false;
      // For a file that is not there, the server sends the start page.
      if (!response.ok || isPage !== (file === '/')) throw new Error(`${file} is not there`);
      await cache.put(file, response);
    }),
  );
}

async function forgetOldFiles() {
  const cache = await caches.open(CACHE);
  for (const { url } of await cache.keys()) {
    if (!FILES.includes(new URL(url).pathname)) await cache.delete(url);
  }
}

async function openPage(request) {
  const kept = await caches.match('/');
  if (!kept) return fetch(request);
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(PATIENCE_MS) });
    return response.ok ? response : kept;
  } catch {
    return kept;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(keepFiles().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(forgetOldFiles().then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin) return;
  if (pathname.startsWith('/api/')) return;
  // The demo shop and the chat of a website are pages of their own, such as /shop.html.
  if (request.mode === 'navigate' && !pathname.includes('.')) {
    event.respondWith(openPage(request));
  } else if (pathname !== '/' && FILES.includes(pathname)) {
    event.respondWith(caches.match(pathname).then((kept) => kept ?? fetch(request)));
  }
});
