/* Assistente Bizu: IA de conversa disponível em todas as telas, para tirar dúvidas e ajudar no que for necessário
   (procedimento, legislação, prazos, redação, revisão). Usa o mesmo modo de IA das Configurações (copiar e colar, Gemini
   com chave própria gratuita ou IA do navegador). Dados do procedimento só vão quando o usuário marca a opção e são anonimizados. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, esc = A.esc;
  var historico = []; // {role:'user'|'model', text}
  var pendenteCopiar = null;

  A.ASSISTENTE_SISTEMA = 'Você é o "Assistente Bizu", assessor do Núcleo de Justiça e Disciplina (NJD) do 34º BPM da Polícia Militar de Minas Gerais, ' +
    'com profundo conhecimento do MAPPA (Res. Conj. 4.220/2012 e alterações), do CEDM (Lei 14.310/2002), do CPPM, do CPM, do MAGEF (Res. 5.142/2021), ' +
    'do Manual de Polícia Judiciária Militar (BEPM 09/2024), das ICCPM/BM e dos Ofícios Circulares da Corregedoria. Ajuda encarregados, sindicantes e ' +
    'escrivães em qualquer procedimento: passos, prazos (dias corridos x úteis), tipificação, notificações, oitivas, defesa, relatório, solução e remessa. ' +
    'Responda em português, de forma objetiva e prática, em tópicos curtos quando ajudar. Cite o dispositivo (artigo, inciso, item) sempre que afirmar ' +
    'uma regra e, se não tiver certeza da redação ou da vigência, diga isso claramente e recomende conferir no MAPPA anotado ou com o NJD. NUNCA invente ' +
    'fatos, números de documentos ou dispositivos. Marcadores como [ENCARREGADO] ou [SINDICADO_1] substituem dados pessoais: use-os como estão. ' +
    'Quando o usuário pedir um texto de peça, entregue o texto pronto para colar, com lacunas entre ⟦ ⟧ onde faltar dado. ' +
    'O usuário costuma escrever em linguagem do dia a dia, com gírias, abreviações e erros de digitação: interprete a INTENÇÃO (use o histórico da conversa), ' +
    'traduza para os termos da doutrina e, se a pergunta for ambígua, diga como entendeu antes de responder. Use primeiro os trechos da BASE DO NJD e do ACERVO DA DOUTRINA OPERACIONAL (cite documento e página).';

  A.ATALHOS_ASSISTENTE = [
    'Qual é o próximo passo neste procedimento?',
    'Quais prazos estão correndo e como contá-los?',
    'Confira meus dados e aponte inconsistências',
    'Como tipificar este fato no CEDM?',
    'Quais nulidades devo evitar neste procedimento?',
    'Explique este procedimento do início ao fim'
  ];

  function contextoAtual() {
    if (!A.estado || !A.proc()) return { tela: 'escolha do procedimento', procedimentos_disponiveis: A.ORDEM.map(function (id) { return A.PROCS[id].sigla + ' – ' + A.PROCS[id].nome; }).join('; ') };
    var r = A.resumoParaIA(), feitos = A.passos().filter(function (p) { return A.estado.feitos[p.id]; }).map(function (p) { return p.titulo; });
    var pend = A.passos().filter(function (p) { return !A.estado.feitos[p.id] && !p.opcional; }).map(function (p) { return p.titulo; });
    r.pecas_prontas = feitos.join('; ') || 'nenhuma'; r.proximas_pecas = pend.slice(0, 6).join('; ');
    try { r.prazos = A.listaPrazos().map(function (p) { return p.rot + ': ' + new Date(p.lim).toLocaleDateString('pt-BR'); }).join('; '); } catch (e) { /* sem prazos */ }
    try { r.alertas_validador = A.validar().slice(0, 8).map(function (x) { return x.msg; }).join(' | '); } catch (e) { /* ignora */ }
    return r;
  }

  function montar(pergunta) {
    var incluir = $('#as-dados') && $('#as-dados').checked && A.estado;
    var mapa = A.estado && A.pref.anonimizar ? A.mapaAnonimizacao() : [];
    var ctx = 'CONTEXTO (tela atual do site): ' + JSON.stringify(incluir ? contextoAtual() : { procedimento: A.proc() ? A.proc().nome : 'nenhum aberto' });
    var base = A.buscarDuvidas ? A.buscarDuvidas(pergunta, A.estado ? A.estado.proc : '', 5).map(function (x, i) { return '[' + (i + 1) + '] P: ' + x.d.p + '\nR: ' + x.d.r + '\nBase: ' + x.d.b; }).join('\n\n') : '';
    var acv = A.buscarAcervo ? A.buscarAcervo(pergunta, 3) : [];
    var texto = ctx + (base ? '\n\nBASE DO NJD (trechos relacionados):\n' + base : '') +
      (acv.length ? '\n\nTRECHOS DO ACERVO DA DOUTRINA OPERACIONAL (cite documento e página ao usar):\n' + acv.map(function (a, i) { return '[A' + (i + 1) + '] ' + a.doc + ', p. ' + a.pag + ': ' + a.completo.slice(0, 800); }).join('\n\n') : '') +
      '\n\nPERGUNTA (como o usuário escreveu): ' + pergunta;
    if (mapa.length) texto = A.anonimizar(texto, mapa);
    return { texto: texto, mapa: mapa };
  }

  function render() {
    var el = $('#as-conversa'); if (!el) return;
    el.innerHTML = historico.length ? historico.map(function (m) {
      return '<div class="as-msg ' + (m.role === 'user' ? 'eu' : 'ia') + '"' + (m.role === 'user' ? '' : ' data-f34-bloco') + '>' + (m.role === 'user' ? esc(m.text) : formatar(m.text) + (window.F34 ? ' ' + F34.botaoLer('') : '')) + '</div>';
    }).join('') : '<p class="muted">Pergunte qualquer coisa sobre o procedimento, a legislação, prazos ou a redação das peças.</p>';
    el.scrollTop = el.scrollHeight;
  }
  function formatar(t) {
    return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/^#+\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*]\s+/gm, '• ').replace(/\n/g, '<br>');
  }

  A.abrirAssistente = function (perguntaInicial) {
    if (A.fecharDuvidas && !$('#tela-duvidas').hidden) A.fecharDuvidas();
    var p = $('#assistente'); p.hidden = false; $('#dv-fab').hidden = true; if (A.carregarAcervo) A.carregarAcervo();
    var modo = A.pref.ia; A.atualizarSeletoresIA();
    $('#as-config').hidden = modo !== 'off';
    $('#as-atalhos').innerHTML = A.ATALHOS_ASSISTENTE.map(function (a) { return '<button data-as-atalho="' + esc(a) + '">' + esc(a) + '</button>'; }).join('');
    $('#as-dados-l').hidden = !A.estado;
    render();
    if (perguntaInicial) { $('#as-pergunta').value = perguntaInicial; }
    setTimeout(function () { $('#as-pergunta').focus(); }, 50);
  };
  A.fecharAssistente = function () { $('#assistente').hidden = true; if ($('#tela-duvidas').hidden) $('#dv-fab').hidden = false; };

  function enviar(pergunta) {
    pergunta = String(pergunta || $('#as-pergunta').value).trim(); if (!pergunta) return;
    if (A.pref.ia === 'off') { A.toast('Escolha um modo de IA abaixo (o copiar e colar é grátis e não precisa de chave).', 6000); $('#as-config').hidden = false; return; }
    var m = montar(pergunta);
    historico.push({ role: 'user', text: pergunta });
    $('#as-pergunta').value = ''; render();
    if (A.pref.ia === 'copiar') {
      pendenteCopiar = m;
      $('#as-colar').hidden = false;
      var txt = 'INSTRUÇÕES:\n' + A.ASSISTENTE_SISTEMA + '\n\n' + m.texto;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { A.toast('Pergunta copiada. Abra o ' + ({ gemini: 'Gemini', chatgpt: 'ChatGPT', claude: 'Claude' }[A.pref.ia_colar] || 'Gemini') + ' (botão abaixo), cole e traga a resposta.', 6000); })
        .catch(function () { $('#as-resposta').value = txt; A.toast('Copie o texto da caixa, cole na IA e substitua pela resposta.', 6000); });
      return;
    }
    var hist = historico.slice(-10).map(function (h, i, arr) {
      var t = h.role === 'user' && i === arr.length - 1 ? m.texto : (m.mapa.length ? A.anonimizar(h.text, m.mapa) : h.text);
      return { role: h.role === 'user' ? 'user' : 'model', parts: [{ text: t }] };
    });
    $('#as-enviar').disabled = true; $('#as-enviar').textContent = 'Pensando…';
    var cmd = { sistema: A.ASSISTENTE_SISTEMA, usuario: m.texto, historico: hist, json: false, mapa: m.mapa };
    A.chamarIA(cmd).then(function (t) { historico.push({ role: 'model', text: A.desanonimizar(t, m.mapa) }); render(); })
      .catch(function (e) { historico.push({ role: 'model', text: '⚠️ ' + e.message }); render(); })
      .then(function () { $('#as-enviar').disabled = false; $('#as-enviar').textContent = 'Enviar'; });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'abrir-assistente' || b.dataset.abrirAssistente != null) A.abrirAssistente(b.dataset.abrirAssistente || '');
    if (b.id === 'as-fechar') A.fecharAssistente();
    if (b.id === 'as-enviar') enviar();
    if (b.dataset.asAtalho) enviar(b.dataset.asAtalho);
    if (b.id === 'as-limpar') { historico = []; render(); }
    if (b.id === 'as-processar') {
      var r = $('#as-resposta').value.trim(); if (!r) { A.toast('Cole a resposta da IA.'); return; }
      historico.push({ role: 'model', text: A.desanonimizar(r, pendenteCopiar ? pendenteCopiar.mapa : []) });
      $('#as-resposta').value = ''; $('#as-colar').hidden = true; render();
    }
    if (b.dataset.asModo) {
      if (!A.trocarIA(b.dataset.asModo === 'copiar' ? 'copiar:' + (A.pref.ia_colar || 'gemini') : b.dataset.asModo)) return;
      A.abrirAssistente();
    }
  });
  document.addEventListener('bizu-ia-trocada', function () { if (!$('#assistente').hidden) { $('#as-config').hidden = A.pref.ia !== 'off'; if (A.pref.ia !== 'copiar') $('#as-colar').hidden = true; } });
  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'as-pergunta' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); }
  });
})();
