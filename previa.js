/* Pré-visualização fiel à folha-modelo, edição direta e IA na peça. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;
  var atual = null, selecionado = null, pendente = null;

  // ---------------------------------------------------------- HTML da folha
  A.htmlFolha = function (id, opts) {
    opts = opts || {};
    var cab = A.cabecalho(), pars = opts.preencher === false ? A.preencher(id, false) : A.paragrafosDa(id);
    var h = '<div class="cab"><img src="escudo_folha.png" alt=""><div>POLÍCIA MILITAR DE MINAS GERAIS<br>' + esc(cab.cmd || '—') + '<br>' +
      esc(cab.uni || '—') + '<br>' + esc(cab.port) + '</div></div>';
    h += pars.map(function (p) {
      var txt = A.textoPar(p), cls = [p.a, p.i ? 'ind' : '', /^_{10,}$/.test(txt.trim()) ? 'ass' : ''].join(' ');
      var inner = p.s.map(function (s) {
        var t = esc(s.t); if (s.b) t = '<b>' + t + '</b>';
        if (s.vazio) return '<mark class="vazio" data-campo="' + esc(s.vazio) + '" title="Campo não preenchido: ' + esc(s.vazio) + '">' + t + '</mark>';
        return s.hl && !opts.semDestaque ? '<mark>' + t + '</mark>' : t;
      }).join('');
      return '<p class="' + cls + '" data-id="' + p.id + '"' + (opts.editavel ? ' contenteditable="true" spellcheck="true"' : '') + '>' + inner + '</p>';
    }).join('');
    var m = window.MODELOS[id];
    if (opts.incluirOrientacao && m.orientacao) h += '<p class="j"><mark><b>ORIENTAÇÃO DO SISTEMA (apague antes de imprimir): </b>' + esc(m.orientacao) + '</mark></p>';
    return h;
  };

  /* Lê um parágrafo editado de volta para segmentos (negrito e destaque preservados) */
  function lerPar(el) {
    var segs = [];
    (function walk(n, b, hl) {
      n.childNodes.forEach(function (c) {
        if (c.nodeType === 3) { if (c.nodeValue) segs.push({ t: c.nodeValue, b: b, hl: hl }); return; }
        if (c.nodeType !== 1) return;
        var tag = c.tagName;
        if (tag === 'BR') { segs.push({ t: ' ', b: b, hl: hl }); return; }
        walk(c, b || tag === 'B' || tag === 'STRONG', hl || tag === 'MARK');
      });
    })(el, false, false);
    var out = [];
    segs.forEach(function (s) { var u = out[out.length - 1]; if (u && u.b === s.b && u.hl === s.hl) u.t += s.t; else out.push(s); });
    return out.length ? out : [{ t: '', b: false, hl: false }];
  }

  // ---------------------------------------------------------- abrir / navegar
  function lista() { return A.passos().filter(function (p) { return p.modelo; }); }
  A.abrirPrevia = function (id) {
    var ps = lista(); if (!ps.length) return;
    atual = id || atual || ps[0].modelo; if (!ps.some(function (p) { return p.modelo === atual; })) atual = ps[0].modelo;
    $('#previa').hidden = false; document.body.style.overflow = 'hidden';
    render();
  };
  A.fecharPrevia = function () { $('#previa').hidden = true; document.body.style.overflow = ''; A.atualizarTudo && A.atualizarTudo(); };
  function render() {
    var ps = lista(), fases = {};
    window.FASES.forEach(function (f) { fases[f.id] = f.titulo; });
    var h = '', fAnt = '';
    ps.forEach(function (p) {
      if (p.fase !== fAnt) { h += '<h4>' + esc(fases[p.fase]) + '</h4>'; fAnt = p.fase; }
      var st = A.estado.feitos[p.id] ? '✅' : (A.estado.pecas[p.modelo] && A.estado.pecas[p.modelo].paragrafos ? '✏️' : '');
      h += '<button data-pv="' + p.modelo + '" class="' + (p.modelo === atual ? 'atual' : '') + '">' + esc(p.titulo) + '<span class="st">' + st + '</span></button>';
    });
    $('#previa-lista').innerHTML = h;
    var passo = ps.filter(function (p) { return p.modelo === atual; })[0];
    $('#pv-titulo').textContent = passo ? passo.titulo : window.MODELOS[atual].titulo;
    $('#pv-dica').innerHTML = window.MODELOS[atual].orientacao ? '💡 ' + esc(window.MODELOS[atual].orientacao) : '';
    $('#pv-folha').innerHTML = A.htmlFolha(atual, { editavel: true });
    selecionado = null; $('#ia-diff').hidden = true; pendente = null; prepararIA();
  }
  function mover(d) { var ps = lista().map(function (p) { return p.modelo; }); var i = ps.indexOf(atual) + d; if (i >= 0 && i < ps.length) { atual = ps[i]; render(); } }

  function salvarEdicao(el) {
    var pars = A.paragrafosDa(atual).map(function (p) { return JSON.parse(JSON.stringify(p)); });
    var p = pars.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!p) return;
    var novo = lerPar(el);
    if (JSON.stringify(novo.map(function (s) { return s.t; }).join('')) === JSON.stringify(A.textoPar(p))) return;
    p.s = novo; A.salvarPeca(atual, pars, 'edição manual');
  }

  // ---------------------------------------------------------- IA
  function prepararIA() {
    var modo = A.pref.ia;
    $('#pv-ia').hidden = false;
    var nomes = { off: 'desligada (ative em ⚙️ Configurações)', copiar: 'modo copiar e colar (grátis)', gemini: 'Gemini com sua chave gratuita', navegador: 'IA do navegador (experimental)' };
    $('#ia-modo-txt').textContent = '· ' + nomes[modo];
    var on = modo !== 'off';
    $('#ia-atalhos').innerHTML = on ? A.IA_ATALHOS.map(function (a) { return '<button data-atalho="' + esc(a) + '">' + esc(a) + '</button>'; }).join('') : '';
    $('#ia-pedido').disabled = !on; $('#ia-aplicar').disabled = !on;
    $('#ia-aplicar').textContent = modo === 'copiar' ? 'Preparar comando' : 'Aplicar com IA';
    $('#ia-colar').hidden = true;
    var d = A.destinoIA(modo), box = $('#ia-destino');
    if (box) {
      box.className = 'ia-destino' + (d.alerta ? ' alerta' : '');
      box.innerHTML = '<span>' + d.ic + ' <b>Para onde vai o texto:</b> ' + esc(d.txt) + '</span>' + (d.anon ? '<span>' + esc(d.anon) + '</span>' : '') +
        (on ? '<details id="ia-ver"><summary>👁 Ver exatamente o que será enviado</summary><pre id="ia-ver-txt"></pre></details>' : '');
      var det = $('#ia-ver');
      if (det) det.addEventListener('toggle', function () {
        if (!det.open) return;
        var ids = escopo(); if (ids === false) { det.open = false; return; }
        var c = A.montarComando(atual, ($('#ia-pedido').value || '(o seu pedido)').trim(), ids);
        $('#ia-ver-txt').textContent = A.comandoParaColar(c);
      });
    }
  }
  function escopo() {
    var e = ($$('input[name="ia-escopo"]').filter(function (r) { return r.checked; })[0] || {}).value;
    if (e === 'selecao') { if (!selecionado) { A.toast('Clique num parágrafo da peça para selecioná-lo.'); return false; } return [selecionado]; }
    return null;
  }
  function garantirTermo() {
    if (A.pref.ia_termo) return true;
    var ok = window.confirm('TERMO DE CIÊNCIA – ASSISTENTE DE IA\n\nAo usar a IA, o texto da peça e os dados necessários saem deste aparelho e vão para o serviço de IA que VOCÊ escolheu (Gemini, ChatGPT, Claude ou outro), conforme os termos desse serviço. Planos gratuitos podem usar o conteúdo para treinar modelos.\n\nCom "Anonimizar" ligado (padrão), nomes, números de polícia, REDS, CPF e RG são trocados por marcadores antes do envio e restaurados na volta.\n\nO Sistema APF não tem servidor e não guarda nada.\n\nVocê está ciente e concorda?');
    if (ok) { A.pref.ia_termo = true; A.salvarPref(); }
    return ok;
  }
  var cmdAtual = null;
  function pedirIA(pedido) {
    pedido = (pedido || $('#ia-pedido').value).trim();
    if (!pedido) { A.toast('Escreva o que a IA deve fazer.'); return; }
    if (!garantirTermo()) return;
    var ids = escopo(); if (ids === false) return;
    if (!pedirIA.esperou && A.prepararDoutrina) {   // busca antes as normas ligadas ao fato (até 10 s), para a IA fundamentar
      pedirIA.esperou = true; $('#ia-aplicar').disabled = true; $('#ia-aplicar').textContent = 'Buscando normas…';
      Promise.race([A.prepararDoutrina(), new Promise(function (ok) { setTimeout(ok, 10000); })]).then(function () { $('#ia-aplicar').disabled = false; $('#ia-aplicar').textContent = 'Aplicar com IA'; pedirIA(pedido); });
      return;
    }
    pedirIA.esperou = false;
    cmdAtual = A.montarComando(atual, pedido, ids);
    if (A.pref.ia === 'copiar') { $('#ia-colar').hidden = false; $('#ia-resposta').value = ''; A.toast('Comando pronto. Clique em "Copiar comando".'); return; }
    $('#ia-aplicar').disabled = true; $('#ia-aplicar').textContent = 'Pensando…';
    A.chamarIA(cmdAtual).then(function (t) { mostrarDiff(A.lerResposta(t, cmdAtual.mapa)); })
      .catch(function (e) { A.toast(e.message, 7000); })
      .then(function () { $('#ia-aplicar').disabled = false; $('#ia-aplicar').textContent = 'Aplicar com IA'; });
  }
  function mostrarDiff(res) {
    var pars = A.paragrafosDa(atual), box = $('#ia-diff');
    if (res.livre !== undefined) {
      var alvo = selecionado || (pars.filter(function (p) { return p.s.some(function (s) { return s.hl; }); })[0] || {}).id;
      if (!alvo) { A.toast('Resposta fora do formato. Selecione um parágrafo e tente de novo.'); return; }
      res = { alteracoes: [{ id: alvo, novo_texto: res.livre }], observacoes: 'Resposta em texto livre aplicada ao parágrafo ' + alvo + '.' };
    }
    var alts = res.alteracoes.filter(function (a) { return pars.some(function (p) { return p.id === a.id; }); });
    pendente = alts;
    if (!alts.length) { box.hidden = false; box.innerHTML = '<p class="muted">A IA não propôs alterações. ' + esc(res.observacoes || '') + '</p>'; return; }
    box.hidden = false;
    box.innerHTML = '<div class="acoes-linha"><b>Comparativo (' + alts.length + ' parágrafo(s))</b><button class="btn mini" id="diff-tudo">✔ Aceitar tudo</button><button class="btn sec mini" id="diff-nada">✕ Descartar</button></div>' +
      (res.observacoes ? '<p class="muted">📝 ' + esc(res.observacoes) + '</p>' : '') +
      alts.map(function (a, k) {
        var p = pars.filter(function (x) { return x.id === a.id; })[0];
        var antes = p.s.map(function (s) { return s.hl ? '⟦' + s.t + '⟧' : s.t; }).join('');
        return '<div class="diff-par" data-k="' + k + '"><small class="muted">' + a.id + '</small><div>' + A.diffPalavras(antes, a.novo_texto) + '</div>' +
          '<div class="acoes-linha"><button class="btn mini" data-aceitar="' + k + '">Aceitar este</button><button class="btn sec mini" data-recusar="' + k + '">Recusar</button></div></div>';
      }).join('');
  }
  function aplicar(ks) {
    if (!pendente) return;
    var pars = A.paragrafosDa(atual).map(function (p) { return JSON.parse(JSON.stringify(p)); });
    ks.forEach(function (k) { var a = pendente[k]; if (!a) return; var p = pars.filter(function (x) { return x.id === a.id; })[0]; if (p) p.s = A.textoParaSegs(a.novo_texto, p); pendente[k] = null; });
    A.salvarPeca(atual, pars, 'IA'); var falta = pendente.some(Boolean);
    $('#pv-folha').innerHTML = A.htmlFolha(atual, { editavel: true });
    if (!falta) { $('#ia-diff').hidden = true; pendente = null; } else ks.forEach(function (k) { var el = $('.diff-par[data-k="' + k + '"]'); if (el) el.remove(); });
    A.toast('Alteração aplicada. Use "Desfazer" se precisar.');
  }

  // ---------------------------------------------------------- inserir texto (fundamentos / ditado)
  A.inserirNoParagrafo = function (texto) {
    if (!atual || $('#previa').hidden) { A.toast('Abra a pré-visualização e selecione um parágrafo.'); return false; }
    if (!selecionado) { A.toast('Clique no parágrafo onde o texto deve entrar.'); return false; }
    var pars = A.paragrafosDa(atual).map(function (p) { return JSON.parse(JSON.stringify(p)); });
    var p = pars.filter(function (x) { return x.id === selecionado; })[0]; if (!p) return false;
    var iHl = -1; p.s.forEach(function (s, i) { if (iHl < 0 && s.hl && !s.vazio) iHl = i; });
    if (iHl >= 0) p.s[iHl] = { t: texto, b: p.s[iHl].b, hl: false }; else p.s.push({ t: (A.textoPar(p).trim() ? ' ' : '') + texto, b: false, hl: false });
    A.salvarPeca(atual, pars, 'inserção'); $('#pv-folha').innerHTML = A.htmlFolha(atual, { editavel: true });
    var el = $('#pv-folha p[data-id="' + selecionado + '"]'); if (el) el.classList.add('sel');
    A.toast(iHl >= 0 ? 'Texto inserido no 1º trecho amarelo do parágrafo.' : 'Texto inserido no fim do parágrafo.');
    return true;
  };
  A.pecaAtual = function () { return atual; };

  // ---------------------------------------------------------- eventos
  document.addEventListener('DOMContentLoaded', function () {
    $('#previa').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      var par = e.target.closest('#pv-folha p');
      if (par) { $$('#pv-folha p.sel').forEach(function (x) { x.classList.remove('sel'); }); par.classList.add('sel'); selecionado = par.dataset.id; }
      var vz = e.target.closest('mark.vazio');
      if (vz) { A.toast('Campo "' + vz.dataset.campo + '" não preenchido. Preencha em "Dados do APF".'); }
      if (!b) return;
      if (b.dataset.pv) { atual = b.dataset.pv; render(); }
      if (b.id === 'pv-ant') mover(-1);
      if (b.id === 'pv-prox') mover(1);
      if (b.id === 'pv-fechar') A.fecharPrevia();
      if (b.id === 'pv-desfazer') { if (A.desfazerPeca(atual)) { render(); A.toast('Desfeito.'); } else A.toast('Nada para desfazer.'); }
      if (b.id === 'pv-restaurar') { if (window.confirm('Descartar as edições desta peça e voltar ao modelo preenchido?')) { A.restaurarPeca(atual); render(); } }
      if (b.id === 'pv-word') A.abrirNoWord(atual);
      if (b.id === 'pv-gdocs') A.abrirNoGoogleDocs([atual]);
      if (b.id === 'pv-imprimir') A.imprimirPecas([atual], false);
      if (b.dataset.atalho) { $('#ia-pedido').value = b.dataset.atalho; pedirIA(b.dataset.atalho); }
      if (b.id === 'ia-aplicar') pedirIA();
      if (b.id === 'ia-copiar') {
        var txt = A.comandoParaColar(cmdAtual);
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { A.toast('Comando copiado. Cole na IA e traga a resposta.'); })
          .catch(function () { $('#ia-resposta').value = txt; $('#ia-resposta').select(); A.toast('Copie o texto selecionado (Ctrl+C), depois apague e cole a resposta.'); });
      }
      if (b.id === 'ia-processar') { var r = $('#ia-resposta').value; if (!r.trim()) { A.toast('Cole a resposta da IA.'); return; } mostrarDiff(A.lerResposta(r, cmdAtual ? cmdAtual.mapa : [])); }
      if (b.id === 'diff-tudo') aplicar(pendente.map(function (_, k) { return k; }));
      if (b.id === 'diff-nada') { pendente = null; $('#ia-diff').hidden = true; }
      if (b.dataset.aceitar) aplicar([+b.dataset.aceitar]);
      if (b.dataset.recusar) { pendente[+b.dataset.recusar] = null; b.closest('.diff-par').remove(); if (!pendente.some(Boolean)) $('#ia-diff').hidden = true; }
      if (b.id === 'ditar') A.abrirDitado();
      if (b.id === 'abrir-fund') A.abrirFundamentos();
      if (b.id === 'abrir-normas' && window.F34 && F34.base34) F34.base34().then(function (B) {   // BASE 34: normas ligadas ao fato, para inserir no parágrafo
        var d = A.estado.dados || {}, fato = Object.keys(d).map(function (k) { return typeof d[k] === 'string' && d[k].length > 30 ? d[k] : ''; }).join(' ');
        var ts = B.temasDoFato(fato);
        B.abrir(ts.length ? ts.map(function (t) { return t.t; }).join(' ') : '', { fontes: ['acervo', 'leis', 'juris'], aoUsar: function (t) { A.inserirNoParagrafo(t); } });
      }, function () { A.toast('Não consegui abrir a pesquisa nas normas agora.'); });
    });
    $('#pv-folha').addEventListener('focusout', function (e) { var p = e.target.closest('p[data-id]'); if (p) salvarEdicao(p); });
    $('#pv-folha').addEventListener('paste', function (e) {
      e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, t.replace(/\s*\n\s*/g, ' '));
    });
    $('#pv-folha').addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#previa').hidden && $('#janela').hidden) A.fecharPrevia(); });
  });
})();
