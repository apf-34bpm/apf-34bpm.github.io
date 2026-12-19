/* Gerador de Releases 34º BPM – integrações com as outras ferramentas.
   🎖️ Propor recompensa: leva a ocorrência do release para a Proposta de Recompensa.
   No mesmo endereço (apf-34bpm.github.io) vai direto; fora dele (artefato do Claude), copia o texto para colar.
   Usa as funções da página publicadas em window.__R34. Desenvolvido por Arêdes, Asp 26. */
(function () {
  'use strict';
  var R = window.__R34; if (!R) return;
  var $ = R.$, tr = R.tr, msg = R.msg, texto = R.texto;
  var URL_REC = 'https://apf-34bpm.github.io/recompensa/';
  var MESMO = location.hostname === 'apf-34bpm.github.io';
  var ABAS = ['destaque', 'folga', 'turno', 'tco'];
  var ref = $('melhorar'); if (!ref || !ref.parentNode) return;
  var a = document.createElement('a');
  a.className = 'btn ghost'; a.id = 'proporRec'; a.href = MESMO ? '../recompensa/' : URL_REC; a.target = '_blank'; a.rel = 'noopener';
  a.textContent = '🎖️ Propor recompensa'; a.title = 'Leva esta ocorrência para a Proposta de Recompensa da equipe';
  ref.parentNode.insertBefore(a, ref.nextSibling);
  function abaAtual() { var b = document.querySelector('[data-tab][aria-selected=true]'); return b ? b.dataset.tab : 'destaque'; }
  function vis() { a.classList.toggle('hidden', ABAS.indexOf(abaAtual()) < 0); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-tab]')) setTimeout(vis, 0); });
  vis();
  function isoDe(br) { var m = String(br || '').match(/(\d{2})\/(\d{2})\/(\d{2,4})/); if (!m) return ''; var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2] + '-' + m[1]; }
  a.addEventListener('click', function (e) {
    var t = String(texto(abaAtual()) || '').replace(/\*/g, '').trim();
    if (!t || t.length < 60) { e.preventDefault(); msg('st', 'Gere ou preencha o release primeiro: a ocorrência vai para a Proposta de Recompensa.', 'err'); return; }
    var reds = (t.match(/\d{4}-\d{9}-\d{3}/) || [''])[0], data = isoDe((t.match(/DATA(?: FATO| DO FATO|\/HORA)?:\s*([0-9/]+)/i) || [])[1]);
    var hora = ((t.match(/(\d{1,2})h(\d{2})min/) || []).slice(1, 3).join(':')) || '';
    var local = tr((t.match(/LOCAL:\s*([^\n]+)/i) || [])[1] || '').replace(/\.$/, '');
    var unid = tr((t.match(/UNIDADE:\s*([^\n]+)/i) || [])[1] || '');
    var ent = { t: Date.now(), fato: t, reds: reds, data: data, hora: hora.length === 5 ? hora : '', local: local, unid: unid };
    try { localStorage.setItem('recompensa34-entrada', JSON.stringify(ent)); } catch (err) { /* segue pela área de transferência */ }
    if (MESMO) { msg('st', '🎖️ Ocorrência enviada à Proposta de Recompensa (abre em outra aba).', 'ok'); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () {
      msg('st', '🎖️ Texto copiado. Na Proposta de Recompensa, cole em “O que aconteceu” e toque em “Ler o REDS”.', 'ok');
    }).catch(function () { msg('st', 'Abra a Proposta de Recompensa e cole o texto do release em “O que aconteceu”.', ''); });
  });
})();
