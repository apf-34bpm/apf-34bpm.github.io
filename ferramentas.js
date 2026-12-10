/* Ferramentas 34º BPM – peças comuns de interface (Bizu do Encarregado, Sistema APF, Doutrina Operacional)
   Desenvolvido por Arêdes, Asp 26.
   - seletor de ferramentas no cabeçalho  ([data-f34-ferramentas])
   - barra de navegação inferior no celular  (F34.barra(itens))
   - folha "Mais" que sobe de baixo          (F34.folha(titulo, itens))
   Itens: { ic: '📝', txt: 'Dados', clique: '#seletor' | function, ativo: bool, id: 'x' } */
(function () {
  'use strict';
  var F = window.F34 = window.F34 || {};
  F.FERRAMENTAS = [
    { id: 'doutrina', ic: '📚', nome: 'Doutrina Operacional', desc: 'Pesquisa nas normas, Pré-Turno, folders e checklists', url: 'https://apf-34bpm.github.io/doutrina-operacional/#/' },
    { id: 'bizu', ic: '⚖️', nome: 'Bizu do Encarregado', desc: 'Procedimentos administrativos e de PJM, peças e prazos', url: 'https://pedrohenriquerodriguesaredes-prog.github.io/bizu-do-encarregado-34bpm/' },
    { id: 'apf', ic: '🚔', nome: 'Sistema APF', desc: 'Auto de Prisão em Flagrante: roteiro, peças e prazos', url: 'https://apf-34bpm.github.io/' },
    { id: 'releases', ic: '📣', nome: 'Gerador de Releases', desc: 'Releases de ocorrências, TCO, turno, artes e vídeos', url: 'https://claude.ai/artifact/PxndLhRQNx3Hffz1Yaejdk' },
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

  // ---------------------------------------------------------------- seletor de ferramentas
  F.abrirFerramentas = function () {
    var atual = document.documentElement.getAttribute('data-f34') || '';
    F.folha('Ferramentas do 34º BPM', F.FERRAMENTAS.map(function (f) { return { ic: f.ic, nome: f.nome, desc: f.desc, url: f.url, ativo: f.id === atual }; }),
      'Desenvolvido por <b>Arêdes, Asp 26</b>');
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

  // ---------------------------------------------------------------- aviso de primeira visita
  F.primeiraVez = function (chave) {
    try { if (localStorage.getItem(chave)) return false; localStorage.setItem(chave, String(Date.now())); return true; } catch (e) { return false; }
  };
})();
