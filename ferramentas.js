/* Ferramentas 34º BPM – peças comuns de interface (Bizu do Encarregado, Sistema APF, Doutrina Operacional)
  
   - seletor de ferramentas no cabeçalho  ([data-f34-ferramentas])
   - barra de navegação inferior no celular  (F34.barra(itens))
   - folha "Mais" que sobe de baixo          (F34.folha(titulo, itens))
   Itens: { ic: '📝', txt: 'Dados', clique: '#seletor' | function, ativo: bool, id: 'x' } */
(function () {
  'use strict';
  var F = window.F34 = window.F34 || {};
  F.FERRAMENTAS = [
    { id: 'doutrina', ic: '📚', nome: 'Doutrina Operacional', desc: 'Pesquisa nas normas, Pré-Turno, folders e checklists', url: 'https://apf-34bpm.github.io/doutrina-operacional/#/' },
    { id: 'bizu', ic: '⚖️', nome: 'Bizu do Encarregado', desc: 'Procedimentos administrativos e de PJM, peças e prazos', url: 'https://apf-34bpm.github.io/bizu-do-encarregado/' },
    { id: 'apf', ic: '🚔', nome: 'Sistema APF', desc: 'Auto de Prisão em Flagrante: roteiro, peças e prazos', url: 'https://apf-34bpm.github.io/' },
    { id: 'releases', ic: '📣', nome: 'Gerador de Releases', desc: 'Releases de ocorrências, TCO, turno, artes e vídeos', url: 'https://apf-34bpm.github.io/releases/' },
    { id: 'recompensa', ic: '🎖️', nome: 'Proposta de Recompensa', desc: 'Recompensa cabível por militar, quesitos do MAPPA e proposta pronta', url: 'https://apf-34bpm.github.io/recompensa/' },
    { id: 'assessor', ic: '📜', nome: 'Assessor Jurídico', desc: 'Qualifica o fato: tipificação, artigo e justificativa (CP, CPM, leis especiais, DIAO)', url: 'https://apf-34bpm.github.io/assessor-juridico/' },
    { id: 'turno', ic: '🚓', nome: 'Gestão do Turno', desc: 'Viaturas, ocorrências, anúncio, chamadas, mapa dos setores e releases do turno', url: 'https://apf-34bpm.github.io/turno/' },
    { id: 'portal', ic: '🏠', nome: 'Página do 34º BPM', desc: 'Todas as ferramentas do serviço', url: 'https://34bpm.carrd.co/' }
  ];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function acionar(it) {
    if (typeof it.clique === 'function') it.clique();
    else if (it.clique) { var el = document.querySelector(it.clique); if (el) el.click(); }
  }

  // ---------------------------------------------------------------- folha (bottom sheet)
  var fundo = null;
  F.fecharFolha = function () { if (fundo) { fundo.remove(); fundo = null; } };
  F.folha = function (titulo, itens, rodape) {
    F.fecharFolha();
    fundo = document.createElement('div'); fundo.className = 'f34-fundo';
    fundo.innerHTML = '<div class="f34-folha" role="dialog" aria-label="' + esc(titulo) + '"><div class="f34-folha-cab"><b>' + esc(titulo) + '</b><button class="f34-x" aria-label="Fechar">✕</button></div>' +
      '<div class="f34-lista">' + itens.map(function (it, i) {
        return (it.url ? '<a class="f34-item' + (it.ativo ? ' ativo' : '') + '" href="' + esc(it.url) + '"' + (it.ativo ? ' aria-current="page"' : '') + '>' : '<button class="f34-item' + (it.ativo ? ' ativo' : '') + '" data-i="' + i + '">') +
          '<span class="f34-ic">' + (it.ic || '') + '</span><span><b>' + esc(it.txt || it.nome) + '</b>' + (it.desc ? '<small>' + esc(it.desc) + '</small>' : '') + '</span>' +
          (it.ativo ? '<em>aqui</em>' : '') + (it.url ? '</a>' : '</button>');
      }).join('') + '</div>' + (rodape ? '<p class="f34-folha-rod">' + rodape + '</p>' : '') + '</div>';
    document.body.appendChild(fundo);
    fundo.addEventListener('click', function (e) {
      if (e.target === fundo || e.target.closest('.f34-x')) return F.fecharFolha();
      var b = e.target.closest('button[data-i]'); if (!b) return;
      var it = itens[+b.dataset.i]; F.fecharFolha(); acionar(it);
    });
    var pri = fundo.querySelector('.f34-item'); if (pri) pri.focus();
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') F.fecharFolha(); });


  // ---------------------------------------------------------------- BASE 34: pesquisa única em todas as bases (Doutrina, leis, jurisprudência, NJD, DIAO)
  F.urlBase34 = function () {
    if (/(^|\.)apf-34bpm\.github\.io$/.test(location.hostname)) return location.origin + '/base34.js';
    var s = [].slice.call(document.scripts).filter(function (x) { return /ferramentas\.js(\?|$)/.test(x.src); })[0];
    return s ? s.src.replace(/ferramentas\.js.*$/, 'base34.js') : 'base34.js';
  };
  var b34 = null;
  F.base34 = function () {
    return b34 || (b34 = window.BASE34 ? Promise.resolve(window.BASE34) : new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = F.urlBase34(); s.onload = function () { ok(window.BASE34); }; s.onerror = function () { b34 = null; no(new Error('base34')); }; document.head.appendChild(s);
    }));
  };
  F.pesquisar = function (q, op) { return F.base34().then(function (B) { return B.abrir(q || '', op); }, function () { alert('Não consegui abrir a pesquisa nas bases agora. Confira a internet.'); }); };


  // ---------------------------------------------------------------- 📲 Instalar o site como aplicativo (Android: 1 toque; iPhone: passo a passo)
  (function () {
    var ev = null, ua = navigator.userAgent || '';
    var ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var celular = ios || /android|mobile/i.test(ua);
    var embutido = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|GSA\//i.test(ua);   // navegador de dentro de outro app
    function instalado() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
    var emQuadro = (function () { try { return window.top !== window; } catch (e) { return true; } })();
    F.podeInstalar = function () { return !instalado() && !emQuadro && (!!ev || celular); };
    var CSS = '.f34-inst{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:999px;padding:7px 12px;margin-right:8px;background:#AB2328;color:#fff;font:700 13px/1 Rawline,system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25);white-space:nowrap;animation:f34pulso 2.4s ease-in-out 3}' +
      '.f34-inst[hidden]{display:none}@keyframes f34pulso{50%{transform:scale(1.07)}}@media(max-width:380px){.f34-inst span{display:none}.f34-inst{padding:8px 10px}}' +
      '.f34-iov{position:fixed;inset:0;z-index:99995;background:rgba(20,19,18,.6);display:flex;align-items:flex-end;justify-content:center}' +
      '.f34-ibox{background:#fbf9f4;color:#2b2a29;width:min(520px,100%);border-radius:18px 18px 0 0;padding:18px 18px 24px;font:15px/1.5 Rawline,system-ui,sans-serif;box-shadow:0 -10px 40px rgba(0,0,0,.35)}' +
      '@media(min-width:700px){.f34-iov{align-items:center}.f34-ibox{border-radius:18px}}.f34-ibox h3{margin:0 0 4px;font:700 26px/1.1 Teko,Rawline,sans-serif}.f34-ibox ol{margin:10px 0 6px;padding-left:22px}.f34-ibox li{margin:8px 0}' +
      '.f34-ibox .ic{display:inline-flex;vertical-align:middle;background:#ece6d8;border-radius:6px;padding:2px 5px;margin:0 2px}.f34-ibox .ok{margin-top:12px;width:100%;padding:11px;border:0;border-radius:10px;background:#373435;color:#fff;font-weight:700;font-size:15px;cursor:pointer}' +
      '.f34-ibox .nota{font-size:13px;color:#6d6555}.f34-ibox .lnk{display:flex;gap:6px;margin-top:8px}.f34-ibox .lnk input{flex:1;min-width:0;padding:8px;border:1px solid #cfc5ae;border-radius:8px;font-size:13px}.f34-ibox .lnk button{border:0;border-radius:8px;background:#A08F63;color:#fff;font-weight:700;padding:0 12px}';
    var SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a73e8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
    var MAIS = '<svg width="18" height="18" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="#333" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="#333" stroke-width="2"/></svg>';
    var PONTOS = '<b style="font-size:18px;line-height:1">⋮</b>';
    function guia() {
      var nome = (document.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content || document.title.split(' - ')[0];
      var h;
      if (embutido) h = '<h3>Abra no navegador primeiro</h3><p>Você abriu o site por dentro de outro aplicativo (WhatsApp, Instagram…), e por aqui não dá para instalar.</p><ol><li>Toque em ' + PONTOS + ' ou em <b>Abrir no navegador</b> (' + (ios ? 'Safari' : 'Chrome') + ').</li><li>Lá, toque de novo em <b>📲 Instalar app</b>.</li></ol>' +
        '<div class="lnk"><input readonly value="' + location.href.replace(/"/g, '') + '"><button type="button" data-copiar>Copiar link</button></div>';
      else if (ios) h = '<h3>Instalar no iPhone</h3><p>Fica na tela inicial como um app: <b>' + nome + '</b>.</p><ol><li>Abra este site no <b>Safari</b>.</li><li>Toque em <span class="ic">' + SHARE + '</span> <b>Compartilhar</b> (barra de baixo).</li>' +
        '<li>Role e toque em <span class="ic">' + MAIS + '</span> <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b>. Pronto!</li></ol>';
      else h = '<h3>Instalar no Android</h3><p>Fica na tela inicial como um app: <b>' + nome + '</b>.</p><ol><li>Abra este site no <b>Chrome</b>.</li><li>Toque em ' + PONTOS + ' (canto de cima).</li><li>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li></ol>';
      var ov = document.createElement('div'); ov.className = 'f34-iov';
      ov.innerHTML = '<div class="f34-ibox" role="dialog">' + h + '<p class="nota">Depois de instalado, abre em tela cheia e funciona até sem internet. As atualizações chegam sozinhas.</p><button class="ok" type="button">Entendi</button></div>';
      ov.addEventListener('click', function (e) {
        if (e.target === ov || e.target.closest('.ok')) ov.remove();
        if (e.target.closest('[data-copiar]')) { var i = ov.querySelector('.lnk input'); i.select(); try { navigator.clipboard.writeText(i.value); } catch (er) { document.execCommand('copy'); } e.target.textContent = 'Copiado ✓'; }
      });
      document.body.appendChild(ov);
    }
    F.instalar = function () {
      if (ev) { var e = ev; e.prompt(); e.userChoice.then(function (r) { if (r && r.outcome === 'accepted') { ev = null; atualizar(); } }).catch(function () {}); return; }
      guia();
    };
    function atualizar() { [].forEach.call(document.querySelectorAll('.f34-inst'), function (b) { b.hidden = !F.podeInstalar(); }); }
    function colocar() {
      if (!document.getElementById('f34-inst-css')) { var st = document.createElement('style'); st.id = 'f34-inst-css'; st.textContent = CSS; document.head.appendChild(st); }
      [].forEach.call(document.querySelectorAll('[data-f34-ferramentas]'), function (alvo) {
        if (alvo.previousElementSibling && alvo.previousElementSibling.classList.contains('f34-inst')) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'f34-inst'; b.title = 'Instalar como aplicativo no celular';
        b.innerHTML = '📲 <span>Instalar app</span>'; b.addEventListener('click', F.instalar); alvo.parentNode.insertBefore(b, alvo);
      });
      atualizar();
    }
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ev = e; atualizar(); });
    window.addEventListener('appinstalled', function () { ev = null; atualizar(); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', colocar); else colocar();
  })();

  // ---------------------------------------------------------------- seletor de ferramentas
  F.abrirFerramentas = function () {
    var atual = document.documentElement.getAttribute('data-f34') || '';
    F.folha('Ferramentas do 34º BPM', (F.podeInstalar && F.podeInstalar() ? [{ ic: '📲', nome: 'Instalar este app no celular', desc: 'Ícone na tela inicial, tela cheia e funciona sem internet', clique: function () { F.instalar(); } }] : []).concat([{ ic: '🔎', nome: 'Pesquisar em todas as bases', desc: 'Normas da Doutrina, leis, jurisprudência, NJD e DIAO numa busca só', clique: function () { F.pesquisar(''); } }])
      .concat(F.FERRAMENTAS.map(function (f) { return { ic: f.ic, nome: f.nome, desc: f.desc, url: f.url, ativo: f.id === atual }; })));
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-f34-ferramentas]'); if (b) { e.preventDefault(); F.abrirFerramentas(); }
  });

  // ---------------------------------------------------------------- barra inferior (celular)
  F.barra = function (itens) {
    var nav = document.getElementById('f34-barra');
    if (!nav) { nav = document.createElement('nav'); nav.id = 'f34-barra'; nav.className = 'f34-barra'; nav.setAttribute('aria-label', 'Navegação'); document.body.appendChild(nav); }
    nav._itens = itens;
    nav.innerHTML = itens.map(function (it, i) {
      return '<button data-i="' + i + '"' + (it.ativo ? ' class="ativo" aria-current="page"' : '') + (it.id ? ' data-id="' + esc(it.id) + '"' : '') + '><span class="f34-ic">' + it.ic + '</span><span class="f34-txt">' + esc(it.txt) + '</span>' +
        (it.selo ? '<i class="f34-selo">' + esc(it.selo) + '</i>' : '') + '</button>';
    }).join('');
    if (!nav._ligado) {
      nav._ligado = true;
      nav.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (b) acionar(nav._itens[+b.dataset.i]); });
    }
    document.body.classList.add('f34-com-barra');
  };
  F.marcarBarra = function (id) {
    Array.prototype.forEach.call(document.querySelectorAll('#f34-barra button'), function (b) { var on = b.dataset.id === id; b.classList.toggle('ativo', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  };

  // ---------------------------------------------------------------- painel livre (HTML próprio)
  F.painel = function (titulo, html, aoClicar) {
    F.fecharFolha();
    fundo = document.createElement('div'); fundo.className = 'f34-fundo';
    fundo.innerHTML = '<div class="f34-folha" role="dialog" aria-label="' + esc(titulo) + '"><div class="f34-folha-cab"><b>' + esc(titulo) + '</b><button class="f34-x" aria-label="Fechar">✕</button></div>' + html + '</div>';
    document.body.appendChild(fundo);
    fundo.addEventListener('click', function (e) {
      if (e.target === fundo || e.target.closest('.f34-x')) return F.fecharFolha();
      if (aoClicar) aoClicar(e);
    });
    var x = fundo.querySelector('.f34-x'); if (x) x.focus();
  };
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } } };
  F.LS = LS;

  // ---------------------------------------------------------------- acessibilidade: letra, contraste
  var ESC = [1, 1.12, 1.25, 1.4], AC = LS.get('f34-acess', { esc: 0, contraste: false });
  function aplicarAcess() {
    var h = document.documentElement;
    h.style.zoom = ESC[AC.esc] === 1 ? '' : String(ESC[AC.esc]);
    h.classList.toggle('f34-contraste', !!AC.contraste);
  }
  aplicarAcess();
  F.abrirAcess = function () {
    var html = '<div class="f34-acess"><p class="f34-rot">Tamanho da letra</p><div class="f34-seg">' +
      ['A', 'A+', 'A++', 'A+++'].map(function (t, i) { return '<button data-esc="' + i + '"' + (AC.esc === i ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + ' style="font-size:' + (14 + i * 3) + 'px">' + t + '</button>'; }).join('') + '</div>' +
      '<p class="f34-rot">Contraste</p><div class="f34-seg"><button data-ct="0"' + (!AC.contraste ? ' class="on"' : '') + '>Normal</button><button data-ct="1"' + (AC.contraste ? ' class="on"' : '') + '>Alto contraste (sol forte)</button></div>' +
      '<p class="f34-rot">Leitura em voz alta</p><p class="f34-txt">Toque em <b>🔊</b> ao lado das respostas para ouvir o texto. Toque de novo para parar.</p>' +
      '<div class="f34-seg">' + (F._tour ? '<button data-ac="tour">🧭 Ver o tour de novo</button>' : '') + (F._nov ? '<button data-ac="nov">✨ O que mudou</button>' : '') + '</div></div>';
    F.painel('Acessibilidade', html, function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.esc != null) { AC.esc = +b.dataset.esc; LS.set('f34-acess', AC); aplicarAcess(); F.abrirAcess(); }
      if (b.dataset.ct != null) { AC.contraste = b.dataset.ct === '1'; LS.set('f34-acess', AC); aplicarAcess(); F.abrirAcess(); }
      if (b.dataset.ac === 'tour') { F.fecharFolha(); F._tour(true); }
      if (b.dataset.ac === 'nov') { F.fecharFolha(); F._nov(true); }
    });
  };

  // ---------------------------------------------------------------- leitura em voz alta
  var falando = null;
  function limparFala(t) {
    return String(t || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️]/gu, ' ').replace(/[*_~#>]/g, ' ')
      .replace(/\bart\.\s*/gi, 'artigo ').replace(/\bnº\s*/gi, 'número ').replace(/§/g, 'parágrafo ').replace(/\bCia\b/g, 'Companhia').replace(/\bBPM\b/g, 'B P M').replace(/\s+/g, ' ').trim();
  }
  F.ler = function (texto, botao) {
    if (!('speechSynthesis' in window)) { alertaCurto('Este navegador não lê textos em voz alta.'); return; }
    var ss = window.speechSynthesis;
    if (falando) { ss.cancel(); var era = falando; falando = null; marcar(era, false); if (era === botao) return; }
    var u = new SpeechSynthesisUtterance(limparFala(texto)); u.lang = 'pt-BR'; u.rate = 1.02;
    var v = ss.getVoices().filter(function (x) { return /^pt(-|_)BR/i.test(x.lang); })[0] || ss.getVoices().filter(function (x) { return /^pt/i.test(x.lang); })[0]; if (v) u.voice = v;
    u.onend = u.onerror = function () { if (falando === botao) { marcar(botao, false); falando = null; } };
    falando = botao || true; marcar(botao, true); ss.speak(u);
  };
  function marcar(b, on) { if (b && b.nodeType) { b.classList.toggle('falando', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = on ? 'Parar a leitura' : 'Ouvir em voz alta'; } }
  function alertaCurto(t) { var d = document.createElement('div'); d.className = 'f34-aviso'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }
  F.botaoLer = function (alvo, extraCls) { return '<button type="button" class="f34-ler' + (extraCls ? ' ' + extraCls : '') + '" data-f34-ler="' + esc(alvo || '') + '" title="Ouvir em voz alta" aria-label="Ouvir em voz alta" aria-pressed="false">🔊</button>'; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-f34-ler]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var sel = b.getAttribute('data-f34-ler'), el = sel ? document.querySelector(sel) : b.closest('[data-f34-bloco]') || b.parentElement;
    if (!el) return;
    var c = el.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll('button,.f34-nao-ler'), function (x) { x.remove(); });
    F.ler(c.innerText || c.textContent, b);
  }, true);

  // ---------------------------------------------------------------- novidades ("o que mudou")
  F.novidades = function (chave, versao, itens) {
    F._nov = function (forcar) {
      if (!forcar && LS.get(chave, '') === versao) return;
      LS.set(chave, versao);
      F.painel('O que mudou', '<p class="f34-txt"><b>Versão ' + esc(versao) + '</b></p><ul class="f34-nov">' + itens.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul><div class="f34-seg"><button class="on" data-ok>Entendi</button></div>',
        function (e) { if (e.target.closest('[data-ok]')) F.fecharFolha(); });
    };
    return F._nov;
  };

  // ---------------------------------------------------------------- tour de primeira visita
  var tourEl = null;
  F.tour = function (chave, passos) {
    F._tour = function (forcar) {
      if (!forcar && LS.get(chave, false)) return false;
      LS.set(chave, true);
      var ps = passos.filter(function (p) { var el = p.sel ? document.querySelector(p.sel) : null; return !p.sel || (el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'); });
      if (!ps.length) return false;
      var i = 0;
      function fim() { if (tourEl) { tourEl.remove(); tourEl = null; } document.removeEventListener('keydown', tecla); }
      function tecla(e) { if (e.key === 'Escape') fim(); if (e.key === 'ArrowRight') ir(i + 1); if (e.key === 'ArrowLeft') ir(i - 1); }
      function ir(n) {
        if (n >= ps.length) return fim(); if (n < 0) return; i = n;
        var p = ps[i], el = p.sel ? document.querySelector(p.sel) : null;
        if (!tourEl) { tourEl = document.createElement('div'); tourEl.className = 'f34-tour'; document.body.appendChild(tourEl); document.addEventListener('keydown', tecla); }
        if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
        var r = el ? el.getBoundingClientRect() : null, z = parseFloat(document.documentElement.style.zoom) || 1;
        var furo = r ? '<div class="f34-furo" style="left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px"></div>' : '<div class="f34-furo f34-sem"></div>';
        var baixo = !r || r.top < window.innerHeight / z / 2;
        var top = r ? (baixo ? r.bottom + 14 : null) : null, bottom = r && !baixo ? (window.innerHeight / z - r.top + 14) : null;
        var left = r ? Math.max(10, Math.min(r.left, window.innerWidth / z - 330)) : null;
        tourEl.innerHTML = furo + '<div class="f34-balao" role="dialog" aria-live="polite" style="' + (r ? 'left:' + left + 'px;' + (top != null ? 'top:' + top + 'px' : 'bottom:' + bottom + 'px') : 'left:50%;top:50%;transform:translate(-50%,-50%)') + '">' +
          '<small>' + (i + 1) + ' de ' + ps.length + '</small><b>' + esc(p.titulo) + '</b><p>' + p.texto + '</p>' +
          '<div class="f34-seg">' + (i ? '<button data-t="-1">Voltar</button>' : '<button data-t="x">Pular</button>') + '<button class="on" data-t="1">' + (i === ps.length - 1 ? 'Começar a usar' : 'Próximo') + '</button></div></div>';
        var bal = tourEl.querySelector('.f34-balao'), vh = window.innerHeight / z, bh = bal.offsetHeight;
        if (r) { var t0 = top != null ? top : vh - bottom - bh; t0 = Math.max(10, Math.min(t0, vh - bh - 10)); bal.style.top = t0 + 'px'; bal.style.bottom = 'auto'; }
        tourEl.onclick = function (e) { var b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'x') fim(); else ir(i + +b.dataset.t); };
        var bt = tourEl.querySelector('[data-t="1"]'); if (bt) bt.focus();
      }
      ir(0); return true;
    };
    return F._tour;
  };

  // botão "Aa" ao lado do botão Ferramentas, em todos os sites
  function botaoAcess() {
    var fb = document.querySelector('[data-f34-ferramentas]'); if (!fb || document.querySelector('[data-f34-acess]')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'f34-btn-ferr f34-btn-aa'; b.setAttribute('data-f34-acess', ''); b.title = 'Acessibilidade: letra, contraste e leitura em voz'; b.setAttribute('aria-label', 'Acessibilidade');
    b.innerHTML = '<span aria-hidden="true">Aa</span>'; fb.parentNode.insertBefore(b, fb);
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-f34-acess]')) { e.preventDefault(); F.abrirAcess(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', botaoAcess); else botaoAcess();

  // ---------------------------------------------------------------- aviso de primeira visita
  F.primeiraVez = function (chave) {
    try { if (localStorage.getItem(chave)) return false; localStorage.setItem(chave, String(Date.now())); return true; } catch (e) { return false; }
  };
})();
