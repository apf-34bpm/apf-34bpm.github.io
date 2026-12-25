/* Leitura do REDS no aparelho: identifica fato e militares, oculta dados de civis antes da IA e
   compara o texto da proposta com o que o documento registra. Não envia nada. */
(function () {
  'use strict';
  // troca cada letra pela versão sem acento, sem mudar o tamanho do texto (os índices continuam valendo)
  function base(s) { return Array.from(String(s || '')).map(function (c) { var b = c.normalize('NFD').charAt(0); return c.length === 1 ? b : c; }).join('').toLowerCase(); }
  function so(s) { return base(s).replace(/[^a-z0-9]+/g, ''); }
  function linhas(t) { return String(t || '').replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var GR = [[/^SOLDADO|^SD\b/, 'Sd PM'], [/^CABO|^CB\b/, 'Cb PM'], [/^3\D{0,2} ?S(ARGENTO|GT)/, '3º Sgt PM'], [/^2\D{0,2} ?S(ARGENTO|GT)/, '2º Sgt PM'], [/^1\D{0,2} ?S(ARGENTO|GT)/, '1º Sgt PM'], [/^SUB ?TEN/, 'Subten PM'], [/^CADETE/, 'Cad PM'], [/^ASP/, 'Asp Of PM'],
    [/^2\D{0,2} ?TEN/, '2º Ten PM'], [/^1\D{0,2} ?TEN/, '1º Ten PM'], [/^CAP/, 'Cap PM'], [/^MAJ/, 'Maj PM'], [/^TEN\S* ?CEL|^TENENTE.CORONEL/, 'Ten Cel PM'], [/^CORONEL/, 'Cel PM']];
  function grad(c) { c = String(c || '').toUpperCase(); var g = GR.filter(function (x) { return x[0].test(c); })[0]; return g ? g[1] : ''; }
  function titulo(n) { return String(n || '').toLowerCase().replace(/(^|[\s'-])([a-zà-ú])/g, function (_, a, b) { return a + b.toUpperCase(); }).replace(/ (Da|De|Do|Das|Dos|E) /g, function (x) { return x.toLowerCase(); }); }
  function numPM(n) { n = String(n || '').replace(/\D/g, ''); return n.length === 7 ? n.slice(0, 3) + '.' + n.slice(3, 6) + '-' + n.slice(6) : n; }
  function unidade(u) {
    return String(u || '').replace(/\s+N[ÃA]O$|\s+SIM$/i, '').split('/').filter(function (p) { return !/RPM/i.test(p); }).map(function (p) {
      var m = p.trim().match(/^(\d+)\W? ?(PEL|CIA|BPM|GP|BDA)\w*/i); if (!m) return p.trim();
      return { PEL: m[1] + 'º Pel', CIA: m[1] + 'ª Cia', BPM: m[1] + 'º BPM', GP: m[1] + 'º Gp' }[m[2].toUpperCase()] || p.trim();
    }).join('/');
  }
  function valorApos(L, i, re) { for (var k = i + 1; k <= i + 2 && k < L.length; k++) if (re.test(L[k])) return L[k]; return re.test(L[i - 1] || '') ? L[i - 1] : ''; }

  function ler(txt) {
    var L = linhas(txt), T = L.join('\n'), r = { ehReds: false, militares: [], civis: [], situacoes: [] }, m;
    r.ehReds = /HIST[ÓO]RICO\s+DA\s+OCORR[ÊE]NCIA/i.test(T) && /INTEGRANTE|BOLETIM DE OCORR|REDS/i.test(T);
    if ((m = T.match(/^[A-Z]\d{5}\s*-\s*(.+)$/m))) r.natureza = m[1].trim();
    if (/TENTADO \/ CONSUMADO\s*\n\s*(CONSUMADO|TENTADO)\b/i.test(T)) r.forma = RegExp.$1.toLowerCase();
    m = T.match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2})[:h](\d{2})[^\n]{0,30}\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}[\s\S]{0,160}?DATA ?\/ ?HORA DO FATO/i) || T.match(/DATA ?\/ ?HORA DO FATO[\s\S]{0,240}?(\d{2})\/(\d{2})\/(\d{4}) (\d{2})[:h](\d{2})/i);
    if (m) { r.data = m[3] + '-' + m[2] + '-' + m[1]; r.hora = m[4] + ':' + m[5]; }
    var i = L.findIndex(function (l) { return /^LOCAL \(AV/i.test(l); }); if (i >= 0 && L[i + 1] && !/^N[ÚU]MERO/i.test(L[i + 1])) r.rua = titulo(L[i + 1]);
    var mi = L.findIndex(function (l, k) { return k > i && /^MUNIC[ÍI]PIO$/i.test(l); }); if (i >= 0 && mi > 0) { m = String(L[mi + 1] || '').match(/^([A-ZÀ-Ú' ]{3,}?)(?: ([A-Z]{2}))?$/); if (m) r.municipio = titulo(m[1]) + (m[2] ? '/' + m[2] : ''); }
    r.local = [r.rua, r.municipio].filter(Boolean).join(', ');
    // histórico
    var h = L.findIndex(function (l) { return /^HIST[ÓO]RICO DA OCORR/i.test(l); });
    if (h >= 0) {
      var f = L.findIndex(function (l, k) { return k > h + 1 && /^(PER[ÍI]CIA T[ÉE]CNICA|VIATURAS?( \d+)?$|MILITARES\/POLICIAIS|DADOS PARA CONTROLE|MODO DA A[ÇC][ÃA]O|RECURSOS UTILIZADOS)/i.test(l); });
      r.historico = L.slice(h + 1, f < 0 ? undefined : f).filter(function (l) { return !/^\d{1,2}(\/ ?\d+)?$/.test(l) && !/REGISTRO PENDENTE|sujeito a altera|BO N[ÚU]MERO|SISTEMA INTEGRADO|^DIGITADOR|^HIST[ÓO]RICO DA OCORR|^Fl\.?$|^N[º°] ?\d{4}-\d{9}-\d{3}$|^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/i.test(l); }).join(' ').replace(/([A-ZÀ-Ú]{2,})- (SE|LHES?|L[OA]S?|N[OA]S?|[OA]S?|ME)(?![A-ZÀ-Ú])/gi, '$1-$2');
    }
    // número do próprio REDS: fora do histórico (lá pode estar citado outro REDS), o que mais aparece
    var fora = r.historico && h >= 0 ? L.slice(0, h).concat(f < 0 ? [] : L.slice(f)).join('\n') : T, ct = {};
    (fora.match(/\b\d{4}-\d{9}-\d{3}\b/g) || []).forEach(function (x) { ct[x] = (ct[x] || 0) + 1; });
    r.reds = Object.keys(ct).sort(function (x, y) { return ct[y] - ct[x]; })[0] || '';
    // militares integrantes
    var a = L.findIndex(function (l) { return /^MILITARES\/POLICIAIS INTEGRANTES/i.test(l); }), b = L.findIndex(function (l) { return /DADOS PARA CONTROLE INTERNO/i.test(l); }), rel = '';
    if (b >= 0) for (var k = b; k < Math.min(L.length, b + 14); k++) if (/^MATR[ÍI]CULA/i.test(L[k])) { rel = (valorApos(L, k, /^\d{6,8}\b/).match(/^\d+/) || [''])[0]; break; }
    r.relator = rel;
    if (a >= 0) {
      var at = null;
      var rp = L.findIndex(function (l, x) { return x > a && /^RESPONS[ÁA]VEL PELA (APREENS|PRIS|CONDU)/i.test(l); }), lim = rp > a ? rp : b > a ? b : L.length;
      if (rp > a) for (k = rp; k < Math.min(L.length, rp + 12); k++) if (/^MATR[ÍI]CULA/i.test(L[k])) { r.respPrisao = (valorApos(L, k, /^\d{6,8}\b/).match(/^\d+/) || [''])[0]; break; }
      for (k = a; k < lim; k++) {
        if (/^MATR[ÍI]CULA$/i.test(L[k])) { var n = (valorApos(L, k, /^\d{6,8}\b/).match(/^\d+/) || [''])[0]; if (n) { at = { num: numPM(n), bruto: n }; r.militares.push(at); } }
        else if (at && /^CARGO$/i.test(L[k])) at.grad = grad(L[k + 1]);
        else if (at && /^NUM VIATURA$/i.test(L[k])) at.vtr = /^\d+$/.test(L[k + 1] || '') ? L[k + 1] : '';
        else if (at && /^NOME COMPLETO$/i.test(L[k])) at.nome = titulo(L[k + 1]);
        else if (at && /^UNIDADE$/i.test(L[k])) at.unidade = unidade(L[k + 1]);
      }
    }
    m = T.match(/PREFIXO PADR[ÃA]O\s*\n\s*(\d{4,6})/i) || T.match(/\bRP ?(\d{5})\b/); if (m) r.prefixo = m[1];
    // prefixo de cada viatura e qual delas é a do CPU
    r.viaturas = [];
    L.forEach(function (l, i) { var v = l.match(/^VIATURA (\d+)$/i); if (!v) return; for (var j = i + 1; j < Math.min(L.length, i + 26) && !/^(VIATURA \d+|MILITARES\/POLICIAIS)/i.test(L[j]); j++) if (/^REGISTRO GERAL$/i.test(L[j])) { var p = valorApos(L, j, /^\d{4,6}$/); if (p) r.viaturas.push({ n: v[1], prefixo: p }); break; } });
    m = String(r.historico || '').match(/(\d{4,6}) ?\(? ?-? ?CPU\b/i) || String(r.historico || '').match(/\bCPU\b[ (,-]*(?:VP|VTR|RP|VIATURA|PREFIXO)? ?(\d{4,6})/i); if (m) r.cpu = m[1];
    r.militares.forEach(function (x) { var v = r.viaturas.filter(function (y) { return y.n === x.vtr; })[0]; x.prefixo = v ? v.prefixo : x.vtr && !r.viaturas.length ? r.prefixo || '' : ''; x.cpu = !!(r.cpu && x.prefixo === r.cpu); x.prendeu = !!r.respPrisao && x.bruto === r.respPrisao; x.guarnicao = !!x.vtr; x.relator = x.bruto === rel; });
    // civis envolvidos: só para trocar o nome por "vítima", "autor"…; não saem do aparelho
    var cont = {};
    L.forEach(function (l, k) {
      if (!/^ENVOLVIDO \d+$/i.test(l)) return;
      var bl = L.slice(k, k + 45), nk = bl.findIndex(function (x) { return /^NOME COMPLETO$/i.test(x); }); if (nk < 0 || !bl[nk + 1] || /XXXX|NAO INFORMADO/i.test(bl[nk + 1])) return;
      var tp = base(bl.slice(0, nk).join(' ')), tipo = /vitima|ofendid/.test(tp) ? 'vítima' : /autor|suspeito|conduzid|infrator/.test(tp) ? 'autor' : /testemunha/.test(tp) ? 'testemunha' : /solicitante|comunicante/.test(tp) ? 'solicitante' : 'envolvido';
      if (r.civis.some(function (c) { return so(c.nome) === so(bl[nk + 1]); })) return;
      cont[tipo] = (cont[tipo] || 0) + 1; r.civis.push({ nome: bl[nk + 1], tipo: tipo, rot: '[' + tipo + ' ' + cont[tipo] + ']' });
    });
    // presos e adolescentes apreendidos: um por envolvido autor com o campo de prisão preenchido
    r.presos = 0; r.adolescentes = 0;
    var ini = {}; L.forEach(function (l, k) { var v = l.match(/^ENVOLVIDO (\d+)$/i); if (v && ini[v[1]] == null) ini[v[1]] = k; });
    Object.keys(ini).forEach(function (n) {
      var f2 = L.findIndex(function (l, k) { return k > ini[n] && (/^(MATERIAIS|HIST[ÓO]RICO DA OCORR|VE[ÍI]CULOS?\b|ARMAS\b|DROGAS\b)/i.test(l) || /^ENVOLVIDO \d+$/i.test(l) && l.replace(/\D/g, '') !== n); }), bl = L.slice(ini[n], f2 < 0 ? undefined : f2);
      if (!/\b(autor|co-?autor|conduzid|infrator)/.test(base(bl.slice(0, 8).join(' ')))) return; var pk = bl.findIndex(function (x) { return /^PRIS[ÃA]O ?\/ ?APREENS/i.test(x); }); if (pk < 0) return;
      var tp = base(bl.slice(pk + 1, pk + 3).join(' ')); if (/ato infracional|adolescente|menor/.test(tp)) r.adolescentes++; else if (/flagrante|mandado|preso|prisao/.test(tp)) r.presos++;
    });
    // materiais com situação, quantidade e descrição
    r.bens = [];
    L.forEach(function (l, k) {
      if (!/^MATERIAL \d+$/i.test(l)) return; var f3 = L.findIndex(function (x, j) { return j > k && /^(MATERIAL \d+|HIST[ÓO]RICO DA OCORR|VE[ÍI]CULOS?\b|ARMAS\b|DROGAS\b|DIGITADOR)/i.test(x); }), bl = L.slice(k, f3 < 0 ? k + 22 : f3), st = '', q = '', d = '';
      bl.forEach(function (x, j) {
        var y = x.match(/\b(APREENDIDO|ARRECADADO|RECUPERADO|LOCALIZADO|FURTADO|ROUBADO|DANIFICADO)\b/i); if (y && !st) { st = y[1].toLowerCase(); q = (x.match(/ (\d+)$/) || [])[1] || ''; }
        if (/^INFORMA[ÇC][ÕO]ES COMPLEMENTARES/i.test(x)) d = bl.slice(j + 1, j + 4).join(' ');
        if (/^OBJETO$/i.test(x) && !/^OUTROS/i.test(bl[j + 1] || '')) q = q + '|' + String(bl[j + 1] || '').replace(/ ?X{3,}/g, '');
      });
      var p = q.split('|'); d = d.replace(/ ?X{3,}/g, '').trim(); if (!d && p[1]) d = p[1]; if (!d) return;
      d = mascarar(d.replace(/[.;, ]+$/, '')); if (!/^\d/.test(d) && p[0]) d = p[0] + ' ' + d; if (d.length < 140) r.bens.push({ sit: st, d: base(d) === d ? d : d.toLowerCase() });
    });
    // situação de bens e veículos
    var sit = {}; L.forEach(function (l) { var x = l.match(/^(FURTADO \/ ROUBADO|APREENDIDO|ARRECADADO|RECUPERADO|LOCALIZADO|DANIFICADO)( \(N[ÃA]O RECUPERADO\))?/i); if (x && !/\?/.test(l) && !/CARTAO|MOTIVO/i.test(l)) sit[x[0].toUpperCase()] = (sit[x[0].toUpperCase()] || 0) + 1; });
    r.situacoes = Object.keys(sit).map(function (s) { return s.toLowerCase() + ' (' + sit[s] + ')'; });
    var vk = L.findIndex(function (l) { return /RECUPERADO DURANTE O ATENDIMENTO/i.test(l); }); if (vk >= 0) r.veiculo = /^SIM/i.test(L[vk + 1] || '') ? 'veículo recuperado durante o atendimento' : 'veículo não recuperado durante o atendimento';
    return r;
  }

  function sq(x) { return x.replace(/(.)\1+/g, '$1'); }
  function trocaNome(t, nome, por, proibidos) {
    var tk = linhas(nome).join(' ').split(' ').filter(function (x) { return x.length > 2 && !/^(da|de|do|das|dos)$/i.test(x); }).map(base); if (!tk.length) return t;
    var tq = tk.map(sq), alt = tq.map(function (x) { return x.split('').map(function (c) { return reEsc(c) + '+'; }).join(''); }).join('|'), re = new RegExp('\\b(?:' + alt + ')(?:\\s+(?:' + alt + '|d[aeo]s?|e|[a-z]\\.?)(?=\\s|[,.;:)]|$))*', 'g');
    var b = base(t), out = '', ult = 0, m;
    while ((m = re.exec(b))) {
      var ps = m[0].trim().split(/\s+/).map(sq).filter(function (x) { return tq.indexOf(x) >= 0; });
      if (ps.length < 2 && (ps[0] !== tq[0] || ps[0].length < 4 || proibidos.map(sq).indexOf(ps[0]) >= 0)) continue; // sobrenome solto pode ser de militar
      var fim = m.index + m[0].replace(/\s+(d[aeo]s?|e)?\s*$/, '').length; out += t.slice(ult, m.index) + por; ult = fim;
    }
    return out + t.slice(ult);
  }
  /* remove identificadores de um texto qualquer */
  function mascarar(t) {
    return String(t || '').replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b(?!-\d)/g, '[CPF]').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]').replace(/\(?\b\d{2}\)?\s?9?\d{4}-\d{4}\b/g, '[telefone]').replace(/\b[A-Z]{3}-?\d[A-Z0-9]\d{2}\b/g, '[placa]').replace(/\b[A-HJ-NPR-Z0-9]{17}\b/g, '[chassi]').replace(/\b\d{5}-\d{3}\b/g, '[CEP]')
      .replace(/\b(RG|IDENTIDADE|M\.?G\.?)\s*(n?[º°.]?\s*)[\d.\-]{6,}/gi, '$1 [documento]').replace(/((?:filh[oa] de|m[ãa]e:?|pai:?)\s+)[A-ZÀ-Ú][\wÀ-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú][\wÀ-ú]+)+/g, '$1[nome]').replace(/((?:residente|domiciliad[oa]|mora(?:dor|dora)?)\s+(?:n[ao]|à|em)\s+)[^,.;\n]+(?:,\s*(?:n[º°.]?\s*)?\d+)?/gi, '$1[endereço]');
  }
  // ---------------------------------------------------------- vários documentos do mesmo caso (REDS inicial + continuação)
  function marca(s) { var h = 5381, h2 = 52711; s = so(s); for (var i = 0; i < s.length; i++) { h = (h * 33) ^ s.charCodeAt(i); h2 = (h2 * 31) ^ s.charCodeAt(i); } return (h >>> 0).toString(36) + (h2 >>> 0).toString(36); }
  /* lê um documento e devolve só o que pode ser guardado: texto sem dados de civis e marcas (códigos) para achar a ligação entre documentos.
     rot = {marca: rótulo} compartilhado, para a mesma pessoa ter o mesmo rótulo em todos os documentos */
  function processar(txt, nome, rot) {
    var r = ler(txt), d = { nome: nome, reds: r.reds || '', ehReds: !!(r.ehReds && r.historico), natureza: r.natureza || '', data: r.data || '', hora: r.hora || '', local: r.local || '', prefixo: r.prefixo || '', militares: r.militares, viaturas: r.viaturas || [], cpu: r.cpu || '', presos: r.presos || 0, adolescentes: r.adolescentes || 0, bens: r.bens || [], forma: r.forma || '', chaves: {} };
    if (d.ehReds) {
      r.civis.forEach(function (c) {
        var k = marca(c.nome); d.chaves[k] = 'mesma pessoa envolvida';
        if (!rot[k]) { var n = Object.keys(rot).filter(function (x) { return rot[x].indexOf('[' + c.tipo + ' ') === 0; }).length + 1; rot[k] = '[' + c.tipo + ' ' + n + ']'; }
        c.rot = rot[k];
      });
    } else r.militares = d.militares = [];
    (String(txt).toUpperCase().match(/\b[A-Z]{3}-?\d[A-Z0-9]\d{2}\b/g) || []).forEach(function (p) { d.chaves[marca(p)] = 'mesma placa de veículo'; });
    (String(txt).toUpperCase().match(/\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-HJ-NPR-Z0-9]{17}\b/g) || []).forEach(function (p) { d.chaves[marca(p)] = 'mesmo chassi'; });
    (String(txt).match(/\b\d{15}\b/g) || []).forEach(function (p) { d.chaves[marca(p)] = 'mesmo IMEI de celular'; });
    d.cita = (String(txt).match(/\b\d{4}-\d{9}-\d{3}\b/g) || []).filter(function (x, i, l) { return x !== d.reds && l.indexOf(x) === i; });
    d.hist = d.ehReds ? ocultarHist(r) : mascarar(String(txt || ''));
    d.texto = preparar(txt, r); d.res = resultados(d.texto).filter(function (x) { return x.sim; }).map(function (x) { return x.k; });
    d.militares.forEach(function (m) { delete m.bruto; });
    return d;
  }
  /* junta: ordem cronológica, mesmo REDS anexado duas vezes fica só o último, militares sem repetir */
  function juntar(docs) {
    var l = []; docs.forEach(function (d) { if (d.reds) l = l.filter(function (x) { return x.reds !== d.reds; }); l.push(d); });
    l = l.map(function (d, i) { return [d.ehReds ? d.data + 'T' + d.hora : '9999', i, d]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; }).map(function (x) { return x[2]; });
    var elos = [], mil = [], nr = l.filter(function (d) { return d.ehReds; });
    nr.forEach(function (d, i) {
      if (!i) return; var mot = [];
      nr.slice(0, i).forEach(function (o) {
        if (d.cita.indexOf(o.reds) >= 0 || o.cita.indexOf(d.reds) >= 0) mot.push('um REDS cita o número do outro');
        Object.keys(d.chaves).forEach(function (k) { if (o.chaves[k]) mot.push(d.chaves[k]); });
      });
      elos.push({ doc: d, motivos: mot.filter(function (x, j) { return mot.indexOf(x) === j; }) });
    });
    l.forEach(function (d) { d.militares.forEach(function (m) {
      var e = mil.filter(function (x) { return x.num === m.num; })[0]; if (!e) { e = Object.assign({}, m, { docs: [] }); mil.push(e); }
      e.guarnicao = e.guarnicao || m.guarnicao; e.prendeu = e.prendeu || m.prendeu; e.relator = e.relator || m.relator; e.cpu = e.cpu || m.cpu; if (m.guarnicao && !e.prefixo) e.prefixo = m.prefixo || ((d.viaturas || []).length ? '' : d.prefixo); e.docs.push({ reds: d.reds, guarnicao: m.guarnicao, relator: m.relator, prefixo: m.guarnicao ? m.prefixo || ((d.viaturas || []).length ? '' : d.prefixo) : '' });
    }); });
    return { docs: l, elos: elos, militares: mil, principal: nr[0] || null,
      texto: l.length > 1 ? l.map(function (d, i) { return 'DOCUMENTO ' + (i + 1) + (d.ehReds ? i ? ' (continuação ou registro posterior)' : ' (fato inicial)' : ' (documento de apoio: ' + d.nome + ')') + '\n' + d.texto; }).join('\n\n') : (l[0] || {}).texto || '' };
  }

  /* documento reduzido e sem dados de civis: é só isso que segue para a IA e fica no rascunho */
  function ocultarHist(r) {
    var proib = r.militares.map(function (m) { return base(m.nome).split(' '); }).reduce(function (a, b) { return a.concat(b); }, []), h = r.historico;
    r.civis.forEach(function (c) { h = trocaNome(h, c.nome, c.rot, proib); });
    return mascarar(h);
  }
  function preparar(txt, info) {
    var r = info || ler(txt);
    if (!r.ehReds || !r.historico) return mascarar(String(txt || ''));
    return ['REDS nº ' + (r.reds || '[não lido]'), 'Natureza: ' + (r.natureza || '') + (r.forma ? ' (' + r.forma + ')' : ''), 'Data e hora do fato: ' + (r.data ? r.data.split('-').reverse().join('/') : '') + ' ' + (r.hora || ''), 'Local: ' + (r.local || ''),
      'Militares: ' + r.militares.map(function (m) { return [m.grad, m.nome, m.num].filter(Boolean).join(' ') + (m.vtr ? ' (guarnição' + (m.prefixo ? ' da viatura ' + m.prefixo + (m.cpu ? ', CPU' : '') : '') + ')' : '') + (m.relator ? ' (relator do REDS)' : '') + (m.prendeu ? ' (responsável pela prisão/apreensão)' : ''); }).join('; '),
      r.situacoes.length || r.veiculo ? 'Bens: ' + r.situacoes.concat(r.veiculo || []).join('; ') : '', r.presos ? 'Autores presos: ' + r.presos : '', (r.bens || []).length ? 'Materiais: ' + r.bens.map(function (b) { return b.d + (b.sit ? ' (' + b.sit + ')' : ''); }).join('; ') : '', 'HISTÓRICO: ' + ocultarHist(r)].filter(Boolean).join('\n');
  }

  // ---------------------------------------------------------- o que o documento registra × o que a proposta afirma
  var NEG = /(\bnao|\bsem|\bnenhum\w*|\bnem|\bpara|\ba fim de|\bobjetivo de|\bvisando|\btentativa de|\btentar\w*|\bpoder\w+|\bcaso)\W+(\w+\W+){0,3}$/;
  var FATOS = [
    { k: 'prisao', rot: 'prisão do autor', doc: /\b(pres[oa]s?|detid[oa]s?|captur(?:ad[oa]s?|ou|aram)|voz de prisao|em flagrante|prendeu|prenderam|algemad[oa]s?)\b/g, txt: /\b(pres[oa]s?|detid[oa]s?|captur(?:ad[oa]s?|ou|aram|a)|prisao|prisoes|prendeu|prenderam|flagrante|responsabilizacao d[oe]s? autor\w*|rendicao|conteve o autor|contiveram o autor)\b/g },
    { k: 'apreensao', rot: 'apreensão', doc: /\b(apreend(?:eu|eram|id[oa]s?)|arrecad(?:ou|aram|ad[oa]s?)|apreensao d\w)/g, txt: /\b(apreend(?:eu|eram|id[oa]s?)|apreens(?:ao|oes)|arrecad(?:ou|aram|ad[oa]s?))\b/g },
    { k: 'recuperacao', rot: 'recuperação de bem', doc: /\b(recuper(?:ou|aram|ad[oa]s?)|recuperacao d\w|restituid[oa]s?|devolvid[oa]s?)/g, txt: /\b(recuper(?:ou|aram|ad[oa]s?)|recuperacao|restituid[oa]s?|restituicao|protecao do patrimonio)\b/g },
    { k: 'disparo', rot: 'disparo ou confronto', doc: /\b(troca de tiros|confronto|disparos?|alvejad[oa]s?|disparou|dispararam)\b/g },
    { k: 'socorro', rot: 'socorro ou salvamento', doc: /\b(socorr(?:eu|eram|id[oa]s?|o a\w*)|primeiros socorros|reanimacao|massagem cardiaca|resgat(?:ou|aram|ad[oa]s?)|salv(?:ou|aram|amento))\b/g },
    { k: 'perseguicao', rot: 'perseguição ou cerco', doc: /\b(persegu(?:iu|iram|icao)|acompanhamento (?:tatico|veicular)|cerco|bloqueio)\b/g },
    { k: 'arma', rot: 'arma de fogo', doc: /\b(armas? de fogo|pistolas?|revolver(?:es)?|fuzil|municoes|municao)\b/g },
    { k: 'droga', rot: 'droga', doc: /\b(drogas?|entorpecentes?|maconha|cocaina|crack)\b/g },
    { k: 'adulteracao', rot: 'sinal de adulteração ou origem ilícita', doc: /\b(adulter\w+|clonad[oa]s?|origem ilicita|sinais? identificador\w*)\b/g },
    { k: 'reacao', rot: 'reação ou resistência do autor', doc: /\b(resistencia|resistiu|resistiram|reagiu|reagiram|reacao d[oe]s? (?:autor|infrator|suspeito)\w*|investiu contra|agrediu|agrediram)\b/g },
    { k: 'motorista', rot: 'função de motorista da viatura', doc: /\b(motorista d[ae] (?:viatura|guarnicao|vtr|rp)|condutor da viatura)\b/g },
    { k: 'comandante', rot: 'função de comandante da guarnição', doc: /\bcomandante d[ae] (?:guarnicao|viatura|equipe)\b/g }
  ];
  function achar(t, re) { t = base(t); var m; re.lastIndex = 0; while ((m = re.exec(t))) { if (!NEG.test(t.slice(Math.max(0, m.index - 45), m.index).replace(/\n/g, ' . '))) return { i: m.index, t: m[0] }; if (!re.global) break; } return null; }
  function resultados(doc) { return FATOS.map(function (f) { return { k: f.k, rot: f.rot, sim: !!achar(doc, f.doc) }; }); }
  function conferir(texto, doc) {
    if (!String(doc || '').trim()) return [];
    var out = FATOS.filter(function (f) { return achar(texto, f.txt || f.doc) && !achar(doc, f.doc); }).map(function (f) { return { k: f.k, rot: f.rot }; });
    var hd = base(doc).replace(/(\d{2})[:h](\d{2})/g, '$1$2'); (String(texto).match(/\b\d{2}[:h]\d{2}/g) || []).filter(function (h, i, l) { return l.indexOf(h) === i && hd.indexOf(h.replace(/[:h]/, '')) < 0; }).forEach(function (h) { out.push({ k: 'hora' + h, rot: 'o horário ' + h }); });
    return out;
  }
  function temTrecho(trecho, doc) { var t = so(trecho); return t.length >= 12 && so(doc).indexOf(t) >= 0; }
  window.RedsR = { ler: ler, preparar: preparar, mascarar: mascarar, processar: processar, juntar: juntar, resultados: resultados, conferir: conferir, temTrecho: temTrecho, achar: achar, base: base, titulo: titulo, FATOS: FATOS };
})();
