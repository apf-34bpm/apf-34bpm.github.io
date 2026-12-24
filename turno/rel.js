/* Textos do turno: anúncio, viaturas, relatório e arquivo, releases (padrão do 34º BPM), mensagem do WhatsApp e ocorrência falada. */
(function () {
  'use strict';
  var A = window.TURNO, S = A.S, R = window.REL = {};
  var hm = A.hm, dhm = A.dhm, dBR = A.dBR, pad = A.pad, norm = A.norm, ciaLbl = A.ciaLbl;
  var CIAS = R.CIAS = ['8', '9', '17', '21'];
  var MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  var saud = R.saud = function () { var h = new Date().getHours(); return h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite'; };
  var n2 = function (v) { return String(v === undefined || v === '' || v === null ? 0 : +v || 0).padStart(2, '0'); };
  var bloco = function (t, p) { var x = String(t || '').trim(); return x || p; };
  var getP = R.getP = function (o, p) { return p.split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); };
  R.setP = function (o, p, v) { var ks = p.split('.'), a = o; ks.slice(0, -1).forEach(function (k) { if (typeof a[k] !== 'object' || !a[k]) a[k] = {}; a = a[k]; }); a[ks[ks.length - 1]] = v; };

  /* ---------- links do 34º (Linktree oficial do batalhão) ---------- */
  R.LINKS = [
    { g: 'Mapas', it: [['🗺️', 'Divisão territorial do 34º BPM', 'https://www.google.com/maps/d/u/0/viewer?mid=1ZJbYWTsY55W1vd1efVMdTfVajaQsP8c'], ['🗺️', 'Divisão territorial da RMBH', 'https://www.google.com/maps/d/u/0/viewer?mid=1J6pzsOqXNccX-T7mdpVerAsImgFpXPo']] },
    { g: 'Cartões-programa', it: [['📋', 'Cartão-programa 8ª Cia', 'https://docs.google.com/spreadsheets/d/1HEAPAq2MVumXDu4mvkJq9z_2XdnmnuOc_iOrEuj_P3E/edit'], ['📋', 'Cartão-programa 9ª Cia', 'https://docs.google.com/spreadsheets/d/1SwzJz9Hycz24igRE2CHuW8rr-c7aH-fy/edit'], ['📋', 'Cartão-programa 17ª Cia', 'https://docs.google.com/spreadsheets/d/1WEoQ1G2djJmpR_FfMHzny2vjSCmivVResOJWyBkrbxQ/edit'], ['📋', 'Cartão-programa 21ª Cia', 'https://docs.google.com/spreadsheets/d/1mje_1A3Fn_-01eS8RYiABwZZEtqTebnAIm2f8o3F3hY/edit'], ['📋', 'Cartão-programa 2ª Cia TM', 'https://docs.google.com/spreadsheets/d/1UBmQ8nJO-JQSOYO3Bz3nM3pH_oVaalOnmZBjKKC7SEI/edit']] },
    { g: 'Escalas', it: [['🚓', 'Escala Orla Segura', 'https://docs.google.com/spreadsheets/d/1WslIHUuQUzoMhq2d5oW-KbCfXgwhjPc7BquAWvrBPuI/edit'], ['⛓️', 'Escala DEPLAN IV (escolta)', 'https://docs.google.com/spreadsheets/d/1hYNNVfjseIa2VJpK0a5gBh1lbJEf5lnbyLp8ABdKS1Y/edit'], ['⚖️', 'Escala JECRIM', 'https://docs.google.com/spreadsheets/d/18KyecA3vmZOOjBwP9o-tdsqFYB-DAXbIr7_1K5_byV0/edit'], ['🎆', 'Emprego de efetivo – Réveillon Pampulha 2027', 'https://docs.google.com/spreadsheets/d/1I0njyFLlF9RPhDHpZC4xHLeT0MNQKk2RKoRyLo0t5hw/edit']] },
    { g: 'Planejamento e resultados', it: [['🎯', 'Metas 2026 (GDO, operações e violência doméstica)', 'https://docs.google.com/spreadsheets/d/1ba6DZaATVycdVrRDr4pcRDwlP_Qy60kY/edit'], ['📄', 'Ordens de Serviço em vigor', 'https://drive.google.com/drive/folders/1kHK6u40UuR2zKnRh6JCU0E00z5QljNR9'], ['👁️', 'Operação Visibilidade (pontos-base por Cia)', 'https://docs.google.com/spreadsheets/d/1uNdjqsvsrEgFrY9Z0ZCehxenpWEXZXSU9DPDUBaVrHg/edit'], ['🎪', 'Eventos 2026', 'https://docs.google.com/spreadsheets/d/1xEeGV46MIwGiWoxN1len9lKcpXF-PBiB7nrgyW_kgJU/edit'], ['🤝', 'Reuniões comunitárias', 'https://docs.google.com/spreadsheets/d/1fk0G82s4tvNQpYhtTKQ6ZY0247GO9PIhX7WyGmRrmZs/edit'], ['🏠', 'Bases de Segurança Comunitária (BSC/BCM)', 'https://docs.google.com/spreadsheets/d/19uSCtRtGb26VZ3rp5NdsYdt4VnDpj7hIMel34vTjrHo/edit']] },
    { g: 'Ferramentas do 34º', it: [['📚', 'Doutrina Operacional', 'https://apf-34bpm.github.io/doutrina-operacional/#/'], ['📣', 'Gerador de Releases', 'https://apf-34bpm.github.io/releases/'], ['🎖️', 'Proposta de Recompensa', 'https://apf-34bpm.github.io/recompensa/'], ['🚔', 'Sistema APF', 'https://apf-34bpm.github.io/'], ['⚖️', 'Bizu do Encarregado', 'https://apf-34bpm.github.io/bizu-do-encarregado/'], ['📜', 'Assessor Jurídico', 'https://apf-34bpm.github.io/assessor-juridico/'], ['📸', 'Instagram do 34º BPM', 'https://www.instagram.com/pmmg.cpc.34bpm']] }
  ];

  /* ---------- anúncio ---------- */
  var pessoaLinha = function (e) { var ex = (e.escalas || []).map(function (x) { return [x.recurso || x.equipe, x.funcao].filter(Boolean).join(' – '); }).filter(Boolean); return A.milTxt(e) + (ex.length ? ' — ' + ex.join(' / ') : ''); };
  var contTxt = function (c, esc) { return (esc === 'agora' ? 'Previstos agora: ' : 'Escalados no dia: ') + c.total + ' | Presentes: ' + c.presente + ' | Ausentes: ' + c.ausente + ' | Atrasados: ' + c.atrasado + ' | Dispensados: ' + c.dispensado + ' | Licenciados: ' + c.licenciado + ' | A conferir: ' + c.nc; };
  R.anuncio = function (date, escopo) {
    var D = A.anData(date, escopo), L = [], d = new Date();
    L.push('*ANÚNCIO – ' + dBR(date) + '*' + (escopo === 'agora' ? ' (previstos às ' + hm(Date.now()) + ')' : ' (todo o dia)'));
    L.push(''); L.push('*TOTAL:* ' + contTxt(D.total, escopo));
    D.cias.forEach(function (g) {
      L.push(''); L.push('*' + ciaLbl(g.cia).toUpperCase() + '*'); L.push(contTxt(g.c, escopo));
      ['ausente', 'atrasado', 'dispensado', 'licenciado'].forEach(function (k) { var l = g.people.filter(function (e) { return e.sit === k; }); if (l.length) { L.push(A.SIT[k].l + ':'); l.forEach(function (e) { L.push('  - ' + pessoaLinha(e) + (k === 'atrasado' && e.chegada ? ' — apresentou-se às ' + hm(e.chegada) : '') + (e.obs ? ' — ' + e.obs : '')); }); } });
      var nc = g.people.filter(function (e) { return !e.sit; }); if (nc.length) { L.push('A conferir:'); nc.forEach(function (e) { L.push('  - ' + pessoaLinha(e)); }); }
    });
    return L.join('\n');
  };
  R.licLinhas = function (date) { return Object.values(S.efetivo).filter(function (e) { return e.data === date && e.sit === 'licenciado'; }).map(function (e) { var d = e.licDias; return A.nomeCurto(e) + (e.cia ? ' (' + e.cia + 'ª Cia)' : '') + ' em licença' + (d ? ' – ' + d + ' dia' + (d > 1 ? 's' : '') : '') + '.'; }); };

  /* ---------- viaturas em texto ---------- */
  R.viaturas = function () {
    var vs = A.vList().filter(function (v) { return A.eff(v) !== 'encerrado'; }), L = [];
    L.push('*VIATURAS – ' + dBR(A.isoDia()) + ' às ' + hm(Date.now()) + '*');
    var by = {}; vs.forEach(function (v) { (by[v.cia || ''] = by[v.cia || ''] || []).push(v); });
    Object.keys(by).sort(A.natSort).forEach(function (k) {
      L.push(''); L.push('== ' + ciaLbl(k).toUpperCase() + ' (' + by[k].length + ') ==');
      by[k].sort(function (a, b) { return (a.entrada || 0) - (b.entrada || 0) || A.prefCmp(a, b); }).forEach(function (v) {
        var st = A.STATUS[A.eff(v)], o = v.ocId && S.ocorrencias[v.ocId];
        L.push(''); L.push(v.prefixo + (A.vSetores(v).length ? ' – ' + A.vSetores(v).map(function (s) { return s.nome; }).join(', ') : ''));
        L.push(hm(v.entrada) + ' às ' + hm(v.saida) + ' · ' + st.l + (o ? ' – ' + [o.natureza, o.local].filter(Boolean).join(', ') : v.statusObs ? ' – ' + v.statusObs : ''));
        (v.militares || []).filter(function (m) { return m.nome || m.numero; }).forEach(function (m) { L.push((m.numero ? '(' + m.numero + ') ' : '') + [m.posto, m.nome].filter(Boolean).join(' ') + (m.funcao ? ' - ' + m.funcao : '')); });
      });
    });
    if (!vs.length) L.push('', 'Nenhuma viatura.');
    return L.join('\n');
  };

  /* ---------- relatório e arquivo ---------- */
  var fmtMin = function (m) { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + pad(m % 60); };
  function tempos(v) { var h = v.hist || [], out = {}, end = Math.min(Date.now(), v.saida || Infinity); for (var i = 0; i < h.length; i++) { var a = Math.max(h[i].em, v.entrada || 0), b = i + 1 < h.length ? h[i + 1].em : end; b = Math.min(b, end); if (b > a) out[h[i].st] = (out[h[i].st] || 0) + (b - a) / 60000; } return out; }
  R.relatorio = function () {
    var vs = A.vList(), os = Object.values(S.ocorrencias).sort(function (a, b) { return a.seq - b.seq; }), Tn = S.turno || {}, L = [], ni = 'não informado';
    var ab = os.filter(function (o) { return o.status !== 'encerrada'; }).length, med = A.mediaResp(os);
    L.push('RELATÓRIO DO TURNO', '', 'Unidade: ' + (Tn.unidade || '34º BPM'), 'Responsável: ' + (Tn.resp || ni), 'Período: ' + (Tn.inicio ? dhm(Tn.inicio) : ni) + ' a ' + (Tn.fim ? dhm(Tn.fim) : ni), 'Gerado em: ' + dBR(A.isoDia()) + ' às ' + hm(Date.now()), '');
    L.push('1. QUADRO GERAL', 'Recursos lançados: ' + vs.length, 'Ocorrências: ' + os.length + ' (encerradas: ' + (os.length - ab) + '; em andamento: ' + ab + ')', 'Tempo médio de resposta: ' + (med == null ? 'sem registro de chegada' : fmtMin(med)));
    A.IND.forEach(function (k) { L.push(k + ': ' + os.filter(function (o) { return A.indDe(o) === k; }).length); }); L.push('');
    L.push('2. EFETIVO (ANÚNCIO)'); var ds = A.anDias(); if (!ds.length) L.push('Sem efetivo lançado.');
    ds.forEach(function (dt) { var D = A.anData(dt, 'dia'); L.push('Escala de ' + dBR(dt) + ' — ' + contTxt(D.total, 'dia')); D.cias.forEach(function (g) { L.push('  ' + ciaLbl(g.cia) + ': ' + contTxt(g.c, 'dia')); ['ausente', 'atrasado', 'dispensado', 'licenciado'].forEach(function (k) { g.people.filter(function (e) { return e.sit === k; }).forEach(function (e) { L.push('    ' + A.SIT[k].l + ': ' + pessoaLinha(e) + (e.obs ? ' — ' + e.obs : '')); }); }); }); });
    L.push('', '3. VIATURAS E GUARNIÇÕES'); if (!vs.length) L.push('Nenhuma viatura.');
    vs.slice().sort(function (a, b) { return (a.entrada || 0) - (b.entrada || 0) || A.prefCmp(a, b); }).forEach(function (v, i) {
      L.push('3.' + (i + 1) + ' ' + v.prefixo + (v.cia ? ' | ' + ciaLbl(v.cia) : '') + (v.escala ? ' | ' + v.escala : '') + (A.vSetores(v).length ? ' | Setor(es) ' + A.vSetores(v).map(function (s) { return s.nome; }).join(', ') : ''));
      L.push('   Horário: ' + dhm(v.entrada) + ' a ' + dhm(v.saida));
      L.push('   Guarnição: ' + ((v.militares || []).filter(function (m) { return m.nome; }).map(function (m) { return A.milTxt(m) + (m.funcao ? ' (' + m.funcao + ')' : ''); }).join('; ') || ni));
      var tp = tempos(v), pt = ['disponivel', 'empenhada', 'deleg', 'qcl', 'outro'].filter(function (k) { return tp[k]; }).map(function (k) { return A.STATUS[k].l + ' ' + fmtMin(tp[k]); }); if (pt.length) L.push('   Tempo por situação: ' + pt.join(' | '));
      var ocs = os.filter(function (o) { return (o.vtrs || []).some(function (x) { return x.id === v.id; }); }); L.push('   Ocorrências: ' + (ocs.length ? ocs.map(function (o) { return '#' + o.seq + ' ' + o.natureza; }).join('; ') : 'nenhuma'));
      if ((v.trocas || []).length) L.push('   Trocas: ' + v.trocas.map(function (t) { return hm(t.em) + ' ' + t.de + ' → ' + t.para + (t.motivo ? ' (' + t.motivo + ')' : ''); }).join('; '));
    });
    L.push('', '4. OCORRÊNCIAS'); if (!os.length) L.push('Nenhuma ocorrência.');
    os.forEach(function (o) {
      L.push('4.' + o.seq + ' ' + o.natureza + (o.prioridade === 'Urgente' ? ' (URGENTE)' : '') + (A.isCV(o) ? ' [' + A.indDe(o) + ']' : ''));
      L.push('   ' + ciaLbl(A.ocCia(o)) + ' | Local: ' + (o.local || ni) + (o.setor ? ' (setor ' + o.setor + (o.sub ? ', subsetor ' + o.sub : '') + ')' : '') + (o.lat != null ? ' [' + o.lat.toFixed(6) + ', ' + o.lng.toFixed(6) + ']' : ''));
      L.push('   Acionamento ' + dhm(o.acion) + ' | Empenho ' + hm(o.empenho) + ' | Chegada ' + hm(o.chegada) + ' | Encerramento ' + hm(o.encerr) + (o.chegada && o.acion ? ' | Resposta ' + A.dur(o.acion, o.chegada) : ''));
      L.push('   Viaturas: ' + ((o.vtrs || []).map(function (x) { return x.pref + ' (' + hm(x.emp) + (x.lib ? '–' + hm(x.lib) : '') + ')'; }).join(', ') || 'nenhuma') + ' | REDS: ' + (o.reds || ni));
      if (o.obs) L.push('   Histórico: ' + o.obs); L.push('   Resultado: ' + (o.resultado || (o.status === 'encerrada' ? ni : 'em andamento')));
    });
    L.push('', '5. ALTERAÇÕES DO TURNO', Tn.alteracoes || 'Sem alterações registradas.');
    return L.join('\n');
  };
  R.linhaDoTempo = function () {
    var ev = [], add = function (t, x) { if (t) ev.push({ t: t, x: x }); };
    Object.values(S.viaturas).forEach(function (v) { (v.hist || []).forEach(function (h) { var o = h.oc && S.ocorrencias[h.oc]; add(h.em, v.prefixo + ': ' + (A.STATUS[h.st] || { l: h.st }).l + (h.obs ? ' (' + h.obs + ')' : '') + (o ? ' – ocorrência #' + o.seq + ' ' + o.natureza : '')); }); (v.trocas || []).forEach(function (t) { add(t.em, v.prefixo + ': troca ' + t.de + ' → ' + t.para + (t.motivo ? ' (' + t.motivo + ')' : '')); }); });
    Object.values(S.ocorrencias).forEach(function (o) { var n = 'Ocorrência #' + o.seq + ' (' + o.natureza + ')'; add(o.acion, n + ': acionamento' + (o.local ? ' – ' + o.local : '')); add(o.chegada, n + ': chegada ao local'); add(o.encerr, n + ': encerramento' + (o.resultado ? ' – ' + o.resultado : '')); (o.log || []).forEach(function (l) { add(l.em, n + ': ' + l.x); }); });
    Object.values(S.efetivo).forEach(function (e) { if (e.sit) add(e.sitEm, 'Anúncio: ' + A.milTxt(e) + ' – ' + A.SIT[e.sit].l + (e.obs ? ' (' + e.obs + ')' : '')); });
    return ev.sort(function (a, b) { return a.t - b.t; });
  };
  R.textoArquivo = function (dataRef, criado) {
    var L = ['REGISTRO DO DIA DE SERVIÇO – GESTÃO DO TURNO 34º BPM', 'Data de referência: ' + dBR(dataRef), 'Arquivado em: ' + dhm(criado) + '/' + new Date(criado).getFullYear(), 'Controle pessoal gerado a partir dos lançamentos no painel. Não substitui os registros oficiais (REDS, SISP, livro).', '', R.relatorio(), '', '6. LINHA DO TEMPO'];
    var tl = R.linhaDoTempo(); if (!tl.length) L.push('Sem lançamentos.'); tl.forEach(function (e) { L.push(dhm(e.t) + '  ' + e.x); });
    return L.join('\n');
  };
  R.csvOcorrencias = function () {
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var L = [['Nº', 'Natureza', 'Indicador', 'Cia', 'Setor', 'Subsetor', 'Local', 'Latitude', 'Longitude', 'Acionamento', 'Chegada', 'Encerramento', 'Viaturas', 'REDS', 'Resultado'].map(q).join(';')];
    Object.values(S.ocorrencias).sort(function (a, b) { return a.seq - b.seq; }).forEach(function (o) { L.push([o.seq, o.natureza, A.indDe(o), A.ocCia(o), o.setor, o.sub, o.local, o.lat, o.lng, dhm(o.acion), hm(o.chegada), hm(o.encerr), (o.vtrs || []).map(function (x) { return x.pref; }).join(' '), o.reds, o.resultado].map(q).join(';')); });
    return '\uFEFF' + L.join('\r\n');
  };

  /* ---------- releases (padrão do 34º BPM) ---------- */
  var AC_CAT = [['mv', 'VÍTIMAS DE MV (SIGOP)'], ['cvpe', 'VÍTIMAS DE CVPe (SIGOP)'], ['cvpa', 'VÍTIMAS DE CVPa (Planilha SOU)']];
  R.AC_CAT = AC_CAT;
  var c0 = function () { return (S.rel.cpu = S.rel.cpu || {}); };
  var diaCia = function (c, k, x) { return c.somarDia === false ? 0 : (+((((c.dia || {})[k]) || {})[x]) || 0); };
  var acSoma = R.acSoma = function (c, k) { var o = (c.ac || {})[k] || {}; return CIAS.reduce(function (a, x) { return a + (+o[x] || 0); }, 0); };
  var acCia = function (c, k, x) { return (+((((c.ac || {})[k]) || {})[x]) || 0) + diaCia(c, k, x); };
  var acTotal = function (c, k) { var t = (c.acTot || {})[k], dt = CIAS.reduce(function (a, x) { return a + diaCia(c, k, x); }, 0); return (t !== undefined && String(t).trim() !== '' ? +t : acSoma(c, k)) + dt; };
  R.lerReleaseAnterior = function (txt) {
    var t = String(txt || '').replace(/\*/g, ''), i = t.search(/ACUMULADO/i); if (i < 0) return null; var parte = t.slice(i);
    var mes = (parte.match(/ACUMULADO\s*[-–]?\s*([A-Za-zÇçÃã]+)/i) || [])[1], Rr = { ac: {}, acTot: {}, mes: mes ? mes.toUpperCase() : '' };
    var secs = [['mv', /V[ÍI]TIMAS\s+DE\s+MV/i], ['cvpe', /V[ÍI]TIMAS\s+DE\s+CVPe/i], ['cvpa', /V[ÍI]TIMAS\s+DE\s+CVPa/i]];
    var pos = secs.map(function (s) { var m = parte.match(s[1]); return { k: s[0], i: m ? m.index : -1 }; }).filter(function (x) { return x.i >= 0; }).sort(function (a, b) { return a.i - b.i; });
    pos.forEach(function (p, j) { var seg = parte.slice(p.i, j + 1 < pos.length ? pos[j + 1].i : parte.length).split(/🚨|R\.H\./)[0], o = {};
      CIAS.forEach(function (x) { var m = seg.match(new RegExp('\\b' + x + '\\s*[ªºa°]?\\s*Cia\\s*:?\\s*(\\d+)', 'i')); if (m) o[x] = +m[1]; });
      var tm = seg.match(/TOTAL\s*:?\s*(\d+)/i); Rr.ac[p.k] = o; if (tm) Rr.acTot[p.k] = +tm[1]; });
    return pos.length ? Rr : null;
  };
  R.cvDaCia = function (k) {
    return Object.values(S.ocorrencias).filter(function (o) { return A.isCV(o) && A.ocCia(o) === k; }).sort(function (a, b) { return a.acion - b.acion; }).map(function (o) {
      var h = new Date(o.fato || o.acion);
      return [String(o.natureza || '').toUpperCase(), o.local ? String(o.local).replace(/\.?$/, '.') : '', pad(h.getHours()) + 'h' + pad(h.getMinutes()) + 'min.', o.obs ? String(o.obs).trim().replace(/\.?$/, '.') : '', o.resultado ? String(o.resultado).trim().replace(/\.?$/, '.') : '', o.reds ? 'REDS ' + o.reds + '.' : ''].filter(Boolean).join(' ');
    }).join('\n\n');
  };
  R.releaseCPU = function () {
    var c = c0(), tn = String(c.turno || '').replace(/\D/g, ''), mes = (c.mes || MESES[new Date().getMonth()]).toUpperCase(), L = [];
    var dRef = new Date(); if (tn === '3' && dRef.getHours() >= 12) dRef = new Date(dRef.getTime() + 864e5);
    L.push('🚨🚨 CPU 🚨🚨', '', 'Data: ' + dBR(A.isoDia(dRef)), 'Turno: ' + (tn ? tn + 'º' : '[Xº]'), '', 'Senhora Comandante, Sr. SubCmt, Srs. Oficiais e Praças, ' + (c.saud || saud()) + '!', '',
      'Encerrando o turno de CPU ' + (tn || '[X]') + ', *' + (c.nomes || '[CPU QUE ESTÁ PASSANDO O SERVIÇO]') + '*, repassando o serviço ao *' + (c.repassado || '[CPU QUE ESTÁ ASSUMINDO]') + '*.', '', '🚨 CV E DESTAQUES 🚨', '');
    CIAS.forEach(function (k) { L.push('⚠️ ' + k + 'ª Cia ⚠️', '', bloco((c.cv || {})[k], 'Sem registro.'), ''); var ob = String((c.obsCia || {})[k] || '').trim(); if (ob) L.push(/^\*?obs/i.test(ob) ? ob : '*Obs:* ' + ob, ''); });
    L.push('🚨SOMA DIÁRIA🚨', '');
    [['mv', 'VÍTIMAS DE MV'], ['cvpe', 'VÍTIMAS DE CVPe'], ['cvpa', 'VÍTIMAS DE CVPa'], ['pret', 'VÍTIMAS - REGISTROS PRETÉRITOS']].forEach(function (p) { L.push(p[1]); CIAS.forEach(function (x) { L.push(x + 'ª Cia: ' + n2((((c.dia || {})[p[0]]) || {})[x])); }); L.push(''); });
    L.push('---', '', 'ACUMULADO - ' + mes, '');
    AC_CAT.forEach(function (p) { L.push(p[1]); CIAS.forEach(function (x) { L.push(x + 'ª Cia: ' + n2(acCia(c, p[0], x))); }); L.push('TOTAL: ' + n2(acTotal(c, p[0])), ''); });
    var lic = R.licLinhas(A.diaAnuncio()); var rh = [String(c.rh || '').trim()].concat(lic.filter(function (l) { return String(c.rh || '').indexOf(l) < 0; })).filter(Boolean).join('\n');
    L.push('🚨 R.H.🚨', bloco(rh, 'Sem alterações.'), '', '🚨 VP EM DELEGACIA 🚨', bloco(c.deleg || R.vpDelegacia(), 'Sem registro.'), '', '🚨 TCO🚨', bloco(c.tco, 'Sem registro.'), '',
      '🚨 ESCOLTA 🚨', bloco(c.escolta || R.escoltaTxt(), '[RESPONSÁVEL PELA ESCOLTA]'), '', '🚨 Ocorrência envolvendo militar/autoridade 🚨', bloco(c.mil, 'Não houve.'), '',
      '*' + (c.nomes || '[POSTO E NOME DO CPU]') + '*', 'CPU ' + (tn || '[X]'));
    return L.join('\n');
  };
  R.vpDelegacia = function () { return Object.values(S.viaturas).filter(function (v) { return v.status === 'deleg' && A.eff(v) !== 'encerrado'; }).map(function (v) { var o = v.ocId && S.ocorrencias[v.ocId]; return v.prefixo + ' – desde ' + hm(v.statusDesde) + (v.statusObs ? ' (' + v.statusObs + ')' : ''); }).join('\n'); };
  R.escoltaTxt = function () { var vs = Object.values(S.viaturas).filter(function (v) { return (v.flags || {}).deplan; }).sort(function (a, b) { return a.entrada - b.entrada; }); return vs.length ? 'DEPLAN IV:\n' + vs.map(function (v) { return hm(v.entrada).replace(':', 'h') + ' – ' + hm(v.saida).replace(':', 'h') + ': ' + v.prefixo + (v.cia ? ' (' + v.cia + 'ª Cia/34º BPM)' : ''); }).join('\n') : ''; };
  R.assuncaoCPU = function () {
    var a = S.rel.ass || {}, ml = String(a.mil || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var h1 = function (t) { if (!t) return ''; var p = t.split(':'); return pad(+p[0]) + 'h' + (+p[1] ? p[1] : ''); };
    return ['*CPU ' + (a.turno || '[X]') + '*', (a.ini || a.fim) ? (h1(a.ini) || '[INÍCIO]') + ' às ' + (h1(a.fim) || '[TÉRMINO]') : '[HORÁRIO]', a.unid || '34º BPM'].concat(ml.length ? ml : ['[POSTO NOME (CIA)]']).concat(['', '👮🏽‍♂️ *DEPLAN IV* 🚓', '', R.escoltaTxt().replace(/^DEPLAN IV:\n/, '') || '[ESCOLTA DO TURNO]']).join('\n');
  };
  R.deplan = function () { var d = S.rel.dp || {}, v = function (x) { return x && String(x).trim() ? String(x).trim() : '[PREENCHER]'; };
    return ['*ANÚNCIO – DEPLAN IV*:', '', '- Ocorrências: ' + v(d.oc), '- Conduzidos: ' + v(d.cond), '- Organização/limpeza: ' + v(d.limp), '- Estacionamento de viatura PM: ' + v(d.estac), '- Preenchimento dos livros durante o turno: ' + v(d.livros), '- Escolta da: ' + v(d.escolta), '- Horário da verificação: ' + v(d.hora)].join('\n'); };
  R.releaseOcorrencia = function () {
    var r = S.rel.oc || {}, mil = String(r.mil || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean), aut = String(r.aut || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var L = ['🏛️ *34º BATALHÃO' + (r.cia ? ' / ' + r.cia + 'ª CIA' : '') + ': EQUIPE ' + (r.equipe || '[NOME]') + ' ' + (r.acao || 'PRENDE INDIVÍDUO') + ' ' + (r.motivo || '[MOTIVO]') + '*🏛️', '',
      '📆 DATA: ' + (r.data || dBR(A.isoDia())), '⏰ HORA: ' + (r.hora || '[HH:MM]'), '📌 LOCAL: ' + String(r.local || '[RUA, Nº, BAIRRO]').replace(/\.$/, '') + '.', '', '💻 REDS: ' + (r.reds || '[Nº DO REDS]'), '', '🥇 EQUIPE ' + (r.equipe || '[NOME]')]
      .concat(mil.length ? mil.map(function (m) { return '* *' + m + '*'; }) : ['* *[MILITARES OU PREFIXO DA VIATURA]*']);
    L.push('', '🗒️ ' + (r.hist || '[HISTÓRICO RESUMIDO]'), '', '👤 AUTOR' + (aut.length > 1 ? 'ES' : '') + ':');
    L = L.concat(aut.length ? aut.map(function (a) { return '⛓️ ' + a + (/anos\s*$/i.test(a) ? '' : ' ANOS'); }) : ['⛓️ [INICIAIS] - [IDADE] ANOS']);
    return L.join('\n').toUpperCase() + '\n\n34º BATALHÃO: O GUARDIÃO DAS REGIÕES NOROESTE E PAMPULHA\n\n@34batalhao.pmmg';
  };
  R.ocParaRelease = function (o) {
    var r = S.rel.oc = S.rel.oc || {}, t = o.fato || o.acion;
    r.ocId = o.id; r.data = dBR(A.isoDia(t)); r.hora = hm(t); r.local = o.local || ''; r.reds = o.reds || ''; r.hist = o.obs || ''; r.cia = A.ocCia(o) || '';
    var v = (o.vtrs || [])[0] && S.viaturas[o.vtrs[0].id]; if (v) { r.equipe = v.prefixo; r.mil = (v.militares || []).filter(function (m) { return m.nome; }).map(function (m) { return A.nomeCurto(m); }).join('\n'); }
  };

  /* ---------- mensagem do WhatsApp (anúncio do SUBCPU) — interpretação no próprio aparelho ---------- */
  var PALAVRA_COMUM = new Set('silva santos souza oliveira pereira lima costa ferreira rodrigues alves gomes ribeiro carvalho martins araujo jose maria joao paulo pedro ana luiz carlos junior filho neto sobrinho dos das de da do e'.split(' '));
  var postoCl = function (p) { var n = norm(p); return /sub ?ten|subtenente|\bst\b/.test(n) ? 'st' : /sgt|sargento/.test(n) ? 'sgt' : /\bcb\b|cabo/.test(n) ? 'cb' : /\bsd\b|soldado/.test(n) ? 'sd' : /ten|tenente/.test(n) ? 'ten' : /\bcap/.test(n) ? 'cap' : /\bmaj/.test(n) ? 'maj' : /\basp/.test(n) ? 'asp' : ''; };
  R.interpretarWhats = function (texto, date) {
    var ppl = Object.values(S.efetivo).filter(function (e) { return e.data === date; });
    var linhas = String(texto || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean), out = [], vistos = new Set();
    linhas.forEach(function (l) {
      var n = ' ' + norm(l) + ' ', posto = postoCl((l.match(/\b(sd|cb|sgt|[123]º?\s*sgt|sub\s*ten|subten|st|ten|[12]º?\s*ten|cap|maj|asp)\b/i) || [])[0] || '');
      var num = (l.match(/\b\d{6,8}\b/) || [])[0];
      var cand = ppl.filter(function (e) {
        if (num && e.numero === num) return true;
        var g = norm(A.guerraDe(e)); if (g && n.indexOf(' ' + g + ' ') >= 0) return !posto || postoCl(e.posto) === posto;
        var toks = norm(e.nome).split(' ').filter(function (t) { return t.length >= 4 && !PALAVRA_COMUM.has(t); });
        return toks.some(function (t) { return n.indexOf(' ' + t + ' ') >= 0; }) && (!posto || postoCl(e.posto) === posto);
      });
      if (!cand.length) return;
      if (cand.length > 1 && num) cand = cand.filter(function (e) { return e.numero === num; });
      var sit = /falt|ausen|nao compareceu|não compareceu/i.test(l) ? 'ausente' : /atras/i.test(l) ? 'atrasado' : /dispens/i.test(l) ? 'dispensado' : /licen|atestad|\blts\b|baixa medica|baixa médica|afastad/i.test(l) ? 'licenciado' : 'presente';
      var hh = (l.match(/(\d{1,2})\s*[:h]\s*(\d{2})/) || []); var dias = (l.match(/(\d+)\s*dias?/i) || [])[1];
      var obs = sit === 'presente' ? '' : l.replace(/^[-•*\s]+/, '').slice(0, 140);
      var k = cand.map(function (c) { return c.id; }).join(','); if (vistos.has(k + sit)) return; vistos.add(k + sit);
      out.push({ trecho: l, cand: cand.map(function (c) { return c.id; }), id: cand.length === 1 ? cand[0].id : '', sit: sit, hora: hh[1] ? pad(+hh[1]) + ':' + hh[2] : '', dias: dias ? +dias : null, obs: obs });
    });
    return out;
  };

  /* ---------- ocorrência falada: "roubo na Rua X, 120, empenhe a 37610" ---------- */
  R.parseFala = function (txt) {
    var t = ' ' + String(txt || '').replace(/\s+/g, ' ').trim() + ' ', res = { natureza: '', local: '', vids: [], avisos: [] }, nums = [];
    t.replace(/\b(\d{2})[\s.]?(\d{3})\b/g, function (m, a, b) { nums.push({ m: m, n: a + b }); return m; });
    var ie = t.search(/\b(?:empenh\w*|acion\w*)\b/i), main = ie >= 0 ? t.slice(0, ie) : t, cmd = ie >= 0 ? t.slice(ie) : '';
    nums.forEach(function (x) {
      var emCmd = cmd.indexOf(x.m) >= 0, l = Object.values(S.viaturas).filter(function (v) { return (String(v.prefixo).match(/\d{5}/g) || []).indexOf(x.n) >= 0 && A.eff(v) !== 'encerrado'; });
      if (!l.length) { if (emCmd) res.avisos.push('Viatura ' + x.n + ' não está no painel.'); return; }
      if (l.length > 1) { res.avisos.push('Há mais de uma viatura ' + x.n + ': marque a certa.'); return; }
      if (res.vids.indexOf(l[0].id) < 0) res.vids.push(l[0].id);
      if (!emCmd) main = main.replace(x.m, ' ');
    });
    main = main.replace(/\b(?:a |na |com a )?(?:viatura|vtr|vp|rp)\s*$/i, '').replace(/[\s,.;:-]+$/, '').replace(/^[\s,.;:-]+/, '').trim();
    var m = main.match(/^(.*?)\s+(?:na|no|em|à|pela|pelo)\s+((?:rua|r\.|avenida|av\.?|alameda|praça|praca|travessa|rodovia|anel|beco|via|viaduto|estrada|bairro|vila)\b.*)$/i) || main.match(/^(.*?)\s+(?:na|no|em)\s+(.+)$/i);
    if (m) { res.natureza = m[1].trim(); res.local = m[2].trim(); } else res.natureza = main;
    res.local = res.local.replace(/\b(?:n[uú]mero|n[º°o]\.?)\s*(\d)/gi, 'nº $1').replace(/,?\s+nº/, ', nº');
    var cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
    res.natureza = cap(res.natureza.replace(/[.,;]+$/, '')); res.local = cap(res.local.replace(/[.;]+$/, ''));
    return res;
  };
})();
