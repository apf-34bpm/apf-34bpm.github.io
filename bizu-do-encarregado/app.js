/* Interface principal do Bizu do Encarregado – 34º BPM: escolha do procedimento -> construção das peças. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;
  var CAMPOS_UNI = ['nome', 'sigla', 'cab_comando', 'endereco', 'cep', 'cidade', 'telefone', 'cmt', 'feriados'];
  var ORDEM_GRUPOS = ['Disciplinar', 'Apuração preliminar', 'Viaturas', 'Ouvidoria', 'Polícia Judiciária Militar', 'Saúde e pessoal', 'Administrativo'];
  var abaAtual = 'dados';

  // ---------------------------------------------------------- unidade
  function renderUnidade() {
    var u = A.unidade;
    $('#uni-sel').innerHTML = window.UNIDADES.map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === u.id ? ' selected' : '') + '>' + esc(x.id === 'outra' ? 'Outra unidade (preencher)' : x.sigla + ' – ' + x.nome) + '</option>';
    }).join('');
    CAMPOS_UNI.forEach(function (k) { var el = $('[data-uni="' + k + '"]'); if (el) el.value = u[k] || ''; });
    var c = A.util.ordinaisPorExtenso;
    $('#previa-cab').textContent = [c(u.cab_comando), c(u.nome)].filter(Boolean).join(' / ') || '—';
    var completa = !!(u.nome && u.cidade && u.cmt);
    if ($('#uni-resumo')) $('#uni-resumo').textContent = completa ? (u.sigla || u.nome) + ' · ' + u.cidade + ' · toque para alterar' : 'preencha uma vez: vale para todos os procedimentos';
    if ($('#uni-det') && !completa) $('#uni-det').open = true;
  }
  function escolherUnidade(id) {
    var p = window.UNIDADES.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var cmt = A.unidade.id === id ? A.unidade.cmt : '';
    A.unidade = Object.assign({}, p, { cmt: cmt }); A.salvarUnidade(); renderUnidade();
  }

  // ---------------------------------------------------------- tela 1: cartões
  var DESTAQUES = ['sad', 'pcd', 'pavl', 'pavo', 'ipm'];
  function tagProc(p) {
    var and = p.fase === 1 && !p.externo && A.emAndamento(p.id);
    return p.fase === 2 ? '<span class="tag">Fase 2</span>' : p.externo ? '<span class="tag">abre o APF</span>' : and ? '<span class="tag ok">em andamento</span>' : '';
  }
  // resumo de um procedimento salvo (progresso e prazo mais próximo), sem trocar o que está aberto
  A.resumoProc = function (id) {
    var salvo = A.estado, r = { pct: 0, ok: 0, total: 0, prazo: null, prox: null };
    try {
      A.estado = Object.assign(A.novoEstado(id), A.lerProc(id) || {});
      var ps = A.passos().filter(function (p) { return !p.opcional; });
      r.total = ps.length; r.ok = ps.filter(function (p) { return A.estado.feitos[p.id]; }).length;
      r.pct = r.total ? Math.round(r.ok / r.total * 100) : 0;
      r.prox = ps.filter(function (p) { return !A.estado.feitos[p.id]; })[0] || null;
      var agora = Date.now(), zs = A.listaPrazos ? A.listaPrazos().filter(function (x) { return !x.marco || x.lim >= Date.now(); }) : [];
      zs.sort(function (a, b) { return a.lim - b.lim; });
      var z = zs.filter(function (x) { return x.lim >= agora - 864e5 * 400; })[0];
      if (z) { var dias = Math.ceil((z.lim - agora) / 864e5); r.prazo = { rot: z.rot, lim: z.lim, dias: dias, cls: dias < 0 ? 'venc' : dias <= 3 ? 'alerta' : 'okp' }; }
    } catch (e) { /* ignora */ } finally { A.estado = salvo; }
    return r;
  };
  function textoPrazo(z) { return z.dias < 0 ? 'vencido há ' + Math.abs(z.dias) + ' dia(s)' : z.dias === 0 ? 'vence hoje' : 'faltam ' + z.dias + ' dia(s)'; }
  function linhaProc(p) {
    return '<button class="lp" data-proc="' + p.id + '"><span class="lp-ic">' + (p.icone || '📄') + '</span><span class="lp-tx"><b>' + esc(p.sigla) + '</b><span>' + esc(p.nome) + '</span></span>' + tagProc(p) + '</button>';
  }
  function renderCards(q) {
    q = String(q || '').toLowerCase().trim();
    var todos = A.ORDEM.map(function (id) { return A.PROCS[id]; });
    if (q) {
      var achados = todos.filter(function (p) { return (p.sigla + ' ' + p.nome + ' ' + p.grupo + ' ' + (p.descricao || '')).toLowerCase().indexOf(q) >= 0; });
      $('#cards-proc').innerHTML = achados.length ? '<div class="lista-proc">' + achados.map(linhaProc).join('') + '</div>' : '<p class="muted">Nenhum procedimento encontrado. Tente outra palavra ou pergunte nas <button class="link" id="ir-duvidas-card">Dúvidas do Encarregado</button>.</p>';
      return;
    }
    var h = '';
    var and = todos.filter(function (p) { return p.fase === 1 && !p.externo && A.emAndamento(p.id); });
    if (and.length) {
      h += '<div class="home-bloco"><h3>Em andamento neste aparelho</h3><div class="andamento">' + and.map(function (p) {
        var r = A.resumoProc(p.id);
        return '<button class="and-card" data-proc="' + p.id + '"><span class="and-top"><span>' + (p.icone || '📄') + '</span><b>' + esc(p.sigla) + '</b><span>' + esc(p.nome) + '</span></span>' +
          '<span class="mini-barra"><i style="width:' + r.pct + '%"></i></span>' +
          '<span class="and-info"><span>' + r.ok + ' de ' + r.total + ' passos</span>' + (r.prazo ? '<span class="przchip ' + r.prazo.cls + '">⏰ ' + textoPrazo(r.prazo) + '</span>' : '<span>sem prazo calculado</span>') + '</span></button>';
      }).join('') + '</div></div>';
    }
    h += '<button class="banner-dv" id="ir-duvidas-card"><span class="bd-ic">❓</span><span><b>Dúvidas do Encarregado</b><small>Pergunte do seu jeito: base do NJD com IA, sem sair do procedimento.</small></span><em>Perguntar</em></button>';
    h += '<div class="home-bloco"><h3>Mais usados</h3><div class="cards destaques">' + DESTAQUES.map(function (id) {
      var p = A.PROCS[id]; if (!p) return '';
      return '<button class="pcard" data-proc="' + p.id + '"><span class="pc-ic">' + (p.icone || '📄') + '</span><span class="pc-sig">' + esc(p.sigla) + '</span><span class="pc-nome">' + esc(p.nome) + '</span><span class="pc-desc">' + esc(p.descricao || '') + '</span>' + tagProc(p) + '</button>';
    }).join('') + '</div></div>';
    var porGrupo = {};
    todos.forEach(function (p) { if (DESTAQUES.indexOf(p.id) < 0) (porGrupo[p.grupo] = porGrupo[p.grupo] || []).push(p); });
    h += '<div class="home-bloco"><h3>Todos os procedimentos</h3><div class="lista-proc">';
    ORDEM_GRUPOS.concat(Object.keys(porGrupo).filter(function (g) { return ORDEM_GRUPOS.indexOf(g) < 0; })).forEach(function (g) {
      var ps = porGrupo[g]; if (!ps) return;
      h += '<div class="lista-grupo">' + esc(g) + '</div>' + ps.map(linhaProc).join('');
    });
    h += '</div></div>';
    $('#cards-proc').innerHTML = h;
  }
  function abrirFase2(p) {
    A.abrirJanela('<h2>' + esc(p.sigla) + ' – ' + esc(p.nome) + '</h2><p>' + esc(p.descricao || '') + '</p>' +
      '<p class="val atencao">Este procedimento está na <b>2ª fase</b> do Bizu do Encarregado – 34º BPM: o roteiro e as peças preenchidas ainda serão incluídos. Enquanto isso:</p>' +
      '<div class="acoes-linha"><a class="btn" href="' + esc(p.fonte) + '" target="_blank" rel="noopener">Abrir o guia e os modelos no Bizu ↗</a>' +
      '<button class="btn sec" data-abrir-assistente="Me oriente passo a passo no ' + esc(p.sigla + ' – ' + p.nome) + ': legislação, peças, prazos e erros comuns.">🤖 Pedir orientação ao Assistente</button></div>');
  }

  // ---------------------------------------------------------- navegação
  A.entrarProc = function (id) {
    var p = A.PROCS[id]; if (!p) return irInicio();
    if (p.externo) { location.href = p.externo; return; }
    if (p.fase === 2) { abrirFase2(p); return; }
    A.abrirProc(id);
    if (location.hash !== '#p/' + id) history.replaceState(null, '', '#p/' + id);
    setTimeout(function () { receberAssessor(p); }, 300);
    $('#tela-inicio').hidden = true; $('#tela-proc').hidden = false; $('#nav-proc').hidden = false;
    $('#proc-label').hidden = false; $('#proc-label').textContent = p.sigla;
    $('#uni-titulo').textContent = p.nome + (A.unidade.sigla ? ' · ' + A.unidade.sigla : '');
    $('#proc-icone').textContent = p.icone || '📄'; $('#proc-nome').textContent = p.sigla + ' – ' + p.nome; $('#proc-desc').textContent = p.descricao || '';
    $('#proc-links').innerHTML = (p.fonte ? '<a class="btn sec mini" href="' + esc(p.fonte) + '" target="_blank" rel="noopener">📖 Guia no Bizu ↗</a>' : '') +
      (p.drive ? '<a class="btn sec mini" href="' + esc(p.drive) + '" target="_blank" rel="noopener">📁 Modelos originais ↗</a>' : '') +
      '<button class="btn sec mini" data-abrir-assistente="Explique o ' + esc(p.sigla) + ' do início ao fim, com prazos e erros comuns.">🤖 Explicar este procedimento</button>';
    $('#proc-aviso').hidden = !p.aviso; $('#proc-aviso').textContent = p.aviso ? '⚠️ ' + p.aviso : '';
    $('#proc-legis').innerHTML = (p.legislacao || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') || '<li>—</li>';
    $$('[data-so]').forEach(function (b) { b.hidden = !(p[b.dataset.so] || (b.dataset.so === 'reds' && p.campos.some(function (f) { return f.k === 'reds' || f.k === 'data_fato'; }))); });
    document.body.classList.add('em-proc');
    renderForm(); renderRoteiro(); renderBarema(); mostrarAba(abaAtual); A.atualizarTudo(); faixa(); barraProc();
    window.scrollTo(0, 0);
    if (A._expirou) { A.toast('Os dados anteriores foram apagados (mais de 72h sem uso).', 6000); A._expirou = false; }
  };
  function irInicio() {
    A.fecharProc(); history.replaceState(null, '', '#inicio');
    $('#tela-inicio').hidden = false; $('#tela-proc').hidden = true; $('#nav-proc').hidden = true; $('#proc-label').hidden = true;
    $('#uni-titulo').textContent = 'Assistente do encarregado de procedimentos administrativos e de Polícia Judiciária Militar';
    document.body.classList.remove('em-proc');
    renderUnidade(); renderCards($('#busca-proc').value); faixa(); barraInicio(); window.scrollTo(0, 0);
  }
  // Dúvidas: painel por cima da tela atual — o encarregado não perde o que estava fazendo
  function irDuvidas(peca) { A.abrirDuvidas(A.estado ? A.estado.proc : '', peca); }
  A.irDuvidas = irDuvidas;
  function mostrarAba(a) {
    abaAtual = a;
    ['dados', 'roteiro', 'prazos', 'conf'].forEach(function (x) { $('#aba-' + x).hidden = x !== a; });
    $$('[data-aba]').forEach(function (b) { b.classList.toggle('ativo', b.dataset.aba === a); });
    if (a === 'conf') A.renderValidador();
    if (a === 'prazos') { A.atualizarPrazos(); A.desenharLinhaTempo(); }
    if (a === 'roteiro') renderRoteiro();
    renderLateral(); if (window.F34) F34.marcarBarra(a);
  }

  // ---------------------------------------------------------- formulário genérico
  function campoHTML(f, v, attr) {
    var span = f.span ? ' class="span' + f.span + '"' : '', ob = f.obr ? ' <b class="obr">*</b>' : '';
    var a = attr + '="' + f.k + '"', ph = f.ph ? ' placeholder="' + esc(f.ph) + '"' : '';
    v = v == null ? '' : v;
    if (f.tipo === 'textarea') return '<label' + span + '><span>' + esc(f.rot) + ob + '</span><textarea ' + a + ' rows="3"' + ph + '>' + esc(v) + '</textarea></label>';
    if (f.tipo === 'select') return '<label' + span + '><span>' + esc(f.rot) + ob + '</span><select ' + a + '>' + f.op.map(function (o) { return '<option value="' + esc(o) + '"' + (o === v ? ' selected' : '') + '>' + esc(o || '—') + '</option>'; }).join('') + '</select></label>';
    var t = { date: 'date', time: 'time', number: 'number' }[f.tipo] || 'text';
    return '<label' + span + '><span>' + esc(f.rot) + ob + '</span><input type="' + t + '" ' + a + ' value="' + esc(v) + '"' + ph + (f.tipo === 'reais' ? ' inputmode="decimal"' : '') + '></label>';
  }
  function opcoesPosto(sel, civil) {
    return (civil ? '<option value="">(civil / sem posto)</option>' : '<option value="">—</option>') +
      A.POSTOS.map(function (p) { return '<option' + (p === A.fmt.posto(sel) ? ' selected' : '') + '>' + p + '</option>'; }).join('');
  }
  var CAMPOS_PESSOA = [{ k: 'cpf', rot: 'CPF' }, { k: 'rg', rot: 'RG' }, { k: 'nascimento', rot: 'Nascimento', tipo: 'date' }, { k: 'sexo', rot: 'Sexo', tipo: 'select', op: ['', 'M', 'F'] },
    { k: 'filiacao', rot: 'Filiação', span: 2 }, { k: 'profissao', rot: 'Profissão' }, { k: 'endereco', rot: 'Endereço completo', span: 2 }, { k: 'telefone', rot: 'Telefone' }];
  function blocoPessoa(g, obj, idx) {
    var rot = g.lista ? g.rot + ' ' + (idx + 1) : g.rot, civil = g.tipo === 'pessoa';
    var h = '<div class="pessoa" data-grupo="' + g.k + '"' + (idx != null ? ' data-i="' + idx + '"' : '') + '><div class="rot">' + esc(rot) +
      (g.lista && idx >= (g.min || 0) ? '<button type="button" class="lnk rem" data-rem="' + g.k + '" data-i="' + idx + '">remover</button>' : '') + '</div><div class="g4">' +
      '<label>Posto/Grad.<select data-k="posto">' + opcoesPosto(obj.posto, civil) + '</select></label>' +
      '<label class="span2">Nome completo<input data-k="nome" value="' + esc(obj.nome || '') + '"></label>' +
      '<label>Nº de polícia<input data-k="num" value="' + esc(obj.num || '') + '" inputmode="numeric"></label>' +
      '<label class="span2">Unidade (militar)<input data-k="unidade" value="' + esc(obj.unidade || '') + '" placeholder="ex.: 5º Pel/8ª Cia PM/34º BPM"></label>';
    if (civil) h += '</div><details class="mais"' + (obj.cpf || obj.endereco ? ' open' : '') + '><summary>Qualificação de civil (CPF, RG, endereço…)</summary><div class="g4">' +
      CAMPOS_PESSOA.map(function (f) { return campoHTML(f, obj[f.k], 'data-k'); }).join('') + '</div></details><div class="g4">';
    h += (g.extra || []).map(function (f) { return campoHTML(f, obj[f.k], 'data-k'); }).join('');
    return h + '</div></div>';
  }
  function renderForm() {
    var p = A.proc(), d = A.estado.dados, h = '';
    h += '<div class="g3"><label>Data das peças (padrão: hoje)<input type="date" data-campo="data_doc" value="' + esc(d.data_doc || '') + '"></label>' +
      '<label>Cidade (padrão: da Unidade)<input data-campo="cidade" value="' + esc(d.cidade || '') + '" placeholder="' + esc(A.unidade.cidade || '') + '"></label></div>';
    var secs = [];
    p.campos.forEach(function (f) { if (secs.indexOf(f.sec || 'Dados') < 0) secs.push(f.sec || 'Dados'); });
    secs.forEach(function (s, i) {
      h += '<fieldset><legend>' + esc(s) + '</legend><div class="g3">' + p.campos.filter(function (f) { return (f.sec || 'Dados') === s; }).map(function (f) { return campoHTML(f, d[f.k], 'data-campo'); }).join('') + '</div></fieldset>';
      if (i === 0) h += '<fieldset><legend>Pessoas</legend>' + p.grupos.map(function (g) {
        if (!g.lista) return blocoPessoa(g, A.estado.grupos[g.k] || {});
        return (A.estado.grupos[g.k] || []).map(function (x, j) { return blocoPessoa(g, x, j); }).join('') + '<button type="button" class="lnk" data-add="' + g.k + '">+ adicionar ' + esc(g.rot.toLowerCase()) + '</button>';
      }).join('') + '</fieldset>';
    });
    $('#form-dados').innerHTML = h;
    resumo();
  }
  function lerForm() {
    var d = A.estado.dados;
    $$('#form-dados [data-campo]').forEach(function (el) { d[el.dataset.campo] = el.value; });
    A.proc().grupos.forEach(function (g) {
      var boxes = $$('#form-dados [data-grupo="' + g.k + '"]').map(function (box) { var o = {}; $$('[data-k]', box).forEach(function (el) { o[el.dataset.k] = el.value; }); return o; });
      A.estado.grupos[g.k] = g.lista ? boxes : (boxes[0] || {});
    });
    A.salvar();
  }
  function resumo() {
    var p = A.proc(), d = A.estado.dados, c = A.contexto();
    var ref = d.portaria || d.numero || d.reds || '—';
    var enc = c.encarregado || c.relator || '—';
    $('#resumo').innerHTML = '<b>' + esc(p.sigla) + ':</b> ' + esc(ref) + ' · <b>Responsável:</b> ' + esc(enc);
  }

  // ---------------------------------------------------------- roteiro
  function renderRoteiro() {
    var h = '', n = 0, fAnt = '';
    A.passos().forEach(function (p) {
      if (p.fase !== fAnt) { if (fAnt) h += '</div>'; h += '<div class="fase"><h3>' + esc(p.faseTitulo) + '</h3>'; fAnt = p.fase; }
      n++;
      var feito = !!A.estado.feitos[p.id], pc = A.estado.pecas[p.modelo] || {}, m = p.modelo && A.modelo(p.modelo);
      h += '<div class="passo' + (feito ? ' ok' : '') + '" id="passo-' + esc(p.id).replace(/[^\w-]/g, '_') + '"><div class="num">' + n + '</div><div><div class="pt"><h4>' + esc(p.titulo) + '</h4>' +
        (p.opcional ? '<span class="tag">se for o caso</span>' : '') + (p.prazo ? '<span class="tag red">prazo</span>' : '') + (pc.paragrafos ? '<span class="tag">✏️ editada</span>' : '') + '</div>' +
        '<div class="meta"><b>Quem:</b> ' + esc(p.quem || '—') + ' · <b>Base:</b> ' + esc(p.base || '—') + '</div>' + (p.oque ? '<div>' + esc(p.oque) + '</div>' : '') +
        (m && m.orientacao ? '<details class="erros"><summary>💡 Orientação</summary><p>' + esc(m.orientacao) + '</p></details>' : '') +
        (p.erros && p.erros.length ? '<details class="erros"><summary>⚠️ Evite estes erros (' + p.erros.length + ')</summary><ul>' + p.erros.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></details>' : '') +
        (p.modelo ? '<div class="acoes-linha"><button class="btn mini" data-previa="' + p.modelo + '">👁 Pré-visualizar / editar</button>' +
          '<button class="btn sec mini" data-abrir="' + p.modelo + '">Abrir (Word / Docs)</button>' +
          '<button class="btn sec mini" data-branco="' + p.modelo + '">Em branco</button>' +
          (m && m.oitiva ? '<button class="btn sec mini" data-abrir-audios>🎙 Áudio da oitiva</button>' : '') +
          (m && m.original ? '<a class="btn sec mini" href="https://drive.google.com/file/d/' + esc(m.original) + '/view" target="_blank" rel="noopener">Modelo original ↗</a>' : '') +
          (p.opcional ? '<label class="chk"><input type="checkbox" data-incluir="' + p.modelo + '"' + (pc.incluir === true ? ' checked' : '') + '> incluir no .zip</label>' : '') + '</div>' : '') +
        '<button class="btn sec mini dv-peca" data-duvida-peca="' + esc(p.titulo) + '">❓ Dúvida nesta etapa</button>' +
        '<label class="chk"><input type="checkbox" data-feito="' + p.id + '"' + (feito ? ' checked' : '') + '> ' + (p.modelo ? 'pronta e assinada' : 'feito') + '</label>' +
        '</div></div>';
    });
    if (fAnt) h += '</div>';
    $('#roteiro').innerHTML = h;
    atualizarProgresso();
  }
  function atualizarProgresso() {
    var ps = A.passos().filter(function (p) { return !p.opcional; });
    var ok = ps.filter(function (p) { return A.estado.feitos[p.id]; }).length, pct = ps.length ? Math.round(ok / ps.length * 100) : 0;
    $('#barra').style.width = pct + '%'; $('#barra-txt').textContent = ok + ' de ' + ps.length + ' passos obrigatórios concluídos (' + pct + '%)';
  }
  function renderBarema() {
    var b = A.proc().barema || [];
    $('#barema').innerHTML = b.map(function (t, i) { return '<li><label><input type="checkbox" data-bar="b' + i + '"' + (A.estado.barema['b' + i] ? ' checked' : '') + '> ' + esc(t) + '</label></li>'; }).join('');
  }
  function imprimirRoteiro() {
    var p = A.proc(), h = '<div class="folha"><h2>' + esc(p.sigla + ' – ' + p.nome) + '</h2><p>' + esc((p.legislacao || []).join(' · ')) + '</p>';
    var fAnt = '';
    A.passos().forEach(function (x, i) {
      if (x.fase !== fAnt) { h += '<h3>' + esc(x.faseTitulo) + '</h3>'; fAnt = x.fase; }
      h += '<p>☐ <b>' + (i + 1) + '. ' + esc(x.titulo) + '</b> — ' + esc(x.quem || '') + ' · ' + esc(x.base || '') + (x.oque ? '<br>' + esc(x.oque) : '') + '</p>';
    });
    h += '<h3>Barema</h3>' + (p.barema || []).map(function (t) { return '<p>☐ ' + esc(t) + '</p>'; }).join('') + '</div>';
    var box = $('#impressao'); box.className = 'so-impressao'; box.innerHTML = h;
    setTimeout(function () { window.print(); setTimeout(function () { box.innerHTML = ''; }, 1000); }, 50);
  }
  A.preencherForm = function () { if (!A.estado) return; renderForm(); renderRoteiro(); };
  A.atualizarTudo = function () { if (!A.estado) return; resumo(); A.atualizarPrazos(); A.desenharLinhaTempo(); if (abaAtual === 'conf') A.renderValidador(); renderLateral(); };
  A.recarregarTela = function () { if (A.estado) A.entrarProc(A.estado.proc); else irInicio(); };

  // ---------------------------------------------------------- integração: qualificação vinda do Assessor Jurídico
  function pendAssessor() { var q = null; try { q = JSON.parse(localStorage.getItem('assessor34-qualificacao') || 'null'); } catch (e) { q = null; } return q && q.destino === 'bizu' && Date.now() - q.t < 60 * 60e3 ? q : null; }
  function receberAssessor(p) {
    var q = pendAssessor(); if (!q || !A.estado || !p) return;
    var ks = (p.campos || []).map(function (f) { return f.k; }), temCrime = ks.indexOf('crime') >= 0, temFato = ks.indexOf('fato') >= 0;
    if (!temCrime && !temFato) return;
    var d = A.estado.dados || (A.estado.dados = {});
    A.abrirJanela('<h2>⚖️ Qualificação recebida do Assessor Jurídico</h2>' +
      '<p><b>Tipificação:</b> ' + esc(q.tipificacao || '—') + (q.titulos ? ' (' + esc(q.titulos) + ')' : '') + '</p>' +
      (q.militar ? '' : '<div class="val atencao">⚠️ <span>O Assessor não identificou crime militar: confira se o procedimento é o adequado.</span></div>') +
      (temCrime ? '<label class="chk"><input type="checkbox" id="as-crime" checked> Preencher “Crime militar em tese”' + (d.crime ? ' (substitui: ' + esc(d.crime) + ')' : '') + '</label>' : '') +
      (temFato ? '<label class="chk"><input type="checkbox" id="as-fato"' + (d.fato ? '' : ' checked') + '> Preencher a síntese do fato com o fato narrado' + (d.fato ? ' (substitui o texto atual)' : '') + '</label>' : '') +
      '<p class="muted">Apoio à decisão: confira com o NJD.</p><div class="acoes-linha"><button class="btn sec" id="as-nao">Agora não</button><button class="btn" id="as-sim">Aplicar a ' + esc(p.sigla || 'este procedimento') + '</button></div>');
    var fim = function () { try { localStorage.removeItem('assessor34-qualificacao'); } catch (e) { /* ignora */ } A.fecharJanela(); };
    $('#as-nao').addEventListener('click', fim);
    $('#as-sim').addEventListener('click', function () {
      if ($('#as-crime') && $('#as-crime').checked && q.tipificacao) d.crime = q.tipificacao;
      if ($('#as-fato') && $('#as-fato').checked && q.fato) d.fato = q.fato;
      A.salvar(); fim(); A.preencherForm(); A.toast('Qualificação aplicada. Confira os campos do fato.', 6000);
    });
  }
  A.pendenciaAssessor = pendAssessor;

  // ---------------------------------------------------------- MAPPA anotado
  function abrirMappa(qInicial) {
    var cfg = window.APF_CONFIG || {};
    A.abrirJanela('<h2>📘 MAPPA anotado</h2><p>Manual de Processos e Procedimentos Administrativos (Res. Conjunta nº 4.220/2012), com anotações do professor.</p>' +
      (A.htmlBuscaMappa ? A.htmlBuscaMappa() : '') +
      '<h3>PDF completo</h3><div class="acoes-linha" id="mappa-acoes"><span class="muted">Verificando a cópia do site…</span></div>' +
      '<p class="muted">Dica: o Assistente IA responde dúvidas citando os artigos; confira a redação no MAPPA anotado.</p>');
    if (A.ligarBuscaMappa) A.ligarBuscaMappa(typeof qInicial === 'string' ? qInicial : '');
    var local = cfg.MAPPA_LOCAL || 'mappa-anotado.pdf', drive = cfg.MAPPA_DRIVE || '';
    fetch(local, { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok; }).catch(function () { return false; }).then(function (ok) {
      var h = '';
      if (ok) h += '<a class="btn" href="' + esc(local) + '" download="MAPPA anotado.pdf">⬇ Baixar MAPPA anotado (PDF)</a><a class="btn sec" href="' + esc(local) + '" target="_blank" rel="noopener">Abrir no navegador</a>';
      if (drive) h += '<a class="btn' + (ok ? ' sec' : '') + '" href="' + esc(drive) + '" target="_blank" rel="noopener">' + (ok ? 'Cópia no Google Drive ↗' : '⬇ Baixar MAPPA anotado (Google Drive) ↗') + '</a>';
      if (!h) h = '<span class="val atencao">O arquivo ainda não foi publicado no site. Peça ao administrador para enviar "mappa-anotado.pdf" ao repositório.</span>';
      var el = $('#mappa-acoes'); if (el) el.innerHTML = h;
    });
  }

  A.abrirMappa = abrirMappa;

  // ---------------------------------------------------------- privacidade / configurações
  var ABAS = [['dados', '📝', 'Dados'], ['roteiro', '📄', 'Peças'], ['prazos', '⏰', 'Prazos'], ['conf', '✅', 'Conferir']];
  function renderLateral() {
    var el = $('#lateral'); if (!el || !A.estado) return;
    var p = A.proc(), r = A.resumoProc(p.id);
    var nDados = Object.keys(A.estado.dados || {}).filter(function (k) { return A.estado.dados[k]; }).length;
    var st = { dados: nDados ? nDados + (nDados === 1 ? ' campo' : ' campos') : 'preencher', roteiro: r.ok + '/' + r.total, prazos: r.prazo ? textoPrazo(r.prazo) : '—', conf: '' };
    var idProx = r.prox ? 'passo-' + String(r.prox.id).replace(/[^\w-]/g, '_') : '';
    el.innerHTML = '<div class="lt-proc"><span class="lt-ic">' + (p.icone || '📄') + '</span><span><b>' + esc(p.sigla) + '</b><small>' + esc(p.nome) + '</small></span></div>' +
      '<nav class="lt-passos">' + ABAS.map(function (a, i) {
        return '<button data-aba="' + a[0] + '"' + (abaAtual === a[0] ? ' class="ativo"' : '') + '><span class="lt-n">' + (i + 1) + '</span>' + a[2] + '<span class="lt-st">' + esc(st[a[0]]) + '</span></button>';
      }).join('') + '</nav>' +
      '<div class="lt-prog"><small>Progresso</small><span class="mini-barra"><i style="width:' + r.pct + '%"></i></span><span>' + r.ok + ' de ' + r.total + ' passos obrigatórios (' + r.pct + '%)</span></div>' +
      (r.prox ? '<div class="lt-prox"><small>Próximo passo</small><b>' + esc(r.prox.titulo) + '</b><button class="btn mini" data-ir-passo="' + idProx + '">Ir para este passo →</button></div>'
        : '<div class="lt-prox"><small>Próximo passo</small><b>Todos os passos obrigatórios concluídos.</b><button class="btn mini" data-aba="conf">Fazer a conferência final →</button></div>') +
      (r.prazo ? '<div class="lt-prazo ' + r.prazo.cls + '"><small>Prazo mais próximo</small><b>' + esc(r.prazo.rot) + '</b><span>' + textoPrazo(r.prazo) + ' · ' + new Date(r.prazo.lim).toLocaleDateString('pt-BR') + '</span></div>'
        : '<div class="lt-prazo"><small>Prazo</small><span>Preencha as datas em Dados para calcular.</span></div>');
    if (window.F34 && document.getElementById('f34-barra') && document.body.classList.contains('em-proc')) {
      var b = document.querySelector('#f34-barra [data-id="prazos"] .f34-selo');
      var precisa = r.prazo && r.prazo.dias <= 3;
      if (precisa && !b) barraProc(); else if (!precisa && b) barraProc();
    }
  }
  function maisItens(extra) {
    return (extra || []).concat([
      { ic: '❓', txt: 'Dúvidas do Encarregado', clique: '#ir-duvidas' },
      { ic: '🤖', txt: 'Assistente IA', clique: '#abrir-assistente' },
      { ic: '📘', txt: 'MAPPA anotado', clique: '#abrir-mappa' },
      { ic: A.pref.persistir ? '💾' : '🔒', txt: 'Privacidade e avisos', clique: abrirInfo },
      { ic: '⚙️', txt: 'Configurações', clique: '#abrir-config' },
      { ic: '♿', txt: 'Acessibilidade', desc: 'Letra maior, alto contraste e leitura em voz', clique: function () { F34.abrirAcess(); } },
      { ic: '🧭', txt: 'Tour de apresentação', clique: function () { F34._tour && F34._tour(true); } },
      { ic: '🧰', txt: 'Outras ferramentas do 34º BPM', clique: function () { F34.abrirFerramentas(); } }]);
  }
  function barraInicio() {
    if (!window.F34) return;
    F34.barra([
      { id: 'inicio', ic: '🏠', txt: 'Início', ativo: true, clique: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); } },
      { id: 'duvidas', ic: '❓', txt: 'Dúvidas', clique: '#ir-duvidas' },
      { id: 'assist', ic: '🤖', txt: 'Assistente', clique: '#abrir-assistente' },
      { id: 'mappa', ic: '📘', txt: 'MAPPA', clique: '#abrir-mappa' },
      { id: 'mais', ic: '☰', txt: 'Mais', clique: function () { F34.folha('Mais opções', maisItens()); } }]);
  }
  function barraProc() {
    if (!window.F34 || !A.estado) return;
    var r = A.resumoProc(A.estado.proc), selo = r.prazo && r.prazo.dias <= 3 ? (r.prazo.dias < 0 ? '!' : String(r.prazo.dias)) : '';
    F34.barra(ABAS.map(function (a) {
      return { id: a[0], ic: a[1], txt: a[2], ativo: abaAtual === a[0], selo: a[0] === 'prazos' ? selo : '', clique: function () { mostrarAba(a[0]); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
    }).concat([{ id: 'mais', ic: '☰', txt: 'Mais', clique: function () {
      F34.folha('Mais opções', maisItens([{ ic: '🏠', txt: 'Trocar de procedimento', desc: 'Voltar à lista de procedimentos', clique: '#ir-inicio' }, { ic: '👁', txt: 'Pré-visualizar as peças', clique: '#abrir-previa-topo' }]));
    } }]));
  }
  function abrirInfo() {
    var p = A.pref.persistir;
    A.abrirJanela('<h2>' + (p ? '💾 Uso pessoal' : '🔒 Sessão protegida') + '</h2>' +
      '<p>' + (p ? 'Os dados dos procedimentos ficam salvos <b>neste aparelho</b> e são apagados após 72h sem uso. Use só no seu celular ou computador pessoal.'
        : 'Os dados dos procedimentos <b>somem ao fechar esta aba</b>. É o ideal para computador compartilhado.') + '</p>' +
      '<div class="acoes-linha"><button class="btn sec" id="faixa-mudar">' + (p ? 'Mudar para Sessão protegida' : 'Manter neste aparelho (uso pessoal)') + '</button></div>' +
      '<p class="muted">Os dados <b>nunca</b> são enviados a um servidor do site (LGPD). Só vão para a IA se você usar a IA, e com nomes e números anonimizados.</p>' +
      '<h3>Aviso importante</h3><p class="aviso">Ferramenta de apoio. <b>Não substitui</b> o MAPPA, o CEDM, o CPPM, o MAGEF nem os manuais oficiais da PMMG. Valide sempre com o NJD da Unidade.</p>' +
      '<div class="acoes-linha" style="justify-content:flex-end"><button class="btn" data-fechar>Entendi</button></div>');
  }
  function faixa() {
    var bi = $('#btn-info');
    if (bi) { bi.innerHTML = (A.pref.persistir ? '💾' : '🔒') + '<span class="bt-txt">' + (A.pref.persistir ? 'Uso pessoal' : 'Sessão protegida') + '</span>'; bi.title = 'Privacidade e avisos'; }
    if (!$('#janela').hidden && $('#janela-corpo #faixa-mudar')) abrirInfo();
    var p = A.pref.persistir;
    $('#faixa-privacidade').innerHTML = '<div class="wrap">' + (p
      ? '<span>💾 <b>Uso pessoal:</b> os dados ficam salvos neste aparelho e são apagados após 72h sem uso.</span> <button class="lnk" id="faixa-mudar">Mudar para Sessão protegida</button>'
      : '<span>🔒 <b>Sessão protegida:</b> os dados somem ao fechar esta aba (ideal para computador compartilhado).</span> <button class="lnk" id="faixa-mudar">Manter neste aparelho (uso pessoal)</button>') + '</div>';
  }
  function abrirConfig() {
    var p = A.pref, temChave = !!A.chaveIA(), temClaude = !!A.chaveClaude();
    A.abrirJanela('<h2>⚙️ Configurações</h2>' +
      '<h3>Privacidade</h3><label class="chk"><input type="checkbox" id="cf-persistir"' + (p.persistir ? ' checked' : '') + '> Manter os dados neste aparelho (somente celular/computador pessoal). Apagados após 72h sem uso.</label>' +
      '<h3>Abrir peças em</h3><select id="cf-abrir"><option value="perguntar">Perguntar sempre</option><option value="word">Word (.docx)</option><option value="gdocs">Google Docs</option></select>' +
      '<h3>Inteligência artificial (opcional)</h3><p class="muted">Vale para as Dúvidas, o Assistente e a IA dentro das peças. Também dá para trocar a qualquer momento no seletor "IA:" do painel. O site funciona por completo sem IA.</p>' +
      '<select id="cf-ia">' + (A.temConta ? '<option value="conta">Claude da sua conta (automático, recomendado)</option>' : '') + '<option value="off">Desligada</option><option value="copiar">Copiar e colar (grátis, sem chave, funciona no celular)</option><option value="gemini">Gemini grátis (ou com a sua chave abaixo)</option><option value="claude">Claude automático (chave da API, paga por uso)</option><option value="navegador">IA do próprio navegador (experimental, Chrome de computador)</option></select>' +
      '<div id="cf-gemini"><label>Sua chave do Gemini (opcional: sem ela, usa o Gemini grátis)<input id="cf-chave" type="password" autocomplete="off" placeholder="' + (temChave ? '•••••• (salva)' : 'cole sua chave aqui') + '"></label>' +
      '<div class="acoes-linha"><a class="btn sec mini" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Obter chave gratuita</a><button class="btn sec mini" id="cf-apagar-chave">Apagar minha chave</button></div>' +
      '<label>Modelo<input id="cf-modelo" value="' + esc(p.gemini_modelo) + '"></label><p class="muted">O plano gratuito tem limite de pedidos por minuto e por dia. A chave fica só neste aparelho.</p></div>' +
      '<div id="cf-claude"><label>Chave da API do Claude (Anthropic)<input id="cf-chave-claude" type="password" autocomplete="off" placeholder="' + (temClaude ? '•••••• (salva)' : 'cole sua chave aqui') + '"></label>' +
      '<div class="acoes-linha"><a class="btn sec mini" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">Obter chave</a><button class="btn sec mini" id="cf-apagar-claude">Apagar minha chave</button></div>' +
      '<label>Modelo<input id="cf-modelo-claude" value="' + esc(p.claude_modelo) + '"></label><p class="muted">A API do Claude é paga por uso (créditos na conta). Para usar o Claude de graça, escolha "Copiar e colar" com o Claude como preferido.</p></div>' +
      '<div id="cf-colar"><label>IA preferida no copiar e colar<select id="cf-ia-colar"><option value="gemini">Gemini</option><option value="claude">Claude</option><option value="chatgpt">ChatGPT</option></select></label></div>' +
      '<p id="cf-nav" class="muted"></p>' +
      '<label class="chk"><input type="checkbox" id="cf-anon"' + (p.anonimizar ? ' checked' : '') + '> Anonimizar antes de enviar (recomendado)</label>' +
      '<h3>Google Docs</h3><label>Client ID OAuth do Google (opcional, ver README)<input id="cf-gid" value="' + esc(p.google_client_id) + '" placeholder="xxxx.apps.googleusercontent.com"></label>' +
      '<div class="acoes-linha"><button class="btn sec mini" id="cf-sair-google">Desconectar conta Google</button></div>' +
      '<h3>Tudo</h3><div class="acoes-linha"><button class="btn perigo mini" id="cf-apagar-tudo">Apagar todos os dados do site neste aparelho</button></div>' +
      '<div class="acoes-linha" style="justify-content:flex-end"><button class="btn" id="cf-salvar">Salvar</button></div>');
    if (A.temConta) Array.prototype.forEach.call($('#cf-ia').querySelectorAll('option'), function (o) { if (['gemini', 'claude', 'navegador'].indexOf(o.value) >= 0) o.remove(); });
    $('#cf-abrir').value = p.abrir_em; $('#cf-ia').value = A.temConta && ['gemini', 'claude', 'navegador', 'off'].indexOf(p.ia) >= 0 ? 'conta' : p.ia; $('#cf-ia-colar').value = p.ia_colar || 'gemini';
    function vis() {
      $('#cf-gemini').hidden = $('#cf-ia').value !== 'gemini'; $('#cf-claude').hidden = $('#cf-ia').value !== 'claude'; $('#cf-colar').hidden = $('#cf-ia').value !== 'copiar'; $('#cf-nav').textContent = '';
      if ($('#cf-ia').value === 'navegador') A.navegadorTemIA().then(function (s) { $('#cf-nav').textContent = s === 'indisponivel' || s === 'unavailable' ? '⚠️ Este navegador não tem IA embutida disponível. Use "Copiar e colar".' : 'IA do navegador: ' + s + ' (o modelo pode ser baixado no 1º uso).'; });
    }
    $('#cf-ia').onchange = vis; vis();
  }
  function salvarConfig() {
    var p = A.pref, persist = $('#cf-persistir').checked;
    if (persist !== p.persistir && persist && !salvarConfig.ok1) {
      A.confirmar('Manter os dados neste aparelho? Use apenas no SEU celular ou computador pessoal, nunca em computador compartilhado.', function () { salvarConfig.ok1 = true; salvarConfig(); });
      return;
    }
    salvarConfig.ok1 = false;
    if (persist !== p.persistir) A.mudarPersistencia(persist);
    if (!$('#cf-anon').checked && p.anonimizar && !salvarConfig.ok2) {
      A.confirmar('Sem anonimização, nomes e números reais vão para o serviço de IA. Confirmar?', function () { salvarConfig.ok2 = true; salvarConfig(); }, function () { $('#cf-anon').checked = true; salvarConfig(); });
      return;
    }
    salvarConfig.ok2 = false;
    p.abrir_em = $('#cf-abrir').value; p.ia = $('#cf-ia').value; p.anonimizar = $('#cf-anon').checked;
    p.gemini_modelo = $('#cf-modelo').value.trim() || 'gemini-flash-latest';
    p.claude_modelo = $('#cf-modelo-claude').value.trim() || 'claude-sonnet-5-5'; p.ia_colar = $('#cf-ia-colar').value;
    var cc = $('#cf-chave-claude').value.trim(); if (cc) A.definirChaveClaude(cc);
    if (A.temConta && ['claude', 'gemini', 'navegador'].indexOf(p.ia) >= 0) p.ia = 'conta';
    if (p.ia === 'claude' && !A.chaveClaude()) { A.toast('Informe a chave da API do Claude.'); return; }
    p.google_client_id = $('#cf-gid').value.trim();
    var ch = $('#cf-chave').value.trim(); if (ch) A.definirChaveIA(ch);
    A.salvarPref(); A.fecharJanela(); faixa(); A.atualizarSeletoresIA(); document.dispatchEvent(new CustomEvent('bizu-ia-trocada')); A.toast('Configurações salvas.');
  }
  function copiarParaDocs() {
    var c = A.contexto(), ctx = {};
    Object.keys(c).forEach(function (k) { if (typeof c[k] === 'string' && c[k]) ctx[k] = c[k]; });
    var json = JSON.stringify({ app: 'bizu34', proc: A.estado.proc, contexto: ctx, anonimizar: A.mapaAnonimizacao() });
    var cod = btoa(unescape(encodeURIComponent(json)));
    (navigator.clipboard ? navigator.clipboard.writeText(cod) : Promise.reject()).then(function () {
      A.toast('Código copiado. No Google Docs: Extensões › Assistente Bizu › Abrir assistente › Dados › colar.', 7000);
    }).catch(function () { A.abrirJanela('<h2>Código para o Google Docs</h2><p class="muted">Copie o código abaixo e cole no Assistente Bizu do Google Docs.</p><textarea rows="6" readonly>' + esc(cod) + '</textarea>'); });
  }

  // ---------------------------------------------------------- eventos
  function ligar() {
    document.addEventListener('submit', function (e) { e.preventDefault(); });
    document.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.uni) { A.unidade[t.dataset.uni] = t.value; A.salvarUnidade(); renderUnidade(); return; }
      if (t.id === 'busca-proc') { renderCards(t.value); return; }
      if (t.closest('#form-dados')) { lerForm(); resumo(); }
    });
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'uni-sel') { escolherUnidade(t.value); return; }
      if (t.closest('#form-dados')) { lerForm(); A.atualizarTudo(); }
      if (t.dataset.feito) { A.estado.feitos[t.dataset.feito] = t.checked; t.closest('.passo').classList.toggle('ok', t.checked); A.salvar(); atualizarProgresso(); renderLateral(); }
      if (t.dataset.incluir) { var pc = A.estado.pecas[t.dataset.incluir] = A.estado.pecas[t.dataset.incluir] || {}; pc.incluir = t.checked; A.salvar(); }
      if (t.dataset.bar) { A.estado.barema[t.dataset.bar] = t.checked; A.salvar(); }
      if (t.id === 'incluir-orient') { A.pref.incluir_orientacoes = t.checked; A.salvarPref(); }
      if (t.id === 'carimbo-fls' || t.id === 'pv-carimbo') { A.pref.carimbo34 = t.checked; ['carimbo-fls', 'pv-carimbo'].forEach(function (i) { var e = document.getElementById(i); if (e) e.checked = t.checked; }); A.salvarPref(); A.toast && A.toast(t.checked ? 'As peças em Word sairão com o carimbo de folhas e rubrica.' : 'Carimbo de folhas desligado.'); }
      if (t.id === 'alertas-on') A.ativarAlertas(t.checked).then(function (on) { t.checked = on; });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.proc) A.entrarProc(b.dataset.proc);
      if (b.id === 'ir-inicio') irInicio();
      if (b.id === 'ir-duvidas' || b.id === 'ir-duvidas-card' || b.id === 'dv-fab') irDuvidas();
      if (b.dataset.duvidaPeca != null) irDuvidas(b.dataset.duvidaPeca);
      if (b.id === 'abrir-mappa-dv') abrirMappa();
      if (b.dataset.aba) mostrarAba(b.dataset.aba);
      if (b.id === 'btn-info') abrirInfo();
      if (b.dataset.irPasso) {
        mostrarAba('roteiro');
        setTimeout(function () { var el = document.getElementById(b.dataset.irPasso); if (!el) return; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('foco'); setTimeout(function () { el.classList.remove('foco'); }, 2200); }, 60);
      }
      if (b.dataset.previa) A.abrirPrevia(b.dataset.previa);
      if (b.dataset.abrir) A.abrirPreferido(b.dataset.abrir);
      if (b.dataset.branco) A.baixarPeca(b.dataset.branco, false);
      if (b.dataset.rem) { lerForm(); A.estado.grupos[b.dataset.rem].splice(+b.dataset.i, 1); A.salvar(); renderForm(); A.atualizarTudo(); }
      if (b.dataset.add) { lerForm(); A.estado.grupos[b.dataset.add].push({}); A.salvar(); renderForm(); }
      if (b.id === 'baixar-todos') { var r = A.validar().filter(function (x) { return x.n === 'erro'; }); if (r.length) A.toast('Atenção: o validador encontrou ' + r.length + ' erro(s). Confira a aba Conferência.', 6000); A.baixarZip(); }
      if (b.id === 'pdf-sicor') A.pdfSicor();
      if (b.id === 'imprimir-roteiro') imprimirRoteiro();
      if (b.id === 'abrir-previa-topo') A.abrirPrevia();
      if (b.id === 'abrir-reds') A.abrirREDS();
      if (b.id === 'abrir-qr') A.abrirQR();
      if (b.id === 'abrir-mappa') abrirMappa();
      if (b.id === 'copiar-gdocs') copiarParaDocs();
      if (b.id === 'abrir-config') abrirConfig();
      if (b.id === 'cf-salvar') salvarConfig();
      if (b.id === 'cf-apagar-claude') { A.definirChaveClaude(''); A.toast('Chave do Claude apagada deste aparelho.'); $('#cf-chave-claude').placeholder = 'cole sua chave aqui'; }
      if (b.id === 'cf-apagar-chave') { A.definirChaveIA(''); A.toast('Chave apagada deste aparelho.'); $('#cf-chave').placeholder = 'cole sua chave aqui'; }
      if (b.id === 'cf-sair-google') A.sairGoogle();
      if (b.id === 'cf-apagar-tudo') A.confirmar('Apagar TODOS os dados do site neste aparelho (procedimentos, Unidade, preferências e chave)?', function () { A.apagarTudo(); location.hash = ''; location.reload(); });
      if (b.id === 'faixa-mudar') {
        var on = !A.pref.persistir;
        var aplicar = function () { A.mudarPersistencia(on); faixa(); if ($('#janela') && !$('#janela').hidden && A.fecharJanela) A.fecharJanela(); A.toast(on ? 'Dados mantidos neste aparelho (apagados após 72h sem uso).' : 'Sessão protegida: os dados somem ao fechar a aba.'); };
        if (on) A.confirmar('Manter os dados neste aparelho? Use apenas no SEU celular ou computador pessoal.', aplicar); else aplicar();
      }
      if (b.id === 'limpar') A.confirmar('Apagar TODOS os dados deste procedimento? (A Unidade continua salva.)', function () { A.apagarProc(); A.salvar(); A.entrarProc(A.estado.proc); A.toast('Dados apagados.'); });
      if (b.dataset.irCampo) { mostrarAba('dados'); var alvo = $(b.dataset.irCampo); if (alvo) { var det = alvo.closest('details'); if (det) det.open = true; alvo.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { alvo.focus(); }, 400); } }
    });
    $('#janela').addEventListener('click', function (e) { if (e.target.id === 'janela') A.fecharJanela(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#janela').hidden) A.fecharJanela(); });
    window.addEventListener('hashchange', rota);
    setInterval(function () { if (A.estado) A.atualizarPrazos(); }, 60000);
    window.addEventListener('online', status); window.addEventListener('offline', status);
  }
  function status() { $('#offline-status').textContent = navigator.onLine ? '' : '📴 Sem internet: tudo funciona, exceto IA automática e Google Docs.'; }
  function rota() {
    if (location.hash === '#duvidas') { if (A.estado) irInicio(); irDuvidas(); return; }
    var m = location.hash.match(/^#p\/(\w+)/);
    if (m && A.PROCS[m[1]] && A.PROCS[m[1]].fase === 1 && !A.PROCS[m[1]].externo) { if (!A.estado || A.estado.proc !== m[1]) A.entrarProc(m[1]); }
    else if (A.estado) irInicio();
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () { var q = pendAssessor(); if (q && !(A.estado && A.proc())) A.toast('⚖️ Qualificação recebida do Assessor Jurídico (' + (q.tipificacao || '') + '). Abra o procedimento (ex.: IPM) para aplicar.', 9000); }, 1500);
    A.carregarUnidade(); ligar();
    $('#incluir-orient').checked = !!A.pref.incluir_orientacoes;
    ['#carimbo-fls', '#pv-carimbo'].forEach(function (q) { if ($(q)) $(q).checked = A.pref.carimbo34 !== false; });
    $('#alertas-on').checked = !!A.pref.alertas && 'Notification' in window && Notification.permission === 'granted';
    renderUnidade(); renderCards(''); faixa(); status();
    var m = location.hash.match(/^#p\/(\w+)/), ant = A.procAnterior();
    if (A.receberLevado && /^#levar=/.test(location.hash)) { var lev = location.hash; irInicio(); setTimeout(function () { A.receberLevado(lev); }, 300); } else if (location.hash === '#duvidas') { irInicio(); irDuvidas(); } else if (m && A.PROCS[m[1]]) A.entrarProc(m[1]); else if (ant && A.PROCS[ant] && !location.hash) A.entrarProc(ant); else irInicio();
    if (window.F34) {
      var tour = F34.tour('bizu34-tour-v1', [
        { titulo: 'Bem-vindo ao Bizu do Encarregado', texto: 'Monte as peças, controle os prazos e tire dúvidas dos procedimentos administrativos e de PJM. É uma <b>ferramenta de apoio</b>: não substitui o MAPPA, o CEDM, o CPPM nem o MAGEF. Valide sempre com o NJD.' },
        { sel: '#busca-proc', titulo: 'Escolha o procedimento', texto: 'Pesquise pela sigla ou pelo assunto (ex.: SAD, viatura, ouvidoria). Os mais usados ficam logo abaixo.' },
        { sel: '.banner-dv', titulo: 'Bateu uma dúvida?', texto: 'Pergunte do seu jeito. A resposta usa a base do NJD e o acervo da Doutrina Operacional (MAPPA Anotado e outras normas), com documento e página.' },
        { sel: '#btn-info', titulo: 'Seus dados', texto: 'Por padrão, os dados somem ao fechar a aba. No seu aparelho pessoal, você pode mantê-los salvos.' },
        { sel: '[data-f34-acess]', titulo: 'Acessibilidade', texto: 'Aumente a letra, ative o alto contraste para o sol forte e ouça as respostas em voz alta (🔊).' },
        { sel: '#f34-barra', titulo: 'Navegação', texto: 'No celular, use a barra de baixo. Dentro de um procedimento ela mostra Dados, Peças, Prazos e Conferir.' },
        { sel: '[data-f34-ferramentas]', titulo: 'Outras ferramentas', texto: 'Doutrina Operacional, Sistema APF e Gerador de Releases: tudo a um toque.' }]);
      var nov = F34.novidades('bizu34-novidades', '21/12/2026', ['<b>Procedimentos revistos um a um</b>: IPD, IT, Ato de Bravura, Acúmulo de Cargos, Ressarcimento de Uniformes, Pensão Acidentária, PAP, PACE, PAE e PADS com rito próprio, prazos e peças novas.', '<b>TAD</b> na SAD e no PCD, hora certa, edital, precatória e videoconferência.', '<b>Folheie os autos</b>: um processo fictício, folha a folha, que muda conforme o que aconteceu.', '<b>Relatórios por tipo de fato</b> e <b>Conferir hash da certidão</b>.', '<b>Prazos</b> agora descontam feriados nacionais e os locais de “Sua Unidade”.', '<b>Pesquisa no MAPPA anotado</b>: por artigo (ex.: art. 72) ou por palavra, com a página e o trecho em destaque, e “ver também” na Doutrina Operacional.', '<b>Qualificação do Assessor Jurídico</b>: o crime em tese e o fato chegam prontos para aplicar no IPM.', 
        '<b>Identidade visual da PMMG</b> (MIV 2025): cores cáqui e preto e fontes Rawline e Teko.',
        '<b>Dúvidas integradas à Doutrina Operacional</b>: as respostas trazem trechos do MAPPA Anotado e de outras normas, com documento e página.',
        '<b>Acessibilidade</b> (botão Aa): letra maior, alto contraste e leitura das respostas em voz alta (🔊).',
        '<b>Tour</b> de apresentação para quem chega pela primeira vez.',
        'O <b>Gerador de Releases</b> entrou no botão Ferramentas.']);
      setTimeout(function () { if (tour()) F34.LS.set('bizu34-novidades', '21/12/2026'); else nov(); }, 500);
    }
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});
  });
})();
