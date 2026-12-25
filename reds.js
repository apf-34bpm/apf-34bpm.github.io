/* Leitura completa do REDS (layout impresso do SISP/PMMG), feita no aparelho, por regras.
 * Tira do PDF: fato (data, hora, local, natureza, histórico), envolvidos (vítima, autor, testemunha),
 * militares da guarnição (matrícula, cargo, nome, unidade), relator, viaturas e materiais.
 * Monta a sugestão de papéis (condutor, testemunhas, conduzido, ofendido) para o usuário conferir
 * e, depois de aplicar, mostra só o que o REDS não traz. Nada é enviado. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;

  var R = window.F34REDS, norm = R.norm, titulo = R.titulo, posto = R.posto, rank = R.rank;
  A.lerREDS = function (t) { return R.ler(t); };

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
    var subst = $('#reds-subst') && $('#reds-subst').checked, cond = [], test = [], condutor = null, ofend = [], ofq = [];
    $$('[data-reds-mil]').forEach(function (s) {
      var x = r.militares[+s.dataset.redsMil], p = { posto: x.posto, nome: x.nome, num: x.num, unidade: R.unidade(x.unidade) };
      if (s.value === 'condutor') condutor = condutor || p; else if (s.value === 'testemunha') test.push(p); else if (s.value === 'conduzido') cond.push(p);
    });
    $$('[data-reds-env]').forEach(function (s) {
      var x = r.envolvidos[+s.dataset.redsEnv];
      if (s.value === 'ofendido') { ofend.push(x.nome); ofq.push(R.qualificacao(x)); } else if (s.value === 'testemunha') test.push({ posto: '', nome: x.nome, num: '', q: R.qualificacao(x) });
      else if (s.value === 'conduzido') cond.push({ posto: x.posto || '', nome: x.nome, num: '' });
    });
    if (condutor && (subst || !(d.condutor || {}).nome)) d.condutor = condutor;
    if (cond.length && (subst || !e.conduzidos.some(function (c) { return c.nome; }))) e.conduzidos = cond;
    if (test.length && (subst || !e.testemunhas.some(function (t) { return t.nome; }))) e.testemunhas = test.concat(test.length < 2 ? [{}] : []);
    if (ofend.length) { d.ofendido = ofend.map(function (n) { return n.toUpperCase(); }).join(', ').replace(/, ([^,]*)$/, ' e $1'); d.ofendido_q = ofq.length === 1 ? ofq[0] : null; }
    if (d.fato && /^[^a-zà-ÿ]{40,}$/.test(d.fato.slice(0, 200))) d.fato = R.frase(d.fato, r);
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
