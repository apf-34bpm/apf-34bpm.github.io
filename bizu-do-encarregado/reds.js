/* Bizu do Encarregado – importação completa do REDS.
 * Usa o leitor comum (reds-leitor.js) e distribui o que o REDS traz pelos campos e grupos de pessoas
 * do procedimento aberto: fato, local, data, histórico, viatura, veículos, delegacia, militares da
 * guarnição (posto, nº, unidade) e civis com qualificação completa (CPF, RG, filiação, endereço, telefone).
 * O usuário confere os papéis antes de aplicar; depois, só aparecem as pendências. Nada é enviado. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc, R = window.F34REDS;
  if (!R) return;
  var norm = R.norm, titulo = R.titulo;
  var ultimo = null;

  function temCampo(k) { var p = A.proc(); return !!(p && p.campos.some(function (f) { return f.k === k; })); }
  function grupo(re, tipo) { var p = A.proc(); return (p.grupos || []).filter(function (g) { return re.test(g.k) && (!tipo || g.tipo === tipo || g.k === 'testemunhas'); })[0]; }

  /* campos do procedimento que o REDS preenche */
  function camposSugeridos(r) {
    var c = r.campos, out = [], vtr = r.vtr_placa ? norm(r.vtr_placa).replace(/\W/g, '') : '';
    function add(k, v, rot, desmarcado) { if (v && temCampo(k)) out.push({ k: k, v: v, rot: rot, off: !!desmarcado }); }
    add('reds', c.reds, 'REDS nº'); add('data_fato', c.data_fato, 'Data do fato'); add('hora_fato', c.hora_fato, 'Hora do fato'); add('local_fato', c.local_fato, 'Local do fato');
    ['fato', 'dinamica', 'sintese'].forEach(function (k) { add(k, c.fato, 'Histórico do REDS → ' + k); });
    add('natureza', c.natureza, 'Natureza (SISP)'); add('crime', c.natureza, 'Crime (natureza do SISP – confira o artigo)', true);
    add('origem', c.reds ? 'REDS nº ' + c.reds : '', 'Origem', true); add('doc_origem', c.reds ? 'REDS nº ' + c.reds : '', 'Documento de origem', true);
    add('delegacia', r.destinatario ? titulo(r.destinatario) : '', 'Delegacia');
    add('vtr_prefixo', r.viaturas[0], 'Prefixo da viatura'); add('vtr_placa', r.vtr_placa, 'Placa da viatura');
    var vv = r.veiculos.filter(function (v) { return vtr && norm(v.placa).replace(/\W/g, '') === vtr; })[0];
    if (vv) { add('vtr_modelo', vv.modelo, 'Modelo da viatura'); add('vtr_ano', vv.ano, 'Ano da viatura'); }
    var outros = r.veiculos.filter(function (v) { return v !== vv; }).map(function (v) {
      return [v.modelo, v.placa ? 'placa ' + v.placa : '', v.cor ? v.cor.toLowerCase() : '', v.ano ? 'ano ' + v.ano : '', v.proprietario ? 'proprietário ' + titulo(v.proprietario) : ''].filter(Boolean).join(', ');
    }).join('; ');
    add('veiculo_terceiro', outros, 'Veículo do terceiro');
    add('viaturas', r.viaturas.join(', '), 'Viaturas');
    var mil = r.militares.map(function (x) { return (x.posto || x.cargo) + ' PM ' + x.nome + ', nº ' + x.num + (x.unidade ? ' (' + R.unidade(x.unidade) + ')' : ''); }).join('; ');
    add('militares', mil, 'Militares do REDS');
    var vit = r.envolvidos.filter(function (e) { return /VITIMA/.test(norm(e.tipo)); }).map(function (e) { return e.nome; });
    add('reclamante', vit.join(', '), 'Reclamante', true); add('vitima', vit.join(', '), 'Vítima');
    add('presentes', r.militares.map(function (x) { return (x.posto || '') + ' PM ' + titulo(x.nome); }).join(', '), 'Presentes', true);
    return out;
  }

  /* papel sugerido de cada pessoa do REDS, conforme os grupos do procedimento */
  function opcoes(tipoPessoa) {
    var p = A.proc(), l = (p.grupos || []).filter(function (g) { return g.k !== 'encarregado' && g.k !== 'escrivao' && g.k !== 'defensor' && !/^membro/.test(g.k); });
    return [['', 'Não usar']].concat(l.map(function (g) { return [g.k, g.rot]; }));
  }
  function sugerirMilitar(x, r, i, condutorDado) {
    var g;
    if (r.relator && x.matricula === r.relator.matricula && (g = grupo(/^relator$/))) return g.k;
    if ((g = grupo(/^guarnicao$/))) return g.k;
    if ((g = grupo(/^condutor$/, 'militar')) && !condutorDado.v && x.vtr && !/^X+$/.test(x.vtr)) { condutorDado.v = true; return g.k; }
    if ((g = grupo(/^testemunhas$/))) return g.k;
    if ((g = grupo(/^entrevistados$/))) return g.k;
    return '';
  }
  function sugerirEnvolvido(e) {
    var t = norm(e.tipo), g;
    if (/VITIMA|OFENDID/.test(t)) return ((g = grupo(/^(reclamantes?|ofendidos|terceiro|entrevistados)$/)) || {}).k || '';
    if (/TESTEMUNHA/.test(t)) return ((g = grupo(/^(testemunhas|entrevistados)$/)) || {}).k || '';
    if (/AUTOR|SUSPEIT|INFRATOR|CONDUZID|INVESTIGAD/.test(t)) return ((g = grupo(/^(acusados|investigados|interessados)$/)) || {}).k || '';
    if (/CONDUTOR/.test(t)) return ((g = grupo(e.militar ? /^condutor$/ : /^terceiro$/)) || {}).k || '';
    return '';
  }
  function sel(attr, i, val, ops) { return '<select ' + attr + '="' + i + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }

  A.mostrarREDS = function (txt) {
    var r = ultimo = R.ler(txt), el = $('#reds-res');
    if (!r.campos.reds && !r.militares.length && !r.envolvidos.length && !r.campos.fato) { el.innerHTML = '<p class="val atencao">Não reconheci o layout do REDS. Confira se é o "Boletim de Ocorrência" do SISP ou cole o texto.</p>'; return; }
    var cs = r._campos = camposSugeridos(r), h = '';
    if (cs.length) h += '<h3>Campos deste procedimento</h3>' + cs.map(function (f, i) {
      var longo = f.v.length > 120;
      return '<label class="chk"><input type="checkbox"' + (f.off ? '' : ' checked') + ' data-redsb="' + i + '"> <span><b>' + esc(f.rot) + ':</b> ' +
        (longo ? '<textarea data-redsb-v="' + i + '" rows="4">' + esc(f.v) + '</textarea>' : '<input data-redsb-v="' + i + '" value="' + esc(f.v) + '"' + (f.k === 'data_fato' ? ' type="date"' : f.k === 'hora_fato' ? ' type="time"' : '') + '>') + '</span></label>';
    }).join('');
    var ops = opcoes(), cd = { v: false };
    if (r.militares.length && ops.length > 1) {
      h += '<h3>Militares do REDS</h3><div class="reds-tab">' + r.militares.map(function (x, i) {
        x.papel = sugerirMilitar(x, r, i, cd);
        return '<div class="reds-lin"><span><b>' + esc((x.posto || x.cargo || '') + ' ' + (x.nome || '')) + '</b><br><small class="muted">nº ' + esc(x.num) + ' · ' + esc(R.unidade(x.unidade)) + (x.vtr && !/^X+$/.test(x.vtr) ? ' · vtr ' + esc(r.viaturas[+x.vtr - 1] || x.vtr) : ' · relator') + '</small></span>' + sel('data-redsb-mil', i, x.papel, ops) + '</div>';
      }).join('') + '</div>';
    }
    if (r.envolvidos.length && ops.length > 1) {
      h += '<h3>Envolvidos (com qualificação)</h3><div class="reds-tab">' + r.envolvidos.map(function (e, i) {
        e.papel = sugerirEnvolvido(e); var q = R.qualificacao(e);
        return '<div class="reds-lin"><span><b>' + esc(e.nome || '(sem nome)') + '</b><br><small class="muted">' + esc(titulo(e.tipo || '')) + (q.cpf ? ' · CPF ' + esc(q.cpf) : '') + (q.endereco ? ' · ' + esc(q.endereco) : '') + '</small></span>' + sel('data-redsb-env', i, e.papel, ops) + '</div>';
      }).join('') + '</div>';
    }
    if (r.materiais.length) h += '<h3>Materiais no REDS</h3><ul class="reds-mat">' + r.materiais.map(function (x) { return '<li>' + esc(titulo(x.objeto)) + (x.marca ? ' – ' + esc(x.marca) : '') + (x.info ? ' (' + esc(x.info.toLowerCase()) + ')' : '') + ' <small class="muted">' + esc((x.situacao || '').toLowerCase()) + '</small></li>'; }).join('') + '</ul>';
    h += '<label class="chk"><input type="checkbox" id="redsb-subst" checked> <span>Substituir as pessoas já digitadas nos grupos marcados</span></label>' +
      '<div class="acoes-linha"><button class="btn" id="redsb-aplicar">Aplicar e montar as peças</button></div><p class="muted">Nada sai do aparelho. Confira nomes e números: o REDS pode ter erro de digitação.</p>';
    el.innerHTML = h;
  };

  function pessoaMilitar(x) { return { posto: x.posto || '', nome: x.nome || '', num: x.num || '', unidade: R.unidade(x.unidade) }; }
  function pessoaCivil(e) { var q = R.qualificacao(e); q.posto = ''; q.naturalidade = titulo(e.naturalidade || ''); q.escolaridade = titulo(e.escolaridade || ''); return q; }

  function aplicar() {
    var r = ultimo; if (!r) return;
    var p = A.proc(), d = A.estado.dados, G = A.estado.grupos, subst = $('#redsb-subst') && $('#redsb-subst').checked, novos = {};
    $$('[data-redsb]').forEach(function (cb) { var f = r._campos[+cb.dataset.redsb], v = $('[data-redsb-v="' + cb.dataset.redsb + '"]').value; if (cb.checked && v) d[f.k] = v; });
    function por(k, obj) { (novos[k] = novos[k] || []).push(obj); }
    $$('[data-redsb-mil]').forEach(function (s) { if (s.value) por(s.value, pessoaMilitar(r.militares[+s.dataset.redsbMil])); });
    $$('[data-redsb-env]').forEach(function (s) { if (!s.value) return; var e = r.envolvidos[+s.dataset.redsbEnv], g = p.grupos.filter(function (x) { return x.k === s.value; })[0];
      por(s.value, g && g.tipo === 'militar' ? { posto: e.posto || '', nome: e.nome, num: '', unidade: '' } : pessoaCivil(e)); });
    Object.keys(novos).forEach(function (k) {
      var g = p.grupos.filter(function (x) { return x.k === k; })[0]; if (!g) return;
      if (!g.lista) { var atual = G[k] || {}; if (subst || !atual.nome) G[k] = Object.assign({}, atual, novos[k][0]); return; }
      var ja = (G[k] || []).filter(function (x) { return x.nome; });
      G[k] = subst ? novos[k].map(function (n) { var velho = ja.filter(function (x) { return norm(x.nome) === norm(n.nome); })[0]; return Object.assign({}, velho || {}, n); })
        : ja.concat(novos[k].filter(function (n) { return !ja.some(function (x) { return norm(x.nome) === norm(n.nome); }); }));
      if (!G[k].length) G[k] = [{}];
    });
    A.estado.reds_lido = { materiais: r.materiais, veiculos: r.veiculos, viaturas: r.viaturas };
    A.salvar(); A.preencherForm(); A.atualizarTudo();
    pendencias();
  }

  function pendencias() {
    var lista = A.validar ? A.validar() : [], el = $('#reds-res'), p = A.proc(), vaz = {};
    Object.keys(window.MODELOS).forEach(function (id) {
      var m = window.MODELOS[id]; if (m.proc !== p.id) return;
      try { A.preencher(id, true).forEach(function (par) { par.s.forEach(function (s) { if (s.vazio) { vaz[s.vazio] = vaz[s.vazio] || []; if (vaz[s.vazio].indexOf(m.titulo) < 0) vaz[s.vazio].push(m.titulo); } }); }); } catch (e) { /* peça com pessoa: ignora */ }
    });
    var nv = Object.keys(vaz).length;
    el.innerHTML = '<h3>✅ Dados do REDS aplicados</h3><p>' + (nv ? 'As peças já saem preenchidas com tudo o que o REDS traz. Falta só o que não está no REDS:' : 'Todas as peças ficaram completas.') + '</p>' +
      lista.map(function (x) { return '<div class="val ' + x.n + '">' + (x.n === 'erro' ? '⛔' : '⚠️') + ' <span>' + esc(x.msg) + '</span>' + (x.alvo ? ' <button class="btn sec mini" data-ir-campo="' + esc(x.alvo) + '">Ir ao campo</button>' : '') + '</div>'; }).join('') +
      (nv ? '<details><summary>Onde cada pendência aparece (' + nv + ' campo(s))</summary><ul>' + Object.keys(vaz).map(function (k) { return '<li><b>' + esc(k.replace(/_/g, ' ')) + '</b>: ' + esc(vaz[k].slice(0, 6).join('; ')) + (vaz[k].length > 6 ? '…' : '') + '</li>'; }).join('') + '</ul></details>' : '') +
      '<p class="muted">Portaria, autoridade, encarregado, datas das oitivas e o conteúdo dos termos não constam do REDS.</p>' +
      '<div class="acoes-linha"><button class="btn" data-fechar-janela>Ir para o formulário</button></div>';
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'redsb-aplicar') { ev.preventDefault(); aplicar(); }
    if (b.hasAttribute('data-fechar-janela')) A.fecharJanela();
    if (b.dataset.irCampo && b.closest('#janela')) A.fecharJanela();
  });
})();
