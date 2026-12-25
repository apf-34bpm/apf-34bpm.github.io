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
    var hl = seg.hl && !opts.semDestaque;
    var rpr = RPR_BASE + (seg.b ? '<w:b/><w:bCs/>' : '') + (hl ? '<w:highlight w:val="yellow"/>' : '') + '<w:sz w:val="22"/><w:szCs w:val="22"/>';
    return '<w:r><w:rPr>' + rpr + '</w:rPr><w:t xml:space="preserve">' + x(seg.t) + '</w:t></w:r>';
  }
  function par(p, opts) {
    var jc = { c: 'center', j: 'both', r: 'right', l: 'left' }[p.a] || 'left';
    var txt = A.textoPar(p), vazioLinha = !txt.trim();
    var antes = p.assinl ? 720 : 0, depois = p.assinl || p.assin ? 0 : p.assinf ? 240 : p.t ? 240 : vazioLinha ? 0 : 120;
    var ppr = '<w:spacing w:before="' + antes + '" w:after="' + depois + '" w:line="276" w:lineRule="auto"/>' +
      (p.i ? '<w:ind w:firstLine="709"/>' : '<w:ind w:left="0" w:right="0" w:firstLine="0"/>') +
      (p.assinl || p.assin || p.t ? '<w:keepNext/>' : '') + (p.assin || p.assinf ? '<w:keepLines/>' : '') + '<w:jc w:val="' + jc + '"/>';
    return '<w:p><w:pPr>' + ppr + '</w:pPr>' + p.s.map(function (s) { return run(s, opts); }).join('') + '</w:p>';
  }


  /* Gera o .docx (Uint8Array) de uma peça. opts: {preencher, semDestaque, incluirOrientacao} */
  A.gerarDocx = function (id, opts) {
    opts = opts || {};
    if (!folhaBytes) folhaBytes = bytes(window.FOLHA_B64);
    var zip = new window.PizZip(folhaBytes);
    var xml = zip.file('word/document.xml').asText();
    var cab = A.cabecalho();
    var pars = opts.pars || (opts.preencher === false ? A.preencher(id, false) : A.paragrafosDa(id));
    var corpo = '' +
      pars.map(function (p) { return par(p, opts); }).join('');
    var m = window.MODELOS[id];
    if (opts.incluirOrientacao && m.orientacao) {
      corpo += par({ a: 'j', s: [{ t: 'ORIENTAÇÃO DO SISTEMA (apague antes de imprimir): ', b: true, hl: true }, { t: m.orientacao, hl: true }] }, {});
    }
    xml = xml.replace('{{CORPO}}', corpo);
    var carOn = opts.carimbo != null ? opts.carimbo : A.pref.carimbo_fls !== false;
    ['word/document.xml', 'word/header1.xml'].forEach(function (f) {   // cabeçalho oficial e carimbo de folha em todas as páginas
      var alvo = f === 'word/document.xml' ? xml : (zip.file(f) ? zip.file(f).asText() : null); if (alvo == null) return;
      alvo = alvo.replace('{{CMD}}', x(cab.cmd || 'REGIÃO DE POLÍCIA MILITAR')).replace('{{UNI}}', x(cab.uni || 'UNIDADE'))
        .replace('{{PORT}}', x(cab.port || '')).replace('{{CARIMBO}}', carOn ? (window.FOLHA_CARIMBO_RUN || '') : '');
      if (f === 'word/document.xml') xml = alvo; else zip.file(f, alvo);
    });
    zip.file('word/document.xml', xml);
    var core = zip.file('docProps/core.xml');
    if (core) zip.file('docProps/core.xml', core.asText().replace(/<dc:title>[^<]*<\/dc:title>/, '').replace(/<dc:creator>[^<]*<\/dc:creator>/, '<dc:creator>Sistema APF</dc:creator>').replace(/<cp:lastModifiedBy>[^<]*<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy>Sistema APF</cp:lastModifiedBy>'));
    return zip.generate({ type: 'uint8array', compression: 'DEFLATE' });
  };

  /* Peças com vários termos (04): cada título abre um arquivo próprio, como no APF de referência */
  A.termosSeparados = function (id) {
    if (id !== '04') return null;   // só os termos de oitiva; o Recibo continua junto do Auto de Apreensão
    var pars = A.paragrafosDa(id), grupos = [], g = null;
    pars.forEach(function (p) { if (p.t) { g = { titulo: A.textoPar(p).trim(), pars: [] }; grupos.push(g); } if (g) g.pars.push(p); });
    return grupos.length > 1 ? grupos : null;
  };
  function nomeTermo(t) { return t.replace(/[^0-9A-Za-zÀ-ÿ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  A.MIME_DOCX = MIME;

  A.baixarArquivo = function (nome, dados, mime) {
    var blob = dados instanceof Blob ? dados : new Blob([dados], { type: mime });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  };
  A.baixarPeca = function (id, preencher) {
    var termos = preencher !== false && A.termosSeparados(id);
    if (termos) {
      var z = new window.PizZip();
      termos.forEach(function (t, i) { z.file(String(i + 1).padStart(2, '0') + ' ' + nomeTermo(t.titulo) + '.docx', A.gerarDocx(id, { pars: t.pars })); });
      A.baixarArquivo('Termos do APF.zip', z.generate({ type: 'uint8array', compression: 'DEFLATE' }), 'application/zip'); return;
    }
    var nome = preencher === false ? window.MODELOS[id].arquivo + ' (em branco).docx' : A.nomeArquivo(id);
    A.baixarArquivo(nome, A.gerarDocx(id, { preencher: preencher, incluirOrientacao: A.pref.incluir_orientacoes }), MIME);
  };
  A.idsDoPacote = function () {
    return A.passos().filter(function (p) {
      var pc = A.estado.pecas[p.modelo];
      return p.modelo && p.fase !== 'ipm' && p.fase !== 'eventuais' && !(pc && pc.incluir === false);
    }).map(function (p) { return p.modelo; });
  };
  A.baixarZip = function () {
    var zip = new window.PizZip();
    var n = 0, port = String(A.estado.dados.portaria || '').replace(/[^0-9A-Za-z.-]+/g, '-');
    A.idsDoPacote().forEach(function (id) {
      var termos = A.termosSeparados(id);
      if (termos) termos.forEach(function (t) { zip.file(String(++n).padStart(2, '0') + ' ' + nomeTermo(t.titulo) + (port ? ' - Portaria ' + port : '') + '.docx', A.gerarDocx(id, { pars: t.pars })); });
      else zip.file(String(++n).padStart(2, '0') + ' - ' + A.nomeArquivo(id), A.gerarDocx(id, { incluirOrientacao: A.pref.incluir_orientacoes }));
    });
    var tipo = A.estado.tipo === 'R' ? 'RATIFICADOR' : 'NAO RATIFICADOR';
    A.baixarArquivo('APF ' + tipo + (port ? ' - Portaria ' + port : '') + '.zip', zip.generate({ type: 'uint8array', compression: 'DEFLATE' }), 'application/zip');
  };
})();
