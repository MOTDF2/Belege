/* Service Worker: index.html/manifest network-first mit cache: 'no-store', Icons und pdf.js cache-first.
   Bei JEDER Auslieferung CACHE_NAME hochzählen. */
const CACHE_NAME = 'belege-v10';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './pdfjs/pdf.min.js', './pdfjs/pdf.worker.min.js'];

self.addEventListener('install', e => {
  /* Fehlt eine Datei, schlägt die Installation fehl: Der bisherige Service Worker und sein Cache bleiben aktiv.
     Den Fehler deshalb nicht abfangen, sonst löscht activate den alten Cache ohne vollständigen Ersatz. */
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Navigations-Requests lassen sich nicht mit RequestInit kopieren, deshalb per URL holen.
   Safari verweigert umgeleitete Antworten für Navigationen: in eine saubere Response kopieren. */
function freshFetch(url) {
  return fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then(res =>
    res.redirected
      ? res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers }))
      : res
  );
}

function timeout(ms) {
  return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* Icons und pdf.js cache-first: ändern sich nur mit einem neuen CACHE_NAME. */
  if (/\.png$/i.test(url.pathname) || /\/pdfjs\//.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp)); }
        return res;
      }))
    );
    return;
  }

  e.respondWith(
    Promise.race([freshFetch(url.href), timeout(4000)])
      .then(res => {
        if (res && res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp)); }
        return res;
      })
      .catch(() => caches.match(req).then(hit =>
        hit || (req.mode === 'navigate'
          ? caches.match('./index.html').then(r => r || caches.match('./'))
          : Response.error())
      ).then(r => r || Response.error()))
  );
});
