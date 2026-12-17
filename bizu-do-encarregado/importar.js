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
      return '<details class="imp-item"><summary><label class="chk" onclick="event.stopPropagation()"><input type="checkbox" checked data-imp="' + k + '"></label> <b>' + esc(r.titulo) + '</b>' + quem +
        ' <small class="muted">· ' + r.pars.length + ' parágrafos' + (falta ? ' · ' + falta + ' a conferir' : '') + '</small>' + (truncou ? ' <small class="val-inl">⚠️ sem assinatura: a resposta pode ter sido cortada</small>' : '') + '</summary>' +
        (r.obs ? '<p class="muted">📝 ' + esc(r.obs) + '</p>' : '') + '<div class="folha imp-folha">' + htmlPars(r.pars) + '</div></details>';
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

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'abrir-importar' || b.id === 'pv-importar') A.abrirImportar(b.id === 'pv-importar' && A.pecaAtual ? A.pecaAtual() : null);
    if (b.id === 'imp-ir') iniciar();
    if (b.id === 'imp-aplicar') aplicar();
    if (b.id === 'imp-processar') processarColado();
    if (b.id === 'imp-copiar' && estado && estado.cmd) {
      var txt = 'INSTRUÇÕES (siga à risca):\n' + estado.cmd.sistema + '\n\n' + estado.cmd.usuario;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { A.toast('Comando copiado. Cole na IA e traga a resposta inteira.'); })
        .catch(function () { $('#imp-resp').value = txt; $('#imp-resp').select(); A.toast('Copie o texto selecionado (Ctrl+C), depois apague e cole a resposta.'); });
    }
  });
  document.addEventListener('bizu-ia-trocada', function () { var c = $('#imp-colar'); if (c && A.pref.ia !== 'copiar') c.hidden = true; });
})();
