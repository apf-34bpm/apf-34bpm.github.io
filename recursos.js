/* Prazos, linha do tempo, validador, alertas, REDS, ditado, fundamentos e impressão. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;

  // ---------------------------------------------------------- janela genérica
  A.abrirJanela = function (html) { $('#janela-corpo').innerHTML = html; $('#janela').hidden = false; };
  A.fecharJanela = function () { $('#janela').hidden = true; $('#janela-corpo').innerHTML = ''; if (A._aoFecharJanela) { A._aoFecharJanela(); A._aoFecharJanela = null; } };

  // ---------------------------------------------------------- prazos
  A.listaPrazos = function () {
    var v = A.estado.dados.voz_prisao; if (!v) return [];
    var t0 = new Date(v).getTime(), t = A.estado.tipo;
    return [
      { id: 'nota', rot: 'Nota de Culpa ao preso (CPPM art. 247)', h: 24, so: 'R' },
      { id: 'remessa', rot: 'Remessa à AJME / comunicação ao juízo (CPPM art. 251)', h: 24 },
      { id: 'defensoria', rot: 'Cópia à Defensoria, se não houver defensor (ICC 02 art. 33)', h: 24 },
      { id: 'art246', rot: 'Remessa com diligências do art. 246 (máximo)', h: 120 }
    ].filter(function (p) { return !p.so || p.so === t; }).map(function (p) { p.lim = t0 + p.h * 3600e3; return p; });
  };
  A.atualizarPrazos = function () {
    var el = $('#prazos-out'), ps = A.listaPrazos(), agora = Date.now();
    if (!ps.length) { el.innerHTML = '<p class="muted">Informe a data e a hora da <b>voz de prisão</b> para ver os prazos.</p>'; return; }
    el.innerHTML = ps.map(function (p) {
      var resta = p.lim - agora, cls = resta < 0 ? 'venc' : resta < 3 * 3600e3 ? 'alerta' : 'okp';
      var h = Math.floor(Math.abs(resta) / 3600e3), m = Math.floor(Math.abs(resta) % 3600e3 / 60e3);
      return '<div class="prz ' + cls + '"><b>' + esc(p.rot) + '</b><span>até ' + new Date(p.lim).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) +
        '</span><em>' + (resta < 0 ? 'VENCIDO há ' : 'faltam ') + h + 'h' + String(m).padStart(2, '0') + '</em></div>';
    }).join('');
    verificarAlertas(ps, agora);
  };

  // ---------------------------------------------------------- alertas (sem nomes na notificação)
  function verificarAlertas(ps, agora) {
    if (!A.pref.alertas || !('Notification' in window) || Notification.permission !== 'granted') return;
    var al = A.estado.alertas = A.estado.alertas || {}, mudou = false;
    ps.forEach(function (p) {
      [[3, '3h'], [1, '1h'], [0, 'vencimento']].forEach(function (x) {
        var chave = p.id + '-' + x[1] + '-' + p.lim;
        if (!al[chave] && agora >= p.lim - x[0] * 3600e3 && agora < p.lim + 3600e3) {
          al[chave] = 1; mudou = true;
          notificar(x[0] ? 'APF – prazo vence em ' + x[1] : 'APF – prazo VENCIDO', p.rot.replace(/\s*\(.*\)/, ''));
        }
      });
    });
    if (mudou) A.salvar();
  }
  function notificar(titulo, corpo) {
    var o = { body: corpo, icon: 'icon-192.png', tag: 'apf-prazo-' + titulo, requireInteraction: true };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (r) { r.showNotification(titulo, o); }).catch(function () { new Notification(titulo, o); });
    else new Notification(titulo, o);
  }
  A.ativarAlertas = function (on) {
    if (!on) { A.pref.alertas = false; A.salvarPref(); return Promise.resolve(false); }
    if (!('Notification' in window)) { A.toast('Este navegador não permite notificações.'); return Promise.resolve(false); }
    return Notification.requestPermission().then(function (p) {
      A.pref.alertas = p === 'granted'; A.salvarPref();
      A.toast(p === 'granted' ? 'Alertas ativados. Mantenha o site aberto ou instalado (as notificações não mostram nomes).' : 'Permissão de notificação negada.', 6000);
      return A.pref.alertas;
    });
  };

  // ---------------------------------------------------------- linha do tempo
  function dt(iso, hhmm) { if (!iso && !hhmm) return null; var base = iso || A.estado.dados.data; if (!base) return null; return new Date(base.slice(0, 10) + 'T' + (hhmm || (iso && iso.slice(11, 16)) || '00:00')).getTime(); }
  A.eventosTempo = function () {
    var d = A.estado.dados, ev = [];
    function add(rot, t, tipo) { if (t && !isNaN(t)) ev.push({ rot: rot, t: t, tipo: tipo || 'fato' }); }
    add('Fato', dt(d.data_fato, d.hora_fato));
    add('Voz de prisão', d.voz_prisao ? new Date(d.voz_prisao).getTime() : null);
    add('Apresentação', dt(d.data, d.hora_apresentacao));
    add('Início oitivas', dt(d.data, d.hora_oitivas_ini));
    add('Fim oitivas', dt(d.data, d.hora_oitivas_fim));
    add('Despacho', dt(d.data, d.hora_despacho));
    A.listaPrazos().forEach(function (p) { if (p.h === 24 && p.id === 'remessa') add('Prazo 24h', p.lim, 'prazo'); });
    if (ev.length) add('Agora', Date.now(), 'agora');
    return ev;
  };
  A.desenharLinhaTempo = function (alvo) {
    var el = alvo || $('#linha-tempo'), ev = A.eventosTempo();
    if (ev.length < 2) { el.innerHTML = '<p class="muted">Preencha voz de prisão, apresentação e horários das oitivas para ver a linha do tempo.</p>'; return; }
    var ord = ['Fato', 'Voz de prisão', 'Apresentação', 'Início oitivas', 'Fim oitivas', 'Despacho'];
    var fatos = ev.filter(function (e) { return e.tipo === 'fato'; });
    fatos.forEach(function (e, i) { var ant = fatos.slice(0, i).filter(function (x) { return ord.indexOf(x.rot) < ord.indexOf(e.rot); }); e.erro = ant.some(function (x) { return x.t > e.t; }); });
    var min = Math.min.apply(null, ev.map(function (e) { return e.t; })), max = Math.max.apply(null, ev.map(function (e) { return e.t; }));
    var W = 900, X0 = 40, X1 = W - 40, span = Math.max(max - min, 60e3);
    var s = '<svg viewBox="0 0 ' + W + ' 150" role="img" aria-label="Linha do tempo do flagrante"><line x1="' + X0 + '" y1="75" x2="' + X1 + '" y2="75" stroke="#a08b5c" stroke-width="3"/>';
    ev.sort(function (a, b) { return a.t - b.t; }).forEach(function (e, i) {
      var x = X0 + (e.t - min) / span * (X1 - X0), cima = i % 2 === 0, cor = e.erro ? '#b8232a' : e.tipo === 'prazo' ? '#b26a00' : e.tipo === 'agora' ? '#1b1e5c' : '#2b2a2b';
      var hh = new Date(e.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      s += '<circle cx="' + x + '" cy="75" r="7" fill="' + cor + '"/><line x1="' + x + '" y1="' + (cima ? 68 : 82) + '" x2="' + x + '" y2="' + (cima ? 40 : 110) + '" stroke="' + cor + '"/>' +
        '<text x="' + x + '" y="' + (cima ? 22 : 128) + '" text-anchor="middle" font-weight="700" fill="' + cor + '">' + esc(e.rot) + (e.erro ? ' ⚠' : '') + '</text>' +
        '<text x="' + x + '" y="' + (cima ? 36 : 142) + '" text-anchor="middle">' + hh + '</text>';
    });
    el.innerHTML = s + '</svg>';
  };

  // ---------------------------------------------------------- validador
  A.validar = function () {
    var e = A.estado, d = e.dados, u = A.unidade, r = [];
    function erro(msg, alvo) { r.push({ n: 'erro', msg: msg, alvo: alvo }); }
    function aten(msg, alvo) { r.push({ n: 'atencao', msg: msg, alvo: alvo }); }
    [['portaria', 'Número da portaria'], ['reds', 'Número do REDS'], ['data', 'Data da lavratura'], ['voz_prisao', 'Voz de prisão (data e hora)'],
      ['hora_apresentacao', 'Hora da apresentação'], ['fato', 'Síntese do fato'], ['artigos', 'Tipificação (CPM)']].forEach(function (c) {
      if (!String(d[c[1] ? c[0] : c] || '').trim()) erro(c[1] + ' não preenchido.', '[data-campo="' + c[0] + '"]');
    });
    if (!String(u.cmt || '').trim()) erro('Nome do Comandante da Unidade não preenchido (vai nos ofícios).', '[data-uni="cmt"]');
    [['presidente', 'Presidente'], ['escrivao', 'Escrivão'], ['condutor', 'Condutor']].forEach(function (g) {
      var m = d[g[0]] || {};
      if (!m.nome) erro(g[1] + ': nome não preenchido.', '[data-grupo="' + g[0] + '"] [data-k="nome"]');
      else { if (!m.num) aten(g[1] + ': falta o número de polícia.', '[data-grupo="' + g[0] + '"] [data-k="num"]'); if (!m.posto) aten(g[1] + ': falta o posto/graduação.'); }
    });
    var cond = e.conduzidos.filter(function (c) { return c.nome; });
    if (!cond.length) erro('Informe ao menos um conduzido.', '[data-grupo="conduzidos"] [data-k="nome"]');
    cond.forEach(function (c, i) { if (!c.num) aten((i + 1) + 'º conduzido: falta o número de polícia.'); });
    var conduzOficial = cond.some(function (c) { return A.OFICIAIS.indexOf(c.posto) >= 0; });
    var esc_ = (d.escrivao || {}).posto;
    if (conduzOficial && esc_ && ['Cap', '1º Ten', '2º Ten'].indexOf(esc_) < 0) erro('Conduzido é OFICIAL: o escrivão deve ser capitão, 1º ou 2º tenente (CPPM art. 245, § 4º).', '[data-grupo="escrivao"] [data-k="posto"]');
    var test = e.testemunhas.filter(function (t) { return t.nome; });
    if (test.length < 2) aten('Menos de duas testemunhas: na falta, o auto é assinado por duas testemunhas da apresentação do preso (CPPM art. 245, § 2º).');
    // horários
    var voz = d.voz_prisao ? new Date(d.voz_prisao).getTime() : null;
    var ap = dt(d.data, d.hora_apresentacao), oi = dt(d.data, d.hora_oitivas_ini), of = dt(d.data, d.hora_oitivas_fim), de = dt(d.data, d.hora_despacho), fato = dt(d.data_fato, d.hora_fato);
    if (fato && voz && fato > voz) erro('Hora do fato é posterior à voz de prisão.');
    if (voz && ap && ap < voz) erro('Apresentação do preso antes da voz de prisão.', '[data-campo="hora_apresentacao"]');
    if (ap && oi && oi < ap) erro('Oitivas começam antes da apresentação do preso.', '[data-campo="hora_oitivas_ini"]');
    if (oi && of && of < oi) erro('Término das oitivas antes do início.', '[data-campo="hora_oitivas_fim"]');
    if (of && de && de < of) erro('Despacho antes do término das oitivas.', '[data-campo="hora_despacho"]');
    if (voz && Date.now() - voz > 24 * 3600e3) aten('Passaram-se mais de 24h da voz de prisão: confira a remessa à AJME.');
    // peças
    var feitos = A.passos().filter(function (p) { return p.modelo; });
    var vazios = 0, amarelos = 0;
    feitos.forEach(function (p) {
      if (p.fase === 'ipm' || p.fase === 'eventuais') return;
      A.paragrafosDa(p.modelo).forEach(function (par) { par.s.forEach(function (s) { if (s.vazio) vazios++; else if (s.hl || /\[COMPLETAR/.test(s.t)) amarelos++; }); });
    });
    if (vazios) aten(vazios + ' campo(s) sem dado nas peças do roteiro (aparecem como __________).');
    if (amarelos) aten(amarelos + ' trecho(s) em amarelo ainda por redigir nas peças.');
    // nomes em caixa alta (texto livre editado)
    if (A.pref.incluir_orientacoes) aten('As orientações do sistema estão sendo incluídas nos .docx: apague-as antes de imprimir.');
    if (e.tipo === 'N') feitos.forEach(function (p) {
      var t = A.paragrafosDa(p.modelo).map(A.textoPar).join(' ');
      if (/nota de culpa/i.test(t) && ['14', '05N', '12N', '15N', '17'].indexOf(p.modelo) >= 0 && !/não se expedem|SUBSTITUI/i.test(t)) aten('A peça "' + p.titulo + '" menciona nota de culpa, que não existe no APF não ratificador.');
    });
    return r;
  };
  A.renderValidador = function () {
    var r = A.validar(), el = $('#validador');
    setTimeout(function () { A.statusRemessa && A.statusRemessa(); }, 0);
    if (!r.length) { el.innerHTML = '<div class="val tudo-ok">✅ Nenhum problema encontrado pelo validador.</div>'; return r; }
    var ne = r.filter(function (x) { return x.n === 'erro'; }).length;
    el.innerHTML = '<p class="muted">' + ne + ' erro(s) e ' + (r.length - ne) + ' ponto(s) de atenção.</p>' + r.map(function (x) {
      return '<div class="val ' + x.n + '">' + (x.n === 'erro' ? '⛔' : '⚠️') + ' <span>' + esc(x.msg) + '</span>' + (x.alvo ? '<button class="btn sec mini" data-ir-campo="' + esc(x.alvo) + '">Ir ao campo</button>' : '') + '</div>';
    }).join('');
    return r;
  };

  // ---------------------------------------------------------- importar REDS
  A.abrirREDS = function () {
    A.abrirJanela('<h2>📄 Importar dados do REDS</h2><p class="muted">Lê o fato, os envolvidos e os militares do REDS e já monta as peças. A leitura é feita <b>neste aparelho</b>, por regras; nada é enviado. Confira antes de aplicar.</p>' +
      '<label>Arquivo do REDS (PDF, inclusive escaneado, ou foto)<input type="file" id="reds-pdf" accept="application/pdf,image/*"></label>' +
      '<label>ou cole o texto do REDS<textarea id="reds-txt" rows="8" placeholder="Cole aqui o conteúdo do REDS"></textarea></label>' +
      '<div class="acoes-linha"><button class="btn" id="reds-ler">Ler REDS</button></div><div id="reds-res"></div>');
  };
  function lerPdf(file) {
    return new Promise(function (ok, falha) {
      function go() {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
        file.arrayBuffer().then(function (buf) { return window.pdfjsLib.getDocument({ data: buf, isEvalSupported: false }).promise; }).then(function (pdf) {
          var ps = []; for (var i = 1; i <= pdf.numPages; i++) ps.push(pdf.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { return tc.items.map(function (it) { return it.str + (it.hasEOL ? '\n' : ' '); }).join(''); }));
          return Promise.all(ps);
        }).then(function (pgs) { ok(pgs.join('\n')); }).catch(falha);
      }
      if (window.pdfjsLib) return go();
      var s = document.createElement('script'); s.src = 'pdf.min.js'; s.onload = go; s.onerror = function () { falha(new Error('Leitor de PDF indisponível.')); }; document.head.appendChild(s);
    });
  }
  A.extrairREDSAntigo = function (t) {
    var r = {}, m;
    t = String(t || '').replace(/\r/g, '');
    if ((m = t.match(/N[º°o]\.?\s*(\d{4}-\d{9}-\d{3})\b/) || t.match(/\b(\d{4}-\d{9}-\d{3})\b/))) r.reds = m[1];
    // layout do REDS/BO impresso (também texto lido de PDF escaneado): rótulo numa linha, valor na seguinte
    if ((m = t.match(/DATA\s*\/?\s*HORA\s*DO\s*FATO[\s\S]{0,240}?(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2})[:h](\d{2})/i))) { r.data_fato = m[3] + '-' + m[2] + '-' + m[1]; r.hora_fato = m[4] + ':' + m[5]; }
    if ((m = t.match(/LOCAL\s*\(AV[^)\n]*\)[^\n]*\n\s*([^\n]{3,120})/i))) {
      var rua = m[1].replace(/\s{2,}/g, ' ').trim(), dep = t.slice(m.index, m.index + 900), num = dep.match(/\bN[ÚU]MERO\b[^\n]*\n\s*(\d{1,6})\b/i), mun = dep.match(/\bMUNIC[ÍI]PIO\b[^\n]*\n\s*([A-ZÀ-Ú][A-ZÀ-Ú ]{2,40}?)(?:\s{2,}|\s+[A-Z]{2}\s|\n|$)/);
      r.local_fato = rua + (num ? ', nº ' + num[1] : '') + (mun ? ', ' + mun[1].trim() : '');
    }
    if ((m = t.match(/HIST[ÓO]RICO\s+DA\s+OCORR[ÊE]NCIA\s*\/\s*ATIVIDADE[^\n]*\n([\s\S]{40,}?)(?:\n[^\n]*(?:PER[ÍI]CIA T[ÉE]CNICA|DADOS PARA CONTROLE|RECURSOS UTILIZADOS|VIATURAS? EMPENHADAS|MATERIAL APREENDIDO|OBJETOS? (?:APREENDIDOS|ENVOLVIDOS))|$)/i))) r.fato = m[1].replace(/^[^\n]*HIST[ÓO]RICO\s+DA\s+OCORR[ÊE]NCIA[^\n]*$/gim, '').replace(/\s+/g, ' ').trim().slice(0, 1500);
    if ((m = t.match(/PROV[ÁA]VEL\s+DESCRI[ÇC][ÃA]O\s+DA\s+OCORR[ÊE]NCIA\s+PRINCIPAL[^\n]*\n\s*([^\n]{3,120})/i))) r.artigos = m[1].replace(/\s{2,}/g, ' ').trim();
    var dh = t.match(/(?:data\s*(?:e\s*hora)?\s*(?:do\s*)?(?:fato|ocorr[êe]ncia)[^\d]{0,40})(\d{2})\/(\d{2})\/(\d{4})[^\d]{0,15}(\d{2})[:h](\d{2})/i);
    if (r.data_fato) dh = null;
    if (dh) { r.data_fato = dh[3] + '-' + dh[2] + '-' + dh[1]; r.hora_fato = dh[4] + ':' + dh[5]; }
    else if (!r.data_fato && (m = t.match(/(\d{2})\/(\d{2})\/(\d{4})\s*(?:às|as|-)?\s*(\d{2})[:h](\d{2})/))) { r.data_fato = m[3] + '-' + m[2] + '-' + m[1]; r.hora_fato = m[4] + ':' + m[5]; }
    if (!r.local_fato && (m = t.match(/(?:local|endere[çc]o)\s*(?:do\s*fato|da\s*ocorr[êe]ncia)?\s*[:\-]\s*([^\n]{8,140})/i))) r.local_fato = m[1].trim();
    if (!r.fato && (m = t.match(/hist[óo]rico\s*(?:da\s*ocorr[êe]ncia)?\s*[:\-]?\s*([\s\S]{20,1500}?)(?:\n\s*\n|\n[A-ZÇÃÕÉÊÍÓÚ ]{6,}:|$)/i))) r.fato = m[1].replace(/\s+/g, ' ').trim().slice(0, 600);
    if (!r.artigos && (m = t.match(/(?:natureza|tipifica[çc][ãa]o)\s*[:\-]\s*([^\n]{3,120})/i))) r.artigos = m[1].trim();
    return r;
  };
  var ROT_REDS = { reds: 'REDS nº', data_fato: 'Data do fato', hora_fato: 'Hora do fato', local_fato: 'Local do fato', fato: 'Síntese do fato (histórico)', artigos: 'Tipificação / natureza' };
  function mostrarREDS(r) {
    var ks = Object.keys(r);
    if (!ks.length) { $('#reds-res').innerHTML = '<p class="val atencao">Não encontrei campos reconhecíveis. Preencha manualmente.</p>'; return; }
    $('#reds-res').innerHTML = '<h3>Campos encontrados</h3>' + ks.map(function (k) {
      return '<label class="chk"><input type="checkbox" checked data-reds="' + k + '"> <span><b>' + ROT_REDS[k] + ':</b> <input data-reds-v="' + k + '" value="' + esc(r[k]) + '"></span></label>';
    }).join('') + '<div class="acoes-linha"><button class="btn" id="reds-aplicar">Aplicar campos marcados</button></div>' +
      '<p class="muted">Nomes de envolvidos não são extraídos automaticamente: confira e digite-os nos blocos de pessoas.</p>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'reds-ler') {
      var f = $('#reds-pdf').files[0], t = $('#reds-txt').value;
      var ocrLer = function () {
        if (!window.F34Leitor) return Promise.reject(new Error('leitor de documento escaneado indisponível'));
        b.disabled = true;
        return window.F34Leitor.ler([f], { ocr: true, imagens: false, maxPaginas: 15, progresso: function (m) { $('#reds-res').innerHTML = '<p class="muted">⏳ ' + esc(m) + ' A leitura é feita neste aparelho e pode levar alguns minutos.</p>'; } })
          .then(function (r) { b.disabled = false; return r.texto; }, function (e) { b.disabled = false; throw e; });
      };
      if (f) (/^image\//.test(f.type) ? ocrLer() : lerPdf(f).then(function (txt) { return txt.replace(/\s/g, '').length < 80 ? ocrLer() : txt; }))
        .then(function (txt) { $('#reds-txt').value = txt; A.mostrarREDS(txt); }).catch(function (er) { A.toast('Não consegui ler o arquivo: ' + er.message); });
      else A.mostrarREDS(t);
    }
    if (b.id === 'reds-aplicar') {
      $$('[data-reds]').forEach(function (c) { if (c.checked) A.estado.dados[c.dataset.reds] = $('[data-reds-v="' + c.dataset.reds + '"]').value; });
      A.salvar(); A.fecharJanela(); A.preencherForm(); A.atualizarTudo(); A.toast('Dados do REDS aplicados. Confira o formulário.');
    }
  });

  // ---------------------------------------------------------- ditado por voz
  A.abrirDitado = function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { A.toast('Ditado por voz não é suportado neste navegador. Use o Chrome (Android ou computador).', 6000); return; }
    A.abrirJanela('<h2>🎤 Ditado por voz</h2><p class="muted">Fale o depoimento. O áudio não é gravado; o texto fica só neste aparelho. Revise antes de inserir.</p>' +
      '<div class="acoes-linha"><button class="btn" id="dit-ini">● Gravar</button><button class="btn sec" id="dit-par" disabled>■ Parar</button><span id="dit-st" class="muted"></span></div>' +
      '<textarea id="dit-txt" rows="9" placeholder="A transcrição aparece aqui"></textarea>' +
      '<div class="acoes-linha"><button class="btn" id="dit-inserir">Inserir no parágrafo selecionado</button>' +
      (A.pref.ia !== 'off' ? '<button class="btn sec" id="dit-ia">Organizar com IA no formato de termo</button>' : '') + '</div>');
    var rec = new SR(); rec.lang = 'pt-BR'; rec.continuous = true; rec.interimResults = true;
    var base = '';
    rec.onresult = function (ev) {
      var fin = '', tmp = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) { if (ev.results[i].isFinal) fin += ev.results[i][0].transcript; else tmp += ev.results[i][0].transcript; }
      if (fin) base = (base + ' ' + fin).trim();
      $('#dit-txt').value = (base + ' ' + tmp).trim();
    };
    rec.onerror = function (ev) { $('#dit-st').textContent = 'Erro: ' + ev.error; };
    rec.onend = function () { $('#dit-ini').disabled = false; $('#dit-par').disabled = true; $('#dit-st').textContent = ''; };
    A._ditado = rec; A._aoFecharJanela = function () { try { rec.stop(); } catch (er) { /* ignora */ } };
    $('#dit-ini').onclick = function () { base = $('#dit-txt').value; try { rec.start(); } catch (er) { /* já iniciado */ } this.disabled = true; $('#dit-par').disabled = false; $('#dit-st').textContent = 'Ouvindo…'; };
    $('#dit-par').onclick = function () { rec.stop(); };
    $('#dit-inserir').onclick = function () { var t = $('#dit-txt').value.trim(); if (t && A.inserirNoParagrafo(t)) A.fecharJanela(); };
    var bia = $('#dit-ia');
    if (bia) bia.onclick = function () {
      var t = $('#dit-txt').value.trim(); if (!t) return;
      A.fecharJanela();
      $('#ia-pedido').value = 'Organize o texto ditado a seguir no formato de termo ("respondeu que..."), no parágrafo selecionado, sem acrescentar fatos. TEXTO DITADO: ' + t;
      A.toast('Selecione o parágrafo do termo e clique em "' + (A.pref.ia === 'copiar' ? 'Preparar comando' : 'Aplicar com IA') + '".', 6000);
    };
  };

  // ---------------------------------------------------------- fundamentos
  A.abrirFundamentos = function () {
    A.abrirJanela('<h2>§ Banco de fundamentos</h2><p class="val atencao">⚠️ Redações de apoio, não transcrição oficial. Confira sempre a redação vigente da lei. Ajuste os trechos entre [colchetes].</p>' +
      '<input id="fund-busca" placeholder="Pesquisar (ex.: legítima defesa, algemas, 247)">' +
      '<div id="fund-lista"></div>');
    function lista(q) {
      q = (q || '').toLowerCase();
      $('#fund-lista').innerHTML = window.FUNDAMENTOS.map(function (f, i) { return [f, i]; }).filter(function (x) { return !q || (x[0].tema + x[0].ref + x[0].texto).toLowerCase().indexOf(q) >= 0; }).map(function (x) {
        return '<div class="diff-par"><b>' + esc(x[0].tema) + '</b> <small class="muted">' + esc(x[0].ref) + '</small><p>' + esc(x[0].texto) + '</p>' +
          '<div class="acoes-linha"><button class="btn mini" data-fund="' + x[1] + '">Inserir no parágrafo selecionado</button><button class="btn sec mini" data-fund-copiar="' + x[1] + '">Copiar</button></div></div>';
      }).join('');
    }
    lista(); $('#fund-busca').oninput = function () { lista(this.value); };
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.fund) { if (A.inserirNoParagrafo(window.FUNDAMENTOS[+b.dataset.fund].texto)) A.fecharJanela(); }
    if (b.dataset.fundCopiar) { navigator.clipboard && navigator.clipboard.writeText(window.FUNDAMENTOS[+b.dataset.fundCopiar].texto); A.toast('Copiado.'); }
    if (b.hasAttribute('data-fechar')) A.fecharJanela();
  });

  // ---------------------------------------------------------- impressão / PDF único para o SICOR
  A.imprimirPecas = function (ids, sicor) {
    var box = $('#impressao');
    box.className = 'so-impressao' + (sicor ? ' pb' : '');
    box.innerHTML = ids.map(function (id) { return '<div class="folha">' + A.htmlFolha(id, { semDestaque: !!sicor }) + '</div>'; }).join('');
    var tituloAnt = document.title;
    if (sicor) document.title = 'APF ' + (A.estado.tipo === 'R' ? 'RATIFICADOR' : 'NAO RATIFICADOR') + ' - Portaria ' + String(A.estado.dados.portaria || '').replace(/[^0-9A-Za-z.-]+/g, '-');
    setTimeout(function () { window.print(); document.title = tituloAnt; setTimeout(function () { box.innerHTML = ''; }, 1000); }, 50);
  };
  /* Remessa ao SICOR: com erro do validador, o PDF não sai; com barema por marcar, só sai com ciência expressa. */
  A.pendenciasRemessa = function () {
    var erros = A.validar().filter(function (x) { return x.n === 'erro'; });
    var bar = (window.BAREMA || []).map(function (b, i) { return { b: b, k: 'b' + i }; }).filter(function (x) { return x.b.f.indexOf(A.estado.tipo) >= 0 && !A.estado.barema[x.k]; });
    return { erros: erros, barema: bar };
  };
  A.statusRemessa = function () {
    var el = $('#remessa-st'); if (!el || !A.estado) return;
    var p = A.pendenciasRemessa();
    el.innerHTML = p.erros.length ? '<div class="val erro">⛔ <span><b>PDF do SICOR bloqueado:</b> ' + p.erros.length + ' erro(s) no validador acima. Corrija para liberar.</span></div>'
      : p.barema.length ? '<div class="val atencao">⚠️ <span>' + p.barema.length + ' item(ns) do barema sem marcar. O PDF só sai com a sua ciência expressa.</span></div>'
      : '<div class="val tudo-ok">✅ <span>Validador sem erros e barema completo: pronto para a remessa.</span></div>';
  };
  function gerarSicor() {
    A.fecharJanela && A.fecharJanela();
    A.toast('Na janela de impressão, escolha "Salvar como PDF" e "Preto e branco".', 7000);
    A.imprimirPecas(A.idsDoPacote(), true);
  }
  A.pdfSicor = function () {
    var p = A.pendenciasRemessa();
    if (!p.erros.length && !p.barema.length) return gerarSicor();
    var h = '<h2>🖨 PDF único para o SICOR</h2>';
    if (p.erros.length) h += '<div class="val erro">⛔ <span><b>Remessa bloqueada.</b> O validador encontrou ' + p.erros.length + ' erro(s). Um APF com esses erros não deve ir para a AJME.</span></div>' +
      p.erros.map(function (x) { return '<div class="val erro"><span>' + esc(x.msg) + '</span>' + (x.alvo ? '<button class="btn sec mini" data-sicor-ir="' + esc(x.alvo) + '">Ir ao campo</button>' : '') + '</div>'; }).join('');
    if (p.barema.length) h += '<h3>Barema: ' + p.barema.length + ' item(ns) sem marcar</h3><ul>' + p.barema.map(function (x) { return '<li>' + esc(x.b.t) + '</li>'; }).join('') + '</ul>';
    if (p.erros.length) h += '<div class="acoes-linha"><button class="btn" data-sicor-ir="#sec-barema">Ver a conferência</button></div>';
    else h += '<label class="chk"><input type="checkbox" id="sicor-ciente"> Conferi pessoalmente os itens acima e assumo a remessa assim.</label><div class="acoes-linha"><button class="btn sec" data-sicor-ir="#sec-barema">Voltar e marcar o barema</button><button class="btn" id="sicor-gerar" disabled>Gerar o PDF mesmo assim</button></div>';
    A.abrirJanela(h);
    var ck = $('#sicor-ciente'); if (ck) ck.addEventListener('change', function () { $('#sicor-gerar').disabled = !ck.checked; });
    var bt = $('#sicor-gerar'); if (bt) bt.addEventListener('click', gerarSicor);
    A.$$('[data-sicor-ir]').forEach(function (b) { b.addEventListener('click', function () { var alvo = $(b.dataset.sicorIr); A.fecharJanela(); if (alvo) { alvo.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { try { alvo.focus(); } catch (e) { /* ignora */ } }, 400); } }); });
  };
})();
