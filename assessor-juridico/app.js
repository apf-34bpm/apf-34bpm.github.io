/* ASSESSOR JURÍDICO – 34º BPM · aplicação
   Depende de: ferramentas.js (F34), busca.js (BUSCA), prompt.js (ASSESSOR)
   e das funções de IA declaradas na página (pedirIA, lerJSON). */
(function () {
  'use strict';
  const A = window.ASSESSOR, B = window.BUSCA;
  const LSK = 'assessor34-', LS = { get: (k, d) => { try { const v = localStorage.getItem(LSK + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(LSK + k, JSON.stringify(v)); } catch (e) {} } };
  let BASE = null, NOV = null, DIAO = null, PAC = null, IDX = {}, MAPA = {}, ultimo = null, conversa = [], JUR = null;
  const autorTxt = { '': '', adolescente: 'O autor é adolescente (12 a 17 anos).', 'pm-servico': 'O autor é POLICIAL MILITAR DA ATIVA, EM SERVIÇO (ou atuando em razão da função).', 'pm-folga': 'O autor é POLICIAL MILITAR DA ATIVA, DE FOLGA (verificar as demais hipóteses do art. 9º, II, do CPM).' };
  let autor = '';

  /* ---------------- materiais ---------------- */
  function idb() { return new Promise((ok, no) => { const r = indexedDB.open('assessor34', 1); r.onupgradeneeded = () => r.result.createObjectStore('mat'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
  async function idbGet(k) { const db = await idb(); return new Promise((ok, no) => { const t = db.transaction('mat').objectStore('mat').get(k); t.onsuccess = () => ok(t.result); t.onerror = () => no(t.error); }); }
  async function idbSet(k, v) { const db = await idb(); return new Promise((ok, no) => { const t = db.transaction('mat', 'readwrite'); t.objectStore('mat').put(v, k); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
  async function idbDel(k) { const db = await idb(); return new Promise(ok => { const t = db.transaction('mat', 'readwrite'); t.objectStore('mat').delete(k); t.oncomplete = ok; }); }

  function indexar() {
    const leis = BASE.cp.concat(BASE.cpm).map(x => Object.assign({ lei: x.id.startsWith('CPM') ? 'CPM' : 'CP' }, x));
    IDX.leis = new B.Indice(leis, [['r', 4], ['t', 1]]);
    IDX.esp = new B.Indice(BASE.esp, [['nome', 4], ['kw', 4], ['t', 1]]);
    MAPA = {}; leis.forEach(x => MAPA[x.id] = x);
    const D = (DIAO && DIAO.diao) || (PAC && PAC.diao) || [], G = (DIAO && DIAO.diao_geral) || (PAC && PAC.diao_geral) || [];
    IDX.diao = D.length ? new B.Indice(D, [['n', 5], ['t', 1]]) : null;
    IDX.geral = G.length ? new B.Indice(G.map(t => ({ t })), [['t', 1]]) : null;
    IDX.extra = PAC && PAC.extra && PAC.extra.length ? new B.Indice(PAC.extra, [['t', 1]]) : null;
    IDX.notas = {}; ((PAC && PAC.notas) || []).forEach(n => IDX.notas[n.id] = n.t);
    pintaMat();
  }
  function pintaMat() {
    const n = (k, v, ok) => `<div class="mat"><b>${k}</b><span class="${ok ? 'ok' : 'no'}">${v}</span></div>`;
    $('matLista').innerHTML = !BASE ? '<p class="msg err">Não foi possível carregar a base de leis. Verifique a internet e recarregue.</p>' :
      n('Código Penal', BASE.cp.length + ' artigos', 1) + n('Código Penal Militar', BASE.cpm.length + ' artigos', 1) + n('Leis especiais', BASE.esp.length + ' tipos', 1) +
      n('DIAO', IDX.diao ? IDX.diao.N + ' naturezas ✓' : 'carregando…', IDX.diao) +
      n('CP/CPM anotados', PAC && PAC.notas && PAC.notas.length ? PAC.notas.length + ' artigos ✓' : 'não carregados', PAC && PAC.notas && PAC.notas.length) +
      (PAC && PAC.extra && PAC.extra.length ? n('PDFs extras', PAC.extra.length + ' trechos ✓', 1) : '') +
      '<p class="note" style="margin:8px 0 0">✅ CP, CPM, leis especiais e DIAO já vêm no site: não é preciso carregar nada. Os códigos anotados são opcionais e pessoais.</p>';
    
  }
  async function carregarBase() {
    try { BASE = await fetch('base/leis.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { BASE = null; pintaMat(); return; }
    try { PAC = await idbGet('pacote') || null; } catch (e) { PAC = null; }
    indexar();
    try { DIAO = await fetch('base/diao.json').then(r => r.json()); indexar(); } catch (e) { DIAO = null; }
    try { NOV = await fetch('base/novidades.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { NOV = null; }
    try { JUR = await fetch('base/jurisprudencia.json').then(r => r.json()); IDX.jur = new B.Indice(JUR.temas, [['titulo', 6], ['t', 1]]); } catch (e) { JUR = null; }
    pintaNov();
  }
  function pintaNov() {
    if (!NOV || !NOV.itens) { $('novLista').innerHTML = '<p class="note">Sem novidades carregadas.</p>'; return; }
    $('novLista').innerHTML = NOV.itens.slice(0, 6).map(x => `<p class="nov"><b>${esc(x.lei)}</b> — ${esc(x.resumo)}</p>`).join('') + `<p class="note" style="margin:0">Revisado em ${esc(dataBr(NOV.atualizado))}${NOV.proxima ? ' · próxima revisão em ' + esc(dataBr(NOV.proxima)) : ''}.</p>` + (NOV.proxima && new Date(NOV.proxima + 'T23:59:59') < new Date() ? '<p class="msg err" style="margin:6px 0 0">⚠ A revisão das novidades está atrasada: confira as leis recentes no Planalto.</p>' : '');
  }
  const dataBr = d => { const m = String(d || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : d; };

  /* carregar pacote ou PDFs */
  $('pacArq').addEventListener('change', async e => {
    const fs = Array.from(e.target.files); e.target.value = ''; if (!fs.length) return;
    try {
      let novo = PAC ? Object.assign({}, PAC) : { diao: [], diao_geral: [], notas: [], extra: [] };
      for (const f of fs) {
        if (/\.json$/i.test(f.name) || f.type === 'application/json') {
          msg('pacSt', 'Lendo ' + f.name + '…'); const j = JSON.parse(await f.text());
          if (!j.diao && !j.notas) throw new Error('Este arquivo não é o Pacote do Assessor Jurídico.');
          novo = Object.assign(novo, { diao: j.diao || novo.diao, diao_geral: j.diao_geral || novo.diao_geral, notas: j.notas || novo.notas, versao: j.versao });
        } else if (/\.pdf$/i.test(f.name)) {
          novo.extra = (novo.extra || []).filter(x => x.src !== f.name).concat(await lerPDF(f));
        }
      }
      await idbSet('pacote', novo); PAC = novo; indexar(); msg('pacSt', '✅ Materiais guardados neste aparelho.', 'ok');
    } catch (er) { msg('pacSt', er.message || String(er), 'err'); }
  });
  $('pacApagar').addEventListener('click', async () => { await idbDel('pacote'); PAC = null; indexar(); msg('pacSt', 'Materiais removidos deste aparelho.', 'ok'); });
  function lib(url) { return new Promise((ok, no) => { if (window.pdfjsLib) return ok(); const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = () => no(new Error('Não foi possível carregar o leitor de PDF.')); document.head.appendChild(s); }); }
  async function lerPDF(f) {
    await lib('../pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = '../pdf.worker.min.js';
    const doc = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise, out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      if (i % 20 === 1) msg('pacSt', `Lendo ${f.name}: página ${i} de ${doc.numPages}…`);
      const it = (await (await doc.getPage(i)).getTextContent()).items; const t = it.map(x => x.str).join(' ').replace(/\s+/g, ' ').trim();
      if (t.length > 40) for (let k = 0; k < t.length; k += 1600) out.push({ src: f.name, p: i, t: t.slice(k, k + 1700) });
    }
    return out;
  }

  /* ---------------- busca dos trechos ---------------- */
  function materiais(texto) {
    const q = B.expandir(texto).texto, militar = /pm-/.test(autor) || /\b(militar|pm|policial|sargento|soldado|cabo|tenente|viatura|quartel)\b/i.test(texto);
    let leis = IDX.leis.buscar(q, 14);
    if (militar) { const cpm = IDX.leis.buscar(q + ' militar', 40).filter(x => x.lei === 'CPM').slice(0, 6); cpm.forEach(x => { if (!leis.some(y => y.id === x.id)) leis.push(x); }); }
    const esp = IDX.esp.buscar(q, 7);
    if (militar) BASE.esp.filter(x => /^(CPM|CPPM)/.test(x.lei) || /CPM|CPPM/.test(x.lei)).forEach(x => { if (!esp.includes(x)) esp.push(x); });
    if (autor === 'adolescente') BASE.esp.filter(x => x.art === 'art. 103').forEach(x => { if (!esp.includes(x)) esp.push(x); });
    let diao = [];
    if (IDX.diao) {
      const vistos = new Set(), add = x => { if (x && !vistos.has(x.c)) { vistos.add(x.c); diao.push({ c: x.c, n: x.n, t: x.t.slice(0, 1200) }); } };
      IDX.diao.buscar(q, 5).forEach(add);
      leis.slice(0, 8).map(x => x.r).concat(esp.slice(0, 4).map(x => x.nome)).filter(Boolean).forEach(r => add(IDX.diao.buscar(r, 1)[0]));
    }
    let geral = [];
    if (IDX.geral) { geral = IDX.geral.buscar(q + (militar ? ' crime militar policia judiciaria militar competencia justica militar' : ''), militar ? 3 : 1).map(x => x.t.slice(0, 1600)); }
    const extra = IDX.extra ? IDX.extra.buscar(q, 4).map(x => ({ id: x.src + ' p. ' + x.p, t: x.t.slice(0, 1200) })) : [];
    const jur = IDX.jur ? IDX.jur.buscar(q + (militar ? ' militar' : ''), 2).map(x => ({ id: 'Jurisprudência e doutrina – ' + x.titulo, t: x.t.slice(0, 1600) })) : [];
    const notas = leis.slice(0, 6).filter(x => IDX.notas[x.id]).map(x => ({ id: x.id, t: IDX.notas[x.id].slice(0, 900) })).concat(extra, jur);
    const indice = BASE.cp.concat(BASE.cpm).filter(x => x.r).map(x => x.id + ' ' + x.r).join('; ') + '\nLeis especiais: ' + BASE.esp.map(x => x.lei.replace(/ \(.*\)/, '') + ' ' + x.art + ' ' + x.nome).join('; ');
    const novidades = NOV && NOV.itens ? NOV.itens.map(x => x.lei + ': ' + x.resumo) : [];
    return { leis: leis.map(x => ({ id: x.id, r: x.r, t: x.t.slice(0, 2600), resumo: x.resumo })), esp, diao, geral, notas, indice, novidades };
  }

  /* ---------------- qualificar ---------------- */
  function contexto() { return [autorTxt[autor], tr($('ctx').value)].filter(Boolean).join(' '); }
  $('autorSeg').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; autor = b.dataset.a; document.querySelectorAll('#autorSeg button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); });
  $('qualificar').addEventListener('click', qualificar);
  async function qualificar() {
    pararMic();
    const fato = tr($('fato').value);
    if (fato.length < 12) { msg('st', 'Conte o fato com um pouco mais de detalhe (quem, o quê, como).', 'err'); $('fato').focus(); return; }
    if (!BASE) { msg('st', 'A base de leis ainda não carregou. Verifique a internet.', 'err'); return; }
    const b = $('qualificar'); b.disabled = true;
    $('resultado').innerHTML = '<div class="card"><p class="carregando">Analisando o fato na lei…</p></div>';
    try {
      const mat = materiais(fato + ' ' + contexto());
      // BASE 34: normas da Doutrina Operacional ligadas ao fato (POP, MTP), para a IA e para mostrar no resultado
      let dout = [];
      try { const B = await Promise.race([window.F34.base34(), new Promise((_, no) => setTimeout(no, 3000))]); msg('st', 'Procurando as normas da Doutrina ligadas ao fato…');
        dout = await Promise.race([B.normasDoFato(fato), new Promise(ok => setTimeout(() => ok([]), 12000))]); } catch (er) { dout = []; }
      const prompt = A.montar({ fato, contexto: contexto(), materiais: mat }) + (dout.length ? window.BASE34.textoParaIA(dout, 600,
        'NORMAS DA DOUTRINA OPERACIONAL DA PMMG LIGADAS AO FATO (use só para as providências e para o procedimento policial; cite documento e página; não use para tipificar):') : '');
      msg('st', 'Analisando o fato na lei…');
      const j = window.lerJSON(await window.pedirIA(prompt, [], 'st'));
      ultimo = { fato, ctx: contexto(), autor, res: j, t: Date.now(), dout: dout.map(x => ({ ref: x.ref, txt: x.txt, link: x.link, tema: x.tema })) }; conversa = [];
      mostrar(ultimo); guardarHist(ultimo);
      msg('st', 'Pronto. Confira a justificativa e o texto da lei antes de registrar.', 'ok');
    } catch (e) { $('resultado').innerHTML = ''; msg('st', e.message || String(e), 'err'); }
    finally { b.disabled = false; }
  }

  function textoLei(id) {
    const x = MAPA[id]; if (x) return `<div class="lei"><b>${esc(x.id)}${x.r ? ' – ' + esc(x.r) : ''}${x.resumo ? ' (resumo)' : ''}</b><br>${esc(x.t)}</div>`;
    const e = BASE.esp.find(y => (y.lei + ' ' + y.art).includes(id) || id.includes(y.art) && id.toLowerCase().includes(y.lei.split(' ')[1] || '#'));
    return e ? `<div class="lei"><b>${esc(e.lei)}, ${esc(e.art)} – ${esc(e.nome)}</b> (resumo)<br>${esc(e.t)}<br><a href="${esc(e.url)}" target="_blank" rel="noopener">Abrir no Planalto</a></div>` : '';
  }
  function idsDe(c) {
    const ids = new Set((c.ids || []).map(String));
    const d = String(c.dispositivo || ''); const m = d.match(/art(?:igo)?\.?\s*(\d+(?:-[A-Z])?)/i);
    if (m) { const lei = /militar|CPM/i.test(d) ? 'CPM' : /c[óo]digo penal|\bCP\b/i.test(d) ? 'CP' : ''; if (lei) ids.add(lei + ' ' + m[1]); }
    return Array.from(ids);
  }
  function linkPlanalto(c) {
    const d = String(c.dispositivo || '');
    if (/militar|CPM/i.test(d)) return BASE.links.CPM; if (/c[óo]digo penal|\bCP\b/i.test(d)) return BASE.links.CP;
    const e = BASE.esp.find(y => { const n = (y.lei.match(/\d[\d.]+\/\d{4}/) || [''])[0]; return n && d.includes(n.split('/')[0]); });
    return e ? e.url : '';
  }
  function mostrar(u) {
    const j = u.res || {}, cr = Array.isArray(j.crimes) ? j.crimes : [];
    const h = [];
    h.push(`<div class="card" id="resCard"><h2>Qualificação <small>${esc(new Date(u.t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}</small></h2>`);
    if (j.entendi) h.push(`<div class="entendi"><b>Entendi assim:</b> ${esc(j.entendi)}</div>`);
    if (!cr.length) h.push('<div class="dica"><b>Não identifiquei crime ou contravenção</b> com os fatos narrados. Veja abaixo o porquê e, se faltou algum detalhe, acrescente e qualifique de novo.</div>');
    cr.forEach((c, i) => {
      const sel = [];
      if (c.consumacao && c.consumacao !== '—') sel.push(`<span class="selo">${esc(c.consumacao)}</span>`);
      if (c.acao_penal) sel.push(`<span class="selo">Ação ${esc(c.acao_penal)}</span>`);
      if (c.hediondo) sel.push('<span class="selo red">Hediondo / equiparado</span>');
      if (c.conferir) sel.push('<span class="selo wa">⚠ Conferir texto no Planalto</span>');
      const ids = idsDe(c), lp = linkPlanalto(c);
      h.push(`<div class="crime" data-f34-bloco><div class="crime-cab"><b>${cr.length > 1 ? (i + 1) + '. ' : ''}${esc(c.titulo)}</b><span class="disp">${esc(c.dispositivo)}</span><div class="selos">${sel.join('')}</div></div><div class="corpo">`);
      if (Array.isArray(c.elementares) && c.elementares.length) h.push(`<table class="elem"><thead><tr><th>O que a lei exige</th><th>Onde está no fato</th></tr></thead><tbody>${c.elementares.map(e => `<tr><td>${esc(e.elemento)}</td><td>${esc(e.fato)}</td></tr>`).join('')}</tbody></table>`);
      if (c.justificativa) h.push(`<p><b>Por quê:</b> ${esc(c.justificativa)}</p>`);
      h.push('<dl class="kv">' + [['Pena', c.pena], ['Procedimento', c.procedimento], ['Natureza DIAO', c.diao]].filter(x => tr(x[1])).map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('') + '</dl>');
      const tl = ids.map(textoLei).filter(Boolean).join('');
      h.push(`<details><summary>📜 Ver o texto da lei</summary>${tl || '<p class="note">Texto não disponível na base do site.</p>'}${lp ? `<p style="margin:6px 0 0"><a href="${esc(lp)}" target="_blank" rel="noopener">Abrir a lei no Planalto ↗</a></p>` : ''}</details>`);
      h.push('</div></div>');
    });
    const cm = j.crime_militar || {};
    if (cm.fundamento) h.push(`<div class="militar"><b>${cm.e ? '🪖 CRIME MILITAR' : 'Crime militar?'}</b> ${esc(cm.fundamento)}${cm.e ? '<br><small>Polícia judiciária militar · Justiça Militar Estadual · não cabe TCO (Lei 9.099, art. 90-A).</small>' : ''}</div>`);
    if (tr(j.concurso)) h.push(`<div class="dica"><b>Concurso:</b> ${esc(j.concurso)}</div>`);
    if (Array.isArray(j.descartados) && j.descartados.length) h.push(`<details><summary>Tipos parecidos que não se aplicam (${j.descartados.length})</summary><ul style="margin:6px 0;padding-left:20px">${j.descartados.map(d => `<li><b>${esc(d.tipo)}</b>: ${esc(d.motivo)}</li>`).join('')}</ul></details>`);
    if (Array.isArray(j.providencias) && j.providencias.length) h.push(`<div class="dica"><b>Providências na ocorrência</b><ul>${j.providencias.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`);
    if (Array.isArray(j.duvidas) && j.duvidas.length) h.push(`<div class="duv"><b>Isto pode mudar a tipificação</b> <small class="note">(toque para responder)</small>${j.duvidas.map(d => `<button type="button" data-duv="${esc(d)}">${esc(d)}</button>`).join('')}</div>`);
    if (Array.isArray(j.fontes) && j.fontes.length) h.push(`<p class="note" style="margin-top:10px"><b>Fontes:</b> ${esc(j.fontes.join('; '))}${j.confianca ? ' · Confiança da IA: ' + esc(j.confianca) : ''}</p>`);
    if (u.dout && u.dout.length) h.push(`<div class="card"><h3>📚 Na Doutrina Operacional</h3><p class="note">Normas da PMMG ligadas a este fato, do acervo da Doutrina Operacional.</p>${u.dout.map(x => `<div class="dv-dout"><b>${esc(x.ref)}</b>${x.tema ? ` <small>(${esc(x.tema)})</small>` : ''}<p>${esc(x.txt)}</p>${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">Abrir na Doutrina ↗</a>` : ''}</div>`).join('')}</div>`);
    h.push(`<p class="note">Apoio à decisão: a tipificação final é do policial e da autoridade de polícia judiciária.</p>`);
    h.push(`<div class="actions no-print"><button class="btn pri" type="button" id="copiarRes">📋 Copiar</button><button class="btn ghost" type="button" id="zapRes">WhatsApp</button><button class="btn ghost" type="button" id="novaRes">🆕 Novo fato</button></div><div class="actions no-print" style="margin-top:6px">${cr.length ? '<a class="btn ghost" href="../" target="_blank" rel="noopener" data-levar="apf">➡️ Levar ao Sistema APF</a><a class="btn ghost" href="../bizu-do-encarregado/" target="_blank" rel="noopener" data-levar="bizu">➡️ Levar ao Bizu do Encarregado</a>' : ''}</div><div class="msg" id="stRes"></div></div>`);
    $('resultado').innerHTML = h.join('');
    $('segue').classList.remove('hidden'); pintaConversa();
    $('resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('resultado').addEventListener('click', async e => {
    const d = e.target.closest('[data-duv]'); if (d) { $('pergunta').value = d.dataset.duv + ' Resposta: '; $('pergunta').focus(); $('segue').scrollIntoView({ behavior: 'smooth' }); return; }
    if (e.target.id === 'copiarRes') { try { await navigator.clipboard.writeText(textoPlano(ultimo)); msg('stRes', 'Copiado.', 'ok'); } catch (er) { msg('stRes', 'Não foi possível copiar.', 'err'); } }
    if (e.target.id === 'zapRes') { window.open('https://wa.me/?text=' + encodeURIComponent(textoPlano(ultimo)), '_blank', 'noopener'); }
    if (e.target.id === 'novaRes') limpar();
    const lv = e.target.closest('[data-levar]');
    if (lv && ultimo) {
      const j = ultimo.res || {}, cr = j.crimes || [], cm = j.crime_militar || {};
      const ent = { t: Date.now(), destino: lv.dataset.levar, fato: ultimo.fato, tipificacao: cr.map(c => c.dispositivo).filter(Boolean).join(' c/c '), titulos: cr.map(c => c.titulo).filter(Boolean).join('; '), militar: !!cm.e, fundamento: cm.fundamento || '' };
      try { localStorage.setItem('assessor34-qualificacao', JSON.stringify(ent)); } catch (er) { /* sem armazenamento: segue o link */ }
      msg('stRes', lv.dataset.levar === 'apf' ? (cm.e ? 'Enviado ao Sistema APF: confira a tipificação e a síntese do fato antes de aplicar.' : 'Atenção: o Assessor não identificou crime militar. O APF da PMMG é para crime militar; confira antes de aplicar.') : 'Enviado ao Bizu: abra o procedimento (ex.: IPM) e confirme a aplicação.', cm.e || lv.dataset.levar === 'bizu' ? 'ok' : 'err');
    }
  });
  function textoPlano(u) {
    const j = u.res || {}, L = ['*ASSESSOR JURÍDICO – 34º BPM*', '', '📌 *Fato:* ' + u.fato, ''];
    (j.crimes || []).forEach((c, i) => { L.push(`⚖️ *${(j.crimes.length > 1 ? (i + 1) + '. ' : '') + c.titulo}* – ${c.dispositivo}`); if (c.justificativa) L.push(c.justificativa); [['Pena', c.pena], ['Ação penal', c.acao_penal], ['Procedimento', c.procedimento], ['DIAO', c.diao]].forEach(x => { if (tr(x[1])) L.push(`▪️ ${x[0]}: ${x[1]}`); }); L.push(''); });
    if (!(j.crimes || []).length) L.push('Sem crime ou contravenção identificados com os fatos narrados.', '');
    if (j.crime_militar && j.crime_militar.fundamento) L.push('🪖 ' + (j.crime_militar.e ? 'CRIME MILITAR: ' : '') + j.crime_militar.fundamento, '');
    if ((j.providencias || []).length) L.push('*Providências:*', ...j.providencias.map(p => '- ' + p), '');
    L.push('_Apoio à decisão. Confira o texto vigente no Planalto._');
    return L.join('\n');
  }

  /* ---------------- perguntar mais ---------------- */
  function resumoAnterior(u) { const j = u.res || {}; return (j.entendi || '') + '\n' + (j.crimes || []).map(c => `- ${c.titulo} (${c.dispositivo}): ${c.justificativa || ''}`).join('\n') + (j.crime_militar ? '\nCrime militar: ' + (j.crime_militar.fundamento || '') : ''); }
  function pintaConversa() { $('conversa').innerHTML = conversa.map(c => `<p class="q">🗨️ ${esc(c.q)}</p><div class="r">${esc(c.r)}</div>`).join(''); }
  $('perguntar').addEventListener('click', async () => {
    pararMic(); const q = tr($('pergunta').value); if (!q || !ultimo) { msg('st2', 'Escreva a pergunta.', 'err'); return; }
    const b = $('perguntar'); b.disabled = true; msg('st2', 'A IA está pensando…');
    try {
      const mat = materiais(ultimo.fato + ' ' + q); mat.indice = '';
      const r = await window.pedirIA(A.montarPergunta({ fato: ultimo.fato + (ultimo.ctx ? '\nContexto: ' + ultimo.ctx : ''), anterior: resumoAnterior(ultimo), historico: conversa.map(c => 'P: ' + c.q + '\nR: ' + c.r).join('\n'), pergunta: q, materiais: mat }), [], 'st2');
      conversa.push({ q, r: tr(String(r).replace(/```/g, '')) }); pintaConversa(); $('pergunta').value = ''; msg('st2', '');
      ultimo.conversa = conversa; guardarHist(ultimo);
    } catch (e) { msg('st2', e.message || String(e), 'err'); } finally { b.disabled = false; }
  });

  /* ---------------- histórico ---------------- */
  function guardarHist(u) { const H = LS.get('hist', []).filter(x => x.t !== u.t); H.unshift(u); LS.set('hist', H.slice(0, 25)); pintaHist(); }
  function pintaHist() {
    const H = LS.get('hist', []);
    $('hist').innerHTML = H.length ? H.map((x, i) => `<button type="button" data-h="${i}">${esc((x.res && x.res.crimes && x.res.crimes[0] ? x.res.crimes.map(c => c.dispositivo).join(' + ') : 'Sem crime identificado'))}<small>${esc(x.fato.slice(0, 90))}${x.fato.length > 90 ? '…' : ''}</small></button>`).join('') + '<button type="button" id="histLimpar"><small>🗑️ Apagar histórico deste aparelho</small></button>' : '<p class="note" style="margin:0">Suas consultas aparecem aqui.</p>';
  }
  $('hist').addEventListener('click', e => {
    if (e.target.closest('#histLimpar')) { LS.set('hist', []); pintaHist(); return; }
    const b = e.target.closest('[data-h]'); if (!b) return; const u = LS.get('hist', [])[+b.dataset.h]; if (!u) return;
    ultimo = u; conversa = u.conversa || []; $('fato').value = u.fato; mostrar(u);
  });

  /* ---------------- limpar, exemplos ---------------- */
  function limpar() { $('fato').value = ''; $('ctx').value = ''; $('resultado').innerHTML = ''; $('segue').classList.add('hidden'); conversa = []; ultimo = null; msg('st', ''); $('fato').focus(); scrollTo({ top: 0, behavior: 'smooth' }); }
  $('limpar').addEventListener('click', limpar);
  const EX = ['Abordado com 12 pinos de cocaína, R$ 230 trocado e balança de precisão; diz que é usuário', 'Marido deu tapa na esposa, ela tem marca no braço e medida protetiva contra ele', 'Pegou o celular da mão da vítima no ponto de ônibus e correu, sem violência', 'Motorista não parou na blitz, fugiu e foi alcançado; xingou os policiais de vagabundos', 'Soldado de serviço discutiu com o sargento e o empurrou dentro do quartel'];
  $('exemplos').innerHTML = EX.map(x => `<button type="button">${esc(x)}</button>`).join('');
  $('exemplos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('fato').value = b.textContent; $('fato').focus(); } });
  $('fato').addEventListener('input', () => LS.set('rasc', $('fato').value));
  $('fato').value = LS.get('rasc', '');
  $('fato').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) qualificar(); });

  /* ---------------- voz ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recAlvo = null, gravador = null, pedacos = [];
  let DIT = null, ditAlvo = null, ditBtn = null;
  if (window.claude && claude.use) claude.use('dictation').then(d => { DIT = d; if (!d) return;
    d.onPartial(({ text }) => { if (ditAlvo) $(ditAlvo).value = ditAlvo._base + text; });
    d.onFinal(({ text }) => { if (ditAlvo) { ditAlvo._base = ($(ditAlvo).value = ditAlvo._base + text + ' '); LS.set('rasc', $('fato').value); } });
    d.onState(({ state }) => { if (state !== 'listening' && ditBtn) { $(ditBtn).classList.remove('on'); ditBtn = null; } });
  }).catch(() => {});
  function pararMic() { if (rec) { try { rec.stop(); } catch (e) {} } if (gravador && gravador.state === 'recording') gravador.stop(); if (DIT && ditBtn) { DIT.stop().catch(() => {}); } }
  function ligaMic(btnId, alvoId, stId) {
    $(btnId).addEventListener('click', () => {
      if ((rec && recAlvo === alvoId) || (gravador && gravador.state === 'recording') || (DIT && ditBtn === btnId)) { pararMic(); return; }
      if (DIT) {
        const base = tr($(alvoId).value); ditAlvo = new String(alvoId); ditAlvo._base = base ? base + ' ' : '';
        DIT.start().then(() => { ditBtn = btnId; $(btnId).classList.add('on'); msg(stId, '🎙️ Ouvindo… toque de novo no microfone para parar.'); })
          .catch(e => msg(stId, e && e.code === 'not_granted' ? 'Microfone não autorizado. Digite o fato.' : 'Não foi possível iniciar o ditado.', 'err'));
        return;
      }
      pararMic();
      if (SR) {
        rec = new SR(); rec.lang = 'pt-BR'; rec.continuous = true; rec.interimResults = true; recAlvo = alvoId;
        const base = tr($(alvoId).value); let final = '';
        rec.onresult = ev => { let inter = ''; for (let i = ev.resultIndex; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) final += t + ' '; else inter += t; } $(alvoId).value = (base ? base + ' ' : '') + final + inter; LS.set('rasc', $('fato').value); };
        rec.onerror = ev => { msg(stId, ev.error === 'not-allowed' ? 'Permita o uso do microfone no navegador.' : 'Não consegui ouvir (' + ev.error + '). Tente de novo ou use o microfone do teclado.', 'err'); };
        rec.onend = () => { $(btnId).classList.remove('on'); rec = null; recAlvo = null; if (!$(stId).classList.contains('err')) msg(stId, 'Ditado encerrado. Confira o texto e toque em Qualificar.', 'ok'); };
        try { rec.start(); $(btnId).classList.add('on'); msg(stId, '🎙️ Ouvindo… fale o fato e toque de novo no microfone para parar.'); } catch (e) { msg(stId, 'Não foi possível iniciar o ditado.', 'err'); }
        return;
      }
      gravarParaIA(btnId, alvoId, stId);
    });
  }
  async function gravarParaIA(btnId, alvoId, stId) {
    const modo = $('iaSel').value;
    if (!window.MediaRecorder || !navigator.mediaDevices) { msg(stId, 'Este navegador não grava áudio. Use o microfone do teclado do celular.', 'err'); return; }
    if (!(modo === 'site' || modo === 'gemini')) { msg(stId, 'Neste navegador, o áudio é transcrito pela "IA do site" ou pelo Gemini. Escolha uma delas ou use o microfone do teclado.', 'err'); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipo = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
      gravador = new MediaRecorder(s, tipo ? { mimeType: tipo, audioBitsPerSecond: 24000 } : undefined); pedacos = [];
      gravador.ondataavailable = e => e.data.size && pedacos.push(e.data);
      gravador.onstop = async () => {
        s.getTracks().forEach(t => t.stop()); $(btnId).classList.remove('on');
        const blob = new Blob(pedacos, { type: (gravador.mimeType || 'audio/webm').split(';')[0] });
        msg(stId, 'Transcrevendo o áudio…');
        try { const t = await window.pedirIA(A.TRANSCREVER, [blob], stId); $(alvoId).value = (tr($(alvoId).value) + ' ' + tr(t)).trim(); msg(stId, 'Áudio transcrito. Confira o texto e toque em Qualificar.', 'ok'); }
        catch (e) { msg(stId, 'Não foi possível transcrever: ' + (e.message || e) + ' Use o microfone do teclado.', 'err'); }
      };
      gravador.start(); $(btnId).classList.add('on'); msg(stId, '🎙️ Gravando… toque de novo para terminar.');
    } catch (e) { msg(stId, 'Permita o uso do microfone para gravar.', 'err'); }
  }
  ligaMic('mic', 'fato', 'micSt'); ligaMic('mic2', 'pergunta', 'st2');

  /* ---------------- barra, tour ---------------- */
  function barra() {
    if (!window.F34) return;
    F34.barra([{ id: 'fato', ic: '📝', txt: 'Fato', ativo: true, clique: () => { $('fatoCard').scrollIntoView({ behavior: 'smooth' }); } },
      { id: 'res', ic: '⚖️', txt: 'Resultado', clique: () => { ($('resCard') || $('fatoCard')).scrollIntoView({ behavior: 'smooth' }); } },
      { id: 'mat', ic: '📚', txt: 'Materiais', clique: () => { $('matCard').scrollIntoView({ behavior: 'smooth' }); } },
      { id: 'mais', ic: '☰', txt: 'Mais', clique: () => F34.folha('Mais', [{ ic: '🆕', txt: 'Novo fato', clique: limpar }, { ic: 'Aa', txt: 'Acessibilidade', clique: () => F34.abrirAcess() }, { ic: '🧭', txt: 'Ver o tour', clique: () => F34._tour && F34._tour(true) }, { ic: '🧰', txt: 'Outras ferramentas do 34º BPM', clique: () => F34.abrirFerramentas() }]) }]);
  }
  pintaHist(); barra(); carregarBase();
  if (window.F34) {
    const tour = F34.tour('assessor34-tour-v1', [
      { titulo: 'Assessor Jurídico do 34º BPM', texto: 'Conte o fato do jeito que aconteceu. O Assessor diz a tipificação, mostra o artigo, explica por quê e o que fazer na ocorrência.' },
      { sel: '#mic', titulo: 'Fale em vez de digitar', texto: 'Toque no microfone, narre o fato e toque de novo para parar.' },
      { sel: '#autorSeg', titulo: 'Quem é o autor', texto: 'Se o autor é adolescente ou policial militar, a análise muda (ato infracional, crime militar).' },
      { sel: '#matCard', titulo: 'O que a IA consulta', texto: 'Código Penal, Código Penal Militar, leis especiais e a DIAO, com a natureza certa para o REDS. Se quiser, carregue também os códigos anotados.' },
      { sel: '[data-f34-acess]', titulo: 'Acessibilidade', texto: 'Letra maior, alto contraste e leitura em voz alta.' }]);
    const nov = F34.novidades('assessor34-novidades', '19/12/2026', ['<b>Levar ao Sistema APF e ao Bizu</b>: a tipificação e o fato seguem prontos para aplicar.', '<b>Próxima revisão</b> das novidades jurídicas à vista, com aviso se atrasar.', '<b>Nova ferramenta:</b> qualificação do fato com a tipificação, o artigo, a justificativa e as providências.', '<b>Fale o fato</b> pelo microfone.', '<b>DIAO</b>: a IA indica a natureza para o REDS.', '<b>Crime militar</b>: análise do art. 9º do CPM quando o autor é PM.', '<b>Novidades jurídicas</b> revisadas a cada 15 dias.']);
    setTimeout(() => { if (tour()) F34.LS.set('assessor34-novidades', '19/12/2026'); else nov(); }, 700);
  }
})();
