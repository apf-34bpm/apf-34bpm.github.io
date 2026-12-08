/* Núcleo: utilidades, estado (privacidade) e preenchimento dos modelos. Nada sai do aparelho. */
(function () {
  'use strict';
  var A = window.APF = window.APF || {};

  // ------------------------------------------------------------ utilidades
  var UNI = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
    'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  var DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var ORD_U = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono'];
  var ORD_D = ['', 'décimo', 'vigésimo', 'trigésimo', 'quadragésimo', 'quinquagésimo', 'sexagésimo', 'septuagésimo', 'octogésimo', 'nonagésimo'];
  var ORD_TEST = ['PRIMEIRA', 'SEGUNDA', 'TERCEIRA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÉTIMA', 'OITAVA', 'NONA', 'DÉCIMA'];
  A.POSTOS = ['Cel', 'Ten Cel', 'Maj', 'Cap', '1º Ten', '2º Ten', 'Asp Of', 'Sub Ten', '1º Sgt', '2º Sgt', '3º Sgt', 'Cb', 'Sd'];
  A.OFICIAIS = ['Cel', 'Ten Cel', 'Maj', 'Cap', '1º Ten', '2º Ten', 'Asp Of'];

  function cardinal(n) {
    if (n < 20) return UNI[n];
    if (n < 100) { var d = Math.floor(n / 10), u = n % 10; return DEZ[d] + (u ? ' e ' + UNI[u] : ''); }
    return String(n);
  }
  function anoExtenso(a) { var r = a - 2000; return 'dois mil' + (r ? ' e ' + cardinal(r) : ''); }
  function ordinal(n, fem) {
    if (!(n >= 1 && n <= 99)) return String(n);
    var t = [ORD_D[Math.floor(n / 10)], ORD_U[n % 10]].filter(Boolean).join(' ');
    return fem ? t.replace(/o\b/g, 'a') : t;
  }
  /* "34º Batalhão de Polícia Militar" -> "TRIGÉSIMO QUARTO BATALHÃO DE POLÍCIA MILITAR" */
  function ordinaisPorExtenso(s) {
    return String(s || '').replace(/(\d{1,2})\s*([ºª°])/g, function (_, n, g) { return ordinal(+n, g === 'ª'); }).toUpperCase();
  }
  A.util = { cardinal: cardinal, anoExtenso: anoExtenso, ordinal: ordinal, ordinaisPorExtenso: ordinaisPorExtenso, MESES: MESES };

  A.$ = function (s, el) { return (el || document).querySelector(s); };
  A.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  A.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  A.toast = function (msg, ms) {
    var t = A.$('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show');
    clearTimeout(A._tt); A._tt = setTimeout(function () { t.classList.remove('show'); }, ms || 4000);
  };

  // ------------------------------------------------------------ armazenamento com privacidade
  var K_APF = 'apf34-dados', K_UNI = 'apf34-unidade', K_PREF = 'apf34-pref', K_CHAVE = 'apf34-chave-ia';
  var LIMITE_H = 72;
  function ler(store, k) { try { return JSON.parse(store.getItem(k) || 'null'); } catch (e) { return null; } }
  function gravar(store, k, v) { try { store.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }
  function apagar(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* ignora */ } }

  A.novoEstado = function () {
    return { versao_schema: 2, tipo: 'N', dados: { ajme: '1ª AJME', presidente: {}, escrivao: {}, condutor: {} },
      conduzidos: [{}], testemunhas: [{}, {}], pecas: {}, feitos: {}, barema: {}, alertas: {}, atualizado: Date.now() };
  };
  A.pref = Object.assign({ persistir: false, ia: 'off', ia_termo: false, anonimizar: true, gemini_modelo: 'gemini-flash-latest',
    abrir_em: 'perguntar', incluir_orientacoes: false, alertas: false, google_client_id: '' }, ler(localStorage, K_PREF) || {});
  A.salvarPref = function () { gravar(localStorage, K_PREF, A.pref); };

  function storeApf() { return A.pref.persistir ? localStorage : sessionStorage; }
  A.carregar = function () {
    var e = ler(storeApf(), K_APF);
    if (e && A.pref.persistir && e.atualizado && Date.now() - e.atualizado > LIMITE_H * 3600e3) {
      apagar(K_APF); e = null; A._expirou = true;
    }
    A.estado = Object.assign(A.novoEstado(), e || {});
    var u = ler(localStorage, K_UNI);
    A.unidade = u || Object.assign({}, window.UNIDADES[0]);
  };
  A.salvar = function () { A.estado.atualizado = Date.now(); gravar(storeApf(), K_APF, A.estado); };
  A.salvarUnidade = function () { gravar(localStorage, K_UNI, A.unidade); };
  A.mudarPersistencia = function (on) {
    apagar(K_APF); A.pref.persistir = !!on; A.salvarPref(); A.salvar();
    var ch = A.chaveIA(); apagar(K_CHAVE); if (ch) A.definirChaveIA(ch);
  };
  A.apagarAPF = function () { apagar(K_APF); A.estado = A.novoEstado(); };
  A.apagarTudo = function () { [K_APF, K_UNI, K_PREF, K_CHAVE].forEach(apagar); };
  A.chaveIA = function () { try { return (A.pref.persistir ? localStorage : sessionStorage).getItem(K_CHAVE) || ''; } catch (e) { return ''; } };
  A.definirChaveIA = function (v) { try { var s = A.pref.persistir ? localStorage : sessionStorage; if (v) s.setItem(K_CHAVE, v); else apagar(K_CHAVE); } catch (e) { /* ignora */ } };

  // ------------------------------------------------------------ contexto (dados -> campos dos modelos)
  function up(s) { return String(s || '').trim().replace(/\s+/g, ' ').toUpperCase(); }
  function pn(m) { return m && m.nome ? ((m.posto || '') + ' PM ' + up(m.nome)).trim() : ''; }
  function idm(m) { return m && m.nome ? (m.num ? 'nº ' + String(m.num).trim() + ', ' : '') + pn(m) : ''; }
  function junta(arr) { arr = arr.filter(Boolean); return arr.length < 2 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1]; }
  function hora(h) { if (!h) return ''; var p = h.split(':'); return p[0] + 'h' + p[1] + 'min'; }
  function dataBR(iso) { return iso ? iso.split('-').reverse().join('/') : ''; }
  A.fmt = { up: up, pn: pn, idm: idm, junta: junta, hora: hora, dataBR: dataBR };

  A.enderecoUnidade = function (u, sep) {
    u = u || A.unidade;
    var cid = [u.cidade, u.uf].filter(Boolean).join('/');
    return [u.endereco, cid, u.cep ? 'CEP ' + u.cep : ''].filter(Boolean).join(sep || ', ');
  };

  A.contexto = function () {
    var e = A.estado, d = e.dados, u = A.unidade;
    var dt = d.data ? new Date(d.data + 'T12:00:00') : null;
    var cond = e.conduzidos.filter(function (c) { return c.nome; });
    var test = e.testemunhas.filter(function (t) { return t.nome; });
    var temOf = !!String(d.ofendido || '').trim();
    var c = {
      cidade: d.cidade || u.cidade || '', portaria: d.portaria, reds: d.reds, ajme: d.ajme, artigos: d.artigos,
      sintese_fato: d.fato, local_fato: d.local_fato,
      data_hora_fato: [dataBR(d.data_fato), hora(d.hora_fato)].filter(Boolean).join(', às '),
      hora_apresentacao: hora(d.hora_apresentacao),
      presidente_posto_nome: pn(d.presidente), presidente_id: idm(d.presidente),
      escrivao_posto_nome: pn(d.escrivao), escrivao_id: idm(d.escrivao), escrivao_unidade: u.nome,
      condutor_posto_nome: pn(d.condutor), condutor_id: idm(d.condutor),
      conduzido_posto_nome: junta(cond.map(pn)), conduzido_id: junta(cond.map(idm)),
      conduzido_unidade: (cond[0] && cond[0].unidade) || u.nome,
      ofendido: up(d.ofendido), ofendido_presente: temOf,
      cmt_posto_nome: String(u.cmt || '').replace(/\s+/g, ' ').trim(),
      testemunhas_nomes: junta(test.map(function (t) { return pn(t.posto ? t : null) || up(t.nome); })),
      testemunhas: test.map(function (t, i) {
        return { nome: t.posto ? pn(t) : up(t.nome), ordinal: ORD_TEST[i] || (i + 1) + 'ª', abertura: i === 0 ? 'Em seguida' : 'Na sequência', secao: (temOf ? 3 : 2) + i };
      }),
      secao_conduzido: (temOf ? 3 : 2) + test.length,
      ano: dt ? String(dt.getFullYear()) : '',
      unidade: u.nome || '', unidade_sigla: u.sigla || '', endereco_unidade: A.enderecoUnidade(u)
    };
    if (dt) {
      c.dia_extenso = cardinal(dt.getDate()); c.mes = MESES[dt.getMonth()]; c.ano_extenso = anoExtenso(dt.getFullYear());
      c.data_extenso = dt.getDate() + ' de ' + MESES[dt.getMonth()] + ' de ' + dt.getFullYear();
      c.data_curta = dataBR(d.data);
    }
    return c;
  };

  /* Cabeçalho da folha-modelo */
  A.cabecalho = function () {
    var u = A.unidade, d = A.estado.dados;
    return {
      cmd: ordinaisPorExtenso(u.cab_comando),
      uni: ordinaisPorExtenso(u.nome),
      port: '(Portaria nº ' + (d.portaria || '____') + ' – ' + (u.sigla || '____') + ')'
    };
  };

  // ------------------------------------------------------------ preenchimento dos modelos
  var VAZIO = '__________';
  function substituir(texto, ctx) {
    texto = texto.replace(/\{#(\w+)\}([\s\S]*?)\{\/\1\}/g, function (_, k, dentro) { return ctx[k] || ctx.__branco ? dentro : ''; });
    var out = [], re = /\{(\w+)\}/g, ult = 0, m;
    while ((m = re.exec(texto))) {
      if (m.index > ult) out.push({ t: texto.slice(ult, m.index) });
      var v = ctx[m[1]];
      if (v === undefined || v === null || v === '') out.push({ t: VAZIO, vazio: m[1] });
      else out.push({ t: String(v) });
      ult = re.lastIndex;
    }
    if (ult < texto.length) out.push({ t: texto.slice(ult) });
    return out;
  }
  /* Expande blocos {#lista}...{/lista} e condicionais; devolve parágrafos prontos: {a,i,t,s:[{t,b,hl,vazio}]} */
  A.preencher = function (id, preencher) {
    var m = window.MODELOS[id]; if (!m) return [];
    var ctx = preencher === false ? { __branco: true, testemunhas: [{ ordinal: '1ª', abertura: 'Em seguida', secao: '3' }] } : A.contexto();
    function proc(lista, ctxAtual) {
      var out = [];
      for (var i = 0; i < lista.length; i++) {
        var p = lista[i];
        if (p.bloco) {
          var prof = 1, j = i + 1;
          for (; j < lista.length; j++) { if (lista[j].bloco === p.bloco) { prof += lista[j].abre ? 1 : -1; if (!prof) break; } }
          var interno = lista.slice(i + 1, j), val = ctxAtual[p.bloco];
          if (Array.isArray(val)) val.forEach(function (item) { out = out.concat(proc(interno, Object.assign({}, ctxAtual, item))); });
          else if (val || preencher === false) out = out.concat(proc(interno, ctxAtual));
          i = j; continue;
        }
        var segs = [];
        p.s.forEach(function (s) {
          substituir(s[0], ctxAtual).forEach(function (x) { segs.push({ t: x.t, b: !!s[1], hl: !!s[2] || !!x.vazio, vazio: x.vazio || null }); });
        });
        out.push({ a: p.a, i: !!p.i, t: !!p.t, s: segs });
      }
      return out;
    }
    var pars = proc(m.paragrafos, ctx);
    pars.forEach(function (p, k) { p.id = 'p' + (k + 1); });
    return pars;
  };

  /* Peça atual: versão editada (se houver) ou recém-preenchida */
  A.paragrafosDa = function (id) {
    var pc = A.estado.pecas[id];
    return pc && pc.paragrafos ? pc.paragrafos : A.preencher(id, true);
  };
  A.salvarPeca = function (id, pars, motivo) {
    var pc = A.estado.pecas[id] = A.estado.pecas[id] || { historico: [] };
    pc.historico = pc.historico || [];
    pc.historico.push({ quando: Date.now(), motivo: motivo || 'edição', paragrafos: A.paragrafosDa(id) });
    if (pc.historico.length > 15) pc.historico.shift();
    pc.paragrafos = pars; A.salvar();
  };
  A.desfazerPeca = function (id) {
    var pc = A.estado.pecas[id]; if (!pc || !pc.historico || !pc.historico.length) return false;
    pc.paragrafos = pc.historico.pop().paragrafos; A.salvar(); return true;
  };
  A.restaurarPeca = function (id) { var pc = A.estado.pecas[id]; if (pc) { A.salvarPeca(id, A.preencher(id, true), 'restaurar'); pc.paragrafos = null; A.salvar(); } };
  A.textoPar = function (p) { return p.s.map(function (s) { return s.t; }).join(''); };

  // ------------------------------------------------------------ fluxo
  A.passos = function () {
    var out = [];
    window.FASES.forEach(function (f) { f.passos.forEach(function (p) { if (p.fluxo.indexOf(A.estado.tipo) >= 0) out.push(Object.assign({ fase: f.id }, p)); }); });
    return out;
  };
  A.nomeArquivo = function (id) {
    var m = window.MODELOS[id], port = String(A.estado.dados.portaria || '').replace(/[^0-9A-Za-z.-]+/g, '-');
    var base = m.arquivo.replace(/[^0-9A-Za-zÀ-ÿ .-]+/g, '').replace(/\s+/g, ' ').trim();
    return base + (port ? ' - Portaria ' + port : '') + '.docx';
  };
})();
