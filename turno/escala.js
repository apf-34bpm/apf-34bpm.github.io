/* Leitura do PDF "Relatório de acompanhamento diário" do SISP (escala da Cia).
   Leitor adaptado do painel "Coordenação de Turno" (Asp Viana, 34º BPM), com autorização.
   Tudo é lido no próprio aparelho com o PDF.js: o arquivo não é enviado a nenhum servidor. */
(function () {
  'use strict';
  var E = window.ESCALA = {};

  function ciaDe(path) {
    var segs = String(path || '').replace(/\(.*$/, '').split('/').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!segs.length) return '';
    return segs.find(function (x) { return /\bCIA\b/i.test(x); }) || segs[0];
  }
  E.ciaDe = ciaDe;

  /* pages: lista de páginas; cada página é uma lista de {x, y, s} (y cresce para cima, como no PDF) */
  E.parsePages = function (pages) {
    var R = { data: '', unidade: '', rows: [] };
    var turno = null, escala = null, cols = { ef: 76, rec: 276, nr: 336, no: 486 }, cur = null;
    var close = function () { if (cur) { R.rows.push(cur); cur = null; } };
    var reTurno = /Turno:\s*(?:\((\d{1,2}:\d{2})(?::\d{2})?\)\s*)?(\d{1,2}:\d{2})(?::\d{2})?\s*-\s*(\d{1,2}:\d{2})/;
    var pgN = 0;
    pages.forEach(function (items) {
      pgN++;
      var its = items.filter(function (i) { return i.s && i.s.trim(); }).sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); });
      var lblU = its.find(function (i) { return /^Unidade:\s*$/.test(i.s.trim()); });
      if (lblU && !R.unidade) { var v = its.find(function (i) { return i !== lblU && Math.abs(i.y - lblU.y) < 2 && i.x > lblU.x && i.x < lblU.x + 200; }); if (v) R.unidade = v.s.trim(); }
      var lblD = its.find(function (i) { return /^Data:\s*$/.test(i.s.trim()); });
      if (lblD && !R.data) { var d = its.find(function (i) { return i !== lblD && Math.abs(i.y - lblD.y) < 2 && /^\d{2}\/\d{2}\/\d{4}$/.test(i.s.trim()); }); if (d) R.data = d.s.trim(); }
      var hdrMin = Math.min(lblU ? lblU.y : Infinity, lblD ? lblD.y : Infinity);
      its.forEach(function (it) {
        var s = it.s.trim(), m;
        if (it.y >= hdrMin - 2) return;
        if (/^\d+ de \d+$/.test(s)) return;
        if ((m = s.match(reTurno))) { close(); turno = { apresentacao: (m[1] || m[2]).padStart(5, '0'), inicio: m[2].padStart(5, '0'), fim: m[3].padStart(5, '0') }; return; }
        if (/^Escala:/.test(s)) {
          close(); var txt = s.replace(/^Escala:\s*/, ''); var nome = txt.split(' - ')[0].trim();
          var u = txt.match(/(M\d{3,6})\s*-\s*([^()]+?)\s*\(/); var path = u ? u[2].trim() : '';
          escala = { nome: nome, completo: txt, unidadeCod: u ? u[1] : '', unidade: path, cia: ciaDe(path) }; return;
        }
        if (s === 'Equipe' || s === 'Efetivo' || s === 'Recurso' || s === 'Notas do recurso' || s === 'Notas') {
          if (s === 'Equipe') close();
          if (s === 'Efetivo') cols.ef = it.x; if (s === 'Recurso') cols.rec = it.x; if (s === 'Notas do recurso') cols.nr = it.x; if (s === 'Notas') cols.no = it.x; return;
        }
        var col = it.x < cols.ef - 4 ? 'eq' : it.x < cols.rec - 4 ? 'ef' : it.x < cols.nr - 4 ? 'rec' : it.x < cols.no - 4 ? 'nr' : 'no';
        if (col === 'eq' && /^[A-Z0-9]{1,4}\s+-(\s|$)/.test(s)) { close(); cur = { turno: turno, escala: escala, eq: [s], ef: [], rec: [], nr: [], no: [], it: [] }; return; }
        if (!cur) { if (turno && escala) cur = { turno: turno, escala: escala, eq: [], ef: [], rec: [], nr: [], no: [], it: [] }; else return; }
        cur[col].push(s); if (col === 'ef' || col === 'rec' || col === 'nr') cur.it.push({ c: col, s: s, y: it.y, pg: pgN });
      });
    });
    close();
    // cada recurso (viatura) com os seus militares, pela posição na página; GEPMOR fica junto
    var split = [], prevRec = {};
    R.rows.forEach(function (r) {
      var ek = [r.turno && r.turno.inicio, r.turno && r.turno.fim, r.escala && r.escala.nome, r.eq.join(' ').replace(/\s+/g, ' ').trim()].join('|');
      var recs = [];
      r.it.filter(function (x) { return x.c === 'rec'; }).forEach(function (x) {
        var t = x.s.trim(); if (recs.length && (/^\(/.test(t) || /^[a-zà-ú]/.test(t))) recs[recs.length - 1].s += ' ' + t; else recs.push({ s: t, y: x.y, pg: x.pg, ef: [], nr: [] });
      });
      var gpmo = recs.length > 1 && recs.every(function (x) { return /^G\s*E?\s*PMO/i.test(x.s); });
      if (!recs.length) { split.push(Object.assign({}, r, { recSolto: true })); return; }
      if (gpmo) { var e0 = Object.assign({}, r, { rec: [recs.map(function (q) { return q.s; }).join(' ')], porRecurso: true }); split.push(e0); prevRec[ek] = e0; return; }
      var P = prevRec[ek], first = recs[0];
      var antes = function (x) { return P && x.pg === first.pg && x.y > first.y + 4; };
      var dono = function (x) { var d = null; recs.forEach(function (q) { if (q.pg < x.pg || (q.pg === x.pg && q.y >= x.y - 4)) d = q; }); return d || recs[0]; };
      var seg = null;
      r.it.filter(function (x) { return x.c === 'ef'; }).forEach(function (x) {
        var pre = antes(x);
        if (/\(\d{5,9}\)/.test(x.s) || !seg || seg.pre !== pre) { seg = { pre: pre, q: pre ? null : dono(x), txt: [] }; if (pre) P.ef = P.ef.concat([seg]); else seg.q.ef.push(seg); }
        seg.txt.push(x.s);
      });
      if (P) P.ef = [].concat.apply([], P.ef.map(function (g) { return typeof g === 'string' ? [g] : g.txt; }));
      r.it.filter(function (x) { return x.c === 'nr'; }).forEach(function (x) { if (antes(x)) P.nr = P.nr.concat([x.s]); else dono(x).nr.push(x.s); });
      recs.forEach(function (q) { var e = Object.assign({}, r, { rec: [q.s], ef: [].concat.apply([], q.ef.map(function (g) { return g.txt; })), nr: q.nr.slice(), porRecurso: true }); split.push(e); prevRec[ek] = e; });
    });
    // montar e juntar repetidos (equipe que continua na página seguinte)
    var map = new Map(), ultimoRec = {};
    split.forEach(function (r) {
      var eq = r.eq.join(' ').replace(/\s+/g, ' ').trim();
      var t = r.turno || { apresentacao: '', inicio: '', fim: '' }, e = r.escala || { nome: '', cia: '', unidade: '' };
      var base = [t.inicio, t.fim, e.nome, e.unidadeCod, eq].join('|');
      var recTxt = r.rec.join(' ').replace(/\s+/g, ' ').trim();
      var key = r.porRecurso ? base + '|' + recTxt : base;
      if (r.porRecurso) ultimoRec[base] = key; else if (r.recSolto && ultimoRec[base]) key = ultimoRec[base];
      var row = { key: key, equipe: eq, recurso: recTxt, notasRecurso: r.nr.join(' ').replace(/\s+/g, ' ').trim(), notas: r.no.join(' ').replace(/\s+/g, ' ').trim(), militares: E.parseEfetivo(r.ef.join(' ')), turno: t, escala: e };
      if (map.has(key)) {
        var o = map.get(key);
        row.militares.forEach(function (m) { var i = o.militares.findIndex(function (x) { return x.numero && x.numero === m.numero; }); if (i < 0) o.militares.push(m); else if ((m.nome + m.funcao).length > (o.militares[i].nome + o.militares[i].funcao).length) o.militares[i] = m; });
        ['recurso', 'notasRecurso', 'notas'].forEach(function (k) { if (row[k].length > o[k].length) o[k] = row[k]; });
      } else map.set(key, row);
    });
    // motos (MP) do mesmo quadro rodam juntas: um recurso só, com a moto de cada militar
    var rows = Array.from(map.values()), out = [], mpG = {};
    rows.forEach(function (r) {
      if (/^MP[-\d\s]/i.test(r.recurso) && !/\s/.test(r.recurso.trim())) {
        var g = [r.turno.inicio, r.turno.fim, r.escala.nome, r.equipe].join('|');
        if (mpG[g]) { mpG[g].push(r); return; } mpG[g] = [r]; out.push(r); return;
      }
      out.push(r);
    });
    Object.keys(mpG).forEach(function (k) {
      var gr = mpG[k]; if (gr.length < 2) return; var o = gr[0];
      o.militares = [].concat.apply([], gr.map(function (r) { return r.militares.map(function (m) { return Object.assign({}, m, { funcao: (m.funcao ? m.funcao + ' - ' : '') + r.recurso }); }); }));
      o.notasRecurso = Array.from(new Set(gr.map(function (r) { return r.notasRecurso; }).filter(Boolean))).join(' ');
      o.recurso = gr.map(function (r) { return r.recurso; }).join(' + ') + ' (' + gr.length + ' motos)'; o.key = o.key + '|MPx' + gr.length;
    });
    R.rows = out;
    var ciaCab = ciaDe(String(R.unidade || '').replace(/^M\d+\s*-\s*/, ''));
    R.rows.forEach(function (r) { if (!r.escala.cia) r.escala.cia = ciaCab; });
    return R;
  };

  E.parseEfetivo = function (txt) {
    txt = txt.replace(/\s+/g, ' ').trim(); if (!txt) return [];
    var out = [], re = /\((\d{5,9})\)\s*/g, idx = [], m;
    while ((m = re.exec(txt))) idx.push({ n: m[1], start: m.index, after: re.lastIndex });
    if (!idx.length) return [{ numero: '', posto: '', nome: txt, funcao: '' }];
    idx.forEach(function (p, i) {
      var body = txt.slice(p.after, i + 1 < idx.length ? idx[i + 1].start : txt.length).trim();
      var funcao = '', fm = body.match(/^(.*?)\s*-\s+(.*[a-zà-ú].*)$/);
      if (fm) { body = fm[1].trim(); funcao = fm[2].replace(/\s*\/\s*/g, '/').trim(); }
      body = body.replace(/\s*-\s*$/, '').trim();
      var pm = body.match(/^(SD\s*[12]\s*CL|SD|CB|[123]\s*SGT|SUB\s*TEN|SUBTEN|ST|CAD|ASP(?:\s*OF)?|[12]\s*TEN|TEN\s*CEL|CAP|MAJ|CEL)\s+(.*)$/);
      out.push({ numero: p.n, posto: pm ? pm[1].replace(/\s+/g, ' ') : '', nome: pm ? pm[2].trim() : body, funcao: funcao });
    });
    return out;
  };

  /* horários reais a partir da data da escala; turnos que viram a meia-noite terminam no dia seguinte */
  E.horarios = function (date, t) {
    var base = new Date(date + 'T00:00');
    var mk = function (hhmm, off) { var p = hhmm.split(':').map(Number); var d = new Date(base); d.setDate(d.getDate() + off); d.setHours(p[0], p[1], 0, 0); return d; };
    var ini = mk(t.inicio, 0), fim = mk(t.fim, 0); if (fim <= ini) fim = mk(t.fim, 1);
    var ap = mk(t.apresentacao || t.inicio, 0); if (ap > ini) ap = mk(t.apresentacao, -1);
    return { apresentacao: ap.getTime(), entrada: ini.getTime(), saida: fim.getTime() };
  };
  E.brToISO = function (s) { var m = (s || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };

  /* marcações automáticas a partir do recurso e das notas da escala */
  E.marcas = function (rec, notas, equipe, escalaNome) {
    var t = [rec, notas, equipe, escalaNome].join(' '), f = {};
    if (/^\s*CPU|\bCPU\s*\d\b/i.test(rec)) f.cpu = true;
    if (/sub\s*-?\s*c(pu|up)/i.test(t)) f.subcpu = true;
    if (/\bpreventiva\b/i.test(notas)) f.preventiva = true;
    if (/atendimento/i.test(notas)) f.atendimento = true;
    if (/\bGEPAR|^\s*GPR/i.test(rec)) f.gepar = true;
    if (/^\s*POP|\bPATRULHA DE OPERA/i.test(rec + ' ' + escalaNome)) f.pop = true;
    if (/T[AÁ]TICO M[OÓ]VEL|^\s*TM\b/i.test(rec + ' ' + escalaNome)) f.tm = true;
    if (/^\s*MP/i.test(rec)) f.mp = true;
    if (/supervis/i.test(t)) f.supervisao = true;
    if (/ESCOLTA\s+(?:D[AOE]\s+)?DEPLAN/i.test(t)) f.deplan = true;
    if (/escolar|proerd/i.test(t)) f.escolar = true;
    return f;
  };

  /* PDF -> páginas de itens de texto */
  E.lerPdf = async function (file) {
    var L = window.pdfjsLib;
    if (!L) throw new Error('leitor de PDF não carregou');
    if (!L.GlobalWorkerOptions.workerSrc) L.GlobalWorkerOptions.workerSrc = '../pdf.worker.min.js';
    var doc = await L.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise;
    var pages = [];
    for (var p = 1; p <= doc.numPages; p++) {
      var pg = await doc.getPage(p), tc = await pg.getTextContent();
      pages.push(tc.items.filter(function (i) { return i.str && Math.abs(i.transform[1]) < 0.01 && Math.abs(i.transform[2]) < 0.01; }).map(function (i) { return { x: i.transform[4], y: i.transform[5], s: i.str }; }));
    }
    return E.parsePages(pages);
  };
})();
