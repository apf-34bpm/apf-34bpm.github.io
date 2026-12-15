/* Passar o plantão por QR code: sem internet e sem servidor.
   Estado compactado + criptografado (AES-GCM, chave derivada de PIN de 6 dígitos via PBKDF2) e dividido em QR codes animados. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$;
  var TAM = 500, PREFIXO = 'BIZU1';

  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function deb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function stream(u8, Tipo) {
    if (!window[Tipo]) return Promise.resolve(u8);
    var cs = new window[Tipo]('deflate-raw');
    return new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function chave(pin, sal) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 210000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  A.cifrarEstado = function (pin) {
    var sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    var dados = { estado: A.estado, unidade: A.unidade };
    var comp = typeof CompressionStream !== 'undefined' ? 1 : 0;
    return stream(new TextEncoder().encode(JSON.stringify(dados)), 'CompressionStream').then(function (z) {
      return chave(pin, sal).then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, z); });
    }).then(function (c) {
      var out = new Uint8Array(1 + 16 + 12 + c.byteLength); out[0] = comp; out.set(sal, 1); out.set(iv, 17); out.set(new Uint8Array(c), 29);
      return b64(out);
    });
  };
  A.decifrarEstado = function (txt, pin) {
    var u = deb64(txt), comp = u[0], sal = u.slice(1, 17), iv = u.slice(17, 29), c = u.slice(29);
    return chave(pin, sal).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, k, c); })
      .then(function (z) { return comp ? stream(new Uint8Array(z), 'DecompressionStream') : new Uint8Array(z); })
      .then(function (u8) { return JSON.parse(new TextDecoder().decode(u8)); });
  };

  function desenharQR(canvas, texto) {
    var q = window.qrcode(0, 'L'); q.addData(texto); q.make();
    var n = q.getModuleCount(), esc = Math.max(3, Math.floor(320 / (n + 8))), lado = (n + 8) * esc, ctx = canvas.getContext('2d');
    canvas.width = canvas.height = lado; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lado, lado); ctx.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect((c + 4) * esc, (r + 4) * esc, esc, esc);
  }
  function carregar(src) {
    return new Promise(function (ok, falha) {
      if ((src.indexOf('qrcode') >= 0 && window.qrcode) || (src.indexOf('jsQR') >= 0 && window.jsQR)) return ok();
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = falha; document.head.appendChild(s);
    });
  }

  A.abrirQR = function () {
    A.abrirJanela('<h2>📲 Passar o plantão por QR code</h2><p class="muted">Transfere este procedimento para o aparelho de outro militar, <b>sem internet</b>. Os dados vão criptografados com um PIN de 6 dígitos que você fala pessoalmente. <b>Não fotografe nem compartilhe os QR codes.</b></p>' +
      '<div class="acoes-linha"><button class="btn" id="qr-enviar">Enviar deste aparelho</button><button class="btn sec" id="qr-receber">Receber neste aparelho</button></div><div id="qr-area" class="qr-area"></div>');
  };
  function enviar() {
    var pin = String(Math.floor(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    $('#qr-area').innerHTML = '<p>Calculando…</p>';
    Promise.all([carregar('qrcode.js'), A.cifrarEstado(pin)]).then(function (r) {
      var txt = r[1], partes = [], id = Math.random().toString(36).slice(2, 7);
      for (var i = 0; i < txt.length; i += TAM) partes.push(txt.slice(i, i + TAM));
      $('#qr-area').innerHTML = '<p style="font-size:20px">PIN: <b style="letter-spacing:.2em">' + pin + '</b> <small class="muted">(fale para o outro militar)</small></p><canvas id="qr-cv"></canvas><p id="qr-pos" class="muted"></p>';
      var k = 0, cv = $('#qr-cv');
      function passo() { if (!cv.isConnected) return clearInterval(A._qrInt); desenharQR(cv, [PREFIXO, id, k + 1, partes.length, partes[k]].join('|')); $('#qr-pos').textContent = 'Quadro ' + (k + 1) + ' de ' + partes.length + ' (repetindo)'; k = (k + 1) % partes.length; }
      passo(); clearInterval(A._qrInt); A._qrInt = setInterval(passo, 450);
      A._aoFecharJanela = function () { clearInterval(A._qrInt); };
    }).catch(function (e) { $('#qr-area').innerHTML = '<p class="val erro">Falhou: ' + A.esc(e.message) + '</p>'; });
  }
  function receber() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { A.toast('Câmera indisponível neste navegador.'); return; }
    $('#qr-area').innerHTML = '<video id="qr-vid" playsinline muted width="320"></video><p id="qr-st" class="muted">Aponte a câmera para os QR codes do outro aparelho…</p>';
    var partes = {}, total = 0, idLote = null, vid = $('#qr-vid'), cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true }), fluxo = null, ativo = true;
    function parar() { ativo = false; if (fluxo) fluxo.getTracks().forEach(function (t) { t.stop(); }); }
    A._aoFecharJanela = parar;
    carregar('jsQR.js').then(function () { return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }).then(function (s) {
      fluxo = s; vid.srcObject = s; vid.play(); requestAnimationFrame(ler);
    }).catch(function (e) { $('#qr-st').textContent = 'Sem acesso à câmera: ' + e.message; });
    function ler() {
      if (!ativo) return;
      if (vid.readyState >= 2) {
        cv.width = vid.videoWidth; cv.height = vid.videoHeight; ctx.drawImage(vid, 0, 0);
        var res = window.jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
        if (res && res.data.indexOf(PREFIXO + '|') === 0) {
          var p = res.data.split('|');
          if (idLote && p[1] !== idLote) { partes = {}; }
          idLote = p[1]; total = +p[3]; partes[+p[2]] = p.slice(4).join('|');
          var n = Object.keys(partes).length;
          $('#qr-st').textContent = 'Recebidos ' + n + ' de ' + total + ' quadros…';
          if (n === total) { parar(); finalizar(); return; }
        }
      }
      requestAnimationFrame(ler);
    }
    function finalizar() {
      var txt = ''; for (var i = 1; i <= total; i++) txt += partes[i];
      A.perguntarTexto('Todos os quadros recebidos. Digite o PIN de 6 dígitos informado pelo outro militar:', function (pin) {
      if (!pin) return;
      A.decifrarEstado(txt, pin.trim()).then(function (d) {
        if (!A.PROCS[d.estado.proc]) return;
        A.confirmar((A.PROCS[d.estado.proc] || {}).sigla + ' recebido (' + (d.estado.dados.portaria || d.estado.dados.numero || d.estado.dados.reds || '—') + '). Substituir os dados deste procedimento neste aparelho?', function () {
        A.estado = Object.assign(A.novoEstado(d.estado.proc), d.estado); A.salvar();
        if (d.unidade) { A.unidade = d.unidade; A.salvarUnidade(); }
        A.fecharJanela(); A.entrarProc(d.estado.proc); A.toast('Procedimento recebido com sucesso.');
        });
      }).catch(function () { A.toast('PIN incorreto ou dados corrompidos. Tente de novo.', 6000); $('#qr-st').textContent = 'Falhou. Clique em "Receber" para tentar novamente.'; });
      });
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'qr-enviar') enviar();
    if (b.id === 'qr-receber') receber();
  });
})();
