/* Abrir no Word (download do .docx) ou no Google Docs (envio ao Drive do PRÓPRIO usuário, escopo drive.file). */
(function () {
  'use strict';
  var A = window.APF;
  var ESCOPO = 'https://www.googleapis.com/auth/drive.file';
  var token = null, tokenExp = 0;

  function clientId() { return (window.APF_CONFIG && window.APF_CONFIG.GOOGLE_CLIENT_ID) || A.pref.google_client_id || ''; }

  A.abrirNoWord = function (id) {
    A.baixarPeca(id, true);
    A.toast('Arquivo .docx baixado. Abra-o no Word (ou no app Word do celular).', 5000);
  };

  function carregarGIS() {
    return new Promise(function (ok, falha) {
      if (window.google && window.google.accounts && window.google.accounts.oauth2) return ok();
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = ok; s.onerror = function () { falha(new Error('Sem conexão com o Google.')); }; document.head.appendChild(s);
    });
  }
  function obterToken() {
    if (token && Date.now() < tokenExp - 60e3) return Promise.resolve(token);
    return carregarGIS().then(function () {
      return new Promise(function (ok, falha) {
        var cli = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId(), scope: ESCOPO,
          callback: function (r) { if (r.error) return falha(new Error(r.error)); token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000; ok(token); },
          error_callback: function (e) { falha(new Error(e && e.message || 'Login cancelado.')); }
        });
        cli.requestAccessToken({ prompt: '' });
      });
    });
  }
  A.sairGoogle = function () {
    if (token && window.google && window.google.accounts) window.google.accounts.oauth2.revoke(token, function () {});
    token = null; tokenExp = 0; A.toast('Conta Google desconectada deste site.');
  };
  function api(url, opts) {
    opts = opts || {}; opts.headers = Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {});
    return fetch(url, opts).then(function (r) { if (!r.ok) throw new Error('Google Drive respondeu ' + r.status); return r.json(); });
  }
  function pasta() {
    var d = A.estado.dados, nome = A.proc().sigla + ' – ' + (d.portaria || d.numero || d.reds || 'sem número');
    var q = encodeURIComponent("mimeType='application/vnd.google-apps.folder' and name='" + nome.replace(/'/g, "\\'") + "' and trashed=false");
    return api('https://www.googleapis.com/drive/v3/files?q=' + q + '&fields=files(id)&spaces=drive').then(function (r) {
      if (r.files && r.files.length) return r.files[0].id;
      return api('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nome, mimeType: 'application/vnd.google-apps.folder' }) }).then(function (f) { return f.id; });
    });
  }
  function enviar(id, pastaId) {
    var meta = { name: A.nomeArquivo(id).replace(/\.docx$/, ''), mimeType: 'application/vnd.google-apps.document', parents: [pastaId] };
    var fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
    fd.append('file', new Blob([A.gerarDocx(id, { incluirOrientacao: A.pref.incluir_orientacoes })], { type: A.MIME_DOCX }));
    return api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', { method: 'POST', body: fd });
  }

  A.abrirNoGoogleDocs = function (ids) {
    if (!navigator.onLine) { A.toast('Sem internet: o Google Docs precisa de conexão.'); return; }
    if (!clientId()) { semConfiguracao(ids); return; }
    var janela = ids.length === 1 ? window.open('about:blank', '_blank') : null;
    A.toast('Enviando ao seu Google Drive…');
    obterToken().then(pasta).then(function (p) {
      return ids.reduce(function (prom, id) { return prom.then(function (acc) { return enviar(id, p).then(function (f) { acc.push(f); return acc; }); }); }, Promise.resolve([]));
    }).then(function (arqs) {
      var link = arqs.length === 1 ? 'https://docs.google.com/document/d/' + arqs[0].id + '/edit' : 'https://drive.google.com/drive/my-drive';
      if (janela) janela.location = link; else window.open(link, '_blank', 'noopener');
      A.toast(arqs.length + ' peça(s) no seu Google Drive (pasta privada). Fonte Rawline pode virar Arial no Docs.', 7000);
    }).catch(function (e) { if (janela) janela.close(); A.toast('Google Docs: ' + e.message, 7000); });
  };
  function semConfiguracao(ids) {
    ids.forEach(function (id) { A.baixarPeca(id, true); });
    A.abrirJanela('<h2>Abrir no Google Docs</h2><p>O envio automático ao Drive ainda não foi configurado neste site (falta o <i>Client ID</i> do Google, ver README).</p>' +
      '<p><b>Faça assim (30 segundos):</b></p><ol><li>O arquivo .docx já foi baixado.</li><li>Abra o <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener">Google Drive</a> e arraste o arquivo para lá.</li>' +
      '<li>Clique com o botão direito no arquivo › <b>Abrir com › Documentos Google</b>.</li></ol><p class="muted">No celular: abra o arquivo baixado e escolha "Documentos Google".</p>');
  }
  A.abrirPreferido = function (id) {
    var m = A.pref.abrir_em;
    if (m === 'word') return A.abrirNoWord(id);
    if (m === 'gdocs') return A.abrirNoGoogleDocs([id]);
    A.abrirJanela('<h2>Abrir peça</h2><p>Onde você quer abrir <b>' + A.esc(A.modelo(id).titulo) + '</b>?</p><div class="acoes-linha">' +
      '<button class="btn" data-abrir-em="word" data-id="' + id + '">Word (.docx)</button><button class="btn" data-abrir-em="gdocs" data-id="' + id + '">Google Docs</button></div>' +
      '<label class="chk"><input type="checkbox" id="lembrar-abrir"> lembrar minha escolha</label>');
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-abrir-em]'); if (!b) return;
    if ($lembrar()) { A.pref.abrir_em = b.dataset.abrirEm; A.salvarPref(); }
    A.fecharJanela();
    if (b.dataset.abrirEm === 'word') A.abrirNoWord(b.dataset.id); else A.abrirNoGoogleDocs([b.dataset.id]);
  });
  function $lembrar() { var c = document.getElementById('lembrar-abrir'); return c && c.checked; }
})();
