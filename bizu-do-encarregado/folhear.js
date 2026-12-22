/* Folheie os autos (processo fictício montado com as nossas próprias peças), relatórios por tipo de fato e conferência de hash.
   Tudo é gerado no aparelho; os casos são inventados e nunca são gravados no estado do procedimento. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, $$ = A.$$, esc = A.esc;

  // ================================================================ 1) FOLHEIE OS AUTOS
  // caso: dados fictícios · cenas: [rótulo, ids incluídos (opcionais), ids retirados (obrigatórios)]
  var G = { enc: { posto: '2º Ten', nome: 'HENRIQUE MODELO DOS SANTOS', num: '111.111-1', unidade: '1ª Cia/34º BPM', telefone: '(31) 0000-0000' },
    mil: [{ posto: 'Cb', nome: 'BRUNO EXEMPLO DA SILVA', num: '222.222-2', unidade: '1ª Cia/34º BPM', sexo: 'M' }],
    civ: [{ posto: '', nome: 'MARIA FICTÍCIA DE SOUZA', cpf: '000.000.000-00', endereco: 'Rua Inventada, 100, Bairro Exemplo, Belo Horizonte/MG', profissao: 'comerciante', sexo: 'F' }],
    test: [{ posto: 'Sd', nome: 'CARLA AMOSTRA LIMA', num: '333.333-3', unidade: '1ª Cia/34º BPM', arrolada: 'do processo', sexo: 'F' }], emp: [{ posto: '', nome: 'COMERCIAL FICTÍCIA LTDA', cpf: '', endereco: 'Av. Imaginária, 500, Contagem/MG' }] };
  var REV = ['Não apresentou defesa no prazo: revelia e defensor ad hoc'];
  var CASOS = {
    sad: { d: { fato: 'deixado de comparecer, sem justificativa, à instrução para a qual estava escalado', tipificacao: 'inciso XX do art. 14', tipificacao_texto: 'faltar ao serviço', assunto: 'falta à instrução', fl_portaria: '02', fls_iniciais: '08', local_fato: 'sede da 1ª Cia/34º BPM' },
      cenas: [['Defesa apresentada em todos os prazos', [], []], [REV[0], ['s14', 's15', 's16', 's17', 'k09'], []], ['Sindicado se ocultou: hora certa', ['k06', 'k07'], []], ['Testemunha em outra cidade: precatória', ['k01', 'k02', 'k03'], []], ['Falta leve: TAD aceita e cumprida (sem processo)', ['t01', 't02', 't03', 't04', 't05'], '*', { fato: 'chegado com 40 minutos de atraso à instrução', tipificacao: 'inciso XX do art. 15', tad_medida: 'escala extraordinária, preferencialmente operacional', tad_detalhe: 'policiamento em evento, em 23/05/2026, das 14h às 20h' }]] },
    pcd: { d: { fato: 'chegado com 40 minutos de atraso ao turno de serviço', tipificacao: 'inciso XX do art. 15', tipificacao_texto: 'chegar atrasado ao serviço', assunto: 'atraso ao serviço', fls_iniciais: '05', tad_medida: 'escala extraordinária, preferencialmente operacional', tad_detalhe: 'policiamento em evento, em 23/05/2026, das 14h às 20h', local_fato: 'sede da 1ª Cia/34º BPM' },
      cenas: [['Defesa apresentada, com instrução', [], []], ['Fato já provado: relatório direto, sem instrução', [], ['c08', 'c09', 'c11', 'c13', 'c14', 'c15']], [REV[0], ['c03', 'c04', 'c05', 'c06', 'k09'], []], ['Falta leve: TAD aceita e cumprida (sem processo)', ['t01', 't02', 't03', 't04', 't05'], '*'], ['TAD descumprida: revogação e processo', ['t01', 't02', 't03', 't06'], []]] },
    ipd: { d: { fato: 'O militar não compareceu ao turno das 07h às 19h de 02/05 nem aos seguintes, sem contato com a fração.', hora_ausencia: '19:00', data_fato: '2026-05-02', bens: 'distribuído: 1 colete balístico, 1 par de algemas; encontrado: 1 par de algemas; não arrecadado: 1 colete balístico', dados_ausente: 'natural de Belo Horizonte/MG, nascido em 10/10/1998, solteiro, residente na Rua Inventada, 200' },
      cenas: [['Deserção consumada (9º dia)', [], []], ['Apresentou-se no 6º dia: perda do objeto', ['d13', 'd14'], ['d07', 'd08', 'd09', 'd10', 'd11', 'd12'], { data_apresentacao: '2026-05-08' }], ['Capturado no 20º dia', ['d15', 'd16'], [], { data_apresentacao: '2026-05-22' }]] },
    it: { d: { fato: 'disparo de pistola durante o desembarque da viatura, sem feridos', material: 'pistola semiautomática calibre .40, nº de série FICT0001', avarias: 'perfuração de 1 cm no assoalho da viatura', valor: '320,00', laudo: 'Parecer técnico fictício nº 00/2026 do CMB' }, cenas: [['Causa técnica (defeito do material)', ['i06', 'i08', 'i17'], []], ['Causa pessoal, com ressarcimento', ['i06', 'i11', 'i18', 'i19'], []]] },
    pab: { d: { fato: 'entrou em córrego em cheia e retirou uma criança que era arrastada pela correnteza', vitima: 'criança de 7 anos, com risco de afogamento' }, cenas: [['Requisitos provados: proposta de promoção', ['v04', 'v14'], []], ['Falta um requisito: outra recompensa', ['v15'], []]] },
    pac: { d: { fato: 'cargo de professor da rede municipal, 24 horas semanais, e a função militar', vinculos: 'Professor municipal, 24h semanais, das 19h às 22h30min' }, cenas: [['Acumulação declarada e documentada', [], []]] },
    pru: { d: { fato: 'calça e gandola rasgadas ao transpor cerca durante perseguição a pé', orcamentos: 'Calça: A R$ 180,00; B R$ 175,00; C R$ 190,00. Gandola: A R$ 210,00; B R$ 220,00; C R$ 205,00', valor: '380,00', valor_nota: '385,00' }, cenas: [['Pedido completo e deferido', [], []], ['Faltou documento; peças já descartadas', ['u04', 'u07'], ['u14']]] },
    ppa: { d: { fato: 'colisão da viatura durante atendimento de ocorrência', militar_inst: 'nº 444.444-4, 3º Sgt PM Antônio Imaginário, da 1ª Cia/34º BPM', rateio: '50% ao cônjuge e 50% ao filho' }, int: 'civ', cenas: [['Militar casado, com filho menor', ['q09'], []], ['Militar solteiro', ['q10'], []]] },
    pap: { d: { fato: 'atraso de 20 dias na entrega de 50 cadeiras', contrato: 'Contrato nº 00/2026', valor: '1.500,00' }, int: 'emp', cenas: [['Fornecedor apresentou defesa', ['p08'], []], ['Sem defesa no prazo', ['p07'], []], ['Corrigiu a falta: arquivamento na fase preliminar', ['p02'], '*', null, ['p01']]] },
    pace: { d: { fato: 'despesas de curso de formação não indenizadas após baixa voluntária', valor: '12.000,00', valor_atual: '12.640,00', processo_origem: 'Certidão nº 00/2026 do CAP', memoria: 'tabela da CGJ/TJMG de 05/2026; fator fictício 1,0533' }, int: 'civ', cenas: [['Não se defendeu nem pagou', ['e06'], []], ['Defendeu-se e recorreu', ['e11'], []]] },
    sinso: { d: { fato: 'pedido de redução de jornada para acompanhar filho em tratamento especializado', dependente: 'filho, 6 anos, em terapia três vezes por semana', visita: 'visita domiciliar em 12/05/2026', rede_apoio: 'avó materna, aos fins de semana' }, cenas: [['Redução de jornada', ['y02', 'y03', 'y05'], []], ['Outro motivo social', [], []]] },
    pae: { d: { fato: 'omissão, no formulário de ingresso, de registro policial anterior' }, cenas: [['Rito completo', ['x11', 'x13'], []], ['Sem defesa: certidão de decurso', ['x11', 'k09', 'x13'], []], ['Não localizado: hora certa', ['x11', 'k06', 'k07', 'x13'], []]] },
    pads: { d: { fato: 'reincidência em falta grave, estando no conceito "C"', tipificacao: 'inciso XX do art. 13 c/c inciso I do art. 34' }, cenas: [['Rito completo', ['z11'], []], ['Testemunha por videoconferência', ['z11', 'k04'], []]] },
    pad: { d: { fato: 'conduta que, em tese, afeta a honra pessoal e o decoro da classe', tipificacao: 'inciso XX do art. 13 c/c inciso II do art. 64', publicacao: 'BIR nº 00, de 04/05/2026' }, cenas: [['Rito completo', ['q01', 'k11'], []], ['Com arguição de suspeição', ['q01', 'k10', 'k11'], []]] },
    rip: { d: { fato: 'reclamação de demora no atendimento de ocorrência de perturbação do sossego', origem: 'Manifestação nº 0000/2026 da Ouvidoria', investigados_txt: 'guarnição da VTR 00000' }, cenas: [['Rito simples', [], []], ['Reclamante por mensagem e videoconferência', ['k13', 'k04'], []]] },
    ao: { d: { fato: 'torção do joelho direito durante patrulhamento a pé', ldl: 'LDL nº 00/2026 (fictício)', jcs: 'não foi necessária avaliação da JCS' }, cenas: [['Rito completo', ['b07'], []]] },
    ipm: { d: { fato: 'suposta lesão corporal durante abordagem', crime: 'lesão corporal (art. 209 do CPM), em tese', reds: '2026-000000000-001' }, cenas: [['Rito completo', [], []], ['Com câmeras, precatória e acareação', ['k20', 'k21', 'k22'], []]] }
  };
  A.CASOS_FOLHEIE = CASOS;
  function estadoFicticio(id, extra) {
    var p = A.PROCS[id], C = CASOS[id] || { d: {} }, e = A.novoEstado(id), d = e.dados;
    p.campos.forEach(function (f) {
      if (f.tipo === 'date') d[f.k] = /data_portaria|data_requerimento/.test(f.k) ? '2026-05-04' : /tav_final|decisao|data_not2|data_ciencia|notificacao/.test(f.k) ? '2026-05-25' : /not3/.test(f.k) ? '2026-06-15' : f.k === 'data_fato' ? '2026-05-02' : f.k === 'data_apresentacao' ? '' : '2026-05-06';
      else if (f.tipo === 'time') d[f.k] = '10:00';
      else if (f.tipo === 'select') d[f.k] = /prorrogado/.test(f.k) ? '' : (f.op || []).filter(Boolean)[0] || '';
    });
    Object.assign(d, { portaria: '000.000/2026', local_oitivas: 'Sala do NJD do 34º BPM', local_fato: 'Belo Horizonte/MG', fls_total: '30', autoridade: 'Ten Cel PM Marcos Fictício Alves, Comandante do 34º BPM', data_doc: '2026-05-06' }, C.d, extra || {});
    if (id === 'ipd') { d.data_portaria = '2026-05-04'; d.data_recebimento = '2026-05-05'; }
    p.grupos.forEach(function (g) {
      var x = /testemunh/.test(g.k) ? G.test : g.k === 'interessados' && C.int ? G[C.int] : /reclam|ofend|terceiro/.test(g.k) ? G.civ : g.tipo === 'militar' && /encarregado|relator/.test(g.k) ? [G.enc] : g.tipo === 'militar' || /acusad|investig|condutor|entrevist/.test(g.k) ? G.mil : G.test;
      x = x.map(function (y) { return Object.assign({ data_oitiva: '2026-05-14', hora_oitiva: '09:00', data_interrogatorio: '2026-05-20', hora_interrogatorio: '09:00' }, y); });
      e.grupos[g.k] = g.lista ? x : x[0];
    });
    return e;
  }
  var fo = null;
  function montar(id, k) {
    var p = A.PROCS[id], C = CASOS[id] || { cenas: [['Rito completo', [], []]] }, cena = C.cenas[k] || C.cenas[0], salvo = A.estado, itens = [], fl = 1;
    try {
      A.estado = estadoFicticio(id, cena[3]);
      p.fases.forEach(function (f) {
        f.passos.forEach(function (s) {
          var so = cena[2] === '*', inc = cena[1].indexOf(s.id) >= 0;
          if (s.opcional || so ? !inc && (cena[4] || []).indexOf(s.id) < 0 : cena[2].indexOf(s.id) >= 0) return;
          if (!s.modelo && /^(Antes de começar|Recebimento e leitura|Preservar)/.test(s.titulo)) return; // orientação, não é folha dos autos
          var m = s.modelo && A.modelo(s.modelo), it = { passo: s, fase: f.titulo, nfl: 1 };
          if (m) { it.pars = A.preencher(m.por ? s.modelo + '@0' : s.modelo, true); it.orient = m.orientacao; it.nfl = Math.max(1, Math.ceil(it.pars.reduce(function (n, q) { return n + Math.max(1, Math.ceil(A.textoPar(q).length / 95)); }, 0) / 46)); }
          itens.push(it);
        });
      });
    } finally { A.estado = salvo; }
    // nos autos, a capa é a fl. 01 e o ato de instauração vem logo depois, ainda que lavrados após outros documentos
    if (cena[2] !== '*') {
      function peso(x) { var t = String(x.passo.modelo || ''); return /-(capa|autuacao)$/.test(t) ? 0 : /-(portaria2?|despacho)$/.test(t) && x.passo.quem && !/Presidente|Encarregado/.test(x.passo.quem) ? 1 : 2; }
      itens = itens.map(function (x, i) { return [peso(x), i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    }
    itens.forEach(function (x) { if (/^(rip|it)$/.test(id) && /-capa$/.test(x.passo.modelo || '')) { x.fl = 0; return; } x.fl = fl; fl += x.nfl; }); // RIP e IT: capa não numerada
    return itens;
  }
  A.montarFolheie = montar;
  function rotFl(n) { return n ? 'fl. ' + String(n).padStart(2, '0') : 'capa, sem número'; }
  function folhaHTML(it) {
    if (!it.pars) return '<div class="fo-folha fo-doc"><p class="fo-c"><b>' + esc(it.passo.titulo) + '</b></p><p class="fo-c">Documento recebido ou providência. Não há peça para o encarregado redigir.</p></div>';
    return '<div class="fo-folha">' + it.pars.map(function (q) {
      return '<p class="fo-' + (q.a || 'j') + (q.i ? ' fo-i' : '') + (q.t ? ' fo-t' : '') + '">' + (q.s.map(function (s) { var t = esc(s.t); if (s.hl && !s.vazio) t = '<mark>' + t + '</mark>'; return s.b ? '<b>' + t + '</b>' : t; }).join('') || '&nbsp;') + '</p>';
    }).join('') + '</div>';
  }
  function desenhar() {
    var p = A.PROCS[fo.id], C = CASOS[fo.id] || { cenas: [['Rito completo']] }, it = fo.itens[fo.n], s = it.passo;
    A.abrirJanela('<h2>📖 Folheie os autos: ' + esc(p.sigla) + '</h2><p class="muted">Processo <b>fictício</b>, montado na ordem com as nossas peças. Nomes e fatos são inventados.</p>' +
      '<div class="g3"><label>Procedimento<select id="fo-proc">' + A.ORDEM.filter(function (i) { var x = A.PROCS[i]; return CASOS[i] && !x.externo; }).map(function (i) { return '<option value="' + i + '"' + (i === fo.id ? ' selected' : '') + '>' + esc(A.PROCS[i].sigla + ' – ' + A.PROCS[i].nome) + '</option>'; }).join('') + '</select></label>' +
      '<label class="span2">O que aconteceu no processo?<select id="fo-cena">' + C.cenas.map(function (c, i) { return '<option value="' + i + '"' + (i === fo.k ? ' selected' : '') + '>' + esc(c[0]) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="fo-nav"><button class="btn sec" id="fo-ant"' + (fo.n ? '' : ' disabled') + '>← Anterior</button><label class="fo-ir"><span class="so-leitor">Ir para a peça</span><select id="fo-ir">' + fo.itens.map(function (x, i) { return '<option value="' + i + '"' + (i === fo.n ? ' selected' : '') + '>' + rotFl(x.fl) + ' – ' + esc(x.passo.titulo) + '</option>'; }).join('') + '</select></label><button class="btn" id="fo-prox"' + (fo.n < fo.itens.length - 1 ? '' : ' disabled') + '>Próxima →</button></div>' +
      '<div class="fo-exp"><b>' + (fo.n + 1) + ' de ' + fo.itens.length + ' · ' + esc(it.fase) + '</b><p><b>Quem faz:</b> ' + esc(s.quem || '—') + ' · <b>Base:</b> ' + esc(s.base || '—') + '</p>' + (s.oque ? '<p>' + esc(s.oque) + '</p>' : '') + (it.orient ? '<p>💡 ' + esc(it.orient) + '</p>' : '') +
      ((s.erros || []).length ? '<p>⚠️ <b>Evite:</b> ' + s.erros.map(esc).join(' · ') + '</p>' : '') + '</div>' +
      '<div class="fo-pag"><span class="fo-num">' + rotFl(it.fl) + '</span>' + folhaHTML(it) + '</div>' +
      '<div class="acoes-linha">' + (A.estado && A.estado.proc === fo.id && s.modelo ? '<button class="btn sec mini" id="fo-usar">Abrir esta peça com os meus dados</button>' : '<button class="btn sec mini" id="fo-comecar">Começar um ' + esc(p.sigla) + '</button>') + '</div>' +
      '<p class="muted">Numeração estimada: o número real depende do tamanho de cada peça. Trechos em amarelo são os que o encarregado redige.</p>');
  }
  A.abrirFolheie = function (id, k) {
    id = CASOS[id] ? id : (A.estado && CASOS[A.estado.proc] ? A.estado.proc : 'sad'); k = k || 0;
    fo = { id: id, k: k, n: 0, itens: montar(id, k) }; desenhar();
  };

  // ================================================================ 2) RELATÓRIOS POR TIPO DE FATO (casos fictícios, redação própria)
  var RELS = window.RELATORIOS_FATO = [
    { t: 'Atraso ao serviço – justificativa aceita', p: 'PCD', c: 'atraso chamada pane transporte justificação',
      x: 'O comunicado apresentou-se às ==07h40min==, embora escalado para as ==07h00min== (escala, fl. ____). O atraso está provado e não foi negado.\nA defesa sustenta que ==o veículo sofreu pane no trajeto==. A alegação tem prova: ==nota do guincho e mensagem enviada ao chefe às 06h45min, antes do horário (fls. ____)==. Não se trata de descuido, mas de evento imprevisto, comunicado a tempo.\nHouve, assim, o fato, mas presente causa de justificação do art. 6º, inciso ==__==, do CEDM. Opina-se pelo arquivamento.' },
    { t: 'Atraso ao serviço – justificativa não provada', p: 'PCD', c: 'atraso chamada transgressão enquadramento',
      x: 'A escala (fl. ____) e o relato do chefe de turno (fl. ____) mostram que o comunicado se apresentou com ==40 minutos== de atraso.\nEle alega ==trânsito intenso==. A circunstância é previsível, não foi provada e não foi comunicada ao superior antes do início do turno. Não há causa de justificação nem de absolvição.\nA conduta amolda-se, em tese, ao ==inciso __ do art. 15== do CEDM. Consideram-se ==atenuantes e agravantes, conforme o ERF (fl. ____)==. Opina-se pelo enquadramento, submetendo-se os autos ao CEDMU.' },
    { t: 'Falta ao serviço – atestado apresentado depois', p: 'PCD', c: 'falta serviço atestado dispensa médica homologação',
      x: 'O militar não compareceu ao turno de ==data== (escala, fl. ____). Apresentou ==atestado de um dia, homologado pela SAS (fl. ____)==.\nA incapacidade ficou provada; o que se examina é a comunicação. ==A mensagem ao chefe, às ____h____min (fl. ____), mostra que avisou assim que pôde==.\nSem prova de descuido com o dever de informar, opina-se pelo arquivamento, com fundamento no ==art. 6º ou 7º, inciso __==, do CEDM.' },
    { t: 'Extravio de material da carga – sem culpa', p: 'SAD', c: 'extravio perda equipamento rádio algema colete furto',
      x: 'O bem ==descrição e patrimônio== estava sob a carga do sindicado (cautela, fl. ____) e não foi localizado após ==ocorrência / turno==.\nAs testemunhas de fls. ____ confirmam que ele ==perseguiu suspeito a pé, em mata, e que a perda foi notada e comunicada na sequência==; o REDS foi registrado no mesmo turno e houve buscas no local.\nO militar guardava o material de forma regulamentar. A perda resultou das condições da ação, sem negligência. Opina-se pelo arquivamento e pela remessa de cópia ao Almoxarifado para a baixa.' },
    { t: 'Extravio de material da carga – negligência', p: 'SAD', c: 'extravio perda equipamento ressarcimento zelo',
      x: 'O sindicado recebeu ==o bem== em ==data== (cautela, fl. ____) e não o apresentou na conferência de ==data==.\nEm interrogatório (fl. ____), admitiu tê-lo deixado ==em armário sem cadeado, de uso comum==, contra a orientação da Unidade (fl. ____). Não registrou REDS nem comunicou a falta, notada ==__ dias== antes.\nHá nexo entre a falta de cuidado e a perda. Opina-se pelo enquadramento no ==inciso __ do art. __== do CEDM e pela apuração do ressarcimento em procedimento próprio.' },
    { t: 'Abordagem – alegação de agressão não comprovada', p: 'RIP ou SAD', c: 'abordagem agressão reclamante uso da força imagens arquivamento',
      x: 'O reclamante afirma ter sido ==agredido com tapas== durante a abordagem de ==data==.\nO exame médico, feito ==__ horas== depois, não registrou lesão (fl. ____). As imagens de ==fonte== (fl. ____) mostram a abordagem do início ao fim, sem o golpe narrado. As duas testemunhas civis, sem vínculo com as partes, confirmam a versão da guarnição.\nO que se vê é ==contenção pelo braço==, proporcional à resistência descrita no REDS. A alegação não encontra apoio na prova. Conclui-se pela inexistência de indícios e pelo arquivamento.' },
    { t: 'Abordagem – indícios de excesso', p: 'RIP', c: 'abordagem excesso agressão indícios remessa',
      x: 'O laudo de fl. ____ descreve ==lesão compatível com o relato do reclamante==. A guarnição registrou resistência no REDS, mas ==as imagens de fl. ____ mostram a pessoa já contida quando ocorre o golpe==.\nHá divergência relevante entre o registro e a imagem, que não cabe resolver nesta fase preliminar.\nPresentes indícios quanto à materialidade e à autoria, remetem-se os autos à autoridade delegante, para os fins de direito.' },
    { t: 'Falta de urbanidade no atendimento', p: 'PCD ou RIP', c: 'descortesia grosseria atendimento 190 reclamação tratamento',
      x: 'A reclamante relata que o militar ==elevou a voz e encerrou o atendimento==. A gravação de fl. ____ (duração de ==__==) registra ==as expressões "…"==.\nA firmeza é compatível com o serviço; a ofensa, não. No trecho de ==mm:ss==, a expressão usada ==ultrapassa / não ultrapassa== esse limite, porque ==fundamentar==.\nConclui-se pela ==existência de transgressão, em tese / inexistência de transgressão==.' },
    { t: 'Demora no atendimento de ocorrência', p: 'RIP', c: 'demora atendimento 190 despacho prioridade cinds',
      x: 'O chamado entrou às ==__h__min== e foi despachado às ==__h__min== (fl. ____). No período, as ==__== guarnições do setor estavam empenhadas em ==ocorrências de maior prioridade== (relatório, fl. ____).\nO despachante registrou as tentativas e reavaliou o chamado. A espera decorreu da demanda, e não de omissão.\nNão há indício de transgressão. Opina-se pelo arquivamento, com resposta ao cidadão e sugestão de ==medida de gestão==.' },
    { t: 'Rede social – publicação com farda', p: 'PCD ou SAD', c: 'rede social internet foto farda publicação vídeo instagram',
      x: 'A publicação de ==data==, no perfil atribuído ao comunicado (captura com hash, fl. ____), mostra ==descrição objetiva==. A autoria foi ==admitida / demonstrada por…==.\nNem toda imagem fardada é irregular. Aqui, o ponto é ==a exposição de rotina operacional / o conteúdo ofensivo / a promoção comercial==, vedado por ==norma e item==.\nA exclusão posterior da postagem é considerada ==atenuante==, mas não afasta o fato. Opina-se ==pelo enquadramento no inciso __ / pelo arquivamento, porque o conteúdo não viola a norma==.' },
    { t: 'Acidente com viatura – uso regular', p: 'PAV', c: 'viatura acidente colisão uso regular estado prejuízo',
      x: 'A viatura ==prefixo== colidiu com ==objeto/veículo== em ==data==, durante ==deslocamento para ocorrência==. O condutor é habilitado e credenciado e estava escalado (fls. ____).\nO laudo e as imagens indicam ==velocidade compatível, sinais ligados e pista molhada==. Não há sinal de imprudência, negligência ou imperícia.\nCaracterizado o uso regular da viatura (MAGEF, item 9.3.4), o prejuízo de ==R$== deve ser suportado pelo Estado.' },
    { t: 'Acidente com viatura – culpa de terceiro', p: 'PAV', c: 'viatura acidente terceiro civil ressarcimento parada obrigatória',
      x: 'O veículo de ==nome e placa== avançou a parada obrigatória e atingiu a lateral da viatura (laudo, fl. ____; imagens, fl. ____). O local dos danos confirma a dinâmica.\nNotificado, o condutor civil ==reconheceu a culpa e autorizou o ressarcimento / não se manifestou em 5 dias úteis, o que configura recusa tácita==.\nA responsabilidade é do terceiro, no valor de ==R$==, menor dos três orçamentos. Opina-se pela ==homologação do acordo / remessa para cobrança==.' },
    { t: 'Acidente com viatura – culpa do condutor militar', p: 'PAV', c: 'viatura acidente culpa condutor imprudência ressarcimento marcha à ré',
      x: 'Ao manobrar em marcha à ré, em ==local==, o condutor atingiu ==poste==. Não havia ocorrência em curso nem urgência, e ==o patrulheiro não desembarcou para orientar== (fls. ____).\nO obstáculo era visível, como mostram as fotografias. Faltou o cuidado exigível, o que afasta o uso regular (MAGEF, item 9.3).\nConclui-se pela responsabilidade do condutor pelo valor de ==R$==, ouvido em defesa às fls. ____.' },
    { t: 'Lesão em serviço – nexo reconhecido', p: 'AO', c: 'lesão acidente serviço joelho atestado de origem nexo causal treinamento',
      x: 'O militar lesionou ==o joelho direito== em ==data==, durante ==atividade==, estando escalado (fl. ____). O fato foi comunicado ==no mesmo dia== e atendido em ==unidade de saúde== (fl. ____).\nAs testemunhas presenciais confirmam a dinâmica e o relatório médico é compatível com ela. Não há registro de lesão anterior ==nem indício de culpa==.\nReconhecem-se o acidente em serviço e o nexo causal com a lesão descrita.' },
    { t: 'Uniforme danificado em serviço – deferimento', p: 'PRU', c: 'uniforme fardamento calça gandola coturno ressarcimento',
      x: 'O requerente teve ==a calça e a gandola== rasgadas ao ==transpor cerca em perseguição a pé== (REDS, fl. ____). A escala prova o serviço, e as fotografias e as peças entregues confirmam o dano.\nNão há dolo nem culpa. O pedido é tempestivo e a nota fiscal tem o CPF do requerente e data posterior ao fato.\nSomados os menores valores por peça, chega-se a ==R$==, inferior ao gasto comprovado. Opina-se pelo deferimento.' },
    { t: 'Disparo sem intenção – causa pessoal', p: 'IT', c: 'disparo acidental arma munição tiro inquérito técnico',
      x: 'O disparo ocorreu em ==data==, durante ==o desmuniciamento==, sem feridos. O parecer do CMB (fl. ____) atesta que ==os mecanismos de segurança funcionam== e que a arma não dispara sem o acionamento do gatilho.\nO operador admitiu ==não ter retirado o carregador antes de acionar a tecla do gatilho== (fl. ____), contrariando o procedimento da instrução.\nAfastado o defeito, a causa é pessoal (MADAM, item 6.4.2). Opina-se pela responsabilidade quanto ao dano de ==R$== e pela apuração disciplinar.' },
    { t: 'Ausência em audiência judicial', p: 'PCD', c: 'audiência judicial falta intimação fórum',
      x: 'O comunicado foi intimado da audiência de ==data== (ciência no PA, fl. ____) e não compareceu (termo, fl. ____).\nAlega ==erro de agenda==. A intimação foi lida com ==__ dias== de antecedência e não houve pedido de redesignação. A audiência precisou ser remarcada.\nA justificativa não afasta o dever de comparecer. Opina-se pelo enquadramento, em tese, no ==inciso __ do art. __== do CEDM.' },
    { t: 'Entrada em domicílio – fundada suspeita', p: 'IPM ou SAD', c: 'domicílio invasão residência flagrante consentimento mandado',
      x: 'A guarnição entrou no imóvel às ==__h__min==, sem mandado. O REDS registra que ==o suspeito, com arma à mão, correu da via pública para o interior==, o que as imagens de fl. ____ confirmam.\nHavia razões concretas, anteriores à entrada, que indicavam flagrante. A situação foi descrita no registro e comprovada depois pela ==apreensão da arma (fl. ____)==.\nNesse quadro, não há, em tese, ilícito na entrada (art. 5º, XI, da CF/88). Conclui-se ==pelo não indiciamento / pelo arquivamento==.' }
  ];
  function sem(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function relLimpo(r) { return r.x.replace(/==([^=]+)==/g, '[$1]'); }
  function listarRels(q) {
    var el = $('#rf-lista'); if (!el) return; var ps = sem(q || '').split(/\s+/).filter(function (w) { return w.length > 2; });
    var l = RELS.map(function (r, i) { var b = sem(r.t + ' ' + r.p + ' ' + r.c); return { r: r, i: i, n: ps.filter(function (w) { return b.indexOf(w) >= 0; }).length }; }).filter(function (o) { return !ps.length || o.n; }).sort(function (a, b) { return b.n - a.n; });
    el.innerHTML = l.length ? l.map(function (o) {
      return '<details class="dv-item"><summary>' + esc(o.r.t) + ' <span class="tag">' + esc(o.r.p) + '</span></summary>' + o.r.x.split('\n').map(function (t) { return '<p>' + esc(t).replace(/==([^=]+)==/g, '<mark>$1</mark>') + '</p>'; }).join('') +
        '<div class="acoes-linha"><button class="btn mini" data-rf-copiar="' + o.i + '">📋 Copiar</button>' + (campoFund() ? '<button class="btn sec mini" data-rf-usar="' + o.i + '">Colocar na fundamentação</button>' : '') + '</div></details>';
    }).join('') : '<p class="muted">Nenhum exemplo para essa busca. Tente outra palavra (ex.: atraso, viatura, abordagem).</p>';
  }
  function campoFund() { return A.estado && A.proc() && A.proc().campos.some(function (f) { return f.k === 'fundamentacao'; }); }
  A.abrirRelatorios = function () {
    A.abrirJanela('<h2>🗃 Relatórios por tipo de fato</h2><p class="muted">Exemplos fictícios de análise e conclusão, para servir de ponto de partida. Troque os trechos em <mark>amarelo</mark> pelo que está nos seus autos: a conclusão deve seguir a sua prova, e não o exemplo.</p><label>O que aconteceu?<input type="search" id="rf-busca" placeholder="ex.: atraso, extravio, viatura, abordagem, uniforme"></label><div id="rf-lista" class="dv-lista"></div>');
    listarRels('');
  };

  // ================================================================ 3) CONFERIR ARQUIVO × HASH DA CERTIDÃO
  var hc = { txt: '', nome: '', arqs: [] }, ALG = { 'SHA-256': 64, 'SHA-1': 40, 'SHA-512': 128 };
  function hashes(file) {
    return file.arrayBuffer().then(function (b) { return Promise.all(Object.keys(ALG).map(function (a) { return crypto.subtle.digest(a, b).then(function (h) { return [a, Array.prototype.map.call(new Uint8Array(h), function (x) { return x.toString(16).padStart(2, '0'); }).join('')]; }); })); });
  }
  A.compararHash = function (hs, texto) { var t = String(texto).toLowerCase().replace(/[^0-9a-z]+/g, ''); return hs.filter(function (h) { return t.indexOf(h[1]) >= 0; })[0] || null; };
  A.abrirConferirHash = function () {
    hc = { txt: '', nome: '', arqs: [] };
    A.abrirJanela('<h2>🔎 Conferir arquivo × hash da certidão</h2><p class="muted">Prova se o arquivo que você recebeu é o mesmo descrito na certidão. Tudo é calculado aqui, sem envio. Aceita SHA-256, SHA-1 e SHA-512.</p>' +
      '<label>1. Certidão (PDF com texto ou .txt)<input type="file" id="hc-cert" accept=".pdf,.txt,application/pdf,text/plain"></label><label>ou cole aqui o texto ou o código hash<textarea id="hc-txt" rows="3"></textarea></label><p id="hc-info" class="muted" role="status"></p>' +
      '<label>2. Arquivos recebidos (vídeo, foto, áudio, PDF ou qualquer outro)<input type="file" id="hc-arqs" multiple></label><div id="hc-res" role="status"></div>');
  };
  function codigos(t) { return (String(t).match(/\b[0-9a-f]{40}\b|\b[0-9a-f]{64}\b|\b[0-9a-f]{128}\b/gi) || []).filter(function (x, i, l) { return l.indexOf(x) === i; }); }
  function resHash() {
    var el = $('#hc-res'); if (!el) return; var t = hc.txt + ' ' + (($('#hc-txt') || {}).value || ''), ha = t.replace(/\s/g, '').length > 30;
    el.innerHTML = hc.arqs.map(function (a) {
      if (a.erro) return '<div class="prz venc"><b>' + esc(a.nome) + '</b><span>' + esc(a.erro) + '</span></div>';
      if (!a.h) return '<div class="prz"><b>' + esc(a.nome) + '</b><span>⏳ calculando…</span></div>';
      var ok = ha && A.compararHash(a.h, t);
      return '<div class="prz ' + (ok ? 'okp' : ha ? 'venc' : 'alerta') + '"><b>' + esc(a.nome) + '</b><span>SHA-256: <code class="fo-hash">' + a.h[0][1] + '</code></span><em>' + (ok ? '✔ CONFERE com a certidão (' + ok[0] + ')' : ha ? '✖ NÃO consta na certidão' : 'informe a certidão para comparar') + '</em></div>';
    }).join('') + (hc.arqs.length && ha ? '<p class="muted">Se não conferir: verifique se recebeu o arquivo original. Cópia enviada por aplicativo de mensagem costuma ser comprimida e gera outro hash. O resultado prova a identidade do arquivo, e não a veracidade do conteúdo.</p>' : '');
  }
  function lerCert(f) {
    if (/\.txt$/i.test(f.name)) return f.text();
    return A.pdfTexto(f);
  }

  // ---------------------------------------------------------------- eventos
  function copiar(t, msg) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { A.toast(msg); }, function () { A.toast('Selecione o texto e copie (Ctrl+C).'); }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'abrir-folheie' || b.id === 'abrir-folheie-home') A.abrirFolheie();
    else if (b.id === 'abrir-relfatos' || b.id === 'abrir-relfatos-home') A.abrirRelatorios();
    else if (b.id === 'abrir-hash' || b.id === 'abrir-hash-home') A.abrirConferirHash();
    else if (b.id === 'fo-ant' && fo.n) { fo.n--; desenhar(); }
    else if (b.id === 'fo-prox' && fo.n < fo.itens.length - 1) { fo.n++; desenhar(); var x = $('#fo-prox'); if (x) x.focus({ preventScroll: true }); }
    else if (b.id === 'fo-usar') { var mid = fo.itens[fo.n].passo.modelo; A.fecharJanela(); A.abrirPrevia(mid); }
    else if (b.id === 'fo-comecar') { A.fecharJanela(); A.entrarProc(fo.id); }
    else if (b.dataset.rfCopiar) copiar(relLimpo(RELS[+b.dataset.rfCopiar]), 'Texto copiado. Troque os trechos entre colchetes.');
    else if (b.dataset.rfUsar) {
      var aplicar = function () { A.estado.dados.fundamentacao = relLimpo(RELS[+b.dataset.rfUsar]); A.salvar(); if (A.preencherForm) A.preencherForm(); A.atualizarTudo(); A.fecharJanela(); A.toast('Colocado na fundamentação (aba Dados). Ajuste à sua prova.', 5000); };
      if (String(A.estado.dados.fundamentacao || '').trim()) A.confirmar('Substituir a fundamentação já escrita?', aplicar); else aplicar();
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'fo-proc') A.abrirFolheie(t.value);
    else if (t.id === 'fo-cena') A.abrirFolheie(fo.id, +t.value);
    else if (t.id === 'fo-ir') { fo.n = +t.value; desenhar(); }
    else if (t.id === 'hc-cert' && t.files[0]) {
      $('#hc-info').textContent = '⏳ lendo a certidão…';
      lerCert(t.files[0]).then(function (tx) { hc.txt = tx; var n = codigos(tx).length; $('#hc-info').textContent = tx.replace(/\s/g, '').length < 20 ? 'O PDF parece ser imagem (sem texto). Digite ou cole o hash no campo abaixo.' : n ? n + ' código(s) hash encontrado(s) na certidão.' : 'Certidão lida. Nenhum código inteiro numa só linha: a comparação junta as linhas quebradas.'; resHash(); },
        function (er) { $('#hc-info').textContent = 'Não consegui ler: ' + (er.message || er); });
    } else if (t.id === 'hc-arqs') {
      Array.prototype.forEach.call(t.files, function (f) { var a = { nome: f.name }; hc.arqs.push(a); hashes(f).then(function (h) { a.h = h; resHash(); }, function () { a.erro = 'Não consegui ler (arquivo muito grande para este aparelho?).'; resHash(); }); });
      t.value = ''; resHash();
    }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'rf-busca') listarRels(e.target.value); else if (e.target.id === 'hc-txt') resHash(); });
})();
