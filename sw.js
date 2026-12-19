// Bump VERSION whenever files change so phones pick up the update.
var VERSION = 'v11';
var CACHE = 'molitvoslov-' + VERSION;
var FILES = [
  './', 'index.html', 'style.css', 'app.js', 'calendar.js', 'liturgics.js', 'audio.js', 'prayers.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'fonts/pt-serif-cyrillic-400-normal.woff2', 'fonts/pt-serif-cyrillic-400-italic.woff2',
  'fonts/pt-serif-cyrillic-700-normal.woff2', 'fonts/pt-serif-cyrillic-700-italic.woff2'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Network first (so updates arrive when online), cache fallback (works offline).
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  if (e.request.headers.has('range') || new URL(e.request.url).pathname.indexOf('/audio/') >= 0) return; // audio is stored by the app itself
  e.respondWith(
    fetch(e.request).then(function (r) {
      if (r.ok && new URL(e.request.url).origin === location.origin) {
        var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return r;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); });
    })
  );
});
