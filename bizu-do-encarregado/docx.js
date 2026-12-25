/* Geração do .docx sobre a folha-modelo do 34º BPM (cabeçalho oficial e carimbo Fl./Ass. em todas as páginas). Roda no navegador. */
(function () {
  'use strict';
  var A = window.APF;
  var MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var folhaBytes = null;

  function bytes(b64) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function x(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ---------- Assinaturas no padrão do 34º BPM (linha; "NOME COMPLETO, POSTO PM" e a função em negrito e caixa alta).
     Converte o bloco antigo (linha ____ / posto e nome / função) em qualquer peça, nova ou já editada. */
  var RE_POSTO = /^(Cel|Ten Cel|Maj|Cap|1º Ten|2º Ten|Asp Of|Sub ?Ten|Subten|1º Sgt|2º Sgt|3º Sgt|Cb|Sd(?: 1ª Cl| 2ª Cl)?)\s+PM\s+(.+)$/i;
  function txtP(p) { return (p && p.s || []).map(function (s) { return s.t; }).join(''); }
  function caixa(s) { return String(s || '').toLocaleUpperCase('pt-BR'); }
  A.assinaturaTexto = function (t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    var m = t.match(RE_POSTO);
    return m ? caixa(m[2]) + ', ' + caixa(m[1]) + ' PM' : caixa(t);
  };
  A.assinaturas = function (pars) {
    if (!Array.isArray(pars)) return pars;
    var out = [];
    for (var i = 0; i < pars.length; i++) {
      var p = pars[i], t = txtP(p).trim();
      if (/^_{10,}$/.test(t) && p.a === 'c' && pars[i + 1] && pars[i + 1].a === 'c') {
        var nome = pars[i + 1], tn = txtP(nome).trim(), vazio = nome.s.every(function (s) { return s.vazio || !s.t.trim(); });
        var hl = nome.s.some(function (s) { return s.hl; });
        out.push(Object.assign({}, p, { assinl: 1 }));   // linha para a assinatura
        out.push(Object.assign({}, nome, { assin: 1, s: vazio ? nome.s.map(function (s) { return Object.assign({}, s, { b: true }); }) : [{ t: A.assinaturaTexto(tn), b: true, hl: hl }] }));
        var f = pars[i + 2], tf = txtP(f).trim();
        if (f && f.a === 'c' && tf && !/^_{10,}$/.test(tf) && tf.length < 120) { out.push(Object.assign({}, f, { assinf: 1, s: f.s.map(function (s) { return Object.assign({}, s, { t: caixa(s.t), b: true }); }) })); i += 2; }
        else i += 1;
        continue;
      }
      out.push(p);
    }
    return out;
  };
  (function () {
    var pre = A.preencher, pd = A.paragrafosDa;
    if (pre && !pre._assin) { A.preencher = function () { return A.assinaturas(pre.apply(this, arguments)); }; A.preencher._assin = 1; }
    if (pd && !pd._assin) { A.paragrafosDa = function () { return A.assinaturas(pd.apply(this, arguments)); }; A.paragrafosDa._assin = 1; }
  })();

  var RPR_BASE = '<w:rFonts w:ascii="Rawline" w:hAnsi="Rawline" w:cs="Arial"/>';
  function run(seg, opts) {
    var sz = '22';  // Rawline 11 em todas as peças (padrão do 34º BPM)
    var hl = seg.hl && !opts.semDestaque;
    var rpr = RPR_BASE + (seg.b ? '<w:b/><w:bCs/>' : '') + (hl ? '<w:highlight w:val="yellow"/>' : '') + '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>';
    return '<w:r><w:rPr>' + rpr + '</w:rPr><w:t xml:space="preserve">' + x(seg.t) + '</w:t></w:r>';
  }
  function par(p, opts) {
    var jc = { c: 'center', r: 'right' }[p.a] || 'both';
    var txt = A.textoPar(p), vazioLinha = !txt.trim();
    var antes = p.assinl ? 720 : 0, depois = p.assinl || p.assin ? 0 : p.assinf ? 240 : p.t ? 240 : vazioLinha ? 0 : 120;
    var ppr = '<w:spacing w:before="' + antes + '" w:after="' + depois + '" w:line="276" w:lineRule="auto"/>' +
      (p.i ? '<w:ind w:firstLine="709"/>' : '<w:ind w:left="0" w:right="0" w:firstLine="0"/>') +
      (p.assinl || p.assin || p.t ? '<w:keepNext/>' : '') + (p.assin || p.assinf ? '<w:keepLines/>' : '') + '<w:jc w:val="' + jc + '"/>';
    return '<w:p><w:pPr>' + ppr + '</w:pPr>' + p.s.map(function (s) { return run(s, opts); }).join('') + '</w:p>';
  }


  /* Capa em estilo próprio (ex.: RIP): modelo de folha inteira com título grande, cidade e ano. */
  var capaBytes = null;
  function capaDocx(pr, opts) {
    if (!capaBytes) capaBytes = bytes(window.CAPA_RIP_B64);
    var zip = new window.PizZip(capaBytes), c = A.contexto(), cab = A.cabecalho(), branco = opts.preencher === false;
    var titulo = pr.sigla + ' ' + (!branco && c.portaria_num ? c.portaria_num : '______/__');
    var rep = function (f, pares) { var t = zip.file(f); if (!t) return; var s = t.asText(); pares.forEach(function (p) { s = s.replace(p[0], x(p[1])); }); zip.file(f, s); };
    rep('word/header1.xml', [['{{CMD}}', cab.cmd || 'REGIÃO DE POLÍCIA MILITAR'], ['{{UNI}}', cab.uni || 'UNIDADE']]);
    rep('word/document.xml', [['{{TITULO}}', titulo], ['{{CIDADE}}', branco ? 'CIDADE' : (c.cidade_up || String(c.cidade || '').toUpperCase() || 'CIDADE')], ['{{ANO}}', branco ? '____' : (c.ano_capa || String(new Date().getFullYear()))]]);
    return zip.generate({ type: 'uint8array', compression: 'DEFLATE' });
  }

  /* Gera o .docx (Uint8Array) de uma peça. opts: {preencher, semDestaque, incluirOrientacao} */
  /* Carimbo de folhas (opcional): quadro "Fls. ____ / Rubrica" no canto superior direito de todas as folhas da peça. */
  /* Carimbo de folhas (opcional): quadro "Fls. ____ / Rubrica" quase encostado no canto superior direito da folha,
     fora da área do texto, igual em todas as folhas. Fica no cabeçalho da página, então não mexe na formatação. */
  function carimboFls(zip, xml) {
    var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    var f = '<w:rFonts w:ascii="Rawline" w:hAnsi="Rawline" w:cs="Arial"/>', L = 2835;   // 5 cm (cerca de três dedos)
    var bd = ['top', 'left', 'bottom', 'right'].map(function (k) { return '<w:' + k + ' w:val="single" w:sz="6" w:space="0" w:color="000000"/>'; }).join('');
    var lin = function (t, b, sz, depois, antes) { return '<w:p><w:pPr><w:spacing w:before="' + (antes || 0) + '" w:after="' + depois + '" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="left"/></w:pPr><w:r><w:rPr>' + f + (b ? '<w:b/>' : '') + '<w:sz w:val="' + sz + '"/></w:rPr><w:t xml:space="preserve">' + t + '</w:t></w:r></w:p>'; };
    // 11906 = largura da folha A4; o quadro fica a 0,5 cm da borda direita e a 0,2 cm da borda de cima, sem invadir a margem de 2 cm do texto
    var tab = '<w:tbl><w:tblPr><w:tblpPr w:leftFromText="0" w:rightFromText="0" w:topFromText="0" w:bottomFromText="0" w:vertAnchor="page" w:horzAnchor="page" w:tblpX="' + (11906 - 284 - L) + '" w:tblpY="113"/><w:tblOverlap w:val="never"/><w:tblW w:w="' + L + '" w:type="dxa"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      '<w:tblGrid><w:gridCol w:w="' + L + '"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="' + L + '" w:type="dxa"/></w:tcPr>' + lin('Fls. ____________', true, 24, 0) + lin('Rubrica: _______________', false, 20, 0, 100) + '</w:tc></w:tr></w:tbl>';
    var fim = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';
    zip.file('word/header_fls.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + W + '>' + tab + fim + '</w:hdr>');
    var rels = zip.file('word/_rels/document.xml.rels').asText();
    if (rels.indexOf('header_fls.xml') < 0) zip.file('word/_rels/document.xml.rels', rels.replace('</Relationships>', '<Relationship Id="rIdFls" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header_fls.xml"/></Relationships>'));
    var ct = zip.file('[Content_Types].xml').asText();
    if (ct.indexOf('header_fls.xml') < 0) zip.file('[Content_Types].xml', ct.replace('</Types>', '<Override PartName="/word/header_fls.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>'));
    return xml.replace(/(<w:sectPr\b[^>]*>)(?![\s\S]*<w:sectPr\b)/, '$1<w:headerReference w:type="default" r:id="rIdFls"/>');
  }

  A.gerarDocx = function (id, opts) {
    opts = opts || {};
    var pr = A.proc && A.proc();
    if (id && /-capa$/.test(String(id).split('@')[0]) && pr && pr.capaEstilo && window.CAPA_RIP_B64 && !opts.pars) return capaDocx(pr, opts);
    if (!folhaBytes) folhaBytes = bytes(window.FOLHA_B64);
    var zip = new window.PizZip(folhaBytes);
    var xml = zip.file('word/document.xml').asText();
    var cab = A.cabecalho();
    var pars = opts.pars || (opts.preencher === false ? A.preencher(id, false) : A.paragrafosDa(id));
    var corpo = '' +
      pars.map(function (p) { return par(p, opts); }).join('');
    var m = id ? A.modelo(id) : {};
    if (opts.incluirOrientacao && m && m.orientacao) {
      corpo += par({ a: 'j', s: [{ t: 'ORIENTAÇÃO DO SISTEMA (apague antes de imprimir): ', b: true, hl: true }, { t: m.orientacao, hl: true }] }, {});
    }
    xml = xml.replace('{{CORPO}}', corpo);
    var carOn = opts.carimbo != null ? opts.carimbo : A.pref.carimbo34 !== false;
    ['word/document.xml', 'word/header1.xml'].forEach(function (f) {   // cabeçalho oficial e carimbo de folha em todas as páginas
      var alvo = f === 'word/document.xml' ? xml : (zip.file(f) ? zip.file(f).asText() : null); if (alvo == null) return;
      alvo = alvo.replace('{{CMD}}', x(cab.cmd || 'REGIÃO DE POLÍCIA MILITAR')).replace('{{UNI}}', x(cab.uni || 'UNIDADE'))
        .replace('{{PORT}}', x(cab.port || '')).replace('{{CARIMBO}}', carOn ? (window.FOLHA_CARIMBO_RUN || '') : '');
      if (f === 'word/document.xml') xml = alvo; else zip.file(f, alvo);
    });
    zip.file('word/document.xml', xml);
    var core = zip.file('docProps/core.xml');
    if (core) zip.file('docProps/core.xml', core.asText().replace(/<dc:title>[^<]*<\/dc:title>/, '').replace(/<dc:creator>[^<]*<\/dc:creator>/, '<dc:creator>Bizu do Encarregado 34 BPM</dc:creator>').replace(/<cp:lastModifiedBy>[^<]*<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy>Bizu do Encarregado 34 BPM</cp:lastModifiedBy>'));
    return zip.generate({ type: 'uint8array', compression: 'DEFLATE' });
  };
  A.MIME_DOCX = MIME;

  A.baixarArquivo = function (nome, dados, mime) {
    var blob = dados instanceof Blob ? dados : new Blob([dados], { type: mime });
    if (window.claude && window.claude.use) {  // dentro do Claude (artefato): o download passa pela permissão do Claude
      window.claude.use('downloads').then(function (dl) { if (!dl) throw 0; return dl.save({ filename: nome, data: blob }); })
        .then(function () { A.toast && A.toast('Arquivo salvo: ' + nome); }, function (e) { A.toast && A.toast(e && e.code === 'declined' ? 'Download cancelado.' : 'Não foi possível salvar o arquivo aqui.'); });
      return;
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  };
  A.baixarPeca = function (id, preencher) {
    var nome = preencher === false ? A.modelo(id).arquivo + ' (em branco).docx' : A.nomeArquivo(id);
    A.baixarArquivo(nome, A.gerarDocx(id, { preencher: preencher, incluirOrientacao: A.pref.incluir_orientacoes }), MIME);
  };
  A.idsDoPacote = function () {
    return A.passos().filter(function (p) {
      var pc = A.estado.pecas[p.modelo];
      return p.modelo && !(pc && pc.incluir === false) && !(p.opcional && !(pc && pc.incluir === true));
    }).map(function (p) { return p.modelo; });
  };
  A.baixarZip = function () {
    var zip = new window.PizZip();
    A.idsDoPacote().forEach(function (id, i) {
      zip.file(String(i + 1).padStart(2, '0') + ' - ' + A.nomeArquivo(id), A.gerarDocx(id, { incluirOrientacao: A.pref.incluir_orientacoes }));
    });
    var d = A.estado.dados, port = String(d.portaria || d.numero || d.reds || '').replace(/[^0-9A-Za-z.-]+/g, '-');
    A.baixarArquivo(A.proc().sigla.replace(/[^0-9A-Za-zÀ-ÿ -]+/g, '') + (port ? ' - ' + port : '') + '.zip', zip.generate({ type: 'uint8array', compression: 'DEFLATE' }), 'application/zip');
  };
})();
