// Bump on every deploy, or users keep the old files.
const CACHE_VERSION = 'hq-2026-12-18-1';
const SHELL = `shell-${CACHE_VERSION}`;
const RUNTIME = `runtime-${CACHE_VERSION}`;
const SHELL_FILES = ['./', 'index.html', 'tokens.css', 'style.css', 'app.js', 'offline.html',
  'manifest.webmanifest', 'logo.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const RUNTIME_MAX = 60;   // entries; keeps image cache from growing without limit
const API_TIMEOUT = 3000; // ms before falling back to cached data on weak signal

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => !k.endsWith(CACHE_VERSION)).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

const trim = async (name, max) => {
  const c = await caches.open(name);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
};

const networkFirst = async (req, timeout) => {
  const cache = await caches.open(RUNTIME);
  try {
    const res = await (timeout
      ? Promise.race([fetch(req), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), timeout))])
      : fetch(req));
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    return (await caches.match(req)) || null;
  }
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                 // writes are never cached
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req).then((r) => r || caches.match('index.html')).then((r) => r || caches.match('offline.html')));
    return;
  }
  if (url.origin === location.origin && SHELL_FILES.some((f) => url.pathname.endsWith(f.replace('./', '/')))) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req)));
    return;
  }
  if (req.headers.get('accept')?.includes('application/json')) {
    e.respondWith(networkFirst(req, API_TIMEOUT).then((r) => r || new Response('{}', { headers: { 'Content-Type': 'application/json' } })));
    return;
  }
  if (req.destination === 'image') {
    e.respondWith(caches.open(RUNTIME).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((res) => { if (res.ok) { c.put(req, res.clone()); trim(RUNTIME, RUNTIME_MAX); } return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
