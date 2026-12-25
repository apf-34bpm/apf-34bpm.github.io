/* Leitor do REDS impresso (Boletim de Ocorrência do SISP/PMMG), comum ao Sistema APF e ao Bizu do Encarregado.
 * Por regras, no próprio aparelho: nada é enviado. Devolve fato, envolvidos (com qualificação), militares da
 * guarnição, relator, viaturas, veículos e materiais. O Bizu usa uma cópia deste arquivo: altere os dois. */
(function () {
  'use strict';
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function limpa(s) { s = String(s || '').replace(/\s+/g, ' ').trim(); return /^X{3,}$/.test(s) ? '' : s.replace(/\s+X{3,}$/g, '').replace(/^X{3,}\s+/, ''); }
  function titulo(s) {
    var min = { DE: 1, DA: 1, DO: 1, DAS: 1, DOS: 1, E: 1 };
    return String(s || '').toLowerCase().replace(/(^|\s|\/|-)([a-zà-ÿ])/g, function (_, a, b) { return a + b.toUpperCase(); })
      .replace(/\s(De|Da|Do|Das|Dos|E)\b/g, function (_, w) { return min[w.toUpperCase()] ? ' ' + w.toLowerCase() : ' ' + w; });
  }

  /* --------------------------------------------------------- linhas limpas (sem cabeçalho/rodapé das páginas) */
  function linhas(t) {
    var out = [], pulaNum = false;
    String(t || '').replace(/\r/g, '').split('\n').forEach(function (l) {
      var s = l.replace(/\s+/g, ' ').trim(), n = norm(s);
      if (!s) return;
      if (/^DIGITADOR:/.test(n) || /^REGISTRO SUJEITO/.test(n) || /REGISTRO PENDENTE DE RECIBO/.test(n) || /BO NUMERO/.test(n) || /^SISTEMA INTEGRADO DE SEGURANCA/.test(n)) return;
      if (/^\d+\s*\/\s*\d+$/.test(n)) { pulaNum = true; return; }
      if (pulaNum && /^\d{1,3}$/.test(n)) { pulaNum = false; return; }
      pulaNum = false;
      out.push(s);
    });
    return out;
  }
  function achar(L, re, de, ate) { for (var i = de || 0; i < (ate || L.length); i++) if (re.test(norm(L[i]))) return i; return -1; }
  function prox(L, i) { return i >= 0 && i + 1 < L.length ? limpa(L[i + 1]) : ''; }
  function ant(L, i) { return i > 0 ? limpa(L[i - 1]) : ''; }

  /* --------------------------------------------------------- posto e número de polícia */
  var CARGOS = [[/TENENTE CORONEL|TEN CEL/, 'Ten Cel'], [/CORONEL/, 'Cel'], [/MAJOR/, 'Maj'], [/CAPITAO/, 'Cap'],
    [/(^|\s)(1|PRIMEIRO)\S* TENENTE/, '1º Ten'], [/(^|\s)(2|SEGUNDO)\S* TENENTE/, '2º Ten'], [/ASPIRANTE/, 'Asp Of'], [/SUBTENENTE|SUB TENENTE/, 'Sub Ten'],
    [/(^|\s)(1|PRIMEIRO)\S* SARGENTO/, '1º Sgt'], [/(^|\s)(2|SEGUNDO)\S* SARGENTO/, '2º Sgt'], [/(^|\s)(3|TERCEIRO)\S* SARGENTO/, '3º Sgt'], [/CABO/, 'Cb'], [/SOLDADO/, 'Sd']];
  function posto(cargo) { var n = norm(cargo); for (var i = 0; i < CARGOS.length; i++) if (CARGOS[i][0].test(n)) return CARGOS[i][1]; return ''; }
  var POSTOS = ['Cel', 'Ten Cel', 'Maj', 'Cap', '1º Ten', '2º Ten', 'Asp Of', 'Sub Ten', '1º Sgt', '2º Sgt', '3º Sgt', 'Cb', 'Sd'];
  function rank(p) { var i = POSTOS.indexOf(p); return i < 0 ? 99 : i; }
  function numPM(m) { m = String(m || '').replace(/\D/g, ''); return m.length === 7 ? m.slice(0, 3) + '.' + m.slice(3, 6) + '-' + m.slice(6) : m; }

  /* --------------------------------------------------------- leitura */
  function ler(t) {
    var L = linhas(t), r = { campos: {}, envolvidos: [], militares: [], relator: null, viaturas: [], materiais: [], veiculos: [] }, c = r.campos, i, m, q;
    var tudo = String(t || '');
    if ((m = tudo.match(/N[º°o]\.?\s*(\d{4}-\d{9}-\d{3})\b/) || tudo.match(/\b(\d{4}-\d{9}-\d{3})\b/))) c.reds = m[1];

    // natureza (código SISP) e tentado/consumado
    for (i = 0; i < L.length; i++) if (/^[A-Z]\d{5}\s*-\s*\S/.test(L[i])) { c.natureza = limpa(L[i]); break; }
    i = achar(L, /^TENTADO \/ CONSUMADO$/); if (i >= 0) c.consumacao = prox(L, i);

    // data/hora do fato: 1º par da linha acima de "DATA/HORA FINAL DO PREENCHIMENTO"
    i = achar(L, /^DATA\/HORA FINAL DO PREENCHIMENTO/);
    var dh = i > 0 && L[i - 1].match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/);
    if (!dh) { var j = achar(L, /DATA\/HORA DO FATO/); if (j >= 0) for (var k = j - 3; k < j + 4 && k < L.length; k++) if (k >= 0 && (dh = L[k].match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/))) break; }
    if (dh) { c.data_fato = dh[3] + '-' + dh[2] + '-' + dh[1]; c.hora_fato = dh[4] + ':' + dh[5]; }

    // local do fato
    var iL = achar(L, /^LOCAL \(AV/);
    if (iL >= 0) {
      var rua = prox(L, iL), iN = achar(L, /^NUMERO\s+COMPLEMENTO/, iL, iL + 6), bairro = iN >= 0 ? prox(L, iN) : '';
      var iP = achar(L, /^PONTO DE REFERENCIA/, iL, iL + 25), num = iP > 0 && (m = L[iP - 1].match(/^(\d{1,6})\b/)) ? m[1] : '';
      var iM = achar(L, /^MUNICIPIO$/, iL, iL + 20), mun = iM >= 0 ? prox(L, iM).replace(/\s+(MG|[A-Z]{2})$/, '') : '';
      c.local_fato = [titulo(rua) + (num ? ', nº ' + num : ''), titulo(bairro), titulo(mun) + (mun ? '/MG' : '')].filter(Boolean).join(', ');
      if (mun) c.cidade = titulo(mun);
    }

    // histórico (pode atravessar páginas; o título se repete)
    var iH = achar(L, /^HISTORICO DA OCORRENCIA/);
    if (iH >= 0) {
      var h = [];
      for (i = iH + 1; i < L.length; i++) {
        var n = norm(L[i]);
        if (/^HISTORICO DA OCORRENCIA/.test(n)) { if (/^\d{1,3}$/.test(norm(L[i + 1] || ''))) i++; continue; }
        if (/^(PERICIA TECNICA|DADOS PARA CONTROLE|RECURSOS UTILIZADOS|VIATURAS?\b|MILITARES\/POLICIAIS|MATERIA(L|IS) |ARMAS |DROGAS|PROVIDENCIAS)/.test(n)) break;
        h.push(L[i]);
      }
      c.fato = h.join(' ').replace(/\s+/g, ' ').trim().replace(/^\d{1,2}\s+(?=[A-ZÀ-Ú])/, '');
      var vz = c.fato.match(/[^.]*VOZ DE PRIS[ÃA]O[^.]*/i), hv = vz && vz[0].match(/\b(\d{1,2})\s*(?:H|:)\s*(\d{2})/i);
      if (hv && c.data_fato) c.voz_prisao = c.data_fato + 'T' + ('0' + hv[1]).slice(-2) + ':' + hv[2];
    }

    // envolvidos
    var iE = achar(L, /^QUALIFICACAO DOS ENVOLVIDOS/);
    if (iE >= 0) {
      var fimE = achar(L, /^(MATERIAIS|CHEQUES E CARTOES|DOCUMENTOS PESSOAIS|VEICULOS|HISTORICO DA OCORRENCIA|ARMAS|DROGAS|SUBSTANCIAS|ANIMAIS|PERICIA TECNICA|VIATURAS|MILITARES\/POLICIAIS)\b/, iE + 1);
      if (fimE < 0) fimE = L.length;
      var por = {}, cur = null, depEnd = false;
      var CAMPO = { 'NOME COMPLETO': 'nome', 'NACIONALIDADE': 'nacionalidade', 'DATA NASCIMENTO': 'nascimento', 'NATURALIDADE / UF': 'naturalidade',
        'ESTADO CIVIL': 'estado_civil', 'OCUPACAO ATUAL': 'ocupacao', 'MAE': 'mae', 'PAI': 'pai', 'CPF / CNPJ': 'cpf', 'IDADE APARENTE': 'idade',
        'TELEFONE RESIDENCIAL/ CELULAR': 'telefone', 'TELEFONE COMERCIAL/ CELULAR': 'telefone2', 'GRAU DA LESAO': 'lesao' };
      for (i = iE + 1; i < fimE; i++) {
        var nl = norm(L[i]);
        if ((m = nl.match(/^ENVOLVIDO (\d+)$/))) { cur = por[m[1]] || (por[m[1]] = { n: +m[1] }); depEnd = false; if (r.envolvidos.indexOf(cur) < 0) r.envolvidos.push(cur); continue; }
        if (!cur) continue;
        if (/^SEXO\s+TIPO ENVOLVIMENTO$/.test(nl)) { var v = norm(prox(L, i)), sm = v.match(/^(MASCULINO|FEMININO|IGNORADO|NAO INFORMADO)\s+(.*)$/); if (sm) { cur.sexo = sm[1]; cur.tipo = sm[2]; } else cur.tipo = v; continue; }
        if (CAMPO[nl] && !(CAMPO[nl] === 'telefone2' && cur.telefone2)) { var val = prox(L, i); if (val && !CAMPO[norm(val)]) cur[CAMPO[nl]] = val; continue; }
        if (/^TIPO DO DOCUMENTO DE IDENTIFICACAO$/.test(nl)) { cur.doc_tipo = prox(L, i); var dn = limpa(L[i + 2] || ''); if (/^[\dA-Z.\-\/]{4,}$/.test(dn)) cur.doc_num = dn; continue; }
        if (/^ENDERECO \(AV/.test(nl)) { cur.endereco = ant(L, i); depEnd = true; continue; }
        if (depEnd && nl === 'NUMERO') { cur.end_num = prox(L, i); continue; }
        if (depEnd && nl === 'COMPLEMENTO') { cur.end_compl = prox(L, i); continue; }
        if (/^BAIRRO\s+MUNICIPIO/.test(nl)) { cur.bairro = ant(L, i); cur.municipio = prox(L, i); continue; }
        if (nl === 'ESCOLARIDADE') { cur.escolaridade = prox(L, i).replace(/\s+(NAO|NÃO|SIM)$/i, ''); continue; }
        if (nl === 'COR / RACA') { cur.cor = ant(L, i); continue; }
      }
      r.envolvidos.forEach(function (e) {
        var t2 = norm(e.tipo);
        e.papel = /VITIMA|OFENDID/.test(t2) ? 'ofendido' : /AUTOR|SUSPEIT|INFRATOR|CONDUZID|PRESO|AGENTE/.test(t2) ? 'conduzido' : /TESTEMUNHA/.test(t2) ? 'testemunha' : '';
        e.militar = /POLICIAL MILITAR|MILITAR|PM\b/.test(norm(e.ocupacao));
        if (e.militar && c.fato) { // procura "SD PM FULANO" no histórico para sugerir o posto
          var sob = norm(e.nome).split(' ')[0], hm = norm(c.fato).match(new RegExp('\\b(CORONEL|TENENTE CORONEL|MAJOR|CAPITAO|1º? TENENTE|2º? TENENTE|TENENTE|ASPIRANTE|SUBTENENTE|1º? SARGENTO|2º? SARGENTO|3º? SARGENTO|SARGENTO|CABO|SOLDADO|SD|CB|SGT|TEN|CAP|MAJ)\\b(?: PM)? ' + sob));
          if (hm) e.posto = posto({ SD: 'SOLDADO', CB: 'CABO', SGT: '3 SARGENTO', TEN: '2 TENENTE', CAP: 'CAPITAO', MAJ: 'MAJOR', SARGENTO: '3 SARGENTO', TENENTE: '2 TENENTE' }[hm[1]] || hm[1]);
        }
      });
    }

    // militares integrantes
    var iMi = achar(L, /^MILITARES\/POLICIAIS INTEGRANTES/), iRel = achar(L, /^DADOS PARA CONTROLE INTERNO/);
    if (iMi >= 0) {
      var fimM = iRel > iMi ? iRel : L.length, mil = null;
      for (i = iMi + 1; i < fimM; i++) {
        var lm = norm(L[i]);
        if (lm === 'MATRICULA') { if (!mil || mil.matricula) { mil = {}; r.militares.push(mil); } mil.matricula = prox(L, i).replace(/\D/g, ''); }
        else if (!mil) continue;
        else if (lm === 'CARGO') mil.cargo = prox(L, i);
        else if (lm === 'NUM VIATURA') mil.vtr = prox(L, i);
        else if (lm === 'NOME COMPLETO') mil.nome = prox(L, i);
        else if (lm === 'UNIDADE') mil.unidade = prox(L, i).replace(/\s+(NAO|NÃO|SIM)$/i, '');
      }
    }
    if (iRel >= 0) {
      var rel = {}, fimR = achar(L, /^ASSINATURA/, iRel) ; if (fimR < 0) fimR = Math.min(L.length, iRel + 14);
      for (i = iRel + 1; i < fimR; i++) {
        var lr = norm(L[i]);
        if (lr === 'MATRICULA') rel.matricula = prox(L, i).replace(/\D/g, '');
        else if (lr === 'NOME COMPLETO') rel.nome = prox(L, i);
        else if (lr === 'CARGO') rel.cargo = prox(L, i);
        else if (lr === 'UNIDADE') rel.unidade = ant(L, i);
      }
      if (rel.matricula) r.relator = rel;
    }
    r.militares.forEach(function (x) { x.posto = posto(x.cargo); x.num = numPM(x.matricula); x.unidade = (x.unidade || '').replace(/\s+/g, ' '); });
    if (r.relator && !r.militares.some(function (x) { return x.matricula === r.relator.matricula; }))
      r.militares.push({ matricula: r.relator.matricula, cargo: r.relator.cargo, nome: r.relator.nome, unidade: r.relator.unidade, posto: posto(r.relator.cargo), num: numPM(r.relator.matricula), vtr: '' });

    // viaturas
    for (i = 0; i < L.length; i++) if (norm(L[i]) === 'PREFIXO PADRAO') { var pf = prox(L, i); if (pf && r.viaturas.indexOf(pf) < 0) r.viaturas.push(pf); }

    // materiais (o bloco pode continuar na página seguinte com o mesmo título)
    var porMat = {};
    for (i = 0; i < L.length; i++) {
      var hm2 = norm(L[i]).match(/^MATERIAL (\d+)\b/);
      if (!hm2) continue;
      var mt = porMat[hm2[1]] || (porMat[hm2[1]] = { n: +hm2[1] });
      for (q = i + 1; q < Math.min(L.length, i + 24); q++) {
        var nq = norm(L[q]);
        if (/^MATERIAL \d+\b/.test(nq) || /^(CHEQUES|DOCUMENTOS PESSOAIS|VEICULOS|HISTORICO|ARMAS|DROGAS)/.test(nq)) break;
        if (/^ENVOLV\. NR/.test(nq) && !mt.situacao) mt.situacao = limpa(L[q + 1] || '').replace(/^\d+\s+/, '');
        if (nq === 'OBJETO') { var ob = prox(L, q), vm = ob.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)$/); if (vm) { mt.objeto = vm[1]; mt.valor = vm[2]; } else mt.objeto = ob; }
        if (/^SERIE \/ IDENTIFICACAO/.test(nq)) mt.marca = prox(L, q).replace(/^X{3,}\s*/, '');
        if (nq === 'COR') mt.cor = prox(L, q);
        if (nq === 'INFORMACOES COMPLEMENTARES') mt.info = prox(L, q);
      }
    }
    Object.keys(porMat).sort(function (a, b) { return a - b; }).forEach(function (k) { if (porMat[k].objeto) r.materiais.push(porMat[k]); });
    // viatura (placa) e veículos envolvidos
    var iV = achar(L, /^VIATURAS?\b/, iH > 0 ? iH : 0);
    if (iV >= 0) { var ip = achar(L, /^PLACA$/, iV, iV + 14); if (ip >= 0) r.vtr_placa = prox(L, ip); var idv = achar(L, /^DESCRICAO \/ OBSERVACAO/, iV, iV + 14); if (idv >= 0) r.vtr_desc = prox(L, idv).replace(/\s*-\s*$/, ''); }
    var porV = {};
    for (i = 0; i < L.length; i++) {
      var hv2 = norm(L[i]).match(/^VEICULO (\d+)\b/); if (!hv2) continue;
      var ve = porV[hv2[1]] || (porV[hv2[1]] = { n: +hv2[1] });
      for (q = i + 1; q < Math.min(L.length, i + 70); q++) {
        var nv = norm(L[q]);
        if (/^VEICULO \d+\b/.test(nv) || /^(HISTORICO|PERICIA|VIATURAS|MILITARES)/.test(nv)) break;
        if (nv === 'SITUACAO VEICULO') ve.situacao = prox(L, q);
        else if (nv === 'PLACA') ve.placa = prox(L, q);
        else if (nv === 'MARCA / MODELO') ve.modelo = prox(L, q);
        else if (nv === 'TIPO DE VEICULO') ve.tipo = prox(L, q);
        else if (nv === 'COR PREDOMINANTE') ve.cor = prox(L, q);
        else if (nv === 'ANO FABRICACAO') ve.ano = prox(L, q);
        else if (nv === 'CHASSI') ve.chassi = prox(L, q);
        else if (nv === 'RENAVAM') ve.renavam = prox(L, q);
        else if (nv === 'NOME PROPRIETARIO') ve.proprietario = prox(L, q);
        else if (nv === 'CATEGORIA') ve.categoria = prox(L, q);
      }
    }
    r.veiculos = Object.keys(porV).map(function (k) { return porV[k]; }).filter(function (v) { return v.placa || v.modelo; });
    i = achar(L, /^DESTINATARIO$/); if (i > 0) r.destinatario = ant(L, i);
    i = achar(L, /^UNIDADE RESPONSAVEL PELO REGISTRO/); if (i > 0) r.unidade_registro = ant(L, i).replace(/(RPM)\s+.*$/, '$1');
    return r;
  }


  /* "2 PEL/8 CIA PM/34 BPM/1 RPM" → "2º Pel/8ª Cia PM/34º BPM" */
  function unidade(u) {
    return String(u || '').replace(/\s+/g, ' ').replace(/\/\s*\d+\s*RPM\s*$/i, '').replace(/(\d+)\s*PEL\b/gi, '$1º Pel').replace(/(\d+)\s*CIA\b/gi, '$1ª Cia')
      .replace(/(\d+)\s*BPM\b/gi, '$1º BPM').replace(/(\d+)\s*RPM\b/gi, '$1ª RPM').replace(/\s*\/\s*/g, '/').trim();
  }
  function cpf(s) { s = String(s || '').replace(/\D/g, ''); return s.length === 11 ? s.slice(0, 3) + '.' + s.slice(3, 6) + '.' + s.slice(6, 9) + '-' + s.slice(9) : s; }
  function dataISO(s) { var m = String(s || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
  /* qualificação de civil pronta para os formulários */
  function qualificacao(e) {
    var end = [titulo(e.endereco || ''), e.end_num ? 'nº ' + e.end_num : '', e.end_compl ? e.end_compl : '', titulo(e.bairro || ''), e.municipio ? titulo(e.municipio) + '/MG' : ''].filter(Boolean).join(', ');
    return { nome: e.nome || '', cpf: cpf(e.cpf), rg: e.doc_num ? e.doc_num + (/IDENTIDADE/.test(norm(e.doc_tipo)) ? '' : ' (' + titulo(e.doc_tipo) + ')') : '', nascimento: dataISO(e.nascimento),
      sexo: /^M/.test(e.sexo || '') ? 'M' : /^F/.test(e.sexo || '') ? 'F' : '', estado_civil: e.estado_civil || '', naturalidade: e.naturalidade || '', escolaridade: e.escolaridade || '', filiacao: [e.pai, e.mae].filter(Boolean).join(' e '), profissao: titulo(e.ocupacao || ''), endereco: end, telefone: e.telefone || '' };
  }

  /* Histórico em caixa alta → texto normal, mantendo siglas e devolvendo maiúsculas aos nomes do REDS */
  var SIGLAS = ['PM', 'PMMG', 'REDS', 'BPM', 'RPM', 'CPU', 'COPOM', 'SAMU', 'BR', 'MG', 'CPF', 'RG', 'CNH', 'OAB', 'IML', 'HPS', 'UPA', 'SAT', 'GEPAR', 'ROTAM', 'TM', 'PCMG', 'PC', 'CPM', 'CPPM', 'APF', 'IPM', 'VW', 'GM', 'SUV', 'MP', 'TJMMG', 'AJME', 'CEP', 'GPS', 'IMEI'];
  var GRAD = { SD: 'Sd', CB: 'Cb', SGT: 'Sgt', SARGENTO: 'Sargento', SUBTEN: 'Subten', TEN: 'Ten', TENENTE: 'Tenente', CAP: 'Cap', MAJ: 'Maj', CEL: 'Cel', ASPIRANTE: 'Aspirante', CIA: 'Cia', PEL: 'Pel', RP: 'RP' };
  function frase(t, r) {
    var nomes = [];
    (r && r.envolvidos || []).concat(r && r.militares || []).forEach(function (e) { String(e.nome || '').split(/\s+/).forEach(function (w) { if (w.length > 2 && !/^(DOS|DAS|DE|DA|DO)$/.test(w)) nomes.push(norm(w)); }); });
    var loc = norm(r && r.campos && r.campos.local_fato || '').split(/[\s,]+/).filter(function (w) { return w.length > 3; });
    var s = String(t || '').toLocaleLowerCase('pt-BR');
    s = s.replace(/(^|[.!?:]\s+|["“]\s*)([a-zà-ÿ])/g, function (_, a, b) { return a + b.toLocaleUpperCase('pt-BR'); });
    s = s.replace(/[a-zà-ÿ0-9ºª]+/gi, function (w) {
      var n = norm(w);
      if (SIGLAS.indexOf(n) >= 0) return n;
      if (GRAD[n]) return GRAD[n];
      if (/^[a-z]{1,3}\d/i.test(w) || /\d[a-z]/i.test(w)) return w.toUpperCase();   // placas, prefixos
      if (nomes.indexOf(n) >= 0 || loc.indexOf(n) >= 0) return w.charAt(0).toLocaleUpperCase('pt-BR') + w.slice(1);
      return w;
    });
    return s.replace(/\bRua ([a-zà-ÿ])/g, function (_, c) { return 'Rua ' + c.toUpperCase(); });
  }
  window.F34REDS = { frase: frase, ler: ler, posto: posto, rank: rank, numPM: numPM, unidade: unidade, qualificacao: qualificacao, titulo: titulo, norm: norm };
})();
