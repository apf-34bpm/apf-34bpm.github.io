/* Importar e formatar: o encarregado cola o texto ou envia um Word, PDF (inclusive escaneado) ou foto com as peças já
   escritas (declarações, depoimentos, quesitos, provas, relatório…). A IA separa o conteúdo por peça, encaixa cada parte
   no modelo correto do procedimento e o site devolve as peças formatadas (cabeçalho, títulos, recuos, assinaturas).
   Nada é inventado: o conteúdo é transposto do documento; o que faltar sai como [COMPLETAR: …] em amarelo. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;
  var estado = null;   // { linhas: [], texto: '', resultados: [], dados: {}, cmd }

  // ---------------------------------------------------------- leitura dos arquivos
  function xmlTexto(xml, tagP, tagT, tab, br) {
    var out = [];
    xml.split(new RegExp('</' + tagP + '>')).forEach(function (bloco) {
      var t = '';
      bloco.replace(new RegExp('<(' + tagT + '|' + tab + '|' + br + ')(?:\\s[^>]*)?(?:/>|>([\\s\\S]*?)</\\1>)', 'g'), function (_, tag, dentro) {
        if (tag === tab) t += '\t'; else if (tag === br) t += '\n'; else t += (dentro || '').replace(/<[^>]+>/g, '');
        return '';
      });
      out.push(t);
    });
    return out.join('\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  }
  function lerWord(f) {
    return f.arrayBuffer().then(function (buf) {
      var zip = new window.PizZip(buf), nm = f.name.toLowerCase();
      if (/\.odt$/.test(nm)) { var c = zip.file('content.xml'); if (!c) throw new Error('arquivo .odt sem conteúdo'); return xmlTexto(c.asText(), 'text:(?:p|h)', 'text:span|text:s', 'text:tab', 'text:line-break'); }
      var d = zip.file('word/document.xml'); if (!d) throw new Error('arquivo Word inválido');
      return xmlTexto(d.asText(), 'w:p', 'w:t', 'w:tab', 'w:br');
    });
  }
  function lerArquivos(files, prog) {
    var partes = [], fila = Promise.resolve(), outros = [];
    Array.prototype.forEach.call(files, function (f) {
      var nm = (f.name || '').toLowerCase();
      if (/\.(docx|odt)$/.test(nm)) fila = fila.then(function () { return lerWord(f).then(function (t) { partes.push(t); }); });
      else if (/\.doc$/.test(nm)) fila = fila.then(function () { throw new Error('O formato .doc antigo não é lido aqui. No Word, use "Salvar como" → .docx (ou PDF) e envie de novo.'); });
      else if (/\.(txt|md|rtf)$/.test(nm) || f.type === 'text/plain') fila = fila.then(function () { return f.text().then(function (t) { partes.push(t.replace(/\{\\[^{}]*\}|\\[a-z]+-?\d* ?|[{}]/g, /\.rtf$/.test(nm) ? '' : '$&')); }); });
      else outros.push(f);
    });
    return fila.then(function () {
      if (!outros.length) return;
      if (!window.F34Leitor) throw new Error('Leitor de PDF/foto indisponível.');
      var conta = A.pref.ia === 'conta' && window.claude && window.claude.use;
      return window.F34Leitor.ler(outros, { ocr: !conta, imagens: !!conta, maxPaginas: 40, progresso: prog }).then(function (r) {
        if (conta && r.escaneado && r.imagens.length) {
          return window.claude.use('sample').then(function (sample) { return window.F34Leitor.transcrever(sample, r.imagens, prog); })
            .then(function (t) { partes.push((r.texto ? r.texto + '\n' : '') + t); });
        }
        if (r.escaneado && !r.texto.trim()) throw new Error('Não consegui ler o texto do arquivo escaneado. Tente uma foto mais nítida ou cole o texto.');
        partes.push(r.texto);
      });
    }).then(function () { return partes.join('\n\n'); });
  }
  A.lerArquivosImportacao = function (files) { return lerArquivos(files, function () {}); };
  function linhasDe(texto) {
    return String(texto || '').replace(/\r/g, '').replace(/ /g, ' ').split('\n')
      .map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).filter(Boolean);
  }

  // ---------------------------------------------------------- modelos do procedimento
  function pecasDisponiveis() {
    var vistos = {}, out = [];
    A.passos().forEach(function (ps) {
      if (!ps.modelo) return;
      var base = ps.modelo.split('@')[0]; if (vistos[base]) return; vistos[base] = 1;
      var m = A.modelo(base), g = m.por ? (A.proc().grupos.filter(function (x) { return x.k === m.por; })[0] || {}) : null;
      out.push({ id: base.replace(A.proc().id + '-', ''), base: base, titulo: (ps.titulo || m.titulo).replace(/ – .*$/, ''), por: m.por, rotPor: g ? g.rot : '' });
    });
    return out;
  }
  /* Parágrafos (preenchidos) → marcação simples que a IA lê e devolve */
  function segTxt(p) {
    var todoNeg = p.s.length && p.s.every(function (s) { return s.b || !s.t.trim(); });
    return { todoNeg: todoNeg, t: p.s.map(function (s) { var t = s.t; if (s.hl) t = '==' + t + '=='; if (s.b && !todoNeg) t = '**' + t + '**'; return t; }).join('') };
  }
  function paraMarcacao(pars) {
    var out = [];
    for (var i = 0; i < pars.length; i++) {
      var p = pars[i], x = segTxt(p), txt = A.textoPar(p).trim();
      if (!p.s.length || !txt) { out.push('.'); continue; }
      if (/^_{10,}$/.test(txt) && pars[i + 1] && pars[i + 1].a === 'c') {
        var nome = segTxt(pars[i + 1]).t, fun = pars[i + 2] && pars[i + 2].a === 'c' && !segTxt(pars[i + 2]).todoNeg ? segTxt(pars[i + 2]).t : '';
        out.push('@ ' + nome + (fun ? ' | ' + fun : '')); i += fun ? 2 : 1; continue;
      }
      if (p.t) out.push('# ' + x.t);
      else if (p.a === 'c') out.push((x.todoNeg ? '## ' : '= ') + x.t);
      else if (p.a === 'r') out.push('-> ' + x.t);
      else if (p.a === 'l') out.push('< ' + (x.todoNeg ? '**' + x.t + '**' : x.t));
      else out.push((p.i ? '> ' : '| ') + (x.todoNeg ? '**' + x.t + '**' : x.t));
    }
    return out.join('\n');
  }
  /* Marcação devolvida pela IA → parágrafos da peça */
  var CAB = /^(?:[#=<>|-]+>?\s*)?\**\s*(POL[ÍI]CIA MILITAR DE MINAS GERAIS|\d+[ªº]?\s*REGI[ÃA]O DE POL[ÍI]CIA MILITAR|\S+ BATALH[ÃA]O DE POL[ÍI]CIA MILITAR)\s*\**$/i;
  A.marcacaoParaPars = function (txt) {
    var linhas = String(txt || '').replace(/\r/g, '').replace(/^\s*```[a-z]*\s*\n?/i, '').replace(/\n?\s*```\s*$/, '').split('\n');
    while (linhas.length && (!linhas[0].trim() || linhas[0].trim() === '.' || CAB.test(linhas[0].trim()))) linhas.shift();
    var pars = A.compilarModelo(linhas.join('\n')).filter(function (p) { return !p.bloco; }).map(function (p) {
      var s = p.s.map(function (x) { return { t: x[0], b: !!x[1], hl: !!x[2] }; });
      s.forEach(function (x) { if (/\[COMPLETAR[^\]]*\]/i.test(x.t)) x.hl = true; });
      return { a: p.a, i: !!p.i, t: !!p.t, s: s };
    });
    while (pars.length && !pars[pars.length - 1].s.length) pars.pop();
    pars.forEach(function (p, k) { p.id = 'p' + (k + 1); });
    return pars;
  };

  // ---------------------------------------------------------- comandos para a IA
  var REGRAS = 'Você é assistente de redação de peças de procedimentos administrativos e de Polícia Judiciária Militar da PMMG (NJD do 34º BPM), ' +
    'conforme o MAPPA (Res. Conj. 4.220/2012), o CEDM, o CPPM e o Manual de PJM. ' +
    'TAREFA: transpor o conteúdo do DOCUMENTO DO ENCARREGADO para o MODELO DA PEÇA, deixando-a no formato correto. REGRAS: ' +
    '(1) Siga a estrutura do modelo: título, referência, fórmula de abertura, fórmula de encerramento, fecho com local e data e blocos de assinatura. ' +
    '(2) Preencha as lacunas do modelo (trechos entre == == e "__________") com as informações do documento. ' +
    '(3) Transcreva INTEGRALMENTE o que foi declarado, perguntado e respondido, os quesitos e as respostas, as provas materiais e digitais e a análise: não resuma, não omita e NUNCA invente fatos, nomes, datas, horas, números ou artigos. ' +
    '(4) Revise a redação para a norma culta e a linguagem formal de um termo: corrija ortografia, acentuação, concordância, regência e pontuação; troque coloquialismos por equivalentes formais (ex.: "ele mesmo" → "ele próprio"; "conseguiu visualizar" → "visualizou"; "realiza postagens" → "publica postagens"; "divergente do" → "diferente do"); ' +
    'mantenha integralmente o sentido, todos os fatos, nomes, números, datas e horários. Em termos de declarações e depoimentos, use a terceira pessoa, refira-se a quem fala como "o declarante" (ou "o depoente"/"a testemunha", conforme a peça; nunca "o denunciante") e use o padrão "PERGUNTADO … RESPONDEU QUE …", com cada pergunta e a sua resposta juntas em um único parágrafo; ' +
    'quando a resposta tiver várias afirmações, encadeie-as com "; que …" (ex.: "RESPONDEU QUE ele próprio realiza denúncias via 190; que publica postagens…"). ' +
    '(4-A) Nomes próprios (pessoas, estabelecimentos, endereços): se o documento e os dados cadastrados divergirem, use a forma mais completa e correta (ex.: "Adega MP Royal Gold", não "Adega Royal Gold") e aponte a divergência nas observações. Nunca repita o posto: se o modelo já traz o posto antes do nome, não o acrescente depois. Marcadores entre colchetes (ex.: [INTERESSADOS_1], [ENCARREGADO_ASSINATURA], [CPF_DOC1]) são nomes e dados protegidos: copie-os exatamente como estão, sem acrescentar posto, "PM" ou qualquer palavra, e nunca troque um marcador por outro. ' +
    '(5) Nomes em letras normais (ex.: João da Silva), nunca tudo em maiúsculas; o posto de aspirante é "Asp a Of PM". ' +
    '(6) Se o modelo pedir algo que o documento não traz, escreva [COMPLETAR: o que falta]. Se o documento trouxer algo que o modelo não prevê (ex.: provas, observações), inclua em parágrafo próprio no lugar adequado. ' +
    '(7) Não escreva o cabeçalho institucional (POLÍCIA MILITAR DE MINAS GERAIS / Região / Unidade): ele é colocado automaticamente. ' +
    'FORMATO DA RESPOSTA: somente a peça, um parágrafo por linha, com esta marcação no início da linha: "# " título centralizado em negrito; "## " centralizado em negrito; ' +
    '"= " centralizado; "> " justificado com recuo de primeira linha (corpo do texto); "| " justificado sem recuo; "< " alinhado à esquerda; "-> " alinhado à direita; ' +
    '"." linha em branco; "@ NOME | FUNÇÃO" bloco de assinatura. Dentro do texto: **negrito** e ==trecho a conferir==. Nada de comentários antes da peça.';
  function dadosProc() {
    var d = A.resumoParaIA(); d.data_de_hoje = A.fmt.dataBR(new Date().toISOString().slice(0, 10)); return d;
  }
  function camposProc() {
    return A.proc().campos.filter(function (f) { return f.tipo !== 'select'; }).map(function (f) { return f.k + ' (' + f.rot + (f.tipo === 'date' ? ', AAAA-MM-DD' : f.tipo === 'time' ? ', HH:MM' : '') + ')'; }).join('; ');
  }
  var PESSOA_JSON = '{"nome":"","posto":"","num":"","unidade":"","cpf":"","rg":"","nascimento":"AAAA-MM-DD","filiacao":"","profissao":"","endereco":"","telefone":""}';
  function anon(t, mapa) { return A.pref.anonimizar ? A.anonimizar(t, mapa) : t; }
  function desanon(t, mapa) { return A.pref.anonimizar ? A.desanonimizar(t, mapa) : t; }

  function cmdSeparar(linhas, mapa) {
    var pecas = pecasDisponiveis();
    var sis = 'Você organiza documentos de procedimentos administrativos da PMMG. O DOCUMENTO tem as linhas numeradas como [n]. Identifique cada peça contida nele ' +
      '(termo de declarações, termo de depoimento de cada testemunha, quesitos, termo de juntada/provas, relatório, notificações, ofícios etc.) e diga a que MODELO do sistema ela corresponde e em que linhas está. ' +
      'Regras: use somente os ids da lista de modelos; para modelos "uma por pessoa", crie um segmento para cada pessoa ouvida e informe os dados dela que estiverem no documento ' +
      '(posto: um destes ou vazio se civil: ' + A.POSTOS.join(', ') + '); conteúdo que não corresponda a nenhum modelo vai com modelo "outro". Não invente dados. ' +
      'Em "dados", informe apenas campos do procedimento que estejam claramente no documento. Responda SOMENTE com JSON no formato ' +
      '{"segmentos":[{"de":1,"ate":20,"modelo":"id","pessoa":' + PESSOA_JSON + '}],"dados":{"campo":"valor"},"observacoes":""}.';
    var lista = pecas.map(function (p) { return '- ' + p.id + ': ' + p.titulo + (p.por ? ' (uma por pessoa: ' + p.rotPor.toLowerCase() + ')' : ''); }).join('\n');
    var corpo = 'PROCEDIMENTO: ' + A.proc().nome + ' (' + A.proc().sigla + ')\n\nMODELOS DO SISTEMA:\n' + lista + '\n- outro: conteúdo sem modelo correspondente\n\nCAMPOS DO PROCEDIMENTO (para "dados"): ' + camposProc() +
      '\n\nDOCUMENTO:\n' + linhas.map(function (l, i) { return '[' + (i + 1) + '] ' + l; }).join('\n');
    return { sistema: sis, usuario: anon(corpo, mapa), mapa: mapa, json: true };
  }
  function cmdFormatar(idPeca, trecho, mapa) {
    var m = A.modelo(idPeca);
    var corpo = 'PEÇA: ' + m.titulo + '\nPROCEDIMENTO E DADOS JÁ CADASTRADOS:\n' + JSON.stringify(dadosProc(), null, 1) +
      '\n\nMODELO DA PEÇA (já preenchido com os dados cadastrados):\n' + paraMarcacao(A.preencher(idPeca, true)) +
      '\n\nDOCUMENTO DO ENCARREGADO (conteúdo desta peça):\n' + trecho +
      '\n\nDepois da peça, se houver observações para o encarregado (o que faltou, divergências, dúvidas), escreva uma linha só com %%OBS%% e as observações.';
    return { sistema: REGRAS, usuario: anon(corpo, mapa), mapa: mapa, json: false };
  }
  function cmdTudo(texto, mapa) {
    var pecas = pecasDisponiveis();
    var modelos = pecas.map(function (p) {
      var id = p.base + (p.por ? '@999' : '');
      return '%%MODELO ' + p.id + ' – ' + p.titulo + (p.por ? ' (uma por pessoa: ' + p.rotPor.toLowerCase() + ')' : '') + '%%\n' + paraMarcacao(A.preencher(id, true));
    }).join('\n\n');
    var sis = REGRAS + ' O DOCUMENTO pode conter VÁRIAS peças: identifique cada uma e devolva todas, cada uma começando por uma linha ' +
      '"%%PECA id | nome da pessoa | posto | nº de polícia%%" (para peças que não são de uma pessoa: "%%PECA id%%"), usando os ids dos modelos abaixo. ' +
      'Conteúdo sem modelo correspondente: "%%PECA outro%%". No fim, opcionalmente, uma linha %%DADOS%% seguida de um JSON com campos do procedimento encontrados no documento ' +
      '(campos: ' + camposProc() + '), e uma linha %%OBS%% com observações para o encarregado.';
    var corpo = 'PROCEDIMENTO E DADOS JÁ CADASTRADOS:\n' + JSON.stringify(dadosProc(), null, 1) + '\n\nMODELOS:\n' + modelos + '\n\nDOCUMENTO DO ENCARREGADO:\n' + texto;
    return { sistema: sis, usuario: anon(corpo, mapa), mapa: mapa, json: false };
  }
  function separarObs(t) {
    var i = t.indexOf('%%OBS%%'); return i < 0 ? { peca: t, obs: '' } : { peca: t.slice(0, i), obs: t.slice(i + 7).trim() };
  }
  function lerJSON(t) {
    t = String(t || ''); var i = t.indexOf('{'), f = t.lastIndexOf('}');
    try { return JSON.parse(t.slice(i, f + 1)); } catch (e) { return null; }
  }

  // ---------------------------------------------------------- pessoas
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function chavePosto(x) {
    var k = String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\bPM\b|\bPMMG\b/g, '').replace(/[º°ª.]/g, '').replace(/(\d)\s*O\b/g, '$1');
    [[/SUB\s*TENENTE/g, 'SUBTEN'], [/TENENTE\s*CORONEL/g, 'TENCEL'], [/SARGENTO/g, 'SGT'], [/TENENTE/g, 'TEN'], [/CORONEL/g, 'CEL'], [/CAPITAO/g, 'CAP'],
      [/MAJOR/g, 'MAJ'], [/CABO/g, 'CB'], [/SOLDADO/g, 'SD']].forEach(function (r) { k = k.replace(r[0], r[1]); });
    return k.replace(/\s+/g, '');
  }
  function postoValido(p) {
    var n = chavePosto(p); if (!n) return '';
    if (/^ASP/.test(n)) return 'Asp a Of';
    return A.POSTOS.filter(function (x) { return chavePosto(x) === n; })[0] || '';
  }
  function acharPessoa(grupo, pes) {
    var lista = A.estado.grupos[grupo] || [], alvo = norm(pes && pes.nome);
    if (!alvo) return -1;
    for (var i = 0; i < lista.length; i++) {
      var n = norm(lista[i] && lista[i].nome); if (!n) continue;
      if (n === alvo || n.indexOf(alvo) >= 0 || alvo.indexOf(n) >= 0) return i;
      var a = alvo.split(' '), b = n.split(' ');
      if (a[0] === b[0] && a[a.length - 1] === b[b.length - 1]) return i;
    }
    return -1;
  }
  /* Garante a pessoa no grupo (sem sobrescrever o que já foi digitado) e devolve o índice */
  function garantirPessoa(grupo, pes) {
    var lista = A.estado.grupos[grupo] = A.estado.grupos[grupo] || [];
    var i = acharPessoa(grupo, pes);
    if (i < 0) { i = lista.findIndex(function (x) { return !x || !x.nome; }); if (i < 0) { lista.push({}); i = lista.length - 1; } lista[i] = lista[i] || {}; }
    var alvo = lista[i];
    Object.keys(pes || {}).forEach(function (k) {
      var v = String(pes[k] || '').trim(); if (!v || /^A{4}-MM-DD$/.test(v)) return;
      if (k === 'posto') v = postoValido(v);
      if (k === 'nascimento' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) { var m = v.match(/(\d{2})\/(\d{2})\/(\d{4})/); v = m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
      if (v && !alvo[k]) alvo[k] = v;
    });
    return i;
  }

  // ---------------------------------------------------------- tela
  function opcoesDestino(sel) {
    var h = '<option value="auto">Separar automaticamente (o documento tem várias peças)</option>', fAnt = '';
    A.passos().forEach(function (ps) {
      if (!ps.modelo) return;
      if (ps.faseTitulo !== fAnt) { h += (fAnt ? '</optgroup>' : '') + '<optgroup label="' + esc(ps.faseTitulo) + '">'; fAnt = ps.faseTitulo; }
      h += '<option value="' + esc(ps.modelo) + '"' + (ps.modelo === sel ? ' selected' : '') + '>' + esc(ps.titulo) + '</option>';
      var m = A.modelo(ps.modelo);
      if (m.por && /@0$/.test(ps.modelo)) {
        var g = A.proc().grupos.filter(function (x) { return x.k === m.por; })[0] || {};
        h += '<option value="' + esc(ps.modelo.split('@')[0]) + '@novo">' + esc(ps.titulo.replace(/ – .*$/, '')) + ' – novo(a) ' + esc((g.rot || 'pessoa').toLowerCase()) + '</option>';
      }
    });
    return h + (fAnt ? '</optgroup>' : '');
  }
  A.abrirImportar = function (destino) {
    if (!A.estado) { A.toast('Abra um procedimento primeiro.'); return; }
    if (!pecasDisponiveis().length) { A.toast('Este procedimento não tem peças-modelo no Bizu.'); return; }
    estado = null;
    A.abrirJanela('<h2>📥 Importar documento e formatar</h2>' +
      '<p class="muted">Envie o Word, PDF (inclusive escaneado) ou foto com o que você já escreveu: declarações, depoimentos, quesitos, provas materiais e digitais, relatório etc. ' +
      'A IA separa cada parte, encaixa no modelo certo do <b>' + esc(A.proc().sigla) + '</b> e o site devolve as peças formatadas (cabeçalho, título, texto justificado, assinaturas). ' +
      'O conteúdo é transposto sem inventar nada; o que faltar sai em <mark>amarelo</mark> como [COMPLETAR].</p>' +
      '<label>Arquivo(s): Word (.docx), PDF, foto ou .txt<input type="file" id="imp-arq" multiple accept=".docx,.odt,.pdf,.txt,.rtf,application/pdf,image/*,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label>' +
      '<label>ou cole o texto<textarea id="imp-txt" rows="7" placeholder="Cole aqui o texto (pode ter várias peças: termo do reclamante, depoimentos, quesitos, provas, relatório…)"></textarea></label>' +
      '<label>Colocar em<select id="imp-dest">' + opcoesDestino(destino) + '</select></label>' +
      '<label class="ia-linha-sel">IA: <span class="ia-sel-slot">' + A.htmlSeletorIA() + '</span></label>' +
      (A.pref.anonimizar ? '<p class="muted">🔒 Nomes já cadastrados no formulário são trocados por marcadores antes do envio. Nomes que só aparecem no documento vão como estão para a IA escolhida.</p>' : '') +
      '<div class="acoes-linha"><button class="btn" id="imp-ir">✨ Ler e formatar</button></div>' +
      '<div id="imp-colar" hidden><p class="muted">Modo copiar e colar: copie o comando, cole na IA, e traga a resposta inteira.</p>' +
      '<div class="acoes-linha"><button class="btn" id="imp-copiar">📋 Copiar comando</button><span class="ia-links" data-cls="btn sec mini"></span></div>' +
      '<textarea id="imp-resp" rows="6" placeholder="Cole aqui a resposta da IA"></textarea><div class="acoes-linha"><button class="btn" id="imp-processar">Processar resposta</button></div></div>' +
      '<div id="imp-prog"></div><div id="imp-res"></div>');
    A.atualizarSeletoresIA();
  };
  function prog(msg) { var el = $('#imp-prog'); if (el) el.innerHTML = msg ? '<p class="muted">⏳ ' + esc(msg) + '</p>' : ''; }

  function obterTexto() {
    var arqs = $('#imp-arq').files, colado = $('#imp-txt').value;
    if (!arqs.length) return Promise.resolve(colado);
    return lerArquivos(arqs, prog).then(function (t) { return (colado.trim() ? colado + '\n\n' : '') + t; });
  }
  function iniciar() {
    if (A.pref.ia === 'off') { A.toast('Escolha uma IA no seletor acima (o Gemini grátis funciona sem chave).', 6000); return; }
    var b = $('#imp-ir'); b.disabled = true;
    $('#imp-res').innerHTML = '';
    obterTexto().then(function (texto) {
      var linhas = linhasDe(texto);
      if (linhas.join(' ').length < 30) throw new Error('Envie um arquivo ou cole o texto das peças.');
      var dest = $('#imp-dest').value, mapa = A.pref.anonimizar ? A.mapaAnonimizacao() : [];
      estado = { linhas: linhas, texto: linhas.join('\n'), dest: dest, mapa: mapa, resultados: [], dados: {}, obs: '' };
      if (A.pref.ia === 'copiar') {
        estado.cmd = dest === 'auto' ? cmdTudo(estado.texto, mapa) : cmdFormatar(alvoReal(dest, null).id, estado.texto, mapa);
        $('#imp-colar').hidden = false; prog(''); A.atualizarSeletoresIA();
        A.toast('Comando pronto: clique em "Copiar comando".', 5000); return;
      }
      return dest === 'auto' ? automatico() : umaPeca(dest, estado.texto, null).then(function (r) { estado.resultados.push(r); });
    }).then(function () { if (estado && estado.resultados.length) mostrar(); })
      .catch(function (e) { prog(''); A.toast(e.message || String(e), 8000); })
      .then(function () { b.disabled = false; });
  }
  /* Resolve o destino (base@i, base@novo ou base) para o id da peça; a pessoa é definida só na aplicação */
  function alvoReal(dest, pessoa) {
    var base = dest.split('@')[0], suf = dest.split('@')[1], m = A.modelo(base);
    if (!m.por) return { id: base, base: base };
    if (suf === 'novo' || suf == null) {
      var i = pessoa ? acharPessoa(m.por, pessoa) : -1;
      return { id: base + '@' + (i >= 0 ? i : 999), base: base, novo: i < 0, idx: i };
    }
    return { id: dest, base: base, idx: +suf };
  }
  function umaPeca(dest, trecho, pessoa) {
    var alvo = alvoReal(dest, pessoa), m = A.modelo(alvo.base);
    prog('Formatando: ' + m.titulo + (pessoa && pessoa.nome ? ' – ' + pessoa.nome : '') + '…');
    var cmd = cmdFormatar(alvo.id, trecho, estado.mapa);
    return A.chamarIA(cmd).then(function (t) {
      var r = separarObs(desanon(t, estado.mapa));
      return { dest: dest, alvo: alvo, pessoa: pessoa, pars: A.marcacaoParaPars(r.peca), obs: r.obs, titulo: m.titulo };
    });
  }
  function automatico() {
    prog('Separando as peças do documento…');
    return A.chamarIA(cmdSeparar(estado.linhas, estado.mapa)).then(function (t) {
      var j = lerJSON(desanon(t, estado.mapa));
      if (!j || !Array.isArray(j.segmentos) || !j.segmentos.length) throw new Error('A IA não conseguiu separar as peças. Escolha a peça em "Colocar em" e envie uma de cada vez.');
      estado.dados = j.dados || {}; estado.obs = j.observacoes || '';
      var pecas = pecasDisponiveis(), seq = Promise.resolve();
      j.segmentos.forEach(function (sg) {
        var de = Math.max(1, +sg.de || 1), ate = Math.min(estado.linhas.length, +sg.ate || de), trecho = estado.linhas.slice(de - 1, ate).join('\n');
        var pc = pecas.filter(function (p) { return p.id === sg.modelo || p.base === sg.modelo; })[0];
        if (!pc) { estado.resultados.push({ outro: true, trecho: trecho, titulo: 'Sem modelo correspondente (linhas ' + de + ' a ' + ate + ')' }); return; }
        var pes = pc.por && sg.pessoa && sg.pessoa.nome ? sg.pessoa : null;
        seq = seq.then(function () {
          return umaPeca(pc.base + (pc.por ? '@novo' : ''), trecho, pes).then(function (r) { estado.resultados.push(r); },
            function (e) { estado.resultados.push({ erro: e.message, titulo: pc.titulo + (pes ? ' – ' + pes.nome : ''), trecho: trecho }); });
        });
      });
      return seq;
    });
  }
  /* Resposta do modo copiar e colar */
  function processarColado() {
    var t = $('#imp-resp').value; if (!t.trim()) { A.toast('Cole a resposta da IA.'); return; }
    t = desanon(t, estado.mapa); estado.resultados = [];
    if (estado.dest !== 'auto') {
      var r = separarObs(t), alvo = alvoReal(estado.dest, null);
      estado.resultados.push({ dest: estado.dest, alvo: alvo, pars: A.marcacaoParaPars(r.peca), obs: r.obs, titulo: A.modelo(alvo.base).titulo });
      mostrar(); return;
    }
    var iD = t.indexOf('%%DADOS%%'), iO = t.indexOf('%%OBS%%'), fim = [iD, iO].filter(function (x) { return x >= 0; });
    var corpo = fim.length ? t.slice(0, Math.min.apply(null, fim)) : t;
    if (iD >= 0) estado.dados = lerJSON(t.slice(iD, iO > iD ? iO : undefined)) || {};
    if (iO >= 0) estado.obs = t.slice(iO + 7, iD > iO ? iD : undefined).trim();
    var pecas = pecasDisponiveis(), partes = corpo.split(/^\s*%%PECA\s+/m).slice(1);
    if (!partes.length) { A.toast('Não encontrei as marcas %%PECA na resposta. Cole a resposta inteira da IA.', 7000); return; }
    partes.forEach(function (p) {
      var nl = p.indexOf('\n'), cab = p.slice(0, nl).replace(/%%\s*$/, ''), txt = p.slice(nl + 1), cs = cab.split('|').map(function (x) { return x.trim(); });
      var pc = pecas.filter(function (x) { return x.id === cs[0] || x.base === cs[0]; })[0];
      if (!pc) { estado.resultados.push({ outro: true, trecho: txt.trim(), titulo: 'Sem modelo correspondente' }); return; }
      var pes = pc.por && cs[1] ? { nome: cs[1], posto: cs[2] || '', num: cs[3] || '' } : null;
      var dest = pc.base + (pc.por ? '@novo' : '');
      estado.resultados.push({ dest: dest, alvo: alvoReal(dest, pes), pessoa: pes, pars: A.marcacaoParaPars(txt), titulo: pc.titulo });
    });
    mostrar();
  }

  function htmlPars(pars) {
    return pars.map(function (p) {
      var txt = A.textoPar(p), cls = [p.a, p.i ? 'ind' : '', /^_{10,}$/.test(txt.trim()) ? 'ass' : ''].join(' ');
      return '<p class="' + cls + '">' + p.s.map(function (s) { var t = esc(s.t); if (s.b) t = '<b>' + t + '</b>'; return s.hl ? '<mark>' + t + '</mark>' : t; }).join('') + '</p>';
    }).join('');
  }
  function mostrar() {
    prog('');
    var rs = estado.resultados, p = A.proc(), h = '<h3>Resultado</h3>';
    if (estado.obs) h += '<p class="val atencao">📝 ' + esc(estado.obs) + '</p>';
    h += rs.map(function (r, k) {
      if (r.outro || r.erro) return '<div class="val atencao">⚠️ <span><b>' + esc(r.titulo) + '</b>' + (r.erro ? ': ' + esc(r.erro) : '') + '<br><small>' + esc(String(r.trecho || '').slice(0, 300)) + (String(r.trecho || '').length > 300 ? '…' : '') + '</small></span></div>';
      var quem = r.pessoa && r.pessoa.nome ? ' – ' + A.fmt.nome(r.pessoa.nome) + (r.alvo.novo ? ' <small>(será cadastrado(a))</small>' : '') : '';
      var falta = r.pars.filter(function (x) { return x.s.some(function (s) { return s.hl; }); }).length;
      var truncou = !r.pars.some(function (x) { return /^_{10,}$/.test(A.textoPar(x).trim()); }) && /@ /.test(paraMarcacao(A.preencher(r.alvo.id, true)));
      return '<div class="imp-linha"><label class="chk imp-marca" title="Incluir esta peça"><input type="checkbox" checked data-imp="' + k + '" aria-label="Incluir ' + esc(r.titulo) + '"></label><details class="imp-item"><summary><b>' + esc(r.titulo) + '</b>' + quem +
        ' <small class="muted">· ' + r.pars.length + ' parágrafos' + (falta ? ' · ' + falta + ' a conferir' : '') + '</small>' + (truncou ? ' <small class="val-inl">⚠️ sem assinatura: a resposta pode ter sido cortada</small>' : '') + '</summary>' +
        (r.obs ? '<p class="muted">📝 ' + esc(r.obs) + '</p>' : '') + '<div class="folha imp-folha">' + htmlPars(r.pars) + '</div></details></div>';
    }).join('');
    var ds = Object.keys(estado.dados || {}).filter(function (k) { return estado.dados[k] && p.campos.some(function (f) { return f.k === k; }); });
    if (ds.length) h += '<h3>Dados encontrados para o formulário</h3>' + ds.map(function (k) {
      var f = p.campos.filter(function (x) { return x.k === k; })[0], atual = A.estado.dados[k];
      return '<label class="chk"><input type="checkbox" data-imp-dado="' + esc(k) + '"' + (atual ? '' : ' checked') + '> <span><b>' + esc(f.rot) + ':</b> ' + esc(String(estado.dados[k]).slice(0, 400)) + (atual ? ' <small class="muted">(já preenchido; marque para substituir)</small>' : '') + '</span></label>';
    }).join('');
    var ok = rs.filter(function (r) { return r.pars; }).length;
    h += ok ? '<div class="acoes-linha"><button class="btn" id="imp-aplicar">✔ Colocar nas peças e abrir a prévia</button></div><p class="muted">Se a peça já tinha texto, a versão anterior fica guardada: use "↶ Desfazer" na prévia.</p>' : '';
    $('#imp-res').innerHTML = h;
  }
  function aplicar() {
    var abrir = null, n = 0;
    $$('[data-imp-dado]').forEach(function (c) { if (c.checked) A.estado.dados[c.dataset.impDado] = String(estado.dados[c.dataset.impDado]); });
    $$('[data-imp]').forEach(function (c) {
      if (!c.checked) return;
      var r = estado.resultados[+c.dataset.imp]; if (!r || !r.pars) return;
      var id = r.alvo.id, m = A.modelo(r.alvo.base);
      if (m.por && (r.alvo.novo || /@999$/.test(id))) {
        var i = r.pessoa && r.pessoa.nome ? garantirPessoa(m.por, r.pessoa) : (function () { var l = A.estado.grupos[m.por] = A.estado.grupos[m.por] || []; var j = l.findIndex(function (x) { return !x || !x.nome; }); if (j < 0) { l.push({}); j = l.length - 1; } return j; })();
        id = r.alvo.base + '@' + i;
      } else if (m.por && r.pessoa && r.pessoa.nome) garantirPessoa(m.por, r.pessoa);
      A.salvarPeca(id, r.pars, 'importação');
      var ps = A.passos().filter(function (x) { return x.modelo === id; })[0];
      if (ps && ps.opcional) A.estado.feitos[ps.id] = A.estado.feitos[ps.id] || false;
      abrir = abrir || id; n++;
    });
    if (!n) { A.toast('Marque ao menos uma peça.'); return; }
    A.salvar(); A.fecharJanela(); A.preencherForm && A.preencherForm(); A.atualizarTudo && A.atualizarTudo();
    A.toast(n + ' peça(s) formatada(s). Confira os trechos em amarelo e baixe em Word.', 6000);
    if (A.abrirPrevia) A.abrirPrevia(abrir);
  }


  // ======================================================= Concluir com a IA
  /* O encarregado envia o material (documentos, PDFs, fotos, vídeos) e/ou usa as peças já prontas; a IA sugere o desfecho
     entre as opções do próprio procedimento; ele confirma (ou troca), escreve pontos de atenção se quiser, e a IA redige o
     relatório e as demais peças finais nos modelos do Bizu, sem inventar fatos. */
  var FORMATO = REGRAS.slice(REGRAS.indexOf('FORMATO DA RESPOSTA'));
  /* Base jurídica e doutrinária conferida: a IA só pode citar o que está aqui (ou o que constar dos próprios autos). */
  var BASE_JUR = [
    'CF/88: art. 5º, LIV e LV (devido processo legal, contraditório e ampla defesa); art. 5º, LVII (presunção de inocência); art. 37, caput (legalidade, impessoalidade, moralidade, publicidade e eficiência); art. 144, § 5º (às polícias militares cabem a polícia ostensiva e a preservação da ordem pública).',
    'Lei nº 13.060/2014: disciplina o uso dos instrumentos de menor potencial ofensivo pelos agentes de segurança pública; seu art. 2º exige a observância dos princípios da legalidade, necessidade, razoabilidade e proporcionalidade.',
    'Portaria Interministerial nº 4.226/2010 (MJ/SDH): diretrizes sobre o uso da força pelos agentes de segurança pública, orientadas pelos princípios da legalidade, necessidade, proporcionalidade, moderação e conveniência.',
    'CPPM, art. 234: o emprego de força só é permitido quando indispensável, no caso de desobediência, resistência ou tentativa de fuga.',
    'CPM, art. 42, e CP, art. 23: não há crime quando o agente pratica o fato em estado de necessidade, em legítima defesa, em estrito cumprimento do dever legal ou no exercício regular de direito.',
    'MAPPA (Res. Conj. nº 4.220/2012): art. 6º (causas de justificação) e art. 7º (causas de absolvição), como fundamentos de arquivamento.',
    'Decreto-Lei nº 3.688/1941 (LCP), art. 42: perturbação do trabalho ou do sossego alheios (gritaria, algazarra, abuso de instrumentos sonoros etc.).',
    'CTB (Lei nº 9.503/1997), art. 175: utilizar-se de veículo para demonstrar ou exibir manobra perigosa em via pública.',
    'CP, art. 330 (desobediência) e art. 331 (desacato).',
    'Lei nº 13.869/2019 (abuso de autoridade): art. 1º, § 1º – as condutas só constituem crime quando praticadas com a finalidade específica de prejudicar outrem ou beneficiar a si mesmo ou a terceiro, ou por mero capricho ou satisfação pessoal.',
    'CTN, art. 78: conceito legal de poder de polícia.',
    'DPSSP nº 3.01.01/2019-CG (diretriz da PMMG citada nos autos): referir apenas pelo nome, sem atribuir-lhe conteúdo que não conste dos autos.',
    'CPM (Decreto-Lei nº 1.001/1969): art. 9º, inciso II, alínea "c" (crime militar praticado por militar em serviço ou atuando em razão da função, ainda que fora do lugar sujeito à administração militar, contra civil); art. 42, inciso II (não há crime quando o agente pratica o fato em legítima defesa); art. 44 (entende-se em legítima defesa quem, usando moderadamente dos meios necessários, repele injusta agressão, atual ou iminente, a direito seu ou de outrem); art. 209 (lesão corporal: ofender a integridade corporal ou a saúde de outrem).',
    'CPPM: art. 16-A (investigado por fato relacionado ao uso da força letal no exercício profissional é notificado da instauração e pode constituir defensor em 48 horas; não o fazendo, a Instituição indica, preferencialmente, a Defensoria Pública – §§ 2º e 3º); art. 22 (relatório do IPM); art. 439, alínea "a" (fundamento citado para o arquivamento de alegação cuja existência não foi provada).',
    'CPPM, art. 439 (causas de absolvição, usadas também como fundamento do arquivamento de RIP): a) estar provada a inexistência do fato, ou não haver prova da sua existência; b) não constituir o fato infração penal; c) não existir prova de ter o acusado concorrido para a infração penal; d) existir circunstância que exclua a ilicitude do fato ou a culpabilidade ou imputabilidade do agente; e) não existir prova suficiente para a condenação; f) estar extinta a punibilidade.',
    'MAPPA, art. 6º (causas de justificação): I – motivo de força maior ou caso fortuito, plenamente comprovado; II – evitar mal maior, dano ao serviço ou à ordem pública; III – fato cometido: a) em ação meritória; b) em estado de necessidade; c) em legítima defesa própria ou de outrem; d) em obediência a ordem superior não manifestamente ilegal; e) no estrito cumprimento do dever legal; f) sob coação irresistível. MAPPA, art. 7º (causas de absolvição): I – provada a inexistência do fato ou não haver prova da sua existência; II – não constituir o fato transgressão disciplinar; III – não existir prova de ter o acusado concorrido para a transgressão; IV – estar provado que não concorreu; V – circunstância que exclua a ilicitude, a culpabilidade ou a imputabilidade; VI – não existir prova suficiente para o enquadramento disciplinar; VII – extinta a punibilidade.',
    'JURISPRUDÊNCIA (citada em relatórios de RIP aceitos): STF, Inq 3847 AgR, Rel. Min. Dias Toffoli, Primeira Turma, julgado em 07/04/2015 – sem elementos indiciários mínimos de autoria e materialidade, não há justa causa para instaurar procedimento investigativo.',
    'ORIENTAÇÕES DA CORREGEDORIA E DA JUSTIÇA MILITAR: interrogatório do imputado, como regra, ao final da instrução, antes da vista para defesa final, com justificativa no relatório (Ofício Circular nº 1067.1.1/2023-CPM; CPP art. 400 aplicado ao IPM, STF HC 127.900); invocado o silêncio total, o termo de interrogatório é encerrado de imediato, sem prosseguir com perguntas, e no silêncio parcial só se consignam as perguntas da defesa (Ofício Circular nº 671.1.1/2023-CPM; Lei 13.869/19, art. 15, parágrafo único, I); crianças e adolescentes vítimas ou testemunhas de violência não devem ser ouvidos, buscando-se outros meios de prova, e no IPM, sendo imprescindível, por depoimento especial mediante representação ao juízo (Lei 13.431/17, arts. 11 e 12; Ofício Circular nº 945.1.1/2023-CPM); reconhecimento de pessoas é ato irrepetível, preferencialmente por alinhamento presencial, com entrevista prévia, instruções, registro da resposta e do grau de convencimento (CPP art. 226); declaração de ação legítima: EMEMG (Lei 5.301/69), art. 203, § 4º, regulamentado pela Resolução Conjunta nº 4.338/2014; RIP que apure fato que, em tese, configure crime deve ter instauração e encerramento comunicados ao juízo militar, com prorrogações autorizadas judicialmente e arquivamento submetido ao controle judicial (STF, ADIs 2.943, 3.309 e 3.318, julgadas em 02/05/2024; Ofício da 5ª AJME/TJMMG de 02/12/2026).',
    'MÉTODOS DE ANÁLISE: conceito analítico tripartido de crime (fato típico – conduta, resultado, nexo causal e tipicidade; ilicitude; culpabilidade – imputabilidade, potencial consciência da ilicitude e exigibilidade de conduta diversa); Heptâmetro de Quintiliano (quis, quid, ubi, quibus auxiliis, cur, quomodo, quando) para sistematizar as circunstâncias.',
    'DOUTRINA (cite apenas o conceito e o autor/obra, sem número de página): atributos do ato administrativo – presunção de legitimidade e veracidade, imperatividade e autoexecutoriedade (Hely Lopes Meirelles, Direito Administrativo Brasileiro; Maria Sylvia Zanella Di Pietro, Direito Administrativo); poder de polícia limitado pela proporcionalidade e pela razoabilidade (Celso Antônio Bandeira de Mello, Curso de Direito Administrativo); uso diferenciado (progressivo) da força – a resposta do agente deve ser proporcional ao nível de resistência ou ameaça encontrado; busca da verdade real e livre convencimento motivado; a dúvida razoável favorece o investigado (in dubio pro reo).'
  ].join('\n- ');
  var REGRAS_FINAL = [
    'PAPEL: você é um encarregado de procedimentos experiente e redator jurídico da PMMG (NJD do 34º BPM), especialista no MAPPA (Res. Conj. nº 4.220/2012), no CEDM, no CPPM, no CPM e no Manual de PJM. Seus relatórios são técnicos, bem fundamentados e passam sem retoques pela revisão do NJD e da Corregedoria.',
    'TAREFA: redigir a PEÇA indicada com base EXCLUSIVAMENTE nos AUTOS, chegando ao DESFECHO escolhido pelo encarregado. Para relatório e solução, aplique o MÉTODO completo; para ofício de remessa, notificação ou outra peça curta, seja sucinto e siga o modelo.',
    'MÉTODO (faça mentalmente, antes de escrever): (a) inventarie TODOS os documentos da lista, um a um, e o que cada um prova; (b) monte a linha do tempo dos fatos; (c) identifique cada ponto controvertido, isto é, cada alegação da denúncia ou do reclamante; (d) para cada ponto, reúna as provas que confirmam e as que contrariam; (e) valore as provas (coerência, imparcialidade da fonte, documentos oficiais, imagens, ausência de prova, recusa de testemunhas); (f) faça o enquadramento jurídico (subsunção do fato à norma); (g) conclua de forma lógica, coerente com a análise e com o desfecho escolhido.',
    'ESTRUTURA: mantenha os itens, títulos, fórmulas, fecho e assinaturas do MODELO e preencha as lacunas (== ==, "__________"). Nos itens de provas, uma síntese objetiva por documento (declarações, depoimentos, respostas a quesitos, certidões, REDS, escalas, ERF, mídias, fotos), citando onde está ("fls. ____" se a folha não for informada). Na ANÁLISE, subdivida por ponto controvertido (7.1, 7.2…), cada um com: alegação → provas → valoração → fundamento jurídico → conclusão parcial.',
    'FUNDAMENTAÇÃO JURÍDICA: fundamente com as normas e a doutrina da BASE JURÍDICA abaixo (e com as normas citadas nos próprios autos), explicando COMO a norma se aplica ao fato, sem apenas listar artigos. NUNCA cite jurisprudência, súmula, julgado, número de processo, autor, obra ou página que não esteja na base ou nos autos. Respeite as ORIENTAÇÕES DOS MODELOS: elas prevalecem (ex.: no RIP não se emite parecer, não se sugere PCD/SAD/IPM e não se citam artigos do CEDM; havendo indícios, a conclusão é apenas a remessa à autoridade delegante).',
    'VÍDEOS E FOTOS: use apenas a descrição das imagens que consta dos autos, com as marcações de tempo (ex.: "aos 0min32s das imagens juntadas, verifica-se…"); registre o que as imagens mostram e o que NÃO mostram; se o vídeo for parcial, editado ou fornecido por uma das partes, registre essa limitação probatória.',
    'PROVAS E AUSÊNCIA DE PROVAS: valore expressamente a ausência de prova (ex.: inexistência de boletim de ocorrência, de exame de corpo de delito ou de imagens da agressão alegada) e a recusa de testemunhas contatadas (citando a certidão, com data e hora). Leia TODOS os documentos antes de afirmar que algo não consta dos autos.',
    'REDAÇÃO: norma culta, linguagem técnica, impessoal e objetiva ("verifica-se", "constata-se", "depreende-se"); parágrafos de até 6 linhas, com conectivos claros; sem adjetivos desnecessários, sem juízo de valor sobre pessoas, sem opinião pessoal. Datas dd/mm/aaaa e horas 00h00min. Na primeira menção, nome completo com posto ou qualificação; depois, posto e sobrenome. Leis citadas como "art. 234 do CPPM", "Lei nº 13.060/2014". Nomes em letras normais; posto de aspirante "Asp a Of PM". Marcadores entre colchetes (ex.: [INTERESSADOS_1]) copiados exatamente como estão.',
    'LIMITES: use somente fatos dos autos; NUNCA invente fatos, nomes, datas, horários, números, folhas ou provas. O que faltar: [COMPLETAR: o que falta]. Se as provas não sustentarem bem o desfecho escolhido, redija conforme o escolhido, mas aponte as fragilidades nas observações. Se houver PONTOS DE ATENÇÃO do encarregado, trate cada um expressamente na análise. Não escreva o cabeçalho institucional (é colocado automaticamente).',
    'ESTILO DO NJD DO 34º BPM (aprendido de relatórios aceitos sem retoque; aplique em todos os procedimentos, adaptando os títulos ao modelo): (1) abra com as INFORMAÇÕES GERAIS objetivas (portaria, investigados com número, posto, nome, unidade e artigo, ofendido, fato, local/data/em serviço, testemunhas ouvidas e demais provas, cada uma com as folhas); (2) declare o OBJETIVO da apuração e no que ela se concentrou, distinguindo expressamente fatos registrados no REDS, conclusões periciais e inferências; (3) SÍNTESE CIRCUNSTANCIADA em ordem cronológica, atribuindo a fonte ("Segundo o registro policial…", "O histórico registra que…"), seguida da síntese, em discurso indireto, do relato de cada ouvido ("A testemunha 2º Sgt PM Fulano (fls. 30 a 31) relatou que…"), dizendo se a prova testemunhal corrobora ou diverge da versão dos investigados; (4) DILIGÊNCIAS E RESULTADOS numerados (3.1, 3.2…), um por documento, cada um dizendo o que o documento demonstra e o que NÃO demonstra (ex.: o laudo comprova a materialidade, mas não determina a autoria individual de cada ferimento); (5) registros policiais do ofendido só como dado documental, com a ressalva de que não equivalem a condenação nem justificam, por si, o emprego da força; antecedentes, ERF e escala dos investigados também como itens numerados; (6) no IPM, HEPTÂMETRO DE QUINTILIANO como último item das diligências e PARECER com enquadramento jurídico inicial e análise tripartida (I – fato típico: conduta, resultado, nexo, tipicidade; II – ilicitude, enfrentando cada requisito da excludente; III – culpabilidade), fechando com a conclusão em negrito; (7) SOLUÇÃO iniciada por "Diante do exposto, considerando os elementos informativos reunidos e a análise técnico-jurídica desenvolvida, este encarregado opina:", em itens numerados (indiciamento ou não indiciamento com o fundamento legal; reconhecimentos; arquivamento de alegação não comprovada; transgressão disciplinar residual, ressalvada a competência da autoridade julgadora; remessa à autoridade competente); (8) termine com DESPACHO FINAL encaminhando os autos à autoridade delegante, "para os fins de direito"; (9) tom prudente e técnico: "em tese", "não há, nos documentos examinados, elemento concreto que indique…", "sem prejuízo da apreciação definitiva pela autoridade militar competente"; nunca afirme mais do que a prova permite.',
    'ESTILO DO RELATÓRIO DE RIP (aprendido de relatórios de RIP aceitos): itens 1 a 8 do modelo do MAPPA (1. Encarregado, com 1.1 identificação e 1.2 autoridade delegante; 2. Objeto; 3. Denunciante/reclamante, com qualificação e síntese da reclamação; 4. Militar investigado; 5. Provas documentais numeradas, cada uma com "(fls. ____)"; 6. Provas testemunhais, com dia, hora e local; 7. Análise das provas, dividida em subtítulos – dos fatos, da esfera penal, da esfera disciplinar – confrontando cada prova com a versão do reclamante; 8. Conclusão). Na conclusão de arquivamento, comece com "Restou apurado que…" (uma ou duas frases) e use a fórmula: "Inexistindo indícios, em tese, de crime militar, transgressão disciplinar, crime comum e/ou atos de improbidade, concluo pelo arquivamento dos autos, nos termos do art. 439, alínea "x", do CPPM (Decreto-Lei n. 1.002/1969) — "texto da alínea" —, c/c o art. 6º ou 7º, inciso, do MAPPA (Resolução Conjunta n. 4.220/2012)." Correspondência: fato inexistente – 439 "a" c/c 7º, I; fato atípico – 439 "b" c/c 7º, II; sem prova de autoria – 439 "c" c/c 7º, III; legítima defesa, estrito cumprimento do dever legal ou estado de necessidade – 439 "d" c/c 6º, III, "c", "e" ou "b"; prova insuficiente (ex.: reclamante notificado não compareceu, laudo sem lesões) – 439 "e" c/c 7º, VI. Havendo indícios, a conclusão é SOMENTE "remeto os autos à autoridade delegante para os fins de direito", sem parecer.',
    'REVISÃO FINAL (antes de responder): todos os documentos foram considerados? Cada alegação foi enfrentada? A conclusão decorre da análise e corresponde ao desfecho? Há algum fato, norma ou autor que não esteja nos autos ou na base? Se houver, retire.'
  ].join('\n');
  /* Compilação de jurisprudência e doutrina usada em soluções aceitas (RIP/IPM/LI): os temas que combinam com o caso vão para a IA. */
  var JURIS = null, jurisTxt = '';
  A.carregarJuris = function () { if (JURIS) return Promise.resolve(JURIS); return fetch('jurisprudencia.json').then(function (r) { return r.json(); }).then(function (j) { return (JURIS = j); }).catch(function () { return (JURIS = { temas: [] }); }); };
  function normJ(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  A.escolherJuris = function (texto, n) {
    if (!JURIS) return [];
    var q = normJ(texto), freq = {}, rad = function (w) { return w.slice(0, 6); };
    var GEN = {}; ['hipote', 'milita', 'polici', 'pessoa', 'qualqu', 'crime', 'crimes', 'direit', 'princi', 'caract', 'config', 'instau', 'proced', 'elemen', 'necess', 'aplica', 'codigo', 'penal'].forEach(function (g) { GEN[g] = 1; });
    (q.match(/[a-z0-9]{5,}/g) || []).forEach(function (w) { w = rad(w); freq[w] = (freq[w] || 0) + 1; });
    return JURIS.temas.map(function (t) {
      var tit = normJ(t.titulo), sc = 0, vistos = {};
      (tit.match(/[a-z0-9]{5,}/g) || []).forEach(function (w) { w = rad(w); if (!GEN[w] && !vistos[w] && freq[w]) { vistos[w] = 1; sc += 4 + Math.min(freq[w], 4); } });
      (tit.match(/art\. ?\d+(-a)?/g) || []).forEach(function (a) { if (q.indexOf(a.replace(' ', '')) >= 0 || q.indexOf(a) >= 0) sc += 8; });
      return { t: t, s: sc };
    }).filter(function (x) { return x.s >= 5; }).sort(function (a, b) { return b.s - a.s; }).slice(0, n || 4).map(function (x) { return x.t; });
  };
  /* Trechos das normas da Doutrina Operacional que fundamentam o que aparece nos autos (bastão, agentes químicos, algemas, disparo, abordagem…) */
  A.ultimosTrechosDoutrina = [];
  function trechosDoutrina(texto) {
    if (!window.F34 || !F34.base34) return Promise.resolve('');
    var espera = new Promise(function (ok) { setTimeout(function () { ok(null); }, 25000); });
    return Promise.race([F34.base34().then(function (B) { return B.trechosDoCaso(texto, { limite: 10 }).then(function (r) { A.ultimosTrechosDoutrina = r.itens; return B.textoParaIA(r.itens, 800); }); }), espera])
      .then(function (t) { return t || ''; }, function () { return ''; });
  }
  function prepararJuris(texto) {
    return Promise.all([A.carregarJuris(), trechosDoutrina(texto)]).then(function (r) {
      var ts = A.escolherJuris(texto, 4);
      jurisTxt = (ts.length ? '\nJURISPRUDÊNCIA E DOUTRINA DO NJD (compilação usada em soluções de RIP/IPM/LI aceitas; use só o que se aplicar ao caso e cite exatamente como está, sem inventar outros julgados):\n' +
        ts.map(function (t) { return '### ' + t.titulo + '\n' + t.t.slice(0, 3200); }).join('\n\n') : '') + (r[1] || '');
    });
  }
  function regrasFinal() {
    var prof = !$('#cc-prof') || $('#cc-prof').checked;
    return REGRAS_FINAL + jurisTxt + '\n' + (prof ? 'NÍVEL: fundamentação APROFUNDADA – desenvolva a análise de cada ponto com base legal e doutrinária.\nBASE JURÍDICA:\n- ' + BASE_JUR : 'NÍVEL: fundamentação OBJETIVA – análise direta, citando a base legal essencial.\nBASE JURÍDICA:\n- ' + BASE_JUR) + '\n' + FORMATO;
  }
  var conc = null;   // material já lido: { chave, docs, desc, avisos }

  var DESF_EXTRA = { ipd: ['consumada a deserção (ausência por mais de oito dias – CPM art. 187), com remessa à Justiça Militar Estadual', 'não consumada a deserção: o militar apresentou-se ou foi capturado antes de completar oito dias de ausência'] };
  function campoDesfecho() {
    var c = (A.proc().campos || []).filter(function (f) { return (f.k === 'conclusao' || f.k === 'responsavel') && f.tipo === 'select' && f.op; })[0];
    if (c) return c;
    var ex = DESF_EXTRA[A.proc().id]; return ex ? { k: 'conclusao', op: [''].concat(ex) } : null;
  }
  function pecasFinais() {
    var fs = A.proc().fases || [], ult = fs[fs.length - 1];
    return ult ? A.passos().filter(function (ps) { return ps.fase === ult.id && ps.modelo; }) : [];
  }
  function textoPecasProntas() {
    var out = [];
    A.passos().forEach(function (ps) {
      var pc = ps.modelo && A.estado.pecas[ps.modelo];
      if (pc && pc.paragrafos && pc.paragrafos.length) out.push('=== ' + ps.titulo + ' ===\n' + pc.paragrafos.map(A.textoPar).join('\n'));
    });
    (A.certidoesDoProc ? A.certidoesDoProc() : []).forEach(function (c) { out.push('=== ' + c.titulo + ' ===\n' + c.pars.map(A.textoPar).join('\n')); });
    return out.join('\n\n');
  }
  function mmss(t) { t = Math.round(t); return Math.floor(t / 60) + 'min' + String(t % 60).padStart(2, '0') + 's'; }
  function reduzir(fonte, w, h, max) {
    return new Promise(function (ok) {
      var s = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext('2d').drawImage(fonte, 0, 0, c.width, c.height);
      c.toBlob(function (b) { ok(b); }, 'image/jpeg', 0.78);
    });
  }
  function foto(f) {
    return (window.createImageBitmap ? createImageBitmap(f) : Promise.reject())
      .then(function (bm) { return reduzir(bm, bm.width, bm.height, 1400); })
      .then(function (b) { return [{ blob: b, rot: f.name }]; }, function () { return []; });
  }
  /* Tira quadros espaçados do vídeo (o próprio navegador decodifica; vídeos HEVC/.mov de iPhone podem não abrir no Windows) */
  function quadrosVideo(f) {
    return new Promise(function (ok) {
      var v = document.createElement('video'), url = URL.createObjectURL(f), out = [], fim = false;
      function acabar(erro) { if (fim) return; fim = true; URL.revokeObjectURL(url); ok({ quadros: out, erro: erro, nome: f.name }); }
      v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = url;
      v.onerror = function () { acabar('não abriu neste navegador'); };
      setTimeout(function () { acabar(out.length ? null : 'demorou demais para abrir'); }, 60000);
      v.onloadedmetadata = function () {
        var d = v.duration; if (!isFinite(d) || d <= 0) return acabar('duração desconhecida');
        var n = Math.max(6, Math.min(24, Math.ceil(d / 3))), tempos = [], k = 0;
        for (var i = 0; i < n; i++) tempos.push(Math.min(d - 0.05, d * (i + 0.5) / n));
        v.onseeked = function () {
          var t = tempos[k];
          reduzir(v, v.videoWidth || 640, v.videoHeight || 360, 960).then(function (b) {
            if (b) out.push({ blob: b, rot: f.name + ' – quadro aos ' + mmss(t) + ' de ' + mmss(d) });
            k++; if (k < tempos.length) v.currentTime = tempos[k]; else acabar(null);
          });
        };
        v.currentTime = tempos[0];
      };
    });
  }
  function b64(blob) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.readAsDataURL(blob); }); }
  var P_VID = 'Você auxilia o encarregado de um procedimento da PMMG. Assista ao vídeo INTEIRO e descreva, em ordem cronológica e com marcações de tempo (formato 0min00s), tudo o que for relevante para apurar a atuação policial: ' +
    'ambiente e local; quantidade aproximada de pessoas e o que fazem; veículos, motocicletas e manobras; viaturas, fardas, placas e prefixos legíveis; aproximação das guarnições; ordens ou falas audíveis (transcreva o que for compreensível); ' +
    'arremesso de objetos; uso de força ou de equipamentos (espargidor, bastão, granada, munição de elastômero, arma de fogo); contato físico, agressões, entradas em estabelecimentos; sons de música, estampidos, gritos. ' +
    'Ao final, informe: duração aproximada; se há cortes ou se o vídeo parece editado; o ponto de vista (quem parece filmar); e o que NÃO aparece no vídeo. Seja factual: não interprete intenções e não conclua; o que não estiver nítido, diga "não nítido".';
  /* Gemini grátis assiste ao vídeo inteiro (com movimento e áudio): até 14 MB vai junto com o pedido; de 14 a 30 MB o servidor
     do batalhão envia o vídeo para a área de arquivos do Gemini, pede a análise e apaga o arquivo em seguida. */
  var MAX_VIDEO_MB = 30;
  function textoGemini(r) {
    if (!r.ok) return null;
    return r.json().then(function (j) { var c = ((j.candidates || [])[0] || {}).content; return c ? c.parts.map(function (p) { return p.text || ''; }).join('').trim() || null : null; });
  }
  function videoGemini(f) {
    if (f.size > MAX_VIDEO_MB * 1024 * 1024) return Promise.resolve(null);
    var tipo = f.type || (/\.mov$/i.test(f.name) ? 'video/quicktime' : 'video/mp4');
    if (f.size > 14 * 1024 * 1024) {
      var irArq = function (modelo) {
        return fetch(A.PROXY_SITE + '?acao=video&p=' + encodeURIComponent(P_VID), { method: 'POST', headers: { 'Content-Type': tipo, 'X-Modelo': modelo }, body: f })
          .then(function (r) { if ((r.status === 429 || r.status >= 500) && modelo !== 'gemini-flash-lite-latest') return irArq('gemini-flash-lite-latest'); return textoGemini(r); }, function () { return null; });
      };
      return irArq('gemini-flash-latest');
    }
    return b64(f).then(function (d) {
      var ir = function (modelo) {
        return fetch(A.PROXY_SITE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelo: modelo, contents: [{ role: 'user', parts: [{ text: P_VID }, { inlineData: { mimeType: tipo, data: d } }] }] }) })
          .then(function (r) { if ((r.status === 429 || r.status >= 500) && modelo !== 'gemini-flash-lite-latest') return ir('gemini-flash-lite-latest'); return textoGemini(r); }, function () { return null; });
      };
      return ir('gemini-flash-latest');
    });
  }

  var P_IMG = 'Você auxilia o encarregado de um procedimento da PMMG. Descreva de forma objetiva e factual o que se vê em cada imagem, na ordem, começando cada item pelo rótulo indicado entre colchetes. ' +
    'Registre: ambiente e local; pessoas (sem identificá-las por nome); fardas, viaturas e placas/prefixos legíveis; ações em curso; uso de força ou de equipamentos (espargidor, bastão, granada, arma, munição de elastômero); objetos; textos, datas e horários visíveis. ' +
    'Não interprete intenções e não tire conclusões; o que não estiver nítido, diga "não nítido". Quadros do mesmo vídeo são sequenciais no tempo.';
  /* Descreve fotos e quadros de vídeo com IA de visão: Claude da conta (lotes de 4) ou Gemini grátis (lotes de 8) */
  function descreverImagens(itens) {
    if (!itens.length) return Promise.resolve('');
    var conta = A.pref.ia === 'conta' && window.claude && window.claude.use, lote = conta ? 4 : 8, partes = [], seq = Promise.resolve(), total = Math.ceil(itens.length / lote);
    for (var i = 0; i < itens.length; i += lote) (function (grupo, k) {
      seq = seq.then(function () {
        prog('Analisando fotos e vídeos (' + k + ' de ' + total + ')…');
        var pedido = P_IMG + '\nRÓTULOS, NA ORDEM: ' + grupo.map(function (x) { return '[' + x.rot + ']'; }).join(' ');
        if (conta) return window.claude.use('sample').then(function (sample) { return sample(pedido, { images: grupo.map(function (x) { return x.blob; }), modelTier: 'default' }); })
          .then(function (r) { partes.push((r && r.text) || ''); });
        return Promise.all(grupo.map(function (x) { return b64(x.blob); })).then(function (dados) {
          var parts = [{ text: pedido }].concat(dados.map(function (d) { return { inlineData: { mimeType: 'image/jpeg', data: d } }; }));
          var ir = function (modelo) {
            return fetch(A.PROXY_SITE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelo: modelo, contents: [{ role: 'user', parts: parts }] }) })
              .then(function (r) {
                if ((r.status === 429 || r.status >= 500) && modelo !== 'gemini-flash-lite-latest') return ir('gemini-flash-lite-latest');
                if (!r.ok) throw new Error('O Gemini grátis não conseguiu analisar as imagens agora (erro ' + r.status + ').');
                return r.json().then(function (j) { return ((j.candidates || [])[0] || {}).content ? j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('') : ''; });
              });
          };
          return ir('gemini-flash-latest').then(function (t) { partes.push(t); });
        });
      });
    })(itens.slice(i, i + lote), i / lote + 1);
    return seq.then(function () { return partes.join('\n\n').trim(); });
  }
  function chaveMaterial() {
    var fs = Array.prototype.map.call($('#cc-arq').files, function (f) { return f.name + f.size; }).join('|');
    return fs + '#' + A.pref.ia;
  }
  /* Lê o material uma vez (documentos + análise das imagens) e guarda para a sugestão e a geração */
  function lerMaterial() {
    var chave = chaveMaterial();
    if (conc && conc.chave === chave) return Promise.resolve(conc);
    var files = Array.prototype.slice.call($('#cc-arq').files), avisos = [];
    var ehVid = function (f) { return /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|3gp|avi|mkv)$/i.test(f.name); };
    var ehImg = function (f) { return /^image\//.test(f.type) && !/\.pdf$/i.test(f.name); };
    var docs = files.filter(function (f) { return !ehVid(f) && !ehImg(f); }), imgs = files.filter(ehImg), vids = files.filter(ehVid);
    var semVisao = A.pref.ia === 'copiar' || A.pref.ia === 'off';
    /* Cada documento vai identificado pelo nome do arquivo, para a IA não misturar nem deixar nenhum de lado */
    var lidos = [], seqDocs = Promise.resolve();
    docs.forEach(function (f, i) {
      seqDocs = seqDocs.then(function () {
        prog('Lendo ' + (i + 1) + ' de ' + docs.length + ': ' + f.name + '…');
        return lerArquivos([f], prog).then(function (t) { lidos.push({ nome: f.name, texto: String(t || '').trim() }); },
          function (e) { avisos.push('Não consegui ler "' + f.name + '": ' + (e.message || e)); });
      });
    });
    return seqDocs.then(function () {
      if (!lidos.length) return '';
      return 'LISTA DE DOCUMENTOS (' + lidos.length + '): ' + lidos.map(function (d, i) { return (i + 1) + ') ' + d.nome; }).join('; ') + '\n\n' +
        lidos.map(function (d, i) { return '=== DOCUMENTO ' + (i + 1) + ': ' + d.nome + ' ===\n' + (d.texto ? d.texto.slice(0, 40000) : '(sem texto legível)'); }).join('\n\n');
    }).then(function (txt) {
      if (semVisao && (imgs.length || vids.length)) { avisos.push('No modo copiar e colar, fotos e vídeos não são analisados: descreva o que eles mostram nos pontos de atenção.'); return { txt: txt, itens: [] }; }
      var itens = [], seq = Promise.resolve();
      imgs.forEach(function (f) { seq = seq.then(function () { return foto(f).then(function (r) { itens = itens.concat(r); }); }); });
      var conta = A.pref.ia === 'conta' && window.claude && window.claude.use, descVid = [];
      vids.forEach(function (f) {
        seq = seq.then(function () {
          if (conta) return null;
          prog('O Gemini está assistindo ao vídeo ' + f.name + '…');
          return videoGemini(f).then(function (t) { if (t) descVid.push('[Vídeo ' + f.name + ' – analisado por inteiro]\n' + t); return t; });
        }).then(function (feito) {
          if (feito) return;
          prog('Tirando quadros do vídeo ' + f.name + '…');
          return quadrosVideo(f).then(function (r) {
            if (r.erro && !r.quadros.length) avisos.push('O vídeo "' + f.name + '" ' + r.erro + '. Descreva o que ele mostra nos pontos de atenção.');
            itens = itens.concat(r.quadros);
          });
        });
      });
      return seq.then(function () { return { txt: txt, itens: itens.slice(0, 60), descVid: descVid }; });
    }).then(function (r) {
      return descreverImagens(r.itens).then(function (desc) {
        desc = [(r.descVid || []).join('\n\n'), desc].filter(Boolean).join('\n\n');
        conc = { chave: chave, docs: r.txt, desc: desc, avisos: avisos, nImgs: r.itens.length };
        return conc;
      });
    });
  }
  function montarAutos(m) {
    var partes = ['DADOS DO PROCEDIMENTO:\n' + JSON.stringify(dadosProc(), null, 1)];
    if ($('#cc-pecas').checked) { var t = textoPecasProntas(); if (t) partes.push('PEÇAS JÁ PRODUZIDAS NOS AUTOS:\n' + t.slice(0, 120000)); }
    if (m.docs && m.docs.trim()) partes.push('DOCUMENTOS ENVIADOS PELO ENCARREGADO:\n' + m.docs.slice(0, 120000));
    var col = $('#cc-txt').value.trim(); if (col) partes.push('TEXTO INFORMADO PELO ENCARREGADO:\n' + col);
    if (m.desc) partes.push('DESCRIÇÃO DOS VÍDEOS E DAS FOTOS (feita por IA a partir das mídias juntadas):\n' + m.desc);
    return partes.join('\n\n');
  }
  function regrasProc() {
    var p = A.proc(), ors = pecasFinais().map(function (ps) { var m = A.modelo(ps.modelo); return m.orientacao ? '- ' + m.titulo + ': ' + m.orientacao : ''; }).filter(Boolean);
    return 'PROCEDIMENTO: ' + p.nome + ' (' + p.sigla + ')\nLEGISLAÇÃO: ' + (p.legislacao || []).join('; ') + (ors.length ? '\nORIENTAÇÕES DOS MODELOS:\n' + ors.join('\n') : '');
  }
  function desfechoEscolhido() {
    var s = $('#cc-desf'); if (!s) return '';
    return s.value === '__outro' ? 'outro (ver pontos de atenção)' : s.value;
  }

  A.abrirConcluir = function () {
    if (!A.estado) { A.toast('Abra um procedimento primeiro.'); return; }
    var fin = pecasFinais(); if (!fin.length) { A.toast('Este procedimento não tem peças finais no Bizu.'); return; }
    estado = null; var cd = campoDesfecho(), atual = cd ? A.estado.dados[cd.k] || '' : '', nProntas = A.passos().filter(function (ps) { var pc = ps.modelo && A.estado.pecas[ps.modelo]; return pc && pc.paragrafos && pc.paragrafos.length; }).length;
    var opcoes = '<option value="">— escolha, ou peça a sugestão da IA —</option>' + (cd ? cd.op.filter(Boolean).map(function (o) { return '<option' + (o === atual ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') : '') + '<option value="__outro">Outro desfecho (descreva nos pontos de atenção)</option>';
    A.abrirJanela('<h2>🏁 Concluir com a IA</h2>' +
      '<p class="muted">Envie o material do ' + esc(A.proc().sigla) + ' (documentos, PDFs, fotos e vídeos). A IA analisa tudo, <b>sugere o desfecho</b> entre as opções deste procedimento e, depois que você confirmar, redige o relatório e as peças finais nos modelos do Bizu. Nada é inventado: o que faltar sai em <mark>amarelo</mark>.</p>' +
      '<label>Material: documentos (Word, PDF, inclusive escaneado), fotos e vídeos<input type="file" id="cc-arq" multiple accept=".docx,.odt,.pdf,.txt,application/pdf,image/*,video/*,.mp4,.mov"></label>' +
      '<label class="chk"><input type="checkbox" id="cc-pecas" checked> <span>Usar também as peças já prontas no Bizu (' + nProntas + ')</span></label>' +
      '<label class="chk"><input type="checkbox" id="cc-instr"> <span>Também montar as peças de instrução a partir dos documentos enviados (termos, depoimentos, juntadas…)</span></label>' +
      '<label>Texto adicional (opcional)<textarea id="cc-txt" rows="3" placeholder="Cole aqui algo que não esteja nos arquivos (ex.: respostas dos quesitos recebidas por mensagem)"></textarea></label>' +
      '<label class="ia-linha-sel">IA: <span class="ia-sel-slot">' + A.htmlSeletorIA() + '</span></label>' +
      '<h3>Desfecho</h3><label>Desfecho do procedimento<select id="cc-desf">' + opcoes + '</select></label>' +
      '<div class="acoes-linha"><button class="btn sec" id="cc-sugerir">💡 Sugerir desfecho pela análise das provas</button></div><div id="cc-sug"></div>' +
      '<label>Pontos de atenção (opcional)<textarea id="cc-pontos" rows="3" placeholder="Se quiser, diga o que a IA deve observar com mais cuidado. Ex.: o vídeo não mostra agressão; as testemunhas não quiseram depor; conferir se o REDS justifica o uso do espargidor."></textarea></label>' +
      '<label class="chk"><input type="checkbox" id="cc-prof" checked> <span>Fundamentação aprofundada (base legal e doutrinária, análise por ponto controvertido)</span></label>' +
      '<h3>Peças a gerar</h3>' + fin.map(function (ps) {
        return '<label class="chk"><input type="checkbox" data-cc-peca="' + esc(ps.modelo) + '"' + (ps.opcional ? '' : ' checked') + '> <span>' + esc(ps.titulo) + '</span></label>';
      }).join('') +
      '<div class="acoes-linha"><button class="btn" id="cc-gerar">✨ Gerar as peças</button></div>' +
      '<div id="imp-colar" hidden><p class="muted">Modo copiar e colar: copie o comando, cole na IA, e traga a resposta inteira.</p>' +
      '<div class="acoes-linha"><button class="btn" id="imp-copiar">📋 Copiar comando</button><span class="ia-links" data-cls="btn sec mini"></span></div>' +
      '<textarea id="imp-resp" rows="6" placeholder="Cole aqui a resposta da IA"></textarea><div class="acoes-linha"><button class="btn" id="cc-processar">Processar resposta</button></div></div>' +
      '<div id="imp-prog"></div><div id="imp-res"></div>');
    A.atualizarSeletoresIA();
  };

  function cmdSugerir(autos, mapa) {
    var cd = campoDesfecho(), ops = cd ? cd.op.filter(Boolean) : [];
    var sis = 'Você é assessor técnico do encarregado de procedimentos administrativos e de Polícia Judiciária Militar da PMMG (MAPPA, CEDM, CPPM, CPM, Manual de PJM). ' +
      'Analise os AUTOS e indique o desfecho mais adequado' + (ops.length ? ' ENTRE AS OPÇÕES NUMERADAS' : '') + ', com base exclusivamente nas provas, sem inventar fatos. ' +
      'Leia TODOS os documentos da lista antes de concluir; certidões e termos do encarregado (contatos, recusas de testemunhas, juntadas) são provas dos autos. ' +
      'Se houver PONTOS DE ATENÇÃO do encarregado, considere-os expressamente. Seja honesto quanto à força das provas. ' +
      'Fundamente com a BASE JURÍDICA a seguir e com as normas dos autos, sem citar nada fora dela: ' + BASE_JUR + ' ' +
      'Responda SOMENTE com JSON: {"opcao": número da opção escolhida (0 se nenhuma se aplicar), "desfecho": "frase curta", "fundamentos": ["…"], "provas_chave": ["prova e o que ela demonstra"], "pontos_fracos": ["…"], "diligencias_pendentes": ["…"], "confianca": "alta" | "média" | "baixa"}.';
    var corpo = regrasProc() + '\n\n' + (ops.length ? 'OPÇÕES DE DESFECHO:\n' + ops.map(function (o, i) { return (i + 1) + ') ' + o; }).join('\n') + '\n\n' : '') +
      ($('#cc-pontos').value.trim() ? 'PONTOS DE ATENÇÃO DO ENCARREGADO:\n' + $('#cc-pontos').value.trim() + '\n\n' : '') + 'AUTOS:\n' + autos;
    return { sistema: sis, usuario: anon(corpo, mapa), mapa: mapa, json: true };
  }
  function cmdPecaFinal(id, autos, mapa) {
    var m = A.modelo(id);
    var corpo = 'PEÇA A REDIGIR: ' + m.titulo + '\n' + regrasProc() + '\n\nDESFECHO ESCOLHIDO PELO ENCARREGADO: ' + (desfechoEscolhido() || 'não informado: conclua conforme as provas') +
      ($('#cc-pontos').value.trim() ? '\nPONTOS DE ATENÇÃO DO ENCARREGADO:\n' + $('#cc-pontos').value.trim() : '') +
      '\n\nMODELO DA PEÇA (já preenchido com os dados cadastrados):\n' + paraMarcacao(A.preencher(id, true)) +
      '\n\nAUTOS:\n' + autos + '\n\nDepois da peça, se houver observações para o encarregado (fragilidades, diligências pendentes, folhas a conferir), escreva uma linha só com %%OBS%% e as observações.';
    return { sistema: regrasFinal(), usuario: anon(corpo, mapa), mapa: mapa, json: false };
  }
  function aplicarDesfechoNoForm() {
    var cd = campoDesfecho(), v = $('#cc-desf').value;
    if (cd && v && v !== '__outro') { A.estado.dados[cd.k] = v; A.salvar(); }
  }
  function mostrarSugestao(j) {
    var cd = campoDesfecho(), ops = cd ? cd.op.filter(Boolean) : [], n = +j.opcao || 0, op = ops[n - 1];
    var lista = function (rot, a) { return a && a.length ? '<p><b>' + rot + '</b></p><ul>' + a.map(function (x) { return '<li>' + esc(String(x)) + '</li>'; }).join('') + '</ul>' : ''; };
    $('#cc-sug').innerHTML = '<div class="imp-item"><p>💡 <b>Sugestão da IA:</b> ' + esc(op || j.desfecho || '—') + (j.confianca ? ' <small class="muted">(confiança ' + esc(j.confianca) + ')</small>' : '') + '</p>' +
      (op && j.desfecho && j.desfecho !== op ? '<p class="muted">' + esc(j.desfecho) + '</p>' : '') +
      lista('Fundamentos', j.fundamentos) + lista('Provas-chave', j.provas_chave) + lista('Pontos fracos', j.pontos_fracos) + lista('Diligências que ainda podem ser feitas', j.diligencias_pendentes) +
      (op ? '<div class="acoes-linha"><button class="btn sec mini" id="cc-usar" data-op="' + esc(op) + '">✔ Usar este desfecho</button></div>' : '<p class="muted">Nenhuma opção da lista se aplica: escolha "Outro desfecho" e descreva-o nos pontos de atenção.</p>') + '</div>';
  }
  function sugerir() {
    if (A.pref.ia === 'off') { A.toast('Escolha uma IA no seletor (o Gemini grátis funciona sem chave).', 6000); return; }
    var b = $('#cc-sugerir'); b.disabled = true; $('#cc-sug').innerHTML = '';
    lerMaterial().then(function (m) {
      var mapa = A.pref.anonimizar ? A.mapaAnonimizacao() : [], cmd = cmdSugerir(montarAutos(m), mapa);
      if (A.pref.ia === 'copiar') { colarSugestao(cmd); return; }
      prog('Analisando as provas para sugerir o desfecho…');
      return A.chamarIA(cmd).then(function (t) { prog(''); var j = lerJSON(desanon(t, mapa)); if (!j) throw new Error('A IA não devolveu a sugestão no formato esperado. Tente de novo.'); mostrarSugestao(j); });
    }).catch(function (e) { prog(''); A.toast(e.message || String(e), 8000); }).then(function () { b.disabled = false; });
  }
  function colarSugestao(cmd) {
    prog('');
    $('#cc-sug').innerHTML = '<p class="muted">Modo copiar e colar: copie o comando, cole na IA e traga a resposta (o JSON).</p><div class="acoes-linha"><button class="btn sec mini" id="cc-sug-copiar">📋 Copiar comando</button></div>' +
      '<textarea id="cc-sug-resp" rows="4" placeholder="Cole aqui a resposta"></textarea><div class="acoes-linha"><button class="btn sec mini" id="cc-sug-ler">Ler sugestão</button></div>';
    $('#cc-sug').dataset.cmd = 'INSTRUÇÕES (siga à risca):\n' + cmd.sistema + '\n\n' + cmd.usuario;
    estado = { mapa: cmd.mapa };
  }
  function gerar() {
    if (A.pref.ia === 'off') { A.toast('Escolha uma IA no seletor (o Gemini grátis funciona sem chave).', 6000); return; }
    var ids = $$('[data-cc-peca]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.ccPeca; });
    if (!ids.length) { A.toast('Marque ao menos uma peça.'); return; }
    if (!desfechoEscolhido() && !$('#cc-pontos').value.trim()) { A.toast('Escolha o desfecho (ou peça a sugestão da IA) antes de gerar.', 6000); return; }
    var b = $('#cc-gerar'); b.disabled = true; $('#imp-res').innerHTML = '';
    aplicarDesfechoNoForm();
    lerMaterial().then(function (m) {
      return prepararJuris([montarAutos(m), $('#cc-pontos').value, desfechoEscolhido(), A.proc().nome].join(' ')).then(function () { return m; });
    }).then(function (m) {
      var mapa = A.pref.anonimizar ? A.mapaAnonimizacao() : [], autos = montarAutos(m);
      estado = { linhas: linhasDe(m.docs || ''), texto: '', dest: 'auto', mapa: mapa, resultados: [], dados: {}, obs: m.avisos.join(' ') };
      if (A.pref.ia === 'copiar') {
        var sis = regrasFinal() + ' Devolva TODAS as peças pedidas, cada uma começando por uma linha "%%PECA id%%" com o id indicado, e no fim, opcionalmente, uma linha %%OBS%% com observações.';
        var corpo = regrasProc() + '\n\nDESFECHO ESCOLHIDO PELO ENCARREGADO: ' + (desfechoEscolhido() || 'não informado') + ($('#cc-pontos').value.trim() ? '\nPONTOS DE ATENÇÃO:\n' + $('#cc-pontos').value.trim() : '') +
          '\n\nPEÇAS A REDIGIR:\n' + ids.map(function (id) { return '%%MODELO ' + id.replace(A.proc().id + '-', '') + ' – ' + A.modelo(id).titulo + '%%\n' + paraMarcacao(A.preencher(id, true)); }).join('\n\n') + '\n\nAUTOS:\n' + autos;
        estado.cmd = { sistema: sis, usuario: anon(corpo, mapa), mapa: mapa };
        $('#imp-colar').hidden = false; prog(''); A.atualizarSeletoresIA(); A.toast('Comando pronto: clique em "Copiar comando".', 5000); return;
      }
      var seq = Promise.resolve();
      if ($('#cc-instr').checked && estado.linhas.length) seq = automatico().catch(function (e) { estado.resultados.push({ erro: e.message, titulo: 'Peças de instrução', trecho: '' }); });
      ids.forEach(function (id) {
        seq = seq.then(function () {
          var m2 = A.modelo(id); prog('Redigindo: ' + m2.titulo + '…');
          var extra = estado.resultados.filter(function (r) { return r.pars; }).map(function (r) { return '=== ' + r.titulo + ' (montada agora) ===\n' + r.pars.map(A.textoPar).join('\n'); }).join('\n\n');
          return A.chamarIA(cmdPecaFinal(id, autos + (extra ? '\n\nPEÇAS DE INSTRUÇÃO MONTADAS AGORA:\n' + extra : ''), mapa)).then(function (t) {
            var r = separarObs(desanon(t, mapa));
            estado.resultados.push({ dest: id, alvo: { id: id, base: id.split('@')[0] }, pars: A.marcacaoParaPars(r.peca), obs: r.obs, titulo: m2.titulo });
          }, function (e) { estado.resultados.push({ erro: e.message, titulo: m2.titulo, trecho: '' }); });
        });
      });
      return seq.then(function () { mostrar(); });
    }).catch(function (e) { prog(''); A.toast(e.message || String(e), 8000); }).then(function () { b.disabled = false; });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'abrir-importar' || b.id === 'pv-importar') A.abrirImportar(b.id === 'pv-importar' && A.pecaAtual ? A.pecaAtual() : null);
    if (b.id === 'imp-ir') iniciar();
    if (b.id === 'abrir-concluir') A.abrirConcluir();
    if (b.id === 'cc-sugerir') sugerir();
    if (b.id === 'cc-gerar') gerar();
    if (b.id === 'cc-processar') { estado.dest = 'auto'; processarColado(); }
    if (b.id === 'cc-usar') { var sel = $('#cc-desf'); sel.value = b.dataset.op; aplicarDesfechoNoForm(); A.toast('Desfecho escolhido: agora é só gerar as peças.'); }
    if (b.id === 'cc-sug-copiar') { var t = $('#cc-sug').dataset.cmd; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { A.toast('Comando copiado.'); }, function () { $('#cc-sug-resp').value = t; $('#cc-sug-resp').select(); }); }
    if (b.id === 'cc-sug-ler') { var j = lerJSON(desanon($('#cc-sug-resp').value, (estado && estado.mapa) || [])); if (j) mostrarSugestao(j); else A.toast('Não reconheci a resposta. Cole o JSON inteiro.'); }
    if (b.id === 'imp-aplicar') aplicar();
    if (b.id === 'imp-processar') processarColado();
    if (b.id === 'imp-copiar' && estado && estado.cmd) {
      var txt = 'INSTRUÇÕES (siga à risca):\n' + estado.cmd.sistema + '\n\n' + estado.cmd.usuario;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { A.toast('Comando copiado. Cole na IA e traga a resposta inteira.'); })
        .catch(function () { $('#imp-resp').value = txt; $('#imp-resp').select(); A.toast('Copie o texto selecionado (Ctrl+C), depois apague e cole a resposta.'); });
    }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'cc-arq') conc = null; });
  document.addEventListener('bizu-ia-trocada', function () { var c = $('#imp-colar'); if (c && A.pref.ia !== 'copiar') c.hidden = true; });
})();
