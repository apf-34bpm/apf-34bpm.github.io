/* Ferramentas 34º BPM – leitor de documentos (PDF com texto, PDF escaneado/"foto", imagens, DOCX, TXT)
   Desenvolvido por Arêdes, Asp 26.
   - PDF com texto: extrai o texto (pdf.js).
   - PDF escaneado (sem texto, como o REDS impresso e digitalizado): transforma cada página em imagem;
     com ocr:true, lê o texto das páginas no próprio aparelho (Tesseract, português), sem enviar nada.
   - Imagens (JPG/PNG): devolve a imagem reduzida e, com ocr:true, o texto lido.
   Uso: const r = await F34Leitor.ler(arquivos, { ocr: true|false, maxPaginas: 15, progresso: t => ... })
        -> { texto, imagens: [Blob], escaneado: bool, paginas: n }
   Nas páginas hospedadas, as bibliotecas vêm do próprio site (apf-34bpm.github.io); no artefato do Claude, da CDN. */
(function () {
  'use strict';
  var eu = document.currentScript && document.currentScript.src;
  var RAIZ = eu ? eu.replace(/[^/]*$/, '') : 'https://apf-34bpm.github.io/';
  var CDN = false;
  var CFG = {};
  function caminhos() {
    if (CDN || !/^https?:/.test(RAIZ)) return {
      pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
      pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
      tess: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
      tessWorker: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
      tessCore: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',
      lang: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/por/4.0.0_best_int',
      mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
      blob: true
    };
    return {
      pdf: RAIZ + 'pdf.min.js', pdfWorker: RAIZ + 'pdf.worker.min.js',
      tess: RAIZ + 'ocr/tesseract.min.js', tessWorker: RAIZ + 'ocr/worker.min.js', tessCore: RAIZ + 'ocr', lang: RAIZ + 'ocr',
      mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js', blob: false
    };
  }
  var libs = {};
  function lib(url) {
    return libs[url] || (libs[url] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = url; s.onload = ok;
      s.onerror = function () { delete libs[url]; no(new Error('Não foi possível carregar o leitor de documentos. Confira a internet.')); };
      document.head.appendChild(s);
    }));
  }
  async function pdfjs() {
    var c = Object.assign(caminhos(), CFG);
    if (!window.pdfjsLib) await lib(c.pdf);
    if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) window.pdfjsLib.GlobalWorkerOptions.workerSrc = c.pdfWorker;
    return window.pdfjsLib;
  }
  function reduz(src, max, q) {
    return new Promise(function (ok) {
      var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, s = Math.min(1, (max || 1600) / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
      c.toBlob(ok, 'image/jpeg', q || 0.82);
    });
  }
  function carregaImg(blob) {
    return new Promise(function (ok, no) { var u = URL.createObjectURL(blob), i = new Image(); i.onload = function () { ok(i); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }; i.onerror = function () { no(new Error('Imagem inválida')); }; i.src = u; });
  }

  // ------------------------------------------------------------ OCR (Tesseract, português)
  var ocrW = null;
  async function ocrWorker(prog) {
    if (ocrW) return ocrW;
    var c = Object.assign(caminhos(), CFG);
    prog && prog('Preparando a leitura de documento escaneado (1ª vez baixa cerca de 5 MB)…');
    await lib(c.tess);
    ocrW = await window.Tesseract.createWorker('por', 1, { workerPath: c.tessWorker, corePath: c.tessCore, langPath: c.lang, workerBlobURL: c.blob, gzip: true });
    await ocrW.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' });
    return ocrW;
  }
  async function ocr(fonte, prog, rotulo) {
    var w = await ocrWorker(prog);
    prog && prog('Lendo ' + rotulo + '…');
    var r = await w.recognize(fonte);
    return (r && r.data && r.data.text) || '';
  }

  // ------------------------------------------------------------ limpeza de texto de REDS/BO
  function limpar(t) {
    return String(t || '').split(/\r?\n/).filter(function (l) {
      var x = l.trim();
      if (!x) return true;
      return !/SISTEMA INTEGRADO DE SEGURAN/i.test(x) && !/BOLETIM DE OCORR[ÊE]NCIA.{0,12}BO N[ÚU]MERO/i.test(x) && !/^\W{0,3}TAMEN\W*$/i.test(x) &&
        !/^DIGITADOR:/i.test(x) && !/^GERADO POR:/i.test(x) && !/^Registro reaberto/i.test(x) && !/^\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}$/.test(x) && !/^[^\wÀ-ú]{0,3}$/.test(x);
    }).join('\n').replace(/[ \t]{3,}/g, '   ').replace(/\n{3,}/g, '\n\n').trim();
  }

  // ------------------------------------------------------------ leitura
  async function lerPdf(f, o, saida) {
    var P = await pdfjs(), prog = o.progresso;
    var doc = await P.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise, t = '';
    for (var i = 1; i <= doc.numPages; i++) {
      var pg = await doc.getPage(i), it = (await pg.getTextContent()).items, ly = null;
      it.forEach(function (x) { t += (ly !== null && Math.abs(ly - x.transform[5]) > 3 ? '\n' : ' ') + x.str; ly = x.transform[5]; });
      t += '\n';
    }
    saida.paginas += doc.numPages;
    if (t.replace(/\s/g, '').length >= 40 * Math.min(doc.numPages, 3)) { saida.texto += '\n--- ' + f.name + ' ---\n' + t; return; }
    // PDF escaneado ("foto"): cada página vira imagem; com OCR, também texto.
    saida.escaneado = true;
    var n = Math.min(doc.numPages, o.maxPaginas || 15), txt = '';
    for (var k = 1; k <= n; k++) {
      prog && prog('Página ' + k + ' de ' + n + ' do documento escaneado…');
      var p = await doc.getPage(k);
      if (o.imagens !== false) {
        var vp = p.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        await p.render({ canvasContext: g, viewport: vp }).promise; saida.imagens.push(await reduz(c, 1700, 0.8)); c.width = c.height = 0;
      }
      if (o.ocr && !saida._ocrFalhou) try {
        var vp2 = p.getViewport({ scale: 3.4 }), c2 = document.createElement('canvas'); c2.width = vp2.width; c2.height = vp2.height;
        var g2 = c2.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, c2.width, c2.height);
        await p.render({ canvasContext: g2, viewport: vp2 }).promise;
        var tp = await ocr(c2, prog, 'a página ' + k + ' de ' + n + ' (leitura de texto no aparelho)'); saida.textos.push(tp); txt += '\n' + tp; c2.width = c2.height = 0;
      } catch (e) { saida._ocrFalhou = true; saida.avisos.push('Não foi possível ler o texto das páginas neste aparelho (' + (e.message || e) + '). As páginas seguem como imagem.'); }
    }
    if (doc.numPages > n) saida.avisos.push('O documento tem ' + doc.numPages + ' páginas; foram lidas as ' + n + ' primeiras.');
    if (txt.trim()) saida.texto += '\n--- ' + f.name + ' (texto lido da imagem; pode conter erros de leitura) ---\n' + txt.trim();
  }
  async function ler(arquivos, o) {
    o = o || {};
    var saida = { texto: '', imagens: [], escaneado: false, paginas: 0, avisos: [], textos: [] };
    for (var i = 0; i < (arquivos || []).length; i++) {
      var f = arquivos[i], nm = (f.name || '').toLowerCase();
      if ((f.type || '').indexOf('image/') === 0) {
        var img = await carregaImg(f);
        if (o.imagens !== false) saida.imagens.push(await reduz(img, 1700, 0.82));
        if (o.ocr && !saida._ocrFalhou) try { var t = await ocr(img, o.progresso, 'a foto ' + (f.name || '')); if (t.trim()) saida.texto += '\n--- ' + f.name + ' (texto lido da foto; pode conter erros) ---\n' + t.trim(); } catch (e) { saida._ocrFalhou = true; saida.avisos.push('Não foi possível ler o texto da foto neste aparelho.'); }
        saida.escaneado = true; saida.paginas++;
      } else if (nm.slice(-4) === '.pdf' || f.type === 'application/pdf') await lerPdf(f, o, saida);
      else if (nm.slice(-5) === '.docx') {
        var c = Object.assign(caminhos(), CFG); await lib(c.mammoth);
        var r = await window.mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() }); saida.texto += '\n--- ' + f.name + ' ---\n' + r.value;
      } else saida.texto += '\n--- ' + f.name + ' ---\n' + await f.text();
    }
    saida.texto = saida.texto.trim();
    return saida;
  }
  /* Claude da conta (artefato): aceita poucas imagens por pedido. Transcreve as páginas em lotes
     e devolve o texto, para o pedido principal seguir só com texto. */
  async function transcrever(sample, imgs, prog) {
    var lote = 4;
    try { var lim = sample.limits ? await sample.limits() : null; var n = lim && (lim.maxImages || lim.max_images || (typeof lim.images === 'number' ? lim.images : 0)); if (n > 0) lote = Math.min(lote, n); } catch (e) { /* usa 4 */ }
    var partes = [], total = Math.ceil(imgs.length / lote);
    for (var i = 0; i < imgs.length; i += lote) {
      var k = i / lote + 1, ini = i + 1, fim = Math.min(i + lote, imgs.length);
      prog && prog('O Claude está lendo as páginas ' + ini + ' a ' + fim + ' de ' + imgs.length + ' (parte ' + k + ' de ' + total + ')…');
      var r = await sample('Transcreva fielmente TODO o texto destas imagens, que são as páginas ' + ini + ' a ' + fim + ' de um documento policial (REDS/BO da PMMG). Mantenha a ordem, os rótulos dos campos e os valores (ex.: "DATA/HORA DO FATO: 06/12/2026 04:30"), e o histórico completo, palavra por palavra. Não resuma, não comente e não acrescente nada. Indique o início de cada página com "[Página N]".', { images: imgs.slice(i, i + lote), modelTier: 'default' });
      partes.push((r && r.text) || '');
    }
    return partes.join('\n\n').trim();
  }
  window.F34Leitor = {
    transcrever: transcrever,
    ler: ler, ocr: function (fonte, prog) { return ocr(fonte, prog, 'a imagem'); }, limpar: limpar,
    usarCDN: function (v) { CDN = v !== false; }, config: function (c) { CFG = c || {}; }
  };
})();
