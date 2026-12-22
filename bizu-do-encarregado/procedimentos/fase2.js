/* Fase 2 – roteiro e peças dos demais procedimentos.
   Fontes: páginas e modelos do Bizu do Encarregado (RIP, AO, CEDMU, IPD, SINSO), Modelos Referenciais do MAPPA (RIP, PAD, PADS, PAE,
   CEDMU, Procedimento de Recompensa) e a legislação citada em cada procedimento. Onde o Bizu ainda não publicou guia, o conteúdo é base
   de trabalho e traz o aviso "confira com o NJD". */
(function () {
  'use strict';
  var A = window.APF, B = 'https://www.bizudoencarregado.com.br/';
  var AVISO = 'O Bizu do Encarregado ainda não publicou guia deste procedimento: roteiro e peças foram elaborados a partir da legislação e dos modelos referenciais do MAPPA. Confira a norma vigente e valide com o NJD antes de usar.';

  // ======================================================== peças comuns
  function L() { return Array.prototype.slice.call(arguments).join('\n'); }
  var TEST_EXTRA = [{ k: 'data_oitiva', rot: 'Data da oitiva', tipo: 'date' }, { k: 'hora_oitiva', rot: 'Hora', tipo: 'time' }];
  function camposBase(R) {
    return [
      { k: 'portaria', rot: R.rotNumero || 'Portaria nº', ph: R.phNumero || '000000/2026-' + R.siglaRef + '/34º BPM', obr: true, sec: 'Instauração' },
      { k: 'data_portaria', rot: 'Data da ' + (R.rotNumero ? 'instauração' : 'portaria'), tipo: 'date', sec: 'Instauração', linha: 'Instauração' },
      { k: 'autoridade', rot: 'Autoridade delegante', ph: 'Ten Cel PM NOME, Comandante do 34º BPM', sec: 'Instauração', span: 2 },
      { k: 'data_recebimento', rot: 'Recebimento pelo encarregado', tipo: 'date', obr: true, sec: 'Instauração', linha: 'Recebimento' },
      R.prazoCampo ? { k: 'prazo_dias', rot: 'Prazo fixado na portaria (dias corridos)', tipo: 'number', ph: String(R.prazoPadrao || 30), sec: 'Instauração' } : null,
      { k: 'origem', rot: 'Documento de origem (REDS, ofício, requerimento…)', sec: 'Fato', span: 2 },
      { k: 'data_fato', rot: R.rotDataFato || 'Data do fato', tipo: 'date', sec: 'Fato', linha: 'Fato' },
      { k: 'hora_fato', rot: 'Hora', tipo: 'time', sec: 'Fato' },
      { k: 'local_fato', rot: 'Local', sec: 'Fato', span: 2 },
      { k: 'fato', rot: R.rotFato || 'Síntese do fato / objeto da apuração', tipo: 'textarea', obr: true, sec: 'Fato', span: 3 },
      { k: 'local_oitivas', rot: 'Local das oitivas', ph: 'Sala do NJD do 34º BPM', sec: 'Instrução', span: 2 }
    ].concat(R.campos || []).concat([
      { k: 'diligencias', rot: 'Diligências e documentos juntados (um por linha, com a folha)', tipo: 'textarea', sec: 'Relatório', span: 3 },
      { k: 'conclusao', rot: 'Conclusão', tipo: R.conclusoes ? 'select' : 'textarea', op: R.conclusoes, sec: 'Relatório', span: 3 },
      { k: 'fundamentacao', rot: 'Fundamentação da conclusão', tipo: 'textarea', sec: 'Relatório', span: 3 },
      { k: 'parecer', rot: 'Parecer / sugestão', tipo: 'textarea', sec: 'Relatório', span: 3 },
      { k: 'fls_total', rot: 'Total de folhas', sec: 'Relatório' },
      { k: 'prorrogado', rot: 'Prazo prorrogado?', tipo: 'select', op: ['', 'sim'], sec: 'Prazos' },
      { k: 'dias_sobrestado', rot: 'Dias sobrestados (soma)', tipo: 'number', sec: 'Prazos' }
    ]).filter(Boolean);
  }
  function ctxBase(R) {
    return function (c, e) {
      var lin = String(e.dados.diligencias || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      c.diligencias_lista = lin.map(function (t) { return { t: t }; });
      c.ref = (R.refTxt || 'Portaria nº {portaria}').replace('{portaria}', c.portaria || '__________');
      c.conclusao = c.conclusao || '==conclusão objetiva==';
      c.fundamentacao = c.fundamentacao || '==fundamentar com base nas provas, indicando as folhas==';
      c.parecer = c.parecer || '==parecer / sugestão fundamentada==';
      if (!c.autoridade && c.cmt_posto_nome) c.autoridade = c.cmt_posto_nome;
      if (R.contexto) R.contexto(c, e);
    };
  }
  /* Peças comuns a toda apuração administrativa simples */
  function pecasBase(R) {
    var ENC = R.enc || 'ENCARREGADO', INT = R.intRot || 'INTERESSADO', M = {};
    M.capa = { titulo: 'Capa / autuação', arquivo: 'Capa e autuacao', original: R.orig && R.orig.capa, texto: L.apply(null, ['.', '.', '# ' + R.nome.toUpperCase(), '.', '## ' + (R.refCapa || 'PORTARIA Nº {portaria}'), '.', '.',
      '< **' + INT + '(S):** {interessados_capa}', '< **' + ENC + ':** {encarregado}', '< **AUTORIDADE DELEGANTE:** {autoridade}', '< **ASSUNTO:** {fato}'].concat(R.semAutuacao ? [] : ['.', '.',
      '# AUTUAÇÃO', '.',
      '> Aos {data_recebimento_dia_ext} dias do mês de {data_recebimento_mes} do ano de {data_recebimento_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, no quartel do {unidade}, autuo a portaria e os documentos que a acompanham, que adiante se veem. Do que, para constar, lavro este termo.',
      '@ {encarregado_ass} | ' + ENC])), orientacao: (R.semAutuacao ? 'No ' + R.sigla + ' não há termo de autuação: só a capa. ' : '') + 'Capa conforme o padrão da Unidade, protegida com contact. A numeração das folhas é cronológica; versos com conteúdo recebem "v".' };
    M.notint = { titulo: 'Notificação do(a) ' + INT.toLowerCase(), arquivo: 'Notificacao do interessado', por: 'interessados', original: R.orig && R.orig.notint, texto: L(
      '# NOTIFICAÇÃO', '.', '< **Referência:** {ref}', '< **Notificado(a):** {p_id}', '.',
      '> Na condição de ' + ENC.toLowerCase() + ' do(a) ' + R.nome + ' instaurado(a) pela {ref}, NOTIFICO Vossa Senhoria a comparecer no dia {p_data_oitiva}, às {p_hora_oitiva}, no(a) {local_oitivas}, a fim de prestar declarações acerca de {fato}, podendo apresentar documentos e indicar testemunhas.',
      '> Recebi a presente notificação em ____/____/________, às ____h____min.',
      '-> {fecho}', '@ {p_ass} | NOTIFICADO(A)', '@ {encarregado_ass} | ' + ENC) };
    M.declint = { titulo: 'Termo de declarações do(a) ' + INT.toLowerCase(), arquivo: 'Termo de declaracoes do interessado', por: 'interessados', oitiva: true, original: R.orig && R.orig.declint, texto: L(
      '# TERMO DE DECLARAÇÕES', '.', '< **Referência:** {ref}', '< **Local:** {local_oitivas}', '< **Data:** {p_data_oitiva}', '.',
      '> Aos {p_data_oitiva_dia_ext} dias do mês de {p_data_oitiva_mes} do ano de {p_data_oitiva_ano_ext}, nesta cidade de {cidade}, perante o(a) ' + ENC.toLowerCase() + ', {encarregado_posto_nome}, compareceu {p_qualificacao}, ' + INT.toLowerCase() + ', o(a) qual, inquirido(a) sobre {fato}, DECLAROU QUE: ==descrever o que for relatado, em terceira pessoa e em prosa corrida==.',
      '> Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {p_ass} | DECLARANTE', '@ {encarregado_ass} | ' + ENC) };
    M.nottest = { titulo: 'Notificação de testemunha', arquivo: 'Notificacao de testemunha', por: 'testemunhas', original: R.orig && R.orig.nottest, texto: L(
      '# NOTIFICAÇÃO DE TESTEMUNHA', '.', '< **Referência:** {ref}', '.',
      '[[p_militar]]', '| Ao {p_id}, lotado(a) no(a) {p_unidade}.', '[[/p_militar]]', '[[p_civil]]', '| Ao(À) {p_trat}, residente na {p_endereco}.', '[[/p_civil]]', '.',
      '> NOTIFICO Vossa Senhoria a comparecer no dia {p_data_oitiva}, às {p_hora_oitiva}, no(a) {local_oitivas}, a fim de prestar depoimento como testemunha nos autos do(a) ' + R.nome + ' instaurado(a) pela {ref}.',
      '-> {fecho}', '@ {encarregado_ass} | ' + ENC, '.', '| Ciente em ____/____/________, às ____h____min.', '@ {p_ass} | TESTEMUNHA') };
    M.depo = { titulo: 'Termo de depoimento de testemunha', arquivo: 'Termo de depoimento de testemunha', por: 'testemunhas', oitiva: true, original: R.orig && R.orig.depo, texto: L(
      '# TERMO DE DEPOIMENTO DA {p_ordinal} TESTEMUNHA', '.', '< **Referência:** {ref}', '< **Local:** {local_oitivas}', '< **Data:** {p_data_oitiva}', '.',
      '< **DEPOIMENTO que presta:** {p_qualificacao}.', '.',
      '> INQUIRIDO(A) acerca de {fato}, PERGUNTADO: ==pergunta==; RESPONDEU QUE: ==descrever o que for relatado, em terceira pessoa==.',
      '> Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {p_ass} | DEPOENTE', '@ {encarregado_ass} | ' + ENC) };
    M.juntada = { titulo: 'Termo de juntada', arquivo: 'Termo de juntada', original: R.orig && R.orig.juntada, texto: L('# TERMO DE JUNTADA', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, faço juntada a estes autos de ==descrever o documento==, que adiante se vê, às fls. ____. Do que, para constar, lavro este termo.',
      '-> {fecho}', '@ {encarregado_ass} | ' + ENC) };
    M.sobrest = { titulo: 'Sobrestamento / prorrogação / dessobrestamento', arquivo: 'Pedido de sobrestamento ou prorrogacao', original: '1UcqAxPAVOTPio8XbOh3CV9e5i83rQj2F', texto: L(
      '< Ofício nº ____/{data_doc_ano} – ' + R.siglaRef, '-> {fecho}', '.', '< **Do:** {encarregado_posto_nome}, ' + ENC.toLowerCase().replace(/^./, function (x) { return x.toUpperCase(); }),
      '< **Ao:** Sr. {autoridade}', '< **Assunto:** ==sobrestamento / prorrogação de prazo / dessobrestamento==', '< **Referência:** {ref}', '.',
      '> Solicito a Vossa Senhoria ==o sobrestamento do prazo / a prorrogação do prazo / comunico o dessobrestamento a partir de [data]== do(a) ' + R.nome + ' em referência, em razão de ==motivo (aguardo de documento, laudo, JCS, férias, licença)==.',
      '> Diligências já realizadas: ==relacionar==.', '@ {encarregado_ass} | ' + ENC), orientacao: 'Durante o sobrestamento não se fazem atos formais de instrução; ofícios e pedidos de documentos podem ser expedidos. Comunique o dessobrestamento assim que cessar o motivo.' };
    var q = (R.quesitos || []).map(function (x, i) { return L('> **' + (i + 1) + ') ' + x + '**', '> ==resposta fundamentada, com a folha da prova==.'); });
    M.relatorio = { titulo: 'Relatório', arquivo: 'Relatorio', original: R.orig && R.orig.relatorio, texto: L('# RELATÓRIO', '.',
      '< **1. DADOS**', '> a) Procedimento: ' + R.nome + ', {ref}, de {data_portaria}, da lavra do {autoridade}.', '> b) ' + ENC.charAt(0) + ENC.slice(1).toLowerCase() + ': {encarregado_id}.',
      '> c) ' + INT.charAt(0) + INT.slice(1).toLowerCase() + '(s): {interessados_id}.', '> d) Objeto: {fato}',
      '< **2. DILIGÊNCIAS REALIZADAS**',
      '[[interessados_lista]]', '> Declarações de {i_posto_nome}, fls. ____;', '[[/interessados_lista]]',
      '[[testemunhas_lista]]', '> Depoimento de {i_posto_nome}, fls. ____;', '[[/testemunhas_lista]]',
      '[[diligencias_lista]]', '> {i_t};', '[[/diligencias_lista]]',
      q.length ? '< **3. QUESITOS**' : '< **3. DOS FATOS E DA ANÁLISE DAS PROVAS**', q.length ? q.join('\n') : '> ==síntese objetiva dos fatos apurados, correlacionando cada conclusão à prova==.',
      '< **4. CONCLUSÃO**', '> Diante do apurado, conclui-se que {conclusao}. {fundamentacao}',
      '< **5. PARECER**', '> {parecer}', '-> {fecho}', '@ {encarregado_ass} | ' + ENC), orientacao: R.orientRel || 'Relate de forma sucinta, indicando a folha de cada prova, e responda a todos os quesitos.' };
    M.remessa = { titulo: 'Ofício de remessa', arquivo: 'Oficio de remessa', original: R.orig && R.orig.remessa, texto: L(
      '< Ofício nº ____/{data_doc_ano} – ' + R.siglaRef, '-> {fecho}', '.', '< **Do:** {encarregado_posto_nome}', '< **Ao:** Sr. {autoridade}',
      '< **Assunto:** remessa de autos de ' + R.nome, '< **Anexo:** autos da {ref}, com {fls_total} folhas.', '.',
      '> Encaminho a Vossa Senhoria, para os fins de direito, os autos do(a) ' + R.nome + ' instaurado(a) pela {ref}, devidamente concluídos, contendo {fls_total} folhas numeradas e rubricadas.',
      '@ {encarregado_ass} | ' + ENC), orientacao: 'Última folha dos autos; informe o total de folhas sem contar o ofício.' };
    return M;
  }
  function fasesBase(R, extra) {
    extra = extra || {};
    return [
      { id: 'inst', titulo: 'Instauração', passos: [
        { id: 'b01', titulo: 'Recebimento e leitura das normas', quem: 'Encarregado', base: (R.legislacao || [])[0] || '—', oque: R.preparo || 'Anote a data de recebimento: o prazo começa no dia seguinte. Leia a norma de regência.' },
        { id: 'b02', modelo: 'capa', titulo: 'Capa / autuação', quem: 'Encarregado', base: 'MAPPA (subsidiário)' }
      ].concat(extra.inst || [])},
      { id: 'instr', titulo: 'Instrução', passos: [
        { id: 'b03', modelo: 'notint', titulo: 'Notificação do(a) ' + (R.intRot || 'interessado').toLowerCase(), quem: 'Encarregado', base: 'MAPPA', opcional: !!R.notOpcional },
        { id: 'b04', modelo: 'declint', titulo: 'Termo de declarações do(a) ' + (R.intRot || 'interessado').toLowerCase(), quem: 'Encarregado', base: 'MAPPA' },
        { id: 'b05', modelo: 'nottest', titulo: 'Notificação de testemunha', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'b06', modelo: 'depo', titulo: 'Termo de depoimento de testemunha', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'b07', modelo: 'juntada', titulo: 'Termo de juntada', quem: 'Encarregado', base: 'MAPPA', opcional: true }
      ].concat(extra.instr || [])},
      { id: 'final', titulo: 'Relatório e remessa', passos: (extra.final0 || []).concat([
        { id: 'b08', modelo: 'sobrest', titulo: 'Sobrestamento / prorrogação', quem: 'Encarregado', base: 'MAPPA art. 548', opcional: true },
        { id: 'b09', modelo: 'relatorio', titulo: 'Relatório', quem: 'Encarregado', base: (R.legislacao || [])[0] || 'MAPPA', erros: R.errosRel || [] },
        { id: 'b10', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Encarregado', base: 'MAPPA' }
      ]).concat(extra.final || [])}
    ];
  }
  function simples(R) {
    var M = pecasBase(R); Object.keys(R.pecas || {}).forEach(function (k) { M[k] = R.pecas[k]; });
    A.registrar({
      id: R.id, sigla: R.sigla, nome: R.nome, grupo: R.grupo, fase: 1, icone: R.icone, descricao: R.descricao, fonte: R.fonte, drive: R.drive,
      legislacao: R.legislacao, aviso: R.semGuia ? AVISO : '', fonte_pt: 12, cab_ref: '', oitivas: true, reds: !!R.reds,
      campos: camposBase(R), contexto: ctxBase(R),
      grupos: [{ k: 'encarregado', rot: (R.enc || 'Encarregado').charAt(0) + (R.enc || 'ENCARREGADO').slice(1).toLowerCase(), tipo: 'militar' },
        { k: 'interessados', rot: R.intCap || 'Interessado', lista: true, min: 1, tipo: R.intTipo || 'pessoa', extra: TEST_EXTRA.concat(R.intExtra || []) },
        { k: 'testemunhas', rot: 'Testemunha', lista: true, min: 0, tipo: 'pessoa', extra: TEST_EXTRA }].concat(R.grupos || []),
      prazos: R.prazos || [{ rot: 'Conclusão (prazo fixado na portaria)', de: 'data_recebimento', diasCampo: 'prazo_dias', dias: R.prazoPadrao || 30, prorrog: R.prorrog || 0 }],
      modelos: M, fases: R.fases ? R.fases(fasesBase) : fasesBase(R, R.extra), barema: R.barema || ['Autuação e capa', 'Oitivas reduzidas a termo', 'Documentos juntados com termo de juntada', 'Relatório responde a todos os quesitos', 'Ofício de remessa com total de folhas']
    });
  }

  // ======================================================== RIP
  simples({ id: 'rip', sigla: 'RIP', siglaRef: 'RIP', nome: 'Relatório de Investigação Preliminar', grupo: 'Apuração preliminar', icone: '🧭',
    descricao: 'Investigação preliminar para esclarecer autoria e materialidade antes de eventual processo regular (MAPPA arts. 105 a 125).',
    fonte: B + 'rip-relat%C3%B3rio-de-investiga%C3%A7%C3%A3o-preliminar', drive: 'https://drive.google.com/drive/folders/1Geif8QV6tcbqfpejV86O343n7lDyDS1x',
    legislacao: ['MAPPA – arts. 105 a 125 (RIP); arts. 6º e 7º (justificação e absolvição); arts. 531 e 548', 'ICCPM/BM nº 01/2014, art. 78'],
    semAutuacao: true, rotNumero: 'Despacho de instauração nº', phNumero: '000/2026-RIP/34º BPM', refTxt: 'Despacho nº {portaria}', refCapa: 'DESPACHO Nº {portaria}',
    enc: 'ENCARREGADO', intRot: 'RECLAMANTE', intCap: 'Reclamante / denunciante', reds: true,
    campos: [{ k: 'investigados_txt', rot: 'Militar(es) investigado(s) (nº, posto e nome)', tipo: 'textarea', sec: 'Fato', span: 3 }],
    conclusoes: ['', 'não há indícios de crime militar, transgressão disciplinar, crime comum ou ato de improbidade (arquivamento)', 'há indícios a apurar (remessa à autoridade delegante, sem parecer)'],
    prazos: [{ rot: 'Conclusão do RIP (15 dias corridos do dia seguinte ao recebimento)', de: 'data_recebimento', dias: 15, prorrog: 10 }],
    orig: { capa: '1i472KBr_IKFEXWXBNqJ3y0EDxTHerM04', notint: '142e_wqW7CZzmzUBIrx8pyok6QCOk91qy', declint: '1AngpuFTP8ewsFURwXf1WlbnnMY8PWYdN', depo: '1oVEDgHk-b6JMPQMSxAq3ZKf_9M2yGA1b', remessa: '1S1XA9rKKUoxi_s3_cefjAM8GjWnMWMye' },
    contexto: function (c, e) {
      var arq = /^não há/.test(e.dados.conclusao || '');
      c.rip_conclusao = arq ? 'Inexistindo indícios, em tese, de crime militar, transgressão disciplinar, crime comum ou ato de improbidade, concluo pelo arquivamento dos autos, com fundamento em ' + (e.dados.fundamentacao || '==causa de justificação (art. 6º do MAPPA / art. 19 do CEDM) ou de absolvição (art. 7º do MAPPA / art. 439 do CPPM)==') + '.'
        : 'Diante do exposto, remeto os autos à autoridade delegante para os fins de direito.';
    },
    pecas: {
      quesitos: { titulo: 'Quesitos via Painel Administrativo (militar investigado)', arquivo: 'Quesitos via PA', original: '1gt__wrS1p6B1UF2JPnbjlIFEIIUxvMCq', texto: L(
        '< **Assunto:** RIP – {ref} – quesitos', '< **Ao(s):** {investigados_txt}', '.',
        '> Na condição de Encarregado do Relatório de Investigação Preliminar instaurado pelo {ref}, solicito que Vossa Senhoria responda, pelo Painel Administrativo, até ==data==, aos quesitos abaixo, ciente de que pode permanecer em silêncio quanto às perguntas que possam incriminá-lo (art. 5º, LXIII, da CF/88):',
        '< 1) ==quesito objetivo==;', '< 2) ==quesito objetivo==;', '< 3) Deseja acrescentar algo sobre os fatos?', '@ {encarregado_ass} | ENCARREGADO'),
        orientacao: 'Junte a mensagem, o relatório de acesso e a resposta. Evite perguntas abertas.' },
      relatorio: { titulo: 'Relatório do RIP', arquivo: 'Relatorio RIP', original: '', texto: L('# RELATÓRIO DE INVESTIGAÇÃO PRELIMINAR – RIP', '.',
        '< **1. ENCARREGADO DO RIP:**', '| {encarregado_id}, {encarregado_unidade}.',
        '< **2. OBJETO:**', '| {fato}{#data_fato} Fato ocorrido em {data_fato}{#hora_fato}, por volta das {hora_fato}{/hora_fato}{#local_fato}, em {local_fato}{/local_fato}.{/data_fato} Origem: {origem}.',
        '< **3. DENUNCIANTE / COMUNICANTE / RECLAMANTE:**', '[[interessados_lista]]', '| {i_qualificacao}. ==Síntese da reclamação.==', '[[/interessados_lista]]',
        '< **4. MILITAR INVESTIGADO:**', '| {investigados_txt}. ==Informar se foi ouvido (quesitos via PA, fl. __) e sintetizar.==',
        '< **5. PROVAS DOCUMENTAIS E OUTRAS:**', '[[diligencias_lista]]', '| {i_t};', '[[/diligencias_lista]]', '[[!diligencias_lista]]', '| ==descrever cada prova e a folha==.', '[[/!diligencias_lista]]',
        '< **6. PROVAS TESTEMUNHAIS:**', '[[testemunhas_lista]]', '| {i_qualificacao}, termo às fls. ____.', '[[/testemunhas_lista]]',
        '< **7. ANÁLISE DAS PROVAS:**', '| ==Confrontar as provas e fundamentar a existência ou não de indícios de crime militar, transgressão, crime comum ou improbidade.==',
        '< **8. CONCLUSÃO:**', '| {rip_conclusao}', '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO'),
        orientacao: 'Havendo indícios, a conclusão é SOMENTE "remeto os autos à autoridade delegante para os fins de direito": no RIP não há parecer, não se sugere PCD/SAD/IPM e não se cita artigo do CEDM.' }
    },
    fases: function () {
      return [
        { id: 'inst', titulo: 'Instauração', passos: [
          { id: 'r01', titulo: 'Recebimento do despacho', quem: 'Encarregado', base: 'MAPPA art. 105', oque: 'Anote a data: o prazo começa no dia seguinte. Não há termo de autuação; a numeração pode começar no despacho.' },
          { id: 'r02', modelo: 'capa', titulo: 'Capa', quem: 'Encarregado', base: 'MAPPA', oque: 'A capa não é obrigatória, não é numerada nem assinada e não leva termo de autuação. A fl. 01 é o despacho de instauração.', erros: ['Tratar a capa como obrigatória com autuação, como na SAD.'] }
        ]},
        { id: 'instr', titulo: 'Coleta de provas', passos: [
          { id: 'r03', modelo: 'notint', titulo: 'Notificação de comparecimento do reclamante', quem: 'Encarregado', base: 'MAPPA', opcional: true },
          { id: 'r04', modelo: 'declint', titulo: 'Termo de declarações do reclamante', quem: 'Encarregado', base: 'MAPPA', erros: ['Colher compromisso do reclamante (ele é advertido sobre falsa acusação, sem compromisso).'] },
          { id: 'r05', modelo: 'quesitos', titulo: 'Quesitos via PA ao militar investigado', quem: 'Encarregado', base: 'MAPPA; CF art. 5º, LXIII', erros: ['Perguntas abertas.'] },
          { id: 'r06', modelo: 'depo', titulo: 'Termo de depoimento de testemunha (1 a 3)', quem: 'Encarregado', base: 'MAPPA', opcional: true },
          { id: 'r07', titulo: 'Provas materiais e digitais', quem: 'Encarregado', base: 'MAPPA', oque: 'Portal de Serviços: GPS, rádio, auditoria REDS, CFTV, escalas. Juntar na ordem cronológica, antes do relatório, sem termo de juntada. Provas digitais com HASH.' }
        ]},
        { id: 'final', titulo: 'Relatório e remessa', passos: [
          { id: 'r08', modelo: 'sobrest', titulo: 'Sobrestamento / prorrogação', quem: 'Encarregado', base: 'MAPPA art. 121', opcional: true, oque: 'Prazo de 15 dias corridos, prorrogável por mais 10 (§ 1º); em casos excepcionais, renovação ou sobrestamento autorizados pela autoridade e lançados no sistema de controle, sem ato formal nem publicação (§ 2º). Peça antes do fim do prazo, por ofício ou mensagem institucional (§ 3º).' },
          { id: 'r09', modelo: 'relatorio', titulo: 'Relatório do RIP', quem: 'Encarregado', base: 'MAPPA arts. 105 a 125', erros: ['Sugerir instauração de PCD/SAD/IPM ou citar artigo do CEDM quando há indícios.'] },
          { id: 'r10', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Encarregado', base: 'MAPPA' }
        ]}
      ];
    },
    barema: ['Capa sem autuação (RIP)', 'Reclamante advertido sobre falsa acusação, sem compromisso', 'Quesitos via PA com relatório de acesso', 'Provas digitais com HASH', 'Conclusão sem parecer quando há indícios', 'Prazo de 15 dias (+10) observado']
  });

  // ======================================================== AO – Atestado de Origem
  simples({ id: 'ao', sigla: 'AO', siglaRef: 'AO', nome: 'Atestado de Origem', grupo: 'Saúde e pessoal', icone: '🩺',
    descricao: 'Apura se o acidente ou moléstia ocorreu em serviço e o nexo de causalidade, para amparo do militar (Res. 5.213/2022-CG).',
    fonte: B + 'ao-atestado-de-origem', drive: 'https://drive.google.com/drive/folders/1GXOu9Hg3fyPm48TE0e5b5_qJDySbIve1',
    legislacao: ['Resolução nº 5.213/2022-CG (Atestado de Origem)', 'MAPPA (subsidiário), arts. 21, 531, 543 e 548'],
    enc: 'ENCARREGADO', intRot: 'ACIDENTADO', intCap: 'Militar acidentado', intTipo: 'militar', rotDataFato: 'Data do acidente', rotFato: 'Síntese do acidente / moléstia',
    campos: [{ k: 'cac', rot: 'CAc nº / data de protocolo', sec: 'Fato' }, { k: 'ldl', rot: 'LDL (lesão, CID, grau, afastamento)', tipo: 'textarea', sec: 'Fato', span: 3 },
      { k: 'jcs', rot: 'Manifestação da JCS/JRS (lesão preexistente ou moléstia profissional)', tipo: 'textarea', sec: 'Instrução', span: 3 }],
    conclusoes: ['', 'restou comprovado o acidente em serviço, com nexo de causalidade (sugere-se AMPARO)', 'não restou comprovado o acidente em serviço ou o nexo de causalidade (sugere-se DESAMPARO)'],
    prazos: [{ rot: 'Conclusão do AO (15 dias corridos, +10)', de: 'data_recebimento', dias: 15, prorrog: 10 }],
    quesitos: ['O fato ocorreu em serviço? Qual a dinâmica?', 'Enquadra-se em alguma hipótese do art. 4º da Res. 5.213/2022? Por ordem de quem?', 'Há nexo causal (art. 3º, §§ 2º e 3º), afastada causa extrainstitucional?',
      'Houve negligência, imprudência ou imperícia do acidentado que contribuiu diretamente? (em veículo: EPI e normas do CONTRAN)', 'Houve transgressão disciplinar ou ato ilícito que concorreu diretamente?',
      'Enquadra-se em alguma das hipóteses do art. 7º (percorrer os incisos)?', 'Qual a classificação da causa (física, química, biológica, ergonômica; causa ou concausa – art. 3º, § 5º)?',
      'Trata-se de lesão preexistente ou moléstia profissional? (manifestação da JCS/JRS: {jcs})', 'Diagnósticos médico-odontológicos, com CID, data e folha: {ldl}'],
    orig: { capa: '11m8DhYQdrh0_oPA05xYTlF47dsFRcq26', notint: '1Ba7y3i39qNbDG12O4trlv1ajCawTjJfY', declint: '1pdOxAqAFAnsesbpgo-0bKl9F3vl1OWi2', nottest: '1pamu50Ots-ly6JaQTr_c3HTUnHB29v1b', depo: '1wPcuXrEepMYCcVyghUSkR0RDKvH6YCnp', juntada: '1UiiEIIGfmjjQL9vivw40nGY1xk5FUhBV', remessa: '14UgI-kkjizZerrsMI3KBrRnIB9aqHs9d' },
    preparo: 'Confira CAc (itens 1 a 4), LDL e anexos. Não há fase de defesa: o acidentado é interessado e principal fonte. Documentos médicos devem ser pedidos ao próprio militar.',
    orientRel: 'Relate de forma sucinta, responda todos os quesitos e sugira amparo ou desamparo (não vincula o Comandante). Declarações do acidentado em prosa corrida. Atenção à exceção do art. 6º, § 9º, quando a CAc for intempestiva.',
    errosRel: ['Concluir sobre lesão preexistente sem parecer da JCS/JRS.', 'Esquecer a exceção do art. 6º, § 9º (CAc intempestiva).'],
    barema: ['CAc, LDL e portaria nos autos', 'Oitiva do acidentado e testemunhas da CAc', 'Juntadas por termo', 'JCS/JRS consultada quando há lesão preexistente ou moléstia profissional', 'Todos os quesitos respondidos', 'Sugestão de amparo/desamparo', 'Ofício de remessa'] });

  // ======================================================== IPD – Instrução Provisória de Deserção
  simples({ id: 'ipd', sigla: 'IPD', siglaRef: 'IPD', nome: 'Instrução Provisória de Deserção', grupo: 'Polícia Judiciária Militar', icone: '🚷',
    descricao: 'Formaliza a ausência e a consumação da deserção (CPM art. 187), com inventário dos bens e remessa à Justiça Militar.',
    fonte: B + 'ipd-instru%C3%A7%C3%A3o-provis%C3%B3ria-de-deser%C3%A7%C3%A3o', drive: 'https://drive.google.com/drive/folders/1nLkls2EuTwwwlAqvSikWrO7uXvTnqhV9',
    legislacao: ['CPM – art. 187 (deserção: ausência por mais de oito dias)', 'CPPM – arts. 451 a 457 (processo de deserção de oficial e de praça)', 'Manual de PJM (BEPM nº 09/2024)'],
    rotNumero: 'Despacho de instauração nº', refTxt: 'Despacho nº {portaria}', refCapa: 'DESPACHO Nº {portaria}', enc: 'ENCARREGADO', intRot: 'AUSENTE', intCap: 'Militar ausente', intTipo: 'militar',
    rotDataFato: 'Início da ausência', rotFato: 'Circunstâncias da ausência', notOpcional: true,
    campos: [{ k: 'hora_ausencia', rot: 'Hora em que deveria se apresentar', tipo: 'time', sec: 'Fato' }, { k: 'bens', rot: 'Bens e material da Fazenda em poder do militar / inventário', tipo: 'textarea', sec: 'Instrução', span: 3 },
      { k: 'ajme', rot: 'Juízo (AJME)', tipo: 'select', op: ['1ª AJME', '2ª AJME', '3ª AJME'], sec: 'Relatório' }],
    prazos: [{ rot: 'Consumação da deserção (ausência por mais de 8 dias – CPM art. 187)', de: 'data_fato', dias: 8 }],
    contexto: function (c) { c.ajme = c.ajme || '1ª AJME'; },
    pecas: {
      parte_aus: { titulo: 'Parte de ausência', arquivo: 'Parte de ausencia', original: '15VyMkTB2t-CSFk45TRh9IFfVgz091ehz', texto: L('# PARTE DE AUSÊNCIA', '.',
        '> Participo a Vossa Senhoria que o {interessados1_id}, lotado no(a) {interessados1_unidade}, deixou de se apresentar ao serviço/expediente no dia {data_fato}, às {hora_ausencia}, sem comunicação ou justificativa, encontrando-se ausente desde então. ==Descrever diligências de localização (contato telefônico, residência, hospitais, REDS)==.',
        '-> {fecho}', '@ ==NOME, POSTO== | COMANDANTE DA FRAÇÃO') },
      inventario: { titulo: 'Termo de inventário', arquivo: 'Termo de inventario', original: '1U0vfn5Ym5VlrlSYsu0W_Yc3X0W2KALI8', texto: L('# TERMO DE INVENTÁRIO', '.',
        '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no quartel do {unidade}, na presença das testemunhas abaixo, procedi ao inventário dos objetos, armamento, equipamentos e demais bens pertencentes à Fazenda Pública ou ao militar ausente {interessados1_id}, a saber: {bens}. Do que, para constar, lavro este termo.',
        '@ TESTEMUNHA', '@ TESTEMUNHA', '@ {encarregado_ass} | ENCARREGADO') },
      parte_des: { titulo: 'Parte de deserção', arquivo: 'Parte de desercao', original: '1_47dev6JDVeJD8cYUQ8qYYNM3nfmOYpA', texto: L('# PARTE DE DESERÇÃO', '.',
        '> Participo a Vossa Senhoria que o {interessados1_id}, ausente desde {data_fato}, completou mais de oito dias de ausência sem licença, consumando, em tese, o crime de deserção previsto no art. 187 do Código Penal Militar.',
        '-> {fecho}', '@ ==NOME, POSTO== | COMANDANTE DA FRAÇÃO') },
      termo_des: { titulo: 'Termo de deserção', arquivo: 'Termo de desercao', original: '1zKXDtAjELr4DZWrW5VUB4AonfGjDQNRS', texto: L('# TERMO DE DESERÇÃO', '.',
        '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no quartel do {unidade}, presentes as testemunhas abaixo, lavro o presente termo para registrar que o {interessados1_id}, lotado no(a) {interessados1_unidade}, ausentou-se sem licença em {data_fato}, permanecendo ausente por mais de oito dias, pelo que se considera desertor, nos termos do art. 187 do Código Penal Militar e dos arts. 451 e seguintes do Código de Processo Penal Militar. ==Informar a publicação da exclusão/agregação conforme o caso.==',
        '@ TESTEMUNHA', '@ TESTEMUNHA', '@ {autoridade} | COMANDANTE'), orientacao: 'O termo de deserção é lavrado após a consumação (mais de oito dias de ausência) e assinado pelo comandante e por duas testemunhas.' },
      oficio_jme: { titulo: 'Ofício à Justiça Militar', arquivo: 'Oficio JME', original: '1BKfa-kL0aQvZEym_9_6OsvBP2yHqZXIt', texto: L('< Ofício nº ____/{data_doc_ano} – IPD', '-> {fecho}', '.',
        '< **Do:** {autoridade}', '< **Ao:** Exmo. Sr. Juiz de Direito do Juízo Militar – {ajme}', '< **Assunto:** remessa de Instrução Provisória de Deserção', '.',
        '> Encaminho a Vossa Excelência os autos da Instrução Provisória de Deserção referente ao {interessados1_id}, ausente desde {data_fato}, para as providências legais, nos termos do art. 454 do Código de Processo Penal Militar.',
        '@ {autoridade} | COMANDANTE') }
    },
    fases: function () {
      return [
        { id: 'aus', titulo: 'Ausência', passos: [
          { id: 'd01', modelo: 'parte_aus', titulo: 'Parte de ausência', quem: 'Comandante da fração', base: 'CPPM' },
          { id: 'd02', modelo: 'capa', titulo: 'Capa / autuação', quem: 'Encarregado', base: 'Manual de PJM' },
          { id: 'd03', modelo: 'inventario', titulo: 'Termo de inventário', quem: 'Encarregado', base: 'CPPM art. 456', erros: ['Deixar de inventariar armamento e material da Fazenda.'] },
          { id: 'd04', modelo: 'juntada', titulo: 'Termo de juntada (escalas, contatos, diligências de localização)', quem: 'Encarregado', base: 'CPPM', opcional: true }
        ]},
        { id: 'des', titulo: 'Deserção', passos: [
          { id: 'd05', modelo: 'parte_des', titulo: 'Parte de deserção', quem: 'Comandante da fração', base: 'CPM art. 187', prazo: true },
          { id: 'd06', modelo: 'termo_des', titulo: 'Termo de deserção', quem: 'Comandante e 2 testemunhas', base: 'CPPM arts. 451 a 457', erros: ['Lavrar o termo antes de completados mais de 8 dias de ausência.'] },
          { id: 'd07', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Encarregado', base: 'CPPM' },
          { id: 'd08', modelo: 'oficio_jme', titulo: 'Ofício à Justiça Militar Estadual', quem: 'Comandante', base: 'CPPM art. 454' }
        ]}
      ];
    },
    barema: ['Parte de ausência com diligências de localização', 'Inventário dos bens com 2 testemunhas', 'Contagem correta dos 8 dias', 'Parte e termo de deserção assinados', 'Remessa à JME'] });

  // ======================================================== SINSO – Sindicância Social
  simples({ id: 'sinso', sigla: 'SINSO', siglaRef: 'SINSO', nome: 'Sindicância Social', grupo: 'Saúde e pessoal', icone: '🤝',
    descricao: 'Estudo social que fundamenta pedidos como transferência para tratamento de saúde de pessoa da família e redução de carga horária (Res. 4.307/2014-CG).',
    fonte: B + 'sinso-sindic%C3%A2ncia-social/transfer%C3%AAncia-para-tratamento-de-doen%C3%A7a-de-pessoa-da-familia', drive: 'https://drive.google.com/drive/folders/1m-56FgL3OINaqYdA8fH0tEeb7DmsLq6Q',
    legislacao: ['Resolução nº 4.307/2014-CG – Diretrizes de Assistência Social e Sindicância Social', 'MAPPA (subsidiário)'],
    enc: 'SINDICANTE', intRot: 'REQUERENTE', intCap: 'Militar requerente', intTipo: 'militar', rotDataFato: 'Data do requerimento', rotFato: 'Objeto do requerimento',
    campos: [{ k: 'modalidade', rot: 'Modalidade', tipo: 'select', op: ['', 'Transferência para tratamento de saúde de pessoa da família', 'Transferência para tratamento de saúde do militar', 'Redução de carga horária'], sec: 'Fato', span: 2 },
      { k: 'familiar', rot: 'Familiar (nome, parentesco, idade, diagnóstico)', tipo: 'textarea', sec: 'Fato', span: 3 },
      { k: 'visita', rot: 'Visita domiciliar (data, presentes, condições observadas)', tipo: 'textarea', sec: 'Instrução', span: 3 },
      { k: 'rede_apoio', rot: 'Rede de apoio familiar e tratamento disponível no local atual', tipo: 'textarea', sec: 'Instrução', span: 3 }],
    conclusoes: ['', 'a situação socioeconômica e de saúde comprovada justifica o atendimento do pedido', 'a situação apurada não justifica o atendimento do pedido'],
    quesitos: ['A doença/condição está comprovada por laudo médico atualizado? (fls.)', 'O tratamento é indisponível ou insuficiente na localidade atual do militar?', 'A presença do militar é indispensável ao tratamento? Há outros familiares que possam prestar assistência?',
      'Qual a composição e a renda do núcleo familiar e a rede de apoio? ({rede_apoio})', 'O que foi constatado na visita domiciliar? ({visita})'],
    preparo: 'A SINSO tem caráter sigiloso: dados de saúde e sociais só nos autos. Leia a Res. 4.307/2014-CG (sigilo, prazo e quem pode ser sindicante).',
    pecas: {
      visita: { titulo: 'Relatório de visita domiciliar', arquivo: 'Relatorio de visita domiciliar', texto: L('# RELATÓRIO DE VISITA DOMICILIAR', '.', '< **Referência:** {ref}', '.',
        '> Em ==data==, às ==hora==, este Sindicante compareceu à residência do {interessados1_id}, situada em ==endereço==, onde ==descrever presentes, condições de moradia, situação do familiar, uso de medicamentos, cuidadores==. {visita}',
        '-> {fecho}', '@ {encarregado_ass} | SINDICANTE'), orientacao: 'Registre apenas fatos observados, sem juízo de valor; preserve o sigilo.' },
      decl_fam: { titulo: 'Termo de declarações de familiar', arquivo: 'Termo de declaracoes de familiar', por: 'testemunhas', oitiva: true, texto: L('# TERMO DE DECLARAÇÕES', '.', '< **Referência:** {ref}', '.',
        '> Aos {p_data_oitiva_dia_ext} dias do mês de {p_data_oitiva_mes} do ano de {p_data_oitiva_ano_ext}, compareceu {p_qualificacao}, familiar do requerente, o(a) qual DECLAROU QUE: ==descrever o relato sobre a situação de saúde e familiar==.',
        '> Nada mais disse. Lido e achado conforme, vai assinado.', '-> {fecho}', '@ {p_ass} | DECLARANTE', '@ {encarregado_ass} | SINDICANTE') }
    },
    extra: { instr: [{ id: 's11', modelo: 'visita', titulo: 'Relatório de visita domiciliar', quem: 'Sindicante', base: 'Res. 4.307/2014-CG' }, { id: 's12', modelo: 'decl_fam', titulo: 'Termo de declarações de familiar', quem: 'Sindicante', base: 'Res. 4.307/2014-CG', opcional: true }] },
    barema: ['Sigilo preservado', 'Laudo médico atualizado nos autos', 'Visita domiciliar registrada', 'Quesitos respondidos', 'Parecer social fundamentado'] });

  // ======================================================== PAB – Ato de Bravura
  simples({ id: 'pab', sigla: 'PAB', siglaRef: 'PAB', nome: 'Procedimento de Ato de Bravura', grupo: 'Saúde e pessoal', icone: '🎖️', semGuia: true,
    descricao: 'Apura se a conduta do militar configura ato de bravura, para fins de recompensa ou promoção.',
    fonte: B + 'pab-procedimento-de-ato-de-bravura',
    legislacao: ['Estatuto dos Militares de MG – Lei nº 5.301/1969 (promoção por ato de bravura; confira o dispositivo vigente)', 'Decreto nº 42.843/2002 (recompensas e CEDMU)', 'MAPPA – Capítulo de concessão de recompensas (modelos referenciais)'],
    enc: 'ENCARREGADO', intRot: 'MILITAR INDICADO', intCap: 'Militar indicado', intTipo: 'militar', rotFato: 'Descrição do ato',
    conclusoes: ['', 'a conduta configura ato de bravura', 'a conduta não configura ato de bravura, podendo ensejar outra recompensa'],
    quesitos: ['O ato foi praticado em serviço ou em razão da função? Qual a dinâmica?', 'Houve risco real e iminente à vida ou à integridade física do militar?', 'A conduta foi voluntária e excedeu o cumprimento normal do dever?',
      'Qual o resultado obtido (vidas salvas, prisão, preservação de patrimônio)?', 'Há provas independentes (testemunhas, REDS, imagens, imprensa)? (fls.)'],
    barema: ['Proposta e despacho de instauração', 'Oitiva do indicado e testemunhas', 'Provas independentes do ato', 'Quesitos respondidos', 'Parecer fundamentado'] });

  // ======================================================== PAC – Acúmulo de Cargo
  simples({ id: 'pac', sigla: 'PAC', siglaRef: 'PAC', nome: 'Processo de Acúmulo de Cargo', grupo: 'Administrativo', icone: '🗂️', semGuia: true,
    descricao: 'Verifica a licitude da acumulação de cargo, emprego ou função pública pelo militar e a compatibilidade de horários.',
    fonte: B + 'pac-processo-de-ac%C3%BAmulo-de-cargo',
    legislacao: ['CF/88 – art. 37, XVI e XVII, e art. 42, § 3º (acumulação por militares estaduais)', 'Norma interna da PMMG sobre acumulação (confira a vigente)'],
    enc: 'ENCARREGADO', intRot: 'MILITAR', intCap: 'Militar', intTipo: 'militar', rotFato: 'Cargo/emprego acumulado (órgão, cargo, carga horária)',
    conclusoes: ['', 'a acumulação é lícita e há compatibilidade de horários', 'a acumulação é ilícita ou não há compatibilidade de horários'],
    quesitos: ['Qual o cargo, emprego ou função acumulado, o órgão e a natureza (professor, saúde, técnico-científico)?', 'Há compatibilidade de horários com a escala do militar? (escalas e declaração do órgão, fls.)',
      'A acumulação se enquadra nas hipóteses do art. 37, XVI, c/c art. 42, § 3º, da CF/88?', 'Houve prejuízo ao serviço policial militar?'],
    pecas: { oficio_orgao: { titulo: 'Ofício ao órgão do outro vínculo', arquivo: 'Oficio ao orgao', texto: L('< Ofício nº ____/{data_doc_ano} – PAC', '-> {fecho}', '.',
      '< **Do:** {encarregado_posto_nome}, Encarregado', '< **Ao:** ==órgão / responsável pelo RH==', '< **Assunto:** solicitação de informações funcionais', '.',
      '> Na condição de Encarregado de procedimento administrativo, solicito informar se o(a) {interessados1_id} mantém vínculo com esse órgão, o cargo ocupado, a carga horária semanal e os horários de trabalho, encaminhando declaração assinada.',
      '@ {encarregado_ass} | ENCARREGADO') } },
    extra: { instr: [{ id: 'a11', modelo: 'oficio_orgao', titulo: 'Ofício ao órgão do outro vínculo', quem: 'Encarregado', base: 'CF art. 37, XVI' }] },
    barema: ['Declaração do outro órgão com horários', 'Escalas do militar juntadas', 'Análise da compatibilidade de horários', 'Enquadramento constitucional'] });

  // ======================================================== PRU – Ressarcimento de Uniformes
  simples({ id: 'pru', sigla: 'PRU', siglaRef: 'PRU', nome: 'Procedimento de Ressarcimento de Uniformes', grupo: 'Administrativo', icone: '👕', semGuia: true,
    descricao: 'Apura extravio ou dano de peças de uniforme/equipamento distribuídas e a responsabilidade pelo ressarcimento.',
    fonte: B + 'pru-procedimento-de-ressarcimento-de-uniformes',
    legislacao: ['Regulamento de Uniformes e norma de distribuição de fardamento da PMMG (confira a vigente)', 'MAPPA (subsidiário)'],
    enc: 'ENCARREGADO', intRot: 'MILITAR', intCap: 'Militar responsável', intTipo: 'militar', rotFato: 'Peças extraviadas/danificadas e circunstâncias',
    campos: [{ k: 'valor', rot: 'Valor apurado (R$)', tipo: 'reais', sec: 'Relatório' }],
    conclusoes: ['', 'o militar é responsável e deve ressarcir', 'não há responsabilidade do militar (desgaste natural, caso fortuito ou em serviço)'],
    quesitos: ['Quais peças, quantidades e datas de distribuição? (fls.)', 'Como ocorreu o extravio ou dano?', 'Houve culpa ou dolo do militar, ou desgaste natural/caso fortuito/serviço?', 'Qual o valor a ressarcir ({valor}) e a forma de ressarcimento?'],
    pecas: { tav: { titulo: 'Notificação para defesa (5 dias úteis)', arquivo: 'Notificacao para defesa', por: 'interessados', texto: L('# NOTIFICAÇÃO PARA DEFESA', '.', '< **Referência:** {ref}', '< **Notificado:** {p_id}', '.',
      '> NOTIFICO Vossa Senhoria de que, concluída a instrução, apurou-se a sua possível responsabilidade pelo ressarcimento de {fato}, no valor de {valor} ({valor_ext}), sendo-lhe concedido o prazo de 05 (cinco) dias úteis para apresentar defesa escrita ou manifestar concordância com o ressarcimento.',
      '> Recebi em ____/____/________, às ____h____min.', '-> {fecho}', '@ {p_ass} | NOTIFICADO', '@ {encarregado_ass} | ENCARREGADO') } },
    extra: { final0: [{ id: 'u11', modelo: 'tav', titulo: 'Notificação para defesa', quem: 'Encarregado', base: 'CF art. 5º, LV' }] },
    barema: ['Cautela/distribuição das peças nos autos', 'Oitiva do militar', 'Valor apurado com fonte', 'Defesa oportunizada', 'Conclusão sobre responsabilidade'] });

  // ======================================================== IT – Inquérito Técnico
  simples({ id: 'it', sigla: 'IT', siglaRef: 'IT', nome: 'Inquérito Técnico', grupo: 'Polícia Judiciária Militar', icone: '🛠️', semGuia: true,
    descricao: 'Apuração técnica das causas de acidente ou falha com armamento, equipamento ou material, com quesitos técnicos e laudos.',
    fonte: B + 'it-inqu%C3%A9rito-t%C3%A9cnico',
    legislacao: ['Norma interna da PMMG que regula o Inquérito Técnico (confira a vigente com o NJD)', 'MAPPA (subsidiário)'],
    enc: 'ENCARREGADO', intRot: 'ENVOLVIDO', intCap: 'Militar envolvido', intTipo: 'militar', reds: true, rotFato: 'Fato técnico (material, nº de série, ocorrência)',
    campos: [{ k: 'material', rot: 'Material/equipamento (marca, modelo, nº de série, patrimônio)', sec: 'Fato', span: 3 }, { k: 'laudo', rot: 'Laudo/parecer técnico (órgão, nº, conclusão)', tipo: 'textarea', sec: 'Instrução', span: 3 }],
    conclusoes: ['', 'a causa foi falha técnica/material', 'a causa foi falha humana (imperícia, imprudência ou negligência)', 'a causa foi caso fortuito/força maior', 'a causa não pôde ser determinada'],
    quesitos: ['Qual o material envolvido e seu estado de conservação e manutenção? ({material})', 'Qual a dinâmica do fato?', 'O laudo/parecer técnico aponta falha do material? ({laudo})', 'Houve falha humana (procedimento operacional, treinamento)?', 'Que medidas preventivas são recomendadas?'],
    barema: ['Material identificado e acautelado', 'Laudo técnico juntado', 'Oitivas do envolvido e testemunhas', 'Causa definida e fundamentada', 'Medidas preventivas propostas'] });

  // ======================================================== PPA – Pensão Acidentária
  simples({ id: 'ppa', sigla: 'PPA', siglaRef: 'PPA', nome: 'Processo de Pensão Acidentária', grupo: 'Saúde e pessoal', icone: '🕊️', semGuia: true,
    descricao: 'Instrui o pedido de pensão decorrente de acidente em serviço (com AO), reunindo documentos dos beneficiários e o nexo com o serviço.',
    fonte: B + 'ppa-processo-de-pens%C3%A3o-acident%C3%A1ria',
    legislacao: ['Legislação previdenciária dos militares de MG e normas do IPSM (confira a vigente)', 'Resolução nº 5.213/2022-CG (Atestado de Origem)'],
    enc: 'ENCARREGADO', intRot: 'BENEFICIÁRIO', intCap: 'Beneficiário / requerente', rotFato: 'Acidente em serviço e AO de referência',
    campos: [{ k: 'militar_inst', rot: 'Militar instituidor (nº, posto, nome)', sec: 'Fato', span: 3 }, { k: 'ao_ref', rot: 'AO / solução de referência', sec: 'Fato', span: 2 }],
    conclusoes: ['', 'estão presentes os requisitos para a pensão acidentária', 'não estão presentes os requisitos para a pensão acidentária'],
    quesitos: ['Há AO solucionado reconhecendo o acidente em serviço? ({ao_ref})', 'Qual o nexo entre o acidente e o óbito/invalidez?', 'Quem são os beneficiários e qual a documentação comprobatória (certidões, dependência)? (fls.)'],
    barema: ['AO de referência juntado', 'Certidões e documentos dos beneficiários', 'Nexo com o serviço demonstrado', 'Parecer fundamentado'] });

  // ======================================================== PAP – Processo Administrativo Punitivo (fornecedores)
  simples({ id: 'pap', sigla: 'PAP', siglaRef: 'PAP', nome: 'Processo Administrativo Punitivo', grupo: 'Administrativo', icone: '📑', semGuia: true,
    descricao: 'Apura infração de licitante ou contratado e aplica as sanções da Lei 14.133/2021 (advertência, multa, impedimento, inidoneidade).',
    fonte: B + 'pap-processo-administrativo-punitivo',
    legislacao: ['Lei nº 14.133/2021 – arts. 155 a 163 (infrações e sanções) e art. 166 (recurso)', 'Regulamento estadual de MG sobre sanções administrativas a fornecedores (confira o vigente)', 'Contrato/edital de referência'],
    enc: 'PRESIDENTE DA COMISSÃO', intRot: 'CONTRATADO', intCap: 'Empresa/fornecedor', rotFato: 'Infração contratual (cláusula descumprida)',
    campos: [{ k: 'contrato', rot: 'Contrato/empenho/ata nº', sec: 'Fato' }, { k: 'sancao', rot: 'Sanção proposta', tipo: 'select', op: ['', 'advertência', 'multa', 'impedimento de licitar e contratar', 'declaração de inidoneidade'], sec: 'Relatório' },
      { k: 'valor', rot: 'Valor da multa (R$)', tipo: 'reais', sec: 'Relatório' }],
    prazos: [{ rot: 'Defesa do contratado (15 dias úteis – Lei 14.133, arts. 157/158)', de: 'data_fato', dias: 15, uteis: true, info: 'conte da intimação: preencha a data da intimação em "Data do fato"' }],
    conclusoes: ['', 'restou caracterizada a infração', 'não restou caracterizada a infração (arquivamento)'],
    quesitos: ['Qual a obrigação contratual descumprida e a prova do descumprimento? ({contrato})', 'O contratado apresentou defesa? Quais argumentos?', 'Há atenuantes ou agravantes (art. 156, § 1º, da Lei 14.133)?', 'Qual a sanção proporcional ({sancao}) e o valor ({valor})?'],
    pecas: { intimacao: { titulo: 'Intimação para defesa', arquivo: 'Intimacao para defesa', por: 'interessados', texto: L('# INTIMAÇÃO', '.', '< **Referência:** {ref} – {contrato}', '< **Intimado:** {p_qualificacao}', '.',
      '> INTIMO Vossa Senhoria da instauração de processo administrativo para apuração de {fato}, em tese passível das sanções do art. 156 da Lei nº 14.133/2021, concedendo-lhe o prazo de 15 (quinze) dias úteis, contado do recebimento, para apresentar defesa escrita e especificar as provas que pretende produzir.',
      '-> {fecho}', '@ {encarregado_ass} | PRESIDENTE DA COMISSÃO') } },
    extra: { instr: [{ id: 'p11', modelo: 'intimacao', titulo: 'Intimação do contratado para defesa', quem: 'Comissão', base: 'Lei 14.133 arts. 157 e 158', prazo: true }] },
    barema: ['Contrato e prova do descumprimento', 'Intimação com prazo de 15 dias úteis', 'Defesa analisada', 'Dosimetria fundamentada', 'Intimação da decisão e prazo recursal'] });

  // ======================================================== PACE – Constituição de Crédito Estadual
  simples({ id: 'pace', sigla: 'PACE', siglaRef: 'PACE', nome: 'Procedimento Administrativo de Constituição de Crédito Estadual', grupo: 'Administrativo', icone: '💰', semGuia: true,
    descricao: 'Constitui formalmente crédito do Estado (ex.: dano não ressarcido apurado em PAV), com contraditório, para cobrança e inscrição em dívida ativa.',
    fonte: B + 'pace-procedimento-administrativo-de-constitui%C3%A7%C3%A3o-de-cr%C3%A9dito-estadual',
    legislacao: ['Lei estadual nº 14.184/2002 (processo administrativo em MG)', 'Regulamento estadual de constituição de crédito não tributário (confira o vigente)', 'Processo de origem (PAV, PRU etc.)'],
    enc: 'ENCARREGADO', intRot: 'DEVEDOR', intCap: 'Devedor', rotFato: 'Origem do crédito (processo e decisão)',
    campos: [{ k: 'valor', rot: 'Valor original do crédito (R$)', tipo: 'reais', obr: true, sec: 'Fato' }, { k: 'processo_origem', rot: 'Processo de origem e decisão', sec: 'Fato', span: 2 }],
    conclusoes: ['', 'o crédito está constituído e deve seguir para cobrança/inscrição em dívida ativa', 'o crédito foi quitado/parcelado', 'a impugnação foi acolhida (crédito não constituído)'],
    quesitos: ['Qual a origem do crédito e a decisão que o reconheceu? ({processo_origem})', 'Qual o valor e a memória de cálculo? ({valor})', 'O devedor foi notificado e apresentou impugnação ou pagou?'],
    pecas: { notdev: { titulo: 'Notificação do devedor', arquivo: 'Notificacao do devedor', por: 'interessados', texto: L('# NOTIFICAÇÃO', '.', '< **Referência:** {ref}', '< **Notificado:** {p_qualificacao}', '.',
      '> NOTIFICO Vossa Senhoria do débito apurado em {processo_origem}, no valor de {valor} ({valor_ext}), referente a {fato}, para que, no prazo de ==__== dias, efetue o pagamento ou apresente impugnação escrita, ciente de que, não o fazendo, o crédito será constituído e encaminhado para inscrição em dívida ativa.',
      '> Recebi em ____/____/________.', '-> {fecho}', '@ {p_ass} | NOTIFICADO', '@ {encarregado_ass} | ENCARREGADO'), orientacao: 'Confira o prazo de impugnação no regulamento estadual vigente.' } },
    extra: { instr: [{ id: 'e11', modelo: 'notdev', titulo: 'Notificação do devedor', quem: 'Encarregado', base: 'Lei 14.184/2002' }] },
    barema: ['Decisão de origem juntada', 'Memória de cálculo', 'Notificação com prazo', 'Impugnação analisada', 'Encaminhamento para cobrança/dívida ativa'] });

  // ======================================================== PAE – Processo Administrativo Exoneratório
  simples({ id: 'pae', sigla: 'PAE', siglaRef: 'PAE', nome: 'Processo Administrativo Exoneratório', grupo: 'Disciplinar', icone: '🚪', semGuia: true,
    descricao: 'Apura se o aluno ou militar em período de formação/estágio deixou de preencher requisito de ingresso ou permanência (ex.: omissão no FIC), para exoneração.',
    fonte: B + 'pae-processo-administrativo-exonerat%C3%B3rio',
    legislacao: ['MAPPA – Processo Administrativo Exoneratório (modelos referenciais)', 'Diretrizes de Educação da PMMG e edital do concurso', 'CF/88, art. 5º, LV'],
    enc: 'AUTORIDADE PROCESSANTE', intRot: 'ACUSADO', intCap: 'Acusado', intTipo: 'militar', prazoCampo: true, prazoPadrao: 30,
    conclusoes: ['', 'o militar não preenche os requisitos e deve ser exonerado', 'os requisitos estão preenchidos (arquivamento)'],
    quesitos: ['Qual requisito do edital/norma não teria sido preenchido? (item e fls.)', 'Quais provas demonstram o fato (FIC, certidões, REDS, processos)?', 'Quais as teses da defesa e por que são acolhidas ou rejeitadas?'],
    pecas: {
      portaria: { titulo: 'Portaria de convocação (autoridade)', arquivo: 'Portaria PAE', texto: L('# PORTARIA Nº {portaria}', '.',
        '> O {autoridade}, no uso de suas atribuições legais previstas no MAPPA, e CONSIDERANDO QUE: I – o {interessados1_id} ==é aluno do curso … / serve no …==; II – verificou-se que ==os documentos apresentados não satisfazem os requisitos do edital nº … (descrever)==; III – em razão do descrito, o militar encontra-se incurso no ==dispositivo==; RESOLVE: a) convocar e nomear o {encarregado_id} para servir de autoridade processante; b) publicar esta portaria em BI.',
        '-> {fecho}', '@ {autoridade} | AUTORIDADE CONVOCANTE') },
      defesa: { titulo: 'Abertura de vista para defesa', arquivo: 'Abertura de vista PAE', por: 'interessados', texto: L('# TERMO DE ABERTURA DE VISTA PARA DEFESA', '.', '< **Anexos:** autos da {ref}, com {fls_total} fls.', '.',
        '> Nos termos do inciso LV do art. 5º da Constituição Federal, abro vista dos autos ao {p_id} para que, no prazo de ==__== dias úteis, apresente defesa escrita, diretamente ou por defensor constituído, quanto ao fato que lhe é imputado: {fato}. Fica advertido quanto ao art. 316 do CPM.',
        '> Recebi em ____/____/________, às ____h____min.', '-> {fecho}', '@ {p_ass} | ACUSADO', '@ {encarregado_ass} | AUTORIDADE PROCESSANTE') },
      solucao: { titulo: 'Minuta de solução (autoridade)', arquivo: 'Solucao PAE', texto: L('# PORTARIA Nº {portaria} – SOLUÇÃO', '.',
        '> O {autoridade}, no uso de suas atribuições legais, e CONSIDERANDO QUE: I – o Processo Administrativo Exoneratório de {ref} foi instaurado para apurar {fato}; II – em sua defesa, o acusado alegou ==síntese==; III – restou apurado que ==contrapor teses e provas==; IV – a autoridade processante foi de parecer que {parecer}; RESOLVE: a) ==concordar com o parecer e EXONERAR o {interessados1_id} / arquivar==; b) publicar esta solução em BI.',
        '-> {fecho}', '@ {autoridade} | AUTORIDADE CONVOCANTE') }
    },
    extra: { inst: [{ id: 'x11', modelo: 'portaria', titulo: 'Portaria de convocação', quem: 'Autoridade convocante', base: 'MAPPA', opcional: true }],
      final0: [{ id: 'x12', modelo: 'defesa', titulo: 'Abertura de vista para defesa', quem: 'Autoridade processante', base: 'CF art. 5º, LV', prazo: true }],
      final: [{ id: 'x13', modelo: 'solucao', titulo: 'Minuta de solução', quem: 'Autoridade convocante', base: 'MAPPA', opcional: true }] },
    barema: ['Portaria com o requisito não preenchido', 'Defesa oportunizada', 'Provas documentais (FIC, certidões)', 'Relatório enfrenta a defesa', 'Solução publicada'] });

  // ======================================================== PADS – Processo Administrativo Disciplinar Sumário
  simples({ id: 'pads', sigla: 'PADS', siglaRef: 'PADS', nome: 'Processo Administrativo Disciplinar Sumário', grupo: 'Disciplinar', icone: '⚡', semGuia: true,
    descricao: 'Processo demissório sumário conduzido por autoridade processante (CEDM art. 34), com ampla defesa.',
    fonte: B + 'pads-processo-administrativo-disciplinar-sum%C3%A1rio',
    legislacao: ['CEDM – Lei nº 14.310/2002, art. 34 e arts. 63 a 77', 'MAPPA – PADS (modelos referenciais)', 'Of. Circ. 1.067.1.1/2023-CPM e 671/2023-CPM'],
    enc: 'AUTORIDADE PROCESSANTE', intRot: 'ACUSADO', intCap: 'Acusado', intTipo: 'militar', prazoCampo: true, prazoPadrao: 20,
    campos: [{ k: 'tipificacao', rot: 'Tipificação (CEDM)', ph: 'inciso __ do art. 13 c/c inciso I do art. 34', obr: true, sec: 'Fato', span: 2 }],
    conclusoes: ['', 'restou provada a acusação, sendo o militar incapaz de permanecer na Instituição', 'não restou provada a acusação', 'cabe sanção diversa da demissão'],
    quesitos: ['Qual a conduta imputada e sua capitulação ({tipificacao})?', 'Quais provas demonstram a autoria e a materialidade (fls.)?', 'Quais as teses da defesa (prévia e RED) e por que são acolhidas ou rejeitadas?', 'Houve incidentes processuais (prazos, perícias, sobrestamentos)?'],
    pecas: {
      portaria: { titulo: 'Portaria de convocação (autoridade)', arquivo: 'Portaria PADS', texto: L('# PORTARIA Nº {portaria}', '.',
        '> O {autoridade}, no uso de suas atribuições legais previstas no art. 65 do CEDM, e CONSIDERANDO QUE: I – o {interessados1_id} transgrediu, em tese, o {tipificacao} do CEDM, ao {fato}; II – diante da gravidade da falta, estando o militar no conceito "C" e advertido de submissão a PADS, encontra-se em situação que o incapacita para a permanência na Instituição; III – em razão do descrito, deve ser submetido a Processo Administrativo Disciplinar Sumário, nos termos do art. 34 do CEDM; RESOLVE: a) convocar e nomear o {encarregado_id} para servir de autoridade processante; b) publicar esta portaria em BI.',
        '-> {fecho}', '@ {autoridade} | AUTORIDADE CONVOCANTE') },
      defprev: { titulo: 'Abertura de vista para defesa prévia', arquivo: 'Abertura de vista defesa previa', por: 'interessados', texto: L('# ABERTURA DE VISTA PARA A DEFESA PRÉVIA', '.', '< **Anexos:** autos da {ref}, com {fls_total} fls.', '.',
        '> Nos termos do inciso LV do art. 5º da Constituição Federal e do CEDM, considerando que o {p_id} cometeu, em tese, o {tipificacao} do CEDM, ao {fato}, passo os documentos que compõem a peça acusatória para que apresente, facultativamente, defesa prévia com argumentos, provas e rol de testemunhas. Ao final da instrução, ser-lhe-á aberta vista para as Razões Escritas de Defesa. Fica advertido quanto ao art. 316 do CPM.',
        '> Recebi em ____/____/________, às ____h____min.', '-> {fecho}', '@ {p_ass} | ACUSADO', '@ {encarregado_ass} | AUTORIDADE PROCESSANTE') },
      interr: { titulo: 'Termo de interrogatório (último ato)', arquivo: 'Termo de interrogatorio PADS', por: 'interessados', oitiva: true, texto: L('# TERMO DE INTERROGATÓRIO', '.', '< **Referência:** {ref}', '.',
        '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, compareceu o {p_qualificacao}, acompanhado de seu defensor, o qual, cientificado da acusação e advertido do direito de permanecer em silêncio (art. 5º, LXIII, da CF/88), ==declarou que deseja responder / fará uso do silêncio total (encerrar o termo)==. PERGUNTADO: ==pergunta==; RESPONDEU QUE: ==descrever o que for relatado==.',
        '> DADA A PALAVRA À DEFESA: ==nada perguntou / perguntas==. Nada mais disse. Lido e achado conforme, vai assinado.', '@ {p_ass} | ACUSADO', '@ DEFENSOR', '@ {encarregado_ass} | AUTORIDADE PROCESSANTE') },
      red: { titulo: 'TAV – Razões Escritas de Defesa', arquivo: 'TAV RED PADS', por: 'interessados', texto: L('# TERMO DE ABERTURA DE VISTA (TAV) PARA AS RAZÕES ESCRITAS DE DEFESA', '.', '< **Anexos:** autos da {ref}, com {fls_total} fls.', '.',
        '> Abro vista dos autos ao {p_id} e a seu defensor para que, no prazo de 05 (cinco) dias úteis (10 com mais de um acusado), apresentem as Razões Escritas de Defesa, considerando que pesa em seu desfavor o {tipificacao} do CEDM, ao {fato}. A não apresentação injustificada acarreta a revelia, com nomeação de defensor. Fica advertido quanto ao art. 316 do CPM.',
        '> Recebi em ____/____/________, às ____h____min.', '-> {fecho}', '@ {p_ass} | ACUSADO', '@ DEFENSOR', '@ {encarregado_ass} | AUTORIDADE PROCESSANTE') }
    },
    extra: { inst: [{ id: 'z11', modelo: 'portaria', titulo: 'Portaria de convocação', quem: 'Autoridade convocante', base: 'CEDM arts. 34 e 65', opcional: true }],
      instr: [{ id: 'z12', modelo: 'defprev', titulo: 'Abertura de vista para defesa prévia', quem: 'Autoridade processante', base: 'CEDM' }, { id: 'z13', modelo: 'interr', titulo: 'Interrogatório (último ato da instrução)', quem: 'Autoridade processante', base: 'Of. Circ. 1.067.1.1/2023-CPM' }],
      final0: [{ id: 'z14', modelo: 'red', titulo: 'TAV – RED', quem: 'Autoridade processante', base: 'CEDM; MAPPA', prazo: true }] },
    barema: ['Portaria com fato e capitulação', 'Defensor presente nos atos', 'Interrogatório ao final', 'RED com prazo correto', 'Relatório enfrenta todas as teses', 'Remessa ao CEDMU antes da decisão'] });

  // ======================================================== PAD – Processo Administrativo Disciplinar (CPAD)
  (function () {
    var R = { id: 'pad', sigla: 'PAD', siglaRef: 'PAD', nome: 'Processo Administrativo Disciplinar', enc: 'PRESIDENTE DA CPAD', intRot: 'ACUSADO', intCap: 'Acusado', intTipo: 'militar', prazoPadrao: 40,
      campos: [{ k: 'tipificacao', rot: 'Tipificação (CEDM)', ph: 'inciso __ do art. 13 c/c inciso II do art. 64', obr: true, sec: 'Fato', span: 2 },
        { k: 'publicacao', rot: 'Publicação da portaria (BI nº e data)', sec: 'Instauração' },
        { k: 'data_publicacao', rot: 'Data da publicação', tipo: 'date', sec: 'Instauração', linha: 'Publicação' },
        { k: 'data_instalacao', rot: 'Reunião de instalação', tipo: 'date', sec: 'Instauração', linha: 'Instalação' },
        { k: 'data_tav_final', rot: 'Notificação do TAV final (último acusado)', tipo: 'date', sec: 'Prazos', linha: 'TAV final' }],
      conclusoes: ['', 'a CPAD deliberou pela demissão / perda do posto ou graduação', 'a CPAD deliberou pela reforma disciplinar compulsória', 'a CPAD deliberou por sanção ou medida diversa', 'a CPAD deliberou pelo arquivamento'] };
    var M = pecasBase(R);
    function rodape() { return ['@ ACUSADO', '@ DEFENSOR', '@ {encarregado_ass} | PRESIDENTE DA CPAD', '@ {relator_ass} | INTERROGANTE/RELATOR', '@ {escrivao_ass} | ESCRIVÃO DA CPAD'].join('\n'); }
    M.capa = { titulo: 'Autuação', arquivo: 'Autuacao PAD', original: '', texto: L('.', '# PROCESSO ADMINISTRATIVO DISCIPLINAR (PAD)', '.', '## PORTARIA Nº {portaria}', '.',
      '< **PRESIDENTE:** {encarregado}', '< **INTERROGANTE / RELATOR:** {relator}', '< **ESCRIVÃO:** {escrivao}', '< **ACUSADO(S):** {interessados_capa}', '.', '# AUTUAÇÃO', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no Quartel do {unidade}, autuo a portaria de convocação, a nomeação e os demais documentos que adiante seguem. Do que, para constar, lavro a presente, que digitei e assino.',
      '@ {escrivao_ass} | ESCRIVÃO') };
    M.portaria = { titulo: 'Portaria de convocação da CPAD (autoridade)', arquivo: 'Portaria PAD', texto: L('# PORTARIA Nº {portaria}', '.',
      '> O {autoridade}, no uso de suas atribuições legais previstas no art. 65 da Lei Estadual nº 14.310/2002 (CEDM), e CONSIDERANDO QUE: I – o {interessados1_id} transgrediu, em tese, o {tipificacao} do CEDM, ao {fato}; II – diante da gravidade da falta, encontra-se o acusado em situação que o incapacita para a permanência nas fileiras da Instituição, devendo responder a Processo Administrativo Disciplinar, assegurados a ampla defesa e o contraditório; III – em razão do descrito, o militar encontra-se incurso no art. 64 do CEDM, devendo ser submetido a PAD nos termos do art. 63; RESOLVE: a) convocar a Comissão de Processo Administrativo Disciplinar (CPAD), com os seguintes membros: Presidente: {encarregado_id}; Interrogante/Relator: {relator_id}; Escrivão: {escrivao_id}; b) recomendar que o Presidente comunique a data de recebimento desta portaria; c) publicar esta portaria em BI.',
      '-> {fecho}', '@ {autoridade} | AUTORIDADE CONVOCANTE'), orientacao: 'Descrição objetiva (data, hora, local) e enquadramento no art. 13, 14 ou 15 c/c art. 64, I ou II, do CEDM. Descrição genérica não delimita a acusação.' };
    M.despacho = { titulo: 'Despacho – marca a reunião de instalação', arquivo: 'Despacho reuniao de instalacao', texto: L('# DESPACHO', '.', '| Ao Escrivão da CPAD.',
      '> Marco a reunião de instalação para as ____h____min do dia {data_instalacao}, no(a) {local_oitivas}. Dê-se ciência aos membros e notifiquem-se o acusado e seu defensor, conforme o inciso IV do art. 70 do CEDM.', '-> {fecho}', '@ {encarregado_ass} | PRESIDENTE DA CPAD'),
      orientacao: 'A reunião de instalação deve ocorrer em até 10 dias corridos da publicação da portaria.' };
    M.notint = { titulo: 'Notificação do acusado – reunião de instalação', arquivo: 'Notificacao do acusado', por: 'interessados', texto: L('# NOTIFICAÇÃO DO ACUSADO', '.',
      '< **Do:** {encarregado_posto_nome} – Presidente da CPAD', '< **Ao:** {p_id} – acusado', '< **Anexos:** portaria nº {portaria} e demais peças.', '.',
      '> Notifico-lhe para comparecer às ____h____min do dia {data_instalacao}, no(a) {local_oitivas}, a fim de acompanhar a reunião de instalação do Processo Administrativo Disciplinar sobre os fatos constantes da portaria nº {portaria}, a que responderá como incurso no {tipificacao} do CEDM, devendo comparecer com seu defensor, que poderá ser advogado regularmente constituído, ficando concitado a apresentar suas provas, podendo indicar até 05 (cinco) testemunhas e, ao final, apresentar suas razões escritas de defesa.',
      '> Recebi em ____/____/________, às ____h____min.', '-> {fecho}', '@ {p_ass} | ACUSADO', '@ {encarregado_ass} | PRESIDENTE DA CPAD'), orientacao: 'Entregar ao acusado e ao defensor com pelo menos 48 horas de antecedência.' };
    M.compromisso = { titulo: 'Certidão de compromisso da CPAD', arquivo: 'Certidao de compromisso', texto: L('# CERTIDÃO DE COMPROMISSO DA CPAD', '.',
      '> Certifico que, nesta data, foi prestado o compromisso regulamentar pelos membros da CPAD convocados para o presente processo, de acordo com o art. 70, inciso V, alínea "a", do Código de Ética e Disciplina dos Militares do Estado de Minas Gerais. Do que, para constar, lavro o presente termo.',
      '-> {fecho}', '@ {encarregado_ass} | PRESIDENTE DA CPAD', '@ {relator_ass} | INTERROGANTE/RELATOR', '@ {escrivao_ass} | ESCRIVÃO DA CPAD'),
      orientacao: 'O Presidente, de pé e descoberto: "Prometo examinar, cuidadosamente, os fatos que me forem submetidos e opinar sobre eles, com imparcialidade e justiça"; os demais: "Assim o prometo".' };
    M.ata_inst = { titulo: 'Ata da reunião de instalação', arquivo: 'Ata da reuniao de instalacao', texto: L('# ATA DA REUNIÃO DE INSTALAÇÃO', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, no(a) {local_oitivas}, abriu o Sr. Presidente a reunião às ____h____min. Tendo sido prestado o compromisso regulamentar pela CPAD na forma da alínea "a" do inciso V do art. 70 do CEDM, autuo a portaria nº {portaria} e as demais peças do processo, sendo ==constituído / nomeado== como defensor ==nome, OAB ou nº/posto==. Foram autuados os seguintes documentos: ==listar==. Não houve alegação de impedimento ou suspeição em relação aos membros da CPAD. E como nada mais havia a tratar, o Sr. Presidente marcou a próxima reunião para o dia ____, às ____h____min, no(a) {local_oitivas}, dando por encerrada esta reunião às ____h____min. Para constar, lavrei esta ata, que vai assinada por todos os presentes.',
      rodape()), orientacao: 'Na instalação NÃO se faz interrogatório, oitiva ou diligência (art. 377, § 2º, do MAPPA). O prazo da apuração começa no 1º dia útil seguinte.' };
    M.defprev = { titulo: 'Abertura de vista para defesa prévia', arquivo: 'Abertura de vista defesa previa PAD', por: 'interessados', texto: L('# ABERTURA DE VISTA PARA A DEFESA PRÉVIA', '.', '< **Anexos:** autos da portaria nº {portaria}, com {fls_total} fls.', '.',
      '> Nos termos do inciso LV do art. 5º da Constituição Federal e da alínea "c" do inciso VIII do art. 70 do CEDM, considerando que o {p_id} cometeu, em tese, atos descritos no {tipificacao} do CEDM, ao {fato}, passo os documentos que compõem a peça acusatória para que apresente, facultativamente, no prazo de 05 (cinco) dias úteis, a defesa prévia, com argumentos, provas e até 05 (cinco) testemunhas. Ao final da instrução, caso reste acusação, ser-lhe-á dada vista para as Razões Escritas de Defesa no prazo de 05 (cinco) ou 10 (dez) dias úteis, conforme o número de acusados. Fica advertido quanto ao art. 316 do CPM.',
      '> Recebi em ____/____/________, às ____h____min.', '-> {fecho}', '@ {p_ass} | ACUSADO', '@ DEFENSOR', '@ {encarregado_ass} | PRESIDENTE DA CPAD') };
    M.ata_oitiva = { titulo: 'Ata de reunião de oitivas', arquivo: 'Ata de reuniao de oitivas', texto: L('# ATA DA ==Nª== REUNIÃO', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no(a) {local_oitivas}, às ____h____min, reuniu-se a CPAD convocada pela portaria nº {portaria}, constituída por {encarregado_posto_nome}, Presidente, {relator_posto_nome}, Interrogante e Relator, e {escrivao_posto_nome}, Escrivão, presentes o acusado {interessados} e seu defensor. Procedeu-se à oitiva de: ==listar testemunhas e vítimas==. Marcou-se a próxima reunião para o dia ____, às ____h____min, para ==finalidade==, encerrando-se esta às ____h____min. Para constar, lavrei esta ata, que vai assinada por todos os presentes.',
      rodape()), orientacao: 'Primeiro as testemunhas da CPAD, depois as da defesa. É vedada reunião sem a totalidade dos membros. Atas sem parágrafos ou espaços.' };
    M.pericia = { titulo: 'Notificação de perícia psicopatológica', arquivo: 'Notificacao pericia psicopatologica', por: 'interessados', texto: L('# NOTIFICAÇÃO', '.', '< **Ao:** {p_id} – acusado, e defensor', '< **Ref.:** portaria nº {portaria}', '.',
      '> Notifico-lhe que, conforme avaliação da SAS/NAIS, o acusado será submetido a perícia psicopatológica, agendada para ____h____min do dia ____, na Junta Central de Saúde (JCS), ficando desde já intimado a comparecer. Ficam o acusado e seu defensor notificados para, no prazo de 02 (dois) dias úteis, querendo, formular quesitos suplementares.',
      '-> {fecho}', '@ {encarregado_ass} | PRESIDENTE DA CPAD', '.', '| Recebi a 1ª via em ____/____/________.', '@ {p_ass} | ACUSADO', '@ DEFENSOR') };
    M.notinterr = { titulo: 'Notificação para interrogatório', arquivo: 'Notificacao para interrogatorio PAD', por: 'interessados', texto: L('# NOTIFICAÇÃO PARA INTERROGATÓRIO', '.', '< **Ao:** {p_id} – acusado, e defensor', '.',
      '> Notifico-lhe para comparecer às ____h____min do dia ____, no(a) {local_oitivas}, a fim de ser interrogado, último ato da instrução, ciente do direito de permanecer em silêncio (art. 5º, LXIII, da CF/88).',
      '> Recebi em ____/____/________, às ____h____min.', '-> {fecho}', '@ {p_ass} | ACUSADO', '@ {encarregado_ass} | PRESIDENTE DA CPAD'),
      orientacao: '48 horas de antecedência para o acusado; 24 horas para a notificação sobre o interrogatório de corréu. O acusado não presencia o interrogatório de corréu, salvo com defensor ad hoc.' };
    M.interr = { titulo: 'Termo de interrogatório', arquivo: 'Termo de interrogatorio PAD', por: 'interessados', oitiva: true, texto: L('# TERMO DE INTERROGATÓRIO', '.', '< **Referência:** portaria nº {portaria}', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, presente a CPAD, compareceu o {p_qualificacao}, acompanhado de seu defensor, o qual, cientificado da acusação e advertido de que lhe é assegurado o direito de permanecer em silêncio, ==declarou que deseja responder / fará uso do silêncio total, encerrando-se o termo==. Pelo Interrogante foi PERGUNTADO: ==pergunta==; RESPONDEU QUE: ==descrever o que for relatado==. DADA A PALAVRA À DEFESA: ==nada perguntou / perguntas==.',
      '> Nada mais disse. Lido e achado conforme, vai assinado.', rodape()), orientacao: 'Silêncio total: encerra-se o termo de imediato. Silêncio parcial: consignam-se apenas as perguntas da defesa (Of. Circ. 671.1.1/2023-CPM).' };
    M.red = { titulo: 'TAV – Razões Escritas de Defesa final', arquivo: 'TAV RED PAD', por: 'interessados', texto: L('# TERMO DE ABERTURA DE VISTA (TAV) PARA AS RAZÕES ESCRITAS DE DEFESA (RED) FINAL', '.', '< **Anexos:** autos da portaria nº {portaria}, com {fls_total} fls.', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, onde eu, {encarregado_posto_nome}, Presidente da CPAD, me encontrava, compareceu o {p_id}, juntamente com seu defensor, ao qual foi feita a abertura de vista dos autos do Processo Administrativo Disciplinar de portaria nº {portaria}, contendo {fls_total} fls., nos termos do inciso LV do art. 5º da Constituição da República e dos incisos VI e XII do art. 70 do CEDM, considerando que pesa em seu desfavor o {tipificacao} do CEDM, ao {fato}. Passo os autos para que, no prazo de {prazo_red} dias úteis, apresente sua defesa final, ficando advertido quanto ao art. 316 do CPM e alertado de que a não apresentação injustificada operará os efeitos da revelia, com nomeação de defensor.',
      '> Recebi 01 (uma) via e os autos em ____/____/________, às ____h____min.', '@ {p_ass} | ACUSADO', '@ DEFENSOR', '@ {encarregado_ass} | PRESIDENTE DA CPAD') };
    M.revelia = { titulo: 'Termo de revelia / nomeação de defensor', arquivo: 'Termo de revelia e nomeacao de defensor', por: 'interessados', texto: L('# TERMO DE REVELIA E ATO DE NOMEAÇÃO DE DEFENSOR', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, certifico que o {p_id}, regularmente notificado, ==não compareceu / não apresentou as RED no prazo==, sem justo motivo, pelo que se declara sua revelia, NOMEANDO-SE como defensor ==nº, posto e nome (precedência hierárquica) ou advogado==, ao qual se reabre o prazo integral.',
      '-> {fecho}', '@ {encarregado_ass} | PRESIDENTE DA CPAD', '@ DEFENSOR NOMEADO') };
    M.notdelib = { titulo: 'Notificação para reunião de deliberação', arquivo: 'Notificacao reuniao de deliberacao', por: 'interessados', texto: L('# NOTIFICAÇÃO', '.', '< **Ao:** {p_id} – acusado, e defensor', '.',
      '> Notifico-lhe de que a reunião de deliberação da CPAD realizar-se-á às ____h____min do dia ____, no(a) {local_oitivas}, sendo facultado o seu comparecimento.',
      '> Recebi em ____/____/________, às ____h____min.', '@ {p_ass} | ACUSADO', '@ {encarregado_ass} | PRESIDENTE DA CPAD') };
    M.ata_delib = { titulo: 'Ata da reunião de deliberação', arquivo: 'Ata da reuniao de deliberacao', texto: L('# ATA DA REUNIÃO DE DELIBERAÇÃO', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no(a) {local_oitivas}, às ____h____min, reuniu-se a CPAD convocada pela portaria nº {portaria}, presentes {encarregado_posto_nome}, Presidente, {relator_posto_nome}, Interrogante e Relator, e {escrivao_posto_nome}, Escrivão, notificados o acusado e seu defensor. Juntadas as razões escritas de defesa, após minuciosa análise dos autos e em especial das alegações finais, a CPAD deliberou, por ==unanimidade / maioria== de votos, que {conclusao}, por ter restado ==provada / não provada== a acusação, nos termos do {tipificacao} do CEDM. Determinou o Presidente a lavratura do relatório final e a remessa à autoridade convocante. Encerrada às ____h____min.',
      rodape()) };
    M.relatorio = { titulo: 'Relatório final', arquivo: 'Relatorio final PAD', texto: L('# RELATÓRIO', '.',
      '< **1. DADOS**', '> a) Portaria nº {portaria}, publicada no {publicacao}.', '> b) Acusado(s) e tipificação: {interessados_id} – {tipificacao} do CEDM.', '> c) Fato: este processo teve por finalidade apurar {fato}.',
      '[[testemunhas_lista]]', '> Testemunha ouvida: {i_posto_nome}, fls. ____.', '[[/testemunhas_lista]]',
      '< **2. DOS FATOS E DA ANÁLISE DAS PROVAS**', '> ==Relatar o que efetivamente ficou apurado, com citação das provas e folhas, sem cópia integral de depoimentos.==',
      '< **3. DAS ALEGAÇÕES DE DEFESA**', '> ==Descrever as teses de defesa e acatá-las ou rebatê-las motivadamente.==',
      '< **4. INCIDENTES PROCESSUAIS**', '> ==Prazos, prorrogações, sobrestamentos, perícias, suspeições, substituições.==',
      '< **5. CONCLUSÃO**', '> Findos os trabalhos, a CPAD opinou que {conclusao}: Presidente – ==voto==; Interrogante/Relator – ==voto==; Escrivão – ==voto==. {fundamentacao}',
      '-> {fecho}', '@ {encarregado_ass} | PRESIDENTE DA CPAD', '@ {relator_ass} | INTERROGANTE/RELATOR', '@ {escrivao_ass} | ESCRIVÃO DA CPAD'),
      orientacao: 'Confira numeração e rubrica de todas as folhas e cancele espaços em branco antes da remessa. Indícios de crime ou improbidade: indique o tipo.' };
    A.registrar({ id: 'pad', sigla: 'PAD', nome: 'Processo Administrativo Disciplinar', grupo: 'Disciplinar', fase: 1, icone: '🏛',
      descricao: 'Processo demissório conduzido por Comissão (CPAD) para apurar se o militar tem condições de permanecer na Instituição (CEDM arts. 63 a 77).',
      fonte: B + 'pad-procedimento-adminstativo-disciplinar', drive: 'https://drive.google.com/drive/folders/1D161h_WiuOCVIRbCydKqFneqD9AOP0eT',
      legislacao: ['CEDM – Lei nº 14.310/2002, Título VI, arts. 63 a 77', 'MAPPA – Capítulo X, arts. 330 a 373', 'Of. Circ. nº 1.067.1.1/2023-CPM (interrogatório ao final)', 'Of. Circ. nº 671.1.1/2023-CPM (silêncio)', 'ICCPM/BM nº 01/2014; CPPM e CPP (subsidiários)'],
      fonte_pt: 11, cab_ref: '', oitivas: true, reds: true, campos: camposBase(R),
      contexto: function (c, e) { ctxBase(R)(c, e); var n = (e.grupos.interessados || []).filter(function (x) { return x.nome; }).length; c.prazo_red = n > 1 ? '10 (dez)' : '05 (cinco)'; },
      grupos: [{ k: 'encarregado', rot: 'Presidente da CPAD', tipo: 'militar' }, { k: 'relator', rot: 'Interrogante/Relator', tipo: 'militar' }, { k: 'escrivao', rot: 'Escrivão da CPAD', tipo: 'militar' },
        { k: 'interessados', rot: 'Acusado', lista: true, min: 1, tipo: 'militar' }, { k: 'testemunhas', rot: 'Testemunha', lista: true, min: 0, tipo: 'pessoa', extra: TEST_EXTRA }],
      prazos: [{ rot: 'Reunião de instalação (até 10 dias corridos da publicação)', de: 'data_publicacao', dias: 10 },
        { rot: 'Apuração (40 dias corridos, +20, a partir do 1º dia útil após a instalação)', de: 'data_instalacao', dias: 41, prorrog: 20, info: 'conta do 1º dia útil seguinte à instalação' },
        { rot: 'RED final (5 dias úteis; 10 com mais de um acusado)', de: 'data_tav_final', dias: 5, uteis: true, diasVarios: 10 }],
      modelos: M,
      fases: [
        { id: 'inst', titulo: 'Convocação e instalação', passos: [
          { id: 'q01', modelo: 'portaria', titulo: 'Portaria de convocação da CPAD', quem: 'Autoridade convocante', base: 'CEDM art. 65', opcional: true, erros: ['Descrição genérica dos fatos.'] },
          { id: 'q02', modelo: 'capa', titulo: 'Autuação', quem: 'Escrivão', base: 'MAPPA' },
          { id: 'q03', modelo: 'despacho', titulo: 'Despacho – reunião de instalação', quem: 'Presidente', base: 'CEDM art. 70, IV', prazo: true },
          { id: 'q04', modelo: 'notint', titulo: 'Notificação do acusado (48h)', quem: 'Presidente', base: 'CEDM art. 70' },
          { id: 'q05', modelo: 'compromisso', titulo: 'Certidão de compromisso da CPAD', quem: 'CPAD', base: 'CEDM art. 70, V, "a"' },
          { id: 'q06', modelo: 'ata_inst', titulo: 'Ata da reunião de instalação', quem: 'CPAD', base: 'MAPPA art. 377', erros: ['Fazer interrogatório, oitiva ou diligência na instalação.', 'Contar o prazo da portaria ou da publicação.'] },
          { id: 'q07', modelo: 'juntada', titulo: 'Juntada do ERF e procurações', quem: 'Escrivão', base: 'MAPPA' }
        ]},
        { id: 'instr', titulo: 'Defesa prévia e instrução', passos: [
          { id: 'q08', modelo: 'defprev', titulo: 'Abertura de vista para defesa prévia (5 dias úteis)', quem: 'Presidente', base: 'CEDM art. 70, VIII, "c"' },
          { id: 'q09', modelo: 'pericia', titulo: 'Notificação de perícia psicopatológica', quem: 'Presidente', base: 'MAPPA', opcional: true },
          { id: 'q10', modelo: 'nottest', titulo: 'Notificação de testemunha', quem: 'Escrivão', base: 'MAPPA', opcional: true },
          { id: 'q11', modelo: 'depo', titulo: 'Termo de depoimento de testemunha', quem: 'CPAD', base: 'MAPPA' },
          { id: 'q12', modelo: 'ata_oitiva', titulo: 'Ata de reunião de oitivas', quem: 'CPAD', base: 'MAPPA' },
          { id: 'q13', modelo: 'notinterr', titulo: 'Notificação para interrogatório', quem: 'Presidente', base: 'Of. Circ. 1.067.1.1/2023-CPM' },
          { id: 'q14', modelo: 'interr', titulo: 'Termo de interrogatório (final da instrução)', quem: 'CPAD', base: 'Of. Circ. 671.1.1/2023-CPM', erros: ['Prosseguir com perguntas após silêncio total.'] }
        ]},
        { id: 'final', titulo: 'Defesa final, deliberação e remessa', passos: [
          { id: 'q15', modelo: 'red', titulo: 'TAV – RED final', quem: 'Presidente', base: 'CEDM art. 70', prazo: true },
          { id: 'q16', modelo: 'revelia', titulo: 'Termo de revelia / nomeação de defensor', quem: 'Presidente', base: 'MAPPA', opcional: true },
          { id: 'q17', modelo: 'sobrest', titulo: 'Prorrogação / sobrestamento', quem: 'Presidente', base: 'MAPPA', opcional: true },
          { id: 'q18', modelo: 'notdelib', titulo: 'Notificação para reunião de deliberação', quem: 'Presidente', base: 'MAPPA' },
          { id: 'q19', modelo: 'ata_delib', titulo: 'Ata da reunião de deliberação', quem: 'CPAD', base: 'MAPPA' },
          { id: 'q20', modelo: 'relatorio', titulo: 'Relatório final', quem: 'CPAD', base: 'MAPPA' },
          { id: 'q21', modelo: 'remessa', titulo: 'Ofício de remessa (CEDMU: 10 dias úteis; decisão: 10 dias úteis)', quem: 'Presidente', base: 'CEDM arts. 74 e 75' }
        ]}
      ],
      barema: ['Portaria com fato delimitado e capitulação art. 13/14/15 c/c 64', 'Instalação em até 10 dias da publicação', 'Notificações com 48h', 'Compromisso da CPAD', 'Nenhum ato de instrução na instalação',
        'Defesa prévia oportunizada', 'Reuniões com todos os membros e atas assinadas', 'Interrogatório ao final', 'RED com prazo correto', 'Relatório com votos', 'Folhas numeradas, rubricadas, espaços cancelados']
    });
  })();

  // ======================================================== CEDMU
  (function () {
    var M = {};
    function ata(tit, corpo) { return L('# ' + tit, '.', corpo, '@ {encarregado_ass} | PRESIDENTE', '@ {membro1_ass} | MEMBRO', '@ {membro2_ass} | MEMBRO E ESCRIVÃO'); }
    M.notpres = { titulo: 'Notificação presencial para a reunião', arquivo: 'Notificacao presencial CEDMU', por: 'interessados', original: '1Vy76itCoVFbS5P_jhXe-4f73zZHXG3cZ', texto: L('# NOTIFICAÇÃO DE MILITAR PARA COMPARECIMENTO À REUNIÃO DELIBERATIVA DO CEDMU Nº {conselho_n}', '.',
      '< **Ao:** {p_id}', '< **Assunto:** audiência do Conselho de Ética e Disciplina dos Militares da Unidade', '< **Referência:** {referencia}', '.',
      '> O Conselho de Ética e Disciplina dos Militares da Unidade nº {conselho_n}, designado conforme {publicacao_cedmu}, por intermédio de seu Presidente, notifica o {p_id} da faculdade de comparecer ao(à) {local_reuniao}, às {hora_reuniao} do dia {data_reuniao}, para assistir à audiência de análise e parecer em documento de seu interesse, conforme o parágrafo único do art. 83 do Código de Ética e Disciplina dos Militares (Lei nº 14.310/2002).',
      '@ {encarregado_ass} | PRESIDENTE DO CONSELHO', '.', '| Ciente em ____/____/________, às ____h____min.', '@ {p_ass} | MILITAR NOTIFICADO', '@ TESTEMUNHA DO ATO'), orientacao: 'Mínimo de 48 horas antes da reunião. Registre o horário da ciência. Dispensada em proposta/procedimento de recompensa.' };
    M.notpa = { titulo: 'Notificação via Painel Administrativo', arquivo: 'Notificacao via PA CEDMU', por: 'interessados', original: '11XyUeo38t_byaOXWUaxrn8KwFumdLhnA', texto: L('< **Assunto:** CEDMU nº {conselho_n} – notificação para reunião', '< **Ao:** {p_id}', '.',
      '> Notifico Vossa Senhoria da faculdade de comparecer à reunião deliberativa do CEDMU nº {conselho_n}, às {hora_reuniao} do dia {data_reuniao}, no(a) {local_reuniao}, para assistir à análise e ao parecer sobre {referencia}, nos termos do parágrafo único do art. 83 do CEDM.',
      '@ {encarregado_ass} | PRESIDENTE DO CONSELHO'), orientacao: 'Anexe aos autos o relatório de leitura/acesso da mensagem.' };
    M.ata_proc = { titulo: 'Ata de reunião – PCD / SAD / PAD', arquivo: 'Ata de reuniao CEDMU', original: '', texto: ata('ATA DE REUNIÃO DO CEDMU', L('< **Referência:** {referencia}',
      '> Aos {data_reuniao_dia_ext} dias do mês de {data_reuniao_mes} de {data_reuniao_ano_ext}, nesta cidade de {cidade}/MG, no(a) {local_reuniao}, reuniu-se o Conselho de Ética e Disciplina dos Militares da Unidade nº {conselho_n}, designado conforme {publicacao_cedmu}, constituído pelo {encarregado_posto_nome}, Presidente, {membro1_posto_nome}, Membro, e {membro2_posto_nome}, Membro e Escrivão, ==tendo / não tendo== comparecido o interessado. Aberta a reunião, o Conselho deliberou nos seguintes termos:',
      '> 1. Qualificação: {interessados_id}.', '> 2. Finalidade: analisar e dar parecer em {referencia}.', '> 3. Verificação preliminar: o militar foi notificado em ==data e hora== (mínimo de 48 horas).',
      '> 4. Fundamentação fática: {sintese}', '> 5. Fundamentação legal: {fundamento_legal}', '> 6. Análise de mérito: ==motivos de fato e de direito do parecer==.',
      '> 7. Parecer: por ==unanimidade / maioria== de votos, {parecer_cedmu}.',
      '> Concluídos os trabalhos, o Presidente encerrou a audiência, iniciada às ____h____min e encerrada às ____h____min, determinando a lavratura desta ata. Eu, {membro2_posto_nome}, servindo de escrivão, digitei e subscrevo.')),
      orientacao: 'O CEDMU é ouvido antes da decisão final. Se por maioria, o voto vencido deve ser justificado.' };
    M.ata_rec = { titulo: 'Ata de concessão de recompensa', arquivo: 'Ata de recompensa CEDMU', original: '1bi7N4KCpCjb5lXNbuYjhYrlLAe1_LK_H', texto: ata('ATA DE CONCESSÃO DE RECOMPENSA', L(
      '> Aos {data_reuniao_dia_ext} dias do mês de {data_reuniao_mes} de {data_reuniao_ano_ext}, reuniu-se o CEDMU nº {conselho_n} para analisar {referencia}, em favor de {interessados_id}, considerando os princípios de proporcionalidade, individualidade, oportunidade, merecimento e justiça (Decreto nº 42.843/2002).',
      '> PARECER: ==FAVORÁVEL / NÃO FAVORÁVEL==.')), orientacao: 'Desde a Res. Conj. 5.403/2024 (art. 12), o CEDMU emite apenas FAVORÁVEL ou NÃO FAVORÁVEL, sem sugerir o tipo de recompensa.' };
    M.ata_med = { titulo: 'Ata de concessão de medalha', arquivo: 'Ata de medalha CEDMU', original: '1X_4xH0nDO_mv4Q1pi-wgLYO--QwOiCcA', texto: ata('ATA DE CONCESSÃO DE MEDALHA', L(
      '> Aos {data_reuniao_dia_ext} dias do mês de {data_reuniao_mes} de {data_reuniao_ano_ext}, reuniu-se o CEDMU nº {conselho_n} para analisar a indicação de {interessados_id} à {medalha}, verificando o preenchimento dos requisitos legais ({base_medalha}).',
      '> PARECER: ==FAVORÁVEL / NÃO FAVORÁVEL==, ==fundamentar==.')), orientacao: 'Mérito Militar (Ouro, Prata, Bronze): Lei 14.310/2002, art. 58, IV. Alferes Tiradentes: Decreto 29.774/1989.' };
    M.anulacao = { titulo: 'Ato de anulação de reunião', arquivo: 'Ato de anulacao de reuniao', original: '1T2envpYt0-GM0L46xClI6fw787soIpJZ', texto: ata('ATO DE ANULAÇÃO DE REUNIÃO DO CEDMU', L(
      '> O Presidente do CEDMU nº {conselho_n}, considerando ==o vício verificado (ex.: notificação com menos de 48 horas, ausência de membro)==, ANULA a reunião realizada em ==data==, referente a {referencia}, determinando a designação de nova data, com nova notificação do interessado.')) };
    M.remessa = { titulo: 'Ofício de remessa', arquivo: 'Oficio de remessa CEDMU', original: '1pIUG1t3Z8jBqg_xB2Gxda7e2pMXBBbtP', texto: L('< Ofício nº ____/{data_doc_ano} – CEDMU', '-> {fecho}', '.',
      '< **Do:** {encarregado_posto_nome}, Presidente do CEDMU nº {conselho_n}', '< **Ao:** Sr. {cmt_posto_nome}', '< **Assunto:** parecer do CEDMU', '< **Referência:** {referencia}', '.',
      '> Encaminho a Vossa Senhoria os autos de {referencia}, com a ata de reunião do Conselho e o respectivo parecer, para decisão.', '@ {encarregado_ass} | PRESIDENTE DO CEDMU') };
    A.registrar({ id: 'cedmu', sigla: 'CEDMU', nome: 'Conselho de Ética e Disciplina dos Militares da Unidade', grupo: 'Disciplinar', fase: 1, icone: '👥',
      descricao: 'Reuniões e atas do CEDMU: parecer em PCD, SAD e PAD antes da decisão, recompensas e medalhas.',
      fonte: B + 'cedmu-conselho-de-%C3%A9tica-e-disciplina-dos-militares-da-unidade', drive: 'https://drive.google.com/drive/folders/1NzHWjc2IEnTvpm0MN0_3KT30yX1Tmkss',
      legislacao: ['Lei nº 14.310/2002 (CEDM), arts. 45, 58, IV, e 83', 'Decreto nº 42.843/2002 (CEDMU e recompensas)', 'Decreto nº 29.774/1989 (Medalha Alferes Tiradentes)', 'Res. Conjunta nº 5.403/2024, art. 12', 'MAPPA arts. 290, § 3º, e 546'],
      fonte_pt: 11, cab_ref: '', oitivas: false, reds: false,
      campos: [
        { k: 'conselho_n', rot: 'CEDMU nº', obr: true, sec: 'Reunião' }, { k: 'publicacao_cedmu', rot: 'Designação (BI nº e data)', sec: 'Reunião', span: 2 },
        { k: 'referencia', rot: 'Documento em pauta', ph: 'PCD nº 000/26 – 34º BPM', obr: true, sec: 'Reunião', span: 2 },
        { k: 'tipo_pauta', rot: 'Tipo', tipo: 'select', op: ['', 'PCD/SAD/PAD', 'Recompensa', 'Medalha'], sec: 'Reunião' },
        { k: 'data_reuniao', rot: 'Data da reunião', tipo: 'date', obr: true, sec: 'Reunião', linha: 'Reunião' }, { k: 'hora_reuniao', rot: 'Hora', tipo: 'time', sec: 'Reunião' },
        { k: 'local_reuniao', rot: 'Local', ph: 'Sala do NJD do 34º BPM', sec: 'Reunião' },
        { k: 'data_notificacao', rot: 'Notificação do militar (data)', tipo: 'date', sec: 'Reunião', linha: 'Notificação' },
        { k: 'sintese', rot: 'Síntese da acusação e da defesa', tipo: 'textarea', sec: 'Parecer', span: 3 },
        { k: 'fundamento_legal', rot: 'Fundamentação legal (artigos)', sec: 'Parecer', span: 3 },
        { k: 'parecer_cedmu', rot: 'Parecer', tipo: 'textarea', sec: 'Parecer', span: 3 },
        { k: 'medalha', rot: 'Medalha', tipo: 'select', op: ['', 'Medalha de Mérito Militar – Ouro', 'Medalha de Mérito Militar – Prata', 'Medalha de Mérito Militar – Bronze', 'Medalha Alferes Tiradentes'], sec: 'Parecer' }
      ],
      grupos: [{ k: 'encarregado', rot: 'Presidente do CEDMU', tipo: 'militar' }, { k: 'membro1', rot: 'Membro', tipo: 'militar' }, { k: 'membro2', rot: 'Membro e escrivão', tipo: 'militar' },
        { k: 'interessados', rot: 'Militar interessado', lista: true, min: 1, tipo: 'militar' }],
      contexto: function (c, e) {
        c.sintese = c.sintese || '==exposição sucinta da acusação e da defesa==.'; c.fundamento_legal = c.fundamento_legal || '==artigos em que se acha incurso==';
        c.parecer_cedmu = c.parecer_cedmu || '==parecer==';
        c.base_medalha = /Tiradentes/.test(e.dados.medalha || '') ? 'Decreto nº 29.774/1989' : 'art. 58, IV, da Lei nº 14.310/2002';
      },
      validar: function (e, erro, aten) {
        var d = e.dados; if (d.data_reuniao && d.data_notificacao) { var h = (new Date(d.data_reuniao) - new Date(d.data_notificacao)) / 36e5; if (h < 48) erro('Notificação com menos de 48 horas da reunião (MAPPA art. 546).', '[data-campo="data_notificacao"]'); }
      },
      prazos: [], modelos: M,
      fases: [
        { id: 'not', titulo: 'Notificação', passos: [
          { id: 'u01', modelo: 'notpres', titulo: 'Notificação presencial (48h)', quem: 'Presidente', base: 'CEDM art. 83; MAPPA art. 546', opcional: true, erros: ['Não registrar o horário da ciência.'] },
          { id: 'u02', modelo: 'notpa', titulo: 'Notificação via Painel Administrativo (48h)', quem: 'Presidente', base: 'MAPPA art. 546', opcional: true, erros: ['Não juntar o relatório de leitura.'] }
        ]},
        { id: 'reu', titulo: 'Reunião e ata', passos: [
          { id: 'u03', modelo: 'ata_proc', titulo: 'Ata – PCD / SAD / PAD', quem: 'CEDMU', base: 'Decreto 42.843/2002', opcional: true },
          { id: 'u04', modelo: 'ata_rec', titulo: 'Ata – recompensa', quem: 'CEDMU', base: 'Res. Conj. 5.403/2024 art. 12', opcional: true, erros: ['Sugerir o tipo de recompensa.'] },
          { id: 'u05', modelo: 'ata_med', titulo: 'Ata – medalha', quem: 'CEDMU', base: 'Lei 14.310/2002 art. 58; Dec. 29.774/1989', opcional: true },
          { id: 'u06', modelo: 'anulacao', titulo: 'Ato de anulação de reunião', quem: 'Presidente', base: 'MAPPA', opcional: true }
        ]},
        { id: 'fim', titulo: 'Remessa', passos: [{ id: 'u07', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Presidente', base: 'MAPPA' }] }
      ],
      barema: ['Conselho designado em BI', 'Notificação com 48h e comprovante', 'Ata com qualificação, finalidade, fundamentos e parecer', 'Voto vencido justificado', 'Recompensa: apenas favorável/não favorável', 'Ofício de remessa']
    });
  })();

  // ======================================================== APF (sistema separado, incorporado como cópia)
  A.registrar({ id: 'apf', sigla: 'APF', nome: 'Auto de Prisão em Flagrante', grupo: 'Polícia Judiciária Militar', fase: 1, externo: 'apf/', icone: '🚔',
    descricao: 'Sistema APF completo (ratificador e não ratificador), com as 29 peças, prazos de 24h/120h, oitivas em áudio e importação do REDS.',
    fonte: B + 'apf-auto-de-pris%C3%A3o-em-flagrante' });
})();
