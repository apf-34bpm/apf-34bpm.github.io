/* Núcleo do Bizu do Encarregado – 34º BPM: utilidades, registro de procedimentos, estado (privacidade),
   contexto (dados -> campos das peças) e preenchimento dos modelos. Nada sai do aparelho. */
(function () {
  'use strict';
  var A = window.APF = window.BIZU = window.APF || {};

  // ------------------------------------------------------------ utilidades
  var UNI = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
    'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  var DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var ORD_U = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono'];
  var ORD_D = ['', 'décimo', 'vigésimo', 'trigésimo', 'quadragésimo', 'quinquagésimo', 'sexagésimo', 'septuagésimo', 'octogésimo', 'nonagésimo'];
  A.POSTOS = ['Cel', 'Ten Cel', 'Maj', 'Cap', '1º Ten', '2º Ten', 'Asp a Of', 'Sub Ten', '1º Sgt', '2º Sgt', '3º Sgt', 'Cb', 'Sd'];
  A.OFICIAIS = ['Cel', 'Ten Cel', 'Maj', 'Cap', '1º Ten', '2º Ten', 'Asp a Of', 'Asp Of'];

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
  function ordinaisPorExtenso(s) {
    return String(s || '').replace(/(\d{1,2})\s*([ºª°])/g, function (_, n, g) { return ordinal(+n, g === 'ª'); }).toUpperCase();
  }
  /* Valor em reais por extenso (até milhões) */
  function extensoInteiro(n) {
    if (n === 0) return 'zero';
    var CEN = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
    function ate999(x) {
      if (x === 100) return 'cem';
      var c = Math.floor(x / 100), r = x % 100, p = [];
      if (c) p.push(CEN[c]); if (r) p.push(cardinal(r));
      return p.join(' e ');
    }
    var mi = Math.floor(n / 1e6), mil = Math.floor(n % 1e6 / 1000), r = n % 1000, p = [];
    if (mi) p.push(ate999(mi) + (mi === 1 ? ' milhão' : ' milhões'));
    if (mil) p.push(mil === 1 ? 'mil' : ate999(mil) + ' mil');
    if (r) p.push(ate999(r));
    if (p.length < 2) return p[0];
    var ult = p.pop(), lig = (r && (r < 100 || r % 100 === 0)) || (!r && mil && (mil < 100 || mil % 100 === 0)) ? ' e ' : ' ';
    return p.join(' ') + lig + ult;
  }
  function reaisExtenso(v) {
    var n = Number(String(v || '').replace(/\./g, '').replace(',', '.'));
    if (!isFinite(n) || n <= 0) return '';
    var inteiro = Math.floor(n), cent = Math.round((n - inteiro) * 100), p = [];
    if (inteiro) p.push(extensoInteiro(inteiro) + (inteiro === 1 ? ' real' : (inteiro % 1e6 === 0 ? ' de reais' : ' reais')));
    if (cent) p.push(cardinal(cent) + (cent === 1 ? ' centavo' : ' centavos'));
    return p.join(' e ');
  }
  function reaisFmt(v) {
    var n = Number(String(v || '').replace(/\./g, '').replace(',', '.'));
    if (!isFinite(n) || n <= 0) return '';
    return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  A.util = { cardinal: cardinal, anoExtenso: anoExtenso, ordinal: ordinal, ordinaisPorExtenso: ordinaisPorExtenso, MESES: MESES, reaisExtenso: reaisExtenso, reaisFmt: reaisFmt };

  A.$ = function (s, el) { return (el || document).querySelector(s); };
  A.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  A.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* Confirmação e pergunta sem caixas do navegador: dentro do Claude (artefato) confirm() e prompt() são bloqueados. */
  var DENTRO_CLAUDE = !!(window.claude && window.claude.use);
  function caixa(msg, comCampo, ok, nao) {
    if (!DENTRO_CLAUDE) {
      if (comCampo) { var v = window.prompt(msg); if (v != null) ok(v); else if (nao) nao(); }
      else if (window.confirm(msg)) ok(); else if (nao) nao();
      return;
    }
    var f = document.createElement('div');
    f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true');
    f.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px';
    f.innerHTML = '<div style="background:var(--card,#fff);color:var(--txt,#1e1c1c);border-radius:14px;padding:20px;max-width:520px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,.4);font:16px/1.5 Rawline,Arial,sans-serif">' +
      '<p style="margin:0 0 14px;white-space:pre-wrap"></p>' + (comCampo ? '<input style="width:100%;min-height:44px;font:16px Rawline,Arial,sans-serif;padding:8px 10px;border:1px solid #D9D2C1;border-radius:9px;margin:0 0 14px" autocomplete="off">' : '') +
      '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"><button type="button" data-r="0" style="min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #D9D2C1;background:transparent;color:inherit;font:600 15px Rawline,Arial,sans-serif;cursor:pointer">Cancelar</button>' +
      '<button type="button" data-r="1" style="min-height:44px;padding:0 18px;border-radius:10px;border:0;background:#373435;color:#F1EEE8;font:600 15px Rawline,Arial,sans-serif;cursor:pointer">Confirmar</button></div></div>';
    f.querySelector('p').textContent = msg;
    var campo = f.querySelector('input');
    function fim(r) { f.remove(); document.removeEventListener('keydown', tecla, true); if (r) ok(campo ? campo.value : undefined); else if (nao) nao(); }
    function tecla(e) { if (e.key === 'Escape') { e.preventDefault(); fim(false); } if (e.key === 'Enter' && campo && document.activeElement === campo) { e.preventDefault(); fim(true); } }
    f.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) fim(b.dataset.r === '1'); });
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(f);
    (campo || f.querySelector('[data-r="1"]')).focus();
  }
  A.confirmar = function (msg, ok, nao) { caixa(msg, false, ok, nao); };
  A.perguntarTexto = function (msg, ok, nao) { caixa(msg, true, ok, nao); };
  A.toast = function (msg, ms) {
    var t = A.$('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show');
    clearTimeout(A._tt); A._tt = setTimeout(function () { t.classList.remove('show'); }, ms || 4000);
  };

  // ------------------------------------------------------------ modelos em notação compacta
  /* Cada linha vira um parágrafo:
     "# T" título centralizado em negrito | "## T" centralizado em negrito | "= t" centralizado | "> t" justificado com recuo
     "| t" justificado sem recuo | "< t" à esquerda | "-> t" à direita | "." ou linha vazia = parágrafo vazio
     "@ NOME | FUNÇÃO" bloco de assinatura | "[[grupo]]" ... "[[/grupo]]" repete para cada item (ou condicional; "[[!k]]" = se vazio)
     Dentro do texto: **negrito**, ==trecho a redigir (amarelo)==, {campo}, {#campo}só se houver{/campo} */
  function segs(txt, negritoTudo) {
    var out = [], re = /(\*\*[\s\S]+?\*\*|==[\s\S]+?==)/g, ult = 0, m;
    while ((m = re.exec(txt))) {
      if (m.index > ult) out.push([txt.slice(ult, m.index), negritoTudo ? 1 : 0, 0]);
      if (m[0].charAt(0) === '*') out.push([m[0].slice(2, -2), 1, 0]); else out.push([m[0].slice(2, -2), negritoTudo ? 1 : 0, 1]);
      ult = re.lastIndex;
    }
    if (ult < txt.length) out.push([txt.slice(ult), negritoTudo ? 1 : 0, 0]);
    return out;
  }
  A.compilarModelo = function (texto) {
    var pars = [];
    String(texto).replace(/\r/g, '').split('\n').forEach(function (l) {
      var s = l.replace(/^\s+/, '');
      if (!s || s === '.') { pars.push({ a: 'l', s: [] }); return; }
      var m;
      if ((m = s.match(/^\[\[(\/?)(!?\w+)\]\]$/))) { pars.push(m[1] ? { bloco: m[2] } : { bloco: m[2], abre: 1 }); return; }
      if (s.indexOf('@ ') === 0) {
        var p = s.slice(2).split('|');
        pars.push({ a: 'c', s: [['_______________________________________________', 0, 0]] });
        pars.push({ a: 'c', s: segs(p[0].trim(), true) });
        if (p[1]) pars.push({ a: 'c', s: segs(p[1].trim()) });
        return;
      }
      if (s.indexOf('## ') === 0) { pars.push({ a: 'c', s: segs(s.slice(3), true) }); return; }
      if (s.indexOf('# ') === 0) { pars.push({ a: 'c', t: 1, s: segs(s.slice(2), true) }); return; }
      if (s.indexOf('-> ') === 0) { pars.push({ a: 'r', s: segs(s.slice(3)) }); return; }
      var tipo = { '=': 'c', '>': 'j', '|': 'j', '<': 'l' }[s.charAt(0)];
      if (tipo && s.charAt(1) === ' ') { var o = { a: tipo, s: segs(s.slice(2)) }; if (s.charAt(0) === '>') o.i = 1; pars.push(o); return; }
      pars.push({ a: 'j', i: 1, s: segs(s) });
    });
    return pars;
  };

  // ------------------------------------------------------------ registro de procedimentos
  window.MODELOS = window.MODELOS || {};
  A.PROCS = {}; A.ORDEM = [];
  A.registrar = function (p) {
    p.fases = p.fases || []; p.campos = p.campos || []; p.grupos = p.grupos || []; p.modelos = p.modelos || {};
    Object.keys(p.modelos).forEach(function (k) {
      var m = p.modelos[k], id = p.id + '-' + k;
      window.MODELOS[id] = { id: id, proc: p.id, titulo: m.titulo, arquivo: m.arquivo || m.titulo, por: m.por || null, oitiva: !!m.oitiva,
        orientacao: m.orientacao || '', original: m.original || '', paragrafos: A.compilarModelo(m.texto || '') };
    });
    p.fases.forEach(function (f) { f.passos.forEach(function (ps) { if (ps.modelo && ps.modelo.indexOf(p.id + '-') !== 0) ps.modelo = p.id + '-' + ps.modelo; }); });
    A.PROCS[p.id] = p; A.ORDEM.push(p.id);
  };
  A.modelo = function (id) { return window.MODELOS[String(id).split('@')[0]]; };
  A.proc = function () { return A.PROCS[A.estado && A.estado.proc] || null; };

  // ------------------------------------------------------------ armazenamento com privacidade
  var PRE = 'bizu34-', K_UNI = PRE + 'unidade', K_PREF = PRE + 'pref', K_CHAVE = PRE + 'chave-ia', K_CLAUDE = PRE + 'chave-claude', K_ATUAL = PRE + 'atual';
  function kProc(id) { return PRE + 'proc-' + id; }
  var LIMITE_H = 72;
  function ler(store, k) { try { return JSON.parse(store.getItem(k) || 'null'); } catch (e) { return null; } }
  function gravar(store, k, v) { try { store.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }
  function apagar(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* ignora */ } }

  A.novoEstado = function (procId) {
    var p = A.PROCS[procId] || { grupos: [] }, g = {};
    p.grupos.forEach(function (gr) { if (gr.lista) { g[gr.k] = []; for (var i = 0; i < (gr.min || 1); i++) g[gr.k].push({}); } else g[gr.k] = {}; });
    return { versao_schema: 1, proc: procId, dados: Object.assign({}, p.padrao || {}), grupos: g, pecas: {}, feitos: {}, barema: {}, alertas: {}, atualizado: Date.now() };
  };
  A.pref = Object.assign({ persistir: false, ia: 'off', ia_termo: false, anonimizar: true, gemini_modelo: 'gemini-flash-latest', claude_modelo: 'claude-sonnet-5-5', ia_colar: 'gemini',
    abrir_em: 'perguntar', incluir_orientacoes: false, alertas: false, google_client_id: '' }, ler(localStorage, K_PREF) || {});
  A.salvarPref = function () { gravar(localStorage, K_PREF, A.pref); };
  function store() { return A.pref.persistir ? localStorage : sessionStorage; }

  A.carregarUnidade = function () { A.unidade = ler(localStorage, K_UNI) || Object.assign({}, window.UNIDADES[0]); if (A.unidade.feriados == null) A.unidade.feriados = A.unidade.id === '34bpm' ? window.UNIDADES[0].feriados : ''; };
  A.lerProc = function (id) {
    var e = ler(store(), kProc(id));
    if (e && A.pref.persistir && e.atualizado && Date.now() - e.atualizado > LIMITE_H * 3600e3) { apagar(kProc(id)); A._expirou = true; return null; }
    return e;
  };
  A.abrirProc = function (id) {
    var e = A.lerProc(id), novo = A.novoEstado(id);
    A.estado = e ? Object.assign(novo, e, { grupos: Object.assign(novo.grupos, e.grupos || {}) }) : novo;
    try { sessionStorage.setItem(K_ATUAL, id); } catch (er) { /* ignora */ }
  };
  A.procAnterior = function () { try { return sessionStorage.getItem(K_ATUAL) || ''; } catch (e) { return ''; } };
  A.fecharProc = function () { A.estado = null; try { sessionStorage.removeItem(K_ATUAL); } catch (e) { /* ignora */ } };
  A.emAndamento = function (id) { var e = ler(store(), kProc(id)); return !!(e && e.atualizado && Object.keys(e.dados || {}).some(function (k) { return e.dados[k]; })); };
  A.salvar = function () { if (!A.estado) return; A.estado.atualizado = Date.now(); gravar(store(), kProc(A.estado.proc), A.estado); };
  A.salvarUnidade = function () { gravar(localStorage, K_UNI, A.unidade); };
  A.mudarPersistencia = function (on) {
    var tudo = A.ORDEM.map(function (id) { return [id, ler(store(), kProc(id))]; });
    A.ORDEM.forEach(function (id) { apagar(kProc(id)); });
    A.pref.persistir = !!on; A.salvarPref();
    tudo.forEach(function (x) { if (x[1]) gravar(store(), kProc(x[0]), x[1]); });
    var ch = A.chaveIA(); apagar(K_CHAVE); if (ch) A.definirChaveIA(ch);
    var cc = A.chaveClaude(); apagar(K_CLAUDE); if (cc) A.definirChaveClaude(cc);
  };
  A.apagarProc = function () { apagar(kProc(A.estado.proc)); A.estado = A.novoEstado(A.estado.proc); };
  A.apagarTudo = function () { A.ORDEM.forEach(function (id) { apagar(kProc(id)); }); [K_UNI, K_PREF, K_CHAVE, K_CLAUDE, K_ATUAL].forEach(apagar); };
  A.chaveIA = function () { try { return store().getItem(K_CHAVE) || ''; } catch (e) { return ''; } };
  A.definirChaveIA = function (v) { try { if (v) store().setItem(K_CHAVE, v); else apagar(K_CHAVE); } catch (e) { /* ignora */ } };
  A.chaveClaude = function () { try { return store().getItem(K_CLAUDE) || ''; } catch (e) { return ''; } };
  A.definirChaveClaude = function (v) { try { if (v) store().setItem(K_CLAUDE, v); else apagar(K_CLAUDE); } catch (e) { /* ignora */ } };

  // ------------------------------------------------------------ contexto (dados -> campos dos modelos)
  function up(s) { return String(s || '').trim().replace(/\s+/g, ' ').toUpperCase(); }
  /* Nome próprio: se veio todo em maiúsculas ou todo em minúsculas, vira "Marcos Augusto dos Santos Carmo";
     se a pessoa digitou com maiúsculas e minúsculas, fica como digitou. */
  var PART = { da: 1, de: 1, di: 1, do: 1, du: 1, das: 1, dos: 1, e: 1, d: 1 };
  function nomeP(s) {
    s = String(s || '').trim().replace(/\s+/g, ' ');
    if (!s || (s !== s.toUpperCase() && s !== s.toLowerCase())) return s;
    return s.toLowerCase().split(' ').map(function (w, i) {
      if (i > 0 && PART[w]) return w;
      return w.split('-').map(function (x) { return x.replace(/^(d')?(.)/, function (m, d, c) { return (d || '') + c.toUpperCase(); }); }).join('-');
    }).join(' ');
  }
  function junta(arr) { arr = arr.filter(Boolean); return arr.length < 2 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1]; }
  function hora(h) { if (!h) return ''; var p = h.split(':'); return p[0] + 'h' + p[1] + 'min'; }
  function dataBR(iso) { return iso ? iso.slice(0, 10).split('-').reverse().join('/') : ''; }
  function postoT(p) { p = String(p || '').trim(); return p === 'Asp Of' ? 'Asp a Of' : p; }  // grafia correta: Aspirante a Oficial
  function pn(m) { return m && m.nome ? (postoT(m.posto) + ' PM ' + nomeP(m.nome)).trim() : ''; }
  A.fmt = { up: up, nome: nomeP, posto: postoT, junta: junta, hora: hora, dataBR: dataBR, pn: pn };

  function datas(c, k, iso) {
    if (!iso) return;
    var dt = new Date(iso.slice(0, 10) + 'T12:00:00'); if (isNaN(dt)) return;
    c[k] = dataBR(iso); c[k + '_ext'] = dt.getDate() + ' de ' + MESES[dt.getMonth()] + ' de ' + dt.getFullYear();
    c[k + '_dia_ext'] = cardinal(dt.getDate()); c[k + '_mes'] = MESES[dt.getMonth()]; c[k + '_ano'] = String(dt.getFullYear());
    c[k + '_ano_ext'] = anoExtenso(dt.getFullYear());
  }
  /* Campos de uma pessoa (militar ou civil) */
  var ORD_F = ['PRIMEIRA', 'SEGUNDA', 'TERCEIRA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÉTIMA', 'OITAVA', 'NONA', 'DÉCIMA'];
  var ORD_M = ['PRIMEIRO', 'SEGUNDO', 'TERCEIRO', 'QUARTO', 'QUINTO', 'SEXTO', 'SÉTIMO', 'OITAVO', 'NONO', 'DÉCIMO'];
  A.ctxPessoa = function (m, i) {
    m = m || {}; var o = {}, mil = !!m.posto, nome = nomeP(m.nome);
    Object.keys(m).forEach(function (k) {
      if (typeof m[k] !== 'string') return;
      var v = m[k].trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { datas(o, k, v); return; }
      if (/^\d{2}:\d{2}$/.test(v)) { o[k] = hora(v); return; }
      o[k] = v;
    });
    o.nome = nome; o.posto = postoT(m.posto);
    o.militar = mil ? 'sim' : ''; o.civil = mil || !nome ? '' : 'sim';
    o.posto_nome = mil ? pn(m) : nome;
    o.trat = mil ? pn(m) : (nome ? (m.sexo === 'F' ? 'Sra. ' : 'Sr. ') + nome : '');
    o.id = mil ? (m.num ? 'nº ' + String(m.num).trim() + ', ' : '') + pn(m) : (nome ? nome + (m.cpf ? ', CPF nº ' + m.cpf.trim() : '') : '');
    o.ass = nome ? (mil ? nome + ', ' + postoT(m.posto) + ' PM' : nome) : '';
    var q = [];
    if (mil) { q.push(o.id); if (m.unidade) q.push('lotado(a) no(a) ' + m.unidade.trim()); }
    else if (nome) {
      q.push(nome);
      if (m.nacionalidade) q.push(m.nacionalidade.trim()); if (m.estado_civil) q.push(m.estado_civil.trim());
      if (m.profissao) q.push(m.profissao.trim());
      if (m.nascimento) q.push('nascido(a) em ' + dataBR(m.nascimento));
      if (m.filiacao) q.push('filho(a) de ' + m.filiacao.trim());
      if (m.rg) q.push('RG nº ' + m.rg.trim()); if (m.cpf) q.push('CPF nº ' + m.cpf.trim());
      if (m.endereco) q.push('residente na ' + m.endereco.trim()); if (m.telefone) q.push('telefone ' + m.telefone.trim());
    }
    o.qualificacao = q.join(', ');
    if (m.nascimento) { o.nascimento = dataBR(m.nascimento); var n = new Date(m.nascimento); if (!isNaN(n)) o.idade = String(Math.floor((Date.now() - n) / 31557600000)); }
    if (i != null) { o.ordinal = ORD_F[i] || (i + 1) + 'ª'; o.ordinal_m = ORD_M[i] || (i + 1) + 'º'; o.n = String(i + 1); }
    return o;
  };

  A.enderecoUnidade = function (u, sep) {
    u = u || A.unidade;
    var cid = [u.cidade, u.uf].filter(Boolean).join('/');
    return [u.endereco, cid, u.cep ? 'CEP ' + u.cep : ''].filter(Boolean).join(sep || ', ');
  };

  A.contexto = function () {
    var e = A.estado, d = e.dados, u = A.unidade, p = A.proc(), c = {};
    Object.keys(d).forEach(function (k) { if (typeof d[k] === 'string') c[k] = d[k].trim(); });
    (p.campos || []).forEach(function (f) {
      var v = d[f.k];
      if (f.tipo === 'date') datas(c, f.k, v);
      else if (f.tipo === 'time') c[f.k] = hora(v);
      else if (f.tipo === 'reais' && v) { c[f.k] = reaisFmt(v); c[f.k + '_ext'] = reaisExtenso(v); }
    });
    var hoje = new Date(), iso = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
    datas(c, 'hoje', iso); datas(c, 'data_doc', d.data_doc || iso);
    c.cidade = d.cidade || u.cidade || '';
    c.unidade = u.nome || ''; c.unidade_sigla = u.sigla || ''; c.endereco_unidade = A.enderecoUnidade(u);
    c.rpm = u.cab_comando || ''; c.cmt_posto_nome = String(u.cmt || '').replace(/\s+/g, ' ').trim();
    c.fecho = 'Quartel em ' + (c.cidade || '__________') + ', ' + c.data_doc_ext + '.';
    c.sigla_proc = p.sigla;
    (p.grupos || []).forEach(function (g) {
      if (g.lista) {
        var arr = (e.grupos[g.k] || []).filter(function (x) { return x && x.nome; }).map(function (x, i) { return A.ctxPessoa(x, i); });
        c[g.k] = junta(arr.map(function (x) { return x.posto_nome; })); c[g.k + '_id'] = junta(arr.map(function (x) { return x.id; }));
        c[g.k + '_lista'] = arr; c[g.k + '_n'] = arr.length ? String(arr.length) : '';
        c[g.k + '_capa'] = arr.length ? arr[0].posto_nome + (arr.length > 1 ? ' e outros' : '') : '';
        c[g.k + '_varios'] = arr.length > 1 ? 'sim' : '';
        if (arr[0]) Object.keys(arr[0]).forEach(function (k) { c[g.k + '1_' + k] = arr[0][k]; });
      } else {
        var o = A.ctxPessoa(e.grupos[g.k] || {});
        Object.keys(o).forEach(function (k) { c[g.k + '_' + k] = o[k]; });
        c[g.k] = o.posto_nome;
      }
    });
    if (p.contexto) p.contexto(c, e, A);
    return c;
  };

  /* Cabeçalho da folha-modelo: 3ª linha conforme o procedimento */
  A.cabecalho = function () {
    var u = A.unidade, p = A.proc(), ref = '';
    if (p && p.cab_ref) {
      var c = A.contexto();
      ref = p.cab_ref.replace(/\{(\w+)\}/g, function (_, k) { return c[k] || '____'; });
    }
    return { cmd: ordinaisPorExtenso(u.cab_comando), uni: ordinaisPorExtenso(u.nome), port: ref };
  };

  // ------------------------------------------------------------ preenchimento dos modelos
  var VAZIO = '__________';
  function substituir(texto, ctx) {
    texto = texto.replace(/\{#(!?)(\w+)\}([\s\S]*?)\{\/\2\}/g, function (_, neg, k, dentro) {
      var tem = !!ctx[k] && !(Array.isArray(ctx[k]) && !ctx[k].length);
      if (ctx.__branco) return neg ? '' : dentro;
      return (neg ? !tem : tem) ? dentro : '';
    });
    var out = [], re = /\{(\w+)\}/g, ult = 0, m;
    while ((m = re.exec(texto))) {
      if (m.index > ult) out.push({ t: texto.slice(ult, m.index) });
      var v = ctx[m[1]];
      if (v === undefined || v === null || v === '' || Array.isArray(v)) out.push({ t: VAZIO, vazio: m[1] });
      else String(v).split('==').forEach(function (t, i) { if (t) out.push({ t: t, hl: i % 2 === 1 }); }); // ==trecho a redigir== também dentro dos valores
      ult = re.lastIndex;
    }
    if (ult < texto.length) out.push({ t: texto.slice(ult) });
    return out;
  }
  A.preencher = function (id, preencher) {
    var m = A.modelo(id); if (!m) return [];
    var ctx;
    if (preencher === false) ctx = { __branco: true };
    else {
      ctx = A.contexto();
      var partes = String(id).split('@');
      if (partes[1] != null && m.por) {
        var lista = (A.estado.grupos[m.por] || []), i = +partes[1];
        var pc = A.ctxPessoa(lista[i] || {}, i);
        Object.keys(pc).forEach(function (k) { ctx['p_' + k] = pc[k]; });
      }
    }
    function proc(lst, ctxAtual) {
      var out = [];
      for (var i = 0; i < lst.length; i++) {
        var p = lst[i];
        if (p.bloco) {
          var prof = 1, j = i + 1;
          for (; j < lst.length; j++) { if (lst[j].bloco === p.bloco) { prof += lst[j].abre ? 1 : -1; if (!prof) break; } }
          var interno = lst.slice(i + 1, j), neg = p.bloco.charAt(0) === '!', k = neg ? p.bloco.slice(1) : p.bloco, val = ctxAtual[k];
          var tem = Array.isArray(val) ? val.length > 0 : !!val;
          if (ctxAtual.__branco) { if (!neg) out = out.concat(proc(interno, ctxAtual)); }
          else if (neg) { if (!tem) out = out.concat(proc(interno, ctxAtual)); }
          else if (Array.isArray(val)) val.forEach(function (item) { var c2 = Object.assign({}, ctxAtual); Object.keys(item).forEach(function (kk) { c2['i_' + kk] = item[kk]; }); out = out.concat(proc(interno, c2)); });
          else if (tem) out = out.concat(proc(interno, ctxAtual));
          i = j; continue;
        }
        var sg = [];
        p.s.forEach(function (s) {
          substituir(s[0], ctxAtual).forEach(function (x) { sg.push({ t: x.t, b: !!s[1], hl: !!s[2] || !!x.vazio || !!x.hl, vazio: x.vazio || null }); });
        });
        out.push({ a: p.a, i: !!p.i, t: !!p.t, s: sg });
      }
      return out;
    }
    var pars = proc(m.paragrafos, ctx);
    pars.forEach(function (p, k) { p.id = 'p' + (k + 1); });
    return pars;
  };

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

  // ------------------------------------------------------------ roteiro
  /* Passos do procedimento, com as peças "por pessoa" desdobradas (uma por testemunha, sindicado etc.) */
  A.passos = function () {
    var p = A.proc(), out = []; if (!p) return out;
    p.fases.forEach(function (f) {
      f.passos.forEach(function (ps) {
        var m = ps.modelo && A.modelo(ps.modelo);
        if (m && m.por) {
          var lista = A.estado.grupos[m.por] || [{}], g = (p.grupos.filter(function (x) { return x.k === m.por; })[0] || {});
          (lista.length ? lista : [{}]).forEach(function (pes, i) {
            var nome = pes && pes.nome ? A.ctxPessoa(pes).posto_nome : (i + 1) + 'º(ª) ' + (g.rot || 'pessoa').toLowerCase();
            out.push(Object.assign({ fase: f.id, faseTitulo: f.titulo }, ps, { id: ps.id + '@' + i, modelo: ps.modelo + '@' + i, titulo: ps.titulo + ' – ' + nome, base_id: ps.id }));
          });
        } else out.push(Object.assign({ fase: f.id, faseTitulo: f.titulo }, ps));
      });
    });
    return out;
  };
  A.nomeArquivo = function (id) {
    var m = A.modelo(id), p = A.proc(), d = A.estado.dados;
    var ref = String(d.portaria || d.numero || d.reds || '').replace(/[^0-9A-Za-z.-]+/g, '-');
    var base = m.arquivo.replace(/[^0-9A-Za-zÀ-ÿ .-]+/g, '').replace(/\s+/g, ' ').trim();
    var pes = String(id).split('@')[1];
    if (pes != null && m.por) { var x = (A.estado.grupos[m.por] || [])[+pes]; base += ' - ' + (x && x.nome ? up(x.nome).split(' ')[0] : (+pes + 1)); }
    return base + ' - ' + p.sigla.replace(/[^0-9A-Za-z]+/g, '') + (ref ? ' ' + ref : '') + '.docx';
  };
})();
