/* Prazos, linha do tempo, validador, alertas, REDS, ditado, fundamentos e impressão. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;

  // ---------------------------------------------------------- janela genérica
  A.abrirJanela = function (html) { $('#janela-corpo').innerHTML = html; $('#janela').hidden = false; };
  A.fecharJanela = function () { $('#janela').hidden = true; $('#janela-corpo').innerHTML = ''; if (A._aoFecharJanela) { A._aoFecharJanela(); A._aoFecharJanela = null; } };

  // ---------------------------------------------------------- prazos (dias corridos ou úteis, prorrogação e sobrestamento)
  /* Feriados: nacionais por lei, Sexta-feira da Paixão e os locais informados em "Sua Unidade" (dd/mm, dd/mm/aaaa, "corpus christi", "carnaval", "cinzas"). */
  var FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '12-25'];
  function iso2(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function pascoa(a) {
    var x = a % 19, b = Math.floor(a / 100), c = a % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * x + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((x + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return new Date(a, Math.floor(n / 31) - 1, n % 31 + 1, 12);
  }
  A.feriadosDoAno = function (ano) {
    var f = {}, p = pascoa(ano), loc = String((A.unidade || {}).feriados || '').toLowerCase();
    function mov(n, nome) { var d = new Date(p); d.setDate(d.getDate() + n); f[iso2(d)] = nome; }
    FIXOS.forEach(function (x) { f[ano + '-' + x] = 'feriado nacional'; });
    if (ano >= 2024) f[ano + '-11-20'] = 'feriado nacional';
    mov(-2, 'Sexta-feira da Paixão');
    if (/corpus/.test(loc)) mov(60, 'Corpus Christi');
    if (/carnaval/.test(loc)) { mov(-48, 'Carnaval'); mov(-47, 'Carnaval'); }
    if (/cinzas/.test(loc)) mov(-46, 'Quarta-feira de Cinzas');
    (loc.match(/\d{1,2}\/\d{1,2}(\/\d{4})?/g) || []).forEach(function (x) { var q = x.split('/'); if (!q[2] || +q[2] === ano) f[ano + '-' + q[1].padStart(2, '0') + '-' + q[0].padStart(2, '0')] = 'feriado local'; });
    return f;
  };
  A.semExpediente = function (d) { var w = d.getDay(); return w === 0 ? 'domingo' : w === 6 ? 'sábado' : (A.feriadosDoAno(d.getFullYear())[iso2(d)] || ''); };
  function addDias(iso, n, uteis, expediente) {
    var d = new Date(iso.slice(0, 10) + 'T23:59:00');
    if (!uteis) { d.setDate(d.getDate() + n); if (expediente) while (A.semExpediente(d)) d.setDate(d.getDate() + 1); return d; }
    var c = 0; while (c < n) { d.setDate(d.getDate() + 1); if (!A.semExpediente(d)) c++; }
    return d;
  }
  A.addDias = addDias;
  A.listaPrazos = function () {
    var p = A.proc(), d = A.estado.dados, out = [];
    (p.prazos || []).forEach(function (z, i) {
      var base = d[z.de]; if (!base) return;
      var n = z.dias;
      if (z.diasCampo && +d[z.diasCampo] > 0) n = +d[z.diasCampo];
      if (z.diasSe && d[z.diasSe.campo] === z.diasSe.valor) n = z.diasSe.dias;
      if (z.diasVarios && (A.estado.grupos.acusados || []).filter(function (x) { return x.nome; }).length > 1) n = z.diasVarios;
      var extra = 0, obs = [];
      if (z.prorrog && d.prorrogado === 'sim') { extra += z.prorrog; obs.push('+' + z.prorrog + ' de prorrogação'); }
      if (!z.uteis && +d.dias_sobrestado > 0) { extra += +d.dias_sobrestado; obs.push('+' + d.dias_sobrestado + ' sobrestados'); }
      var lim = addDias(base, n + extra, z.uteis, z.expediente), sem = !z.marco && !z.uteis && A.semExpediente(lim);
      if (sem) obs.push('cai em ' + sem + ': confira se prorroga');
      out.push({ id: 'z' + i, rot: z.rot, lim: lim.getTime(), base: A.fmt.dataBR(base), dias: n + extra, uteis: !!z.uteis, marco: !!z.marco, verbo: z.verbo || '', obs: obs.join(', ') + (z.info ? (obs.length ? '; ' : '') + z.info : '') });
    });
    return out;
  };
  A.atualizarPrazos = function () {
    var el = $('#prazos-out'); if (!el || !A.estado) return;
    var ps = A.listaPrazos(), agora = Date.now(), p = A.proc();
    if (!(p.prazos || []).length) { el.innerHTML = '<p class="muted">Este procedimento não tem prazo legal fixo cadastrado. Observe o prazo fixado pela autoridade.</p>'; return; }
    if (!ps.length) { el.innerHTML = '<p class="muted">Preencha as datas de início (recebimento, TAV etc.) na aba Dados para ver os prazos: ' + esc(p.prazos.map(function (z) { return z.rot; }).join(' · ')) + '</p>'; return; }
    el.innerHTML = ps.map(function (z) {
      var resta = z.lim - agora, dias = Math.ceil(resta / 864e5);
      if (z.marco) return '<div class="prz okp"><b>' + esc(z.rot) + '</b><span>marco da contagem, início ' + esc(z.base) + '</span><em>' + esc(z.verbo) + ' ' + new Date(z.lim).toLocaleDateString('pt-BR') + '</em></div>';
      var cls = resta < 0 ? 'venc' : dias <= 3 ? 'alerta' : 'okp';
      return '<div class="prz ' + cls + '"><b>' + esc(z.rot) + '</b><span>início ' + esc(z.base) + ' · ' + z.dias + ' dias ' + (z.uteis ? 'úteis' : 'corridos') + (z.obs ? ' (' + esc(z.obs) + ')' : '') +
        ' · vence em ' + new Date(z.lim).toLocaleDateString('pt-BR') + '</span><em>' + (resta < 0 ? 'VENCIDO há ' + Math.abs(dias) + ' dia(s)' : dias === 0 ? 'vence HOJE' : 'faltam ' + dias + ' dia(s)') + '</em></div>';
    }).join('') + '<p class="muted">Dias úteis: contam a partir do dia útil seguinte e excluem sábados, domingos, feriados nacionais e os locais informados em “Sua Unidade” (confira pontos facultativos). Prazos de defesa não entram na contagem do prazo do processo.</p>';
    verificarAlertas(ps, agora);
  };

  // ---------------------------------------------------------- alertas (sem nomes na notificação)
  function verificarAlertas(ps, agora) {
    if (!A.pref.alertas || !('Notification' in window) || Notification.permission !== 'granted') return;
    var al = A.estado.alertas = A.estado.alertas || {}, mudou = false;
    ps.forEach(function (p) {
      if (p.marco) return;
      [[72, '3 dias'], [24, '1 dia'], [0, 'vencimento']].forEach(function (x) {
        var chave = p.id + '-' + x[1] + '-' + p.lim;
        if (!al[chave] && agora >= p.lim - x[0] * 3600e3 && agora < p.lim + 86400e3) {
          al[chave] = 1; mudou = true;
          notificar(A.proc().sigla + (x[0] ? ' – prazo vence em ' + x[1] : ' – prazo VENCE HOJE'), p.rot.replace(/\s*\(.*\)/, ''));
        }
      });
    });
    if (mudou) A.salvar();
  }
  function notificar(titulo, corpo) {
    var o = { body: corpo, icon: 'icon-192.png', tag: 'bizu-prazo-' + titulo, requireInteraction: true };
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

  // ---------------------------------------------------------- linha do tempo (datas marcadas com "linha" no procedimento)
  A.eventosTempo = function () {
    var d = A.estado.dados, ev = [];
    (A.proc().campos || []).forEach(function (f) { if (f.linha && d[f.k]) ev.push({ rot: f.linha, t: new Date(d[f.k] + 'T12:00:00').getTime(), tipo: 'fato' }); });
    A.listaPrazos().forEach(function (z) { ev.push({ rot: 'Prazo: ' + z.rot.replace(/\s*\(.*\)/, ''), t: z.lim, tipo: 'prazo' }); });
    if (ev.length) ev.push({ rot: 'Hoje', t: Date.now(), tipo: 'agora' });
    return ev;
  };
  A.desenharLinhaTempo = function (alvo) {
    var el = alvo || $('#linha-tempo'); if (!el || !A.estado) return;
    var ev = A.eventosTempo();
    if (ev.length < 2) { el.innerHTML = '<p class="muted">Preencha as datas do procedimento para ver a linha do tempo.</p>'; return; }
    var min = Math.min.apply(null, ev.map(function (e) { return e.t; })), max = Math.max.apply(null, ev.map(function (e) { return e.t; }));
    var W = 900, X0 = 60, X1 = W - 60, span = Math.max(max - min, 864e5);
    var s = '<svg viewBox="0 0 ' + W + ' 150" role="img" aria-label="Linha do tempo do procedimento"><line x1="' + X0 + '" y1="75" x2="' + X1 + '" y2="75" stroke="#a08b5c" stroke-width="3"/>';
    ev.sort(function (a, b) { return a.t - b.t; }).forEach(function (e, i) {
      var x = X0 + (e.t - min) / span * (X1 - X0), cima = i % 2 === 0, cor = e.tipo === 'prazo' ? (e.t < Date.now() ? '#b8232a' : '#b26a00') : e.tipo === 'agora' ? '#1b1e5c' : '#2b2a2b';
      var hh = new Date(e.t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      s += '<circle cx="' + x + '" cy="75" r="7" fill="' + cor + '"/><line x1="' + x + '" y1="' + (cima ? 68 : 82) + '" x2="' + x + '" y2="' + (cima ? 40 : 110) + '" stroke="' + cor + '"/>' +
        '<text x="' + x + '" y="' + (cima ? 22 : 128) + '" text-anchor="middle" font-weight="700" fill="' + cor + '">' + esc(e.rot.slice(0, 28)) + '</text>' +
        '<text x="' + x + '" y="' + (cima ? 36 : 142) + '" text-anchor="middle">' + hh + '</text>';
    });
    el.innerHTML = s + '</svg>';
  };

  // ---------------------------------------------------------- validador
  A.validar = function () {
    var e = A.estado, d = e.dados, u = A.unidade, p = A.proc(), r = [];
    function erro(msg, alvo) { r.push({ n: 'erro', msg: msg, alvo: alvo }); }
    function aten(msg, alvo) { r.push({ n: 'atencao', msg: msg, alvo: alvo }); }
    (p.campos || []).forEach(function (f) { if (f.obr && !String(d[f.k] || '').trim()) erro(f.rot + ' não preenchido.', '[data-campo="' + f.k + '"]'); });
    if (!String(u.cmt || '').trim()) aten('Nome do Comandante da Unidade não preenchido (aba Unidade).', '[data-uni="cmt"]');
    (p.grupos || []).forEach(function (g) {
      if (g.lista) {
        var l = (e.grupos[g.k] || []).filter(function (x) { return x.nome; });
        if ((g.min || 0) > 0 && !l.length) erro('Informe ao menos um(a) ' + g.rot.toLowerCase() + '.', '[data-grupo="' + g.k + '"] [data-k="nome"]');
        l.forEach(function (x, i) { if (x.posto && !x.num) aten(g.rot + ' ' + (i + 1) + ': falta o número de polícia.'); });
      } else if (g.tipo === 'militar') {
        var m = e.grupos[g.k] || {};
        if (!m.nome) erro(g.rot + ': nome não preenchido.', '[data-grupo="' + g.k + '"] [data-k="nome"]');
        else { if (!m.num) aten(g.rot + ': falta o número de polícia.', '[data-grupo="' + g.k + '"] [data-k="num"]'); if (!m.posto) aten(g.rot + ': falta o posto/graduação.'); }
      }
    });
    // precedência: encarregado deve ser mais antigo que o acusado
    var ord = A.POSTOS, enc = (e.grupos.encarregado || {}).posto;
    (e.grupos.acusados || e.grupos.investigados || []).forEach(function (x) {
      if (enc && x.posto && ord.indexOf(A.fmt.posto(enc)) > ord.indexOf(A.fmt.posto(x.posto))) aten('O encarregado (' + enc + ') é mais moderno que ' + x.posto + ' ' + (x.nome || '') + ': confira a precedência hierárquica (art. 178 do MAPPA).');
    });
    A.listaPrazos().forEach(function (z) { if (!z.marco && z.lim < Date.now()) aten('Prazo vencido: ' + z.rot + '.'); });
    var vazios = 0, amarelos = 0;
    A.passos().filter(function (x) { return x.modelo && !x.opcional; }).forEach(function (x) {
      A.paragrafosDa(x.modelo).forEach(function (par) { par.s.forEach(function (s) { if (s.vazio) vazios++; else if (s.hl || /\[COMPLETAR/.test(s.t)) amarelos++; }); });
    });
    if (vazios) aten(vazios + ' campo(s) sem dado nas peças obrigatórias (aparecem como __________).');
    if (amarelos) aten(amarelos + ' trecho(s) em amarelo ainda por redigir nas peças obrigatórias.');
    if (A.pref.incluir_orientacoes) aten('As orientações do sistema estão sendo incluídas nos .docx: apague-as antes de imprimir.');
    if (p.validar) p.validar(e, erro, aten);
    return r;
  };
  A.renderValidador = function () {
    var r = A.validar(), el = $('#validador');
    if (!r.length) { el.innerHTML = '<div class="val tudo-ok">✅ Nenhum problema encontrado pelo validador.</div>'; return r; }
    var ne = r.filter(function (x) { return x.n === 'erro'; }).length;
    el.innerHTML = '<p class="muted">' + ne + ' erro(s) e ' + (r.length - ne) + ' ponto(s) de atenção.</p>' + r.map(function (x) {
      return '<div class="val ' + x.n + '">' + (x.n === 'erro' ? '⛔' : '⚠️') + ' <span>' + esc(x.msg) + '</span>' + (x.alvo ? '<button class="btn sec mini" data-ir-campo="' + esc(x.alvo) + '">Ir ao campo</button>' : '') + '</div>';
    }).join('');
    return r;
  };

  // ---------------------------------------------------------- importar REDS
  A.abrirREDS = function () {
    A.abrirJanela('<h2>📄 Importar dados do REDS</h2><p class="muted">Lê o fato, os militares e os envolvidos (com qualificação) e já distribui nos campos e pessoas deste procedimento. A leitura é feita <b>neste aparelho</b>, por regras; nada é enviado. Confira antes de aplicar.</p>' +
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
  A.pdfTexto = lerPdf;
  A.extrairREDS = function (t) {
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
        .then(function (txt) { $('#reds-txt').value = txt; (A.mostrarREDS ? A.mostrarREDS(txt) : mostrarREDS(A.extrairREDS(txt))); }).catch(function (er) { A.toast('Não consegui ler o arquivo: ' + er.message); });
      else (A.mostrarREDS ? A.mostrarREDS(t) : mostrarREDS(A.extrairREDS(t)));
    }
    if (b.id === 'reds-aplicar') {
      var mapa = { fato: ['fato', 'dinamica', 'sintese'], artigos: ['crime', 'natureza'] };
      $$('[data-reds]').forEach(function (c) { if (!c.checked) return; var v = $('[data-reds-v="' + c.dataset.reds + '"]').value, ks = mapa[c.dataset.reds] || [c.dataset.reds];
        if (c.dataset.reds === 'local_fato') ks = ['local_fato']; ks.forEach(function (k) { if (A.proc().campos.some(function (f) { return f.k === k; })) A.estado.dados[k] = v; }); });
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
    if (sicor) document.title = A.proc().sigla + ' - ' + String(A.estado.dados.portaria || A.estado.dados.numero || A.estado.dados.reds || '').replace(/[^0-9A-Za-z.-]+/g, '-');
    setTimeout(function () { window.print(); document.title = tituloAnt; setTimeout(function () { box.innerHTML = ''; }, 1000); }, 50);
  };
  A.pdfSicor = function () {
    var r = A.validar().filter(function (x) { return x.n === 'erro'; });
    if (r.length && !A.pdfSicor.ok) { A.confirmar('O validador encontrou ' + r.length + ' erro(s). Gerar o PDF mesmo assim?', function () { A.pdfSicor.ok = true; A.pdfSicor(); }); return; }
    A.pdfSicor.ok = false;
    A.toast('Na janela de impressão, escolha "Salvar como PDF" e "Preto e branco".', 7000);
    A.imprimirPecas(A.idsDoPacote(), true);
  };
})();
