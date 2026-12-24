/* Gestão do Turno – 34º BPM. Painel do CPU/SUBCPU/Fiscal: escala, viaturas, ocorrências, anúncio, chamadas, mapa e releases.
   Os dados ficam só neste aparelho (localStorage). Backup e troca entre aparelhos por arquivo .json. */
(function () {
  'use strict';
  var T = window.TERR, GEO = window.GEO, ESC = window.ESCALA;
  var A = window.TURNO = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var esc = A.esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = A.pad = function (n) { return String(n).padStart(2, '0'); };
  var norm = A.norm = GEO.norm;
  var hm = A.hm = function (t) { if (!t) return '—'; var d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var dhm = A.dhm = function (t) { if (!t) return '—'; var d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + hm(t); };
  var isoDia = A.isoDia = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var dBR = A.dBR = function (iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  var dur = A.dur = function (a, b) { if (!a) return ''; var m = Math.max(0, Math.round(((b || Date.now()) - a) / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + pad(m % 60); };
  var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  var toInput = A.toInput = function (t) { if (!t) return ''; var d = new Date(t); return isoDia(t) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var fromInput = A.fromInput = function (s) { if (!s) return null; var t = new Date(s).getTime(); return isNaN(t) ? null : t; };
  var natSort = A.natSort = function (a, b) { return String(a).localeCompare(String(b), 'pt-BR', { numeric: true }); };
  var ciaNum = A.ciaNum = function (s) { var m = String(s || '').match(/(\d+)\s*[ªº°a]?\s*C(?:IA|ia)\b/) || String(s || '').match(/^\s*(\d{1,2})\s*$/); return m ? m[1] : ''; };
  var ciaLbl = A.ciaLbl = function (n) { return n ? n + 'ª Cia' : 'Sem Cia'; };
  A.toast = function (msg) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3600); };

  /* ---------------- armazenamento (só no aparelho) ---------------- */
  var LS = 'turno34-v1';
  var S = A.S = { viaturas: {}, ocorrencias: {}, efetivo: {}, pessoal: {}, turno: {}, rel: {}, cfg: { avisoMin: 15, som: true, alertaVtr: true }, arquivo: [] };
  try { var sv = JSON.parse(localStorage.getItem(LS) || 'null'); if (sv) Object.keys(S).forEach(function (k) { if (sv[k] != null) S[k] = sv[k]; }); } catch (e) {}
  S.cfg = Object.assign({ avisoMin: 15, som: true, alertaVtr: true }, S.cfg);
  var tSave = 0;
  A.salvar = function (ja) { clearTimeout(tSave); var go = function () { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { A.toast('Memória do navegador cheia: exporte um backup e encerre turnos antigos.'); } }; if (ja) go(); else tSave = setTimeout(go, 250); };
  var U = A.U = { tab: localStorage.getItem(LS + '-tab') || 'visao', filtro: 'todas', openV: new Set(), openP: new Set(), anDia: null, anEscopo: 'agora', cvSel: null, selSetor: null, chCia: '' };

  /* ---------------- viaturas ---------------- */
  var STATUS = A.STATUS = {
    disponivel: { l: 'Disponível', c: 'ok', o: 0 }, empenhada: { l: 'Empenhada', c: 'busy', o: 1 }, deleg: { l: 'Delegacia', c: 'deleg', o: 2 },
    qcl: { l: 'QCL', c: 'meal', o: 3 }, outro: { l: 'Outro', c: 'other', o: 4 }, aguardando: { l: 'Aguardando turno', c: 'neutral', o: 5 }, encerrado: { l: 'Turno encerrado', c: 'neutral', o: 6 }
  };
  var FLAGS = A.FLAGS = [['cpu', 'CPU'], ['subcpu', 'SUBCPU'], ['supervisao', 'SUPERVISÃO'], ['preventiva', 'PREVENTIVA'], ['atendimento', 'ATENDIMENTO'], ['gepar', 'GEPAR'], ['pop', 'POP'], ['tm', 'TM'], ['mp', 'MP'], ['escolar', 'ESCOLAR'], ['deplan', 'DEPLAN']];
  var eff = A.eff = function (v) { if (v.status === 'empenhada') return 'empenhada'; var n = Date.now(); if (v.entrada && n < v.entrada) return 'aguardando'; if (v.saida && n > v.saida) return 'encerrado'; return STATUS[v.status] ? v.status : 'outro'; };
  var prefNum = function (p) { var m = String(p || '').match(/\d{3,}/); return m ? +m[0] : Infinity; };
  var prefCmp = A.prefCmp = function (a, b) { var x = prefNum(a.prefixo), y = prefNum(b.prefixo); return (x === y ? 0 : x < y ? -1 : 1) || natSort(a.prefixo, b.prefixo); };
  var vList = A.vList = function () { return Object.values(S.viaturas).sort(function (a, b) { return STATUS[eff(a)].o - STATUS[eff(b)].o || (a.entrada || 0) - (b.entrada || 0) || prefCmp(a, b); }); };
  var vSetores = A.vSetores = function (v) { return (v.setores || []).map(GEO.setorPorCod).filter(Boolean); };
  var cmteDe = A.cmteDe = function (v) {
    var m = (v.militares || []).filter(function (x) { return x.nome || x.numero; }); if (!m.length) return null;
    return m.find(function (x) { return /cmte|comand/i.test(x.funcao || ''); }) || m.slice().sort(function (a, b) { return postoRank(b.posto) - postoRank(a.posto); })[0];
  };
  function postoRank(p) { var n = norm(p); if (/cel/.test(n)) return /ten/.test(n) ? 95 : 100; if (/maj/.test(n)) return 90; if (/cap/.test(n)) return 85; if (/sub ?ten|\bst\b/.test(n)) return 60; if (/ten/.test(n)) return /\b1\b/.test(n) ? 80 : 75; if (/asp/.test(n)) return 70; if (/sgt/.test(n)) return /\b1\b/.test(n) ? 55 : /\b2\b/.test(n) ? 50 : 45; if (/\bcb\b/.test(n)) return 30; if (/\bsd\b/.test(n)) return 20; return 0; }
  var POSTO_CURTO = { 'CEL': 'Cel', 'TEN CEL': 'Ten Cel', 'MAJ': 'Maj', 'CAP': 'Cap', '1 TEN': 'Ten', '2 TEN': 'Ten', 'ASP': 'Asp', 'SUB TEN': 'Subten', 'SUBTEN': 'Subten', '1 SGT': 'Sgt', '2 SGT': 'Sgt', '3 SGT': 'Sgt', 'CB': 'Cb', 'SD 1 CL': 'Sd', 'SD 2 CL': 'Sd', 'SD': 'Sd' };
  var guerraDe = A.guerraDe = function (m) { if (!m) return ''; var p = m.numero && S.pessoal[m.numero]; return (p && p.guerra) || m.guerra || ''; };
  var nomeCurto = A.nomeCurto = function (m) { if (!m) return ''; var g = guerraDe(m); var n = g ? g.toLowerCase().replace(/(^|\s)(\S)/g, function (q, a, b) { return a + b.toUpperCase(); }) : (m.nome || ''); return ((POSTO_CURTO[String(m.posto || '').toUpperCase()] || m.posto || '') + ' ' + n).trim(); };
  var milTxt = A.milTxt = function (m) { return [m.posto, m.numero ? 'PM ' + m.numero : '', m.nome].filter(Boolean).join(' '); };
  var nomeHtml = A.nomeHtml = function (m) {
    var nome = String(m.nome || ''), g = guerraDe(m); if (!g) return esc(nome);
    var gt = new Set(norm(g).split(' ')), hit = 0;
    var out = nome.split(/(\s+)/).map(function (w) { if (!w.trim()) return w; if (gt.has(norm(w))) { hit++; return '<b class="guerra">' + esc(w) + '</b>'; } return esc(w); }).join('');
    return hit ? out : esc(nome) + ' <b class="guerra">(' + esc(g) + ')</b>';
  };

  A.setStatus = function (vid, st, opt) {
    opt = opt || {}; var v = S.viaturas[vid]; if (!v) return; var t = opt.t || Date.now();
    if (v.status === 'empenhada' && v.ocId && v.ocId !== opt.oc) liberarDaOc(v.ocId, vid, t);
    v.status = st; v.statusObs = opt.obs || ''; v.statusDesde = t; v.ocId = st === 'empenhada' ? opt.oc || null : null;
    v.hist = (v.hist || []).concat([{ st: st, obs: opt.obs || '', oc: opt.oc || null, em: t }]).slice(-100);
    A.salvar(); A.render();
  };
  function liberarDaOc(ocId, vid, t) { var o = S.ocorrencias[ocId]; if (!o) return; (o.vtrs || []).forEach(function (x) { if (x.id === vid && !x.lib) x.lib = t; }); }
  A.empenhar = function (ocId, vids) {
    var o = S.ocorrencias[ocId], t = Date.now(); if (!o) return;
    vids.forEach(function (vid) {
      var v = S.viaturas[vid]; if (!v) return;
      if (v.status === 'empenhada' && v.ocId && v.ocId !== ocId) liberarDaOc(v.ocId, vid, t);
      v.status = 'empenhada'; v.statusObs = ''; v.statusDesde = t; v.ocId = ocId; v.hist = (v.hist || []).concat([{ st: 'empenhada', oc: ocId, em: t }]).slice(-100);
      if (!(o.vtrs || []).some(function (x) { return x.id === vid && !x.lib; })) (o.vtrs = o.vtrs || []).push({ id: vid, pref: v.prefixo, emp: t });
    });
    if (!o.empenho) o.empenho = t; if (!o.cia && vids[0] && S.viaturas[vids[0]]) o.cia = S.viaturas[vids[0]].cia || '';
    A.salvar(); A.render();
  };
  A.encerrarOc = function (ocId, dados) {
    var o = S.ocorrencias[ocId]; if (!o) return; var t = dados.encerr || Date.now();
    Object.assign(o, dados, { status: 'encerrada', encerr: t });
    (o.vtrs || []).forEach(function (x) { if (!x.lib) x.lib = t; var v = S.viaturas[x.id]; if (v && v.status === 'empenhada' && v.ocId === ocId) { v.status = 'disponivel'; v.statusDesde = t; v.ocId = null; v.hist = (v.hist || []).concat([{ st: 'disponivel', em: t }]); } });
    A.salvar(); A.render();
  };

  /* ---------------- crimes violentos ---------------- */
  var IND = A.IND = ['MV', 'CVPe', 'CVPa', 'Furto de veículo'];
  A.NATUREZAS = { MV: ['Homicídio', 'Feminicídio', 'Roubo seguido de morte', 'Lesão corporal fatal'], CVPe: ['Homicídio tentado', 'Feminicídio tentado', 'Tortura', 'Sequestro e cárcere privado'], CVPa: ['Roubo', 'Extorsão', 'Extorsão mediante sequestro'], 'Furto de veículo': ['Furto de veículo'] };
  var classificar = A.classificar = function (nat) {
    var n = ' ' + norm(nat) + ' ', has = function (s) { return n.indexOf(s) >= 0; }; if (!n.trim()) return '';
    var tent = has('tentad') || has('tentativa'), fatal = has('fatal') || has('seguido de morte') || has('seguida de morte') || has('latrocinio');
    if ((has('roubo') && fatal) || has('latrocinio')) return 'MV';
    if ((has('homicid') || has('feminicid')) && tent) return 'CVPe';
    if (has('homicid') || has('feminicid')) return 'MV';
    if ((has('lesao corporal') || has('tortura') || has('sequestro')) && fatal && !has('extorsao')) return 'MV';
    if (has('extorsao') || has(' roubo') || has('assalto')) return 'CVPa';
    if (has('tortura') || has('sequestro') || has('carcere privado')) return 'CVPe';
    if (has('furto') && (has('veiculo') || has('automovel') || has('motocicleta') || has('moto ') || has('carro'))) return 'Furto de veículo';
    return 'Outro';
  };
  var indDe = A.indDe = function (o) { return o.ind || classificar(o.natureza) || 'Outro'; };
  var isCV = A.isCV = function (o) { return IND.indexOf(indDe(o)) >= 0; };
  var ocCia = A.ocCia = function (o) { if (o.cia) return o.cia; var x = (o.vtrs || [])[0]; return x && S.viaturas[x.id] ? S.viaturas[x.id].cia || '' : ''; };
  var oList = A.oList = function () { return Object.values(S.ocorrencias).sort(function (a, b) { if ((a.status === 'encerrada') !== (b.status === 'encerrada')) return a.status === 'encerrada' ? 1 : -1; return (b.acion || 0) - (a.acion || 0); }); };
  var nextSeq = function () { return Object.values(S.ocorrencias).reduce(function (m, o) { return Math.max(m, o.seq || 0); }, 0) + 1; };
  var mediaResp = A.mediaResp = function (os) { var r = os.filter(function (o) { return o.chegada && o.acion; }).map(function (o) { return (o.chegada - o.acion) / 60000; }).filter(function (x) { return x >= 0; }); return r.length ? Math.round(r.reduce(function (a, b) { return a + b; }, 0) / r.length) : null; };

  /* ---------------- efetivo / anúncio ---------------- */
  var SIT = A.SIT = { presente: { l: 'Presente', c: 'ok' }, ausente: { l: 'Ausente', c: 'busy' }, atrasado: { l: 'Atrasado', c: 'meal' }, dispensado: { l: 'Dispensado', c: 'neutral' }, licenciado: { l: 'Licenciado', c: 'busy' } };
  var efId = function (date, m) { return date + '_' + (m.numero || 'n' + norm((m.posto || '') + ' ' + (m.nome || '')).replace(/ /g, '')); };
  var anDias = A.anDias = function () { return Array.from(new Set(Object.values(S.efetivo).map(function (e) { return e.data; }))).sort(); };
  var emServico = function (e, n) { return (e.escalas || []).some(function (x) { return x.apr && x.fim && n >= x.apr && n <= x.fim; }); };
  A.diaAnuncio = function () { var ds = anDias(); if (!ds.length) return null; if (U.anDia && ds.indexOf(U.anDia) >= 0) return U.anDia; var n = Date.now(); var vivo = ds.find(function (d) { return Object.values(S.efetivo).some(function (e) { return e.data === d && emServico(e, n); }); }); if (vivo) return vivo; var h = isoDia(); return ds.indexOf(h) >= 0 ? h : ds[ds.length - 1]; };
  var pendente = function (e) { if (e.sit) return false; var a = Math.min.apply(null, (e.escalas || []).map(function (x) { return x.apr || Infinity; })); return isFinite(a) && Date.now() > a; };
  A.anData = function (date, escopo) {
    var n = Date.now(), ppl = Object.values(S.efetivo).filter(function (e) { return e.data === date; });
    if (escopo === 'agora') ppl = ppl.filter(function (e) { return emServico(e, n); });
    var cnt = function (l) { var c = { total: l.length, nc: 0 }; Object.keys(SIT).forEach(function (k) { c[k] = 0; }); l.forEach(function (e) { if (SIT[e.sit]) c[e.sit]++; else c.nc++; }); return c; };
    var by = {}; ppl.forEach(function (e) { var c = e.cia || ''; (by[c] = by[c] || []).push(e); });
    return { total: cnt(ppl), cias: Object.keys(by).sort(natSort).map(function (c) { return { cia: c, people: by[c], c: cnt(by[c]) }; }) };
  };
  A.setSit = function (id, sit) { var e = S.efetivo[id]; if (!e) return; var t = Date.now(); var novo = e.sit === sit ? '' : sit; e.sit = novo; e.sitEm = novo ? t : null; if (novo === 'atrasado' && !e.chegada) e.chegada = t; if (novo !== 'atrasado') e.chegada = null; A.salvar(); A.render(); };

  /* ---------------- importar escala ---------------- */
  A.importarArquivos = async function (files) {
    var lidos = [];
    for (var i = 0; i < files.length; i++) {
      try { var R = await ESC.lerPdf(files[i]); R.arquivo = files[i].name; lidos.push(R); }
      catch (e) { A.toast('Não consegui ler ' + files[i].name + ': ' + (e.message || e)); }
    }
    if (lidos.length) A.UI.conferirEscala(lidos);
  };
  A.aplicarEscala = function (date, rows, selRec, selMil) {
    var t = Date.now(), nv = 0, ppl = {};
    rows.forEach(function (r, i) {
      var h = ESC.horarios(date, r.turno), cia = ciaNum(r.escala.cia) || ciaNum(r.escala.unidade) || '', key = date + '|' + r.key, vid = null;
      if (selRec.has(i)) {
        vid = 'esc-' + hash(key); var cur = S.viaturas[vid];
        var notas = [r.notasRecurso, r.notas].join(' ');
        var base = cur || { id: vid, status: 'disponivel', statusDesde: t, hist: [{ st: 'disponivel', obs: 'Importada da escala', em: t }], criadoEm: t, flags: ESC.marcas(r.recurso, notas, r.equipe, r.escala.nome) };
        var sets = GEO.setoresDoTexto([r.recurso, r.notasRecurso, r.equipe].join(' . ')).map(function (s) { return s.cod; });
        Object.assign(base, { prefixo: (cur && cur.prefixo) || r.recurso || r.equipe, equipe: r.recurso ? r.equipe : '', escala: r.escala.nome, cia: cia, entrada: h.entrada, saida: h.saida, apresentacao: h.apresentacao, militares: r.militares, notasRecurso: r.notasRecurso, notas: r.notas, origemKey: key });
        if (!base.setoresManual) base.setores = sets;
        S.viaturas[vid] = base; nv++;
      }
      r.militares.forEach(function (m, j) {
        if (!selMil.has(i + ':' + j)) return; var id = efId(date, m);
        var p = ppl[id] || S.efetivo[id] || { id: id, data: date, numero: m.numero, posto: m.posto, nome: m.nome, cia: cia, sit: '', obs: '', escalas: [] };
        p.posto = m.posto || p.posto; p.nome = m.nome || p.nome; p.cia = cia || p.cia;
        p.escalas = (p.escalas || []).filter(function (x) { return x.key !== key; }).concat([{ key: key, escala: r.escala.nome, equipe: r.equipe, recurso: r.recurso || r.equipe, funcao: m.funcao, apr: h.apresentacao, ini: h.entrada, fim: h.saida, vid: vid }]);
        ppl[id] = p;
      });
    });
    Object.keys(ppl).forEach(function (id) { S.efetivo[id] = ppl[id]; });
    U.anDia = date; A.salvar(true); A.render();
    return { v: nv, m: Object.keys(ppl).length };
  };
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  A.hash = hash;

  /* ---------------- avisos: chamadas e entrada/saída de recursos ---------------- */
  var avisados = new Set(); try { avisados = new Set(JSON.parse(localStorage.getItem(LS + '-avisos') || '[]')); } catch (e) {}
  var audioCtx = null;
  function bip() { if (!S.cfg.som) return; try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); var t = audioCtx.currentTime; [0, 0.35, 0.7].forEach(function (d) { var o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.25, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.25); o.connect(g); g.connect(audioCtx.destination); o.start(t + d); o.stop(t + d + 0.26); }); } catch (e) {} }
  function avisar(chave, titulo, msg) {
    if (avisados.has(chave)) return; avisados.add(chave); try { localStorage.setItem(LS + '-avisos', JSON.stringify(Array.from(avisados).slice(-300))); } catch (e) {}
    var el = $('#alerta'); if (el) { $('span', el).textContent = titulo + ' — ' + msg; el.hidden = false; }
    bip();
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        var nova = function () { try { new Notification(titulo, { body: msg, tag: chave }); } catch (e) {} };
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.showNotification(titulo, { body: msg, tag: chave, icon: 'icon-192.png' }); else nova(); }).catch(nova); else nova();
      }
    } catch (e) {}
  }
  A.chamadasDia = function (date) {
    var G = {};
    Object.values(S.efetivo).filter(function (e) { return e.data === date; }).forEach(function (e) {
      var vistos = new Set();
      (e.escalas || []).forEach(function (x) { if (!x.apr) return; var k = (e.cia || '') + '|' + x.apr; if (vistos.has(k)) return; vistos.add(k);
        var g = G[k] = G[k] || { cia: e.cia || '', ch: x.apr, rows: [], rec: new Set(), turnos: new Set() }; g.rows.push({ e: e, x: x }); if (x.recurso) g.rec.add(x.recurso); if (x.ini && x.fim) g.turnos.add(hm(x.ini) + '–' + hm(x.fim)); });
    });
    return Object.values(G).map(function (g) { var c = { total: g.rows.length, nc: 0 }; Object.keys(SIT).forEach(function (k) { c[k] = 0; }); g.rows.forEach(function (r) { if (SIT[r.e.sit]) c[r.e.sit]++; else c.nc++; }); g.c = c; return g; })
      .sort(function (a, b) { return a.ch - b.ch || natSort(a.cia, b.cia); });
  };
  function checarAvisos() {
    var n = Date.now(), lim = (S.cfg.avisoMin || 15) * 60000;
    var gs = {}; anDias().forEach(function (d) { A.chamadasDia(d).forEach(function (g) { var m = g.ch - n; if (m <= lim && m > -120000) (gs[g.ch] = gs[g.ch] || []).push(g); }); });
    Object.keys(gs).forEach(function (k) { var l = gs[k]; avisar('ch|' + k, 'Chamada das ' + hm(+k), 'em ' + Math.max(0, Math.round((+k - n) / 60000)) + ' min — ' + l.map(function (g) { return ciaLbl(g.cia) + ': ' + g.c.total + ' previstos'; }).join('; ')); });
    if (S.cfg.alertaVtr) {
      var ent = {}, sai = {};
      Object.values(S.viaturas).forEach(function (v) {
        if (v.entrada && v.entrada - n <= lim && v.entrada - n > -120000) (ent[v.entrada] = ent[v.entrada] || []).push(v.prefixo);
        if (v.saida && v.saida - n <= lim && v.saida - n > -120000) (sai[v.saida] = sai[v.saida] || []).push(v.prefixo);
      });
      Object.keys(ent).forEach(function (k) { avisar('ent|' + k, 'Entrada às ' + hm(+k), ent[k].length + ' recurso(s): ' + ent[k].slice(0, 8).join(', ') + (ent[k].length > 8 ? '…' : '')); });
      Object.keys(sai).forEach(function (k) { avisar('sai|' + k, 'Saída às ' + hm(+k), sai[k].length + ' recurso(s): ' + sai[k].slice(0, 8).join(', ') + (sai[k].length > 8 ? '…' : '') + '. Confira quem cobre a área.'); });
    }
  }
  setInterval(checarAvisos, 20000); setTimeout(checarAvisos, 4000);

  /* ---------------- encerramento ---------------- */
  A.sha256 = async function (txt) { try { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); } catch (e) { return ''; } };
  A.arquivar = async function (dataRef) {
    var criado = Date.now(), texto = window.REL.textoArquivo(dataRef, criado), h = await A.sha256(texto);
    var rec = { id: 'reg-' + criado.toString(36), dataRef: dataRef, criadoEm: criado, texto: texto, hash: h, resumo: { viaturas: Object.keys(S.viaturas).length, ocorrencias: Object.keys(S.ocorrencias).length, militares: Object.keys(S.efetivo).length } };
    S.arquivo = [rec].concat(S.arquivo || []).slice(0, 60); A.salvar(true); return rec;
  };
  A.limparTurno = function () { S.viaturas = {}; S.ocorrencias = {}; S.efetivo = {}; var T0 = S.turno || {}; S.turno = { unidade: T0.unidade || '', resp: T0.resp || '' }; S.rel = { cpu: { ac: (S.rel.cpu || {}).ac, acTot: (S.rel.cpu || {}).acTot, mes: (S.rel.cpu || {}).mes } }; avisados = new Set(); localStorage.removeItem(LS + '-avisos'); A.salvar(true); A.render(); };

  /* ---------------- backup ---------------- */
  A.baixar = function (nome, dados, tipo) { var blob = dados instanceof Blob ? dados : new Blob([dados], { type: tipo || 'application/octet-stream' }); var url = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000); };
  A.exportar = function () { var d = new Date(); A.baixar(isoDia() + ' ' + pad(d.getHours()) + 'h' + pad(d.getMinutes()) + ' - Backup Gestao do Turno.json', JSON.stringify({ app: 'gestao-turno-34bpm', formato: 1, em: Date.now(), dados: S }), 'application/json'); };
  A.importar = function (txt) { var p = JSON.parse(txt); if (!p || p.app !== 'gestao-turno-34bpm' || !p.dados) throw new Error('Este arquivo não é um backup da Gestão do Turno.'); Object.keys(S).forEach(function (k) { if (p.dados[k] != null) S[k] = p.dados[k]; }); A.salvar(true); A.render(); };

  A.render = function () { if (A.UI) A.UI.render(); };
  A.setTab = function (t) { U.tab = t; try { localStorage.setItem(LS + '-tab', t); } catch (e) {} A.render(); window.scrollTo(0, 0); };
})();
