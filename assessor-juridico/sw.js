/* Assessor Jurídico: funciona sem internet depois de aberto (rede primeiro; cópia guardada quando cair) */
var CACHE = 'assessor34-v1';
var BASE = ['./', 'index.html', 'manifest.webmanifest', 'app-icon-192.png', 'escudo.png', '../ferramentas.js', '../ferramentas.css', '../tema34.css', '../base34.js', '../fonts/rawline-latin-400-normal.woff2', '../fonts/rawline-latin-700-normal.woff2', '../fonts/teko-latin-700-normal.woff2', 'app.js', 'busca.js', 'prompt.js', '../releases/ia-site.js', 'base/leis.json', 'base/jurisprudencia.json'];
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(BASE.map(function (u) { return c.add(u).catch(function () {}); })); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('assessor34-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(function (resp) { if (resp.ok && !/\.mp4$/.test(r.url)) { var cp = resp.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); } return resp; })
    .catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match('./'); }); }));
});
