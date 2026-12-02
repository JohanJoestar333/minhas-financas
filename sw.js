/* Minhas Finanças · Service worker: guarda o app inteiro (com as bibliotecas em vendor/) para funcionar offline.
   Ao publicar uma versão nova, aumente VERSION para os aparelhos atualizarem. */
const VERSION = 'v7';
const CACHE = `financas-${VERSION}`;
const APP = [
  './', 'index.html', 'manifest.webmanifest', 'css/styles.css',
  'js/config.js', 'js/core.js', 'js/pdf.js', 'js/dashboard.js', 'js/charts.js', 'js/details.js', 'js/settings.js',
  'js/demo.js', 'js/events.js', 'js/storage.js', 'js/import.js', 'js/features.js', 'js/email.js', 'js/pwa.js', 'js/main.js',
  'vendor/chart.umd.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png',
];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP))));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('financas-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

// Só arquivos do próprio app passam pelo cache. Chamadas ao Gmail/Google vão direto à rede e nunca são guardadas.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await c.match('index.html') : undefined);
    const fresh = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => undefined);
    if (hit) { e.waitUntil(fresh); return hit; }
    return (await fresh) || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
