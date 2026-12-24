/* Interface da Gestão do Turno: abas, cartões, formulários e janelas. */
(function () {
  'use strict';
  var A = window.TURNO, S = A.S, U = A.U, R = window.REL, GEO = window.GEO, T = window.TERR;
  var esc = A.esc, hm = A.hm, dhm = A.dhm, dBR = A.dBR, dur = A.dur, pad = A.pad, norm = A.norm, ciaLbl = A.ciaLbl, STATUS = A.STATUS, SIT = A.SIT;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var UI = A.UI = {};
  var CIAS = R.CIAS;

  /* ---------- janela (folha) ---------- */
  function abrir(html, mount, largo) { var velho = $('#sheet'), sh = velho.cloneNode(false); velho.replaceWith(sh); /* elemento novo: sem reações de janelas anteriores */ sh.className = 'sheet' + (largo ? ' largo' : ''); sh.innerHTML = html; $('#ov').hidden = false; if (mount) mount(sh); var f = sh.querySelector('input:not([type=checkbox]):not([type=file]),select,textarea'); if (f && !largo) setTimeout(function () { try { f.focus(); } catch (e) {} }, 60); }
  function fechar() { $('#ov').hidden = true; var sh = $('#sheet'); setTimeout(function () { if ($('#ov').hidden && sh === $('#sheet')) sh.innerHTML = ''; }, 0); /* limpa depois: quem chamou ainda lê os campos */ }
  UI.abrir = abrir; UI.fechar = fechar;
  async function copiar(txt, msg) { try { await navigator.clipboard.writeText(txt); A.toast(msg || 'Copiado'); } catch (e) { abrir('<h2>Copiar</h2><p class="hint">Selecione o texto e copie.</p><textarea class="cp" rows="14">' + esc(txt) + '</textarea><div class="acoes"><button class="btn" data-close>Fechar</button></div>', function (sh) { var t = $('textarea', sh); t.focus(); t.select(); }); } }
  UI.copiar = copiar;
  var waLink = function (txt) { return 'https://wa.me/?text=' + encodeURIComponent(txt); };

  /* ---------- pedaços comuns ---------- */
  var pill = function (st) { var s = STATUS[st]; return '<span class="pill ' + s.c + '">' + s.l + '</span>'; };
  var flags = function (v) { return A.FLAGS.filter(function (f) { return (v.flags || {})[f[0]]; }).map(function (f) { return '<span class="flag fl-' + f[0] + '">' + f[1] + '</span>'; }).join(''); };
  var setTag = function (s) { return '<span class="stag c' + s.cia + '" title="' + esc(s.cod + ' ' + s.nome) + '">' + esc(s.nome) + '<i>' + s.cod.replace('34.', '') + '</i></span>'; };
  var cmteTxt = function (v) { var c = A.cmteDe(v); return c ? A.nomeCurto(c) : ''; };
  function opsDe(t) { var out = [], re = /\bY\s?(\d{1,2})\.?(\d{3})\b/g, m; while ((m = re.exec(String(t || '')))) { var c = 'Y' + (+m[1]) + '.' + m[2]; if (out.indexOf(c) < 0) out.push(c); } return out; }
  function cpsDe(t) { var s = [], re = /(?:cart[aã]o[\s-]*programa|\bCP)\s*(?:n[ºo°.]*\s*)?(\d{1,3})\b/gi, m; while ((m = re.exec(String(t || '')))) if (s.indexOf(+m[1]) < 0) s.push(+m[1]); return s; }

  /* ---------- cabeçalho e abas ---------- */
  var ABAS = [['visao', 'Visão geral'], ['vtr', 'Viaturas'], ['oc', 'Ocorrências'], ['an', 'Anúncio'], ['ch', 'Chamadas'], ['mapa', 'Mapa'], ['rel', 'Releases'], ['links', 'Links'], ['arq', 'Encerrar']];
  function contagens() { var c = { todas: 0 }; Object.keys(STATUS).forEach(function (k) { c[k] = 0; }); Object.values(S.viaturas).forEach(function (v) { var e = A.eff(v); if (e !== 'encerrado') c.todas++; c[e]++; }); return c; }
  function renderCab() {
    var d = new Date(); $('#relogio').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    $('#data').textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
    var c = contagens(), ab = Object.values(S.ocorrencias).filter(function (o) { return o.status !== 'encerrada'; }).length, dia = A.diaAnuncio();
    var pend = dia ? Object.values(S.efetivo).filter(function (e) { return e.data === dia && !e.sit && (e.escalas || []).some(function (x) { return x.apr && x.apr < Date.now() && x.fim > Date.now(); }); }).length : 0;
    var prox = (function () { var n = Date.now(), p = null; A.anDias().forEach(function (dd) { A.chamadasDia(dd).forEach(function (g) { if (g.ch > n && (!p || g.ch < p)) p = g.ch; }); }); return p ? hm(p) : ''; })();
    var n = { vtr: c.todas || '', oc: ab ? ab + ' abertas' : '', an: pend ? pend + ' a conferir' : '', ch: prox };
    $('#abas').innerHTML = ABAS.map(function (a) { return '<button role="tab" data-tab="' + a[0] + '" aria-selected="' + (U.tab === a[0]) + '">' + a[1] + (n[a[0]] ? '<span class="n">' + esc(n[a[0]]) + '</span>' : '') + '</button>'; }).join('');
  }

  /* ---------- Visão geral ---------- */
  var VG = { disponivel: 'lib', empenhada: 'emp', deleg: 'deleg', qcl: 'qcl', outro: 'out', aguardando: 'ag' };
  function renderVisao() {
    var vs = Object.values(S.viaturas).filter(function (v) { return A.eff(v) !== 'encerrado'; });
    if (!vs.length) return vazioEscala();
    var tot = {}; vs.forEach(function (v) { var e = A.eff(v); tot[e] = (tot[e] || 0) + 1; });
    var os = Object.values(S.ocorrencias), ab = os.filter(function (o) { return o.status !== 'encerrada'; });
    var h = '<div class="tiles">' + tile('Em serviço', vs.filter(function (v) { return A.eff(v) !== 'aguardando'; }).length) + tile('Disponíveis', tot.disponivel || 0, 'ok') + tile('Empenhadas', tot.empenhada || 0, 'busy') + tile('Delegacia', tot.deleg || 0, 'deleg') + tile('QCL / outro', (tot.qcl || 0) + (tot.outro || 0), 'meal') + tile('Ocorrências abertas', ab.length, ab.length ? 'busy' : '') + tile('Crimes violentos', os.filter(A.isCV).length, os.filter(A.isCV).length ? 'busy' : '') + '</div>';
    h += '<p class="hint">Toque num quadrado para abrir a viatura. Cor = situação; a etiqueta mostra o setor.</p><div class="vg-grid">';
    var grupos = CIAS.concat(['']).map(function (k) { return { k: k, l: vs.filter(function (v) { return (CIAS.indexOf(v.cia) >= 0 ? v.cia : '') === k; }).sort(A.prefCmp) }; }).filter(function (g) { return g.k || g.l.length; });
    grupos.forEach(function (g) {
      var info = T.ciasInfo[g.k];
      h += '<section class="vg-cia"><h3><span>' + (g.k ? ciaLbl(g.k) : 'Outros recursos') + '</span><small>' + g.l.filter(function (v) { return A.eff(v) !== 'aguardando'; }).length + ' em serviço</small></h3><div class="vg-sq">';
      if (!g.l.length) h += '<p class="hint">Nenhuma viatura</p>';
      g.l.forEach(function (v) {
        var e = A.eff(v), ss = A.vSetores(v);
        var sub = e === 'aguardando' ? 'entra ' + hm(v.entrada) : e === 'disponivel' ? '' : dur(v.statusDesde);
        h += '<button class="vg-q vg-' + VG[e] + ((v.flags || {}).cpu || (v.flags || {}).subcpu ? ' vg-cpu' : '') + '" data-act="vtr-ver" data-id="' + v.id + '" title="' + esc(v.prefixo + ' · ' + STATUS[e].l) + '"><b>' + esc(String(v.prefixo).split(/\s+[-–(]/)[0].slice(0, 12)) + '</b><span>' + esc(cmteTxt(v)) + '</span><em>' + (ss.length ? ss.map(function (s) { return esc(s.nome); }).join(' · ') : 'sem setor') + '</em>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</button>';
      });
      h += '</div>' + (info ? '<p class="hint">' + esc(info.end) + ' · <a href="tel:' + info.tel.replace(/\D/g, '') + '">' + esc(info.tel) + '</a></p>' : '') + '</section>';
    });
    h += '</div><div class="vg-leg">' + ['lib Disponível', 'emp Empenhada', 'deleg Delegacia', 'qcl QCL', 'out Outro', 'ag Aguardando'].map(function (x) { var p = x.split(' '); return '<span><i class="vg-' + p[0] + '"></i>' + p.slice(1).join(' ') + '</span>'; }).join('') + '<span><i class="vg-cpu-l"></i>CPU/SUBCPU</span></div>';
    return h;
  }
  function tile(l, n, c) { return '<div class="tile ' + (c || '') + '"><small>' + l + '</small><b>' + n + '</b></div>'; }
  function vazioEscala() { return '<div class="vazio"><h3>Comece importando a escala</h3><p>Baixe no SISP o PDF "Relatório de acompanhamento diário" de cada Cia e importe aqui (pode escolher vários de uma vez). As viaturas, as guarnições e o efetivo do anúncio entram sozinhos. Tudo fica só neste aparelho.</p><div class="acoes l"><button class="btn pri" data-act="importar">Importar escala (PDF)</button><button class="btn" data-act="vtr-nova">Cadastrar viatura à mão</button></div></div>'; }

  /* ---------- Viaturas ---------- */
  function renderVtr() {
    var all = A.vList(); if (!all.length) return vazioEscala();
    var c = contagens(), vs = U.filtro === 'todas' ? all.filter(function (v) { return A.eff(v) !== 'encerrado'; }) : all.filter(function (v) { return A.eff(v) === U.filtro; });
    var h = '<div class="chips">' + [['todas', 'Em serviço', ''], ['disponivel', 'Disponível', 'ok'], ['empenhada', 'Empenhada', 'busy'], ['deleg', 'Delegacia', 'deleg'], ['qcl', 'QCL', 'meal'], ['outro', 'Outro', 'other'], ['aguardando', 'Aguardando', ''], ['encerrado', 'Encerradas', '']].filter(function (x) { return x[0] === 'todas' || c[x[0]] || U.filtro === x[0]; })
      .map(function (x) { return '<button class="chip" data-filtro="' + x[0] + '" aria-pressed="' + (U.filtro === x[0]) + '"><i class="dot ' + x[2] + '"></i>' + x[1] + ' <b>' + c[x[0]] + '</b></button>'; }).join('') + '</div>';
    h += '<div class="barra"><button class="btn sm" data-act="vtr-nova">+ Viatura</button><button class="btn sm" data-act="copiar-vtr">Copiar viaturas</button><button class="btn sm" data-act="abrir-todas" data-v="1">Abrir todas</button><button class="btn sm" data-act="abrir-todas" data-v="0">Fechar todas</button></div>';
    var by = {}; vs.forEach(function (v) { (by[v.cia || ''] = by[v.cia || ''] || []).push(v); });
    Object.keys(by).sort(A.natSort).forEach(function (k) {
      var l = by[k], st = {}; l.forEach(function (v) { var e = A.eff(v); st[e] = (st[e] || 0) + 1; });
      h += '<details class="grupo" open><summary><h3>' + ciaLbl(k) + '</h3><span class="nums">' + Object.keys(STATUS).filter(function (x) { return st[x]; }).map(function (x) { return '<span><i class="dot ' + STATUS[x].c + '"></i>' + STATUS[x].l + ' <b>' + st[x] + '</b></span>'; }).join('') + '</span></summary><div class="lista">' + l.map(vCard).join('') + '</div></details>';
    });
    if (!vs.length) h += '<p class="hint">Nenhuma viatura nesta situação.</p>';
    return h;
  }
  function vCard(v) {
    var e = A.eff(v), s = STATUS[e], o = v.ocId && S.ocorrencias[v.ocId], ss = A.vSetores(v), mil = (v.militares || []).filter(function (m) { return m.nome || m.numero; });
    var notas = [v.notasRecurso, v.notas].filter(Boolean).join(' '), ops = opsDe(notas), cps = cpsDe(notas);
    return '<details class="vrow st-' + s.c + '" data-vid="' + v.id + '"' + (U.openV.has(v.id) ? ' open' : '') + '><summary>' +
      '<span class="vr-id"><span class="plate">' + esc(v.prefixo) + '</span>' + flags(v) + (cmteTxt(v) ? '<span class="cmt">' + esc(cmteTxt(v)) + '</span>' : '') + '</span>' +
      '<span class="vr-tags">' + (ss.length ? ss.map(setTag).join('') : '<span class="stag none">sem setor</span>') + '</span>' +
      '<span class="vr-st">' + pill(e) + '<small>' + (e === 'aguardando' ? 'entra ' + hm(v.entrada) : e === 'encerrado' ? 'saiu ' + hm(v.saida) : dur(v.statusDesde)) + '</small></span>' +
      (o ? '<span class="vr-oc">#' + o.seq + ' ' + esc(o.natureza) + '</span>' : v.statusObs ? '<span class="vr-oc obs">' + esc(v.statusObs) + '</span>' : '') + '</summary><div class="vr-corpo">' +
      '<div class="kv"><span>' + (v.apresentacao && v.apresentacao !== v.entrada ? 'Chamada ' + hm(v.apresentacao) + ' · ' : '') + 'Turno ' + dhm(v.entrada) + ' às ' + hm(v.saida) + '</span>' + (v.escala ? '<span>' + esc(v.escala) + '</span>' : '') + (v.equipe ? '<span>Equipe ' + esc(v.equipe) + '</span>' : '') + '</div>' +
      (o ? '<button class="link-oc" data-act="ir-oc" data-id="' + o.id + '"><b>#' + o.seq + ' ' + esc(o.natureza) + '</b><span>' + esc(o.local || '') + '</span></button>' : '') +
      (mil.length ? '<ul class="gu">' + mil.map(function (m) { var ef = Object.values(S.efetivo).find(function (x) { return x.numero && x.numero === m.numero && x.data === A.isoDia(v.entrada); }); var si = ef && ef.sit && ef.sit !== 'presente' ? '<span class="pill ' + SIT[ef.sit].c + ' xs">' + SIT[ef.sit].l + '</span>' : '';
        return '<li><b class="posto">' + esc(m.posto) + '</b> ' + A.nomeHtml(m) + (m.funcao ? ' <span class="fn">– ' + esc(m.funcao) + '</span>' : '') + si + '</li>'; }).join('') + '</ul>' : '<p class="hint">Guarnição não informada.</p>') +
      (ops.length || cps.length ? '<div class="miss">' + (ops.length ? '<span>Operações a gerar: <b>' + ops.join(', ') + '</b></span>' : '') + (cps.length ? '<span>Cartão-programa nº <b>' + cps.join(', ') + '</b></span>' : '') + '</div>' : '') +
      (notas ? '<details class="notas"><summary>Notas da escala</summary><p>' + esc(notas) + '</p></details>' : '') +
      ((v.trocas || []).length ? '<details class="notas"><summary>Trocas (' + v.trocas.length + ')</summary><p>' + esc(v.trocas.map(function (t) { return hm(t.em) + ' ' + t.de + ' → ' + t.para + (t.motivo ? ' (' + t.motivo + ')' : ''); }).join('\n')) + '</p></details>' : '') +
      '<div class="btns"><button class="btn sm pri" data-act="vtr-empenhar" data-id="' + v.id + '">Empenhar</button>' +
      (v.status !== 'disponivel' ? '<button class="btn sm" data-act="st" data-st="disponivel" data-id="' + v.id + '">Disponível</button>' : '') +
      '<button class="btn sm" data-act="st-obs" data-st="deleg" data-id="' + v.id + '">Delegacia</button><button class="btn sm" data-act="st-obs" data-st="qcl" data-id="' + v.id + '">QCL</button><button class="btn sm" data-act="st-obs" data-st="outro" data-id="' + v.id + '">Outro…</button>' +
      '<button class="btn sm" data-act="trocar" data-id="' + v.id + '">Troca</button><button class="btn sm ghost dir" data-act="vtr-edit" data-id="' + v.id + '">Editar</button></div></div></details>';
  }

  /* ---------- Ocorrências ---------- */
  function cvPainel(lista) {
    var cv = lista.filter(A.isCV), cnt = function (k) { return cv.filter(function (o) { return A.indDe(o) === k; }).length; }, sel = U.cvSel;
    var porCia = {}; cv.forEach(function (o) { var k = A.ocCia(o); porCia[k] = (porCia[k] || 0) + 1; });
    return '<section class="cvp"><div class="cvp-tot"><b>' + cv.length + '</b><span>Crimes violentos e furtos de veículos</span><small>' + Object.keys(porCia).sort(A.natSort).map(function (k) { return ciaLbl(k) + ': ' + porCia[k]; }).join(' · ') + '</small></div>' +
      '<div class="cvp-g">' + A.IND.map(function (k) { return '<button data-cvsel="' + k + '" aria-pressed="' + (sel === k) + '"><b>' + cnt(k) + '</b><span>' + (k === 'Furto de veículo' ? 'Furto de veículos' : k) + '</span></button>'; }).join('') + '</div>' +
      (sel ? '<div class="cvp-nat">Entram em ' + esc(sel) + ': ' + A.NATUREZAS[sel].join(', ') + '.</div><div class="cvp-l">' + (cv.filter(function (o) { return A.indDe(o) === sel; }).map(function (o) { return '<button class="cvp-oi" data-act="ir-oc" data-id="' + o.id + '"><b>#' + o.seq + ' ' + hm(o.fato || o.acion) + ' · ' + esc(o.natureza) + '</b><small>' + esc([ciaLbl(A.ocCia(o)), o.reds ? 'REDS ' + o.reds : '', o.local].filter(Boolean).join(' · ')) + (o.classOk ? '' : ' · classificação não conferida') + (o.repassado ? '' : ' · não repassada') + '</small></button>'; }).join('') || '<p class="hint">Nenhuma.</p>') + '</div>' : '') +
      '<p class="hint">O indicador sai da natureza; confira e corrija em Editar.</p></section>';
  }
  function renderOc() {
    var os = A.oList(), h = cvPainel(os);
    h += '<div class="barra"><button class="btn pri" data-act="oc-nova">+ Ocorrência</button><button class="btn" data-act="falar">🎤 Falar ocorrência</button></div>';
    if (!os.length) return h + '<div class="vazio"><h3>Nenhuma ocorrência</h3><p>Registre natureza, local e acionamento. Com o endereço, a coordenada ou a sua localização, o painel indica Cia, setor, subsetor, a BSC mais próxima e as viaturas do setor.</p></div>';
    var ab = os.filter(function (o) { return o.status !== 'encerrada'; }), en = os.filter(function (o) { return o.status === 'encerrada'; });
    var grupos = function (l) { var by = {}; l.forEach(function (o) { var k = A.ocCia(o); (by[k] = by[k] || []).push(o); }); return Object.keys(by).sort(A.natSort).map(function (k) { var m = A.mediaResp(by[k]); return '<details class="grupo" open><summary><h3>' + ciaLbl(k) + '</h3><span class="nums"><span>Ocorrências <b>' + by[k].length + '</b></span><span>Resposta média <b>' + (m == null ? '—' : m + ' min') + '</b></span></span></summary><div class="grade">' + by[k].map(oCard).join('') + '</div></details>'; }).join(''); };
    h += '<div class="sec-h"><h2>Em andamento</h2><span>' + ab.length + '</span></div>' + (ab.length ? grupos(ab) : '<p class="hint">Nenhuma em andamento.</p>');
    if (en.length) h += '<div class="sec-h"><h2>Encerradas</h2><span>' + en.length + '</span></div>' + grupos(en);
    return h;
  }
  function oCard(o) {
    var fim = o.status === 'encerrada';
    return '<article class="card oc' + (fim ? ' fechada' : '') + '" id="oc-' + o.id + '"><div class="card-h"><div><span class="oc-n">#' + o.seq + '</span>' + (o.prioridade === 'Urgente' ? ' <span class="pill busy">Urgente</span>' : '') + '<h3>' + esc(o.natureza) + (A.isCV(o) ? ' <span class="ind">' + esc(A.indDe(o)) + '</span>' : '') + '</h3>' +
      '<div class="sub">' + esc(o.local || 'Local não informado') + (o.setor ? ' · ' + esc(o.setor) : '') + (o.sub ? ' · subsetor ' + esc(o.sub) : '') + '</div></div><span class="pill ' + (fim ? 'neutral' : 'busy') + '">' + (fim ? 'Encerrada' : 'Em andamento') + '</span></div>' +
      '<div class="tempos"><div><small>Acionamento</small>' + hm(o.acion) + '</div><div><small>Empenho</small>' + hm(o.empenho) + '</div><div><small>Chegada</small>' + hm(o.chegada) + '</div><div><small>Encerram.</small>' + hm(o.encerr) + '</div></div>' +
      (o.chegada && o.acion ? '<div class="kv"><span>Resposta ' + dur(o.acion, o.chegada) + '</span>' + (fim ? '<span>Duração ' + dur(o.acion, o.encerr) + '</span>' : '') + '</div>' : '') +
      '<div class="vlist">' + ((o.vtrs || []).map(function (x) { return '<span class="vchip' + (x.lib ? ' off' : '') + '"><b>' + esc(x.pref) + '</b> ' + hm(x.emp) + (x.lib ? '–' + hm(x.lib) : '') + (!x.lib && !fim ? ' <button class="btn xs ghost" data-act="liberar" data-oc="' + o.id + '" data-id="' + x.id + '">liberar</button>' : '') + '</span>'; }).join('') || '<span class="hint">Nenhuma viatura empenhada</span>') + '</div>' +
      (o.reds ? '<div class="kv"><span>REDS ' + esc(o.reds) + '</span></div>' : '') + (o.obs ? '<p class="sub">' + esc(o.obs) + '</p>' : '') + (o.resultado ? '<div class="kv"><span>Resultado: ' + esc(o.resultado) + '</span></div>' : '') +
      (A.isCV(o) ? '<div class="occv"><label><input type="checkbox" data-ocf="classOk" data-id="' + o.id + '"' + (o.classOk ? ' checked' : '') + '> Classificação conferida</label><label><input type="checkbox" data-ocf="repassado" data-id="' + o.id + '"' + (o.repassado ? ' checked' : '') + '> Repassado (release no grupo)</label></div>' : '') +
      '<div class="btns">' + (!fim && !o.chegada ? '<button class="btn sm" data-act="chegada" data-id="' + o.id + '">Chegou ao local</button>' : '') + (!fim ? '<button class="btn sm" data-act="oc-addvtr" data-id="' + o.id + '">+ Viatura</button><button class="btn sm pri" data-act="oc-encerrar" data-id="' + o.id + '">Encerrar</button>' : '') +
      '<button class="btn sm" data-act="oc-release" data-id="' + o.id + '">Release</button>' + (o.lat != null ? '<a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + o.lat + ',' + o.lng + '">Mapa</a>' : '') + '<button class="btn sm ghost dir" data-act="oc-edit" data-id="' + o.id + '">Editar</button></div></article>';
  }

  /* ---------- Anúncio ---------- */
  function renderAn() {
    var ds = A.anDias(); if (!ds.length) return vazioEscala();
    var date = A.diaAnuncio(), ag = U.anEscopo === 'agora', D = A.anData(date, U.anEscopo), c = D.total;
    var h = '<div class="chips">' + ds.map(function (x) { return '<button class="chip" data-andia="' + x + '" aria-pressed="' + (x === date) + '">' + dBR(x) + '</button>'; }).join('') + '<span class="esp"></span><button class="chip" data-anesc="agora" aria-pressed="' + ag + '">Previstos agora</button><button class="chip" data-anesc="dia" aria-pressed="' + !ag + '">Todo o dia</button></div>';
    h += '<div class="tiles">' + tile(ag ? 'Previstos ' + hm(Date.now()) : 'Escalados', c.total) + tile('Presentes', c.presente, 'ok') + tile('Ausentes', c.ausente, 'busy') + tile('Atrasados', c.atrasado, 'meal') + tile('Dispensados', c.dispensado) + tile('Licenciados', c.licenciado, c.licenciado ? 'busy' : '') + tile('A conferir', c.nc) + '</div>';
    var lic = Object.values(S.efetivo).filter(function (e) { return e.data === date && e.sit === 'licenciado'; });
    if (lic.length) h += '<section class="lic"><h4>Licenciados (' + lic.length + ')</h4>' + lic.map(function (e) { var tel = ((S.pessoal[e.numero] || {}).tel || '').replace(/\D/g, ''); var ti = tel ? (tel.length <= 11 ? '55' + tel : tel) : '';
      return '<div class="lic-i"><span><b>' + esc(e.posto) + '</b> ' + A.nomeHtml(e) + '<small>' + ciaLbl(e.cia) + (e.licDias ? ' · ' + e.licDias + ' dia(s)' : '') + (e.obs ? ' · ' + esc(e.obs) : '') + '</small></span><span class="acoes-i">' + (ti ? '<a class="btn xs wa" target="_blank" rel="noopener" href="https://wa.me/' + ti + '">WhatsApp</a><a class="btn xs" href="tel:+' + ti + '">Ligar</a>' : '') + '<button class="btn xs ghost" data-act="mil-ed" data-id="' + e.id + '">' + (ti ? 'Editar' : 'Dias / telefone') + '</button></span></div>'; }).join('') + '</section>';
    h += '<div class="barra"><button class="btn pri" data-act="copiar-an">Copiar anúncio</button><a class="btn" target="_blank" rel="noopener" href="' + waLink(R.anuncio(date, U.anEscopo)) + '">Enviar no WhatsApp</a><button class="btn" data-act="whats">Atualizar pela mensagem do WhatsApp</button><button class="btn" data-act="mil-novo">+ Militar</button></div>';
    if (ag) h += '<p class="hint">"Previstos agora" = quem está entre a chamada e o fim do turno. Os números mudam sozinhos.</p>';
    if (!D.cias.length) h += '<p class="hint">' + (ag ? 'Ninguém previsto neste momento.' : 'Ninguém nesta data.') + '</p>';
    D.cias.forEach(function (g) {
      var c2 = g.c;
      h += '<details class="grupo" open><summary><h3>' + ciaLbl(g.cia) + '</h3><span class="nums"><span>' + (ag ? 'Previstos' : 'Escalados') + ' <b>' + c2.total + '</b></span><span>Pres. <b>' + c2.presente + '</b></span><span>Aus. <b>' + c2.ausente + '</b></span><span>Atras. <b>' + c2.atrasado + '</b></span><span>Lic. <b>' + c2.licenciado + '</b></span><span>A conferir <b>' + c2.nc + '</b></span></span></summary>' +
        (c2.nc ? '<div class="barra"><button class="btn sm" data-act="todos-pres" data-cia="' + esc(g.cia) + '">Marcar os ' + c2.nc + ' não conferidos como presentes</button></div>' : '');
      var rows = g.people.map(function (e) { var x = (e.escalas || []).slice().sort(function (a, b) { return a.apr - b.apr; })[0] || {}; return { e: e, x: x }; }).sort(function (a, b) { return (a.x.apr || 0) - (b.x.apr || 0) || A.natSort(a.x.recurso || '', b.x.recurso || '') || A.natSort(a.e.nome, b.e.nome); });
      var prev = null;
      rows.forEach(function (r) { var k = (r.x.apr || '') + '|' + (r.x.recurso || ''); if (k !== prev) { if (prev !== null) h += '</div>'; h += '<div class="an-g"><div class="an-gh"><b>' + hm(r.x.apr) + '</b> ' + esc(r.x.recurso || r.x.equipe || '') + '</div>'; prev = k; } h += pessoa(r.e, r.x); });
      if (prev !== null) h += '</div>';
      h += '</details>';
    });
    return h;
  }
  function pessoa(e, x) {
    var s = SIT[e.sit], pend = !e.sit && x.apr && Date.now() > x.apr;
    return '<div class="pes"><div class="pes-n"><b class="posto">' + esc(e.posto) + '</b> ' + A.nomeHtml(e) + '<small>' + (e.numero ? 'PM ' + esc(e.numero) : '') + (x.funcao ? ' · ' + esc(x.funcao) : '') + (pend ? ' · <span class="pend">chamada passou</span>' : '') + (e.obs ? ' · ' + esc(e.obs) : '') + (e.sit === 'atrasado' && e.chegada ? ' · chegou ' + hm(e.chegada) : '') + '</small></div>' +
      '<div class="seg">' + Object.keys(SIT).map(function (k) { return '<button class="' + SIT[k].c + '" data-act="sit" data-id="' + e.id + '" data-sit="' + k + '" aria-pressed="' + (e.sit === k) + '">' + SIT[k].l + '</button>'; }).join('') + '<button data-act="mil-ed" data-id="' + e.id + '" title="Observação, nome de guerra, telefone">✎</button></div></div>';
  }

  /* ---------- Chamadas ---------- */
  function renderCh() {
    var ds = A.anDias(); if (!ds.length) return vazioEscala();
    var date = A.diaAnuncio(), L = A.chamadasDia(date), n = Date.now();
    var perm = 'Notification' in window ? Notification.permission : 'denied';
    var h = '<div class="chips">' + ds.map(function (x) { return '<button class="chip" data-andia="' + x + '" aria-pressed="' + (x === date) + '">' + dBR(x) + '</button>'; }).join('') + '<span class="esp"></span><button class="btn sm" data-act="notif">' + (perm === 'granted' ? '🔔 Alertas ativos' : '🔔 Ativar alertas') + '</button></div>';
    var prox = L.find(function (g) { return g.ch > n; });
    if (prox) { var gs = L.filter(function (g) { return g.ch === prox.ch; }), m = Math.round((prox.ch - n) / 60000); h += '<div class="destaque"><small>Próxima chamada · em ' + (m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + pad(m % 60)) + '</small><b>' + hm(prox.ch) + '</b><span>' + gs.map(function (g) { return ciaLbl(g.cia) + ': ' + g.c.total; }).join(' · ') + ' militar(es)</span></div>'; }
    L.forEach(function (g) {
      var m = Math.round((g.ch - n) / 60000), st = m > (S.cfg.avisoMin || 15) ? ['neutral', 'em ' + (m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + pad(m % 60))] : m > 0 ? ['meal', 'em ' + m + ' min — ir acompanhar'] : m > -30 ? ['busy', m === 0 ? 'agora' : 'há ' + (-m) + ' min'] : ['neutral', 'realizada'];
      h += '<details class="grupo"' + (m > -30 ? ' open' : '') + '><summary><h3>' + hm(g.ch) + ' · ' + ciaLbl(g.cia) + '</h3><span class="nums"><span class="pill ' + st[0] + '">' + st[1] + '</span><span>Previstos <b>' + g.c.total + '</b></span><span>Presentes <b>' + g.c.presente + '</b></span><span>Ausentes <b>' + g.c.ausente + '</b></span><span>A conferir <b>' + g.c.nc + '</b></span></span></summary>' +
        '<p class="hint">Turno ' + esc(Array.from(g.turnos).join(', ')) + ' · ' + esc(Array.from(g.rec).sort(A.natSort).join(', ')) + '</p>' +
        (g.c.nc ? '<div class="barra"><button class="btn sm" data-act="ch-pres" data-cia="' + esc(g.cia) + '" data-ch="' + g.ch + '">Marcar os ' + g.c.nc + ' não conferidos como presentes</button></div>' : '') +
        g.rows.sort(function (a, b) { return A.natSort(a.x.recurso || '', b.x.recurso || ''); }).map(function (r) { return pessoa(r.e, r.x); }).join('') + '</details>';
    });
    return h + '<p class="hint">Com o painel aberto, ele avisa ' + (S.cfg.avisoMin || 15) + ' minutos antes de cada chamada e de cada entrada e saída de recurso (faixa amarela, som e alerta do celular, se ativado). Instale o site na tela inicial e mantenha a tela ligada durante o turno para receber os avisos.</p>';
  }

  /* ---------- Mapa ---------- */
  function renderMapa() {
    var vs = Object.values(S.viaturas).filter(function (v) { var e = A.eff(v); return e !== 'encerrado' && e !== 'aguardando'; }), cont = {};
    vs.forEach(function (v) { (v.setores || []).forEach(function (c) { cont[c] = (cont[c] || 0) + 1; }); });
    var pins = Object.values(S.ocorrencias).filter(function (o) { return o.lat != null && o.status !== 'encerrada'; }).map(function (o) { return { lat: o.lat, lng: o.lng, id: o.id, cls: A.isCV(o) ? 'cv' : '', t: '#' + o.seq + ' ' + o.natureza }; });
    if (U.pinTeste) pins.push({ lat: U.pinTeste.lat, lng: U.pinTeste.lng, cls: 'teste', t: 'Local consultado' });
    var h = '<div class="card"><div class="sec-h"><h2>Área do 34º BPM</h2><span>4 Cias · 16 setores · 30 subsetores · 15 BSC</span></div>';
    h += '<div class="mp-leg">' + CIAS.map(function (k) { return '<span><i style="background:' + GEO.CIA_COR[k] + '"></i>' + k + 'ª Cia</span>'; }).join('') + '<span><i class="bsc"></i>BSC</span><span><i class="pin"></i>Ocorrência aberta</span></div>';
    h += '<div id="mp">' + GEO.svg({ sel: U.selSetor, contagem: cont, pins: pins, subs: U.mpSubs }) + '</div>';
    h += '<p class="hint">Número no setor = código · viaturas em serviço ligadas ao setor. Toque num setor para ver bairros, subsetores, BSC e viaturas. <label class="chk"><input type="checkbox" data-act="mp-subs"' + (U.mpSubs ? ' checked' : '') + '> mostrar subsetores</label></p><div id="mp-info">' + (U.selSetor ? setorInfo(U.selSetor) : '') + '</div></div>';
    h += '<div class="card"><h3>Consultar local</h3><div class="linha"><input id="mp-q" placeholder="Coordenadas, link do Google Maps ou bairro" autocomplete="off"><button class="btn" data-act="mp-gps">📍 Minha localização</button></div><div id="mp-res"></div><p class="hint">Fora da área do 34º, o painel indica o batalhão vizinho pela divisão da RMBH (aproximada).</p></div>';
    return h;
  }
  function setorInfo(cod) {
    var s = GEO.setorPorCod(cod); if (!s) return '';
    var subs = T.subs.filter(function (x) { var m = x.cod.split('.'); var st = T.setores.filter(function (y) { return y.cia === m[1]; }).sort(function (a, b) { return +a.cod.split('.')[1] - +b.cod.split('.')[1]; })[+m[2] - 1]; return st && st.cod === cod; });
    var vs = A.vList().filter(function (v) { return (v.setores || []).indexOf(cod) >= 0 && A.eff(v) !== 'encerrado'; });
    var bsc = T.bsc.filter(function (b) { var l = GEO.localizar(b.lat, b.lng); return l.setor && l.setor.cod === cod; });
    return '<div class="card inner"><div class="card-h"><div><h3>' + esc(s.nome) + ' <small>' + s.cod + '</small></h3><div class="sub">' + ciaLbl(s.cia) + (T.ciasInfo[s.cia] ? ' · ' + esc(T.ciasInfo[s.cia].tel) : '') + '</div></div></div>' +
      '<div class="kv"><span>Bairros: ' + esc(s.bairros.join(', ')) + '</span></div>' + (subs.length ? '<div class="kv"><span>Subsetores: ' + esc(subs.map(function (x) { return x.cod.split('.').slice(-2).join('.') + ' ' + x.nome; }).join(' · ')) + '</span></div>' : '') +
      (bsc.length ? '<div class="kv"><span>BSC: ' + esc(bsc.map(function (b) { return b.nome + ' (' + b.end + ')'; }).join('; ')) + '</span></div>' : '') +
      '<div class="vlist">' + (vs.length ? vs.map(function (v) { return '<button class="vchip" data-act="vtr-ver" data-id="' + v.id + '"><b>' + esc(v.prefixo) + '</b> ' + pill(A.eff(v)) + '</button>'; }).join('') : '<span class="hint">Nenhuma viatura do turno ligada a este setor.</span>') + '</div></div>';
  }
  /* sugestão de local para ocorrência ou consulta */
  function sugestao(txt, opt) {
    opt = opt || {}; txt = String(txt || '').trim(); if (!txt && !opt.ponto) return '';
    var c = opt.ponto || GEO.parseCoord(txt), alvo = [], linha = '';
    if (c) {
      var L = GEO.localizar(c.lat, c.lng);
      if (!L.setor) return '<div class="sug none">' + (L.fora ? 'Fora da área do 34º BPM: provável <b>' + esc(L.fora.nome) + '</b> (' + esc(L.fora.rpm) + ', divisão aproximada).' : 'Ponto fora da área do 34º BPM e da RMBH mapeada.') + '</div>';
      alvo = [L.setor]; linha = (L.aprox ? 'Fora dos limites desenhados (a ' + L.dist + ' m): setor mais próximo. ' : '') + (L.sub ? 'Subsetor ' + esc(L.sub.cod.split('.').slice(-2).join('.') + ' ' + L.sub.nome) + '. ' : '') + (L.bsc ? 'BSC mais próxima: ' + esc(L.bsc.b.nome) + ' (' + GEO.fmtDist(L.bsc.d) + ').' : '');
      if (opt.res) opt.res(L);
    } else {
      var b = GEO.acharBairro(txt); if (!b) return '<div class="sug none">Setor não identificado pelo texto. Informe o bairro, cole a coordenada/link do Google Maps ou use 📍.</div>';
      alvo = b.setores; linha = 'Pelo bairro ' + esc(b.nome) + (alvo.length > 1 ? ' (aparece em ' + alvo.length + ' setores: confirme a rua ou use a coordenada)' : ' — confira se o endereço é de divisa.');
      if (opt.res) opt.res({ setor: alvo.length === 1 ? alvo[0] : null, porBairro: true });
    }
    return alvo.map(function (s, i) {
      var vs = A.vList().filter(function (v) { return (v.setores || []).indexOf(s.cod) >= 0 && A.eff(v) !== 'encerrado' && A.eff(v) !== 'aguardando'; }), disp = vs.filter(function (v) { return A.eff(v) === 'disponivel'; });
      var daCia = disp.length ? [] : A.vList().filter(function (v) { return v.cia === s.cia && A.eff(v) === 'disponivel' && vs.indexOf(v) < 0; });
      var chip = function (v) { return '<span class="vchip"><b>' + esc(v.prefixo) + '</b> ' + pill(A.eff(v)) + (opt.marcar && A.eff(v) === 'disponivel' ? ' <button class="btn xs" type="button" data-marcar="' + v.id + '">marcar</button>' : '') + '</span>'; };
      return '<div class="sug' + (i ? ' alt' : '') + '"><b>' + (i ? 'Também possível: ' : 'Setor: ') + esc(s.nome) + ' (' + s.cod + ') · ' + ciaLbl(s.cia) + '</b>' + (i ? '' : '<div class="sub">' + linha + '</div>') +
        '<div class="vlist">' + (vs.length ? vs.map(chip).join('') : '<span class="hint">Nenhuma viatura do turno ligada a este setor.</span>') + '</div>' +
        (daCia.length ? '<div class="aviso">Nenhuma disponível no setor. Disponíveis na ' + ciaLbl(s.cia) + ':</div><div class="vlist">' + daCia.map(chip).join('') + '</div>' : '') + '</div>';
    }).join('');
  }
  UI.sugestao = sugestao;

  /* ---------- Releases ---------- */
  function renderRel() {
    var c = S.rel.cpu = S.rel.cpu || {}, os = Object.values(S.ocorrencias);
    var fi = function (p, l, ph, tipo) { return '<div class="f"><label>' + l + '</label><input type="' + (tipo || 'text') + '" data-r="' + p + '" value="' + esc(R.getP(S.rel, p) || '') + '" placeholder="' + esc(ph || '') + '"></div>'; };
    var ta = function (p, l, ph) { return '<div class="f"><label>' + l + '</label><textarea data-r="' + p + '" placeholder="' + esc(ph || '') + '">' + esc(R.getP(S.rel, p) || '') + '</textarea></div>'; };
    var se = function (p, l, ops) { return '<div class="f"><label>' + l + '</label><select data-r="' + p + '"><option value="">—</option>' + ops.map(function (o) { return '<option' + (o === R.getP(S.rel, p) ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>'; };
    var ng = function (t, k, base) { return '<h4>' + t + '</h4><div class="ngrid">' + CIAS.map(function (x) { return '<div class="f"><label>' + x + 'ª Cia</label><input type="number" min="0" inputmode="numeric" data-r="cpu.' + base + '.' + k + '.' + x + '" value="' + esc(R.getP(S.rel, 'cpu.' + base + '.' + k + '.' + x) || '') + '"></div>'; }).join('') + '</div>'; };
    var saida = function (k, f) { return '<pre class="saida" id="rel-' + k + '">' + esc(f()) + '</pre><div class="acoes l"><button class="btn sm pri" data-act="rel-copiar" data-k="' + k + '">Copiar</button><a class="btn sm" target="_blank" rel="noopener" data-wa="' + k + '" href="' + waLink(f()) + '">WhatsApp</a></div>'; };
    var cnt = function (x, k) { return os.filter(function (o) { return A.ocCia(o) === x && A.indDe(o) === k; }).length; };
    var h = '<p class="hint">Modelos do 34º BPM. Campos vazios saem com o texto padrão. Para releases com arte e vídeo, use o <a href="../releases/" target="_blank" rel="noopener">Gerador de Releases</a>.</p>';
    h += '<details class="grupo" open><summary><h3>Release do turno de CPU</h3></summary><div class="fg">' + se('cpu.turno', 'CPU (turno)', ['1', '2', '3']) + se('cpu.saud', 'Saudação', ['bom dia', 'boa tarde', 'boa noite']) + fi('cpu.nomes', 'Quem passa o serviço (assina)', 'Ex.: 1º Ten Fulano e Asp Ciclano') + fi('cpu.repassado', 'Quem assume', 'Ex.: Sr. 1º Ten Beltrano') + '</div>' +
      '<h4>CV e destaques</h4><p class="hint">Lançado em Ocorrências: ' + CIAS.map(function (x) { return x + 'ª Cia — MV ' + cnt(x, 'MV') + ', CVPe ' + cnt(x, 'CVPe') + ', CVPa ' + cnt(x, 'CVPa'); }).join(' · ') + '. Síntese: NATUREZA. Local. Horário. Dinâmica. Resultado. REDS.</p>' +
      '<div class="fg">' + CIAS.map(function (x) { return '<div class="f"><label>⚠️ ' + x + 'ª Cia</label><textarea data-r="cpu.cv.' + x + '" placeholder="Sem registro.">' + esc(R.getP(S.rel, 'cpu.cv.' + x) || '') + '</textarea><button class="btn xs" data-act="rel-cv" data-k="' + x + '">Trazer ocorrências da ' + x + 'ª Cia</button><input data-r="cpu.obsCia.' + x + '" value="' + esc(R.getP(S.rel, 'cpu.obsCia.' + x) || '') + '" placeholder="Obs. da ' + x + 'ª Cia (opcional)"></div>'; }).join('') + '</div>' +
      ng('Soma diária — vítimas de MV', 'mv', 'dia') + ng('Soma diária — vítimas de CVPe', 'cvpe', 'dia') + ng('Soma diária — vítimas de CVPa', 'cvpa', 'dia') + ng('Soma diária — registros pretéritos', 'pret', 'dia') +
      '<h4>Acumulado do mês</h4><div class="f"><label>Release do CPU anterior (cole o texto)</label><textarea id="rel-ant" placeholder="Cole aqui o release que o CPU anterior mandou"></textarea><button class="btn sm" data-act="rel-ant">Lançar acumulado do release colado</button></div>' +
      '<div class="fg">' + fi('cpu.mes', 'Mês', 'Ex.: DEZEMBRO') + '<div class="f"><label class="chk"><input type="checkbox" data-r="cpu.somarDia"' + (c.somarDia !== false ? ' checked' : '') + '> Somar a soma diária ao acumulado</label></div></div>' +
      R.AC_CAT.map(function (p) { return ng(p[1].replace('VÍTIMAS DE ', 'Acumulado anterior — '), p[0], 'ac') + '<div class="ngrid"><div class="f"><label>Total anterior</label><input type="number" min="0" data-r="cpu.acTot.' + p[0] + '" value="' + esc(R.getP(S.rel, 'cpu.acTot.' + p[0]) == null ? '' : R.getP(S.rel, 'cpu.acTot.' + p[0])) + '" placeholder="soma"></div></div>'; }).join('') +
      '<div class="fg">' + ta('cpu.rh', 'R.H.', 'Sem alterações. (licenciados do Anúncio entram sozinhos)') + ta('cpu.deleg', 'VP em delegacia', 'Vazio = viaturas marcadas como Delegacia') + ta('cpu.tco', 'TCO', 'Sem registro.') + ta('cpu.escolta', 'Escolta', 'Vazio = recursos marcados DEPLAN') + ta('cpu.mil', 'Ocorrência envolvendo militar/autoridade', 'Não houve.') + '</div>' + saida('cpu', R.releaseCPU) + '</div></details>';
    h += '<details class="grupo"><summary><h3>Assunção do serviço de CPU</h3></summary><div class="fg">' + se('ass.turno', 'CPU (turno)', ['1', '2', '3']) + fi('ass.unid', 'Unidade', '34º BPM') + fi('ass.ini', 'Início', '', 'time') + fi('ass.fim', 'Término', '', 'time') + ta('ass.mil', 'Militares (um por linha)', 'Ten Fulano (21ª Cia PM)') + '</div><button class="btn sm" data-act="ass-escala">Trazer recurso CPU da escala</button>' + saida('ass', R.assuncaoCPU) + '</div></details>';
    h += '<details class="grupo"><summary><h3>Anúncio – DEPLAN IV</h3></summary><div class="fg">' + fi('dp.oc', 'Ocorrências', 'Sem alteração') + fi('dp.cond', 'Conduzidos', '00') + se('dp.limp', 'Organização/limpeza', ['Limpo', 'Parcialmente limpo', 'Necessita limpeza']) + se('dp.estac', 'Estacionamento de viatura PM', ['OK', 'Com alteração']) + se('dp.livros', 'Livros durante o turno', ['Preenchido corretamente', 'Militares orientados a preencher']) + fi('dp.escolta', 'Escolta da', 'Ex.: 9ª Cia/34º BPM') + fi('dp.hora', 'Horário da verificação', '', 'time') + '</div>' + saida('dp', R.deplan) + '</div></details>';
    h += '<details class="grupo"' + (S.rel.oc && S.rel.oc.ocId ? ' open' : '') + '><summary><h3>Release de ocorrência</h3></summary><p class="hint">Em Ocorrências, o botão "Release" já preenche data, hora, local, REDS, histórico, equipe e militares.</p><div class="fg">' + fi('oc.data', 'Data', 'DD/MM/AAAA') + fi('oc.hora', 'Hora', 'HH:MM') + fi('oc.reds', 'REDS') + fi('oc.cia', 'Cia (número)', 'Ex.: 9') + fi('oc.local', 'Local', 'Rua, nº, bairro') + fi('oc.equipe', 'Equipe', 'Ex.: RP-37610') + fi('oc.acao', 'Ação do título', 'PRENDE INDIVÍDUO') + fi('oc.motivo', 'Motivo', 'COM MANDADO DE PRISÃO EM ABERTO') + ta('oc.mil', 'Militares (um por linha)', '') + ta('oc.hist', 'Histórico resumido', '') + ta('oc.aut', 'Autor(es): iniciais - idade (um por linha)', 'J.S.M. - 25') + '</div>' + saida('oc', R.releaseOcorrencia) + '</div></details>';
    return h;
  }
  var RTXT = { cpu: R.releaseCPU, ass: R.assuncaoCPU, dp: R.deplan, oc: R.releaseOcorrencia };
  function atualizarSaidas() { Object.keys(RTXT).forEach(function (k) { var el = $('#rel-' + k); if (el) el.textContent = RTXT[k](); var a = $('[data-wa="' + k + '"]'); if (a) a.href = waLink(RTXT[k]()); }); }

  /* ---------- Links ---------- */
  function renderLinks() {
    return '<p class="hint">Links do Linktree do 34º BPM. As planilhas abrem no Google, com o acesso da sua conta.</p>' + R.LINKS.map(function (g) { return '<section class="card"><h3>' + esc(g.g) + '</h3><div class="links">' + g.it.map(function (l) { return '<a class="lk" href="' + esc(l[2]) + '" target="_blank" rel="noopener"><span>' + l[0] + '</span><b>' + esc(l[1]) + '</b></a>'; }).join('') + '</div></section>'; }).join('') +
      '<section class="card"><h3>Telefones das Cias</h3><div class="links">' + CIAS.map(function (k) { var i = T.ciasInfo[k]; return '<a class="lk" href="tel:' + i.tel.replace(/\D/g, '') + '"><span>☎️</span><b>' + esc(i.nome) + ' · ' + esc(i.tel) + '</b><small>' + esc(i.end) + '</small></a>'; }).join('') + '</div></section>';
  }

  /* ---------- Encerrar / arquivo / ajustes ---------- */
  function renderArq() {
    var Tn = S.turno = S.turno || {};
    var h = '<section class="card"><h3>Dados do turno</h3><div class="fg"><div class="f"><label>Unidade / fração</label><input data-t="unidade" value="' + esc(Tn.unidade || '34º BPM') + '"></div><div class="f"><label>Responsável (posto e nome)</label><input data-t="resp" value="' + esc(Tn.resp || '') + '" placeholder="Ex.: Asp Fulano"></div>' +
      '<div class="f"><label>Início</label><input type="datetime-local" data-t="inicio" value="' + esc(A.toInput(Tn.inicio)) + '"></div><div class="f"><label>Fim</label><input type="datetime-local" data-t="fim" value="' + esc(A.toInput(Tn.fim)) + '"></div>' +
      '<div class="f full"><label>Alterações do turno</label><textarea data-t="alteracoes" rows="4">' + esc(Tn.alteracoes || '') + '</textarea></div></div></section>';
    h += '<section class="card"><h3>Relatório do turno</h3><div class="acoes l"><button class="btn pri" data-act="rel-turno-copiar">Copiar relatório</button><button class="btn" data-act="rel-turno-txt">Baixar .txt</button><button class="btn" data-act="rel-turno-imprimir">Imprimir / PDF</button><button class="btn" data-act="csv">Ocorrências em planilha (.csv)</button></div><pre class="saida alto">' + esc(R.relatorio()) + '</pre></section>';
    h += '<section class="card"><h3>Encerrar o turno</h3><p class="hint">Arquivar guarda uma cópia congelada do turno (relatório, linha do tempo e código de verificação SHA-256) neste aparelho. Depois, limpe o painel para o próximo turno. O acumulado do mês do release fica guardado.</p><div class="acoes l"><button class="btn pri" data-act="arquivar">Arquivar o turno</button><button class="btn perigo" data-act="limpar">Limpar o painel…</button></div></section>';
    var arq = S.arquivo || [];
    h += '<section class="card"><h3>Turnos arquivados (' + arq.length + ')</h3>' + (arq.length ? arq.map(function (r) { return '<div class="arq"><div><b>' + dBR(r.dataRef) + '</b><small>arquivado ' + dhm(r.criadoEm) + ' · ' + r.resumo.viaturas + ' viaturas · ' + r.resumo.ocorrencias + ' ocorrências · ' + r.resumo.militares + ' militares' + (r.hash ? ' · SHA-256 ' + r.hash.slice(0, 12) + '…' : '') + '</small></div><div class="acoes-i"><button class="btn xs" data-act="arq-ver" data-id="' + r.id + '">Ver</button><button class="btn xs" data-act="arq-txt" data-id="' + r.id + '">.txt</button><button class="btn xs ghost" data-act="arq-del" data-id="' + r.id + '">Excluir</button></div></div>'; }).join('') : '<p class="hint">Nenhum turno arquivado.</p>') + '</section>';
    h += '<section class="card"><h3>Ajustes</h3><div class="fg"><div class="f"><label>Avisar com antecedência (minutos)</label><input type="number" min="1" max="120" data-cfg="avisoMin" value="' + esc(S.cfg.avisoMin) + '"></div>' +
      '<div class="f"><label class="chk"><input type="checkbox" data-cfg="som"' + (S.cfg.som ? ' checked' : '') + '> Som nos avisos</label><label class="chk"><input type="checkbox" data-cfg="alertaVtr"' + (S.cfg.alertaVtr ? ' checked' : '') + '> Avisar entrada e saída de recursos</label></div></div>' +
      '<div class="acoes l"><button class="btn" data-act="notif">🔔 Ativar alertas do celular</button><button class="btn" data-act="exportar">Exportar backup (.json)</button><label class="btn">Restaurar backup<input type="file" accept=".json,application/json" data-act="importar-bk" hidden></label><button class="btn perigo" data-act="apagar-tudo">Apagar todos os dados…</button></div>' +
      '<p class="hint">Os dados ficam só neste navegador. O backup leva tudo para outro aparelho; não envie o arquivo a terceiros (tem nomes, números PM e telefones).</p></section>';
    return h;
  }

  /* ---------- render principal ---------- */
  var MAIN = { visao: renderVisao, vtr: renderVtr, oc: renderOc, an: renderAn, ch: renderCh, mapa: renderMapa, rel: renderRel, links: renderLinks, arq: renderArq };
  var rq = 0;
  UI.render = function () { if (rq) return; rq = requestAnimationFrame(function () { rq = 0; renderCab(); var ae = document.activeElement; if (ae && ae.closest && ae.closest('#main') && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && (U.tab === 'rel' || U.tab === 'arq')) { atualizarSaidas(); return; } $('#main').innerHTML = (MAIN[U.tab] || renderVisao)(); }); };
  UI.renderJa = function () { rq = 0; renderCab(); $('#main').innerHTML = (MAIN[U.tab] || renderVisao)(); };

  window.UI_PARTE2 = { abrir: abrir, fechar: fechar, copiar: copiar, sugestao: sugestao, setorInfo: setorInfo, atualizarSaidas: atualizarSaidas, RTXT: RTXT, vCard: vCard, waLink: waLink };
})();
