/* Extras do Bizu: autos em PDF (folhas opcionais), mídias com hash e QR, revisão "olho do NJD", quesitos aos militares
   e painel de prazos. Tudo roda no navegador; a IA só é chamada na revisão e nos quesitos. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;

  // ---------------------------------------------------------- utilidades
  function carregar(src, teste) {
    if (teste()) return Promise.resolve();
    return new Promise(function (ok, falha) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { falha(new Error('Não consegui carregar ' + src + '.')); }; document.head.appendChild(s);
    });
  }
  function pdfLib() { return carregar('pdf-lib.min.js', function () { return !!window.PDFLib; }).then(function () { return window.PDFLib; }); }
  function bytesImg(src) { return fetch(src).then(function (r) { return r.arrayBuffer(); }).catch(function () { return null; }); }
  function tam(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.ceil(n / 1024) + ' KB'; }
  function mmss(t) { t = Math.round(t); return Math.floor(t / 60) + 'min' + String(t % 60).padStart(2, '0') + 's'; }
  function sha256(file) {
    return file.arrayBuffer().then(function (b) { return crypto.subtle.digest('SHA-256', b); })
      .then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); });
  }
  function duracao(file) {
    return new Promise(function (ok) {
      if (!/^(video|audio)\//.test(file.type) && !/\.(mp4|mov|m4v|webm|mp3|m4a|wav|ogg|opus)$/i.test(file.name)) return ok(null);
      var v = document.createElement(/^audio/.test(file.type) ? 'audio' : 'video'), u = URL.createObjectURL(file), fim = false;
      function acabar(d) { if (fim) return; fim = true; URL.revokeObjectURL(u); ok(d); }
      v.preload = 'metadata'; v.onloadedmetadata = function () { acabar(isFinite(v.duration) ? v.duration : null); }; v.onerror = function () { acabar(null); };
      setTimeout(function () { acabar(null); }, 15000); v.src = u;
    });
  }
  function nomeArq(t) { return String(t).replace(/[^0-9A-Za-zÀ-ÿ .\-_]+/g, '').replace(/\s+/g, ' ').trim(); }
  function baixarPdf(nome, bytes) { A.baixarArquivo(nome, new Blob([bytes], { type: 'application/pdf' }), 'application/pdf'); }

  // ---------------------------------------------------------- desenho de peças em PDF (A4, Helvetica)
  var PG = { w: 595.28, h: 841.89, esq: 85, dir: 57, topo: 57, base: 62, corpo: 11, linha: 16.5, recuo: 35 };
  function Folha(doc, F) {
    this.doc = doc; this.F = F; this.pag = null; this.y = 0; this.paginas = [];
  }
  Folha.prototype.nova = function () {
    this.pag = this.doc.addPage([PG.w, PG.h]); this.paginas.push(this.pag); this.y = PG.h - PG.topo;
  };
  Folha.prototype.cabe = function (h) { if (!this.pag || this.y - h < PG.base) this.nova(); };
  function limpa(F, t) {
    var set = F.cs;   // caracteres que a fonte padrão consegue desenhar
    return String(t).replace(/[\u2010-\u2012]/g, '-').replace(/\u00a0/g, ' ').split('').map(function (c) { return set[c.codePointAt(0)] ? c : (/\s/.test(c) ? ' ' : '?'); }).join('');
  }
  /* Quebra um parágrafo (segmentos com negrito/destaque) em linhas que cabem na largura */
  function linhas(F, segs, larg, primeiraRecuo) {
    var palavras = [];
    segs.forEach(function (s) {
      var f = s.b ? F.bold : F.reg, partes = limpa(F, s.t).split(/(\s+)/);
      partes.forEach(function (p) { if (p === '') return; palavras.push({ t: p, f: f, hl: !!s.hl, esp: /^\s+$/.test(p) }); });
    });
    var out = [], atual = [], w = 0, limite = larg - (primeiraRecuo || 0);
    palavras.forEach(function (p) {
      var pw = p.f.widthOfTextAtSize(p.esp ? ' ' : p.t, PG.corpo);
      if (p.esp) { if (atual.length) { atual.push({ t: ' ', f: p.f, esp: true, w: pw, hl: p.hl }); w += pw; } return; }
      if (w + pw > limite && atual.length) {
        while (atual.length && atual[atual.length - 1].esp) { w -= atual.pop().w; }
        out.push({ itens: atual, w: w }); atual = []; w = 0; limite = larg;
      }
      atual.push({ t: p.t, f: p.f, w: pw, hl: p.hl }); w += pw;
    });
    while (atual.length && atual[atual.length - 1].esp) { w -= atual.pop().w; }
    if (atual.length) out.push({ itens: atual, w: w });
    return out;
  }
  Folha.prototype.paragrafo = function (p) {
    var F = this.F, larg = PG.w - PG.esq - PG.dir, segs = p.s && p.s.length ? p.s : [{ t: '' }];
    if (p.t) segs = segs.map(function (s) { return { t: s.t, b: true, hl: s.hl }; });
    var vazio = !segs.some(function (s) { return String(s.t).trim(); });
    if (vazio) { this.cabe(PG.linha); this.y -= PG.linha; return; }
    var recuo = p.a === 'j' && p.i ? PG.recuo : 0, ls = linhas(F, segs, larg, recuo), self = this;
    ls.forEach(function (l, k) {
      self.cabe(PG.linha);
      var x0 = PG.esq + (k === 0 ? recuo : 0), disp = larg - (k === 0 ? recuo : 0), extra = 0, nEsp = l.itens.filter(function (i) { return i.esp; }).length;
      if (p.a === 'c' || p.t) x0 = PG.esq + (larg - l.w) / 2;
      else if (p.a === 'r') x0 = PG.esq + larg - l.w;
      else if (p.a === 'j' && k < ls.length - 1 && nEsp) extra = (disp - l.w) / nEsp;
      var x = x0, yb = self.y - PG.corpo;
      l.itens.forEach(function (it) {
        var w = it.w + (it.esp ? extra : 0);
        if (it.hl) self.pag.drawRectangle({ x: x, y: yb - 2, width: w, height: PG.corpo + 3, color: F.amarelo });
        if (!it.esp) self.pag.drawText(it.t, { x: x, y: yb, size: PG.corpo, font: it.f, color: F.preto });
        x += w;
      });
      self.y -= PG.linha;
    });
  };
  Folha.prototype.cabecalho = function (cab) {
    var F = this.F; this.cabe(80);
    if (F.logo) this.pag.drawImage(F.logo, { x: PG.esq, y: this.y - 52, width: 46, height: 52 });
    var self = this, x = PG.esq + 58, y = this.y - 14;
    ['POLÍCIA MILITAR DE MINAS GERAIS', cab.cmd || '', cab.uni || ''].concat(cab.port ? [cab.port] : []).forEach(function (t) {
      if (!t) return; self.pag.drawText(limpa(F, t), { x: x, y: y, size: 10, font: F.bold, color: F.preto }); y -= 13;
    });
    this.y -= 72;
  };
  function prepararFontes(PDFLib, doc) {
    return Promise.all([doc.embedFont(PDFLib.StandardFonts.Helvetica), doc.embedFont(PDFLib.StandardFonts.HelveticaBold), bytesImg('escudo_folha.png')]).then(function (r) {
      var cs = {}; (r[0].getCharacterSet ? r[0].getCharacterSet() : []).forEach(function (c) { cs[c] = 1; });
      if (!Object.keys(cs).length) for (var c = 32; c < 256; c++) cs[c] = 1;
      var F = { reg: r[0], bold: r[1], cs: cs, preto: PDFLib.rgb(0, 0, 0), amarelo: PDFLib.rgb(1, 0.95, 0.45), logo: null };
      return (r[2] ? doc.embedPng(r[2]).then(function (img) { F.logo = img; }, function () { }) : Promise.resolve()).then(function () { return F; });
    });
  }
  /* Desenha uma peça do Bizu no PDF e devolve o nº de páginas usadas */
  function parsDoItem(it) { return it.tipo === 'cert' ? (A.certidoesDoProc()[it.k] || { pars: [] }).pars : A.paragrafosDa(it.id); }
  function desenharPeca(doc, F, it) {
    var fl = new Folha(doc, F); fl.nova(); fl.cabecalho(A.cabecalho());
    parsDoItem(it).forEach(function (p) { fl.paragrafo(p); });
    return fl.paginas.length;
  }

  // ---------------------------------------------------------- 1) AUTOS EM PDF
  var autos = null;   // { itens: [{tipo, rot, id|file, incluir}] }
  function itensIniciais() {
    var it = [];
    A.passos().forEach(function (ps) {
      if (!ps.modelo) return;
      var pc = A.estado.pecas[ps.modelo], feito = A.estado.feitos[ps.id], editada = pc && pc.paragrafos && pc.paragrafos.length;
      if (ps.opcional && !editada && !(pc && pc.incluir === true)) return;
      it.push({ tipo: 'peca', id: ps.modelo, rot: ps.titulo, incluir: !!(editada || feito) });
    });
    (A.certidoesDoProc ? A.certidoesDoProc() : []).forEach(function (c, k) { it.push({ tipo: 'cert', k: k, rot: c.titulo, incluir: true }); });
    return it;
  }
  A.abrirAutos = function () {
    if (!A.estado) { A.toast('Abra um procedimento primeiro.'); return; }
    autos = { itens: itensIniciais() };
    A.abrirJanela('<h2>📚 Montar os autos em PDF</h2>' +
      '<p class="muted">Junte num PDF único as peças do Bizu e os documentos finais (PDFs assinados, REDS, ERF, escala, fotos). Coloque na ordem dos autos com ↑ ↓. ' +
      'Peças do Bizu saem em fonte padrão (Helvetica); se você já tem a peça assinada em PDF, desmarque a do Bizu e envie a assinada.</p>' +
      '<label>Acrescentar documentos (PDF ou fotos)<input type="file" id="au-arqs" multiple accept="application/pdf,.pdf,image/*"></label>' +
      '<div id="au-itens"></div>' +
      '<label class="chk"><input type="checkbox" id="au-fls"> <span><b>Numerar as folhas</b> (carimbo "Fls. N" e rubrica no canto superior direito) – opcional</span></label>' +
      '<div id="au-fls-op" hidden>' +
      '<label class="chk"><input type="checkbox" id="au-preencher" checked> <span>Preencher as folhas ("fls. ____") nas peças do Bizu e o total de folhas, quando o procedimento tiver esse campo</span></label>' +
      '<label class="chk"><input type="checkbox" id="au-indice" checked> <span>Incluir o índice das folhas na última página</span></label>' +
      '<label>Total de folhas no ofício de remessa<select id="au-total"><option value="sem">sem contar o próprio ofício</option><option value="com">contando o próprio ofício</option></select></label>' +
      '<label>Começar a numeração em<input type="number" id="au-ini" value="1" min="1" style="max-width:90px"></label></div>' +
      '<div class="acoes-linha"><button class="btn" id="au-gerar">📚 Gerar os autos em PDF</button></div><div id="au-res"></div>');
    desenharItens();
  };
  function desenharItens() {
    var el = $('#au-itens'); if (!el) return;
    el.innerHTML = autos.itens.length ? '<ol class="au-lista">' + autos.itens.map(function (it, k) {
      return '<li><label class="chk"><input type="checkbox" data-au-inc="' + k + '"' + (it.incluir ? ' checked' : '') + '></label>' +
        '<input type="text" data-au-rot="' + k + '" value="' + esc(it.rot) + '" aria-label="Nome do item" style="flex:1;min-width:0">' +
        '<small class="muted">' + (it.tipo === 'peca' ? 'peça do Bizu' : it.tipo === 'cert' ? 'certidão' : it.file.name.split('.').pop().toUpperCase() + ' · ' + tam(it.file.size)) + '</small>' +
        '<button class="btn sec mini" data-au-mov="' + k + ':-1" title="Subir">↑</button><button class="btn sec mini" data-au-mov="' + k + ':1" title="Descer">↓</button>' +
        (it.tipo === 'arquivo' ? '<button class="btn sec mini" data-au-del="' + k + '" title="Tirar da lista">✕</button>' : '') + '</li>';
    }).join('') + '</ol>' : '<p class="muted">Nenhum item. Acrescente documentos acima.</p>';
  }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  var VAZIAS = { termo: 1, peca: 1, folha: 1, folhas: 1, documento: 1, arquivo: 1, procedimento: 1, para: 1, com: 1, sobre: 1, dos: 1, das: 1, pdf: 1, docx: 1, rip: 1 };
  function palavrasDe(rot) { return norm(rot).replace(/\.[a-z0-9]+$/, '').split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 3 && !VAZIAS[w] && !/^\d+$/.test(w); }); }
  /* Preenche "fls. ____" nas peças, casando o texto antes da lacuna com o nome do item dos autos */
  function preencherFolhas(faixas) {
    var feitos = 0, pendentes = 0;
    faixas.forEach(function (fx) {
      if (fx.it.tipo !== 'peca' && fx.it.tipo !== 'cert') return;
      var pars = parsDoItem(fx.it).map(function (x) { return JSON.parse(JSON.stringify(x)); }), mudou = false;
      pars.forEach(function (p) {
        p.s.forEach(function (s) {
          s.t = s.t.replace(/(fls?\.\s*)(_{3,})/gi, function (m, pre, lac, off, txt) {
            // olha só o trecho desde a referência de folha anterior (ou o início da frase): é ali que está o documento desta lacuna
            var antes = norm(txt.slice(Math.max(0, off - 200), off)), corte = antes.lastIndexOf('fls');
            if (corte >= 0) antes = antes.slice(corte + 3);
            antes = antes.split(/[;:]|\.\s/).pop();
            var melhor = null, pts = 0, pos = -1, emp = false;
            faixas.forEach(function (o) {
              if (o === fx) return;
              var ws = palavrasDe(o.it.rot).filter(function (w) { return antes.indexOf(w) >= 0; }), n = ws.length;
              var p2 = ws.reduce(function (mx, w) { return Math.max(mx, antes.lastIndexOf(w)); }, -1);
              if (n > pts || (n && n === pts && p2 > pos)) { pts = n; melhor = o; pos = p2; emp = false; }
              else if (n && n === pts && p2 === pos) emp = true;
            });
            if (!melhor || emp) { pendentes++; return m; }
            feitos++; mudou = true;
            return pre + (melhor.ini === melhor.fim ? melhor.ini : melhor.ini + ' a ' + melhor.fim);
          });
        });
      });
      if (mudou) { if (fx.it.tipo === 'cert') { A.certidoesDoProc()[fx.it.k].pars = pars; A.salvar(); } else A.salvarPeca(fx.it.id, pars, 'folhas dos autos'); }
    });
    return { feitos: feitos, pendentes: pendentes };
  }
  function montarPdf(PDFLib, opc) {
    return PDFLib.PDFDocument.create().then(function (doc) {
      return prepararFontes(PDFLib, doc).then(function (F) {
        var faixas = [], seq = Promise.resolve(), avisos = [];
        autos.itens.filter(function (it) { return it.incluir; }).forEach(function (it) {
          seq = seq.then(function () {
            var antes = doc.getPageCount();
            var feito = (it.tipo === 'peca' || it.tipo === 'cert') ? Promise.resolve(desenharPeca(doc, F, it)) : it.file.arrayBuffer().then(function (buf) {
              if (/pdf$/i.test(it.file.type) || /\.pdf$/i.test(it.file.name)) {
                return PDFLib.PDFDocument.load(buf, { ignoreEncryption: true }).then(function (src) {
                  return doc.copyPages(src, src.getPageIndices()).then(function (ps) { ps.forEach(function (p) { doc.addPage(p); }); });
                });
              }
              return imagemJpg(it.file).then(function (jb) {
                return doc.embedJpg(jb).then(function (img) {
                  var pg = doc.addPage([PG.w, PG.h]), m = 36, esc2 = Math.min((PG.w - 2 * m) / img.width, (PG.h - 2 * m) / img.height);
                  pg.drawImage(img, { x: (PG.w - img.width * esc2) / 2, y: (PG.h - img.height * esc2) / 2, width: img.width * esc2, height: img.height * esc2 });
                });
              });
            }).catch(function (e) { avisos.push('"' + it.rot + '" não entrou: ' + (e.message || e)); });
            return feito.then(function () {
              var depois = doc.getPageCount();
              if (depois > antes) faixas.push({ it: it, ini: opc.ini + antes, fim: opc.ini + depois - 1 });
            });
          });
        });
        return seq.then(function () { return { doc: doc, F: F, faixas: faixas, avisos: avisos }; });
      });
    });
  }
  function imagemJpg(file) {
    return createImageBitmap(file).then(function (bm) {
      var s = Math.min(1, 2200 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(function (b) { b.arrayBuffer().then(ok); }, 'image/jpeg', 0.85); });
    });
  }
  function carimbar(r, opc) {
    var pags = r.doc.getPages(), F = r.F;
    pags.forEach(function (pg, i) {
      var sz = pg.getSize(), n = opc.ini + i, x = sz.width - 112, y = sz.height - 40;
      pg.drawRectangle({ x: x, y: y - 6, width: 92, height: 30, borderColor: F.preto, borderWidth: 0.8, color: window.PDFLib.rgb(1, 1, 1) });
      pg.drawText('Fls. ' + n, { x: x + 8, y: y + 10, size: 10, font: F.bold, color: F.preto });
      pg.drawText('Rubrica: _______', { x: x + 8, y: y - 1, size: 7, font: F.reg, color: F.preto });
    });
  }
  function paginaIndice(r, opc) {
    var fl = new Folha(r.doc, r.F); fl.nova(); fl.cabecalho(A.cabecalho());
    fl.paragrafo({ a: 'c', t: true, s: [{ t: 'ÍNDICE DAS FOLHAS' }] }); fl.paragrafo({ a: 'l', s: [] });
    r.faixas.forEach(function (fx, k) {
      fl.paragrafo({ a: 'l', s: [{ t: (k + 1) + '. ' + fx.it.rot + ' ', b: false }, { t: '– fls. ' + (fx.ini === fx.fim ? fx.ini : fx.ini + ' a ' + fx.fim), b: true }] });
    });
  }
  function gerarAutos() {
    var opc = { fls: $('#au-fls').checked, preencher: $('#au-preencher').checked, indice: $('#au-indice').checked, ini: Math.max(1, +$('#au-ini').value || 1), total: $('#au-total').value };
    if (!autos.itens.some(function (i) { return i.incluir; })) { A.toast('Marque ao menos um item.'); return; }
    var b = $('#au-gerar'); b.disabled = true; $('#au-res').innerHTML = '<p class="muted">⏳ Montando os autos…</p>';
    var rel = null;
    pdfLib().then(function (PDFLib) {
      return montarPdf(PDFLib, opc).then(function (r) {
        if (!(opc.fls && opc.preencher)) return r;
        // folhas nas peças: preenche e monta de novo (o texto muda pouco; repete até as folhas ficarem estáveis)
        rel = preencherFolhas(r.faixas);
        var campoTotal = (A.proc().campos || []).some(function (f) { return f.k === 'fls_total'; });
        var rem = r.faixas.filter(function (fx) { return fx.it.tipo === 'peca' && /-remessa/.test(fx.it.id); })[0];
        var total = r.faixas.length ? r.faixas[r.faixas.length - 1].fim : 0;
        if (rem && opc.total === 'sem') total = rem.ini - 1;
        if (campoTotal && total) { A.estado.dados.fls_total = String(total); A.salvar(); rel.total = total; }
        return montarPdf(PDFLib, opc);
      }).then(function (r) {
        if (opc.fls && opc.indice) paginaIndice(r, opc);
        if (opc.fls) carimbar(r, opc);
        return r.doc.save().then(function (bytes) {
          var p = A.proc(), d = A.estado.dados, ref = String(d.portaria || d.numero || d.reds || '').replace(/[^0-9A-Za-z.-]+/g, '-');
          baixarPdf(nomeArq('Autos ' + p.sigla + (ref ? ' ' + ref : '')) + '.pdf', bytes);
          $('#au-res').innerHTML = '<p class="val ok">✔ Autos gerados: ' + r.doc.getPageCount() + ' página(s).' +
            (rel ? ' Folhas preenchidas nas peças: ' + rel.feitos + (rel.pendentes ? ' (' + rel.pendentes + ' lacuna(s) sem correspondência clara: confira na prévia)' : '') + (rel.total ? '. Total de folhas no formulário: ' + rel.total : '') + '.' : '') + '</p>' +
            (r.avisos.length ? '<p class="val atencao">⚠️ ' + r.avisos.map(esc).join('<br>') + '</p>' : '') +
            (opc.fls ? '<table class="tab-fls">' + r.faixas.map(function (fx) { return '<tr><td>' + esc(fx.it.rot) + '</td><td>fls. ' + (fx.ini === fx.fim ? fx.ini : fx.ini + ' a ' + fx.fim) + '</td></tr>'; }).join('') + '</table>' : '');
          if (rel && rel.feitos && A.preencherForm) A.preencherForm();
        });
      });
    }).catch(function (e) { $('#au-res').innerHTML = '<p class="val atencao">⚠️ ' + esc(e.message || String(e)) + '</p>'; }).then(function () { b.disabled = false; });
  }

  // ---------------------------------------------------------- 2) MÍDIAS: HASH E QR
  var midias = [];
  A.abrirMidias = function () {
    if (!A.estado) { A.toast('Abra um procedimento primeiro.'); return; }
    midias = [];
    A.abrirJanela('<h2>🔐 Mídias: hash e QR Code</h2>' +
      '<p class="muted">Calcula a "impressão digital" (SHA-256) de vídeos, fotos e áudios aqui no aparelho (nada é enviado) e gera a folha da mídia em PDF, com o hash e, se quiser, o QR Code do link onde o vídeo está. ' +
      'O hash prova que o arquivo juntado não foi alterado: guarde o ORIGINAL, pois qualquer cópia comprimida tem outro hash.</p>' +
      '<label>Arquivos originais<input type="file" id="md-arqs" multiple accept="video/*,image/*,audio/*,.mp4,.mov,.m4a,.mp3,.wav"></label><div id="md-lista"></div>');
  };
  function desenharMidias() {
    var el = $('#md-lista'); if (!el) return;
    el.innerHTML = midias.map(function (m, k) {
      return '<div class="imp-item"><p><b>' + esc(m.file.name) + '</b> <small class="muted">' + tam(m.file.size) + (m.dur ? ' · ' + mmss(m.dur) : '') + '</small></p>' +
        '<p><small>SHA-256: <code style="word-break:break-all">' + (m.hash || '⏳ calculando…') + '</code></small></p>' +
        (m.hash ? '<label>Nome do arquivo na mídia (CD)<input type="text" data-md="' + k + '" data-k="nome" value="' + esc(m.nome) + '"></label>' +
          '<label>Conteúdo<input type="text" data-md="' + k + '" data-k="conteudo" value="' + esc(m.conteudo) + '" placeholder="Ex.: trechos da filmagem de 27/11/2026, relativa à atuação policial nas proximidades da Adega X"></label>' +
          '<label>Origem<input type="text" data-md="' + k + '" data-k="origem" value="' + esc(m.origem) + '" placeholder="Ex.: disponibilizada pelo reclamante, Sr. Fulano de Tal"></label>' +
          '<label>Link para ver online (opcional: gera o QR Code)<input type="url" data-md="' + k + '" data-k="link" value="' + esc(m.link) + '" placeholder="https://drive.google.com/…"></label>' +
          '<div class="acoes-linha"><button class="btn mini" data-md-pdf="' + k + '">📄 Folha da mídia (PDF)</button><button class="btn sec mini" data-md-copiar="' + k + '">📋 Copiar linha para o termo de juntada</button>' +
          (juntadaId() ? '<button class="btn sec mini" data-md-juntada="' + k + '">➕ Inserir no termo de juntada</button>' : '') + '</div>' : '') + '</div>';
    }).join('');
  }
  function linhaJuntada(m) {
    return 'mídia digital contendo ' + (m.conteudo || 'arquivo de vídeo') + (m.origem ? ', ' + m.origem : '') + ' (arquivo "' + (m.nome || m.file.name) + '"' + (m.dur ? ', com duração de ' + mmss(m.dur) : '') + '; hash SHA-256: ' + m.hash + '), às fls. ____';
  }
  function juntadaId() { var ps = A.passos().filter(function (p) { return p.modelo && /-juntada/.test(p.modelo); })[0]; return ps ? ps.modelo : null; }
  function folhaMidiaPdf(m) {
    return (m.link ? carregar('qrcode.js', function () { return !!window.qrcode; }) : Promise.resolve()).then(pdfLib).then(function (PDFLib) {
      return PDFLib.PDFDocument.create().then(function (doc) {
        return prepararFontes(PDFLib, doc).then(function (F) {
          var fl = new Folha(doc, F), d = A.estado.dados; fl.nova(); fl.cabecalho(A.cabecalho());
          fl.paragrafo({ a: 'c', t: true, s: [{ t: 'MÍDIA DIGITAL' }] }); fl.paragrafo({ a: 'l', s: [] });
          var ref = A.contexto ? (A.contexto().ref || '') : '';
          [['Referência: ', ref || (A.proc().sigla + ' ' + (d.portaria || ''))], ['Conteúdo: ', m.conteudo || '____'], ['Origem: ', m.origem || '____'], ['Arquivo: ', (m.nome || m.file.name) + (m.dur ? ' (duração de ' + mmss(m.dur) + ')' : '')]].forEach(function (l) {
            fl.paragrafo({ a: 'j', s: [{ t: l[0], b: true }, { t: l[1] }] });
          });
          fl.paragrafo({ a: 'l', s: [{ t: 'Hash SHA-256 (original): ', b: true }] });
          fl.paragrafo({ a: 'l', s: [{ t: m.hash }] });
          // quadro do QR (ou espaço para o CD)
          var lado = 8 * 28.35, x0 = (PG.w - lado) / 2, topo = fl.y - 14;
          if (m.link) {
            var qr = window.qrcode(0, 'M'); qr.addData(m.link); qr.make();
            var n = qr.getModuleCount(), cel = lado / n;
            for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) fl.pag.drawRectangle({ x: x0 + c * cel, y: topo - (r + 1) * cel, width: cel + 0.2, height: cel + 0.2, color: F.preto });
            var yy = topo - lado - 16;
            fl.pag.drawText('Vídeo disponível em:', { x: (PG.w - F.bold.widthOfTextAtSize('Vídeo disponível em:', 9)) / 2, y: yy, size: 9, font: F.bold });
            var lk = limpa(F, m.link), sz = 8; while (F.reg.widthOfTextAtSize(lk, sz) > PG.w - PG.esq - PG.dir && sz > 5) sz -= 0.5;
            fl.pag.drawText(lk, { x: (PG.w - F.reg.widthOfTextAtSize(lk, sz)) / 2, y: yy - 12, size: sz, font: F.reg });
            var nota = 'Se a versão do link for uma cópia comprimida, a prova é o arquivo original gravado na mídia.';
            fl.pag.drawText(nota, { x: (PG.w - F.reg.widthOfTextAtSize(nota, 7.5)) / 2, y: yy - 24, size: 7.5, font: F.reg });
            fl.y = yy - 40;
          } else {
            fl.pag.drawRectangle({ x: x0, y: topo - lado, width: lado, height: lado, borderColor: F.preto, borderWidth: 0.6, borderDashArray: [4, 3] });
            var t = 'ESPAÇO RESERVADO PARA A FIXAÇÃO DA MÍDIA';
            fl.pag.drawText(t, { x: (PG.w - F.reg.widthOfTextAtSize(t, 8)) / 2, y: topo - lado / 2, size: 8, font: F.reg });
            fl.y = topo - lado - 20;
          }
          var enc = A.ctxPessoa ? A.ctxPessoa(A.estado.grupos.encarregado || {}) : {};
          fl.cabe(70); fl.y -= 30;
          fl.paragrafo({ a: 'c', s: [{ t: '_______________________________________________' }] });
          fl.paragrafo({ a: 'c', s: [{ t: enc.ass || '____', b: true }] });
          fl.paragrafo({ a: 'c', s: [{ t: (A.proc().enc || 'ENCARREGADO') }] });
          return doc.save();
        });
      });
    });
  }

  // ---------------------------------------------------------- 3) REVISÃO "OLHO DO NJD"
  function verificacoes() {
    var out = [], agora = Date.now();
    var ps = A.passos();
    ps.forEach(function (p) {
      if (!p.modelo) return;
      var pc = A.estado.pecas[p.modelo];
      if (!p.opcional && !A.estado.feitos[p.id] && !(pc && pc.paragrafos)) out.push({ g: 'média', peca: p.titulo, problema: 'Peça obrigatória ainda não feita nem marcada como concluída.', como: 'Monte a peça ou marque o passo como feito no roteiro.' });
      if (!(pc && pc.paragrafos) && !A.estado.feitos[p.id]) return;
      var txt = A.paragrafosDa(p.modelo), amarelos = 0, fls = 0, completar = 0;
      txt.forEach(function (x) { x.s.forEach(function (s) { if (s.hl) amarelos++; if (/fls?\.\s*_{3,}/i.test(s.t)) fls++; if (/\[COMPLETAR/i.test(s.t)) completar++; }); });
      if (amarelos) out.push({ g: 'alta', peca: p.titulo, problema: amarelos + ' trecho(s) em amarelo ainda não preenchido(s).', como: 'Abra a prévia e complete ou apague os trechos destacados.' });
      if (completar) out.push({ g: 'alta', peca: p.titulo, problema: completar + ' marcação(ões) [COMPLETAR] deixada(s) pela IA.', como: 'Complete com o dado correto.' });
      if (fls) out.push({ g: 'média', peca: p.titulo, problema: fls + ' referência(s) "fls. ____" sem número.', como: 'Numere as folhas (📚 Montar os autos em PDF) ou preencha à mão.' });
    });
    (A.certidoesDoProc ? A.certidoesDoProc() : []).forEach(function (c) {
      var am = 0; c.pars.forEach(function (x) { x.s.forEach(function (s) { if (s.hl) am++; }); });
      if (am) out.push({ g: 'alta', peca: c.titulo, problema: am + ' campo(s) em amarelo não preenchido(s).', como: 'Abra 📜 Certidões rápidas, apague e refaça a certidão com os dados completos.' });
    });
    (A.listaPrazos ? A.listaPrazos() : []).forEach(function (z) { if (z.marco) return;
      var dias = Math.ceil((z.lim - agora) / 864e5);
      if (dias < 0) out.push({ g: 'alta', peca: 'Prazos', problema: z.rot + ': vencido há ' + Math.abs(dias) + ' dia(s).', como: 'Verifique prorrogação ou sobrestamento formalizados e justifique o excesso no relatório.' });
      else if (dias <= 3) out.push({ g: 'média', peca: 'Prazos', problema: z.rot + ': faltam ' + dias + ' dia(s).', como: 'Priorize a conclusão ou formalize a prorrogação a tempo.' });
    });
    var enc = A.estado.grupos.encarregado || {};
    if (!enc.nome) out.push({ g: 'alta', peca: 'Dados', problema: 'Encarregado sem nome cadastrado (assinaturas sairão em branco).', como: 'Preencha o encarregado em Dados.' });
    return out;
  }
  function textoAutos() {
    var partes = [];
    A.passos().forEach(function (p) {
      var pc = p.modelo && A.estado.pecas[p.modelo];
      if (pc && pc.paragrafos) partes.push('=== ' + p.titulo + (A.estado.feitos[p.id] ? ' (concluída)' : '') + ' ===\n' + pc.paragrafos.map(A.textoPar).join('\n'));
    });
    (A.certidoesDoProc ? A.certidoesDoProc() : []).forEach(function (c) { partes.push('=== ' + c.titulo + ' ===\n' + c.pars.map(A.textoPar).join('\n')); });
    return partes.join('\n\n');
  }
  A.abrirRevisao = function () {
    if (!A.estado) { A.toast('Abra um procedimento primeiro.'); return; }
    var v = verificacoes();
    A.abrirJanela('<h2>🔍 Revisão "olho do NJD"</h2><p class="muted">Confere os autos antes da remessa. A conferência automática é imediata; a análise da IA lê as peças e aponta falhas que costumam gerar devolução ou nulidade.</p>' +
      '<h3>Conferência automática</h3><div id="rv-auto">' + htmlProblemas(v, 'Nenhum problema automático encontrado.') + '</div>' +
      '<h3>Análise da IA</h3><label class="ia-linha-sel">IA: <span class="ia-sel-slot">' + A.htmlSeletorIA() + '</span></label>' +
      '<div class="acoes-linha"><button class="btn" id="rv-ia">🔍 Revisar com a IA</button></div><div id="rv-res"></div>');
    A.atualizarSeletoresIA();
  };
  function htmlProblemas(l, vazio) {
    if (!l.length) return '<p class="val ok">✔ ' + vazio + '</p>';
    var ord = { alta: 0, 'média': 1, media: 1, baixa: 2 };
    return l.sort(function (a, b) { return (ord[a.g] || 1) - (ord[b.g] || 1); }).map(function (x) {
      var cls = x.g === 'alta' ? 'atencao' : '';
      return '<div class="val ' + cls + '">' + (x.g === 'alta' ? '🔴' : x.g === 'baixa' ? '🟢' : '🟡') + ' <span><b>' + esc(x.peca || '') + ':</b> ' + esc(x.problema || '') + (x.como ? '<br><small>➜ ' + esc(x.como) + '</small>' : '') + '</span></div>';
    }).join('');
  }
  function revisarIA() {
    if (A.pref.ia === 'off') { A.toast('Escolha uma IA no seletor.'); return; }
    var autosTxt = textoAutos();
    if (!autosTxt) { A.toast('Ainda não há peças salvas para revisar.'); return; }
    var p = A.proc(), mapa = A.pref.anonimizar ? A.mapaAnonimizacao() : [];
    var regras = A.passos().filter(function (x) { return x.modelo; }).map(function (x) { var m = A.modelo(x.modelo); return (m.orientacao ? '- ' + m.titulo + ': ' + m.orientacao : '') + ((x.erros || []).length ? ' Erros comuns: ' + x.erros.join('; ') : ''); }).filter(function (s) { return s.trim(); }).join('\n');
    var sis = 'Você é revisor do NJD (Núcleo de Justiça e Disciplina) da PMMG, rigoroso e técnico, conhecedor do MAPPA, do CEDM, do CPPM e do Manual de PJM. Revise os AUTOS do procedimento e aponte, com objetividade, falhas que gerariam devolução ou nulidade: ' +
      'peças obrigatórias ausentes; advertências legais faltando (ex.: compromisso de testemunha, direito ao silêncio, advertência ao reclamante); assinaturas e qualificações incompletas; datas e horários incoerentes entre peças; ' +
      'prazos (início, prorrogação, sobrestamento); juntada de documento após a defesa sem nova vista; quesitos sem resposta; conclusão incoerente com a análise; desrespeito às orientações do procedimento (ex.: parecer no RIP); referências de folhas faltando; erros de português relevantes. ' +
      'Não invente problemas: aponte só o que se verifica nos autos. Responda SOMENTE com JSON: {"problemas":[{"g":"alta|média|baixa","peca":"…","problema":"…","como":"como corrigir"}],"pontos_fortes":["…"],"pronto_para_remessa":true|false}.';
    var corpo = 'PROCEDIMENTO: ' + p.nome + ' (' + p.sigla + ')\nLEGISLAÇÃO: ' + (p.legislacao || []).join('; ') + '\nBAREMA DO NJD: ' + (p.barema || []).join('; ') + '\nORIENTAÇÕES E ERROS COMUNS:\n' + regras +
      '\n\nDADOS:\n' + JSON.stringify(A.resumoParaIA(), null, 1) + '\n\nPRAZOS:\n' + (A.listaPrazos ? A.listaPrazos() : []).map(function (z) { return z.rot + ': vence ' + new Date(z.lim).toLocaleDateString('pt-BR'); }).join('\n') + '\n\nAUTOS:\n' + autosTxt;
    if (A.pref.anonimizar) corpo = A.anonimizar(corpo, mapa);
    var cmd = { sistema: sis, usuario: corpo, mapa: mapa, json: true };
    if (A.pref.ia === 'copiar') { copiarCmd(cmd, 'rv-res', mostrarRevisao); return; }
    var b = $('#rv-ia'); b.disabled = true; $('#rv-res').innerHTML = '<p class="muted">⏳ A IA está revisando os autos…</p>';
    A.chamarIA(cmd).then(function (t) { mostrarRevisao(lerJSON(A.pref.anonimizar ? A.desanonimizar(t, mapa) : t)); })
      .catch(function (e) { $('#rv-res').innerHTML = '<p class="val atencao">⚠️ ' + esc(e.message || String(e)) + '</p>'; }).then(function () { b.disabled = false; });
  }
  function mostrarRevisao(j) {
    if (!j) { $('#rv-res').innerHTML = '<p class="val atencao">⚠️ A IA não devolveu a revisão no formato esperado. Tente de novo.</p>'; return; }
    $('#rv-res').innerHTML = (j.pronto_para_remessa === true ? '<p class="val ok">✔ Na avaliação da IA, os autos estão prontos para remessa.</p>' : j.pronto_para_remessa === false ? '<p class="val atencao">⚠️ Na avaliação da IA, ainda há pendências antes da remessa.</p>' : '') +
      htmlProblemas(j.problemas || [], 'A IA não encontrou problemas.') +
      ((j.pontos_fortes || []).length ? '<p><b>Pontos fortes</b></p><ul>' + j.pontos_fortes.map(function (x) { return '<li>' + esc(String(x)) + '</li>'; }).join('') + '</ul>' : '');
  }
  function lerJSON(t) { t = String(t || ''); var i = t.indexOf('{'), f = t.lastIndexOf('}'); try { return JSON.parse(t.slice(i, f + 1)); } catch (e) { return null; } }
  function copiarCmd(cmd, alvo, depois) {
    var txt = 'INSTRUÇÕES (siga à risca):\n' + cmd.sistema + '\n\n' + cmd.usuario;
    $('#' + alvo).innerHTML = '<p class="muted">Modo copiar e colar: copie o comando, cole na IA e traga a resposta (o JSON).</p><div class="acoes-linha"><button class="btn sec mini" id="' + alvo + '-cp">📋 Copiar comando</button></div>' +
      '<textarea id="' + alvo + '-txt" rows="4" placeholder="Cole aqui a resposta"></textarea><div class="acoes-linha"><button class="btn sec mini" id="' + alvo + '-ler">Ler resposta</button></div>';
    $('#' + alvo + '-cp').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { A.toast('Comando copiado.'); }, function () { $('#' + alvo + '-txt').value = txt; $('#' + alvo + '-txt').select(); }); };
    $('#' + alvo + '-ler').onclick = function () { var j = lerJSON(A.pref.anonimizar ? A.desanonimizar($('#' + alvo + '-txt').value, cmd.mapa) : $('#' + alvo + '-txt').value); if (!j) { A.toast('Não reconheci a resposta. Cole o JSON inteiro.'); return; } depois(j); };
  }

  // ---------------------------------------------------------- 4) QUESITOS AOS MILITARES
  var quesitos = null;
  function fmtNum(m) {   // matrícula do REDS (1312776) → nº de polícia (131.277-6)
    var d = String(m || '').replace(/\D/g, '');
    return d.length === 7 ? d.slice(0, 3) + '.' + d.slice(3, 6) + '-' + d.slice(6) : m || '';
  }
  A.abrirQuesitos = function () {
    if (!A.estado) { A.toast('Abra um procedimento primeiro.'); return; }
    A.abrirJanela('<h2>❓ Quesitos aos militares</h2><p class="muted">Envie a denúncia e o REDS (PDF, inclusive escaneado, Word ou foto). A IA identifica os militares envolvidos e monta, para cada um, quesitos objetivos ligados a cada alegação, além da mensagem pronta para o Painel Administrativo (PA).</p>' +
      '<label>Denúncia, REDS e outros documentos<input type="file" id="qs-arqs" multiple accept=".docx,.odt,.pdf,.txt,application/pdf,image/*"></label>' +
      '<label class="chk"><input type="checkbox" id="qs-pecas" checked> <span>Usar também as peças já prontas (ex.: termo do reclamante)</span></label>' +
      '<label>Foco (opcional)<textarea id="qs-foco" rows="2" placeholder="Ex.: militares da viatura SYD1G91; uso de espargidor e ameaça de prisão"></textarea></label>' +
      '<label>Prazo para resposta<input type="date" id="qs-prazo"></label>' +
      '<label class="ia-linha-sel">IA: <span class="ia-sel-slot">' + A.htmlSeletorIA() + '</span></label>' +
      '<div class="acoes-linha"><button class="btn" id="qs-ir">❓ Montar os quesitos</button></div><div id="qs-res"></div>');
    var d = new Date(Date.now() + 4 * 864e5); $('#qs-prazo').value = d.toISOString().slice(0, 10);
    A.atualizarSeletoresIA();
  };
  function montarQuesitos() {
    if (A.pref.ia === 'off') { A.toast('Escolha uma IA no seletor.'); return; }
    var arqs = $('#qs-arqs').files, b = $('#qs-ir'); b.disabled = true; $('#qs-res').innerHTML = '<p class="muted">⏳ Lendo os documentos…</p>';
    (arqs.length && A.lerArquivosImportacao ? A.lerArquivosImportacao(arqs) : Promise.resolve('')).then(function (txt) {
      var pecas = $('#qs-pecas').checked ? textoAutos() : '';
      if (!txt.trim() && !pecas) throw new Error('Envie a denúncia e o REDS (ou marque "usar as peças já prontas").');
      var mapa = A.pref.anonimizar ? A.mapaAnonimizacao() : [], p = A.proc();
      var sis = 'Você é encarregado experiente de procedimentos da PMMG. A partir dos DOCUMENTOS: (1) identifique os militares envolvidos no fato apurado (nome completo, posto/graduação, nº de polícia ou matrícula, unidade, viatura e função no fato); ' +
        '(2) liste as alegações da denúncia; (3) elabore, para CADA militar, de 8 a 12 quesitos objetivos, numerados, neutros (sem induzir a resposta), cada um ligado a uma alegação ou a um ponto do REDS, cobrindo: cenário encontrado, chamados prévios, conduta das pessoas, ' +
        'meios empregados e motivo (necessidade, proporcionalidade, moderação), uso de instrumentos de menor potencial ofensivo e de arma de fogo, entrada em estabelecimento, contato físico, falas dirigidas ao reclamante (inclusive menção a prisão), ' +
        'e um quesito final perguntando se deseja acrescentar informação, prova ou testemunha. Use só o que está nos documentos; não invente militares nem fatos. ' +
        'Responda SOMENTE com JSON: {"militares":[{"posto":"3º Sgt PM","nome":"…","num":"…","matricula":"…","unidade":"…","viatura":"…","funcao":"…","quesitos":["…"]}],"alegacoes":["…"]}.';
      var corpo = 'PROCEDIMENTO: ' + p.nome + ' (' + p.sigla + ')\nDADOS: ' + JSON.stringify(A.resumoParaIA()) + ($('#qs-foco').value.trim() ? '\nFOCO INDICADO PELO ENCARREGADO: ' + $('#qs-foco').value.trim() : '') +
        '\n\nDOCUMENTOS:\n' + String(txt).slice(0, 100000) + (pecas ? '\n\nPEÇAS JÁ PRONTAS:\n' + pecas.slice(0, 60000) : '');
      if (A.pref.anonimizar) corpo = A.anonimizar(corpo, mapa);
      var cmd = { sistema: sis, usuario: corpo, mapa: mapa, json: true };
      if (A.pref.ia === 'copiar') { copiarCmd(cmd, 'qs-res', mostrarQuesitos); return; }
      $('#qs-res').innerHTML = '<p class="muted">⏳ A IA está montando os quesitos…</p>';
      return A.chamarIA(cmd).then(function (t) {
        var j = lerJSON(A.pref.anonimizar ? A.desanonimizar(t, mapa) : t);
        if (!j || !(j.militares || []).length) throw new Error('A IA não identificou militares nos documentos. Confira se o REDS foi enviado.');
        mostrarQuesitos(j);
      });
    }).catch(function (e) { $('#qs-res').innerHTML = '<p class="val atencao">⚠️ ' + esc(e.message || String(e)) + '</p>'; }).then(function () { b.disabled = false; });
  }
  function mensagemPA(m) {
    var d = A.estado.dados, ctx = A.contexto ? A.contexto() : {}, prazo = $('#qs-prazo') && $('#qs-prazo').value ? A.fmt.dataBR($('#qs-prazo').value) : '____';
    var enc = A.ctxPessoa ? A.ctxPessoa(A.estado.grupos.encarregado || {}) : {};
    var num = m.num || fmtNum(m.matricula);
    return 'Assunto: Quesitos – ' + (ctx.ref || A.proc().sigla) + '\nAo: ' + [m.posto, m.nome].filter(Boolean).join(' ') + (num ? ', nº PM ' + num : '') + (m.unidade ? ' – ' + m.unidade : '') + '\n\n' +
      'Na condição de encarregado do ' + A.proc().nome + (ctx.ref ? ' instaurado pelo ' + ctx.ref : '') + ', informo que Vossa Senhoria consta como envolvido nos fatos apurados' + (m.viatura ? ' (viatura ' + m.viatura + ')' : '') + (d.reds ? ', conforme o REDS nº ' + d.reds : '') + '.\n\n' +
      'Para a instrução do procedimento, solicito que responda aos quesitos abaixo até ' + prazo + ', por este Painel Administrativo, ciente de que pode permanecer em silêncio quanto às perguntas cujas respostas possam incriminá-lo (art. 5º, LXIII, da CF/88).\n\n' +
      (m.quesitos || []).map(function (q, i) { return (i + 1) + ') ' + String(q).replace(/^\s*\d+[).\s-]+/, ''); }).join('\n') + '\n\n' + (enc.ass || '') + '\n' + (A.proc().enc || 'Encarregado');
  }
  function mostrarQuesitos(j) {
    quesitos = j;
    var temModelo = A.passos().some(function (p) { return p.modelo && /-quesitos/.test(p.modelo); });
    $('#qs-res').innerHTML = ((j.alegacoes || []).length ? '<p><b>Alegações identificadas</b></p><ul>' + j.alegacoes.map(function (a) { return '<li>' + esc(String(a)) + '</li>'; }).join('') + '</ul>' : '') +
      j.militares.map(function (m, k) {
        return '<details class="imp-item" open><summary><b>' + esc([m.posto, m.nome].filter(Boolean).join(' ')) + '</b> <small class="muted">' + esc([m.num || fmtNum(m.matricula), m.viatura, m.funcao].filter(Boolean).join(' · ')) + '</small></summary>' +
          '<textarea rows="12" data-qs-msg="' + k + '">' + esc(mensagemPA(m)) + '</textarea><div class="acoes-linha"><button class="btn sec mini" data-qs-copiar="' + k + '">📋 Copiar mensagem do PA</button></div></details>';
      }).join('') +
      '<div class="acoes-linha"><button class="btn" id="qs-inv">👮 Colocar os militares em "investigados" (Dados)</button>' + (temModelo ? '<button class="btn sec" id="qs-peca">📄 Salvar como peça de quesitos</button>' : '') + '</div>';
  }

  // ---------------------------------------------------------- 5) PAINEL DE PRAZOS
  function todosPrazos() {
    var salvo = A.estado, out = [];
    A.ORDEM.forEach(function (id) {
      var p = A.PROCS[id]; if (!p || p.fase !== 1 || p.externo || !A.emAndamento(id)) return;
      try {
        A.estado = Object.assign(A.novoEstado(id), A.lerProc(id) || {});
        var d = A.estado.dados, ref = d.portaria || d.numero || d.reds || '';
        var prox = A.passos().filter(function (x) { return !x.opcional && !A.estado.feitos[x.id]; })[0];
        (A.listaPrazos ? A.listaPrazos() : []).forEach(function (z) { if (z.marco && z.lim < Date.now()) return; out.push({ proc: id, sigla: p.sigla, ref: ref, rot: z.rot, lim: z.lim, prox: prox ? prox.titulo : 'tudo concluído' }); });
      } catch (e) { /* ignora */ } finally { A.estado = salvo; }
    });
    return out.sort(function (a, b) { return a.lim - b.lim; });
  }
  A.abrirPainelPrazos = function () {
    var l = todosPrazos(), agora = Date.now();
    A.abrirJanela('<h2>📅 Painel de prazos</h2><p class="muted">Todos os procedimentos em andamento neste aparelho, do prazo mais próximo ao mais distante.</p>' +
      (l.length ? '<div class="painel-prz">' + l.map(function (z) {
        var dias = Math.ceil((z.lim - agora) / 864e5), cls = dias < 0 ? 'venc' : dias <= 3 ? 'alerta' : 'okp';
        return '<button class="prz ' + cls + '" data-proc="' + z.proc + '"><b>' + esc(z.sigla) + (z.ref ? ' ' + esc(z.ref) : '') + ' – ' + esc(z.rot) + '</b><span>vence em ' + new Date(z.lim).toLocaleDateString('pt-BR') + ' · próximo passo: ' + esc(z.prox) + '</span><em>' +
          (dias < 0 ? 'VENCIDO há ' + Math.abs(dias) + ' dia(s)' : dias === 0 ? 'vence HOJE' : 'faltam ' + dias + ' dia(s)') + '</em></button>';
      }).join('') + '</div><div class="acoes-linha"><button class="btn" id="pz-ics">📆 Mandar os prazos para a agenda (.ics)</button></div><p class="muted">O arquivo .ics abre no Google Agenda, no Outlook e no calendário do celular, com lembrete 3 dias antes e no dia do vencimento.</p>'
        : '<p class="muted">Nenhum prazo calculado. Abra um procedimento e preencha as datas de início em Dados.</p>'));
  };
  function ics(l) {
    function dt(ms) { var d = new Date(ms); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
    function txt(s) { return String(s).replace(/[\\,;]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); }
    var agora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//34BPM//Bizu do Encarregado//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'].concat(l.map(function (z, i) {
      return ['BEGIN:VEVENT', 'UID:bizu34-' + z.proc + '-' + i + '-' + dt(z.lim) + '@apf-34bpm.github.io', 'DTSTAMP:' + agora, 'DTSTART;VALUE=DATE:' + dt(z.lim), 'DTEND;VALUE=DATE:' + dt(z.lim + 864e5),
        'SUMMARY:' + txt('⏰ ' + z.sigla + (z.ref ? ' ' + z.ref : '') + ' – ' + z.rot), 'DESCRIPTION:' + txt('Próximo passo: ' + z.prox + '. Bizu do Encarregado – 34º BPM.'),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt('Faltam 3 dias: ' + z.sigla + ' – ' + z.rot), 'TRIGGER:-P3D', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt('Vence hoje: ' + z.sigla + ' – ' + z.rot), 'TRIGGER:PT8H', 'END:VALARM', 'END:VEVENT'].join('\r\n');
    })).concat(['END:VCALENDAR']).join('\r\n');
  }

  // ---------------------------------------------------------- eventos
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var id = b.id;
    if (b.dataset.proc && b.closest('.painel-prz')) { A.fecharJanela(); return; }
    if (id === 'abrir-autos') A.abrirAutos();
    else if (id === 'abrir-midias') A.abrirMidias();
    else if (id === 'abrir-revisao') A.abrirRevisao();
    else if (id === 'abrir-quesitos') A.abrirQuesitos();
    else if (id === 'abrir-painel-prazos' || id === 'abrir-painel-prazos-home') A.abrirPainelPrazos();
    else if (id === 'au-gerar') gerarAutos();
    else if (id === 'rv-ia') revisarIA();
    else if (id === 'qs-ir') montarQuesitos();
    else if (id === 'pz-ics') { A.baixarArquivo('Prazos Bizu 34 BPM.ics', new Blob([ics(todosPrazos())], { type: 'text/calendar' }), 'text/calendar'); }
    else if (b.dataset.auMov) {
      var pr = b.dataset.auMov.split(':'), k = +pr[0], d = +pr[1], j = k + d;
      if (j < 0 || j >= autos.itens.length) return;
      var t = autos.itens[k]; autos.itens[k] = autos.itens[j]; autos.itens[j] = t; desenharItens();
    } else if (b.dataset.auDel) { autos.itens.splice(+b.dataset.auDel, 1); desenharItens(); }
    else if (b.dataset.mdPdf) {
      var m = midias[+b.dataset.mdPdf]; b.disabled = true;
      folhaMidiaPdf(m).then(function (bytes) { baixarPdf(nomeArq('Folha da midia - ' + (m.nome || m.file.name).replace(/\.[^.]+$/, '')) + '.pdf', bytes); })
        .catch(function (er) { A.toast(er.message || String(er), 7000); }).then(function () { b.disabled = false; });
    } else if (b.dataset.mdCopiar) {
      var l = linhaJuntada(midias[+b.dataset.mdCopiar]);
      (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(function () { A.toast('Linha copiada: cole no termo de juntada.'); }, function () { A.toast(l, 12000); });
    } else if (b.dataset.mdJuntada) {
      var jid = juntadaId(), pars = A.paragrafosDa(jid).map(function (x) { return JSON.parse(JSON.stringify(x)); });
      var pos = pars.findIndex(function (p) { return /para constar|lavro este termo/i.test(A.textoPar(p)); });
      var novo = { id: 'pm' + Date.now(), a: 'j', i: true, s: [{ t: linhaJuntada(midias[+b.dataset.mdJuntada]) + ';' }] };
      if (pos < 0) pars.push(novo); else pars.splice(pos, 0, novo);
      pars.forEach(function (p, i) { p.id = 'p' + (i + 1); });
      A.salvarPeca(jid, pars, 'mídia com hash'); A.toast('Mídia inserida no termo de juntada. Confira na prévia.', 5000);
    } else if (b.dataset.qsCopiar) {
      var tx = $('[data-qs-msg="' + b.dataset.qsCopiar + '"]').value;
      (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function () { A.toast('Mensagem copiada: cole no PA.'); }, function () { A.toast('Selecione o texto e copie (Ctrl+C).'); });
    } else if (id === 'qs-inv' && quesitos) {
      var lista = quesitos.militares.map(function (m) { var n = m.num || fmtNum(m.matricula); return [m.posto, m.nome].filter(Boolean).join(' ') + (n ? ', nº ' + n : '') + (m.unidade ? ' (' + m.unidade + ')' : ''); }).join('; ');
      A.estado.dados.investigados_txt = lista; A.salvar(); if (A.preencherForm) A.preencherForm(); A.toast('Militares colocados em "investigados".');
    } else if (id === 'qs-peca' && quesitos) {
      var qid = A.passos().filter(function (p) { return p.modelo && /-quesitos/.test(p.modelo); })[0].modelo;
      var ps = [];
      quesitos.militares.forEach(function (m, k) {
        var linhasTx = $('[data-qs-msg="' + k + '"]').value.split('\n');
        if (k) ps.push({ a: 'l', s: [] });
        linhasTx.forEach(function (t) { ps.push({ a: /^\d+\)/.test(t) ? 'l' : 'j', i: !/^(Assunto|Ao):/.test(t) && !/^\d+\)/.test(t) && !!t.trim(), s: /^(Assunto|Ao):/.test(t) ? [{ t: t.split(':')[0] + ':', b: true }, { t: t.slice(t.indexOf(':') + 1) }] : [{ t: t }] }); });
      });
      ps.forEach(function (p, i) { p.id = 'p' + (i + 1); });
      A.salvarPeca(qid, ps, 'quesitos gerados'); A.fecharJanela(); A.abrirPrevia && A.abrirPrevia(qid);
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'au-fls') $('#au-fls-op').hidden = !t.checked;
    else if (t.id === 'au-arqs') { Array.prototype.forEach.call(t.files, function (f) { autos.itens.push({ tipo: 'arquivo', file: f, rot: f.name.replace(/\.[^.]+$/, '').replace(/^[0-9a-f]{8}-/, '').replace(/[_]+/g, ' '), incluir: true }); }); t.value = ''; desenharItens(); }
    else if (t.dataset.auInc) autos.itens[+t.dataset.auInc].incluir = t.checked;
    else if (t.id === 'md-arqs') {
      Array.prototype.forEach.call(t.files, function (f) {
        var m = { file: f, nome: f.name, conteudo: '', origem: '', link: '', hash: '', dur: null }; midias.push(m);
        Promise.all([sha256(f), duracao(f)]).then(function (r) { m.hash = r[0]; m.dur = r[1]; desenharMidias(); }, function (er) { m.hash = 'erro: ' + (er.message || er); desenharMidias(); });
      });
      t.value = ''; desenharMidias();
    }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.auRot) autos.itens[+t.dataset.auRot].rot = t.value;
    else if (t.dataset.md) midias[+t.dataset.md][t.dataset.k] = t.value;
  });

  /* ===================================================== Jurisprudência para soluções (consulta) */
  A.abrirJuris = function () {
    A.abrirJanela('<h2>📚 Jurisprudência e doutrina para soluções</h2><p class="muted">Compilação usada em soluções de RIP, IPM e LI: temas gerais (excludentes, busca, domicílio, palavra da vítima, justa causa…) e hipóteses de cada crime do CPM e da legislação comum. O “Concluir com a IA” já usa os temas que combinam com o caso.</p>' +
      '<input id="jz-q" type="search" placeholder="Pesquisar: legítima defesa, abandono de posto, art. 223, algemas…" style="width:100%"><div id="jz-lista" class="jz-lista"></div><div id="jz-txt" class="jz-txt" hidden></div>');
    var q = document.getElementById('jz-q'), lista = document.getElementById('jz-lista'), caixa = document.getElementById('jz-txt'), esc = A.escapar || function (x) { return String(x).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    lista.innerHTML = '<p class="muted">Carregando…</p>';
    A.carregarJuris().then(function (J) {
      function norm(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
      function pinta() {
        var t = norm(q.value).trim(), ws = t.split(/\s+/), it = J.temas.filter(function (x) { return !t || ws.every(function (w) { return norm(x.titulo + ' ' + x.t).indexOf(w) >= 0; }); });
        if (t) it.sort(function (a, b) { var na = ws.filter(function (w) { return norm(a.titulo).indexOf(w) >= 0; }).length, nb = ws.filter(function (w) { return norm(b.titulo).indexOf(w) >= 0; }).length; return nb - na; });
        lista.innerHTML = it.length ? it.map(function (x, i) { return '<button class="btn sec jz-item" data-jz="' + J.temas.indexOf(x) + '">' + esc(x.titulo) + '</button>'; }).join('') : '<p class="muted">Nada encontrado.</p>';
      }
      q.oninput = pinta; pinta();
      lista.onclick = function (ev) {
        var b = ev.target.closest('[data-jz]'); if (!b) return; var x = J.temas[+b.dataset.jz];
        caixa.hidden = false; caixa.innerHTML = '<h3>' + esc(x.titulo) + '</h3><div class="acoes-linha"><button class="btn" id="jz-copiar">Copiar texto</button></div><div class="jz-corpo">' + esc(x.t).replace(/\n/g, '<br><br>') + '</div>';
        document.getElementById('jz-copiar').onclick = function () { navigator.clipboard.writeText(x.titulo + '\n\n' + x.t).then(function () { A.toast('Texto copiado.'); }); };
        caixa.scrollIntoView({ behavior: 'smooth' });
      };
    });
  };
  document.addEventListener('click', function (ev) { if (ev.target.closest('#abrir-juris')) A.abrirJuris(); });
})();
