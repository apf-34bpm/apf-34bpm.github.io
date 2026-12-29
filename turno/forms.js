/* Formulários e eventos da Gestão do Turno. */
(function () {
  'use strict';
  var A = window.TURNO, S = A.S, U = A.U, R = window.REL, GEO = window.GEO, ESC = window.ESCALA, P = window.UI_PARTE2, UI = A.UI;
  var esc = A.esc, hm = A.hm, dhm = A.dhm, dBR = A.dBR, pad = A.pad, norm = A.norm, ciaLbl = A.ciaLbl, STATUS = A.STATUS, SIT = A.SIT;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var abrir = P.abrir, fechar = P.fechar;
  var POSTOS = ['SD 2 CL', 'SD 1 CL', 'CB', '3 SGT', '2 SGT', '1 SGT', 'SUB TEN', 'CAD', 'ASP', '2 TEN', '1 TEN', 'CAP', 'MAJ', 'TEN CEL', 'CEL'];
  var NATS = ['Roubo', 'Roubo a transeunte', 'Roubo de veículo', 'Furto', 'Furto de veículo', 'Homicídio', 'Homicídio tentado', 'Feminicídio', 'Lesão corporal', 'Violência doméstica', 'Ameaça', 'Vias de fato', 'Tráfico de drogas', 'Porte de drogas para consumo', 'Porte ilegal de arma de fogo', 'Disparo de arma de fogo', 'Perturbação do sossego', 'Acidente de trânsito com vítima', 'Acidente de trânsito sem vítima', 'Embriaguez ao volante', 'Pessoa em surto', 'Desinteligência', 'Dano', 'Estelionato', 'Receptação', 'Mandado de prisão', 'Apoio a outro órgão', 'Pessoa desaparecida', 'Encontro de cadáver', 'Averiguação de suspeito'];

  /* ---------- conferir escala importada ---------- */
  A.UI.conferirEscala = function (lidos) {
    var rows = [], datas = [];
    lidos.forEach(function (R0) { R0.rows.forEach(function (r) { r._arq = R0.arquivo; r._data = ESC.brToISO(R0.data); rows.push(r); }); if (R0.data) datas.push(ESC.brToISO(R0.data)); });
    if (!rows.length) { abrir('<h2>Escala não reconhecida</h2><p class="hint">Não encontrei equipes em ' + esc(lidos.map(function (x) { return x.arquivo; }).join(', ')) + '. O leitor foi feito para o PDF "Relatório de acompanhamento diário" do SISP. Se for outro modelo, mande um exemplo para ajustar.</p><div class="acoes"><button class="btn" data-close>Fechar</button></div>'); return; }
    var data = datas[0] || A.isoDia(), cias = Array.from(new Set(rows.map(function (r) { return A.ciaNum(r.escala.cia) || A.ciaNum(r.escala.unidade); }).filter(Boolean)));
    var nMil = new Set([].concat.apply([], rows.map(function (r) { return r.militares.map(function (m) { return m.numero || m.nome; }); }))).size, last = '';
    var blocos = rows.map(function (r, i) {
      var tk = r.turno.inicio + '–' + r.turno.fim + ' ' + A.ciaNum(r.escala.cia), head = '';
      if (tk !== last) { last = tk; head = '<div class="imp-t">' + ciaLbl(A.ciaNum(r.escala.cia)) + ' · turno ' + esc(r.turno.inicio + '–' + r.turno.fim) + ' <small>(chamada ' + esc(r.turno.apresentacao) + ')</small></div>'; }
      var sets = GEO.setoresDoTexto([r.recurso, r.notasRecurso, r.equipe].join(' . ')).map(function (s) { return s.nome; });
      return head + '<div class="imp-eq"><label class="imp-op"><input type="checkbox" name="ir" value="' + i + '"' + (r.recurso ? ' checked' : '') + '><span>' + (r.recurso ? '<span class="plate">' + esc(r.recurso) + '</span>' : 'Lançar como recurso') + ' <b>' + esc(r.equipe) + '</b> · ' + esc(r.escala.nome) + (sets.length ? ' · <i>' + esc(sets.join(', ')) + '</i>' : '') + '</span></label>' +
        r.militares.map(function (m, j) { return '<label class="imp-mil"><input type="checkbox" name="im" value="' + i + ':' + j + '" checked><span>' + esc(m.posto) + ' <b>' + esc(m.nome) + '</b> <small>' + (m.numero ? 'PM ' + esc(m.numero) : '') + (m.funcao ? ' · ' + esc(m.funcao) : '') + '</small></span></label>'; }).join('') + '</div>';
    }).join('');
    abrir('<h2>Conferir escala</h2><div class="chips"><span class="pill neutral">' + lidos.length + ' arquivo(s)</span><span class="pill neutral">' + rows.length + ' equipes</span><span class="pill neutral">' + rows.filter(function (r) { return r.recurso; }).length + ' com recurso</span><span class="pill neutral">' + nMil + ' militares</span><span class="pill neutral">' + (cias.map(ciaLbl).join(', ') || 'Cia não lida') + '</span></div>' +
      '<div class="fg"><div class="f"><label>Data da escala</label><input type="date" id="i-data" value="' + esc(data) + '"></div></div>' +
      (new Set(datas).size > 1 ? '<p class="aviso">Os arquivos têm datas diferentes (' + Array.from(new Set(datas)).map(dBR).join(', ') + '). Todos serão lançados na data acima.</p>' : '') +
      '<p class="hint">Desmarque os recursos e militares que não são do seu turno. Militar marcado entra no anúncio. Recursos já lançados são atualizados mantendo situação e histórico.</p>' +
      '<div class="barra"><button class="btn sm" type="button" data-todos="1">Marcar todos</button><button class="btn sm" type="button" data-todos="0">Desmarcar todos</button></div>' +
      '<div class="imp-lista">' + blocos + '</div><p class="hint" id="i-cont"></p><div class="acoes"><button class="btn" data-close>Cancelar</button><button class="btn pri" id="i-ok">Lançar no painel</button></div>', function (sh) {
      var upd = function () { $('#i-cont', sh).textContent = 'Serão lançados ' + $$('input[name=ir]:checked', sh).length + ' recurso(s) e ' + $$('input[name=im]:checked', sh).length + ' militar(es).'; };
      sh.addEventListener('change', upd); upd();
      $$('[data-todos]', sh).forEach(function (b) { b.onclick = function () { $$('input[name=im],input[name=ir]', sh).forEach(function (c) { c.checked = b.dataset.todos === '1'; }); upd(); }; });
      $('#i-ok', sh).onclick = function () {
        var d = $('#i-data', sh).value; if (!d) { A.toast('Informe a data'); return; }
        var r = A.aplicarEscala(d, rows, new Set($$('input[name=ir]:checked', sh).map(function (c) { return +c.value; })), new Set($$('input[name=im]:checked', sh).map(function (c) { return c.value; })));
        fechar(); A.toast('Escala lançada: ' + r.v + ' recurso(s) e ' + r.m + ' militar(es)'); if (U.tab === 'links' || U.tab === 'rel') A.setTab('visao');
      };
    }, true);
  };

  /* ---------- lista de viaturas para empenho ---------- */
  function lista(pre, excluirOc) {
    var vs = A.vList().filter(function (v) { var e = A.eff(v); return e !== 'encerrado' && !(excluirOc && v.ocId === excluirOc); });
    if (!vs.length) return '<p class="hint">Nenhuma viatura em serviço no painel.</p>';
    var by = {}; vs.forEach(function (v) { (by[v.cia || ''] = by[v.cia || ''] || []).push(v); });
    return Object.keys(by).sort(A.natSort).map(function (k) {
      var l = by[k], disp = l.filter(function (v) { return A.eff(v) === 'disponivel'; }), outras = l.filter(function (v) { return A.eff(v) !== 'disponivel'; });
      var item = function (v) { var o = v.ocId && S.ocorrencias[v.ocId]; return '<label class="pick"><input type="checkbox" name="vt" value="' + v.id + '"' + (pre.indexOf(v.id) >= 0 ? ' checked' : '') + '><span><span class="plate">' + esc(v.prefixo) + '</span> ' + esc(A.vSetores(v).map(function (s) { return s.nome; }).join(', ')) + '</span><span class="meta"><span class="pill ' + STATUS[A.eff(v)].c + '">' + STATUS[A.eff(v)].l + '</span>' + (o ? '<br>#' + o.seq + ' ' + esc(o.natureza) : '') + '</span></label>'; };
      return '<details class="grupo"' + (disp.length || l.some(function (v) { return pre.indexOf(v.id) >= 0; }) ? ' open' : '') + '><summary><h3>' + ciaLbl(k) + '</h3><span class="nums"><span><i class="dot ok"></i>Disponíveis <b>' + disp.length + '</b></span></span></summary>' + (disp.map(item).join('') || '<p class="hint">Nenhuma disponível.</p>') + (outras.length ? '<details class="notas"><summary>Outras da Cia (' + outras.length + '): empenhar tira da ocorrência atual</summary>' + outras.map(item).join('') + '</details>' : '') + '</details>';
    }).join('');
  }

  /* ---------- ocorrência ---------- */
  A.UI.ocForm = function (id, pre) {
    var o = id ? S.ocorrencias[id] : null; pre = o ? {} : (pre || {}); var achado = { setor: null };
    abrir('<h2>' + (o ? 'Editar ocorrência #' + o.seq : 'Nova ocorrência') + '</h2><form id="fo" novalidate><div class="fg">' +
      '<div class="f full"><label>Natureza *</label><input id="o-nat" list="dl-nat" value="' + esc(o ? o.natureza : pre.natureza || '') + '" required><small class="hint" id="o-ind-h"></small>' +
        '<button type="button" class="btn sec mini" id="o-normas" title="POP, manuais, leis e DIAO ligados a esta natureza">📚 Normas desta ocorrência</button></div>' +
      '<div class="f full"><label>Local / endereço</label><input id="o-local" autocomplete="off" value="' + esc(o ? o.local : pre.local || '') + '" placeholder="Rua, nº, bairro"></div>' +
      '<div class="f full"><label>Coordenada ou link do Google Maps</label><div class="linha"><input id="o-coord" autocomplete="off" value="' + esc(o && o.lat != null ? o.lat.toFixed(6) + ', ' + o.lng.toFixed(6) : '') + '" placeholder="-19.8912, -43.9985"><button class="btn" type="button" id="o-gps">📍</button></div><div id="o-sug"></div></div>' +
      '<div class="f"><label>Acionamento *</label><input type="datetime-local" id="o-acion" value="' + esc(A.toInput(o ? o.acion : Date.now())) + '"></div><div class="f"><label>Hora do fato</label><input type="datetime-local" id="o-fato" value="' + esc(A.toInput(o && o.fato)) + '"></div>' +
      '<div class="f"><label>Cia</label><select id="o-cia"><option value="">Automática</option>' + R.CIAS.map(function (k) { return '<option value="' + k + '"' + (o && o.cia === k ? ' selected' : '') + '>' + k + 'ª Cia</option>'; }).join('') + '</select></div>' +
      '<div class="f"><label>Prioridade</label><select id="o-prio"><option>Normal</option><option' + (o && o.prioridade === 'Urgente' ? ' selected' : '') + '>Urgente</option></select></div>' +
      '<div class="f"><label>Indicador</label><select id="o-ind"><option value="">Automático pela natureza</option>' + A.IND.concat(['Outro']).map(function (k) { return '<option' + (o && o.indManual && o.ind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>' +
      '<div class="f"><label>Nº REDS</label><input id="o-reds" value="' + esc(o && o.reds) + '"></div><div class="f"><label>Solicitante</label><input id="o-sol" value="' + esc(o && o.solicitante) + '"></div><div class="f"><label>Contato</label><input id="o-cont" type="tel" value="' + esc(o && o.contato) + '"></div>' +
      (o ? '<div class="f"><label>Chegada</label><input type="datetime-local" id="o-cheg" value="' + esc(A.toInput(o.chegada)) + '"></div><div class="f"><label>Encerramento</label><input type="datetime-local" id="o-enc" value="' + esc(A.toInput(o.encerr)) + '"></div><div class="f full"><label>Resultado</label><input id="o-res" value="' + esc(o.resultado) + '"></div>' : '') +
      '<div class="f full"><label>Histórico</label><textarea id="o-obs">' + esc(o && o.obs) + '</textarea></div></div>' +
      (o ? '' : '<fieldset><legend>Empenhar viaturas</legend>' + lista(pre.vids || [], null) + '</fieldset>') +
      '<p class="aviso" id="o-err" hidden></p><div class="acoes">' + (o ? '<button class="btn perigo esq" type="button" id="o-del">Excluir</button>' : '') + '<button class="btn" type="button" data-close>Cancelar</button><button class="btn pri" type="submit">' + (o ? 'Salvar' : 'Registrar') + '</button></div></form>' +
      '<datalist id="dl-nat">' + Array.from(new Set(NATS.concat(Object.values(S.ocorrencias).map(function (x) { return x.natureza; })))).map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') + '</datalist>', function (sh) {
      var sug = function () { var c = $('#o-coord', sh).value, l = $('#o-local', sh).value; achado = { setor: null }; $('#o-sug', sh).innerHTML = P.sugestao(c || l, { marcar: !o, res: function (r) { achado = r; } }); };
      var ind = function () { var c = A.classificar($('#o-nat', sh).value); $('#o-ind-h', sh).textContent = c && c !== 'Outro' ? 'Crime violento: ' + c : ''; };
      var t0 = 0; $('#o-local', sh).oninput = $('#o-coord', sh).oninput = function () { clearTimeout(t0); t0 = setTimeout(sug, 250); };
      $('#o-nat', sh).oninput = ind; ind(); sug();
      $('#o-normas', sh).onclick = function () {   // BASE 34: pesquisa nas normas da Doutrina, leis e DIAO pela natureza
        var q = [$('#o-nat', sh).value, ($('#o-obs', sh) || {}).value].filter(Boolean).join(' ').trim();
        if (window.F34 && F34.pesquisar) F34.pesquisar(q || 'atendimento de ocorrência', { fontes: ['acervo', 'diao', 'leis'] });
      };
      $('#o-gps', sh).onclick = function () { gps(function (c) { $('#o-coord', sh).value = c.lat.toFixed(6) + ', ' + c.lng.toFixed(6); sug(); }); };
      sh.addEventListener('click', function (e) { var b = e.target.closest('[data-marcar]'); if (!b) return; var c = $('input[name=vt][value="' + b.dataset.marcar + '"]', sh); if (c) { c.checked = true; var d = c.closest('details'); if (d) d.open = true; c.closest('label').scrollIntoView({ block: 'nearest' }); A.toast('Viatura marcada'); } });
      var del = $('#o-del', sh); if (del) del.onclick = function () { if (!del.dataset.c) { del.dataset.c = 1; del.textContent = 'Confirmar exclusão'; return; } (o.vtrs || []).forEach(function (x) { var v = S.viaturas[x.id]; if (v && v.ocId === o.id) { v.status = 'disponivel'; v.ocId = null; v.statusDesde = Date.now(); } }); delete S.ocorrencias[o.id]; A.salvar(); fechar(); A.render(); A.toast('Ocorrência excluída'); };
      $('#fo', sh).onsubmit = function (e) {
        e.preventDefault(); var g = function (k) { var el = $('#o-' + k, sh); return el ? el.value.trim() : ''; };
        if (!g('nat') || !g('acion')) { var er = $('#o-err', sh); er.hidden = false; er.textContent = 'Preencha a natureza e o acionamento.'; return; }
        var c = GEO.parseCoord(g('coord')), L = c ? GEO.localizar(c.lat, c.lng) : null, st = L && L.setor ? L.setor : achado.setor;
        var d = { natureza: g('nat'), local: g('local'), lat: c ? c.lat : null, lng: c ? c.lng : null, setor: st ? st.nome : '', setorCod: st ? st.cod : '', sub: L && L.sub ? L.sub.cod.split('.').slice(-2).join('.') + ' ' + L.sub.nome : '', cia: g('cia') || (st ? st.cia : ''),
          acion: A.fromInput(g('acion')), fato: A.fromInput(g('fato')), prioridade: g('prio'), ind: g('ind') || A.classificar(g('nat')), indManual: !!g('ind'), reds: g('reds'), solicitante: g('sol'), contato: g('cont'), obs: g('obs') };
        if (o) { Object.assign(d, { chegada: A.fromInput(g('cheg')), encerr: A.fromInput(g('enc')), resultado: g('res') }); var mud = Object.keys(d).filter(function (k) { return String(o[k] == null ? '' : o[k]) !== String(d[k] == null ? '' : d[k]); }); if (mud.length) o.log = (o.log || []).concat([{ em: Date.now(), x: 'editada (' + mud.join(', ') + ')' }]); Object.assign(o, d); A.salvar(); fechar(); A.render(); A.toast('Ocorrência atualizada'); return; }
        var vids = $$('input[name=vt]:checked', sh).map(function (i) { return i.value; }), nid = 'oc-' + Date.now().toString(36);
        S.ocorrencias[nid] = Object.assign({ id: nid, seq: Object.values(S.ocorrencias).reduce(function (m, x) { return Math.max(m, x.seq || 0); }, 0) + 1, status: 'aberta', vtrs: [], criadoEm: Date.now() }, d);
        if (vids.length) A.empenhar(nid, vids); A.salvar(); fechar(); U.tab = 'oc'; A.render();
        A.toast('Ocorrência #' + S.ocorrencias[nid].seq + ' registrada' + (A.isCV(S.ocorrencias[nid]) ? '. Crime violento: lembre do release no grupo.' : ''));
      };
    }, true);
  };
  function gps(cb) { if (!navigator.geolocation) { A.toast('Este aparelho não fornece localização'); return; } A.toast('Pegando a localização…'); navigator.geolocation.getCurrentPosition(function (p) { cb({ lat: p.coords.latitude, lng: p.coords.longitude }); }, function () { A.toast('Localização não autorizada'); }, { enableHighAccuracy: true, timeout: 15000 }); }
  A.UI.gps = gps;

  function addVtrOc(ocId) { var o = S.ocorrencias[ocId]; abrir('<h2>Empenhar em #' + o.seq + '</h2><p class="hint">' + esc(o.natureza) + ' — ' + esc(o.local || '') + '</p>' + (o.setorCod ? P.sugestao('', { ponto: o.lat != null ? { lat: o.lat, lng: o.lng } : null }) : '') + '<form id="fa">' + lista([], ocId) + '<div class="acoes"><button class="btn" type="button" data-close>Cancelar</button><button class="btn pri">Empenhar</button></div></form>', function (sh) { $('#fa', sh).onsubmit = function (e) { e.preventDefault(); var v = $$('input[name=vt]:checked', sh).map(function (i) { return i.value; }); if (!v.length) { A.toast('Marque uma viatura'); return; } A.empenhar(ocId, v); fechar(); A.toast('Empenhada(s)'); }; }, true); }
  function empenharDaVtr(vid) {
    var v = S.viaturas[vid], ab = A.oList().filter(function (o) { return o.status !== 'encerrada' && o.id !== v.ocId; });
    abrir('<h2>Empenhar ' + esc(v.prefixo) + '</h2><div class="pilha"><button class="btn pri" id="e-nova">Em uma nova ocorrência</button>' + (ab.length ? '<p class="lbl">Ou em ocorrência em andamento</p>' + ab.map(function (o) { return '<button class="btn esq-t" data-oc="' + o.id + '">#' + o.seq + ' ' + esc(o.natureza) + ' <small>' + esc(o.local || '') + '</small></button>'; }).join('') : '') + '</div><div class="acoes"><button class="btn" data-close>Cancelar</button></div>', function (sh) {
      $('#e-nova', sh).onclick = function () { A.UI.ocForm(null, { vids: [vid] }); };
      $$('[data-oc]', sh).forEach(function (b) { b.onclick = function () { A.empenhar(b.dataset.oc, [vid]); fechar(); A.toast(v.prefixo + ' empenhada'); }; });
    });
  }
  function statusObs(vid, st) {
    var v = S.viaturas[vid], ph = { deleg: 'Ex.: Delegacia de Plantão (DEPLAN IV), flagrante de roubo', qcl: 'Local (opcional)', outro: 'Ex.: abastecimento, manutenção, apoio' }[st];
    abrir('<h2>' + esc(v.prefixo) + ' — ' + STATUS[st].l + '</h2><form id="fs"><div class="f"><label>' + (st === 'outro' ? 'Descreva *' : 'Observação') + '</label><input id="s-obs" placeholder="' + esc(ph) + '"></div>' + (v.status === 'empenhada' ? '<p class="hint">A viatura será liberada da ocorrência atual.</p>' : '') + '<div class="acoes"><button class="btn" type="button" data-close>Cancelar</button><button class="btn pri">Confirmar</button></div></form>', function (sh) {
      $('#fs', sh).onsubmit = function (e) { e.preventDefault(); var ob = $('#s-obs', sh).value.trim(); if (st === 'outro' && !ob) { A.toast('Descreva a situação'); return; } fechar(); A.setStatus(vid, st, { obs: ob }); A.toast(v.prefixo + ': ' + STATUS[st].l); };
    });
  }
  function encerrarForm(ocId) {
    var o = S.ocorrencias[ocId];
    abrir('<h2>Encerrar #' + o.seq + '</h2><p class="hint">' + esc(o.natureza) + '</p><form id="fe"><div class="fg"><div class="f"><label>Encerramento</label><input type="datetime-local" id="e-h" value="' + esc(A.toInput(Date.now())) + '"></div><div class="f"><label>Nº REDS</label><input id="e-reds" value="' + esc(o.reds) + '"></div><div class="f full"><label>Resultado</label><input id="e-res" value="' + esc(o.resultado) + '" placeholder="Ex.: autor preso e conduzido; REDS lavrado"></div></div><p class="hint">As viaturas empenhadas voltam para Disponível.</p><div class="acoes"><button class="btn" type="button" data-close>Cancelar</button><button class="btn pri">Encerrar</button></div></form>', function (sh) {
      $('#fe', sh).onsubmit = function (e) { e.preventDefault(); fechar(); A.encerrarOc(ocId, { encerr: A.fromInput($('#e-h', sh).value) || Date.now(), reds: $('#e-reds', sh).value.trim(), resultado: $('#e-res', sh).value.trim() }); A.toast('Ocorrência encerrada'); };
    });
  }

  /* ---------- viatura ---------- */
  function milRow(m) { m = m || {}; return '<div class="mil"><input list="dl-posto" placeholder="Posto" data-k="posto" value="' + esc(m.posto) + '"><input placeholder="Nº PM" data-k="numero" inputmode="numeric" value="' + esc(m.numero) + '"><input placeholder="Nome" data-k="nome" class="nm" value="' + esc(m.nome) + '"><input placeholder="Função" data-k="funcao" list="dl-func" value="' + esc(m.funcao) + '"><button type="button" class="btn xs ghost" data-rm>✕</button></div>'; }
  A.UI.vtrForm = function (id) {
    var v = id ? S.viaturas[id] : null, sel = new Set(v ? v.setores || [] : []), f = (v && v.flags) || {};
    var ult = Object.values(S.viaturas).sort(function (a, b) { return (b.criadoEm || 0) - (a.criadoEm || 0); })[0];
    abrir('<h2>' + (v ? 'Editar ' + esc(v.prefixo) : 'Cadastrar viatura') + '</h2><form id="fv" novalidate><div class="fg">' +
      '<div class="f"><label>Prefixo / recurso *</label><input id="v-pref" value="' + esc(v && v.prefixo) + '"></div><div class="f"><label>Cia</label><select id="v-cia"><option value="">—</option>' + R.CIAS.map(function (k) { return '<option value="' + k + '"' + (v && v.cia === k ? ' selected' : '') + '>' + k + 'ª Cia</option>'; }).join('') + '</select></div>' +
      '<div class="f"><label>Entrada *</label><input type="datetime-local" id="v-ent" value="' + esc(A.toInput(v ? v.entrada : ult && ult.entrada)) + '"></div><div class="f"><label>Saída *</label><input type="datetime-local" id="v-sai" value="' + esc(A.toInput(v ? v.saida : ult && ult.saida)) + '"></div>' +
      '<div class="f"><label>Escala / emprego</label><input id="v-esc" value="' + esc(v && v.escala) + '"></div><div class="f"><label>Contato (rádio/telefone)</label><input id="v-cont" value="' + esc(v && v.contato) + '"></div>' +
      '<div class="f full"><span class="lbl">Marcações</span><div class="flags-f">' + A.FLAGS.map(function (x) { return '<label class="chk"><input type="checkbox" name="fl" value="' + x[0] + '"' + (f[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div></div>' +
      '<div class="f full"><span class="lbl">Setores que atende</span><div class="flags-f">' + window.TERR.setores.map(function (s) { return '<label class="chk"><input type="checkbox" name="st" value="' + s.cod + '"' + (sel.has(s.cod) ? ' checked' : '') + '> ' + s.cia + 'ª · ' + esc(s.nome) + '</label>'; }).join('') + '</div></div></div>' +
      '<fieldset><legend>Guarnição</legend><div id="mils">' + ((v && v.militares && v.militares.length ? v.militares : [{}, {}]).map(milRow).join('')) + '</div><button type="button" class="btn sm" id="add-mil">+ Militar</button></fieldset>' +
      '<div class="f"><label>Notas</label><textarea id="v-notas">' + esc(v && v.notasRecurso) + '</textarea></div><p class="aviso" id="v-err" hidden></p>' +
      '<div class="acoes">' + (v ? '<button class="btn perigo esq" type="button" id="v-del">Remover</button>' : '') + '<button class="btn" type="button" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>' +
      '<datalist id="dl-posto">' + POSTOS.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</datalist><datalist id="dl-func"><option>Cmte Guarnição</option><option>Condutor/Motorista</option><option>Patrulheiro</option></datalist>', function (sh) {
      $('#add-mil', sh).onclick = function () { $('#mils', sh).insertAdjacentHTML('beforeend', milRow()); };
      $('#mils', sh).onclick = function (e) { if (e.target.closest('[data-rm]')) e.target.closest('.mil').remove(); };
      $('#mils', sh).addEventListener('change', function (e) { var r = e.target.closest('.mil'); if (!r || e.target.dataset.k !== 'numero') return; var num = e.target.value.trim(), ef = Object.values(S.efetivo).find(function (x) { return x.numero === num; }); if (ef) { $('[data-k=posto]', r).value = ef.posto; $('[data-k=nome]', r).value = ef.nome; } });
      var del = $('#v-del', sh); if (del) del.onclick = function () { if (!del.dataset.c) { del.dataset.c = 1; del.textContent = 'Confirmar remoção'; return; } delete S.viaturas[v.id]; Object.values(S.efetivo).forEach(function (e) { (e.escalas || []).forEach(function (x) { if (x.vid === v.id) x.vid = null; }); }); A.salvar(); fechar(); A.render(); };
      $('#fv', sh).onsubmit = function (e) {
        e.preventDefault(); var g = function (k) { return $('#v-' + k, sh).value.trim(); }, ent = A.fromInput(g('ent')), sai = A.fromInput(g('sai')), er = $('#v-err', sh);
        if (!g('pref') || !ent || !sai) { er.hidden = false; er.textContent = 'Preencha prefixo, entrada e saída.'; return; } if (sai <= ent) { er.hidden = false; er.textContent = 'A saída precisa ser depois da entrada.'; return; }
        var mils = $$('.mil', sh).map(function (r) { var o = {}; $$('[data-k]', r).forEach(function (i) { o[i.dataset.k] = i.value.trim(); }); return o; }).filter(function (o) { return o.nome || o.numero; });
        var fl = {}; $$('input[name=fl]:checked', sh).forEach(function (c) { fl[c.value] = true; });
        var base = v || { id: 'v-' + Date.now().toString(36), status: 'disponivel', statusDesde: Date.now(), hist: [{ st: 'disponivel', obs: 'Cadastro', em: Date.now() }], criadoEm: Date.now() };
        if (v) { var ok = new Set((v.militares || []).map(function (m) { return m.numero || m.nome; })), nk = new Set(mils.map(function (m) { return m.numero || m.nome; })); var sai2 = (v.militares || []).filter(function (m) { return !nk.has(m.numero || m.nome); }), ent2 = mils.filter(function (m) { return !ok.has(m.numero || m.nome); }); for (var i = 0; i < Math.max(sai2.length, ent2.length); i++) base.trocas = (base.trocas || []).concat([{ em: Date.now(), de: sai2[i] ? A.milTxt(sai2[i]) : '—', para: ent2[i] ? A.milTxt(ent2[i]) : '(retirado)', motivo: 'edição' }]); if (v.prefixo !== g('pref')) base.trocas = (base.trocas || []).concat([{ em: Date.now(), de: v.prefixo, para: g('pref'), motivo: 'troca de viatura' }]); }
        Object.assign(base, { prefixo: g('pref'), cia: g('cia'), entrada: ent, saida: sai, escala: g('esc'), contato: g('cont'), flags: fl, setores: $$('input[name=st]:checked', sh).map(function (c) { return c.value; }), setoresManual: true, militares: mils, notasRecurso: g('notas') });
        S.viaturas[base.id] = base; A.salvar(); fechar(); A.render(); A.toast(v ? 'Viatura atualizada' : 'Viatura cadastrada');
      };
    }, true);
  };
  function trocar(vid) {
    var v = S.viaturas[vid], mil = (v.militares || []).filter(function (m) { return m.nome || m.numero; });
    abrir('<h2>Troca em ' + esc(v.prefixo) + '</h2><form id="ft"><div class="fg"><div class="f full"><label>Tipo</label><select id="t-tipo"><option value="mil">Troca de militar</option><option value="vtr">Troca de viatura (nova viatura/prefixo)</option></select></div>' +
      '<div class="f t-mil"><label>Sai</label><select id="t-sai"><option value="">(ninguém sai, só entra)</option>' + mil.map(function (m, i) { return '<option value="' + i + '">' + esc(A.milTxt(m)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="f t-mil"><label>Situação de quem sai</label><select id="t-sit"><option value="">Não alterar</option>' + Object.keys(SIT).filter(function (k) { return k !== 'presente'; }).map(function (k) { return '<option value="' + k + '">' + SIT[k].l + '</option>'; }).join('') + '</select></div>' +
      '<div class="f t-mil"><label>Entra: nº PM</label><input id="t-num" inputmode="numeric"></div><div class="f t-mil"><label>Posto</label><input id="t-posto" list="dl-posto2"></div><div class="f full t-mil"><label>Nome</label><input id="t-nome"></div>' +
      '<div class="f full t-vtr" hidden><label>Novo prefixo</label><input id="t-pref" value="' + esc(v.prefixo) + '"></div><div class="f full"><label>Motivo</label><input id="t-mot" placeholder="Ex.: viatura baixada; militar passou mal"></div></div>' +
      '<div class="acoes"><button class="btn" type="button" data-close>Cancelar</button><button class="btn pri">Registrar troca</button></div></form><datalist id="dl-posto2">' + POSTOS.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</datalist>', function (sh) {
      $('#t-tipo', sh).onchange = function () { var m = this.value === 'mil'; $$('.t-mil', sh).forEach(function (x) { x.hidden = !m; }); $$('.t-vtr', sh).forEach(function (x) { x.hidden = m; }); };
      $('#t-num', sh).onchange = function () { var ef = Object.values(S.efetivo).find(function (x) { return x.numero === this.value.trim(); }, this); if (ef) { $('#t-posto', sh).value = ef.posto; $('#t-nome', sh).value = ef.nome; } };
      $('#ft', sh).onsubmit = function (e) {
        e.preventDefault(); var mot = $('#t-mot', sh).value.trim(), t = Date.now();
        if ($('#t-tipo', sh).value === 'vtr') { var np = $('#t-pref', sh).value.trim(); if (!np) return; v.trocas = (v.trocas || []).concat([{ em: t, de: v.prefixo, para: np, motivo: mot }]); v.prefixo = np; }
        else {
          var novo = { numero: $('#t-num', sh).value.trim(), posto: $('#t-posto', sh).value.trim(), nome: $('#t-nome', sh).value.trim(), funcao: '' }; if (!novo.nome && !novo.numero) { A.toast('Informe quem entra'); return; }
          var si = $('#t-sai', sh).value, old = si !== '' ? mil[+si] : null; if (old) novo.funcao = old.funcao;
          v.militares = (v.militares || []).filter(function (m) { return m !== old; }).concat([novo]);
          v.trocas = (v.trocas || []).concat([{ em: t, de: old ? A.milTxt(old) : '—', para: A.milTxt(novo), motivo: mot }]);
          var dia = A.isoDia(v.entrada);
          if (old && $('#t-sit', sh).value) { var eo = Object.values(S.efetivo).find(function (x) { return x.data === dia && x.numero && x.numero === old.numero; }); if (eo) { eo.sit = $('#t-sit', sh).value; eo.sitEm = t; eo.obs = [eo.obs, 'Substituído em ' + v.prefixo + (mot ? ' (' + mot + ')' : '')].filter(Boolean).join(' · '); } }
          var idn = dia + '_' + (novo.numero || 'n' + norm(novo.posto + novo.nome).replace(/ /g, '')), en = S.efetivo[idn] || { id: idn, data: dia, numero: novo.numero, posto: novo.posto, nome: novo.nome, cia: v.cia, sit: 'presente', sitEm: t, obs: '', escalas: [] };
          en.escalas = (en.escalas || []).concat([{ key: 'troca-' + v.id, escala: v.escala, recurso: v.prefixo, funcao: novo.funcao, apr: t, ini: t, fim: v.saida, vid: v.id }]); en.obs = [en.obs, 'Entrou em ' + v.prefixo].filter(Boolean).join(' · '); S.efetivo[idn] = en;
        }
        A.salvar(); fechar(); A.render(); A.toast('Troca registrada');
      };
    });
  }
  function vtrVer(id) { var v = S.viaturas[id]; if (!v) return; U.openV.add(id); abrir('<div class="sheet-h"><h2>' + esc(v.prefixo) + '</h2><button class="btn xs" data-close>✕</button></div>' + P.vCard(v) + '<details class="notas"><summary>Histórico (' + (v.hist || []).length + ')</summary><p>' + esc((v.hist || []).slice().reverse().map(function (h) { return dhm(h.em) + ' ' + (STATUS[h.st] || { l: h.st }).l + (h.obs ? ' (' + h.obs + ')' : ''); }).join('\n')) + '</p></details>'); }

  /* ---------- militar ---------- */
  function milEd(id) {
    var e = S.efetivo[id], p = S.pessoal[e.numero] || {};
    abrir('<h2>' + esc(e.posto + ' ' + e.nome) + '</h2><form id="fm"><div class="fg"><div class="f"><label>Situação</label><select id="m-sit"><option value="">A conferir</option>' + Object.keys(SIT).map(function (k) { return '<option value="' + k + '"' + (e.sit === k ? ' selected' : '') + '>' + SIT[k].l + '</option>'; }).join('') + '</select></div>' +
      '<div class="f"><label>Chegou às (atraso)</label><input type="time" id="m-cheg" value="' + (e.chegada ? hm(e.chegada) : '') + '"></div><div class="f"><label>Dias de licença</label><input type="number" min="1" id="m-dias" value="' + esc(e.licDias || '') + '"></div>' +
      '<div class="f"><label>Nome de guerra</label><input id="m-guerra" value="' + esc(A.guerraDe(e)) + '" placeholder="Ex.: AMARAL"></div><div class="f"><label>Telefone / WhatsApp</label><input type="tel" id="m-tel" value="' + esc(p.tel || '') + '"></div>' +
      '<div class="f full"><label>Observação / motivo</label><input id="m-obs" value="' + esc(e.obs) + '"></div></div><p class="hint">Nome de guerra e telefone ficam guardados para os próximos turnos, só neste aparelho.</p>' +
      '<div class="acoes"><button class="btn perigo esq" type="button" id="m-del">Retirar do anúncio</button><button class="btn" type="button" data-close>Cancelar</button><button class="btn pri">Salvar</button></div></form>', function (sh) {
      var d = $('#m-del', sh); d.onclick = function () { if (!d.dataset.c) { d.dataset.c = 1; d.textContent = 'Confirmar'; return; } delete S.efetivo[id]; A.salvar(); fechar(); A.render(); };
      $('#fm', sh).onsubmit = function (ev) {
        ev.preventDefault(); var sit = $('#m-sit', sh).value, ch = $('#m-cheg', sh).value;
        e.sit = sit; e.sitEm = sit ? (e.sitEm || Date.now()) : null; e.obs = $('#m-obs', sh).value.trim(); e.licDias = +$('#m-dias', sh).value || null;
        e.chegada = sit === 'atrasado' ? (ch ? new Date(A.isoDia() + 'T' + ch).getTime() : e.chegada || Date.now()) : null;
        if (e.numero) { S.pessoal[e.numero] = Object.assign({}, S.pessoal[e.numero], { guerra: $('#m-guerra', sh).value.trim().toUpperCase(), tel: $('#m-tel', sh).value.trim() }); }
        A.salvar(); fechar(); A.render(); A.toast('Atualizado');
      };
    });
  }
  function milNovo() {
    var dia = A.diaAnuncio() || A.isoDia();
    abrir('<h2>Incluir militar no anúncio</h2><form id="fn"><div class="fg"><div class="f"><label>Posto *</label><input id="n-posto" list="dl-posto3"></div><div class="f"><label>Nº PM</label><input id="n-num" inputmode="numeric"></div><div class="f full"><label>Nome *</label><input id="n-nome"></div>' +
      '<div class="f"><label>Cia</label><select id="n-cia">' + R.CIAS.map(function (k) { return '<option value="' + k + '">' + k + 'ª Cia</option>'; }).join('') + '</select></div><div class="f"><label>Recurso / função</label><input id="n-rec"></div><div class="f"><label>Chamada</label><input type="time" id="n-ini"></div><div class="f"><label>Fim</label><input type="time" id="n-fim"></div></div>' +
      '<p class="hint">Entra no anúncio de ' + dBR(dia) + '.</p><div class="acoes"><button class="btn" type="button" data-close>Cancelar</button><button class="btn pri">Incluir</button></div></form><datalist id="dl-posto3">' + POSTOS.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</datalist>', function (sh) {
      $('#fn', sh).onsubmit = function (e) {
        e.preventDefault(); var g = function (k) { return $('#n-' + k, sh).value.trim(); }; if (!g('posto') || !g('nome')) { A.toast('Preencha posto e nome'); return; }
        var ini = g('ini') ? new Date(dia + 'T' + g('ini')).getTime() : Date.now(), fim = g('fim') ? new Date(dia + 'T' + g('fim')).getTime() : ini + 8 * 36e5; if (fim <= ini) fim += 864e5;
        var id = dia + '_' + (g('num') || 'n' + norm(g('posto') + g('nome')).replace(/ /g, ''));
        S.efetivo[id] = Object.assign(S.efetivo[id] || { id: id, data: dia, sit: '', obs: '', escalas: [] }, { numero: g('num'), posto: g('posto'), nome: g('nome'), cia: g('cia') });
        S.efetivo[id].escalas.push({ key: 'man-' + Date.now(), recurso: g('rec'), apr: ini, ini: ini, fim: fim });
        A.salvar(); fechar(); A.render(); A.toast('Militar incluído');
      };
    });
  }

  /* ---------- atualizar pelo WhatsApp ---------- */
  function whats() {
    var dia = A.diaAnuncio(); if (!dia) { A.toast('Importe a escala antes'); return; }
    abrir('<h2>Atualizar pela mensagem do WhatsApp</h2><p class="hint">Cole o anúncio que o SUBCPU mandou. O painel procura cada militar pelo nome de guerra, nome ou nº PM e lê "falta", "atraso", "dispensado", "licença/atestado". Nada muda antes da sua conferência. Tudo é lido aqui no aparelho.</p><textarea id="w-t" rows="10" placeholder="Cole a mensagem aqui"></textarea><div class="acoes"><button class="btn" data-close>Cancelar</button><button class="btn pri" id="w-ok">Interpretar</button></div>', function (sh) {
      $('#w-ok', sh).onclick = function () {
        var res = R.interpretarWhats($('#w-t', sh).value, dia); if (!res.length) { A.toast('Não achei militares da escala de ' + dBR(dia) + ' na mensagem'); return; }
        var ppl = Object.values(S.efetivo).filter(function (e) { return e.data === dia; });
        abrir('<h2>Conferir (' + res.length + ')</h2><p class="hint">Desmarque o que estiver errado e escolha o militar certo quando houver dúvida.</p><div class="imp-lista">' + res.map(function (r, i) {
          var ops = (r.cand.length ? r.cand : ppl.map(function (e) { return e.id; })).map(function (cid) { var e = S.efetivo[cid]; return '<option value="' + cid + '"' + (cid === r.id ? ' selected' : '') + '>' + esc(A.milTxt(e)) + '</option>'; }).join('');
          return '<div class="imp-eq" data-i="' + i + '"><label class="imp-op"><input type="checkbox" data-k="on"' + (r.id ? ' checked' : '') + '><span>“' + esc(r.trecho) + '”' + (r.cand.length > 1 ? ' <span class="pill meal">mais de um possível</span>' : '') + '</span></label><div class="fg"><div class="f"><select data-k="id"><option value="">— escolher —</option>' + ops + '</select></div><div class="f"><select data-k="sit">' + Object.keys(SIT).map(function (k) { return '<option value="' + k + '"' + (k === r.sit ? ' selected' : '') + '>' + SIT[k].l + '</option>'; }).join('') + '</select></div><div class="f"><input data-k="hora" placeholder="Hora (atraso)" value="' + esc(r.hora) + '"></div><div class="f"><input data-k="obs" placeholder="Obs." value="' + esc(r.obs) + '"></div></div></div>';
        }).join('') + '</div><div class="acoes"><button class="btn" data-close>Cancelar</button><button class="btn pri" id="w-ap">Aplicar</button></div>', function (s2) {
          s2.addEventListener('change', function (e) { if (e.target.dataset.k === 'id') e.target.closest('.imp-eq').querySelector('[data-k=on]').checked = !!e.target.value; });
          $('#w-ap', s2).onclick = function () {
            var n = 0, t = Date.now(); $$('.imp-eq', s2).forEach(function (row) { var g = function (k) { return $('[data-k=' + k + ']', row); }; if (!g('on').checked || !g('id').value) return; var e = S.efetivo[g('id').value], r = res[+row.dataset.i]; if (!e) return;
              e.sit = g('sit').value; e.sitEm = t; e.obs = g('obs').value.trim() || e.obs; if (e.sit === 'licenciado' && r.dias) e.licDias = r.dias; if (e.sit === 'atrasado') { var hh = g('hora').value.match(/(\d{1,2}):(\d{2})/); e.chegada = hh ? new Date(dia + 'T' + pad(+hh[1]) + ':' + hh[2]).getTime() : t; } n++; });
            A.salvar(); fechar(); A.render(); A.toast(n + ' militar(es) atualizado(s)');
          };
        }, true);
      };
    });
  }

  /* ---------- ocorrência falada ---------- */
  function falar() {
    var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    abrir('<h2>Falar ocorrência</h2><p class="hint">Diga a natureza, o endereço e a viatura. Ex.: <i>roubo na Rua Padre Eustáquio, número 2415, empenhe a 37610</i>.' + (Rec ? '' : ' Use o microfone do teclado.') + '</p><textarea id="vz" rows="3" placeholder="Toque e fale"></textarea><p class="hint" id="vz-st"></p><div class="acoes">' + (Rec ? '<button class="btn esq" id="vz-mic">🎤 Falar</button>' : '') + '<button class="btn" data-close>Cancelar</button><button class="btn pri" id="vz-ok">Preencher ocorrência</button></div>', function (sh) {
      var rec = null;
      if (Rec) $('#vz-mic', sh).onclick = function () {
        if (rec) { rec.stop(); return; } rec = new Rec(); rec.lang = 'pt-BR'; rec.interimResults = true; var base = $('#vz', sh).value;
        rec.onresult = function (ev) { var t = ''; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; $('#vz', sh).value = (base ? base + ' ' : '') + t; };
        rec.onend = function () { rec = null; $('#vz-mic', sh).textContent = '🎤 Falar'; $('#vz-st', sh).textContent = ''; };
        rec.onerror = function () { $('#vz-st', sh).textContent = 'Microfone indisponível: use o do teclado.'; };
        rec.start(); this.textContent = '⏹ Parar'; $('#vz-st', sh).textContent = 'Ouvindo…';
      };
      $('#vz-ok', sh).onclick = function () { if (rec) rec.stop(); var r = R.parseFala($('#vz', sh).value); if (!r.natureza) { $('#vz-st', sh).textContent = 'Comece pela natureza: "roubo na Rua…".'; return; } A.UI.ocForm(null, r); if (r.avisos.length) setTimeout(function () { var er = $('#o-err'); if (er) { er.hidden = false; er.textContent = r.avisos.join(' '); } }, 80); };
    });
  }

  /* ---------- busca ---------- */
  function busca() {
    abrir('<h2>Pesquisar</h2><input id="b-q" type="search" placeholder="Militar, nº PM, prefixo, natureza, REDS, local…" autocomplete="off"><div id="b-r" class="busca"></div><div class="acoes"><button class="btn" data-close>Fechar</button></div>', function (sh) {
      $('#b-q', sh).oninput = function () {
        var q = norm(this.value), tk = q.split(' ').filter(Boolean), hit = function (s) { var t = norm(s); return tk.every(function (k) { return t.indexOf(k) >= 0; }); }, out = [];
        if (q.length < 2) { $('#b-r', sh).innerHTML = ''; return; }
        Object.values(S.viaturas).forEach(function (v) { var ms = (v.militares || []).filter(function (m) { return hit([m.posto, m.nome, m.numero, A.guerraDe(m)].join(' ')); }); ms.forEach(function (m) { out.push('<button class="bus" data-act="vtr-ver" data-id="' + v.id + '"><small>Militar</small><b>' + esc(m.posto) + ' ' + A.nomeHtml(m) + '</b><span>' + esc(v.prefixo + ' · ' + ciaLbl(v.cia) + ' · ' + hm(v.entrada) + '–' + hm(v.saida) + ' · ' + STATUS[A.eff(v)].l) + '</span></button>'); }); if (!ms.length && hit([v.prefixo, v.equipe, v.escala].join(' '))) out.push('<button class="bus" data-act="vtr-ver" data-id="' + v.id + '"><small>Viatura</small><b>' + esc(v.prefixo) + '</b><span>' + esc(ciaLbl(v.cia) + ' · ' + STATUS[A.eff(v)].l) + '</span></button>'); });
        Object.values(S.ocorrencias).forEach(function (o) { if (hit(['#' + o.seq, o.natureza, o.reds, o.local, o.obs].join(' '))) out.push('<button class="bus" data-act="ir-oc" data-id="' + o.id + '"><small>Ocorrência</small><b>#' + o.seq + ' ' + esc(o.natureza) + '</b><span>' + esc(dhm(o.acion) + (o.reds ? ' · REDS ' + o.reds : '') + (o.local ? ' · ' + o.local : '')) + '</span></button>'); });
        $('#b-r', sh).innerHTML = out.slice(0, 60).join('') || '<p class="hint">Nada encontrado.</p>';
      };
    });
  }

  /* ---------- eventos ---------- */
  document.addEventListener('toggle', function (e) { var d = e.target; if (d.classList && d.classList.contains('vrow')) { if (d.open) U.openV.add(d.dataset.vid); else U.openV.delete(d.dataset.vid); } }, true);
  document.addEventListener('click', async function (e) {
    if (e.target.closest('[data-close]')) { fechar(); return; }
    if (e.target.id === 'ov') { fechar(); return; }
    var t; if ((t = e.target.closest('[data-tab]'))) { A.setTab(t.dataset.tab); return; }
    if ((t = e.target.closest('[data-filtro]'))) { U.filtro = t.dataset.filtro; A.render(); return; }
    if ((t = e.target.closest('[data-andia]'))) { U.anDia = t.dataset.andia; A.render(); return; }
    if ((t = e.target.closest('[data-anesc]'))) { U.anEscopo = t.dataset.anesc; A.render(); return; }
    if ((t = e.target.closest('[data-cvsel]'))) { U.cvSel = U.cvSel === t.dataset.cvsel ? null : t.dataset.cvsel; A.render(); return; }
    if ((t = e.target.closest('#mp [data-setor]'))) { U.selSetor = U.selSetor === t.dataset.setor ? null : t.dataset.setor; A.render(); return; }
    if ((t = e.target.closest('#mp [data-pin]'))) { irOc(t.dataset.pin); return; }
    var b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    var id = b.dataset.id, act = b.dataset.act;
    if (act === 'importar') $('#f-pdf').click();
    else if (act === 'oc-nova') A.UI.ocForm();
    else if (act === 'oc-edit') A.UI.ocForm(id);
    else if (act === 'falar') falar();
    else if (act === 'busca') busca();
    else if (act === 'vtr-nova') A.UI.vtrForm();
    else if (act === 'vtr-edit') A.UI.vtrForm(id);
    else if (act === 'vtr-ver') vtrVer(id);
    else if (act === 'vtr-empenhar') empenharDaVtr(id);
    else if (act === 'st') { A.setStatus(id, b.dataset.st); A.toast(S.viaturas[id].prefixo + ': ' + STATUS[b.dataset.st].l); }
    else if (act === 'st-obs') statusObs(id, b.dataset.st);
    else if (act === 'trocar') trocar(id);
    else if (act === 'abrir-todas') { $$('details.vrow').forEach(function (d) { d.open = b.dataset.v === '1'; }); }
    else if (act === 'copiar-vtr') P.copiar(R.viaturas(), 'Viaturas copiadas');
    else if (act === 'ir-oc') irOc(id);
    else if (act === 'chegada') { S.ocorrencias[id].chegada = Date.now(); A.salvar(); A.render(); A.toast('Chegada registrada às ' + hm(Date.now())); }
    else if (act === 'oc-addvtr') addVtrOc(id);
    else if (act === 'oc-encerrar') encerrarForm(id);
    else if (act === 'oc-release') { R.ocParaRelease(S.ocorrencias[id]); A.salvar(); fechar(); A.setTab('rel'); setTimeout(function () { var el = $('#rel-oc'); if (el) el.scrollIntoView({ block: 'center' }); }, 120); }
    else if (act === 'liberar') { var o = S.ocorrencias[b.dataset.oc], v = S.viaturas[id]; (o.vtrs || []).forEach(function (x) { if (x.id === id && !x.lib) x.lib = Date.now(); }); if (v && v.ocId === o.id) { v.status = 'disponivel'; v.ocId = null; v.statusDesde = Date.now(); v.hist = (v.hist || []).concat([{ st: 'disponivel', em: Date.now() }]); } A.salvar(); A.render(); }
    else if (act === 'sit') A.setSit(id, b.dataset.sit);
    else if (act === 'mil-ed') milEd(id);
    else if (act === 'mil-novo') milNovo();
    else if (act === 'todos-pres') { var dia = A.diaAnuncio(), D = A.anData(dia, U.anEscopo).cias.find(function (g) { return g.cia === b.dataset.cia; }); (D ? D.people : []).forEach(function (e) { if (!e.sit) { e.sit = 'presente'; e.sitEm = Date.now(); } }); A.salvar(); A.render(); }
    else if (act === 'ch-pres') { var g = A.chamadasDia(A.diaAnuncio()).find(function (x) { return x.cia === b.dataset.cia && String(x.ch) === b.dataset.ch; }); if (g) g.rows.forEach(function (r) { if (!r.e.sit) { r.e.sit = 'presente'; r.e.sitEm = Date.now(); } }); A.salvar(); A.render(); }
    else if (act === 'copiar-an') P.copiar(R.anuncio(A.diaAnuncio(), U.anEscopo), 'Anúncio copiado');
    else if (act === 'whats') whats();
    else if (act === 'notif') { if (!('Notification' in window)) { A.toast('Este navegador não permite alertas; o aviso aparece na tela'); return; } var r = await Notification.requestPermission(); A.toast(r === 'granted' ? 'Alertas ativados' : 'Alertas não autorizados; o aviso continua na tela'); A.render(); }
    else if (act === 'mp-gps') gps(function (c) { U.pinTeste = c; var box = $('#mp-res'); if (box) box.innerHTML = P.sugestao('', { ponto: c }); $('#mp').innerHTML = $('#mp').innerHTML; A.render(); setTimeout(function () { var bx = $('#mp-res'); if (bx) bx.innerHTML = P.sugestao('', { ponto: c }); }, 60); });
    else if (act === 'rel-copiar') P.copiar(P.RTXT[b.dataset.k](), 'Texto copiado');
    else if (act === 'rel-cv') { var tx = R.cvDaCia(b.dataset.k); if (!tx) { A.toast('Nenhum crime violento da ' + b.dataset.k + 'ª Cia lançado'); return; } R.setP(S.rel, 'cpu.cv.' + b.dataset.k, tx); A.salvar(); A.UI.renderJa(); }
    else if (act === 'rel-ant') { var ra = R.lerReleaseAnterior($('#rel-ant').value); if (!ra) { A.toast('Não achei o ACUMULADO no texto colado'); return; } var c = S.rel.cpu = S.rel.cpu || {}; c.ac = ra.ac; c.acTot = ra.acTot; if (ra.mes) c.mes = ra.mes; A.salvar(); A.UI.renderJa(); A.toast('Acumulado lançado; confira'); }
    else if (act === 'ass-escala') { var vs = Object.values(S.viaturas).filter(function (v) { return (v.flags || {}).cpu; }).sort(function (a, c) { return a.entrada - c.entrada; }), n = Date.now(), v = vs.find(function (x) { return x.entrada <= n && n < x.saida; }) || vs.find(function (x) { return x.entrada > n; }) || vs[vs.length - 1]; if (!v) { A.toast('Nenhum recurso marcado como CPU'); return; } var a = S.rel.ass = S.rel.ass || {}; a.ini = hm(v.entrada); a.fim = hm(v.saida); var tm = String(v.prefixo).match(/CPU\s*-?\s*(\d)/i); if (tm) a.turno = tm[1]; a.mil = (v.militares || []).filter(function (m) { return m.nome; }).map(function (m) { return A.nomeCurto(m) + (v.cia ? ' (' + v.cia + 'ª Cia PM)' : ''); }).join('\n'); A.salvar(); A.UI.renderJa(); }
    else if (act === 'rel-turno-copiar') P.copiar(R.relatorio(), 'Relatório copiado');
    else if (act === 'rel-turno-txt') A.baixar(A.isoDia() + ' - Relatorio do turno.txt', R.relatorio(), 'text/plain;charset=utf-8');
    else if (act === 'rel-turno-imprimir') imprimir(R.textoArquivo(A.isoDia(), Date.now()));
    else if (act === 'csv') A.baixar(A.isoDia() + ' - Ocorrencias do turno.csv', R.csvOcorrencias(), 'text/csv;charset=utf-8');
    else if (act === 'arquivar') { var rec = await A.arquivar((S.turno.inicio ? A.isoDia(S.turno.inicio) : A.diaAnuncio()) || A.isoDia()); A.render(); A.toast('Turno arquivado em ' + dBR(rec.dataRef)); }
    else if (act === 'limpar') abrir('<h2>Limpar o painel</h2><p class="hint">Apaga viaturas, ocorrências e efetivo do turno, para começar o próximo. Arquive antes. Ficam: turnos arquivados, nomes de guerra, telefones, ajustes e o acumulado do mês.</p><div class="acoes"><button class="btn" data-close>Cancelar</button><button class="btn perigo" id="lp-ok">Limpar agora</button></div>', function (sh) { $('#lp-ok', sh).onclick = function () { A.limparTurno(); fechar(); A.setTab('visao'); A.toast('Painel limpo'); }; });
    else if (act === 'arq-ver') { var r1 = S.arquivo.find(function (x) { return x.id === id; }); abrir('<h2>Turno de ' + dBR(r1.dataRef) + '</h2><p class="hint">SHA-256 ' + esc(r1.hash) + '</p><pre class="saida alto">' + esc(r1.texto) + '</pre><div class="acoes"><button class="btn" data-close>Fechar</button><button class="btn pri" id="ar-imp">Imprimir / PDF</button></div>', function (sh) { $('#ar-imp', sh).onclick = function () { imprimir(r1.texto + '\n\nSHA-256: ' + r1.hash); }; }, true); }
    else if (act === 'arq-txt') { var r2 = S.arquivo.find(function (x) { return x.id === id; }); A.baixar(r2.dataRef + ' - Turno arquivado.txt', r2.texto + '\n\nSHA-256: ' + r2.hash, 'text/plain;charset=utf-8'); }
    else if (act === 'arq-del') { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Confirmar'; return; } S.arquivo = S.arquivo.filter(function (x) { return x.id !== id; }); A.salvar(); A.render(); }
    else if (act === 'exportar') A.exportar();
    else if (act === 'apagar-tudo') abrir('<h2>Apagar todos os dados</h2><p class="hint">Apaga tudo deste aparelho: turno, arquivo, nomes de guerra, telefones e ajustes. Não dá para desfazer; exporte um backup antes se quiser guardar.</p><div class="acoes"><button class="btn" data-close>Cancelar</button><button class="btn perigo" id="ap-ok">Apagar tudo</button></div>', function (sh) { $('#ap-ok', sh).onclick = function () { localStorage.removeItem('turno34-v1'); localStorage.removeItem('turno34-v1-avisos'); location.reload(); }; });
    else if (act === 'alerta-ok') $('#alerta').hidden = true;
  });
  function irOc(id) { fechar(); A.setTab('oc'); setTimeout(function () { var el = document.getElementById('oc-' + id); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('realce'); setTimeout(function () { el.classList.remove('realce'); }, 2500); } }, 120); }
  function imprimir(txt) { var w = window.open('', '_blank'); if (!w) { A.toast('Libere janelas pop-up para imprimir'); return; } w.document.write('<!doctype html><meta charset="utf-8"><title>Turno 34º BPM</title><style>body{font:11pt/1.45 Arial,sans-serif;margin:18mm;white-space:pre-wrap}</style><body>' + esc(txt) + '<script>window.onload=function(){window.print()}<\/script>'); w.document.close(); }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'f-pdf') { var fs = Array.from(t.files || []); t.value = ''; if (fs.length) { A.toast('Lendo ' + fs.length + ' arquivo(s)…'); A.importarArquivos(fs); } return; }
    if (t.dataset.act === 'importar-bk') { var f = t.files[0]; if (!f) return; f.text().then(function (x) { try { A.importar(x); A.toast('Backup restaurado'); } catch (er) { A.toast(er.message); } }); return; }
    if (t.dataset.act === 'mp-subs') { U.mpSubs = t.checked; A.render(); return; }
    if (t.dataset.ocf) { S.ocorrencias[t.dataset.id][t.dataset.ocf] = t.checked; A.salvar(); return; }
    if (t.dataset.cfg) { S.cfg[t.dataset.cfg] = t.type === 'checkbox' ? t.checked : +t.value || 15; A.salvar(); return; }
    if (t.dataset.r && (t.type === 'checkbox' || t.tagName === 'SELECT')) { R.setP(S.rel, t.dataset.r, t.type === 'checkbox' ? t.checked : t.value); A.salvar(); P.atualizarSaidas(); return; }
    if (t.dataset.t) { S.turno[t.dataset.t] = t.type === 'datetime-local' ? A.fromInput(t.value) : t.value; A.salvar(); return; }
  });
  var tq = 0;
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.r && t.type !== 'checkbox' && t.tagName !== 'SELECT') { R.setP(S.rel, t.dataset.r, t.value); A.salvar(); P.atualizarSaidas(); return; }
    if (t.dataset.t && t.tagName === 'TEXTAREA') { S.turno[t.dataset.t] = t.value; A.salvar(); return; }
    if (t.id === 'mp-q') { clearTimeout(tq); tq = setTimeout(function () { var c = GEO.parseCoord(t.value); $('#mp-res').innerHTML = P.sugestao(t.value); if (c) { U.pinTeste = c; var box = $('#mp'); if (box) box.innerHTML = GEO.svg({ sel: U.selSetor, pins: [{ lat: c.lat, lng: c.lng, cls: 'teste' }], subs: U.mpSubs }); } }, 300); }
  });
  $('#b-oc').onclick = function () { A.UI.ocForm(); };
  $('#b-voz').onclick = falar; $('#b-busca').onclick = busca; $('#b-imp').onclick = function () { $('#f-pdf').click(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#ov').hidden) fechar(); });
  setInterval(function () { var ae = document.activeElement; if ($('#ov').hidden && !(ae && ae.closest && ae.closest('#main') && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) A.render(); }, 30000);
  A.render();
})();
