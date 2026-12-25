/* Interface principal do Sistema APF. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;
  var CAMPOS_UNI = ['nome', 'sigla', 'cab_comando', 'endereco', 'cep', 'cidade', 'telefone', 'cmt'];

  // ---------------------------------------------------------- unidade
  function renderUnidade() {
    var u = A.unidade;
    $('#uni-sel').innerHTML = window.UNIDADES.map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === u.id ? ' selected' : '') + '>' + esc(x.id === 'outra' ? 'Outra unidade (preencher)' : x.sigla + ' – ' + x.nome) + '</option>';
    }).join('');
    CAMPOS_UNI.forEach(function (k) { var el = $('[data-uni="' + k + '"]'); if (el) el.value = u[k] || ''; });
    atualizarCab();
  }
  function atualizarCab() {
    var c = A.cabecalho();
    $('#previa-cab').textContent = [c.cmd, c.uni].filter(Boolean).join(' / ') || '—';
    $('#uni-titulo').textContent = A.unidade.sigla ? 'Assistente do Escrivão de APF · ' + A.unidade.sigla : 'Assistente do Escrivão de Auto de Prisão em Flagrante';
  }
  function escolherUnidade(id) {
    var p = window.UNIDADES.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var cmt = A.unidade.id === id ? A.unidade.cmt : '';
    A.unidade = Object.assign({}, p, { cmt: cmt }); A.salvarUnidade(); renderUnidade(); A.atualizarTudo();
  }

  // ---------------------------------------------------------- pessoas
  function opcoesPosto(sel, civil) {
    return (civil ? '<option value="">(civil / sem posto)</option>' : '<option value="">—</option>') +
      A.POSTOS.map(function (p) { return '<option' + (p === sel ? ' selected' : '') + '>' + p + '</option>'; }).join('');
  }
  function bloco(grupo, obj, rotulo, idx, removivel, extra) {
    return '<div class="pessoa" data-grupo="' + grupo + '"' + (idx != null ? ' data-i="' + idx + '"' : '') + '><div class="rot">' + rotulo +
      (removivel ? '<button type="button" class="lnk rem" data-rem="' + grupo + '" data-i="' + idx + '">remover</button>' : '') + '</div>' +
      '<div class="g4"><label>Posto/Grad.<select data-k="posto">' + opcoesPosto(obj.posto, grupo === 'testemunhas') + '</select></label>' +
      '<label>Nome completo<input data-k="nome" value="' + esc(obj.nome || '') + '" autocapitalize="characters"></label>' +
      '<label>Nº de polícia<input data-k="num" value="' + esc(obj.num || '') + '" inputmode="numeric"></label>' +
      (extra || '<span></span>') + '</div></div>';
  }
  function renderPessoas() {
    var d = A.estado.dados;
    $('#bloco-presidente').innerHTML = bloco('presidente', d.presidente || {}, 'Presidente do APF (autoridade de PJM)');
    $('#bloco-escrivao').innerHTML = bloco('escrivao', d.escrivao || {}, 'Escrivão');
    $('#bloco-condutor').innerHTML = bloco('condutor', d.condutor || {}, 'Condutor');
    $('#lista-conduzidos').innerHTML = A.estado.conduzidos.map(function (c, i) {
      return bloco('conduzidos', c, (i + 1) + 'º conduzido', i, i > 0, '<label>Unidade<input data-k="unidade" value="' + esc(c.unidade || '') + '" placeholder="em branco = ' + esc(A.unidade.nome || 'a mesma do APF') + '"></label>');
    }).join('');
    $('#lista-testemunhas').innerHTML = A.estado.testemunhas.map(function (t, i) { return bloco('testemunhas', t, (i + 1) + 'ª testemunha', i, i > 0); }).join('');
  }
  // mantém dados que não aparecem no formulário (unidade e qualificação lidas do REDS) enquanto o nome for o mesmo
  function manter(velho, novo) { return velho && velho.nome && String(velho.nome).trim().toUpperCase() === String(novo.nome || '').trim().toUpperCase() ? Object.assign({}, velho, novo) : novo; }
  function lerForm() {
    var d = A.estado.dados;
    $$('#form-dados [data-campo]').forEach(function (el) { d[el.dataset.campo] = el.value; });
    ['presidente', 'escrivao', 'condutor'].forEach(function (g) {
      var o = {}; $$('[data-grupo="' + g + '"] [data-k]').forEach(function (el) { o[el.dataset.k] = el.value; }); d[g] = manter(d[g], o);
    });
    ['conduzidos', 'testemunhas'].forEach(function (g) {
      var ant = A.estado[g] || [];
      A.estado[g] = $$('[data-grupo="' + g + '"]').map(function (box, i) { var o = {}; $$('[data-k]', box).forEach(function (el) { o[el.dataset.k] = el.value; }); return manter(ant[i], o); });
    });
    A.salvar();
  }
  A.preencherForm = function () {
    var d = A.estado.dados;
    $$('#form-dados [data-campo]').forEach(function (el) { if (d[el.dataset.campo] != null) el.value = d[el.dataset.campo]; else if (el.tagName !== 'SELECT') el.value = ''; });
    renderPessoas();
  };

  // ---------------------------------------------------------- roteiro
  function remessaHTML() {
    var r = window.REMESSA;
    return '<div class="remessa"><p><b>Expediente:</b> ' + esc(r.expediente) + '<br>📞 ' + r.telExpediente.map(esc).join(' · ') + '</p><p><b>Plantão:</b> ' + esc(r.plantao) + '<br>📞 ' + r.telPlantao.map(esc).join(' · ') + '</p><p class="muted">' + esc(r.fonte) + '</p></div>';
  }
  function renderRoteiro() {
    var h = '', n = 0;
    window.FASES.forEach(function (f) {
      var ps = f.passos.filter(function (p) { return p.fluxo.indexOf(A.estado.tipo) >= 0; });
      if (!ps.length) return;
      h += '<div class="fase"><h3>' + esc(f.titulo) + '</h3>';
      ps.forEach(function (p) {
        n++;
        var feito = !!A.estado.feitos[p.id], pc = A.estado.pecas[p.modelo] || {}, opc = p.opcional && f.id !== 'ipm' && f.id !== 'eventuais';
        h += '<div class="passo' + (feito ? ' ok' : '') + '" id="passo-' + esc(p.id) + '"><div class="num">' + n + '</div><div><div class="pt"><h4>' + esc(p.titulo) + '</h4>' +
          (p.opcional ? '<span class="tag">se for o caso</span>' : '') + (p.prazo ? '<span class="tag red">prazo</span>' : '') + (pc.paragrafos ? '<span class="tag">✏️ editada</span>' : '') + '</div>' +
          '<div data-f34-bloco><div class="meta"><b>Quem:</b> ' + esc(p.quem) + ' · <b>Base:</b> ' + esc(p.base) + '</div>' + (p.oque ? '<div>' + esc(p.oque) + '</div>' : '') + (window.F34 ? ' ' + F34.botaoLer('') : '') + '</div>' +
          (p.info === 'remessa' ? remessaHTML() : '') +
          (p.erros && p.erros.length ? '<details class="erros"><summary>⚠️ Evite estes erros (' + p.erros.length + ')</summary><ul>' + p.erros.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></details>' : '') +
          (p.modelo ? '<div class="acoes-linha"><button class="btn mini" data-previa="' + p.modelo + '">👁 Pré-visualizar / editar</button>' +
            '<button class="btn sec mini" data-abrir="' + p.modelo + '">Abrir (Word / Docs)</button>' +
            '<button class="btn sec mini" data-branco="' + p.modelo + '">Em branco</button>' +
            (p.modelo === '04' ? '<button class="btn sec mini" data-abrir-audios>🎙 Gravar / transcrever oitivas</button>' : '') +
            (opc ? '<label class="chk"><input type="checkbox" data-incluir="' + p.modelo + '"' + (pc.incluir === false ? '' : ' checked') + '> incluir no .zip</label>' : '') + '</div>' : '') +
          (f.id !== 'ipm' && f.id !== 'eventuais' ? '<label class="chk"><input type="checkbox" data-feito="' + p.id + '"' + (feito ? ' checked' : '') + '> pronta e assinada</label>' : '') +
          '</div></div>';
      });
      h += '</div>';
    });
    $('#roteiro').innerHTML = h;
    atualizarProgresso();
  }
  function atualizarProgresso() {
    var ps = A.passos().filter(function (p) { return !p.opcional && p.fase !== 'ipm' && p.fase !== 'eventuais'; });
    var ok = ps.filter(function (p) { return A.estado.feitos[p.id]; }).length, pct = ps.length ? Math.round(ok / ps.length * 100) : 0;
    $('#barra').style.width = pct + '%'; $('#barra-txt').textContent = ok + ' de ' + ps.length + ' peças obrigatórias prontas (' + pct + '%)';
    renderLateral();
  }
  function renderBarema() {
    var itens = window.BAREMA.filter(function (b) { return b.f.indexOf(A.estado.tipo) >= 0; });
    $('#barema').innerHTML = itens.map(function (b) {
      var k = 'b' + window.BAREMA.indexOf(b);
      return '<li><label><input type="checkbox" data-bar="' + k + '"' + (A.estado.barema[k] ? ' checked' : '') + '> ' + esc(b.t) + '</label></li>';
    }).join('');
  }
  function resumo() {
    var c = A.contexto();
    $('#resumo').innerHTML = '<b>Portaria:</b> ' + esc(c.portaria || '—') + ' · <b>Conduzido:</b> ' + esc(c.conduzido_posto_nome || '—') + ' · <b>Presidente:</b> ' + esc(c.presidente_posto_nome || '—');
  }
  function definirTipo(t) {
    A.estado.tipo = t; A.salvar();
    $$('.tipo-btn').forEach(function (b) { b.classList.toggle('ativo', b.dataset.tipo === t); b.setAttribute('aria-pressed', b.dataset.tipo === t); });
    document.body.dataset.tipo = t;
    $('#tipo-label').textContent = t === 'R' ? 'APF RATIFICADOR' : 'APF NÃO RATIFICADOR';
    A.atualizarTudo(); renderRoteiro(); renderBarema();
  }
  A.atualizarTudo = function () { resumo(); A.atualizarPrazos(); A.desenharLinhaTempo(); A.renderValidador(); atualizarCab(); renderLateral(); };
  A.recarregarTela = function () { renderUnidade(); A.preencherForm(); definirTipo(A.estado.tipo || 'N'); faixa(); };

  // ---------------------------------------------------------- privacidade / configurações
  // ---------------------------------------------------------- coluna lateral, barra inferior e avisos (Ferramentas 34º BPM)
  var SECOES = [['sec-tipo', '🔀', 'Tipo'], ['sec-unidade', '🏢', 'Unidade'], ['sec-dados', '📝', 'Dados'], ['sec-roteiro', '📄', 'Peças'], ['sec-prazos', '⏰', 'Prazos'], ['sec-barema', '✅', 'Conferência']];
  var secAtual = 'sec-tipo';
  function prazoMaisProximo() {
    var zs = (A.listaPrazos ? A.listaPrazos() : []).slice().sort(function (a, b) { return a.lim - b.lim; }), agora = Date.now();
    var z = zs.filter(function (x) { return x.lim >= agora; })[0] || zs[zs.length - 1]; if (!z) return null;
    var h = Math.round((z.lim - agora) / 36e5);
    return { rot: z.rot, lim: z.lim, h: h, cls: h < 0 ? 'venc' : h <= 6 ? 'alerta' : 'okp', txt: h < 0 ? 'vencido há ' + Math.abs(h) + ' h' : h === 0 ? 'vence agora' : 'faltam ' + h + ' h' };
  }
  function renderLateral() {
    var el = $('#lateral'); if (!el || !A.estado) return;
    var ps = A.passos().filter(function (p) { return !p.opcional && p.fase !== 'ipm' && p.fase !== 'eventuais'; });
    var ok = ps.filter(function (p) { return A.estado.feitos[p.id]; }).length, pct = ps.length ? Math.round(ok / ps.length * 100) : 0;
    var prox = ps.filter(function (p) { return !A.estado.feitos[p.id]; })[0], z = prazoMaisProximo();
    var st = { 'sec-tipo': A.estado.tipo === 'R' ? 'ratificador' : 'não ratificador', 'sec-roteiro': ok + '/' + ps.length, 'sec-prazos': z ? z.txt : '' };
    el.innerHTML = '<div class="lt-proc"><span class="lt-ic">🚔</span><span><b>APF</b><small>' + (A.estado.tipo === 'R' ? 'Ratificador' : 'Não ratificador') + '</small></span></div>' +
      '<nav class="lt-passos">' + SECOES.map(function (s, i) {
        return '<button data-ir="' + s[0] + '"' + (secAtual === s[0] ? ' class="ativo"' : '') + '><span class="lt-n">' + (i + 1) + '</span>' + s[2] + '<span class="lt-st">' + esc(st[s[0]] || '') + '</span></button>';
      }).join('') + '</nav>' +
      '<div class="lt-prog"><small>Progresso</small><span class="mini-barra"><i style="width:' + pct + '%"></i></span><span>' + ok + ' de ' + ps.length + ' peças obrigatórias (' + pct + '%)</span></div>' +
      (prox ? '<div class="lt-prox"><small>Próximo passo</small><b>' + esc(prox.titulo) + '</b><button class="btn mini" data-ir-passo="passo-' + esc(prox.id) + '">Ir para este passo →</button></div>'
        : '<div class="lt-prox"><small>Próximo passo</small><b>Peças obrigatórias prontas.</b><button class="btn mini" data-ir="sec-barema">Fazer a conferência →</button></div>') +
      (z ? '<div class="lt-prazo ' + z.cls + '"><small>Prazo mais próximo</small><b>' + esc(z.rot) + '</b><span>' + z.txt + ' · ' + new Date(z.lim).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</span></div>'
        : '<div class="lt-prazo"><small>Prazos</small><span>Informe a data e a hora da voz de prisão em Dados.</span></div>') +
      '<button class="btn sec mini lt-rel" data-gerar-release title="Copia um rascunho e abre o Gerador de Releases">📣 Gerar release desta ocorrência</button>';
    if (window.F34) barra();
  }
  function irSecao(id) { var s = $('#' + id); if (s) s.scrollIntoView({ behavior: 'smooth' }); }
  function barra() {
    var z = prazoMaisProximo(), selo = z && z.h <= 6 ? (z.h < 0 ? '!' : z.h + 'h') : '';
    var sel = { 'sec-tipo': 'sec-tipo', 'sec-unidade': 'sec-dados', 'sec-dados': 'sec-dados', 'sec-roteiro': 'sec-roteiro', 'sec-prazos': 'sec-prazos', 'sec-barema': 'mais' }[secAtual];
    F34.barra([
      { id: 'sec-tipo', ic: '🔀', txt: 'Tipo', clique: function () { irSecao('sec-tipo'); } },
      { id: 'sec-dados', ic: '📝', txt: 'Dados', clique: function () { irSecao('sec-dados'); } },
      { id: 'sec-roteiro', ic: '📄', txt: 'Peças', clique: function () { irSecao('sec-roteiro'); } },
      { id: 'sec-prazos', ic: '⏰', txt: 'Prazos', selo: selo, clique: function () { irSecao('sec-prazos'); } },
      { id: 'mais', ic: '☰', txt: 'Mais', clique: function () {
        F34.folha('Mais opções', [
          { ic: '✅', txt: 'Conferência final', clique: function () { irSecao('sec-barema'); } },
          { ic: '🏢', txt: 'Unidade', clique: function () { irSecao('sec-unidade'); } },
          { ic: '👁', txt: 'Pré-visualizar as peças', clique: '#abrir-previa-topo' },
          { ic: '🗒', txt: 'Imprimir roteiro', clique: function () { window.open('imprimir.html', '_blank', 'noopener'); } },
          { ic: A.pref.persistir ? '💾' : '🔒', txt: 'Privacidade e avisos', clique: abrirInfo },
          { ic: '📣', txt: 'Gerar release desta ocorrência', desc: 'Copia um rascunho e abre o Gerador de Releases', clique: gerarRelease },
          { ic: '♿', txt: 'Acessibilidade', desc: 'Letra maior, alto contraste e leitura em voz', clique: function () { F34.abrirAcess(); } },
          { ic: '🧭', txt: 'Tour de apresentação', clique: function () { F34._tour && F34._tour(true); } },
          { ic: '⚙️', txt: 'Configurações', clique: '#abrir-config' },
          { ic: '🧰', txt: 'Outras ferramentas do 34º BPM', clique: function () { F34.abrirFerramentas(); } }]);
      } }].map(function (it) { it.ativo = it.id === sel; return it; }));
  }
  function vigiarSecoes() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && secAtual !== e.target.id) { secAtual = e.target.id; renderLateral(); } });
    }, { rootMargin: '-35% 0px -60% 0px' });
    SECOES.forEach(function (s) { var el = $('#' + s[0]); if (el) io.observe(el); });
  }
  // ---------------------------------------------------------- integração: qualificação vinda do Assessor Jurídico
  function receberAssessor() {
    var q = null; try { q = JSON.parse(localStorage.getItem('assessor34-qualificacao') || 'null'); } catch (e) { q = null; }
    if (!q || q.destino !== 'apf' || Date.now() - q.t > 30 * 60e3) return;
    var d = A.estado.dados || {};
    A.abrirJanela('<h2>⚖️ Qualificação recebida do Assessor Jurídico</h2>' +
      (q.militar ? '' : '<div class="val erro">⛔ <span>O Assessor <b>não</b> identificou crime militar. O APF da PMMG é para crime militar: confira antes de aplicar.</span></div>') +
      '<p><b>Tipificação:</b> ' + esc(q.tipificacao || '—') + (q.titulos ? ' (' + esc(q.titulos) + ')' : '') + '</p>' +
      (q.fundamento ? '<p class="muted"><b>Crime militar:</b> ' + esc(q.fundamento) + '</p>' : '') +
      '<label class="chk"><input type="checkbox" id="as-tip" checked> Preencher “Tipificação (CPM)”' + (d.artigos ? ' (substitui: ' + esc(d.artigos) + ')' : '') + '</label>' +
      '<label class="chk"><input type="checkbox" id="as-fato"' + (d.fato ? '' : ' checked') + '> Preencher “Síntese do fato” com o fato narrado' + (d.fato ? ' (substitui o texto atual)' : '') + '</label>' +
      '<p class="muted">Apoio à decisão: a tipificação final é do presidente do APF.</p>' +
      '<div class="acoes-linha"><button class="btn sec" id="as-nao">Agora não</button><button class="btn" id="as-sim">Aplicar ao APF</button></div>');
    var fim = function () { try { localStorage.removeItem('assessor34-qualificacao'); } catch (e) { /* ignora */ } A.fecharJanela(); };
    $('#as-nao').addEventListener('click', fim);
    $('#as-sim').addEventListener('click', function () {
      if ($('#as-tip').checked && q.tipificacao) d.artigos = q.tipificacao;
      if ($('#as-fato').checked && q.fato) d.fato = q.fato;
      A.estado.dados = d; A.salvar(); fim(); A.recarregarTela();
      var s = $('#sec-dados'); if (s) s.scrollIntoView({ behavior: 'smooth' });
      A.toast('Qualificação aplicada. Confira a tipificação e a síntese do fato.', 6000);
    });
  }

  // ---------------------------------------------------------- integração: rascunho para o Gerador de Releases
  var RELEASES_URL = 'https://apf-34bpm.github.io/releases/';
  function textoRelease() {
    var d = A.estado.dados || {}, br = function (v) { return v ? String(v).split('T')[0].split('-').reverse().join('/') : ''; };
    var l = ['RASCUNHO PARA RELEASE – gerado pelo Sistema APF – 34º BPM', 'Tipo de release sugerido: Ocorrência de Destaque',
      d.reds ? 'REDS: ' + d.reds : '', d.data_fato ? 'Data do fato: ' + br(d.data_fato) : '', d.hora_fato ? 'Hora: ' + d.hora_fato : '',
      d.local_fato ? 'Local: ' + d.local_fato : '', d.artigos ? 'Natureza/tipificação: ' + d.artigos : '', d.fato ? '\nHistórico:\n' + d.fato : '',
      '\nCUIDADOS: não identificar o policial militar conduzido, vítimas, testemunhas nem menores; usar apenas os fatos acima; não divulgar sem autorização do Comando.'];
    return l.filter(Boolean).join('\n');
  }
  function gerarRelease() {
    var d = A.estado.dados || {};
    if (!d.fato) { A.toast('Preencha o fato (histórico) em Dados para gerar o rascunho do release.', 6000); var s = $('#sec-dados'); if (s) s.scrollIntoView({ behavior: 'smooth' }); return; }
    var t = textoRelease();
    try { localStorage.setItem('releases34-rascunho', JSON.stringify({ t: Date.now(), texto: t })); } catch (e) { /* outro endereço: vai pela área de transferência */ }
    var abrir = function () { var w = window.open(RELEASES_URL, '_blank', 'noopener'); if (!w) location.href = RELEASES_URL; };
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () {
      A.toast(location.hostname === 'apf-34bpm.github.io' ? 'Rascunho enviado ao Gerador de Releases: confira e toque em "Gerar release com IA".' : 'Rascunho copiado. No Gerador de Releases, cole em "Ou cole o texto do documento" e toque em "Gerar release com IA".', 9000); abrir();
    }).catch(function () { A.abrirJanela('<h2>📣 Rascunho para o Gerador de Releases</h2><p>Copie o texto abaixo, abra o Gerador e cole em "Ou cole o texto do documento".</p><textarea rows="12" style="width:100%">' + esc(t) + '</textarea><div class="acoes-linha"><a class="btn" href="' + RELEASES_URL + '" target="_blank" rel="noopener">Abrir o Gerador de Releases</a></div>'); });
  }
  A.gerarRelease = gerarRelease;
  function abrirInfo() {
    var p = A.pref.persistir;
    A.abrirJanela('<h2>' + (p ? '💾 Uso pessoal' : '🔒 Sessão protegida') + '</h2>' +
      '<p>' + (p ? 'Os dados do APF ficam salvos <b>neste aparelho</b> e são apagados após 72h sem uso. Use só no seu celular ou computador pessoal.'
        : 'Os dados do APF <b>somem ao fechar esta aba</b>. É o ideal para computador compartilhado.') + '</p>' +
      '<div class="acoes-linha"><button class="btn sec" id="faixa-mudar">' + (p ? 'Mudar para Sessão protegida' : 'Manter neste aparelho (uso pessoal)') + '</button></div>' +
      '<p class="muted">Os dados <b>nunca</b> são enviados a um servidor do site (LGPD). Só vão para a IA se você usar a IA, e com nomes e números anonimizados.</p>' +
      '<h3>Aviso importante</h3><p class="aviso">Ferramenta de apoio ao escrivão. <b>Não substitui</b> o CPPM, a ICC 02/2014 nem o Manual de Polícia Judiciária Militar (BEPM nº 09/2024). Valide sempre com o NJD da Unidade.</p>' +
      '<div class="acoes-linha" style="justify-content:flex-end"><button class="btn" data-fechar>Entendi</button></div>');
  }
  function faixa() {
    var bi = $('#btn-info');
    if (bi) bi.innerHTML = (A.pref.persistir ? '💾' : '🔒') + '<span class="bt-txt">' + (A.pref.persistir ? 'Uso pessoal' : 'Sessão protegida') + '</span>';
    if (!$('#janela').hidden && $('#janela-corpo #faixa-mudar')) abrirInfo();
    var p = A.pref.persistir;
    $('#faixa-privacidade').innerHTML = '<div class="wrap">' + (p
      ? '<span>💾 <b>Uso pessoal:</b> os dados do APF ficam salvos neste aparelho e são apagados após 72h sem uso.</span> <button class="lnk" id="faixa-mudar">Mudar para Sessão protegida</button>'
      : '<span>🔒 <b>Sessão protegida:</b> os dados do APF somem ao fechar esta aba (ideal para computador compartilhado).</span> <button class="lnk" id="faixa-mudar">Manter neste aparelho (uso pessoal)</button>') + '</div>';
  }
  function abrirConfig() {
    var p = A.pref, temChave = !!A.chaveIA();
    A.abrirJanela('<h2>⚙️ Configurações</h2>' +
      '<h3>Privacidade</h3><label class="chk"><input type="checkbox" id="cf-persistir"' + (p.persistir ? ' checked' : '') + '> Manter os dados neste aparelho (somente celular/computador pessoal). Apagados após 72h sem uso.</label>' +
      '<h3>Abrir peças em</h3><select id="cf-abrir"><option value="perguntar">Perguntar sempre</option><option value="word">Word (.docx)</option><option value="gdocs">Google Docs</option></select>' +
      '<h3>Assistente de IA (opcional e gratuito)</h3><p class="muted">O site funciona por completo sem IA. Nenhum custo para ninguém: você usa a sua conta gratuita.</p>' +
      '<select id="cf-ia"><option value="off">Desligada</option><option value="copiar">Copiar e colar (grátis, sem chave, funciona no celular)</option><option value="gemini">Gemini grátis (ou com a sua chave abaixo)</option><option value="navegador">IA do próprio navegador (experimental, Chrome de computador)</option></select>' +
      '<div id="cf-gemini"><label>Sua chave do Gemini (opcional: sem ela, usa o Gemini grátis)<input id="cf-chave" type="password" autocomplete="off" placeholder="' + (temChave ? '•••••• (salva)' : 'cole sua chave aqui') + '"></label>' +
      '<div class="acoes-linha"><a class="btn sec mini" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Obter chave gratuita</a><button class="btn sec mini" id="cf-apagar-chave">Apagar minha chave</button></div>' +
      '<label>Modelo<input id="cf-modelo" value="' + esc(p.gemini_modelo) + '"></label><p class="muted">O plano gratuito tem limite baixo de pedidos por minuto e por dia. A chave fica só neste aparelho.</p></div>' +
      '<p id="cf-dest" class="val atencao"></p><p id="cf-nav" class="muted"></p>' +
      '<label class="chk"><input type="checkbox" id="cf-anon"' + (p.anonimizar ? ' checked' : '') + '> Anonimizar antes de enviar (recomendado)</label>' +
      '<h3>Google Docs</h3><label>Client ID OAuth do Google (opcional, ver README)<input id="cf-gid" value="' + esc(p.google_client_id) + '" placeholder="xxxx.apps.googleusercontent.com"></label>' +
      '<div class="acoes-linha"><button class="btn sec mini" id="cf-sair-google">Desconectar conta Google</button></div>' +
      '<h3>Tudo</h3><div class="acoes-linha"><button class="btn perigo mini" id="cf-apagar-tudo">Apagar todos os dados do site neste aparelho</button></div>' +
      '<div class="acoes-linha" style="justify-content:flex-end"><button class="btn" id="cf-salvar">Salvar</button></div>');
    $('#cf-abrir').value = p.abrir_em; $('#cf-ia').value = p.ia;
    function vis() {
      $('#cf-gemini').hidden = $('#cf-ia').value !== 'gemini';
      var dst = A.destinoIA($('#cf-ia').value); $('#cf-dest').innerHTML = dst.ic + ' <b>Para onde vai o texto:</b> ' + esc(dst.txt);
      $('#cf-nav').textContent = '';
      if ($('#cf-ia').value === 'navegador') A.navegadorTemIA().then(function (s) { $('#cf-nav').textContent = s === 'indisponivel' || s === 'unavailable' ? '⚠️ Este navegador não tem IA embutida disponível. Use "Copiar e colar".' : 'IA do navegador: ' + s + ' (o modelo pode ser baixado no 1º uso).'; });
    }
    $('#cf-ia').onchange = vis; vis();
  }
  function salvarConfig() {
    var p = A.pref, persist = $('#cf-persistir').checked;
    if (persist !== p.persistir) {
      if (persist && !window.confirm('Manter os dados do APF neste aparelho? Use apenas no SEU celular ou computador pessoal, nunca em computador compartilhado.')) return;
      A.mudarPersistencia(persist);
    }
    p.abrir_em = $('#cf-abrir').value; p.ia = $('#cf-ia').value; p.anonimizar = $('#cf-anon').checked;
    if (!p.anonimizar && !window.confirm('Sem anonimização, nomes e números reais vão para o serviço de IA. Confirmar?')) { p.anonimizar = true; }
    p.gemini_modelo = $('#cf-modelo').value.trim() || 'gemini-flash-latest';
    p.google_client_id = $('#cf-gid').value.trim();
    var ch = $('#cf-chave').value.trim(); if (ch) A.definirChaveIA(ch);
    A.salvarPref(); A.fecharJanela(); faixa(); A.toast('Configurações salvas.');
  }

  /* Código para o complemento do Google Docs (Assistente APF): contexto + mapa de anonimização. Vai só para a área de transferência. */
  function copiarParaDocs() {
    var c = A.contexto(), ctx = {};
    Object.keys(c).forEach(function (k) { if (typeof c[k] === 'string' && c[k]) ctx[k] = c[k]; });
    var json = JSON.stringify({ app: 'apf34', tipo: A.estado.tipo, contexto: ctx, anonimizar: A.mapaAnonimizacao() });
    var cod = btoa(unescape(encodeURIComponent(json)));
    (navigator.clipboard ? navigator.clipboard.writeText(cod) : Promise.reject()).then(function () {
      A.toast('Código copiado. No Google Docs: Extensões › Assistente APF › Abrir assistente › Dados › colar.', 7000);
    }).catch(function () { A.abrirJanela('<h2>Código para o Google Docs</h2><p class="muted">Copie o código abaixo e cole no Assistente APF do Google Docs.</p><textarea rows="6" readonly>' + esc(cod) + '</textarea>'); });
  }

  // ---------------------------------------------------------- eventos
  function ligar() {
    document.addEventListener('submit', function (e) { e.preventDefault(); });
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.uni) { A.unidade[t.dataset.uni] = t.value; A.salvarUnidade(); atualizarCab(); return; }
      if (t.closest('#form-dados')) { lerForm(); resumo(); if (/voz_prisao|hora_|data/.test(t.dataset.campo || '')) { A.atualizarPrazos(); A.desenharLinhaTempo(); } }
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'uni-sel') { escolherUnidade(t.value); return; }
      if (t.closest('#form-dados') || t.closest('#form-unidade')) { if (t.closest('#form-dados')) lerForm(); A.atualizarTudo(); }
      if (t.dataset.feito) { A.estado.feitos[t.dataset.feito] = t.checked; t.closest('.passo').classList.toggle('ok', t.checked); A.salvar(); atualizarProgresso(); }
      if (t.dataset.incluir) { var pc = A.estado.pecas[t.dataset.incluir] = A.estado.pecas[t.dataset.incluir] || {}; pc.incluir = t.checked; A.salvar(); }
      if (t.dataset.bar) { A.estado.barema[t.dataset.bar] = t.checked; A.salvar(); if (A.statusRemessa) A.statusRemessa(); }
      if (t.id === 'incluir-orient') { A.pref.incluir_orientacoes = t.checked; A.salvarPref(); A.renderValidador(); }
      if (t.id === 'alertas-on') A.ativarAlertas(t.checked).then(function (on) { t.checked = on; });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tipo) definirTipo(b.dataset.tipo);
      if (b.dataset.previa) A.abrirPrevia(b.dataset.previa);
      if (b.dataset.abrir) A.abrirPreferido(b.dataset.abrir);
      if (b.dataset.branco) A.baixarPeca(b.dataset.branco, false);
      if (b.dataset.rem) { lerForm(); A.estado[b.dataset.rem].splice(+b.dataset.i, 1); if (!A.estado[b.dataset.rem].length) A.estado[b.dataset.rem].push({}); A.salvar(); renderPessoas(); A.atualizarTudo(); }
      if (b.id === 'add-cond') { lerForm(); A.estado.conduzidos.push({}); A.salvar(); renderPessoas(); }
      if (b.id === 'add-test') { lerForm(); A.estado.testemunhas.push({}); A.salvar(); renderPessoas(); }
      if (b.id === 'baixar-todos') { var r = A.validar().filter(function (x) { return x.n === 'erro'; }); if (r.length) A.toast('Atenção: o validador encontrou ' + r.length + ' erro(s). Confira a seção 5.', 6000); A.baixarZip(); }
      if (b.id === 'pdf-sicor' || b.id === 'pdf-sicor-2') A.pdfSicor();
      if (b.id === 'abrir-previa-topo') A.abrirPrevia();
      if (b.id === 'abrir-reds') A.abrirREDS();
      if (b.id === 'abrir-qr') A.abrirQR();
      if (b.id === 'copiar-gdocs') copiarParaDocs();
      if (b.id === 'abrir-config') abrirConfig();
      if (b.id === 'cf-salvar') salvarConfig();
      if (b.id === 'cf-apagar-chave') { A.definirChaveIA(''); A.toast('Chave apagada deste aparelho.'); $('#cf-chave').placeholder = 'cole sua chave aqui'; }
      if (b.id === 'cf-sair-google') A.sairGoogle();
      if (b.id === 'cf-apagar-tudo') { if (window.confirm('Apagar TODOS os dados do site neste aparelho (APF, Unidade, preferências e chave)?')) { A.apagarTudo(); location.reload(); } }
      if (b.id === 'faixa-mudar') {
        var on = !A.pref.persistir;
        if (on && !window.confirm('Manter os dados do APF neste aparelho? Use apenas no SEU celular ou computador pessoal.')) return;
        A.mudarPersistencia(on); faixa(); A.toast(on ? 'Dados mantidos neste aparelho (apagados após 72h sem uso).' : 'Sessão protegida: os dados somem ao fechar a aba.');
      }
      if (b.id === 'limpar') { if (window.confirm('Apagar TODOS os dados deste APF? (A Unidade continua salva.)')) { A.apagarAPF(); A.salvar(); A.recarregarTela(); A.toast('Dados do APF apagados.'); } }
      if (b.dataset.irCampo) { var alvo = $(b.dataset.irCampo); if (alvo) { alvo.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { alvo.focus(); }, 400); } }
      if (b.dataset.ir) { var s = $('#' + b.dataset.ir); if (s) s.scrollIntoView({ behavior: 'smooth' }); }
      if (b.id === 'btn-info') abrirInfo();
      if (b.dataset.gerarRelease != null) gerarRelease();
      if (b.dataset.irPasso) { var ps = document.getElementById(b.dataset.irPasso); if (ps) { ps.scrollIntoView({ behavior: 'smooth', block: 'center' }); ps.classList.add('foco'); setTimeout(function () { ps.classList.remove('foco'); }, 2200); } }
    });
    $('#janela').addEventListener('click', function (e) { if (e.target.id === 'janela') A.fecharJanela(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#janela').hidden) A.fecharJanela(); });
    setInterval(function () { A.atualizarPrazos(); }, 60000);
    window.addEventListener('online', status); window.addEventListener('offline', status);
  }
  function status() { $('#offline-status').textContent = navigator.onLine ? '' : '📴 Sem internet: tudo funciona, exceto IA automática e Google Docs.'; }

  document.addEventListener('DOMContentLoaded', function () {
    A.carregar(); ligar();
    $('#incluir-orient').checked = !!A.pref.incluir_orientacoes;
    $('#alertas-on').checked = !!A.pref.alertas && 'Notification' in window && Notification.permission === 'granted';
    A.recarregarTela(); status(); vigiarSecoes();
    setTimeout(receberAssessor, 900);
    if (window.F34) {
      var tour = F34.tour('apf34-tour-v1', [
        { titulo: 'Bem-vindo ao Sistema APF', texto: 'Roteiro, peças e prazos do Auto de Prisão em Flagrante para o escrivão. É uma <b>ferramenta de apoio</b>: não substitui o CPPM, a ICC 02/2014 nem o Manual de PJM. Valide com o NJD.' },
        { sel: '#sec-tipo', titulo: 'Comece pelo tipo', texto: 'Ratificador ou não ratificador: o roteiro, os prazos e as peças se ajustam sozinhos.' },
        { sel: '#lateral', titulo: 'Andamento', texto: 'Aqui você vê o progresso, o próximo passo e o prazo que vence primeiro. Daqui também sai o rascunho do release para a P5.' },
        { sel: '#f34-barra', titulo: 'Navegação', texto: 'No celular, use a barra de baixo para ir a Tipo, Dados, Peças e Prazos.' },
        { sel: '[data-f34-acess]', titulo: 'Acessibilidade', texto: 'Letra maior, alto contraste e leitura em voz alta (🔊) das orientações de cada peça.' },
        { sel: '#btn-info', titulo: 'Seus dados', texto: 'Por padrão, os dados somem ao fechar a aba. No aparelho pessoal, você pode mantê-los salvos.' },
        { sel: '[data-f34-ferramentas]', titulo: 'Outras ferramentas', texto: 'Doutrina Operacional, Bizu do Encarregado e Gerador de Releases a um toque.' }]);
      var nov = F34.novidades('apf34-novidades', '19/12/2026', ['<b>Para onde vai o texto</b>: o painel da IA mostra qual serviço recebe o texto, se a anonimização está ligada, e o botão “Ver exatamente o que será enviado”.', '<b>Remessa ao SICOR mais segura</b>: com erro no validador, o PDF não sai; com item do barema por marcar, só sai com a sua ciência expressa.', '<b>Gerar release</b> também na Conferência final.', '<b>Qualificação do Assessor Jurídico</b>: a tipificação e o fato chegam prontos para aplicar.', 
        '<b>Identidade visual da PMMG</b> (MIV 2025): cores cáqui e preto e fontes Rawline e Teko.',
        '<b>Gerar release desta ocorrência</b>: copia um rascunho (sem identificar o militar) e abre o Gerador de Releases.',
        '<b>Acessibilidade</b> (botão Aa): letra maior, alto contraste e leitura em voz alta (🔊).',
        '<b>Tour</b> de apresentação para quem chega pela primeira vez.']);
      setTimeout(function () { if (tour()) F34.LS.set('apf34-novidades', '19/12/2026'); else nov(); }, 500);
    }
    if (A._expirou) A.toast('Os dados do APF anterior foram apagados (mais de 72h sem uso).', 6000);
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});
  });
})();
