/* Geração do .docx sobre a folha-modelo (cabeçalho oficial na 1ª página de cada peça). Roda no navegador. */
(function () {
  'use strict';
  var A = window.APF;
  var MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var folhaBytes = null;

  function bytes(b64) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function x(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var RPR_BASE = '<w:rFonts w:ascii="Rawline" w:hAnsi="Rawline" w:cs="Arial"/>';
  function run(seg, opts) {
    var sz = '22';  // Rawline 11 em todas as peças
    var hl = seg.hl && !opts.semDestaque;
    var rpr = RPR_BASE + (seg.b ? '<w:b/><w:bCs/>' : '') + (hl ? '<w:highlight w:val="yellow"/>' : '') + '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>';
    return '<w:r><w:rPr>' + rpr + '</w:rPr><w:t xml:space="preserve">' + x(seg.t) + '</w:t></w:r>';
  }
  function par(p, opts) {
    var jc = { c: 'center', r: 'right' }[p.a] || 'both';  // texto justificado (centralizado e à direita continuam)
    var txt = A.textoPar(p);
    var assinatura = /^_{10,}$/.test(txt.trim());
    var ppr = '<w:spacing w:before="' + (assinatura ? 720 : 0) + '" w:after="0" w:line="360" w:lineRule="auto"/>' +
      (p.i ? '<w:ind w:firstLine="1418"/>' : '<w:ind w:left="0" w:right="0" w:firstLine="0"/>') +
      (assinatura || p.t ? '<w:keepNext/>' : '') + '<w:jc w:val="' + jc + '"/>';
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
  function carimboFls(zip, xml) {
    var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    var f = '<w:rFonts w:ascii="Rawline" w:hAnsi="Rawline" w:cs="Arial"/>', L = 1700;
    var bd = function (sp) { return ['top', 'left', 'bottom', 'right'].map(function (k) { return '<w:' + k + ' w:val="single" w:sz="6" w:space="' + sp + '" w:color="000000"/>'; }).join(''); };
    var lin = function (t, b, sz, depois, borda) { return '<w:p><w:pPr>' + (borda ? '<w:pBdr>' + bd(3) + '</w:pBdr>' : '') + '<w:spacing w:before="0" w:after="' + depois + '" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="left"/></w:pPr><w:r><w:rPr>' + f + (b ? '<w:b/>' : '') + '<w:sz w:val="' + sz + '"/></w:rPr><w:t xml:space="preserve">' + t + '</w:t></w:r></w:p>'; };
    // 1ª folha: o carimbo vira a última coluna do cabeçalho, na altura do brasão, no canto oposto
    var caixa = function (larg) { return '<w:tbl><w:tblPr><w:tblW w:w="' + larg + '" w:type="dxa"/><w:jc w:val="right"/><w:tblBorders>' + bd(0) + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
      '<w:tblGrid><w:gridCol w:w="' + larg + '"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="' + larg + '" w:type="dxa"/></w:tcPr>' + lin('Fls. ________', true, 20, 40) + lin('Rubrica: __________', false, 16, 0) + '</w:tc></w:tr></w:tbl>'; };
    var mini = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';
    var cel = '<w:tc><w:tcPr><w:tcW w:w="' + L + '" w:type="dxa"/><w:tcMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar><w:vAlign w:val="center"/></w:tcPr>' + caixa(L) + mini + '</w:tc>';
    xml = xml.replace('<w:tblW w:w="9072" w:type="dxa"/>', '<w:tblW w:w="9901" w:type="dxa"/>').replace('<w:gridCol w:w="7371"/>', '<w:gridCol w:w="6500"/><w:gridCol w:w="' + L + '"/>')
      .replace('<w:tcW w:w="7371" w:type="dxa"/>', '<w:tcW w:w="6500" w:type="dxa"/>').replace('</w:tc></w:tr></w:tbl>', '</w:tc>' + cel + '</w:tr></w:tbl>');
    // demais folhas (sem brasão): o carimbo no canto superior direito, pelo cabeçalho da página
    var tab = caixa(L);
    var fim = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p>';
    zip.file('word/header_fls.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + W + '>' + tab + fim + '</w:hdr>');
    zip.file('word/header_fls1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + W + '>' + fim + '</w:hdr>');
    var rels = zip.file('word/_rels/document.xml.rels').asText();
    if (rels.indexOf('header_fls.xml') < 0) zip.file('word/_rels/document.xml.rels', rels.replace('</Relationships>', '<Relationship Id="rIdFls" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header_fls.xml"/><Relationship Id="rIdFls1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header_fls1.xml"/></Relationships>'));
    var ct = zip.file('[Content_Types].xml').asText(), H = 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml';
    if (ct.indexOf('header_fls.xml') < 0) zip.file('[Content_Types].xml', ct.replace('</Types>', '<Override PartName="/word/header_fls.xml" ContentType="' + H + '"/><Override PartName="/word/header_fls1.xml" ContentType="' + H + '"/></Types>'));
    return xml.replace(/(<w:sectPr\b[^>]*>)(?![\s\S]*<w:sectPr\b)/, '$1<w:headerReference w:type="default" r:id="rIdFls"/><w:headerReference w:type="first" r:id="rIdFls1"/>')
      .replace(/w:header="\d+"/, 'w:header="340"').replace(/(<w:docGrid\b)(?![\s\S]*<w:docGrid\b)/, '<w:titlePg/>$1');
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
    var corpo = '<w:p><w:pPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/></w:pPr></w:p>' +
      pars.map(function (p) { return par(p, opts); }).join('');
    var m = id ? A.modelo(id) : {};
    if (opts.incluirOrientacao && m && m.orientacao) {
      corpo += par({ a: 'j', s: [{ t: 'ORIENTAÇÃO DO SISTEMA (apague antes de imprimir): ', b: true, hl: true }, { t: m.orientacao, hl: true }] }, {});
    }
    xml = xml.replace('{{CMD}}', x(cab.cmd || 'REGIÃO DE POLÍCIA MILITAR')).replace('{{UNI}}', x(cab.uni || 'UNIDADE'))
      .replace('{{PORT}}', x(cab.port || '')).replace('{{CORPO}}', corpo);
    if (opts.carimbo != null ? opts.carimbo : A.pref.carimbo_fls) xml = carimboFls(zip, xml);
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
