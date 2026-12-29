/* BASE 34 – pesquisa única em todas as bases dos sites do 34º BPM.
 *   acervo  : 226 normas e materiais da Doutrina Operacional (motor de busca da própria Doutrina)
 *   leis    : CP, CPM e leis especiais (Assessor Jurídico)
 *   diao    : naturezas da DIAO e o que fazer em cada uma (Assessor Jurídico)
 *   juris   : jurisprudência e doutrina usadas em soluções do NJD (compilação)
 *   njd     : respostas prontas do NJD (Bizu do Encarregado)
 * Tudo é lido do próprio site (apf-34bpm.github.io), no aparelho; nada é enviado.
 * Uso: BASE34.abrir('texto')  ·  BASE34.buscar(q, {fontes, limite})  ·  BASE34.trechosDoCaso(textoDoFato)  ·  BASE34.textoParaIA(lista)
 * Este arquivo tem cópias no Bizu e na Doutrina: altere as três. */
(function () {
  'use strict';
  if (window.BASE34) return;
  var RAIZ = window.BASE34_RAIZ || (/(^|\.)apf-34bpm\.github\.io$/.test(location.hostname) ? location.origin + '/' : 'https://apf-34bpm.github.io/');
  var U = { dout: window.BASE34_DOUT || RAIZ + 'doutrina-operacional/', ass: RAIZ + 'assessor-juridico/', bizu: RAIZ + 'bizu-do-encarregado/' };
  var FONTES = {
    acervo: { nome: 'Doutrina Operacional', ic: '📚', cor: '#A08F63' },
    leis: { nome: 'Leis e códigos', ic: '⚖️', cor: '#2F5E8C' },
    juris: { nome: 'Jurisprudência (NJD)', ic: '🏛️', cor: '#6B4E9B' },
    njd: { nome: 'Respostas do NJD', ic: '💬', cor: '#2E7D4F' },
    diao: { nome: 'DIAO', ic: '🗂️', cor: '#AB2328' }
  };

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var cacheJ = {};
  function json(url) { return cacheJ[url] || (cacheJ[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })); }
  function script(url) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

  /* ---------------------------------------------------------------- sinônimos e gírias (os mesmos da Doutrina) */
  var SIN = null;
  function sinonimos() {
    // lido como texto (sem executar código de outro site): pares 'gíria':'termos da norma' do bloco sinonimos
    return SIN || (SIN = fetch(U.dout + 'conteudo.js').then(function (r) { return r.text(); }).then(function (src) {
      var i = src.indexOf('sinonimos:'), j = src.indexOf('\n},', i), o = {}, m, re = /'([^']+)'\s*:\s*'([^']*)'/g;
      if (i < 0) return o; var bloco = src.slice(i, j > i ? j : i + 60000);
      while ((m = re.exec(bloco))) o[m[1]] = m[2];
      return o;
    }).catch(function () { return {}; }));
  }
  function expandir(q, S) {
    var n = ' ' + norm(q).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ', out = [], pal = n.split(' ').filter(function (w) { return w.length > 3; });
    Object.keys(S).forEach(function (k) {
      var nk = norm(k);
      if (n.indexOf(' ' + nk + ' ') >= 0 || (nk.indexOf(' ') < 0 && nk.length >= 5 && pal.some(function (w) { return w.slice(0, 5) === nk.slice(0, 5) && (w.indexOf(nk.slice(0, nk.length - 1)) === 0 || nk.indexOf(w.slice(0, w.length - 2)) === 0); })))
        out.push(S[k]);
    });
    return out.filter(function (v, i) { return out.indexOf(v) === i; });
  }

  /* ---------------------------------------------------------------- acervo da Doutrina (motor de busca dela, em segundo plano) */
  var W = null, docs = [], pedidos = {}, seq = 0, prontoNormas = null, prontoTudo = null, falhaAcervo = null;
  function iniciarAcervo() {
    if (prontoNormas) return prontoNormas;
    var okN, okT, no;
    prontoNormas = new Promise(function (a, b) { okN = a; no = b; }); prontoTudo = new Promise(function (a) { okT = a; });
    try {
      var mesmo = new URL(U.dout, location.href).origin === location.origin;
      W = mesmo ? new Worker(U.dout + 'search-worker.js')
        : new Worker(URL.createObjectURL(new Blob(['self.BASE_DOUT=' + JSON.stringify(U.dout) + ';importScripts(' + JSON.stringify(U.dout + 'search-worker.js') + ');'], { type: 'text/javascript' })));
    } catch (e) { falhaAcervo = String(e); no(e); okT(); return prontoNormas; }
    W.onmessage = function (e) {
      var m = e.data;
      if (m.tipo === 'catalogo') docs = m.cat.docs;
      else if (m.tipo === 'pronto') { if (m.grupo === 'normas') okN(); else okT(); }
      else if (m.tipo === 'erro') { falhaAcervo = m.msg; no(new Error(m.msg)); okT(); }
      else if (m.tipo === 'resultado' && pedidos[m.id]) { pedidos[m.id](m); delete pedidos[m.id]; }
    };
    W.onerror = function (e) { falhaAcervo = 'erro ao abrir o acervo'; no(e); okT(); };
    W.postMessage({ tipo: 'iniciar', base: U.dout });
    return prontoNormas;
  }
  function trechoEm(t, termos, tam) {
    t = String(t || '').replace(/\s+/g, ' '); var n = norm(t), pos = -1;
    termos.some(function (x) { var i = n.indexOf(norm(x).slice(0, Math.max(4, x.length - 2))); if (i >= 0) { pos = i; return true; } });
    var ini = Math.max(0, (pos < 0 ? 0 : pos) - Math.round(tam * .3)), s = t.slice(ini, ini + tam);
    if (ini > 0) s = '…' + s.replace(/^\S*\s/, ''); if (ini + tam < t.length) s = s.replace(/\s\S*$/, '') + '…';
    return s;
  }
  function linkAcervo(d, p, q) { return U.dout + (d.pdf ? '#/pdf?k=' + d.k + '&p=' + p + '&q=' + encodeURIComponent(String(q).slice(0, 60)) : '#/busca?q=' + encodeURIComponent(String(q).slice(0, 80))); }
  function buscarAcervo(q, ex, limite, pref) {
    return iniciarAcervo().then(function () {
      return new Promise(function (ok) { var id = ++seq; pedidos[id] = ok; W.postMessage({ tipo: 'buscar', id: id, q: q, expandir: ex, limite: limite * 3, pref: pref || [] }); });
    }).then(function (m) {
      var vistos = {}, out = [];
      (m.res || []).forEach(function (r) {
        var d = docs[r.d]; if (!d || out.length >= limite) return;
        var ch = d.k + ':' + r.p; if (vistos[ch]) return; vistos[ch] = 1;
        out.push({ fonte: 'acervo', titulo: d.n, ref: d.n + (r.p ? ', p. ' + r.p : ''), doc: d.n, k: d.k, pag: r.p, txt: trechoEm(r.t, (m.termos || []).concat(r.match || []), 420), completo: r.t, link: linkAcervo(d, r.p, q), score: r.score, rel: r.rel });
      });
      return out;
    });
  }

  /* ---------------------------------------------------------------- bases do Assessor e do Bizu (índice simples no aparelho) */
  var IDX = {}, prontoIdx = {};
  function indiceDe(nome) {
    if (prontoIdx[nome]) return prontoIdx[nome];
    var B = window.BUSCA ? Promise.resolve() : script(U.ass + 'busca.js');
    return (prontoIdx[nome] = B.then(function () {
      var I = window.BUSCA.Indice;
      if (nome === 'leis') return json(U.ass + 'base/leis.json').then(function (L) {
        var lista = L.cp.concat(L.cpm).map(function (x) { return { lei: /^CPM/.test(x.id) ? 'CPM' : 'CP', id: x.id, r: x.r, t: x.t, url: (L.links || {})[/^CPM/.test(x.id) ? 'CPM' : 'CP'] }; })
          .concat(L.esp.map(function (x) { return { lei: x.lei, id: x.id, r: x.nome, t: x.t + (x.pena ? ' Pena: ' + x.pena + '.' : ''), kw: x.kw, url: x.url }; }));
        IDX.leis = new I(lista, [['r', 4], ['kw', 4], ['t', 1]]); return IDX.leis;
      });
      if (nome === 'diao') return json(U.ass + 'base/diao.json').then(function (D) { IDX.diao = new I(D.diao, [['n', 5], ['c', 3], ['t', 1]]); return IDX.diao; });
      if (nome === 'juris') return json(U.ass + 'base/jurisprudencia.json').then(function (J) { IDX.juris = new I(J.temas, [['titulo', 6], ['t', 1]]); return IDX.juris; });
      if (nome === 'njd') return json(U.bizu + 'base/njd.json').then(function (N) { IDX.njd = new I(N.itens, [['p', 5], ['r', 2], ['b', 1]]); return IDX.njd; });
    }));
  }
  var GERAIS = {}; 'para pela pelo como quando qual quais onde sobre fazer feito deve pode posso caso casos uso usar usado policia policial militar militares pessoa pessoas forma'.split(' ').forEach(function (w) { GERAIS[w] = 1; });
  function buscarIdx(nome, q, ex, limite) {
    return indiceDe(nome).then(function (ix) {
      var qq = q + (ex.length ? ' ' + ex.join(' ') : '');
      var r = ix.buscar(qq, limite * 3), top = r.length ? r[0]._s : 0;
      // só o que contém de fato alguma palavra forte da pergunta (ou da expansão)
      var fortes = (norm(q).match(/[a-z0-9]{4,}/g) || []).filter(function (w) { return !GERAIS[w]; }).map(function (w) { return w.slice(0, Math.min(5, w.length)); });
      var fortesEx = (norm(ex.join(' ')).match(/[a-z0-9]{5,}/g) || []).filter(function (w) { return !GERAIS[w]; }).map(function (w) { return w.slice(0, 5); });
      return r.filter(function (x) {
        if (x._s < Math.max(3, top * 0.6)) return false;
        var tx = norm([x.r, x.n, x.c, x.titulo, x.p, x.t, x.kw].filter(Boolean).join(' '));
        return !fortes.length || fortes.some(function (w) { return tx.indexOf(w) >= 0; }) || fortesEx.filter(function (w) { return tx.indexOf(w) >= 0; }).length >= 2;
      }).slice(0, limite).map(function (x) {
        if (nome === 'leis') return { fonte: 'leis', titulo: x.id + ' – ' + x.r, ref: x.id + (x.lei && !/^CP/.test(x.lei) ? ' (' + x.lei + ')' : ''), txt: trechoEm(x.t, [q], 420), completo: x.t, link: x.url || U.ass, score: x._s };
        if (nome === 'diao') return { fonte: 'diao', titulo: x.c + ' – ' + x.n, ref: 'DIAO ' + x.c, txt: trechoEm(x.t, [q], 380), completo: x.t, link: U.ass, score: x._s };
        if (nome === 'juris') return { fonte: 'juris', titulo: x.titulo, ref: 'Compilação de jurisprudência do NJD, tema ' + x.n, txt: trechoEm(x.t, [q], 480), completo: x.t, link: U.bizu, score: x._s };
        return { fonte: 'njd', titulo: x.p, ref: 'NJD' + (x.b ? ' – ' + x.b : ''), txt: x.r, completo: x.r + (x.b ? ' (' + x.b + ')' : ''), link: U.bizu, score: x._s };
      });
    }).catch(function () { return []; });
  }

  /* ---------------------------------------------------------------- busca geral */
  var TODAS = ['acervo', 'leis', 'juris', 'njd', 'diao'];
  function buscar(q, op) {
    op = op || {}; var fontes = op.fontes || TODAS, lim = op.limite || 6;
    return sinonimos().then(function (S) {
      var ex = expandir(q, S).concat(op.expandir || []);
      return Promise.all(fontes.map(function (f) {
        return (f === 'acervo' ? buscarAcervo(q, ex, op.limiteAcervo || lim, op.pref).catch(function () { return []; }) : buscarIdx(f, q, ex, lim)).then(function (r) { return [f, r]; });
      })).then(function (par) { var o = { q: q, expandido: ex, fontes: {} }; par.forEach(function (p) { o.fontes[p[0]] = p[1]; }); if (falhaAcervo) o.falhaAcervo = falhaAcervo; return o; });
    });
  }

  /* ---------------------------------------------------------------- temas do fato (para fundamentar peças) */
  var TEMAS = [
    { re: /bast[aã]o|tonfa|cassetete|cacetete|porrete|cacete/, q: 'emprego do bastão princípios uso legal necessidade proporcionalidade', t: 'Bastão / tonfa', forca: 1, pref: ['d005'] },
    { re: /spray|pimenta|espargidor|agente[s]? qu[ií]mico|g[aá]s lacrimog|g[aá]s de pimenta|\bgranada|muni[cç][aã]o qu[ií]mica|\bgas\b|\bg[aá]s\b/, q: 'emprego de agentes químicos espargidor OC CS', t: 'Agentes químicos', forca: 1, pref: ['d077'] },
    { re: /taser|spark|choque el[eé]trico|el[eé]trico incapacitante|arma de condutividade/, q: 'dispositivo elétrico incapacitante emprego', t: 'Dispositivo elétrico (Spark/Taser)', forca: 1, pref: ['d077'] },
    { re: /bala de borracha|elast[oô]mero|muni[cç][aã]o de impacto|impacto controlado|calibre 12 n[aã]o letal|menos letal|menor potencial/, q: 'munição de impacto controlado elastômero menor potencial ofensivo', t: 'Munição de impacto controlado', forca: 1, pref: ['d077'] },
    { re: /algem/, q: 'uso de algemas súmula vinculante 11 algemação', t: 'Algemas', forca: 1, pref: ['d058', 'd055', 'd078'] },
    { re: /disparo|atirou|atirar|efetuou tiro|tiros|arma de fogo|baleado|alvejad|troca de tiros|confronto armado/, q: 'uso de arma de fogo disparo força letal legítima defesa', t: 'Arma de fogo / disparo', forca: 1, pref: ['d054', 'd082'] },
    { re: /imobiliz|conten[cç][aã]o|for[cç]a f[ií]sica|empurr|derrub|chave de bra[cç]o|m[aã]os livres|uso da for[cç]a|resist[eê]ncia|resistiu/, q: 'uso diferenciado da força níveis de força controle de contato resistência', t: 'Uso da força física', forca: 1, pref: ['d054', 'd078'] },
    { re: /abordag|busca pessoal|revista|baculejo|enquadr|fundada suspeita/, q: 'fundada suspeita busca pessoal abordagem', t: 'Abordagem e busca pessoal', pref: ['d048', 'd055'] },
    { re: /domic[ií]lio|resid[eê]ncia|entrou na casa|ingresso|invas[aã]o de domic/, q: 'ingresso em domicílio sem mandado flagrante delito consentimento', t: 'Ingresso em domicílio', pref: ['d048'] },
    { re: /surto|transtorno mental|sa[uú]de mental|psiqui|agitad/, q: 'pessoa em surto de saúde mental abordagem', t: 'Pessoa em surto', pref: ['d199'] },
    { re: /persegui[cç]|fuga|evadiu|empreendeu fuga|acompanhamento t[aá]tico|cerco/, q: 'acompanhamento veículo em fuga cerco bloqueio', t: 'Perseguição / fuga' },
    { re: /escolta|condu[cç][aã]o do preso|compartimento de presos|cofre da viatura/, q: 'condução de preso escolta compartimento viatura', t: 'Condução e escolta', pref: ['d058'] },
    { re: /\bc[aã]es?\b|k-?9|canil|cinot[eé]cnic/, q: 'policiamento com cães emprego do cão', t: 'Emprego de cães', pref: ['d205'] },
    { re: /multid[aã]o|tumulto|dist[uú]rbio|manifesta[cç]|controle de massa|baile|evento/, q: 'controle de distúrbios civis multidão evento', t: 'Multidões e eventos', pref: ['d006'] },
    { re: /les[aã]o corporal|escoria|ferimento|lesionad|hematoma/, q: 'uso da força lesão corporal proporcionalidade', t: 'Lesões', forca: 1, pref: ['d054'] }
  ];
  function temasDoFato(txt) { var n = norm(txt); return TEMAS.filter(function (t) { return t.re.test(n); }); }
  /* Procura, para cada tema do fato, os trechos das normas e da jurisprudência que o fundamentam. */
  function trechosDoCaso(txt, op) {
    op = op || {}; var ts = temasDoFato(txt);
    if (!ts.length) return Promise.resolve({ temas: [], itens: [] });
    var buscas = ts.map(function (t) { return buscar(t.q, { fontes: ['acervo'], limiteAcervo: op.porTema || 2, pref: t.pref }); });
    if (ts.some(function (t) { return t.forca; })) {
      buscas.push(buscar('uso diferenciado da força níveis de força proporcionalidade necessidade legalidade', { fontes: ['acervo'], limiteAcervo: 2, pref: ['d054'] }));
      buscas.push(buscar('excludente de ilicitude uso da força legítima defesa estrito cumprimento', { fontes: ['juris'], limite: 2 }));
    }
    return Promise.all(buscas).then(function (rs) {
      var vist = {}, itens = [];
      rs.forEach(function (r, i) { Object.keys(r.fontes).forEach(function (f) { r.fontes[f].forEach(function (x) { var k = x.ref + x.txt.slice(0, 40); if (vist[k]) return; vist[k] = 1; x.tema = ts[i] ? ts[i].t : 'Uso da força'; itens.push(x); }); }); });
      return { temas: ts.map(function (t) { return t.t; }), itens: itens.slice(0, op.limite || 12) };
    });
  }
  /* Normas da Doutrina ligadas a um fato qualquer (temas de uso da força + busca pelo próprio texto) */
  function normasDoFato(txt, op) {
    op = op || {};
    return Promise.all([trechosDoCaso(txt, { porTema: 1, limite: 6 }), buscar(String(txt).slice(0, 400), { fontes: ['acervo'], limiteAcervo: op.limite || 4 })]).then(function (r) {
      var vist = {}, out = [];
      r[0].itens.concat(r[1].fontes.acervo || []).forEach(function (x) { if (x.fonte !== 'acervo' && x.fonte !== 'juris') return; var k = x.ref; if (vist[k]) return; vist[k] = 1; out.push(x); });
      return out.slice(0, op.max || 6);
    });
  }
  function textoParaIA(itens, max, cab) {
    if (!itens || !itens.length) return '';
    max = max || 900;
    return '\n\n' + (cab || 'TRECHOS DAS BASES DO 34º BPM (Doutrina Operacional, leis e jurisprudência). Use-os para FUNDAMENTAR o uso de cada meio/técnica citado nos autos (bastão, agentes químicos, algemas, arma de fogo etc.), '
      + 'citando sempre o documento e a página como estão aqui; não invente trechos nem páginas:') + '\n'
      + itens.map(function (x, i) { var t = String(x.completo || x.txt).replace(/\s+/g, ' '); return '[B' + (i + 1) + '] (' + (x.tema ? x.tema + ' – ' : '') + x.ref + '): ' + (t.length > max ? t.slice(0, max) + '…' : t); }).join('\n');
  }

  /* ---------------------------------------------------------------- tela de pesquisa */
  var CSS = '.b34-ov{position:fixed;inset:0;background:rgba(20,19,18,.55);z-index:99990;display:flex;align-items:flex-end;justify-content:center}' +
    '.b34{background:#fbf9f4;color:#2b2a29;width:min(760px,100%);max-height:92vh;border-radius:18px 18px 0 0;display:flex;flex-direction:column;box-shadow:0 -10px 40px rgba(0,0,0,.35);font:15px/1.45 Rawline,system-ui,sans-serif}' +
    '@media(min-width:800px){.b34-ov{align-items:center}.b34{border-radius:18px;max-height:88vh}}' +
    '.b34-cab{padding:14px 16px 10px;border-bottom:1px solid #e6dfcf}.b34-cab h2{margin:0 0 8px;font:700 26px/1 Teko,Rawline,sans-serif;letter-spacing:.3px;display:flex;justify-content:space-between;align-items:center}' +
    '.b34-cab h2 button{border:0;background:#efe9dc;border-radius:10px;font-size:18px;padding:4px 10px;cursor:pointer}' +
    '.b34-f{display:flex;gap:8px}.b34-f input{flex:1;min-width:0;padding:11px 12px;border:1px solid #cfc5ae;border-radius:10px;font:inherit;background:#fff}.b34-f button{padding:0 16px;border:0;border-radius:10px;background:#373435;color:#fff;font-weight:700;cursor:pointer}' +
    '.b34-ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.b34-ch label{font-size:12.5px;border:1px solid #d9cfb9;border-radius:99px;padding:3px 9px;cursor:pointer;user-select:none;background:#fff}.b34-ch label{display:inline-flex!important;flex-direction:row!important;align-items:center;gap:5px;width:auto!important;min-height:0;margin:0!important;font-weight:600}.b34-ch input{all:revert;width:14px!important;height:14px!important;min-width:0!important;margin:0!important;padding:0!important;flex:none;accent-color:#373435}' +
    '.b34-res{overflow:auto;padding:10px 16px 18px}.b34-g{margin:12px 0 4px;font:700 13px Rawline,sans-serif;text-transform:uppercase;letter-spacing:.5px;color:#6d6555}' +
    '.b34-i{border:1px solid #e3dccb;border-left:4px solid var(--c,#A08F63);border-radius:10px;background:#fff;padding:9px 11px;margin:7px 0}.b34-i b{display:block;font-size:14px;margin-bottom:3px}.b34-i p{margin:0;font-size:13.5px;color:#3d3a35;white-space:pre-line}' +
    '.b34-a{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}.b34-a a,.b34-a button{font-size:12.5px;padding:4px 10px;border:1px solid #cfc5ae;border-radius:8px;background:#f6f2e9;color:#2b2a29;text-decoration:none;cursor:pointer}' +
    '.b34-m{color:#6d6555;font-size:13px;margin:6px 0}.b34-esp{display:inline-block;width:14px;height:14px;border:2px solid #A08F63;border-top-color:transparent;border-radius:50%;animation:b34g .8s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes b34g{to{transform:rotate(360deg)}}';
  function abrir(q, op) {
    op = op || {};
    if (!document.getElementById('b34-css')) { var st = document.createElement('style'); st.id = 'b34-css'; st.textContent = CSS; document.head.appendChild(st); }
    var ov = document.createElement('div'); ov.className = 'b34-ov';
    ov.innerHTML = '<div class="b34" role="dialog" aria-label="Pesquisar em todas as bases"><div class="b34-cab"><h2><span>🔎 Pesquisar em todas as bases</span><button type="button" data-b34-x aria-label="Fechar">✕</button></h2>' +
      '<form class="b34-f"><input type="search" placeholder="Ex.: uso do bastão, espargidor, algemas, fundada suspeita…" value="' + esc(q || '') + '"><button>Buscar</button></form>' +
      '<div class="b34-ch">' + TODAS.map(function (f) { return '<label><input type="checkbox" value="' + f + '"' + (!op.fontes || op.fontes.indexOf(f) >= 0 ? ' checked' : '') + '>' + FONTES[f].ic + ' ' + FONTES[f].nome + '</label>'; }).join('') + '</div></div>' +
      '<div class="b34-res"><p class="b34-m">Normas da Doutrina Operacional, leis, jurisprudência, respostas do NJD e DIAO, numa busca só. Tudo é lido no aparelho.</p></div></div>';
    document.body.appendChild(ov);
    var inp = ov.querySelector('input[type=search]'), res = ov.querySelector('.b34-res');
    function fechar() { ov.remove(); document.removeEventListener('keydown', tecla); }
    function tecla(e) { if (e.key === 'Escape') fechar(); }
    document.addEventListener('keydown', tecla);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-b34-x]')) return fechar();
      var c = e.target.closest('[data-b34-cop]'); if (c) { var t = c.getAttribute('data-b34-cop'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { c.textContent = '✓ Copiado'; }, function () { prompt('Copie:', t); }); }
      var u = e.target.closest('[data-b34-usar]'); if (u && op.aoUsar) { op.aoUsar(u.getAttribute('data-b34-usar')); u.textContent = '✓ Inserido'; }
    });
    function rodar() {
      var qq = inp.value.trim(); if (!qq) return;
      var fs = [].slice.call(ov.querySelectorAll('.b34-ch input:checked')).map(function (i) { return i.value; });
      res.innerHTML = '<p class="b34-m"><span class="b34-esp"></span>Procurando… ' + (fs.indexOf('acervo') >= 0 && !docs.length ? '(a 1ª busca abre o acervo da Doutrina; pode levar alguns segundos)' : '') + '</p>';
      buscar(qq, { fontes: fs, limite: 5, limiteAcervo: 8 }).then(function (r) {
        var h = '', tot = 0;
        if (r.expandido.length) h += '<p class="b34-m">Também procurei por: <i>' + esc(r.expandido.join(' · ').slice(0, 160)) + '</i></p>';
        fs.forEach(function (f) {
          var l = r.fontes[f] || []; if (!l.length) return; tot += l.length;
          h += '<div class="b34-g">' + FONTES[f].ic + ' ' + FONTES[f].nome + '</div>' + l.map(function (x) {
            var cit = x.txt.replace(/^…|…$/g, '').trim() + ' (' + x.ref + ')';
            return '<div class="b34-i" style="--c:' + FONTES[f].cor + '"><b>' + esc(x.ref) + '</b><p>' + esc(x.txt) + '</p><div class="b34-a">' +
              '<button type="button" data-b34-cop="' + esc(cit) + '">📋 Copiar com a fonte</button>' + (op.aoUsar ? '<button type="button" data-b34-usar="' + esc(cit) + '">➕ Usar na peça</button>' : '') +
              (x.link ? '<a href="' + esc(x.link) + '" target="_blank" rel="noopener">Abrir ↗</a>' : '') + '</div></div>';
          }).join('');
        });
        if (r.falhaAcervo && fs.indexOf('acervo') >= 0) h += '<p class="b34-m">⚠️ O acervo da Doutrina não abriu aqui (' + esc(r.falhaAcervo) + '). <a href="' + U.dout + '#/busca?q=' + encodeURIComponent(qq) + '" target="_blank" rel="noopener">Pesquisar direto na Doutrina ↗</a></p>';
        res.innerHTML = h + (tot ? '<p class="b34-m">Confira sempre a redação vigente no documento original.</p>' : '<p class="b34-m">Nada encontrado. Tente outras palavras.</p>');
      });
    }
    ov.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); rodar(); });
    ov.querySelector('.b34-ch').addEventListener('change', rodar);
    if (q) rodar(); else setTimeout(function () { inp.focus(); }, 50);
    iniciarAcervo().catch(function () {});
    return ov;
  }

  window.BASE34 = { buscar: buscar, abrir: abrir, trechosDoCaso: trechosDoCaso, normasDoFato: normasDoFato, textoParaIA: textoParaIA, temasDoFato: temasDoFato, preparar: function () { iniciarAcervo().catch(function () {}); }, URLS: U, FONTES: FONTES };
})();
