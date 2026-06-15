/**
 * SurvAI Service Worker v1.0
 * - App shell (HTML, icons, manifest) → cache-first
 * - /api/*  → network-only (AI must be fresh)
 * - CDN     → stale-while-revalidate
 */

const CACHE = 'survai-v1';
const PRECACHE = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // API → network only
  if (url.pathname.startsWith('/api/')) return;

  // Non-GET → network only
  if (e.request.method !== 'GET') return;

  // Cross-origin CDN → stale-while-revalidate
  if (url.origin !== self.location.origin) {
    e.respondWith(staleWhileRevalidate(e.request));
    return;
  }

  // Same-origin → cache-first, network fallback
  e.respondWith(cacheFirst(e.request));
});

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res.ok) {
      const cache = await caches.open(CACHE);
      cache.put(req, res.clone());
    }
    return res;
  } catch {
    if (req.mode === 'navigate') return caches.match('/index.html');
    return new Response('Offline', { status: 503 });
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const netPromise = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  return cached || (await netPromise) || new Response('', { status: 503 });
}
