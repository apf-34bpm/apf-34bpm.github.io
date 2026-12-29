/* Assistente de IA: 100% gratuito e opcional. Sem servidor do site no caminho.
   Modos: 'off' | 'copiar' (copiar e colar; IA preferida em pref.ia_colar) | 'gemini' (chave gratuita do próprio usuário) |
   'claude' (chave da API da Anthropic, paga por uso) | 'navegador' (IA do Chrome, experimental) */
(function () {
  'use strict';
  var A = window.APF;

  A.IA_BASE = 'Você é assistente de redação de peças de procedimentos administrativos e de Polícia Judiciária Militar da PMMG ' +
    '(Núcleo de Justiça e Disciplina do 34º BPM). Escreva em português formal, impessoal, na terceira pessoa, conforme o MAPPA ' +
    '(Res. Conj. 4.220/2012), o CEDM (Lei 14.310/2002), o CPPM, o CPM, o MAGEF e o Manual de PJM (BEPM 09/2024), conforme o procedimento. ' +
    'NUNCA invente fatos, nomes, horários, números de documentos ou artigos de lei. Use apenas os dados fornecidos; onde faltar informação, ' +
    'escreva [COMPLETAR: descrição]. Não altere nomes, postos, números de polícia, datas e horas, a menos que o pedido peça isso. ' +
    'Preserve a estrutura da peça e os blocos de assinatura. Marcadores entre colchetes como [ENCARREGADO] ou [TESTEMUNHAS_1] substituem ' +
    'dados pessoais: mantenha-os exatamente como estão. Trechos entre ⟦ e ⟧ são lacunas a redigir: ao preenchê-las, remova os símbolos ⟦ ⟧; ' +
    'se deixar algo por preencher, mantenha-o entre ⟦ ⟧.';
  A.IA_SISTEMA = A.IA_BASE + ' Responda SOMENTE com JSON válido no formato {"alteracoes":[{"id":"p3","novo_texto":"..."}],"observacoes":"..."}, ' +
    'incluindo apenas os parágrafos alterados.';

  A.IA_ATALHOS = [
    'Preencha os trechos em amarelo com base nos dados do procedimento, sem inventar fatos',
    'Revise linguagem, concordância e formalidade, sem mudar o sentido',
    'Confira a coerência de datas, prazos e nomes e aponte problemas em observacoes',
    'Organize o texto ditado no formato de termo ("respondeu que..."), sem acrescentar fatos',
    'Redija a análise das provas e das teses de defesa com base nos dados, sem inventar fatos',
    'Fundamente a conclusão com a legislação aplicável ao procedimento'
  ];

  // ---------------------------------------------------------- anonimização
  /* Cada forma de cada nome tem o seu próprio marcador, que volta exatamente igual (antes, partes do nome do reclamante
     contaminavam outros nomes, como o do pai, e o posto saía duplicado). Só palavras inteiras são trocadas. */
  A.mapaAnonimizacao = function () {
    var e = A.estado, d = e.dados, pares = [], vistos = {};
    function add(valor, marc) {
      valor = String(valor || '').trim(); var k = valor.toLowerCase();
      if (valor.length < 3 || vistos[k]) return; vistos[k] = 1; pares.push([valor, marc]);
    }
    function pessoa(m, rot) {
      if (!m) return;
      if (m.nome) {
        var nome = A.fmt.nome ? A.fmt.nome(m.nome) : String(m.nome).trim(), c = A.ctxPessoa(m);
        if (m.posto) { add(A.fmt.pn(m), '[' + rot + '_POSTO_NOME]'); add(c.ass, '[' + rot + '_ASSINATURA]'); }
        add(nome, '[' + rot + ']');
        var k = 0;
        nome.split(/\s+/).forEach(function (pt) { if (pt.length >= 4 && !/^(dos|das|de|da|do)$/i.test(pt)) add(pt, '[' + rot + '_NOME' + (++k) + ']'); });
      }
      add(m.num, '[NUM_' + rot + ']');
      var dg = String(m.cpf || '').replace(/\D/g, '');
      if (dg.length === 11) { add(dg.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'), '[CPF_' + rot + ']'); add(dg, '[CPF_' + rot + ']'); } else add(m.cpf, '[CPF_' + rot + ']'); add(m.endereco, '[ENDERECO_' + rot + ']'); add(m.telefone, '[TELEFONE_' + rot + ']');
    }
    var p = A.proc();
    (p.grupos || []).forEach(function (g) {
      var R = g.k.toUpperCase();
      if (g.lista) (e.grupos[g.k] || []).forEach(function (x, i) { pessoa(x, R + '_' + (i + 1)); });
      else pessoa(e.grupos[g.k] || {}, R);
    });
    ['reclamante', 'autoridade', 'destinatario'].forEach(function (k) { if (d[k]) add(d[k], '[' + k.toUpperCase() + ']'); });
    add(d.reds, '[REDS]'); add(d.portaria, '[PORTARIA]'); add(A.unidade.cmt, '[COMANDANTE]');
    pares.sort(function (a, b) { return b[0].length - a[0].length; });
    return pares;
  };
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  A.anonimizar = function (txt, pares) {
    txt = String(txt || '');
    pares.forEach(function (p) {
      txt = txt.replace(new RegExp('(^|[^\\p{L}\\p{N}])(' + escRe(p[0]) + ')(?![\\p{L}\\p{N}])', 'giu'), function (_, a) { return a + p[1]; });
    });
    /* CPF e RG que só aparecem no documento: marcador próprio, guardado no mapa para voltar intacto */
    function guarda(v, tipo) {
      var ja = pares.filter(function (p) { return p[0] === v && /_DOC\d+\]$/.test(p[1]); })[0]; if (ja) return ja[1];
      var marc = '[' + tipo + '_DOC' + (pares.filter(function (p) { return /_DOC\d+\]$/.test(p[1]); }).length + 1) + ']'; pares.push([v, marc]); return marc;
    }
    return txt.replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, function (v) { return guarda(v, 'CPF'); })
      .replace(/\bMG-?\d{1,2}\.?\d{3}\.?\d{3}\b/gi, function (v) { return guarda(v, 'RG'); });
  };
  A.desanonimizar = function (txt, pares) {
    txt = String(txt || '');
    var feito = {};
    pares.forEach(function (p) { if (feito[p[1]]) return; feito[p[1]] = 1; txt = txt.split(p[1]).join(p[0]); });
    return A.tirarPostoRepetido(txt);
  };
  /* "Asp a Of PM Asp a Of PM Fulano" ou "Fulano, Asp a Of PM, Asp a Of PM" → uma vez só (a IA às vezes repete o posto) */
  A.tirarPostoRepetido = function (txt) {
    var alt = (A.POSTOS || []).concat(['Asp Of', 'Asp. Of.', 'Aspirante a Oficial'])
      .map(function (x) { return escRe(x).replace(/\\?\s+|\\ /g, '\\s+').replace(/º/g, '[º°o]?'); })
      .sort(function (a, b) { return b.length - a.length; }).join('|');
    var P = '(?:' + alt + ')\\s+PM';
    txt = String(txt || '').replace(new RegExp('(?:' + P + '\\s*,?\\s+)+(' + P + '\\s+)', 'gi'), '$1');
    return txt.replace(new RegExp('(,\\s*' + P + ')(?:\\s*,\\s*' + P + ')+(?![\\p{L}])', 'giu'), '$1');
  };

  // ---------------------------------------------------------- dados do procedimento para a IA (sem dados pessoais além dos nomes, que são anonimizados)
  A.resumoParaIA = function () {
    var p = A.proc(), e = A.estado, d = e.dados, c = A.contexto(), out = { procedimento: p.nome + ' (' + p.sigla + ')', legislacao: (p.legislacao || []).join('; ') };
    (p.campos || []).forEach(function (f) { var v = d[f.k]; if (v) out[f.rot] = f.tipo === 'date' ? A.fmt.dataBR(v) : v; });
    (p.grupos || []).forEach(function (g) {
      if (g.lista) { var l = (e.grupos[g.k] || []).filter(function (x) { return x.nome; }).map(function (x) { return A.ctxPessoa(x).posto_nome; }); if (l.length) out[g.rot + '(s)'] = l.join('; '); }
      else if (c[g.k]) out[g.rot] = c[g.k];
    });
    out.unidade = c.unidade;
    return out;
  };

  // ---------------------------------------------------------- normas da Doutrina Operacional ligadas ao fato (BASE 34)
  var dcache = { chave: null, texto: '', itens: [] }, dpend = null;
  function textoDoFato() { var d = A.estado && A.estado.dados || {}; return Object.keys(d).map(function (k) { return typeof d[k] === 'string' && d[k].length > 30 ? d[k] : ''; }).join(' '); }
  A.prepararDoutrina = function () {
    var t = textoDoFato(); if (t.length < 40 || !window.F34 || !F34.base34) return Promise.resolve(dcache);
    var chave = t.length + ':' + t.slice(0, 80);
    if (dcache.chave === chave) return Promise.resolve(dcache);
    if (dpend && dpend.chave === chave) return dpend.p;
    dpend = { chave: chave, p: F34.base34().then(function (B) {
      if (!B.temasDoFato(t).length) return (dcache = { chave: chave, texto: '', itens: [] });
      return B.trechosDoCaso(t, { limite: 8 }).then(function (r) { return (dcache = { chave: chave, texto: B.textoParaIA(r.itens, 700), itens: r.itens, temas: r.temas }); });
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
    var dados = A.resumoParaIA();
    dados.peca = A.modelo(idPeca).titulo;
    var dout = A.doutrinaDoCaso();   // trechos das normas (bastão, agentes químicos, algemas…) já buscados para este fato
    var corpo = 'PEDIDO: ' + pedido + '\n\nDADOS DO PROCEDIMENTO:\n' + JSON.stringify(dados, null, 1) +
      '\n\nPARÁGRAFOS DA PEÇA (altere apenas o necessário):\n' + JSON.stringify(lista, null, 1) + dout;
    if (anon) corpo = A.anonimizar(corpo, mapa);
    return { sistema: A.IA_SISTEMA, usuario: corpo, mapa: mapa, json: true };
  };
  A.comandoParaColar = function (cmd) {
    return 'INSTRUÇÕES (siga à risca):\n' + cmd.sistema + '\n\n' + cmd.usuario;
  };

  // ---------------------------------------------------------- provedores
  /* Claude da conta: só existe quando o Bizu é aberto dentro do Claude (artefato). */
  var CAP = (window.claude && window.claude.use) ? function (n) { return window.claude.use(n).catch(function () { return null; }); } : null;
  A.temConta = !!CAP;
  function chamarConta(cmd) {
    return CAP('sample').then(function (sample) {
      if (!sample) throw new Error('O Claude da conta não está disponível aqui. Troque de IA no seletor.');
      var conversa = (cmd.historico || [{ role: 'user', parts: [{ text: cmd.usuario }] }]).map(function (h) {
        var t = (h.parts || []).map(function (p) { return p.text || ''; }).join('');
        return t ? (h.role === 'model' ? 'ASSISTENTE: ' : 'USUÁRIO: ') + t : '';
      }).filter(Boolean);
      var prompt = 'INSTRUÇÕES (siga à risca):\n' + cmd.sistema + (cmd.json === false ? '' : '\n\nResponda SOMENTE com um objeto JSON válido, sem nenhum texto antes ou depois.') +
        '\n\n' + (conversa.length > 1 ? 'CONVERSA ATÉ AGORA (responda à última mensagem do usuário):\n' + conversa.join('\n\n') : (cmd.usuario || conversa.join('')));
      return sample(prompt, { modelTier: 'default' }).then(function (r) { var t = r && r.text; if (!t) throw new Error('O Claude não devolveu texto.'); return t; });
    });
  }
  A.chamarIA = function (cmd) {
    if (A.pref.ia === 'conta' || (CAP && (A.pref.ia === 'claude' || A.pref.ia === 'gemini' || A.pref.ia === 'navegador'))) return chamarConta(cmd);
    if (A.pref.ia === 'gemini') return chamarGemini(cmd);
    if (A.pref.ia === 'claude') return chamarClaude(cmd);
    if (A.pref.ia === 'navegador') return chamarNavegador(cmd);
    return Promise.reject(new Error('Modo copiar e colar: use os botões abaixo.'));
  };
  /* Gemini do batalhão: sem chave do usuário, os pedidos passam pelo intermediário do 34º BPM no Cloudflare
     (chave gratuita guardada lá, só aceita pedidos de apf-34bpm.github.io). */
  var PROXY_SITE = 'https://ia-releases-34bpm.ferramentas34bpm.workers.dev/';
  A.PROXY_SITE = PROXY_SITE;
  function chamarBatalhao(cmd, modelo) {
    var texto = 'INSTRUÇÕES (siga à risca):\n' + cmd.sistema + (cmd.json === false ? '' : '\n\nResponda SOMENTE com um objeto JSON válido, sem texto antes ou depois.') + '\n\n' + cmd.usuario;
    return fetch(PROXY_SITE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelo: modelo, contents: [{ role: 'user', parts: [{ text: texto }] }] }) })
      .then(function (r) {
        if ((r.status === 429 || r.status >= 500) && modelo !== 'gemini-flash-lite-latest') return chamarBatalhao(cmd, 'gemini-flash-lite-latest');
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
        contents: cmd.historico || [{ role: 'user', parts: [{ text: cmd.usuario }] }],
        generationConfig: cmd.json === false ? { temperature: 0.3 } : { responseMimeType: 'application/json', temperature: 0.2 }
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
  function chamarClaude(cmd) {
    var chave = A.chaveClaude();
    if (!chave) return Promise.reject(new Error('Informe a chave da API do Claude (console.anthropic.com) no seletor de IA ou em Configurações.'));
    // histórico no formato do Gemini -> formato do Claude (papéis alternados, começando pelo usuário)
    var msgs = [];
    (cmd.historico || [{ role: 'user', parts: [{ text: cmd.usuario }] }]).forEach(function (h) {
      var role = h.role === 'model' ? 'assistant' : 'user', t = (h.parts || []).map(function (p) { return p.text || ''; }).join('');
      if (!t) return;
      if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += '\n\n' + t; else msgs.push({ role: role, content: t });
    });
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    var sistema = cmd.sistema + (cmd.json === false ? '' : '\n\nResponda SOMENTE com um objeto JSON válido, sem nenhum texto antes ou depois.');
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', referrerPolicy: 'no-referrer',
      headers: { 'content-type': 'application/json', 'x-api-key': chave, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: A.pref.claude_modelo || 'claude-sonnet-5-5', max_tokens: 4096, temperature: cmd.json === false ? 0.3 : 0.2, system: sistema, messages: msgs })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        var msg = j && j.error && j.error.message ? ' (' + j.error.message + ')' : '';
        if (r.status === 401) throw new Error('Chave do Claude recusada. Confira no seletor de IA ou em Configurações.');
        if (r.status === 429) throw new Error('Limite de uso do Claude atingido. Tente mais tarde ou troque de IA no seletor.');
        if (r.status === 400 && /credit/i.test(msg)) throw new Error('Sem créditos na conta da API do Claude. Adicione créditos em console.anthropic.com ou troque de IA.');
        if (!r.ok) throw new Error('Erro ' + r.status + ' ao chamar o Claude' + msg + '.');
        var t = (j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
        if (!t) throw new Error('O Claude não devolveu texto.');
        return t;
      });
    });
  }

  // ---------------------------------------------------------- seletor de IA (Dúvidas, Assistente, peças)
  var LINKS = { gemini: ['Gemini', 'https://gemini.google.com/app'], chatgpt: ['ChatGPT', 'https://chatgpt.com/'], claude: ['Claude', 'https://claude.ai/new'] };
  A.OPCOES_IA = [
    ['gemini', '✨ Gemini grátis'], ['claude', '🟠 Claude (automático, chave paga)'],
    ['copiar:claude', '📋 Copiar e colar no Claude'], ['copiar:gemini', '📋 Copiar e colar no Gemini'], ['copiar:chatgpt', '📋 Copiar e colar no ChatGPT'],
    ['navegador', '🧪 IA do navegador'], ['off', '⛔ IA desligada']];
  if (CAP) A.OPCOES_IA = [['conta', '🟣 Claude da sua conta (automático, recomendado)'], ['levar', '✨ Gemini grátis (abre no site do batalhão)']].concat(A.OPCOES_IA.filter(function (o) { return ['gemini', 'claude', 'navegador'].indexOf(o[0]) < 0; }));
  A.valorIA = function () { return A.pref.ia === 'copiar' ? 'copiar:' + (A.pref.ia_colar || 'gemini') : A.pref.ia; };
  A.nomeIA = function () { var v = A.valorIA(), o = A.OPCOES_IA.filter(function (x) { return x[0] === v; })[0]; return o ? o[1].replace(/^\S+\s/, '') : v; };
  A.htmlSeletorIA = function () {
    return '<select class="ia-sel" aria-label="Escolher a IA" title="Trocar de IA">' + A.OPCOES_IA.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>';
  };
  A.htmlLinksIA = function (cls, pre) {
    var pref = A.pref.ia_colar || 'gemini', ordem = [pref].concat(['gemini', 'chatgpt', 'claude'].filter(function (k) { return k !== pref; }));
    return ordem.map(function (k, i) { return '<a class="' + (i === 0 ? cls.replace(/\bsec\b/, '') : cls) + '" href="' + LINKS[k][1] + '" target="_blank" rel="noopener">' + (pre || '') + LINKS[k][0] + '</a>'; }).join('');
  };
  A.atualizarSeletoresIA = function () {
    var v = A.valorIA();
    Array.prototype.forEach.call(document.querySelectorAll('.ia-sel'), function (s) { s.value = v; });
    Array.prototype.forEach.call(document.querySelectorAll('.ia-links'), function (d) { d.innerHTML = A.htmlLinksIA(d.dataset.cls || 'btn sec mini', d.dataset.pre || ''); });
  };
  A.trocarIA = function (v) {
    if (v === 'levar') { A.levarAoSite(); return false; }
    var modo = v.split(':')[0], alvo = v.split(':')[1];
    if (CAP && (modo === 'claude' || modo === 'gemini' || modo === 'navegador')) modo = 'conta';  // dentro do Claude não há chave: usa a conta
    if (modo === 'conta') A.pref.ia_termo = true;
    if (modo !== 'off' && !A.pref.ia_termo) { A.confirmar('Ao usar a IA, o texto vai para o serviço de IA que VOCÊ escolher, conforme os termos dele. Nomes, números, REDS, CPF e RG são anonimizados antes do envio. Concorda?', function () { A.pref.ia_termo = true; A.salvarPref && A.salvarPref(); A.trocarIA(v); }); return false; }
    if (modo === 'gemini' && !A.chaveIA()) A.toast('Usando o Gemini grátis, sem chave.', 4000);
    if (modo === 'claude' && !A.chaveClaude()) {
      var c = window.prompt('Cole a chave da API do Claude (crie em console.anthropic.com → API Keys).\nAtenção: a API do Claude é PAGA por uso (créditos na conta). Sem créditos, use "Copiar e colar no Claude", que é grátis.');
      if (!c) { A.toast('Sem a chave, use "Copiar e colar no Claude" (grátis).', 6000); return false; }
      A.definirChaveClaude(c.trim());
    }
    if (modo !== 'off') A.pref.ia_termo = true;
    A.pref.ia = modo; if (alvo) A.pref.ia_colar = alvo; A.salvarPref();
    A.atualizarSeletoresIA();
    A.toast('IA: ' + A.nomeIA() + ((modo === 'gemini' || modo === 'claude') && !A.pref.persistir ? '. A chave vale até fechar a aba; para guardá-la, ative "Manter os dados neste aparelho" em ⚙️.' : ''), 6000);
    document.dispatchEvent(new CustomEvent('bizu-ia-trocada'));
    return true;
  };
  document.addEventListener('change', function (e) {
    if (!e.target.classList || !e.target.classList.contains('ia-sel')) return;
    if (!A.trocarIA(e.target.value)) A.atualizarSeletoresIA();
  });
  document.addEventListener('DOMContentLoaded', function () {
    if (CAP && (A.pref.ia === 'off' || ['gemini', 'claude', 'navegador'].indexOf(A.pref.ia) >= 0)) { A.pref.ia = 'conta'; A.pref.ia_termo = true; }
    Array.prototype.forEach.call(document.querySelectorAll('.ia-sel-slot'), function (s) { s.innerHTML = A.htmlSeletorIA(); });
    A.atualizarSeletoresIA();
  });

  // ---------------------------------------------------------- levar o procedimento ao site do batalhão (Gemini grátis)
  // Dentro do Claude a página não alcança o servidor do Gemini grátis. O procedimento vai compactado
  // no endereço, depois do "#": essa parte não é enviada a nenhum servidor, só lida pelo site ao abrir.
  A.SITE_BIZU = 'https://apf-34bpm.github.io/bizu-do-encarregado/';
  function b64url(u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function fluxo(dados, t) { return new Response(new Blob([dados]).stream().pipeThrough(t)); }
  A.levarAoSite = function () {
    if (!A.estado) { A.toast('Abra um procedimento primeiro. O Gemini grátis funciona no site do batalhão: ' + A.SITE_BIZU, 8000); return; }
    if (!window.CompressionStream) { A.toast('Este navegador não consegue levar o procedimento. Abra ' + A.SITE_BIZU, 8000); return; }
    var janela = document.getElementById('cc-arq') ? 'concluir' : document.getElementById('ct-arqs') ? 'certidoes' : document.getElementById('imp-arq') ? 'importar' : '';
    var est = JSON.parse(JSON.stringify(A.estado)), montar = function (e) { return JSON.stringify({ v: 1, proc: e.proc, estado: e, unidade: A.unidade, abrir: janela }); };
    var gerar = function (txt) { return fluxo(txt, new CompressionStream('gzip')).arrayBuffer().then(function (b) { return A.SITE_BIZU + '#levar=' + b64url(new Uint8Array(b)); }); };
    gerar(montar(est)).then(function (url) {
      if (url.length < 1900000) return url;
      Object.keys(est.pecas || {}).forEach(function (k) { if (est.pecas[k]) delete est.pecas[k].historico; });   // sem o "desfazer" das peças, que pesa
      return gerar(montar(est));
    }).then(function (url) {
      if (url.length >= 1900000) { A.toast('O procedimento está grande demais para levar pelo endereço. Use o Claude da sua conta.', 8000); return; }
      var sigla = (A.proc && A.proc().sigla) || '';
      A.abrirJanela('<h2>✨ Usar o Gemini grátis</h2><p>Aqui dentro do Claude a página não consegue falar com o Gemini grátis do batalhão. O botão abaixo abre o <b>site do Bizu</b> em outra aba já com este ' + sigla + ' (dados e peças)' + (janela ? ' e reabre a mesma janela' : '') + '.</p>' +
        '<ul class="muted"><li>Os <b>arquivos</b> (documentos, fotos, vídeos) precisam ser escolhidos de novo lá.</li><li>O procedimento vai só no endereço, depois do “#”, que não é enviado a nenhum servidor.</li><li>O que você fizer lá fica lá: para voltar a usar aqui, siga no site ou refaça aqui.</li></ul>' +
        '<div class="acoes-linha"><a class="btn" href="' + url + '" target="_blank" rel="noopener" id="levar-ir">↗ Abrir no site do batalhão</a><button class="btn sec" id="levar-voltar">Voltar</button></div>');
      var v = document.getElementById('levar-voltar'); if (v) v.onclick = function () { A.fecharJanela(); if (janela === 'concluir') A.abrirConcluir(); else if (janela === 'certidoes') A.abrirCertidoes(); else if (janela === 'importar') A.abrirImportar(); };
    }).catch(function (e) { A.toast('Não consegui preparar o procedimento: ' + (e.message || e), 7000); });
  };
  A.receberLevado = function (h) {
    var m = String(h || location.hash).match(/^#levar=([\w-]+)/); if (!m) return false;
    if (/^#levar=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    var s = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin; try { bin = atob(s); } catch (e) { A.toast('O endereço chegou incompleto.'); return true; }
    var u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    fluxo(u8, new DecompressionStream('gzip')).text().then(function (t) {
      var p = JSON.parse(t); if (!p || !A.PROCS[p.proc]) throw new Error('procedimento desconhecido');
      var sig = A.PROCS[p.proc].sigla || p.proc, ja = A.emAndamento(p.proc);
      A.confirmar('Trazer o ' + sig + ' que estava no Bizu do Claude para este aparelho?' + (ja ? ' O ' + sig + ' que já está aqui será substituído.' : ''), function () {
        if (p.unidade) { A.unidade = p.unidade; A.salvarUnidade(); }
        A.estado = Object.assign(A.novoEstado(p.proc), p.estado); A.salvar();
        A.entrarProc(p.proc);
        var abrir = function () {
          if (p.abrir === 'concluir') A.abrirConcluir(); else if (p.abrir === 'certidoes') A.abrirCertidoes(); else if (p.abrir === 'importar') A.abrirImportar();
          A.toast('✔ ' + sig + ' trazido do Claude. IA: Gemini grátis.' + (p.abrir ? ' Escolha os arquivos de novo.' : ''), 8000);
        };
        if (A.pref.ia === 'gemini') abrir();
        else { document.addEventListener('bizu-ia-trocada', function f() { document.removeEventListener('bizu-ia-trocada', f); abrir(); }); if (A.trocarIA('gemini')) { /* já disparou */ } }
      });
    }).catch(function () { A.toast('Não consegui abrir o procedimento enviado pelo Claude.', 7000); });
    return true;
  };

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
