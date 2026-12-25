/* Leitura completa do REDS (layout impresso do SISP/PMMG), feita no aparelho, por regras.
 * Tira do PDF: fato (data, hora, local, natureza, histórico), envolvidos (vítima, autor, testemunha),
 * militares da guarnição (matrícula, cargo, nome, unidade), relator, viaturas e materiais.
 * Monta a sugestão de papéis (condutor, testemunhas, conduzido, ofendido) para o usuário conferir
 * e, depois de aplicar, mostra só o que o REDS não traz. Nada é enviado. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;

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
  function rank(p) { var i = A.POSTOS.indexOf(p); return i < 0 ? 99 : i; }
  function numPM(m) { m = String(m || '').replace(/\D/g, ''); return m.length === 7 ? m.slice(0, 3) + '.' + m.slice(3, 6) + '-' + m.slice(6) : m; }

  /* --------------------------------------------------------- leitura */
  A.lerREDS = function (t) {
    var L = linhas(t), r = { campos: {}, envolvidos: [], militares: [], relator: null, viaturas: [], materiais: [] }, c = r.campos, i, m;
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
        if (/^HISTORICO DA OCORRENCIA/.test(n)) continue;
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
      for (var q = i + 1; q < Math.min(L.length, i + 24); q++) {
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
    return r;
  };

  /* Compatibilidade: a função antiga devolvia só os campos do fato */
  A.extrairREDS = function (t) { var c = A.lerREDS(t).campos, o = {}; ['reds', 'data_fato', 'hora_fato', 'local_fato', 'fato'].forEach(function (k) { if (c[k]) o[k] = c[k]; }); if (c.natureza) o.artigos = c.natureza; return o; };

  /* --------------------------------------------------------- sugestão de papéis */
  function sugerir(r) {
    var mil = r.militares.slice(), naVtr = mil.filter(function (x) { return x.vtr && x.vtr !== '' && !/^X+$/.test(x.vtr); });
    var base = (naVtr.length ? naVtr : mil).slice().sort(function (a, b) { return rank(a.posto) - rank(b.posto); });
    var condutor = base[0];
    mil.forEach(function (x) { x.papel = x === condutor ? 'condutor' : 'testemunha'; });
    var conduz = r.envolvidos.filter(function (e) { return e.papel === 'conduzido'; });
    // conduzido que também aparece como integrante não pode ser testemunha
    conduz.forEach(function (e) { mil.forEach(function (x) { if (norm(x.nome) === norm(e.nome)) x.papel = ''; }); });
  }

  /* --------------------------------------------------------- tela de conferência */
  var ROT = { reds: 'REDS nº', data_fato: 'Data do fato', hora_fato: 'Hora do fato', local_fato: 'Local do fato', cidade: 'Cidade', voz_prisao: 'Voz de prisão (achada no histórico)', fato: 'Síntese do fato (histórico)', artigos: 'Tipificação (CPM)' };
  var ultimo = null;
  function opc(sel, lista) { return lista.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  A.mostrarREDS = function (txt) {
    var r = ultimo = A.lerREDS(txt), c = r.campos, el = $('#reds-res');
    if (!c.reds && !r.militares.length && !r.envolvidos.length && !c.fato) { el.innerHTML = '<p class="val atencao">Não reconheci o layout do REDS. Confira se o PDF é o "Boletim de Ocorrência" do SISP ou cole o texto.</p>'; return; }
    sugerir(r);
    var h = '<h3>Fato</h3>';
    ['reds', 'data_fato', 'hora_fato', 'local_fato', 'cidade', 'voz_prisao', 'fato'].forEach(function (k) {
      if (!c[k]) return;
      var campo = k === 'fato' ? '<textarea data-reds-v="fato" rows="5">' + esc(c[k]) + '</textarea>' : '<input data-reds-v="' + k + '" value="' + esc(c[k]) + '"' + (k === 'voz_prisao' ? ' type="datetime-local"' : k === 'data_fato' ? ' type="date"' : k === 'hora_fato' ? ' type="time"' : '') + '>';
      h += '<label class="chk"><input type="checkbox" checked data-reds="' + k + '"> <span><b>' + ROT[k] + ':</b> ' + campo + '</span></label>';
    });
    h += '<label class="chk"><input type="checkbox" data-reds="artigos"> <span><b>Tipificação (CPM):</b> <input data-reds-v="artigos" value="" placeholder="art. ___ do CPM"><small class="muted">No REDS: ' + esc(c.natureza || '—') + (c.consumacao ? ' (' + esc(c.consumacao.toLowerCase()) + ')' : '') + '. O código do SISP não é o artigo do CPM: digite o artigo.</small></span></label>';

    if (r.militares.length) {
      h += '<h3>Militares do REDS</h3><p class="muted">Sugestão: condutor = maior posto da viatura; os demais, testemunhas. Troque se precisar.</p><div class="reds-tab">';
      r.militares.forEach(function (x, i) {
        h += '<div class="reds-lin"><span><b>' + esc(x.posto || x.cargo || '') + ' ' + esc(x.nome || '') + '</b><br><small class="muted">nº ' + esc(x.num) + ' · ' + esc(x.unidade || '') + (x.vtr && !/^X+$/.test(x.vtr) ? ' · vtr ' + esc(r.viaturas[+x.vtr - 1] || x.vtr) : ' · fora da guarnição (relator)') + '</small></span>' +
          '<select data-reds-mil="' + i + '">' + opc(x.papel, [['condutor', 'Condutor'], ['testemunha', 'Testemunha'], ['conduzido', 'Conduzido'], ['', 'Não usar']]) + '</select></div>';
      });
      h += '</div>';
    }
    if (r.envolvidos.length) {
      h += '<h3>Envolvidos</h3><div class="reds-tab">';
      r.envolvidos.forEach(function (e, i) {
        h += '<div class="reds-lin"><span><b>' + esc(e.nome || '(sem nome)') + '</b><br><small class="muted">' + esc(titulo(e.tipo || '')) + (e.ocupacao ? ' · ' + esc(e.ocupacao) : '') + (e.posto ? ' · posto provável: ' + esc(e.posto) : '') + '</small></span>' +
          '<select data-reds-env="' + i + '">' + opc(e.papel, [['ofendido', 'Ofendido'], ['conduzido', 'Conduzido'], ['testemunha', 'Testemunha (civil)'], ['', 'Não usar']]) + '</select></div>';
      });
      h += '</div>';
    }
    if (r.materiais.length) h += '<h3>Materiais no REDS</h3><ul class="reds-mat">' + r.materiais.map(function (x) { return '<li>' + esc(titulo(x.objeto)) + (x.marca ? ' – ' + esc(x.marca) : '') + (x.cor ? ', ' + esc(x.cor.toLowerCase()) : '') + (x.valor ? ' (' + esc(x.valor) + ')' : '') + (x.info ? ' (' + esc(x.info.toLowerCase()) + ')' : '') + ' <small class="muted">' + esc((x.situacao || '').toLowerCase()) + '</small></li>'; }).join('') + '</ul><p class="muted">Use esta lista no Auto de Apreensão / Avaliação / Restituição, se houver.</p>';
    h += '<label class="chk"><input type="checkbox" id="reds-subst" checked> <span>Substituir condutor, conduzidos e testemunhas já digitados</span></label>' +
      '<div class="acoes-linha"><button class="btn" id="reds-aplicar2">Aplicar e montar as peças</button></div>' +
      '<p class="muted">Nada sai do aparelho. Confira os nomes: o REDS pode ter erro de digitação.</p>';
    el.innerHTML = h;
  };

  /* --------------------------------------------------------- aplicar e listar pendências */
  function aplicar() {
    var r = ultimo; if (!r) return;
    var d = A.estado.dados, e = A.estado;
    $$('[data-reds]').forEach(function (cb) { var k = cb.dataset.reds, v = ($('[data-reds-v="' + k + '"]') || {}).value; if (cb.checked && v) d[k] = v; });
    if (d.data_fato && !d.data) d.data = new Date().toISOString().slice(0, 10);
    var subst = $('#reds-subst') && $('#reds-subst').checked, cond = [], test = [], condutor = null, ofend = [];
    $$('[data-reds-mil]').forEach(function (s) {
      var x = r.militares[+s.dataset.redsMil], p = { posto: x.posto, nome: x.nome, num: x.num };
      if (s.value === 'condutor') condutor = condutor || p; else if (s.value === 'testemunha') test.push(p); else if (s.value === 'conduzido') cond.push(Object.assign({ unidade: x.unidade }, p));
    });
    $$('[data-reds-env]').forEach(function (s) {
      var x = r.envolvidos[+s.dataset.redsEnv];
      if (s.value === 'ofendido') ofend.push(x.nome); else if (s.value === 'testemunha') test.push({ posto: '', nome: x.nome, num: '' });
      else if (s.value === 'conduzido') cond.push({ posto: x.posto || '', nome: x.nome, num: '' });
    });
    if (condutor && (subst || !(d.condutor || {}).nome)) d.condutor = condutor;
    if (cond.length && (subst || !e.conduzidos.some(function (c) { return c.nome; }))) e.conduzidos = cond;
    if (test.length && (subst || !e.testemunhas.some(function (t) { return t.nome; }))) e.testemunhas = test.concat(test.length < 2 ? [{}] : []);
    if (ofend.length) d.ofendido = ofend.map(function (n) { return n.toUpperCase(); }).join(', ').replace(/, ([^,]*)$/, ' e $1');
    e.reds_lido = { materiais: r.materiais, viaturas: r.viaturas, envolvidos: r.envolvidos.map(function (x) { return { nome: x.nome, tipo: x.tipo, mae: x.mae, pai: x.pai, nascimento: x.nascimento, cpf: x.cpf, doc: [x.doc_tipo, x.doc_num].filter(Boolean).join(' '), endereco: [x.endereco, x.end_num, x.bairro, x.municipio].filter(Boolean).join(', '), telefone: x.telefone }; }) };
    A.salvar(); A.preencherForm(); if (A.recarregarTela) A.recarregarTela(); A.atualizarTudo();
    pendencias();
  }

  var NOME_CAMPO = { portaria: 'Nº da portaria', presidente: 'Presidente do APF', escrivao: 'Escrivão', hora_apresentacao: 'Hora da apresentação do preso', voz_prisao: 'Voz de prisão', artigos: 'Artigo do CPM' };
  function pendencias() {
    var lista = A.validar ? A.validar() : [], el = $('#reds-res');
    var erros = lista.filter(function (x) { return x.n === 'erro'; }), aten = lista.filter(function (x) { return x.n !== 'erro'; });
    var vazios = {};
    A.passos().forEach(function (p) { if (!p.modelo || !window.MODELOS[p.modelo]) return; A.preencher(p.modelo, true).forEach(function (par) { par.s.forEach(function (s) { if (s.vazio) (vazios[s.vazio] = vazios[s.vazio] || []).indexOf(p.titulo) < 0 && vazios[s.vazio].push(p.titulo); }); }); });
    var nv = Object.keys(vazios).length;
    el.innerHTML = '<h3>✅ Dados do REDS aplicados</h3>' +
      '<p>' + (nv ? 'As peças já saem preenchidas com o que o REDS traz. Falta só o que não está no REDS:' : 'Todas as peças do roteiro ficaram completas.') + '</p>' +
      (erros.length + aten.length ? '<div class="pend">' + erros.concat(aten).map(function (x) {
        return '<div class="val ' + x.n + '">' + (x.n === 'erro' ? '⛔' : '⚠️') + ' <span>' + esc(x.msg) + '</span>' + (x.alvo ? ' <button class="btn sec mini" data-ir-campo="' + esc(x.alvo) + '">Ir ao campo</button>' : '') + '</div>';
      }).join('') + '</div>' : '') +
      (nv ? '<details><summary>Onde cada pendência aparece (' + nv + ' campo(s))</summary><ul>' + Object.keys(vazios).map(function (k) { return '<li><b>' + esc(NOME_CAMPO[k.replace(/_(posto_nome|id|unidade)$/, '')] || k.replace(/_/g, ' ')) + '</b>: ' + esc(vazios[k].join('; ')) + '</li>'; }).join('') + '</ul></details>' : '') +
      '<p class="muted">Presidente, escrivão, nº da portaria, hora da apresentação e artigo do CPM não constam do REDS: preencha no formulário. Termos de depoimento continuam dependendo das oitivas.</p>' +
      '<div class="acoes-linha"><button class="btn" data-fechar-janela>Ir para o formulário</button></div>';
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'reds-aplicar2') { ev.preventDefault(); aplicar(); }
    if (b.hasAttribute('data-fechar-janela')) A.fecharJanela();
    if (b.dataset.irCampo && b.closest('#janela')) A.fecharJanela(); // o app rola até o campo em seguida
  });
})();
