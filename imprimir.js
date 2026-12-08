(function () {
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function roteiro(t) {
    return window.FASES.map(function (f) {
      var ps = f.passos.filter(function (p) { return p.fluxo.indexOf(t) >= 0; });
      if (!ps.length) return '';
      return '<h3>' + esc(f.titulo) + '</h3><ol>' + ps.map(function (p) { return '<li>' + esc(p.titulo) + (p.opcional ? ' <small>(se for o caso)</small>' : '') + ' <small>– ' + esc(p.quem) + '</small></li>'; }).join('') + '</ol>';
    }).join('');
  }
  function barema(t) { return '<ol class="bar">' + window.BAREMA.filter(function (b) { return b.f.indexOf(t) >= 0; }).map(function (b) { return '<li>' + esc(b.t) + '</li>'; }).join('') + '</ol>'; }
  var r = window.REMESSA;
  document.getElementById('conteudo').innerHTML =
    '<div class="cols"><div><h2 class="n">NÃO RATIFICADOR (mais comum)</h2>' + roteiro('N') + '</div><div><h2 class="r">RATIFICADOR</h2>' + roteiro('R') + '</div></div>' +
    '<div class="box"><b>Prazos:</b> Nota de Culpa 24h (só R) · Remessa à AJME 24h · Cópia à Defensoria 24h (sem defensor) · Diligências do art. 246: máx. 120h.<br>' +
    '<b>Remessa:</b> ' + esc(r.expediente) + ' ' + r.telExpediente.map(esc).join(' · ') + '<br>' + esc(r.plantao) + ' ' + r.telPlantao.map(esc).join(' · ') + '<br><small>' + esc(r.fonte) + '</small></div>' +
    '<div class="q"><h2>CONFERÊNCIA FINAL (BAREMA) – marque cada item antes da remessa</h2><div class="cols"><div><h2 class="n">NÃO RATIFICADOR</h2>' + barema('N') + '</div><div><h2 class="r">RATIFICADOR</h2>' + barema('R') + '</div></div></div>';
  document.getElementById('imp').onclick = function () { window.print(); };
})();
