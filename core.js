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
  var ORD_COND = ['PRIMEIRO', 'SEGUNDO', 'TERCEIRO', 'QUARTO', 'QUINTO', 'SEXTO'];
  var POSTO_EXT = { 'Cel': 'Coronel PM', 'Ten Cel': 'Tenente-Coronel PM', 'Maj': 'Major PM', 'Cap': 'Capitão PM', '1º Ten': '1º Tenente PM', '2º Ten': '2º Tenente PM', 'Asp Of': 'Aspirante a Oficial PM', 'Sub Ten': 'Subtenente PM', '1º Sgt': '1º Sargento PM', '2º Sgt': '2º Sargento PM', '3º Sgt': '3º Sargento PM', 'Cb': 'Cabo PM', 'Sd': 'Soldado PM' };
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
  // nomes no texto como no APF de referência do 34º BPM: "nº 137.028-7, 2º Ten PM Fulano de Tal"; em caixa alta só nas assinaturas e termos
  function tit(s) {
    return String(s || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR').replace(/(^|[\s(\/-])([a-zà-ÿ])/g, function (_, a, b) { return a + b.toLocaleUpperCase('pt-BR'); })
      .replace(/ (Da|De|Do|Das|Dos|E)(?= )/g, function (w) { return w.toLowerCase(); });
  }
  function pn(m) { return m && m.nome ? ((m.posto || '') + ' PM ' + tit(m.nome)).trim() : ''; }
  function pnU(m) { return m && m.nome ? ((m.posto || '') + ' PM ' + up(m.nome)).trim() : ''; }
  function idm(m) { return m && m.nome ? (m.num ? 'nº ' + String(m.num).trim() + ', ' : '') + pn(m) : ''; }
  function junta(arr) { arr = arr.filter(Boolean); return arr.length < 2 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1]; }
  function hora(h) { if (!h) return ''; var p = h.split(':'); return p[0] + 'h' + p[1] + 'min'; }
  function dataBR(iso) { return iso ? iso.split('-').reverse().join('/') : ''; }
  A.fmt = { up: up, tit: tit, pn: pn, pnU: pnU, idm: idm, junta: junta, hora: hora, dataBR: dataBR };

  A.enderecoUnidade = function (u, sep) {
    u = u || A.unidade;
    var cid = [u.cidade, u.uf].filter(Boolean).join('/');
    return [u.endereco, cid, u.cep ? 'CEP ' + u.cep : ''].filter(Boolean).join(sep || ', ');
  };


  /* Qualificação pronta para os termos (dados lidos do REDS); devolve '' quando não há dados */
  var GEN = { M: ['brasileiro', 'nascido', 'filho', 'portador', 'inscrito', 'residente e domiciliado'], F: ['brasileira', 'nascida', 'filha', 'portadora', 'inscrita', 'residente e domiciliada'] };
  function qualif(q, militar) {
    if (militar) return militar.num || militar.unidade ? [militar.num ? 'nº ' + militar.num : '', militar.unidade ? 'lotado no(a) ' + militar.unidade : ''].filter(Boolean).join(', ') : '';
    if (!q || !(q.cpf || q.rg || q.nascimento || q.filiacao || q.endereco)) return '';
    var g = GEN[q.sexo === 'F' ? 'F' : 'M'], fil = String(q.filiacao || '').split(/\s+e\s+/);
    return [g[0] + (q.estado_civil ? ', ' + q.estado_civil.toLowerCase().replace(/o$/, q.sexo === 'F' ? 'a' : 'o') : ''), q.nascimento ? g[1] + ' em ' + dataBR(q.nascimento) : '',
      q.naturalidade ? 'natural de ' + tit(q.naturalidade).replace(/ \/ /, '/').replace(/\/(\w\w)$/i, function (x) { return x.toUpperCase(); }) : '',
      q.filiacao ? g[2] + ' de ' + fil.map(tit).join(' e de ') : '', q.rg ? g[3] + ' da carteira de identidade nº ' + q.rg : '', q.cpf ? g[4] + ' no CPF sob o nº ' + q.cpf : '',
      q.endereco ? g[5] + ' na ' + q.endereco : '', q.telefone ? 'telefone ' + q.telefone : '', q.escolaridade ? 'com ' + q.escolaridade.toLowerCase().replace(/\s*\(.*\)/, '').replace(/\bmedio\b/, 'médio') : '']
      .filter(Boolean).join(', ');
  }
  var SEMQ_MIL = 'estado civil, data de nascimento, naturalidade, filiação, identidade, CPF, endereço e outros dados, se necessário';
  var SEMQ = 'posto ou graduação, Unidade, número de polícia – se militar, nacionalidade, estado civil, data de nascimento, naturalidade, filiação, identidade, CPF, endereço, profissão e outros dados, se necessário';
  A.qualificacao = qualif;
  A.contexto = function () {
    var e = A.estado, d = e.dados, u = A.unidade;
    var dt = d.data ? new Date(d.data + 'T12:00:00') : null;
    var cond = e.conduzidos.filter(function (c) { return c.nome; });
    var test = e.testemunhas.filter(function (t) { return t.nome; });
    var temOf = !!String(d.ofendido || '').trim();
    var ofq = d.ofendido_q && up(d.ofendido_q.nome) === up(d.ofendido) ? d.ofendido_q : null;
    var c = {
      cidade: d.cidade || u.cidade || '', portaria: d.portaria, reds: d.reds, ajme: d.ajme, artigos: d.artigos,
      sintese_fato: d.fato, sintese_fato_min: String(d.fato || '').trim().replace(/[.;]+$/, '').replace(/^([A-ZÀ-Ú])(?=[a-zà-ÿ ])/, function (c) { return c.toLowerCase(); }), local_fato: d.local_fato,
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
        var qq = t.posto ? qualif(null, t) : qualif(t.q);
        return { nome: t.posto ? pnU(t) : up(t.nome), ordinal: ORD_TEST[i] || (i + 1) + 'ª', abertura: i === 0 ? 'Em seguida' : 'Na sequência', secao: (temOf ? 3 : 2) + i,
          qualif: qq, semq: t.posto ? (qq ? ', ' : '') + SEMQ_MIL : (qq ? '' : SEMQ), letra: 'abcdefghij'.charAt(i) || String(i + 1), id: t.posto ? idm(t) : tit(t.nome),
          fim: i === test.length - 1 ? '.' : ';' };
      }),
      conduzidos: cond.map(function (c, i) {
        var u = c.unidade || A.unidade.nome || '';
        return { nome: up(c.nome), pn: pn(c), id: idm(c), ordinal: ORD_COND[i] || (i + 1) + 'º', letra: 'abcdefghij'.charAt(i), letra_num: String(i + 1),
          qualif: [POSTO_EXT[c.posto] || (c.posto ? c.posto + ' PM' : ''), c.num ? 'nº de polícia ' + c.num : '', u ? 'lotado no(a) ' + u : ''].filter(Boolean).join(', '),
          semq: ', ' + SEMQ_MIL, fim: i === cond.length - 1 ? '.' : ';' };
      }),
      conduzidos_lista: (function () { var l = cond.map(function (c) { return 'o ' + idm(c); }); var mesma = cond.length > 1 && cond.every(function (x) { return x.unidade && x.unidade === cond[0].unidade; });
        return (l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ', e ' + l[l.length - 1]) + (mesma ? ', ' + (cond.length === 2 ? 'ambos' : 'todos') + ' do(a) ' + cond[0].unidade : cond.length === 1 && cond[0].unidade ? ', do(a) ' + cond[0].unidade : ''); })(),
      conduzidos_desfavor: cond.length > 1 ? 'dos militares ' + junta(cond.map(idm)) : cond.length ? 'do militar ' + idm(cond[0]) : '',
      conduzidos_envolvidos: cond.length > 1 ? 'Os militares envolvidos, ' + junta(cond.map(idm)) + ',' : cond.length ? 'O militar envolvido, ' + idm(cond[0]) + ',' : '',
      sem_apreensao: !(e.reds_lido && (e.reds_lido.materiais || []).some(function (m) { return /APREENDID|ARRECADAD/i.test(m.situacao || ''); })),
      ambos: cond.length === 2 ? 'ambos ' : cond.length > 2 ? 'todos ' : '',
      cmt_assin: A.assinaturaTexto ? A.assinaturaTexto(u.cmt || '') : String(u.cmt || '').toUpperCase(),
      cmt_tratamento: /\b(a|senhora|sra\.?)\b/i.test(u.cmt_trat || '') ? 'Senhora' : 'Senhor',
      presidente_nome_posto: d.presidente && d.presidente.nome ? tit(d.presidente.nome) + (d.presidente.posto ? ', ' + d.presidente.posto + ' PM' : '') : '',
      escrivao_num: (d.escrivao || {}).num || '',
      sei: d.sei || (u.sigla ? 'PMMG/' + ((String(u.cab_comando || '').match(/(\d+)\s*ª?\s*(?:RPM|REGI)/i) || [])[1] || (/PRIMEIRA/i.test(u.cab_comando || '') ? '1' : '')) + 'RPM/' + u.sigla : '').replace('PMMG/RPM/', 'PMMG/'),
      apreensoes: (e.reds_lido && e.reds_lido.materiais || []).filter(function (m) { return /APREENDID|ARRECADAD/i.test(m.situacao || ''); }).map(function (m, i) {
        return { item: 'ITEM ' + ('0' + (i + 1)).slice(-2), desc: [tit(m.objeto), m.marca, m.cor ? 'cor ' + String(m.cor).toLowerCase() : '', m.info ? String(m.info).toLowerCase() : ''].filter(Boolean).join(', ') };
      }),
      condutor_qualif: qualif(null, d.condutor || {}), condutor_semq: (qualif(null, d.condutor || {}) ? ', ' : '') + SEMQ_MIL, condutor_semq_txt: (qualif(null, d.condutor || {}) ? ', ' : '') + SEMQ_MIL, condutor_pnU: pnU(d.condutor),
      escrivao_nome_posto: d.escrivao && d.escrivao.nome ? tit(d.escrivao.nome) + (d.escrivao.posto ? ', ' + d.escrivao.posto + ' PM' : '') : '',
      ofendido_qualif: qualif(ofq), ofendido_semq: qualif(ofq) ? '' : SEMQ,
      ofendido_tit: tit(d.ofendido),
      conduzidos_frase: cond.length > 1 ? 'os conduzidos, ' + junta(cond.map(idm)) + (cond.every(function (x) { return x.unidade && x.unidade === cond[0].unidade; }) ? ', ambos lotados no(a) ' + cond[0].unidade : '')
        : cond.length ? 'o conduzido, ' + idm(cond[0]) + (cond[0].unidade ? ', lotado no(a) ' + cond[0].unidade : '') : '',
      foi_foram: cond.length > 1 ? 'foram apresentados' : 'foi apresentado', conduzidos_plural: cond.length > 1 ? 'os conduzidos' : 'o conduzido', presos: cond.length > 1 ? 'presos' : 'preso',
      data_fato_curta: dataBR(d.data_fato), data_apres_curta: dataBR(d.data),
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
