/* Service worker: guarda SOMENTE os arquivos do site para funcionar sem internet.
   Nunca guarda dados dos procedimentos nem peças geradas (elas são criadas na memória do navegador). */
var CACHE = 'bizu34-v42';
var ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'estilo.css', 'bizu.css', 'ferramentas.css', 'tema34.css', 'ferramentas.js',
  'fonts/rawline-latin-400-normal.woff2', 'fonts/rawline-latin-600-normal.woff2', 'fonts/rawline-latin-700-normal.woff2', 'fonts/rawline-latin-800-normal.woff2', 'fonts/rawline-latin-900-normal.woff2', 'fonts/teko-latin-600-normal.woff2', 'fonts/teko-latin-700-normal.woff2',
<<<<<<< Updated upstream
  'config.js', 'unidades.js', 'folha.js', 'fundamentos.js', 'core.js',
  'procedimentos/disciplinar.js', 'procedimentos/pav.js', 'procedimentos/li_ipm.js', 'procedimentos/anexos.js', 'procedimentos/fase2.js', 'procedimentos/fase3.js', 'procedimentos/complementos.js', 'folhear.js',
=======
  'config.js', 'unidades.js', 'folha.js', 'capa_rip.js', 'fundamentos.js', 'core.js',
  'procedimentos/disciplinar.js', 'procedimentos/pav.js', 'procedimentos/li_ipm.js', 'procedimentos/anexos.js', 'procedimentos/fase2.js',
>>>>>>> Stashed changes
  'docx.js', 'ia.js', 'previa.js', 'recursos.js', 'importar.js', 'extras.js', 'certidoes.js', 'pdf-lib.min.js', 'qr.js', 'audio.js', 'transcrever-worker.js', 'google.js', 'assistente.js', 'duvidas.js', 'mappa.js', 'app.js',
  'pizzip.min.js', 'qrcode.js', 'jsQR.js', 'pdf.min.js', 'pdf.worker.min.js',
  'brasao_34bpm.png', 'escudo_folha.png', 'icon-192.png', 'icon-512.png', 'favicon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS.map(function (a) { return new Request(a, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('bizu34-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // IA, Google: nunca passam pelo cache
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r.ok && (ARQUIVOS.some(function (a) { return u.pathname.endsWith('/' + a.replace('./', '')) || (a === './' && u.pathname.endsWith('/')); }))) {
      var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
    }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (cs) { if (cs.length) return cs[0].focus(); return self.clients.openWindow('./'); }));
});
