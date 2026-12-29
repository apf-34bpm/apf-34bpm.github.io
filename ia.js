/* Assistente de IA: 100% gratuito e opcional. Sem servidor do site no caminho.
   Modos: 'off' | 'copiar' (copiar e colar em IA gratuita) | 'gemini' (chave gratuita do próprio usuário) | 'navegador' (IA do Chrome, experimental) */
(function () {
  'use strict';
  var A = window.APF;

  A.IA_SISTEMA = 'Você é assistente de redação de peças de Polícia Judiciária Militar da PMMG. Escreva em português formal, impessoal, ' +
    'na terceira pessoa, conforme o CPPM, o CPM e o Manual de PJM (BEPM 09/2024). NUNCA invente fatos, nomes, horários, números de ' +
    'documentos ou artigos de lei. Use apenas os dados fornecidos; onde faltar informação, escreva [COMPLETAR: descrição]. Não altere ' +
    'nomes, postos, números de polícia, datas e horas, a menos que o pedido peça isso. Preserve a estrutura da peça, os blocos de ' +
    'assinatura e a ordem legal das oitivas. Marcadores entre colchetes como [CONDUTOR] ou [CONDUZIDO_1] substituem dados pessoais: ' +
    'mantenha-os exatamente como estão. Trechos entre ⟦ e ⟧ são lacunas a redigir: ao preenchê-las, remova os símbolos ⟦ ⟧; se deixar ' +
    'algo por preencher, mantenha-o entre ⟦ ⟧. Respeite o tipo de APF informado (no não ratificador, não mencione nota de culpa nem ' +
    'recolhimento à prisão). Responda SOMENTE com JSON válido no formato {"alteracoes":[{"id":"p3","novo_texto":"..."}],"observacoes":"..."}, ' +
    'incluindo apenas os parágrafos alterados.';

  A.IA_ATALHOS = [
    'Preencha os trechos em amarelo com base nos dados do APF, sem inventar fatos',
    'Redija o depoimento do condutor a partir da síntese do fato',
    'Fundamente o Despacho Não Ratificador (excludente do CPM art. 42) com base nos fatos informados',
    'Revise linguagem, concordância e formalidade, sem mudar o sentido',
    'Confira a coerência dos horários e aponte problemas em observacoes',
    'Organize o texto ditado no formato de termo ("respondeu que..."), sem acrescentar fatos'
  ];

  // ---------------------------------------------------------- anonimização
  A.mapaAnonimizacao = function () {
    var e = A.estado, d = e.dados, pares = [];
    function add(valor, rot) { valor = String(valor || '').trim(); if (valor.length >= 3) pares.push([valor, rot]); }
    function pessoa(m, rot) {
      if (!m) return;
      if (m.nome) { add(A.fmt.pn(m), '[' + rot + ']'); add(A.fmt.up(m.nome), '[' + rot + ']'); add(m.nome, '[' + rot + ']'); }
      add(m.num, '[NUM_' + rot + ']');
    }
    pessoa(d.presidente, 'PRESIDENTE'); pessoa(d.escrivao, 'ESCRIVAO'); pessoa(d.condutor, 'CONDUTOR');
    e.conduzidos.forEach(function (c, i) { pessoa(c, 'CONDUZIDO_' + (i + 1)); });
    e.testemunhas.forEach(function (t, i) { pessoa(t, 'TESTEMUNHA_' + (i + 1)); });
    if (d.ofendido) { add(A.fmt.up(d.ofendido), '[OFENDIDO]'); add(d.ofendido, '[OFENDIDO]'); }
    add(d.reds, '[REDS]'); add(A.unidade.cmt, '[COMANDANTE]');
    pares.sort(function (a, b) { return b[0].length - a[0].length; });
    return pares;
  };
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  A.anonimizar = function (txt, pares) {
    pares.forEach(function (p) { txt = txt.replace(new RegExp(escRe(p[0]), 'gi'), p[1]); });
    return txt.replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF]').replace(/\bMG-?\d{1,2}\.?\d{3}\.?\d{3}\b/gi, '[RG]');
  };
  A.desanonimizar = function (txt, pares) {
    var vistos = {};
    pares.forEach(function (p) { if (!vistos[p[1]]) { vistos[p[1]] = 1; txt = txt.split(p[1]).join(p[0].toUpperCase() === p[0] ? p[0] : p[0]); } });
    return txt;
  };

  // ---------------------------------------------------------- normas da Doutrina Operacional ligadas ao fato (BASE 34)
  var dcache = { chave: null, texto: '' }, dpend = null;
  function textoDoFato() { var d = A.estado && A.estado.dados || {}; return [d.fato, d.local_fato, d.artigos].filter(Boolean).join(' '); }
  A.prepararDoutrina = function () {
    var t = textoDoFato(); if (t.length < 40 || !window.F34 || !F34.base34) return Promise.resolve(dcache);
    var chave = t.length + ':' + t.slice(0, 80);
    if (dcache.chave === chave) return Promise.resolve(dcache);
    if (dpend && dpend.chave === chave) return dpend.p;
    dpend = { chave: chave, p: F34.base34().then(function (B) {
      if (!B.temasDoFato(t).length) return (dcache = { chave: chave, texto: '' });
      return B.trechosDoCaso(t, { limite: 8 }).then(function (r) { return (dcache = { chave: chave, texto: B.textoParaIA(r.itens, 700) }); });
    }).catch(function () { return dcache; }) };
    return dpend.p;
  };
  A.doutrinaDoCaso = function () { var t = textoDoFato(); A.prepararDoutrina(); return dcache.chave === t.length + ':' + t.slice(0, 80) ? dcache.texto : ''; };

  // ---------------------------------------------------------- comando
  function parParaTexto(p) {
    return p.s.map(function (s) { return s.hl ? '⟦' + s.t + '⟧' : s.t; }).join('');
  }
  A.montarComando = function (idPeca, pedido, idsPar) {
    var pars = A.paragrafosDa(idPeca), anon = A.pref.anonimizar, mapa = anon ? A.mapaAnonimizacao() : [];
    var lista = pars.filter(function (p) { return !idsPar || idsPar.indexOf(p.id) >= 0; })
      .map(function (p) { return { id: p.id, texto: parParaTexto(p) }; });
    var c = A.contexto(), d = A.estado.dados;
    var dados = {
      tipo_apf: A.estado.tipo === 'R' ? 'RATIFICADOR' : 'NÃO RATIFICADOR',
      peca: window.MODELOS[idPeca].titulo, sintese_do_fato: d.fato || '', tipificacao: d.artigos || '', local_do_fato: d.local_fato || '',
      data_hora_do_fato: c.data_hora_fato || '', voz_de_prisao: d.voz_prisao || '', apresentacao: c.hora_apresentacao || '',
      presidente: c.presidente_posto_nome, condutor: c.condutor_posto_nome, conduzidos: c.conduzido_posto_nome,
      ofendido: c.ofendido, testemunhas: c.testemunhas_nomes, unidade: c.unidade
    };
    var corpo = 'PEDIDO: ' + pedido + '\n\nDADOS DO APF:\n' + JSON.stringify(dados, null, 1) +
      '\n\nPARÁGRAFOS DA PEÇA (altere apenas o necessário):\n' + JSON.stringify(lista, null, 1) + A.doutrinaDoCaso();
    if (anon) corpo = A.anonimizar(corpo, mapa);
    return { sistema: A.IA_SISTEMA, usuario: corpo, mapa: mapa };
  };
  A.comandoParaColar = function (cmd) {
    return 'INSTRUÇÕES (siga à risca):\n' + cmd.sistema + '\n\n' + cmd.usuario;
  };

  // ---------------------------------------------------------- para onde vai o texto (transparência)
  A.destinoIA = function (modo) {
    modo = modo || A.pref.ia;
    var chave = !!A.chaveIA(), anon = !!A.pref.anonimizar;
    var d = {
      off: { ic: '⛔', txt: 'IA desligada: nada sai deste aparelho.' },
      copiar: { ic: '📋', txt: 'Nada sai sozinho: você copia o pedido e cola na IA que escolher (Gemini, ChatGPT ou Claude), conforme os termos dela.' },
      gemini: chave ? { ic: '🔑', txt: 'O texto vai direto deste aparelho para o Gemini (Google), com a sua chave, conforme os termos do Google.' }
        : { ic: '☁️', txt: 'O texto vai para o Gemini (Google) passando pelo intermediário do 34º BPM no Cloudflare (que guarda a chave gratuita do batalhão), conforme os termos do Google.' },
      navegador: { ic: '📱', txt: 'O texto fica neste aparelho: a IA embutida do Chrome roda localmente.' }
    }[modo] || { ic: '❔', txt: 'Modo de IA desconhecido.' };
    d.anon = modo === 'off' || modo === 'navegador' ? '' : anon ? '🛡️ Anonimização ligada: nomes, números de polícia, REDS, CPF e RG viram marcadores antes de sair.' : '⚠️ Anonimização DESLIGADA: nomes e números reais saem deste aparelho.';
    d.alerta = modo !== 'off' && modo !== 'navegador' && !anon;
    return d;
  };

  // ---------------------------------------------------------- provedores
  A.chamarIA = function (cmd) {
    if (A.pref.ia === 'gemini') return chamarGemini(cmd);
    if (A.pref.ia === 'navegador') return chamarNavegador(cmd);
    return Promise.reject(new Error('Modo copiar e colar: use os botões abaixo.'));
  };
  /* Gemini do batalhão: sem chave do usuário, os pedidos passam pelo intermediário do 34º BPM no Cloudflare
     (chave gratuita guardada lá, só aceita pedidos de apf-34bpm.github.io). */
  var PROXY_SITE = 'https://ia-releases-34bpm.ferramentas34bpm.workers.dev/';
  function chamarBatalhao(cmd, modelo) {
    var texto = 'INSTRUÇÕES (siga à risca):\n' + cmd.sistema + (cmd.json === false ? '' : '\n\nResponda SOMENTE com um objeto JSON válido, sem texto antes ou depois.') + '\n\n' + cmd.usuario;
    return fetch(PROXY_SITE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelo: modelo, contents: [{ role: 'user', parts: [{ text: texto }] }] }) })
      .then(function (r) {
        if ((r.status === 429 || r.status === 503) && modelo !== 'gemini-flash-lite-latest') return chamarBatalhao(cmd, 'gemini-flash-lite-latest');
        if (r.status === 429) throw new Error('A cota do Gemini grátis acabou por hoje. Use "Copiar e colar".');
        if (!r.ok) throw new Error('O Gemini grátis está indisponível agora (erro ' + r.status + '). Use "Copiar e colar".');
        return r.json().then(function (j) {
          var t = j && j.candidates && j.candidates[0] && j.candidates[0].content && (j.candidates[0].content.parts || []).map(function (p) { return p.text || ''; }).join('');
          if (!t) throw new Error('O Gemini não devolveu texto.');
          return t.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
        });
      }, function () { throw new Error('Sem conexão com o Gemini grátis.'); });
  }
  function chamarGemini(cmd) {
    var chave = A.chaveIA();
    if (!chave) return chamarBatalhao(cmd, 'gemini-flash-latest');
    var modelo = encodeURIComponent(A.pref.gemini_modelo || 'gemini-flash-latest');
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modelo + ':generateContent', {
      method: 'POST', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: cmd.sistema }] },
        contents: [{ role: 'user', parts: [{ text: cmd.usuario }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
      })
    }).then(function (r) {
      if (r.status === 429) throw new Error('Limite gratuito do Gemini atingido. Tente mais tarde ou use o modo "Copiar e colar".');
      if (r.status === 400 || r.status === 403) throw new Error('Chave do Gemini recusada ou modelo indisponível. Confira em Configurações.');
      if (!r.ok) throw new Error('Erro ' + r.status + ' ao chamar o Gemini.');
      return r.json();
    }).then(function (j) {
      var t = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
      if (!t) throw new Error('O Gemini não devolveu texto.');
      return t;
    });
  }
  A.navegadorTemIA = function () {
    if (!('LanguageModel' in window)) return Promise.resolve('indisponivel');
    try { return window.LanguageModel.availability().catch(function () { return 'indisponivel'; }); } catch (e) { return Promise.resolve('indisponivel'); }
  };
  function chamarNavegador(cmd) {
    if (!('LanguageModel' in window)) return Promise.reject(new Error('Este navegador não tem IA embutida. Use o modo "Copiar e colar".'));
    return window.LanguageModel.create({ initialPrompts: [{ role: 'system', content: cmd.sistema }] })
      .then(function (s) { return s.prompt(cmd.usuario).then(function (t) { try { s.destroy(); } catch (e) { /* ignora */ } return t; }); });
  }

  // ---------------------------------------------------------- resposta
  A.lerResposta = function (texto, mapa) {
    var t = String(texto || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    var i = t.indexOf('{'), f = t.lastIndexOf('}');
    var obj = null;
    if (i >= 0 && f > i) { try { obj = JSON.parse(t.slice(i, f + 1)); } catch (e) { obj = null; } }
    if (!obj || !Array.isArray(obj.alteracoes)) return { livre: A.desanonimizar(t, mapa || []) };
    obj.alteracoes.forEach(function (a) { a.novo_texto = A.desanonimizar(String(a.novo_texto || ''), mapa || []); });
    if (obj.observacoes) obj.observacoes = A.desanonimizar(String(obj.observacoes), mapa || []);
    return obj;
  };
  /* Converte texto com ⟦lacunas⟧ em segmentos, mantendo o negrito se o parágrafo original era todo em negrito */
  A.textoParaSegs = function (txt, original) {
    var negrito = original && original.s.length && original.s.every(function (s) { return s.b || !s.t.trim(); });
    var segs = [], re = /⟦([^⟧]*)⟧/g, ult = 0, m;
    while ((m = re.exec(txt))) {
      if (m.index > ult) segs.push({ t: txt.slice(ult, m.index), b: negrito, hl: false });
      segs.push({ t: m[1], b: negrito, hl: true });
      ult = re.lastIndex;
    }
    if (ult < txt.length) segs.push({ t: txt.slice(ult), b: negrito, hl: false });
    segs.forEach(function (s) { if (/\[COMPLETAR[^\]]*\]/.test(s.t)) s.hl = true; });
    return segs.length ? segs : [{ t: '', b: false, hl: false }];
  };

  /* Diferença por palavras (LCS) para o comparativo antes/depois */
  A.diffPalavras = function (a, b) {
    var x = a.split(/(\s+)/), y = b.split(/(\s+)/), n = x.length, m = y.length;
    if (n * m > 400000) return '<del>' + A.esc(a) + '</del> <ins>' + A.esc(b) + '</ins>';
    var L = []; for (var i = 0; i <= n; i++) { L.push(new Uint16Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = ''; i = 0; j = 0;
    while (i < n && j < m) {
      if (x[i] === y[j]) { out += A.esc(x[i]); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) { out += '<del>' + A.esc(x[i]) + '</del>'; i++; }
      else { out += '<ins>' + A.esc(y[j]) + '</ins>'; j++; }
    }
    while (i < n) out += '<del>' + A.esc(x[i++]) + '</del>';
    while (j < m) out += '<ins>' + A.esc(y[j++]) + '</ins>';
    return out;
  };
})();
