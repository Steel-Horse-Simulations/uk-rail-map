// Keeps the website on the phone so the Android app opens and works without a signal.
// Only the app switches it on (see offline.ts); ordinary visitors never run it.
declare const PRECACHE: string[];
declare const VERSION: string;
// Just the parts of the service worker types used here.
interface Extendable extends Event { waitUntil(work: Promise<unknown>): void }
interface Fetching extends Extendable { request: Request; respondWith(response: Promise<Response>): void }
const sw = self as unknown as {
  location: Location;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
  addEventListener(type: 'install' | 'activate', listener: (event: Extendable) => void): void;
  addEventListener(type: 'fetch', listener: (event: Fetching) => void): void;
};
const CACHE = `railmap-${VERSION}`;

sw.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // A file that cannot be fetched now is saved the first time it is used instead.
    for (let i = 0; i < PRECACHE.length; i += 8) {
      await Promise.all(PRECACHE.slice(i, i + 8).map((file) => cache.add(file).catch(() => undefined)));
    }
    await sw.skipWaiting();
  })());
});

sw.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('railmap-') && key !== CACHE) await caches.delete(key);
    await sw.clients.claim();
  })());
});

/** Pages, scripts, styles and the list of published areas: the newest copy if there is a signal, else the saved one. */
async function networkFirst(request: Request, ignoreSearch: boolean): Promise<Response> {
  const cache = await caches.open(CACHE);
  // The server shows pages at clean addresses (profile, not profile.html, and / for index.html).
  const clean = new URL(request.url);
  clean.pathname = clean.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  const saved = await cache.match(request, { ignoreSearch }) ?? (ignoreSearch ? await cache.match(clean.href, { ignoreSearch }) : undefined);
  try {
    const timeout = new AbortController();
    const timer = saved ? setTimeout(() => timeout.abort(), 6000) : undefined;
    const response = await fetch(request, { signal: timeout.signal });
    clearTimeout(timer);
    if (response.ok) cache.put(request, response.clone()).catch(() => undefined);
    return response;
  } catch (error) {
    if (saved) return saved;
    throw error;
  }
}

/** Everything else (map data, pictures, fonts) never changes at the same address. */
async function savedFirst(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone()).catch(() => undefined);
  return response;
}

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== sw.location.origin) return;
  if (url.pathname.startsWith('/api/') && url.pathname !== '/api/map' && !url.pathname.startsWith('/api/area/')) return;
  const live = request.mode === 'navigate' || /\.(html|js|mjs|css)$/.test(url.pathname) || url.pathname === '/' || url.pathname === '/api/map' || url.pathname.endsWith('/meta.json');
  event.respondWith(live ? networkFirst(request, request.mode === 'navigate') : savedFirst(request));
});
