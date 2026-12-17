'use strict';
// A separate cache for every Pages project, even on a shared github.io origin.
const BASE = new URL(self.registration.scope);
const PREFIX = 'gamestop02:' + BASE.pathname + ':';
const CACHE = PREFIX + '93e1e6a557b43662';
const ASSETS = ["additions.js", "app.js", "assets/app-192.png", "assets/app-512.png", "assets/app-maskable-512.png", "assets/apple-touch-icon.png", "assets/covers-00.js", "assets/covers-01.js", "assets/covers-02.js", "assets/covers-03.js", "assets/covers-04.js", "assets/covers-05.js", "assets/covers-06.js", "assets/covers-07.js", "assets/covers-08.js", "assets/covers-09.js", "assets/covers-10.js", "assets/covers-11.js", "assets/covers-12.js", "assets/covers-13.js", "assets/covers-14.js", "assets/covers-15.js", "assets/covers-16.js", "assets/covers-17.js", "assets/covers-18.js", "assets/covers-19.js", "assets/covers-20.js", "assets/covers-21.js", "assets/covers-22.js", "assets/covers-23.js", "assets/covers-24.js", "assets/covers-25.js", "assets/covers-26.js", "assets/covers-27.js", "assets/covers-28.js", "assets/covers-29.js", "assets/covers-30.js", "assets/covers-31.js", "assets/covers-32.js", "assets/covers-33.js", "assets/covers-34.js", "assets/covers-35.js", "assets/covers-36.js", "assets/covers-37.js", "assets/covers-38.js", "assets/covers-39.js", "assets/icon.webp", "assets/ps4-shortcut.png", "assets/ps5-covers-00.js", "assets/ps5-covers-01.js", "assets/ps5-covers-02.js", "assets/ps5-covers-03.js", "assets/ps5-covers-04.js", "assets/ps5-covers-05.js", "assets/ps5-icon.webp", "index.html", "manifest.webmanifest", "ps5.html"];
const paths = new Map(ASSETS.map(path => [new URL(path, BASE).pathname, path]));
paths.set(BASE.pathname, 'index.html');

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Keep the current app working if a new deployment is incomplete. The browser
    // activates the replacement only after every catalogue and cover is available.
    try {
      for (let i = 0; i < ASSETS.length; i += 6) {
        const batch = ASSETS.slice(i, i + 6).map(path =>
          new Request(new URL(path, BASE).href, {cache:'reload'}));
        await cache.addAll(batch);
      }
    } catch (err) {
      await caches.delete(CACHE);
      throw err;
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const prior = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE);
    await Promise.all(prior.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function additions(request, cache, key) {
  // The owner can publish just additions.js without rebuilding this worker.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const fresh = await fetch(request, {cache:'no-cache', signal:controller.signal});
    if (fresh.ok && !fresh.redirected &&
        (fresh.headers.get('content-type') || '').toLowerCase().includes('javascript')) {
      try { await cache.put(key, fresh.clone()); } catch {}
      return fresh;
    }
  } catch {} finally { clearTimeout(timer); }
  return (await cache.match(key)) || new Response('window.catalogueAdditions=[];', {
    headers:{'Content-Type':'text/javascript; charset=utf-8'}
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== BASE.origin) return;
  const path = paths.get(url.pathname);
  // This excludes external channel links, PDFs and other projects on this host.
  if (!path) return;
  event.respondWith((async () => {
    const key = new URL(path, BASE).href;
    const cache = await caches.open(CACHE);
    if (path === 'additions.js') return additions(request, cache, key);
    const cached = await cache.match(key);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && !response.redirected) {
      try { await cache.put(key, response.clone()); } catch {}
    }
    return response;
  })());
});
