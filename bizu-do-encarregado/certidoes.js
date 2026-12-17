/* Certidões rápidas: modelos prontos (contato telefônico, não comparecimento, diligência sem resultado, recusa em assinar,
   recebimento de mídia e texto livre). O encarregado preenche poucos campos; a certidão sai no padrão do Bizu, fica guardada
   no procedimento (entra nos autos em PDF, na revisão e no relatório) e pode ser baixada em Word. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;

  function hora(h) { var m = String(h || '').match(/^(\d{1,2}):(\d{2})/); return m ? m[1].padStart(2, '0') + 'h' + m[2] + 'min' : (h || '____h____min'); }
  function data(d) { return d ? A.fmt.dataBR(d) : '____/____/______'; }
  function dataExt(d) {
    if (!d) return '____ de __________ de ______';
    var M = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], p = d.split('-');
    return (+p[2]) + ' de ' + M[+p[1] - 1] + ' de ' + p[0];
  }
  function v(id) { var el = $('#' + id); return el ? String(el.value || '').trim() : ''; }
  function ou(x, lac) { return x || '==' + (lac || '__________') + '=='; }
  function ctx() {
    var c = A.contexto ? A.contexto() : {}, d = A.estado.dados, p = A.proc();
    c.ref = c.ref || (p.sigla + (d.portaria ? ' – ' + d.portaria : ''));
    return c;
  }
  function hoje() { var h = new Date(); return h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0'); }
  function nomeProc() { return A.proc().nome; }

  // ---------------------------------------------------------- tipos de certidão
  var RES_CONTATO = [
    ['recusou', 'informou não possuir interesse em prestar depoimento'],
    ['aceitou', 'aceitou comparecer para prestar depoimento'],
    ['naoatendeu', 'não atendeu às ligações'],
    ['inexistente', 'o número informado não pertence à pessoa ou não existe'],
    ['outro', 'outro resultado (descrever)']
  ];
  var TIPOS = {
    contato: {
      rot: '📞 Contato telefônico (testemunha ou outra pessoa)',
      form: function () {
        return '<label>Data do contato<input type="date" id="ct-data" value="' + hoje() + '"></label>' +
          '<label>Indicada(s) por<input type="text" id="ct-ind" placeholder="Ex.: pelo reclamante, Sr. Marcos Augusto dos Santos Carmo, em seu Termo de Declarações de 17/12/2026"></label>' +
          '<label>Finalidade do contato<input type="text" id="ct-fin" value="convidá-la(s) a prestar depoimento acerca dos fatos apurados"></label>' +
          '<div id="ct-pessoas"></div><div class="acoes-linha"><button class="btn sec mini" id="ct-mais">➕ Outra pessoa</button></div>';
      },
      depois: function () { addPessoa(); },
      texto: function () {
        var ps = $$('.ct-p').map(function (el, i) {
          var g = function (k) { var x = el.querySelector('[data-c="' + k + '"]'); return x ? String(x.value || '').trim() : ''; };
          var res = g('res'), comp = g('comp'), frase;
          if (res === 'aceitou') frase = 'aceitou comparecer para prestar depoimento' + (comp ? ', ' + comp : '');
          else if (res === 'naoatendeu') frase = 'não atendeu às ligações' + (comp ? ' (' + comp + ')' : '');
          else if (res === 'inexistente') frase = 'o número informado não pertence à pessoa ou não existe' + (comp ? ' (' + comp + ')' : '');
          else if (res === 'outro') frase = ou(comp, 'descrever o resultado');
          else frase = 'informou não possuir interesse em prestar depoimento' + (comp ? ', ' + comp : '');
          return { letra: String.fromCharCode(97 + i), nome: g('nome'), qual: g('qual'), tel: g('tel'), hora: g('hora'), frase: frase };
        }).filter(function (p) { return p.nome; });
        var c = ctx();
        var pl = ps.length > 1, fin = ou(v('ct-fin'), 'finalidade').replace(/-la\(s\)/g, pl ? '-las' : '-la');
        var l = ['> CERTIFICO, para os devidos fins, que, em ' + data(v('ct-data')) + ', realizei contato telefônico com ' + (pl ? 'as pessoas' : 'a pessoa') +
          ' abaixo relacionada' + (pl ? 's' : '') + (v('ct-ind') ? ', indicada' + (pl ? 's ' : ' ') + v('ct-ind') : '') + ', a fim de ' + fin + ', a saber:'];
        ps.forEach(function (p, i) {
          l.push('> ' + p.letra + ') **' + p.nome + '**' + (p.qual ? ', ' + p.qual : '') + ', telefone ' + ou(p.tel, '(__) _ ____-____') + ', contatado(a) às ' + hora(p.hora) + ', que ' + p.frase + (i === ps.length - 1 ? '.' : ';'));
        });
        if (!ps.length) l.push('> a) ==nome==, telefone ==telefone==, contatado(a) às ____h____min, que ==resultado==.');
        l.push('> Na ocasião, identifiquei-me como ' + (A.proc().enc || 'ENCARREGADO').toLowerCase() + ' do presente procedimento (' + c.ref + ').');
        return l;
      }
    },
    naocomp: {
      rot: '🚫 Não comparecimento',
      form: function () {
        return '<label>Quem não compareceu<input type="text" id="nc-quem" placeholder="Ex.: a testemunha Felipe Moreira Martins"></label>' +
          '<label>Notificado(a) em<input type="date" id="nc-notif"></label><label>Meio da notificação<input type="text" id="nc-meio" placeholder="Ex.: pessoalmente / por WhatsApp / por e-mail / via PA"></label>' +
          '<label>Data marcada<input type="date" id="nc-data" value="' + hoje() + '"></label><label>Hora marcada<input type="time" id="nc-hora"></label>' +
          '<label>Aguardado até<input type="time" id="nc-ate"></label>' +
          '<label>Local<input type="text" id="nc-local" value="' + esc(A.estado.dados.local_oitivas || '') + '"></label>' +
          '<label>Finalidade<input type="text" id="nc-fin" value="prestar depoimento acerca dos fatos apurados"></label>' +
          '<label>Justificativa apresentada (deixe em branco se não houve)<input type="text" id="nc-just"></label>';
      },
      texto: function () {
        var j = v('nc-just');
        return ['> CERTIFICO, para os devidos fins, que ' + ou(v('nc-quem'), 'quem') + ', regularmente notificado(a) em ' + data(v('nc-notif')) + (v('nc-meio') ? ', ' + v('nc-meio') : '') +
          ', para comparecer em ' + data(v('nc-data')) + ', às ' + hora(v('nc-hora')) + ', no seguinte local: ' + ou(v('nc-local'), 'local') + ', a fim de ' + ou(v('nc-fin'), 'finalidade') +
          ', não compareceu' + (j ? ', tendo apresentado a seguinte justificativa: ' + j.replace(/\.$/, '') : ' nem apresentou justificativa até a lavratura desta certidão') + (v('nc-ate') ? ', tendo sido aguardado(a) até as ' + hora(v('nc-ate')) : '') + '.'];
      }
    },
    diligencia: {
      rot: '🔎 Diligência sem resultado',
      form: function () {
        return '<label>Data<input type="date" id="dg-data" value="' + hoje() + '"></label><label>Hora<input type="time" id="dg-hora"></label>' +
          '<label>Local<input type="text" id="dg-local" placeholder="Ex.: Av. Américo Vespúcio, nº 878, bairro Aparecida, Belo Horizonte/MG"></label>' +
          '<label>Objetivo<input type="text" id="dg-obj" placeholder="Ex.: localizar a testemunha Peterson Mrad Pedra / obter imagens de câmeras de segurança"></label>' +
          '<label>O que ocorreu<textarea id="dg-res" rows="3" placeholder="Ex.: o estabelecimento estava fechado e os vizinhos informaram desconhecer o paradeiro…"></textarea></label>';
      },
      texto: function () {
        return ['> CERTIFICO, para os devidos fins, que, em ' + data(v('dg-data')) + ', às ' + hora(v('dg-hora')) + ', compareci ao seguinte local: ' + ou(v('dg-local'), 'local') + ', com a finalidade de ' + ou(v('dg-obj'), 'objetivo') +
          ', não sendo possível atingir essa finalidade, uma vez que ' + ou(v('dg-res'), 'descrever o que ocorreu').replace(/\.$/, '') + '.'];
      }
    },
    recusa: {
      rot: '✍️ Recusa em assinar',
      form: function () {
        return '<label>Quem se recusou<input type="text" id="rc-quem" placeholder="Ex.: o reclamante, Sr. Fulano de Tal"></label>' +
          '<label>Documento<input type="text" id="rc-doc" placeholder="Ex.: Termo de Declarações lavrado nesta data"></label>' +
          '<label>Data<input type="date" id="rc-data" value="' + hoje() + '"></label><label>Hora<input type="time" id="rc-hora"></label>' +
          '<label>Motivo alegado (opcional)<input type="text" id="rc-mot"></label>' +
          '<label>1ª testemunha da recusa (posto e nome)<input type="text" id="rc-t1"></label><label>2ª testemunha da recusa (posto e nome)<input type="text" id="rc-t2"></label>';
      },
      texto: function () {
        return ['> CERTIFICO, para os devidos fins, que, em ' + data(v('rc-data')) + ', às ' + hora(v('rc-hora')) + ', ' + ou(v('rc-quem'), 'quem') + ', após a leitura do(a) ' + ou(v('rc-doc'), 'documento') +
          ', recusou-se a assiná-lo(a)' + (v('rc-mot') ? ', alegando ' + v('rc-mot') : ', sem apresentar motivo') + ', o que foi presenciado pelas testemunhas abaixo identificadas, que também assinam esta certidão.'];
      },
      assinaturas: function () { return ['@ ' + ou(v('rc-t1'), '1ª testemunha') + ' | TESTEMUNHA', '@ ' + ou(v('rc-t2'), '2ª testemunha') + ' | TESTEMUNHA']; }
    },
    midia: {
      rot: '💾 Recebimento de mídia (com hash)',
      form: function () {
        return '<label>Arquivo original (opcional: calcula o hash e a duração aqui no aparelho)<input type="file" id="md2-arq" accept="video/*,audio/*,image/*"></label><p class="muted" id="md2-info"></p>' +
          '<label>Data do recebimento<input type="date" id="md2-data" value="' + hoje() + '"></label>' +
          '<label>Recebida de<input type="text" id="md2-orig" placeholder="Ex.: o reclamante, Sr. Marcos Augusto dos Santos Carmo"></label>' +
          '<label>Conteúdo<input type="text" id="md2-cont" placeholder="Ex.: trechos da filmagem de 27/11/2026, relativa à atuação policial nas proximidades da Adega MP Royal Gold"></label>' +
          '<label>Nome do arquivo na mídia<input type="text" id="md2-nome"></label><label>Duração<input type="text" id="md2-dur" placeholder="Ex.: 1min04s"></label>' +
          '<label>Hash SHA-256<input type="text" id="md2-hash"></label><label>Tipo de mídia<input type="text" id="md2-tipo" value="CD"></label>';
      },
      texto: function () {
        return ['> CERTIFICO, para os devidos fins, que, em ' + data(v('md2-data')) + ', recebi d' + (/^(o|a|os|as)\s/i.test(v('md2-orig')) ? '' : 'e ') + ou(v('md2-orig'), 'origem') + ', arquivo digital contendo ' + ou(v('md2-cont'), 'conteúdo') +
          ' (arquivo "' + ou(v('md2-nome'), 'nome do arquivo') + '"' + (v('md2-dur') ? ', com duração de ' + v('md2-dur') : '') + (v('md2-hash') ? '; hash SHA-256: ' + v('md2-hash') : '') + '), o qual foi gravado em ' + (v('md2-tipo') || 'mídia') +
          ' e juntado aos presentes autos às fls. ____.', '> O hash acima permite verificar, a qualquer tempo, que o arquivo juntado não foi alterado.'];
      }
    },
    livre: {
      rot: '📝 Texto livre',
      form: function () {
        return '<label>O que certificar (escreva do seu jeito)<textarea id="lv-txt" rows="5" placeholder="Ex.: liguei pro Felipe hoje 11h30 e ele disse que não quer depor pq tem medo de represália"></textarea></label>' +
          (A.pref.ia !== 'off' ? '<div class="acoes-linha"><button class="btn sec mini" id="lv-ia">✨ Melhorar a redação com IA</button></div>' : '');
      },
      texto: function () {
        var t = v('lv-txt').replace(/^certifico,?\s*(para os devidos fins,?\s*)?(que\s*)?/i, '');
        var corpo = ou(t, 'descrever o que se certifica').replace(/\.$/, '');
        return ['> CERTIFICO, para os devidos fins, que' + (/^(em|no|na|nesta|neste|hoje|às|ao)\b/i.test(corpo) ? ', ' : ' ') + corpo + '.'];
      }
    }
  };

  function addPessoa() {
    var box = $('#ct-pessoas'); if (!box) return;
    var div = document.createElement('div'); div.className = 'ct-p imp-item';
    div.innerHTML = '<label>Nome<input type="text" data-c="nome"></label><label>Qualificação (opcional)<input type="text" data-c="qual" placeholder="Ex.: nascido em 08/10/1991, CPF nº 101.859.406-09"></label>' +
      '<label>Telefone<input type="text" data-c="tel" placeholder="(31) 9 0000-0000"></label><label>Hora do contato<input type="time" data-c="hora"></label>' +
      '<label>Resultado<select data-c="res">' + RES_CONTATO.map(function (r) { return '<option value="' + r[0] + '">' + esc(r[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label>Complemento (opcional)<input type="text" data-c="comp" placeholder="Ex.: ficando agendada a oitiva para 19/12/2026, às 14h00min / 3 tentativas"></label>';
    box.appendChild(div);
  }
  /* Monta a certidão completa (marcação do Bizu) a partir do formulário */
  function montar(tipo) {
    var T = TIPOS[tipo], c = ctx();
    var l = ['# CERTIDÃO', '.', '| **Referência:** ' + c.ref, '.'].concat(T.texto()).concat(['> O referido é verdade e dou fé.', '-> ' + (c.fecho || 'Quartel em ____, ____.'), '.', '.']);
    if (T.assinaturas) l = l.concat(T.assinaturas()).concat(['.']);
    l.push('@ ' + (c.encarregado_ass || '==encarregado==') + ' | ' + (A.proc().enc || 'ENCARREGADO'));
    return A.marcacaoParaPars(l.join('\n'));
  }
  function htmlPars(pars) {
    return pars.map(function (p) {
      var txt = A.textoPar(p);
      return '<p class="' + [p.a, p.i ? 'ind' : '', /^_{10,}$/.test(txt.trim()) ? 'ass' : ''].join(' ') + '">' + p.s.map(function (s) { var t = esc(s.t); if (s.b) t = '<b>' + t + '</b>'; return s.hl ? '<mark>' + t + '</mark>' : t; }).join('') + '</p>';
    }).join('');
  }
  function lista() { return (A.estado.certidoes = A.estado.certidoes || []); }
  function tituloCert(tipo) {
    var base = { contato: 'Certidão de contato telefônico', naocomp: 'Certidão de não comparecimento', diligencia: 'Certidão de diligência', recusa: 'Certidão de recusa em assinar', midia: 'Certidão de recebimento de mídia', livre: 'Certidão' }[tipo];
    var extra = tipo === 'contato' ? $$('.ct-p [data-c="nome"]').map(function (i) { return i.value.trim().split(' ')[0]; }).filter(Boolean).join(' e ') : tipo === 'naocomp' ? v('nc-quem') : tipo === 'recusa' ? v('rc-quem') : '';
    if (extra) { var sr = extra.match(/\bSra?\.?\s+(.+)$/); extra = sr ? sr[1] : extra.replace(/^(a|o)\s+(testemunha|reclamante|declarante)?\s*,?\s*/i, ''); }
    return base + (extra ? ' – ' + extra : '');
  }
  function baixarWord(titulo, pars) {
    var nome = (titulo + ' - ' + A.proc().sigla).replace(/[^0-9A-Za-zÀ-ÿ .\-_]+/g, '').replace(/\s+/g, ' ').trim() + '.docx';
    A.baixarArquivo(nome, A.gerarDocx(null, { pars: pars }), A.MIME_DOCX);
  }


  // ---------------------------------------------------------- ler fotos e arquivos e preencher os campos
  var ESQUEMA = {
    contato: '{"indicadas_por":"pelo reclamante, Sr. Nome Completo","pessoas":[{"nome":"","qualificacao":"nascido(a) em dd/mm/aaaa, natural de Cidade/UF, filho(a) de PAI e de MÃE, CPF nº 000.000.000-00, RG nº …","telefone":""}]}',
    naocomp: '{"quem":"","notif":"AAAA-MM-DD","meio":"","data":"AAAA-MM-DD","hora":"HH:MM","ate":"HH:MM","local":"","finalidade":"","justificativa":""}',
    diligencia: '{"data":"AAAA-MM-DD","hora":"HH:MM","local":"","objetivo":"","resultado":""}',
    recusa: '{"quem":"","doc":"","data":"AAAA-MM-DD","hora":"HH:MM","motivo":"","t1":"","t2":""}',
    midia: '{"data":"AAAA-MM-DD","origem":"","conteudo":"","arquivo":"","duracao":"","tipo":""}',
    livre: '{"texto":""}'
  };
  var CAMPOS = {
    naocomp: { quem: 'nc-quem', notif: 'nc-notif', meio: 'nc-meio', data: 'nc-data', hora: 'nc-hora', ate: 'nc-ate', local: 'nc-local', finalidade: 'nc-fin', justificativa: 'nc-just' },
    diligencia: { data: 'dg-data', hora: 'dg-hora', local: 'dg-local', objetivo: 'dg-obj', resultado: 'dg-res' },
    recusa: { quem: 'rc-quem', doc: 'rc-doc', data: 'rc-data', hora: 'rc-hora', motivo: 'rc-mot', t1: 'rc-t1', t2: 'rc-t2' },
    midia: { data: 'md2-data', origem: 'md2-orig', conteudo: 'md2-cont', arquivo: 'md2-nome', duracao: 'md2-dur', tipo: 'md2-tipo' },
    livre: { texto: 'lv-txt' }
  };
  function jpg(file) {
    return createImageBitmap(file).then(function (bm) {
      var s = Math.min(1, 1800 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.85); });
    });
  }
  function b64(blob) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.readAsDataURL(blob); }); }
  function lerJSON(t) { t = String(t || ''); var i = t.indexOf('{'), f = t.lastIndexOf('}'); try { return JSON.parse(t.slice(i, f + 1)); } catch (e) { return null; } }
  /* Envia o pedido com as imagens à IA escolhida: Claude da conta (lotes de 4) ou Gemini grátis (todas de uma vez) */
  function iaComImagens(pedido, imgs) {
    var conta = A.pref.ia === 'conta' && window.claude && window.claude.use;
    if (conta) {
      return window.claude.use('sample').then(function (sample) {
        var lotes = []; for (var i = 0; i < Math.max(1, imgs.length); i += 4) lotes.push(imgs.slice(i, i + 4));
        var seq = Promise.resolve(), res = [];
        lotes.forEach(function (l, k) {
          seq = seq.then(function () {
            return sample(pedido + (lotes.length > 1 ? '\n(Imagens ' + (k * 4 + 1) + ' a ' + (k * 4 + l.length) + ' de ' + imgs.length + '.)' : ''), { images: l.length ? l : undefined, modelTier: 'default' }).then(function (r) { res.push(lerJSON(r && r.text)); });
          });
        });
        return seq.then(function () { return res.filter(Boolean); });
      });
    }
    if (!A.PROXY_SITE) return Promise.reject(new Error('Leitura de imagens indisponível com a IA escolhida.'));
    return Promise.all(imgs.slice(0, 12).map(b64)).then(function (ds) {
      var parts = [{ text: pedido }].concat(ds.map(function (d) { return { inlineData: { mimeType: 'image/jpeg', data: d } }; }));
      var ir = function (modelo) {
        var lite = modelo === 'gemini-flash-lite-latest', ctl = window.AbortController ? new AbortController() : null;
        var relogio = ctl && setTimeout(function () { ctl.abort(); }, lite ? 110000 : 50000);   // modelo principal travado → tenta o reserva
        return fetch(A.PROXY_SITE, { method: 'POST', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelo: modelo, contents: [{ role: 'user', parts: parts }] }) }).then(function (r) {
          clearTimeout(relogio);
          if ((r.status === 429 || r.status >= 500) && modelo !== 'gemini-flash-lite-latest') return ir('gemini-flash-lite-latest');
          if (!r.ok) throw new Error('O Gemini grátis não conseguiu ler agora (erro ' + r.status + ').');
          return r.json().then(function (j) { var c = ((j.candidates || [])[0] || {}).content; return [lerJSON(c ? c.parts.map(function (p) { return p.text || ''; }).join('') : '')].filter(Boolean); });
        }, function (e) {
          clearTimeout(relogio);
          if (!lite) return ir('gemini-flash-lite-latest');
          throw new Error(e && e.name === 'AbortError' ? 'O Gemini grátis demorou demais para responder. Tente de novo em alguns minutos.' : 'Sem conexão com a IA agora.');
        });
      };
      return ir('gemini-flash-latest');
    });
  }
  function juntarRespostas(l) {
    var out = {};
    l.forEach(function (o) {
      Object.keys(o).forEach(function (k) {
        if (Array.isArray(o[k])) out[k] = (out[k] || []).concat(o[k]);
        else if (o[k] && !out[k]) out[k] = o[k];
      });
    });
    if (out.pessoas) {   // mesma pessoa vinda de imagens diferentes (ex.: tela do sistema + termo com o telefone)
      var m = {};
      out.pessoas.forEach(function (p) {
        var k = String(p.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(' ')[0]; if (!k) return;
        m[k] = m[k] || {}; Object.keys(p).forEach(function (c) { if (p[c] && (!m[k][c] || String(p[c]).length > String(m[k][c]).length)) m[k][c] = p[c]; });
      });
      out.pessoas = Object.keys(m).map(function (k) { return m[k]; });
    }
    return out;
  }
  function particulas(t) { return t ? String(t).replace(/([A-ZÀ-Ý][a-zà-ÿ]+) (De|Da|Do|Dos|Das|Di|Du|E) (?=[A-ZÀ-Ý])/g, function (m, a, b) { return a + ' ' + b.toLowerCase() + ' '; }) : t; }
  function preencherCampos(tipo, j) {
    if (tipo === 'contato') {
      if (j.indicadas_por && !v('ct-ind')) $('#ct-ind').value = /^(pel[oa]s?|por)\b/i.test(j.indicadas_por.trim()) ? j.indicadas_por.trim() : 'pelo(a) Sr(a). ' + j.indicadas_por.trim();
      (j.pessoas || []).forEach(function (p) {
        var blocos = $$('.ct-p'), alvo = blocos.filter(function (b) {
          var n = b.querySelector('[data-c="nome"]').value.trim().toLowerCase(); return n && p.nome && n.split(' ')[0] === String(p.nome).toLowerCase().split(' ')[0];
        })[0] || blocos.filter(function (b) { return !b.querySelector('[data-c="nome"]').value.trim(); })[0];
        if (!alvo) { addPessoa(); blocos = $$('.ct-p'); alvo = blocos[blocos.length - 1]; }
        [['nome', particulas(p.nome)], ['qual', particulas(p.qualificacao)], ['tel', p.telefone]].forEach(function (x) { var el = alvo.querySelector('[data-c="' + x[0] + '"]'); if (x[1] && !el.value.trim()) el.value = x[1]; });
      });
    } else {
      var mapa = CAMPOS[tipo] || {};
      Object.keys(mapa).forEach(function (k) { var el = $('#' + mapa[k]); if (el && j[k] && !String(el.value).trim()) el.value = j[k]; });
    }
    previa();
  }
  function extrair() {
    var files = Array.prototype.slice.call($('#ct-arqs').files), tipo = v('ct-tipo'), st = $('#ct-ext-st');
    if (!files.length) { A.toast('Envie as fotos ou os arquivos primeiro.'); return; }
    if (A.pref.ia === 'off' || A.pref.ia === 'copiar') { A.toast('Para ler fotos, escolha uma IA automática no seletor (Gemini grátis ou Claude da sua conta).', 7000); return; }
    var imgs = files.filter(function (f) { return /^image\//.test(f.type); }), docs = files.filter(function (f) { return !/^image\//.test(f.type); });
    var b = $('#ct-extrair'); b.disabled = true; st.textContent = '⏳ Lendo ' + files.length + ' arquivo(s)…';
    Promise.all([docs.length && A.lerArquivosImportacao ? A.lerArquivosImportacao(docs) : Promise.resolve(''), Promise.all(imgs.map(jpg))]).then(function (r) {
      var pedido = 'Você auxilia o encarregado de um procedimento da PMMG a lavrar uma CERTIDÃO (' + TIPOS[tipo].rot.replace(/^\S+\s/, '') + '). ' +
        'Extraia dos arquivos (fotos de telas de sistemas como o Datahub/REDS, termos de declarações, documentos) os dados que preenchem os campos abaixo. ' +
        'Regras: não invente; deixe vazio ("") o que não constar; nomes em letras normais (ex.: Felipe Moreira Martins), nunca tudo em maiúsculas; na filiação, o PAI antes da MÃE; ' +
        'CPF no formato 000.000.000-00; datas AAAA-MM-DD e horas HH:MM nos campos de data/hora; telefone no formato (31) 9 0000-0000. ' +
        'Se um telefone ou outro dado de uma pessoa aparecer em outro documento (ex.: no termo de declarações), associe-o à pessoa certa pelo nome. Responda SOMENTE com JSON neste formato: ' + ESQUEMA[tipo] +
        (r[0] ? '\n\nTEXTO DOS DOCUMENTOS:\n' + String(r[0]).slice(0, 60000) : '');
      st.textContent = '⏳ A IA está lendo ' + (imgs.length ? imgs.length + ' imagem(ns)' : 'os documentos') + '…';
      return iaComImagens(pedido, r[1].filter(Boolean));
    }).then(function (l) {
      var j = juntarRespostas(l); if (!Object.keys(j).length) throw new Error('A IA não conseguiu ler os dados. Tente uma foto mais nítida.');
      preencherCampos(tipo, j); st.textContent = '✔ Campos preenchidos com os dados lidos. Confira na prévia e complete o que faltar (hora do contato, resultado etc.).';
    }).catch(function (e) { st.textContent = '⚠️ ' + (e.message || e); }).then(function () { b.disabled = false; });
  }

  // ---------------------------------------------------------- tela
  A.abrirCertidoes = function () {
    if (!A.estado) { A.toast('Abra um procedimento primeiro.'); return; }
    A.abrirJanela('<h2>📜 Certidões rápidas</h2><p class="muted">Escolha o tipo, preencha os campos e confira a prévia. A certidão fica guardada neste procedimento (entra nos autos em PDF, na revisão e no relatório) e pode ser baixada em Word.</p>' +
      '<label>Tipo de certidão<select id="ct-tipo">' + Object.keys(TIPOS).map(function (k) { return '<option value="' + k + '">' + TIPOS[k].rot + '</option>'; }).join('') + '</select></label>' +
      '<div class="imp-item"><label>📷 Preencher a partir de fotos ou arquivos (telas do sistema, termos, documentos)<input type="file" id="ct-arqs" multiple accept="image/*,.pdf,application/pdf,.docx,.odt,.txt"></label>' +
      '<label class="ia-linha-sel">IA: <span class="ia-sel-slot">' + A.htmlSeletorIA() + '</span></label>' +
      '<div class="acoes-linha"><button class="btn sec mini" id="ct-extrair">✨ Ler e preencher os campos</button></div><p class="muted" id="ct-ext-st"></p></div>' +
      '<div id="ct-form"></div><h3>Prévia</h3><div class="folha imp-folha" id="ct-previa"></div>' +
      '<div class="acoes-linha"><button class="btn" id="ct-guardar">💾 Guardar no procedimento</button><button class="btn sec" id="ct-word">⬇ Baixar em Word</button></div>' +
      '<h3>Certidões deste procedimento</h3><div id="ct-lista"></div>');
    trocarTipo(); desenharLista(); A.atualizarSeletoresIA && A.atualizarSeletoresIA();
  };
  function trocarTipo() {
    var t = v('ct-tipo') || 'contato'; $('#ct-form').innerHTML = TIPOS[t].form(); if (TIPOS[t].depois) TIPOS[t].depois(); previa();
  }
  function previa() { var el = $('#ct-previa'); if (el) el.innerHTML = htmlPars(montar(v('ct-tipo') || 'contato')); }
  function desenharLista() {
    var el = $('#ct-lista'); if (!el) return; var l = lista();
    el.innerHTML = l.length ? l.map(function (c, k) {
      return '<div class="imp-item"><b>' + esc(c.titulo) + '</b> <small class="muted">' + new Date(c.quando).toLocaleString('pt-BR') + '</small>' +
        '<div class="acoes-linha"><button class="btn sec mini" data-ct-word="' + k + '">⬇ Word</button><button class="btn sec mini" data-ct-del="' + k + '">🗑 Apagar</button></div></div>';
    }).join('') : '<p class="muted">Nenhuma certidão guardada ainda.</p>';
  }
  /* Para os autos em PDF, a revisão e o relatório */
  A.certidoesDoProc = function () { return A.estado ? lista() : []; };

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'abrir-certidoes') A.abrirCertidoes();
    else if (b.id === 'ct-mais') { addPessoa(); previa(); }
    else if (b.id === 'ct-extrair') extrair();
    else if (b.id === 'ct-guardar' || b.id === 'ct-word') {
      var t = v('ct-tipo'), pars = montar(t), tit = tituloCert(t);
      if (b.id === 'ct-word') { baixarWord(tit, pars); return; }
      lista().push({ tipo: t, titulo: tit, pars: pars, quando: Date.now() }); A.salvar(); desenharLista();
      A.toast('Certidão guardada no procedimento.' + (pars.some(function (p) { return p.s.some(function (s) { return s.hl; }); }) ? ' Ainda há campos em amarelo: confira.' : ''), 5000);
    }
    else if (b.dataset.ctWord) { var c = lista()[+b.dataset.ctWord]; baixarWord(c.titulo, c.pars); }
    else if (b.dataset.ctDel) {
      var k = +b.dataset.ctDel;
      A.confirmar('Apagar a certidão "' + lista()[k].titulo + '"?', function () { lista().splice(k, 1); A.salvar(); desenharLista(); });
    }
    else if (b.id === 'lv-ia') {
      var txt = v('lv-txt'); if (!txt) { A.toast('Escreva o que certificar.'); return; }
      var mapa = A.pref.anonimizar ? A.mapaAnonimizacao() : [];
      var cmd = { sistema: 'Você é encarregado de procedimentos da PMMG. Reescreva o relato do encarregado como o corpo de uma CERTIDÃO, em primeira pessoa (o encarregado certifica), linguagem formal, norma culta, datas dd/mm/aaaa e horas 00h00min. ' +
        'NÃO acrescente fatos, nomes, datas ou horários que não estejam no relato; o que faltar, escreva [COMPLETAR: …]. Devolva SOMENTE o texto que vem depois de "CERTIFICO, para os devidos fins, que", sem essa expressão, em um único parágrafo.', usuario: A.pref.anonimizar ? A.anonimizar('RELATO: ' + txt, mapa) : 'RELATO: ' + txt, mapa: mapa, json: false };
      if (A.pref.ia === 'copiar') { A.toast('No modo copiar e colar, escreva o texto final direto na caixa.', 6000); return; }
      b.disabled = true;
      A.chamarIA(cmd).then(function (r) { $('#lv-txt').value = (A.pref.anonimizar ? A.desanonimizar(r, mapa) : r).trim().replace(/^["“]|["”]$/g, ''); previa(); })
        .catch(function (er) { A.toast(er.message || String(er), 7000); }).then(function () { b.disabled = false; });
    }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'ct-tipo') trocarTipo();
    else if (e.target.id === 'md2-arq' && e.target.files[0]) {
      var f = e.target.files[0]; $('#md2-nome').value = f.name; $('#md2-info').textContent = '⏳ Calculando o hash…';
      f.arrayBuffer().then(function (buf) { return crypto.subtle.digest('SHA-256', buf); }).then(function (h) {
        $('#md2-hash').value = Array.prototype.map.call(new Uint8Array(h), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
        $('#md2-info').textContent = '✔ Hash calculado no aparelho (o arquivo não foi enviado).'; previa();
      });
      var el = document.createElement(/^audio/.test(f.type) ? 'audio' : 'video'), u = URL.createObjectURL(f);
      el.preload = 'metadata'; el.onloadedmetadata = function () { if (isFinite(el.duration)) { var t = Math.round(el.duration); $('#md2-dur').value = Math.floor(t / 60) + 'min' + String(t % 60).padStart(2, '0') + 's'; previa(); } URL.revokeObjectURL(u); }; el.src = u;
    }
    if (e.target.closest && e.target.closest('#ct-form')) previa();
  });
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('#ct-form')) previa(); });
})();
