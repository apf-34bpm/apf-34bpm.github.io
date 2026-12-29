/* Service worker: guarda SOMENTE os arquivos do site para funcionar sem internet. Os dados do turno ficam no navegador (localStorage) e nunca passam por aqui. */
var CACHE = 'turno34-v3';
var ARQUIVOS = ['./', 'index.html', 'turno.css', 'territorio.js', 'geo.js', 'escala.js', 'app.js', 'rel.js', 'ui.js', 'forms.js', 'manifest.webmanifest',
  '../pdf.min.js', '../pdf.worker.min.js', '../ferramentas.js', '../base34.js', '../ferramentas.css', '../brasao_34bpm.png', '../favicon.png', '../icon-192.png', '../icon-512.png', 'app-icon-192.png', 'app-icon-512.png', 'apple-touch-icon.png',
  '../fonts/rawline-latin-400-normal.woff2', '../fonts/rawline-latin-600-normal.woff2', '../fonts/rawline-latin-700-normal.woff2', '../fonts/rawline-latin-800-normal.woff2', '../fonts/teko-latin-600-normal.woff2', '../fonts/teko-latin-700-normal.woff2'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS.map(function (a) { return new Request(a, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('turno34-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(CACHE).then(function (x) { x.put(e.request, c); }); } return r; }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
self.addEventListener('notificationclick', function (e) { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (cs) { if (cs.length) return cs[0].focus(); return self.clients.openWindow('./'); })); });
