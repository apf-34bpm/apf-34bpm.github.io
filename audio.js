/* Oitivas em áudio: gravar pelo site, enviar áudio pronto e transcrever (no aparelho, Gemini com chave própria ou copiar e colar).
   Os áudios ficam SÓ na memória desta aba (não são salvos nem enviados ao site). Baixe-os para juntar aos autos. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;
  var audios = {};   // chave da pessoa -> { blob, nome, url, texto }
  var gravador = null, gravChave = null, pedacos = [], inicio = 0, pausadoEm = 0, acumulado = 0, timer = null;
  var MODELOS_VOZ = { base: 'onnx-community/whisper-base', small: 'onnx-community/whisper-small' };

  A.pref.transcricao = A.pref.transcricao || 'local';
  A.pref.modelo_voz = A.pref.modelo_voz || 'base';

  // ---------------------------------------------------------- pessoas da oitiva (na ordem legal)
  function pessoas() {
    var c = A.contexto(), d = A.estado.dados, out = [];
    out.push({ k: 'condutor', rot: 'Condutor', nome: c.condutor_posto_nome, cab: /OITIVA DO CONDUTOR/ });
    if (c.ofendido_presente) out.push({ k: 'ofendido', rot: 'Ofendido', nome: c.ofendido, cab: /INQUIRIÇÃO DO OFENDIDO/ });
    c.testemunhas.forEach(function (t, i) { out.push({ k: 't' + i, rot: t.ordinal.charAt(0) + t.ordinal.slice(1).toLowerCase() + ' testemunha', nome: t.nome, cab: new RegExp('INQUIRIÇÃO DA ' + t.ordinal + ' TESTEMUNHA') }); });
    if (!c.testemunhas.length) out.push({ k: 't0', rot: 'Testemunha', nome: '', cab: /INQUIRIÇÃO DA .* TESTEMUNHA/ });
    out.push({ k: 'conduzido', rot: 'Conduzido (interrogatório)', nome: c.conduzido_posto_nome, cab: /INTERROGATÓRIO DO CONDUZIDO/ });
    void d; return out;
  }

  // ---------------------------------------------------------- janela
  A.abrirAudios = function () {
    var modo = A.pref.transcricao;
    A.abrirJanela('<h2>🎙 Oitivas em áudio</h2>' +
      '<p class="val atencao">⚠️ Antes de gravar, <b>cientifique o depoente</b> de que a inquirição será gravada. O áudio fica só nesta aba: <b>baixe-o</b> se for juntá-lo aos autos. Confirme com o NJD a orientação da Unidade sobre gravação.</p>' +
      '<label>Transcrição<select id="au-modo"><option value="local">No aparelho (privado, grátis; mais lento; 1º uso baixa ~80 MB)</option>' +
      '<option value="gemini">Gemini com minha chave gratuita (rápido; o áudio vai ao Google)</option><option value="copiar">Copiar e colar (eu envio o áudio na IA gratuita)</option></select></label>' +
      '<label id="au-mod-l">Modelo de voz no aparelho<select id="au-modelo"><option value="base">Básico (~80 MB, mais rápido)</option><option value="small">Preciso (~250 MB, mais lento; melhor no computador)</option></select></label>' +
      '<div id="au-lista"></div><p class="muted">Ordem legal: condutor → ofendido → testemunhas → conduzido. Ao inserir, o texto entra no termo da pessoa no Auto de Prisão em Flagrante (peça 04), no lugar do trecho amarelo "descrever o que for relatado".</p>');
    $('#au-modo').value = modo;
    $('#au-modelo').value = A.pref.modelo_voz;
    $('#au-mod-l').hidden = modo !== 'local';
    $('#au-modo').onchange = function () { A.pref.transcricao = this.value; A.salvarPref(); $('#au-mod-l').hidden = this.value !== 'local'; };
    $('#au-modelo').onchange = function () { A.pref.modelo_voz = this.value; A.salvarPref(); };
    A._aoFecharJanela = function () { if (gravador && gravador.state !== 'inactive') { gravador.stop(); A.toast('Gravação encerrada ao fechar a janela. O áudio foi guardado.'); } };
    lista();
  };
  function lista() {
    var el = $('#au-lista'); if (!el) return;
    el.innerHTML = pessoas().map(function (p) {
      var a = audios[p.k] || {}, grav = gravChave === p.k;
      return '<div class="diff-par" data-pessoa="' + p.k + '"><b>' + esc(p.rot) + '</b> <span class="muted">' + esc(p.nome || '(nome não informado)') + '</span>' +
        '<div class="acoes-linha">' +
        (grav ? '<button class="btn perigo mini" data-au="parar">■ Parar</button><button class="btn sec mini" data-au="pausar">' + (gravador && gravador.state === 'paused' ? '▶ Continuar' : '❚❚ Pausar') + '</button><b id="au-tempo">00:00</b>'
          : '<button class="btn mini" data-au="gravar"' + (gravChave ? ' disabled' : '') + '>● Gravar</button><label class="btn sec mini">📤 Enviar áudio<input type="file" accept="audio/*,video/mp4,.m4a,.mp3,.ogg,.opus,.wav,.webm" data-au-arq hidden></label>') +
        (a.url ? '<audio controls src="' + a.url + '" style="height:32px;max-width:100%"></audio><button class="btn sec mini" data-au="baixar">⬇ Baixar</button><button class="btn mini" data-au="transcrever">📝 Transcrever</button>' : '') +
        '</div><div class="au-status muted"></div>' +
        (a.texto != null ? '<textarea rows="6" data-au-txt>' + esc(a.texto) + '</textarea><div class="acoes-linha"><button class="btn mini" data-au="inserir">Inserir no termo</button>' +
          (A.pref.ia !== 'off' ? '<button class="btn sec mini" data-au="organizar">Organizar com IA ("respondeu que…")</button>' : '') + '</div>' : '') +
        '</div>';
    }).join('');
  }
  function status(k, msg) { var el = $('[data-pessoa="' + k + '"] .au-status'); if (el) el.textContent = msg; }
  function guardar(k, blob, nome) {
    if (audios[k] && audios[k].url) URL.revokeObjectURL(audios[k].url);
    audios[k] = { blob: blob, nome: nome, url: URL.createObjectURL(blob), texto: audios[k] ? audios[k].texto : null };
    lista();
  }

  // ---------------------------------------------------------- gravação
  function tipoGravacao() {
    var ts = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < ts.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported(ts[i])) return ts[i];
    return '';
  }
  function gravar(k) {
    if (!navigator.mediaDevices || !window.MediaRecorder) { A.toast('Este navegador não permite gravar áudio.'); return; }
    if (!window.confirm('O depoente foi cientificado de que a inquirição será gravada?')) return;
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (s) {
      var tipo = tipoGravacao(); pedacos = []; gravChave = k; acumulado = 0; inicio = Date.now();
      gravador = new MediaRecorder(s, tipo ? { mimeType: tipo, audioBitsPerSecond: 32000 } : undefined);
      gravador.ondataavailable = function (e) { if (e.data.size) pedacos.push(e.data); };
      gravador.onstop = function () {
        s.getTracks().forEach(function (t) { t.stop(); }); clearInterval(timer);
        var mime = gravador.mimeType || 'audio/webm', ext = /mp4/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm';
        var nome = 'Oitiva ' + k + ' - Portaria ' + String(A.estado.dados.portaria || 'sem-numero').replace(/[^0-9A-Za-z.-]+/g, '-') + ' - ' + new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-') + '.' + ext;
        var kk = gravChave; gravChave = null; gravador = null;
        guardar(kk, new Blob(pedacos, { type: mime }), nome);
        A.toast('Gravação concluída. Baixe o áudio se for juntá-lo aos autos.', 5000);
      };
      gravador.start(1000); lista();
      timer = setInterval(function () {
        var t = acumulado + (gravador && gravador.state === 'recording' ? Date.now() - inicio : 0), el = $('#au-tempo');
        if (el) el.textContent = String(Math.floor(t / 60000)).padStart(2, '0') + ':' + String(Math.floor(t / 1000) % 60).padStart(2, '0');
      }, 500);
    }).catch(function (e) { A.toast('Sem acesso ao microfone: ' + e.message, 6000); });
  }
  function pausar() {
    if (!gravador) return;
    if (gravador.state === 'recording') { gravador.pause(); acumulado += Date.now() - inicio; }
    else if (gravador.state === 'paused') { gravador.resume(); inicio = Date.now(); }
    lista();
  }

  // ---------------------------------------------------------- transcrição
  function decodificar16k(blob) {
    return blob.arrayBuffer().then(function (buf) {
      var Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx();
      return ctx.decodeAudioData(buf).then(function (ab) {
        ctx.close();
        var off = new OfflineAudioContext(1, Math.ceil(ab.duration * 16000), 16000), src = off.createBufferSource();
        src.buffer = ab; src.connect(off.destination); src.start();
        return off.startRendering().then(function (r) { return r.getChannelData(0); });
      });
    });
  }
  var worker = null;
  function transcreverLocal(k) {
    status(k, 'Preparando o áudio…');
    return decodificar16k(audios[k].blob).then(function (pcm) {
      return new Promise(function (ok, falha) {
        if (!worker) worker = new Worker('transcrever-worker.js', { type: 'module' });
        worker.onmessage = function (e) {
          var m = e.data;
          if (m.tipo === 'status') status(k, m.msg);
          if (m.tipo === 'progresso') status(k, 'Baixando modelo de voz (só no 1º uso): ' + m.pct + '% – ' + m.arquivo);
          if (m.tipo === 'fim') ok(m.texto);
          if (m.tipo === 'erro') falha(new Error(m.msg));
        };
        worker.onerror = function (e) { falha(new Error(e.message || 'Falha no transcritor local.')); };
        worker.postMessage({ tipo: 'transcrever', audio: pcm, modelo: MODELOS_VOZ[A.pref.modelo_voz] || MODELOS_VOZ.base,
          hostModelos: (window.APF_CONFIG && window.APF_CONFIG.HOST_MODELOS_VOZ) || '' }, [pcm.buffer]);
      });
    });
  }
  var PROMPT_TRANSCRICAO = 'Transcreva fielmente, em português do Brasil, o áudio desta inquirição policial militar. Não resuma, não interprete e não acrescente nada. ' +
    'Identifique as falas como "PERGUNTA:" (autoridade) e "RESPOSTA:" (depoente) quando for possível distinguir. Marque trechos inaudíveis como [inaudível]. Devolva somente o texto transcrito.';
  function b64(blob) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.readAsDataURL(blob); }); }
  function transcreverGemini(k) {
    var chave = A.chaveIA(), a = audios[k];
    if (!chave) return Promise.reject(new Error('Informe sua chave gratuita do Gemini em ⚙️ Configurações.'));
    if (a.blob.size > 18 * 1024 * 1024) return Promise.reject(new Error('Áudio grande demais para envio direto (máx. ~18 MB). Use a transcrição no aparelho.'));
    if (!A.pref.ia_termo && !window.confirm('O áudio será enviado ao Google (Gemini) com a SUA chave. Planos gratuitos podem usar o conteúdo para treinar modelos. Continuar?')) return Promise.reject(new Error('Cancelado.'));
    status(k, 'Enviando ao Gemini…');
    return b64(a.blob).then(function (dados) {
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(A.pref.gemini_modelo || 'gemini-flash-latest') + ':generateContent', {
        method: 'POST', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: PROMPT_TRANSCRICAO }, { inlineData: { mimeType: (a.blob.type || 'audio/webm').split(';')[0], data: dados } }] }], generationConfig: { temperature: 0 } })
      });
    }).then(function (r) {
      if (r.status === 429) throw new Error('Limite gratuito do Gemini atingido. Use a transcrição no aparelho.');
      if (!r.ok) throw new Error('Gemini respondeu ' + r.status + '.');
      return r.json();
    }).then(function (j) { return j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('').trim(); });
  }
  function transcreverCopiar(k) {
    var a = audios[k];
    navigator.clipboard && navigator.clipboard.writeText(PROMPT_TRANSCRICAO);
    A.baixarArquivo(a.nome, a.blob, a.blob.type);
    a.texto = ''; lista();
    status(k, 'Comando copiado e áudio baixado. Abra o Gemini ou o ChatGPT, anexe o áudio, cole o comando e traga a transcrição para a caixa abaixo.');
    return Promise.resolve(null);
  }
  function transcrever(k) {
    var m = A.pref.transcricao, f = m === 'gemini' ? transcreverGemini : m === 'copiar' ? transcreverCopiar : transcreverLocal;
    var btn = $('[data-pessoa="' + k + '"] [data-au="transcrever"]'); if (btn) btn.disabled = true;
    f(k).then(function (t) {
      if (t === null) return;
      audios[k].texto = t; lista(); status(k, 'Transcrição pronta. Revise antes de inserir.');
    }).catch(function (e) {
      if (btn) btn.disabled = false;
      var msg = e.message;
      if (m === 'local' && /fetch|network|Failed|404|load/i.test(msg)) msg = 'Não consegui baixar o modelo de voz (precisa de internet no 1º uso). Detalhe: ' + msg;
      status(k, '⚠️ ' + msg);
    });
  }

  // ---------------------------------------------------------- inserir no termo (peça 04)
  A.inserirNoTermo = function (k, texto) {
    var p = pessoas().filter(function (x) { return x.k === k; })[0]; if (!p) return false;
    var pars = A.paragrafosDa('04').map(function (x) { return JSON.parse(JSON.stringify(x)); });
    var ini = -1;
    for (var i = 0; i < pars.length; i++) if (p.cab.test(A.textoPar(pars[i]))) { ini = i; break; }
    if (ini < 0) { A.toast('Não encontrei o termo dessa pessoa na peça 04. Confira os dados (ofendido/testemunhas).'); return false; }
    for (var j = ini + 1; j < pars.length; j++) {
      var txt = A.textoPar(pars[j]);
      if (/^(\d+\.\s*)?(INQUIRIÇÃO|INTERROGATÓRIO|OITIVA)/.test(txt.trim())) break;
      for (var s = 0; s < pars[j].s.length; s++) {
        var seg = pars[j].s[s];
        if (seg.hl && /^descrever o que for (relatado|dito)/.test(seg.t)) {
          pars[j].s[s] = { t: texto, b: false, hl: false };
          A.salvarPeca('04', pars, 'transcrição ' + k);
          return true;
        }
      }
    }
    A.toast('O trecho "descrever o que for relatado" desse termo já foi preenchido. Use a pré-visualização para editar.', 6000);
    return false;
  };
  function organizar(k, texto) {
    A.fecharJanela();
    A.abrirPrevia('04');
    $('#ia-pedido').value = 'No termo de "' + pessoas().filter(function (x) { return x.k === k; })[0].rot + '", substitua o trecho ⟦descrever o que for relatado…⟧ pela versão organizada da transcrição abaixo, no formato de termo ("respondeu que…"; "que…"), em terceira pessoa, SEM acrescentar fatos e sem omitir informações relevantes. TRANSCRIÇÃO: ' + texto;
    A.toast('Pedido pronto na caixa da IA. Clique em "' + (A.pref.ia === 'copiar' ? 'Preparar comando' : 'Aplicar com IA') + '".', 6000);
  }

  // ---------------------------------------------------------- eventos
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-au]'); if (!b) { if (e.target.closest('#abrir-audios, [data-abrir-audios]')) A.abrirAudios(); return; }
    var k = b.closest('[data-pessoa]').dataset.pessoa, a = audios[k];
    switch (b.dataset.au) {
      case 'gravar': gravar(k); break;
      case 'parar': if (gravador) gravador.stop(); break;
      case 'pausar': pausar(); break;
      case 'baixar': A.baixarArquivo(a.nome, a.blob, a.blob.type); break;
      case 'transcrever': transcrever(k); break;
      case 'inserir': {
        var t = $('[data-pessoa="' + k + '"] [data-au-txt]').value.trim(); if (!t) return;
        a.texto = t; if (A.inserirNoTermo(k, t)) { A.toast('Transcrição inserida no termo. Revise na pré-visualização da peça 04.', 5000); }
        break;
      }
      case 'organizar': { var t2 = $('[data-pessoa="' + k + '"] [data-au-txt]').value.trim(); if (t2) organizar(k, t2); break; }
    }
  });
  document.addEventListener('input', function (e) { var t = e.target.closest('[data-au-txt]'); if (t) audios[t.closest('[data-pessoa]').dataset.pessoa].texto = t.value; });
  document.addEventListener('change', function (e) {
    var inp = e.target.closest('[data-au-arq]'); if (!inp || !inp.files[0]) return;
    var k = inp.closest('[data-pessoa]').dataset.pessoa, f = inp.files[0];
    guardar(k, f, f.name); A.toast('Áudio carregado: ' + f.name);
  });
  window.addEventListener('beforeunload', function (e) { if (gravador || Object.keys(audios).length) { e.preventDefault(); e.returnValue = ''; } });
})();
