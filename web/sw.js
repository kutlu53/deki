/* DeKi service worker: uygulama kabuğunu önbelleğe alır, çevrimdışı açılışı sağlar.
   /api/chat asla önbelleğe alınmaz. /api/content ağ öncelikli, ağ yoksa önbellekten. */
var VERSION = 'deki-v4';
var SHELL = [
  './', 'index.html', 'sohbet.html', 'haklar.html', 'yardim.html',
  'styles.css', 'puppet.js', 'config.js', 'common.js', 'home.js', 'chat.js', 'rights.js', 'help.js',
  'manifest.webmanifest', 'icons/icon.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.pathname.endsWith('/api/chat')) return;

  if (url.pathname.endsWith('/api/content')) {
    e.respondWith(fetch(e.request).then(function (r) {
      var copy = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); return r;
    }).catch(function () { return caches.match(e.request); }));
    return;
  }

  if (url.origin === location.origin) {
    // Sayfalar ve betikler: ağ öncelikli (güncel kalsın), ağ yoksa önbellek.
    var key = url.pathname.replace(/\?.*$/, '');
    e.respondWith(fetch(e.request).then(function (r) {
      if (r.ok) { var copy = r.clone(); caches.open(VERSION).then(function (c) { c.put(key, copy); }); }
      return r;
    }).catch(function () { return caches.match(key).then(function (hit) { return hit || caches.match('index.html'); }); }));
  }
});
