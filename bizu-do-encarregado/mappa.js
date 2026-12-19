/* Bizu do Encarregado – pesquisa no MAPPA anotado.
   Usa o texto do MAPPA anotado publicado no pacote do acervo da Doutrina Operacional (data/pacote-bizu.json, documento d076),
   o mesmo que as Dúvidas já carregam. Pesquisa por artigo ("art. 72", "72-A") ou por palavras, sem acentos e sem IA.
   Desenvolvido por Arêdes, Asp 26. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, esc = A.esc;
  var DOC = 'd076';
  var ULT = 'bizu-mappa-ultimas';
  var ATALHOS = [['Prazos', 'prazo'], ['Sindicância', 'sindicância'], ['PAD', 'processo administrativo disciplinar'], ['Defesa prévia', 'defesa prévia'],
    ['Alegações finais', 'alegações finais'], ['Recurso', 'recurso'], ['Prescrição', 'prescrição'], ['Testemunhas', 'testemunha']];

  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function partesMappa(acv) { return acv.partes.filter(function (p) { return p.k === DOC; }); }
  function ultimas() { try { return JSON.parse(localStorage.getItem(ULT) || '[]'); } catch (e) { return []; } }
  function guardar(q) { try { var u = ultimas().filter(function (x) { return x !== q; }); u.unshift(q); localStorage.setItem(ULT, JSON.stringify(u.slice(0, 6))); } catch (e) { /* ignora */ } }

  /* "art 72", "artigo 72-A", "72" -> {n:'72', l:'A'} */
  function artigoDe(q) {
    var m = norm(q).trim().match(/^(?:art(?:igo)?s?\.?\s*)?(\d{1,3})\s*(?:[º°o]\s*)?(?:-\s*([a-z]))?\s*$/);
    return m ? { n: m[1], l: (m[2] || '').toUpperCase() } : null;
  }
  function marcar(txt, termos) {
    var h = esc(txt), V = { a: 'aáàâã', e: 'eéê', i: 'ií', o: 'oóôõ', u: 'uúü', c: 'cç' };
    termos.forEach(function (t) {
      if (t.length < 2) return;
      var corpo = t.split('').map(function (c) { return V[c] ? '[' + V[c] + ']' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
      h = h.replace(new RegExp('(?<![A-Za-zÀ-ÿ])(' + corpo + '[A-Za-zÀ-ÿ]*)', 'gi'), '<mark>$1</mark>');
    });
    return h;
  }
  function recorte(t, pos, ant, dep) { var a = Math.max(0, pos - ant), b = Math.min(t.length, pos + dep); return (a ? '…' : '') + t.slice(a, b).trim() + (b < t.length ? '…' : ''); }

  function buscarArtigo(ps, art) {
    var alvo = 'Art\\.?\\s*' + art.n + '\\s*(?:[º°o])?' + (art.l ? '\\s*-\\s*' + art.l + '\\b' : '(?!\\s*-\\s*[A-Z]\\b)(?!\\d)');
    var re = new RegExp(alvo, 'i'), out = [];
    ps.forEach(function (p) {
      var m = re.exec(p.t); if (!m) return;
      var cab = /^\s*[.\-–]?\s*[A-ZÀ-Ú]/.test(p.t.slice(m.index + m[0].length, m.index + m[0].length + 4)); // "Art. 72. O ..." = o próprio artigo
      var cit = /\b(?:do|no|ao|pelo|o|e|nos|dos)\s*$/i.test(p.t.slice(Math.max(0, m.index - 6), m.index)); // "conforme o art. 72" = citação
      out.push({ p: p, s: (cab && !cit ? 10 : 2) - p.p / 1000, pos: m.index, cit: cit || !cab });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, 8).map(function (x) { return { pag: x.p.p, txt: recorte(x.p.t, x.pos, 40, 700), cit: x.cit, termos: ['art. ' + art.n] }; });
  }
  function buscarPalavras(ps, q) {
    var termos = norm(q).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && ['para', 'com', 'que', 'dos', 'das', 'uma', 'por', 'nos', 'nas'].indexOf(w) < 0; });
    if (!termos.length) return { r: [], termos: [] };
    var frase = norm(q).trim();
    var r = ps.map(function (p) {
      var n = p.n || (p.n = norm(p.t)), s = 0, pos = -1, ach = 0;
      termos.forEach(function (w) {
        var raiz = w.length > 5 ? w.slice(0, w.length - 2) : w, i = n.indexOf(raiz), c = 0;
        while (i >= 0 && c < 20) { c++; if (pos < 0 || i < pos) pos = i; i = n.indexOf(raiz, i + raiz.length); }
        if (c) { ach++; s += 1 + Math.log(c); }
      });
      if (termos.length > 1 && n.indexOf(frase) >= 0) { s += 4; pos = n.indexOf(frase); }
      return { p: p, s: s * (ach === termos.length ? 1.6 : ach / termos.length), pos: pos };
    }).filter(function (x) { return x.s > 0.9; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 10);
    return { r: r.map(function (x) { return { pag: x.p.p, txt: recorte(x.p.t, x.pos, 160, 420) }; }), termos: termos.map(function (w) { return w.length > 5 ? w.slice(0, w.length - 2) : w; }) };
  }

  function linkDoutrina(q) { return (A.DOUTRINA_URL || 'https://apf-34bpm.github.io/doutrina-operacional/') + '#/busca?q=' + encodeURIComponent(q.slice(0, 80)); }

  A.htmlBuscaMappa = function () {
    return '<div class="mp-busca"><label for="mp-q"><b>🔎 Pesquisar no MAPPA anotado</b></label>' +
      '<div class="mp-linha"><input id="mp-q" type="search" placeholder="Ex.: art. 72, defesa prévia, prazo da sindicância" autocomplete="off"><button class="btn" id="mp-ir" type="button">Pesquisar</button></div>' +
      '<div class="mp-chips" id="mp-chips"></div><div id="mp-res" aria-live="polite"><p class="muted">Digite o número de um artigo ou uma palavra.</p></div></div>';
  };
  A.ligarBuscaMappa = function (qInicial) {
    var inp = $('#mp-q'); if (!inp) return;
    var drive = (window.APF_CONFIG || {}).MAPPA_DRIVE || '';
    function chips() {
      var u = ultimas();
      $('#mp-chips').innerHTML = (u.length ? '<span class="muted">Recentes:</span>' + u.map(function (q) { return '<button class="chip" type="button" data-mp="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') : '') +
        '<span class="muted">Atalhos:</span>' + ATALHOS.map(function (a) { return '<button class="chip" type="button" data-mp="' + esc(a[1]) + '">' + esc(a[0]) + '</button>'; }).join('');
    }
    function pesquisar() {
      var q = inp.value.trim(), box = $('#mp-res'); if (!q) return;
      box.innerHTML = '<p class="muted">Carregando o texto do MAPPA…</p>';
      A.carregarAcervo().then(function (acv) {
        if (!acv) { box.innerHTML = '<p class="val atencao">Não consegui carregar o texto do MAPPA (sem internet?). Tente de novo ou baixe o PDF acima.</p>'; return; }
        var ps = partesMappa(acv);
        if (!ps.length) { box.innerHTML = '<p class="val atencao">O texto do MAPPA não está no acervo agora. Use o PDF acima.</p>'; return; }
        guardar(q); chips();
        var art = artigoDe(q), res, termos;
        if (art) { res = buscarArtigo(ps, art); termos = []; } else { var b = buscarPalavras(ps, q); res = b.r; termos = b.termos; }
        var h = '';
        if (!res.length) h = '<p class="muted">Nada encontrado no MAPPA para “' + esc(q) + '”.' + (art ? ' Confira o número do artigo.' : ' Tente outra palavra ou o número do artigo.') + '</p>';
        else h = '<p class="muted">' + res.length + ' trecho' + (res.length > 1 ? 's' : '') + ' no MAPPA anotado' + (art ? ' (primeiro, o próprio artigo; depois, onde ele é citado)' : '') + ':</p>' +
          res.map(function (x) {
            var corpo = art ? esc(x.txt).replace(new RegExp('(Art\\.?\\s*' + art.n + '\\s*(?:[º°o])?' + (art.l ? '\\s*-\\s*' + art.l : '') + ')', 'i'), '<mark>$1</mark>') : marcar(x.txt, termos);
            return '<div class="mp-item" data-f34-bloco><p>' + corpo + '</p><p class="muted"><b>Página ' + esc(x.pag) + ' do PDF</b>' + (art && x.cit ? ' · citação do artigo' : '') +
              ' · <button class="link" type="button" data-mp-copiar="' + esc(x.pag) + '">copiar trecho</button>' + (window.F34 ? ' ' + F34.botaoLer('') : '') + '</p></div>';
          }).join('');
        // ver também: outras normas do acervo
        var outros = (A.buscarAcervo && !art ? A.buscarAcervo(q, 8) : []).filter(function (a) { return a.k !== DOC; }).slice(0, 3);
        h += '<h4 class="dv-tit">📚 Ver também na Doutrina Operacional</h4>' + (outros.length ? outros.map(function (a) {
          return '<div class="dv-acv"><p>' + esc(a.txt) + '</p><p class="muted"><b>' + esc(a.doc) + '</b>, p. ' + esc(a.pag) + '</p></div>';
        }).join('') : '') + '<p><a class="btn sec" href="' + esc(linkDoutrina(q)) + '" target="_blank" rel="noopener">Pesquisar “' + esc(q.slice(0, 40)) + '” em todo o acervo ↗</a>' +
          (drive ? ' <a class="btn sec" href="' + esc(drive) + '" target="_blank" rel="noopener">Abrir o PDF do MAPPA ↗</a>' : '') + '</p>' +
          '<p class="muted">Texto de apoio extraído do MAPPA anotado. Confira sempre a redação no PDF e com o NJD.</p>';
        box.innerHTML = h;
        box.__res = res;
      });
    }
    $('#mp-ir').addEventListener('click', pesquisar);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pesquisar(); } });
    $('#mp-chips').addEventListener('click', function (e) { var b = e.target.closest('[data-mp]'); if (!b) return; inp.value = b.dataset.mp; pesquisar(); });
    $('#mp-res').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mp-copiar]'); if (!b) return;
      var it = b.closest('.mp-item'), t = it ? it.querySelector('p').innerText : '';
      var txt = t + '\n(MAPPA anotado, p. ' + b.dataset.mpCopiar + ')';
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { A.toast && A.toast('Trecho copiado.'); }).catch(function () { A.toast && A.toast('Não foi possível copiar.'); });
    });
    chips();
    if (qInicial) { inp.value = qInicial; pesquisar(); } else inp.focus();
    A.carregarAcervo(); // já adianta o download
  };
  A.abrirBuscaMappa = function (q) { if (A.abrirMappa) A.abrirMappa(q); };
})();
