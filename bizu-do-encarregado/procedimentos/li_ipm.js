/* LI – Levantamento Inicial (MAPPA art. 100, I) e IPM – Inquérito Policial Militar (CPPM arts. 9 a 28; Manual de PJM – BEPM 09/2024). */
(function () {
  'use strict';
  var A = window.APF;

  // ======================================================== LI
  A.registrar({
    id: 'li', sigla: 'LI', nome: 'Levantamento Inicial', grupo: 'Apuração preliminar', fase: 1, icone: '🔎',
    descricao: 'Coleta inicial de informações sobre fato noticiado (Ouvidoria, reclamação etc.) para decidir sobre instauração, remessa ou arquivamento.',
    fonte: 'https://www.bizudoencarregado.com.br/li-levantamento-inicial', drive: 'https://drive.google.com/drive/folders/1mbMS4mUudPVMrj5iHhY8DxRKTTRuPz3c',
    legislacao: ['MAPPA – Res. Conjunta nº 4.220/2012, art. 100, I', 'CF/88, art. 5º, LXIII (direito ao silêncio do militar entrevistado)'],
    fonte_pt: 12, cab_ref: '', oitivas: true, reds: true,
    campos: [
      { k: 'numero', rot: 'LI nº', ph: '001/2026', obr: true, sec: 'Instauração' },
      { k: 'despacho', rot: 'Despacho Administrativo nº', obr: true, sec: 'Instauração' },
      { k: 'data_despacho', rot: 'Data do despacho', tipo: 'date', sec: 'Instauração', linha: 'Despacho' },
      { k: 'data_recebimento', rot: 'Recebimento pelo encarregado', tipo: 'date', sec: 'Instauração', linha: 'Recebimento' },
      { k: 'prazo_dias', rot: 'Prazo fixado no despacho (dias)', tipo: 'number', ph: '10', sec: 'Instauração' },
      { k: 'origem', rot: 'Origem da notícia', ph: 'Ouvidoria Geral do Estado de Minas Gerais', sec: 'Notícia', span: 2 },
      { k: 'doc_origem', rot: 'Documento de origem nº', sec: 'Notícia' },
      { k: 'reclamante', rot: 'Nome do(a) reclamante', sec: 'Notícia', span: 2 },
      { k: 'reds', rot: 'REDS (se houver)', sec: 'Notícia' },
      { k: 'sintese', rot: 'Síntese objetiva da reclamação/notícia', tipo: 'textarea', obr: true, sec: 'Notícia', span: 3 },
      { k: 'diligencias', rot: 'Diligências realizadas (uma por linha, com a folha)', tipo: 'textarea', ph: 'Consulta ao REDS nº …, fl. 05\nOfício nº … à Polícia Civil, fl. 07', sec: 'Relatório', span: 3 },
      { k: 'conclusao', rot: 'Conclusão', tipo: 'select', op: ['', 'há indícios de transgressão disciplinar', 'há indícios de crime militar', 'há indícios de crime comum (competência de outro órgão)', 'não há indícios de materialidade/autoria (arquivamento)', 'fato atípico (arquivamento)'], obr: true, sec: 'Relatório', span: 2 },
      { k: 'fundamento', rot: 'Fundamentos da conclusão', tipo: 'textarea', sec: 'Relatório', span: 3 },
      { k: 'sugestao', rot: 'Providência sugerida', tipo: 'select', op: ['', 'instauração de PCD', 'instauração de SAD', 'instauração de PADS', 'instauração de IPM', 'remessa à Polícia Civil', 'remessa ao Ministério Público', 'arquivamento'], sec: 'Relatório' },
      { k: 'fls_total', rot: 'Total de folhas', sec: 'Relatório' }
    ],
    grupos: [
      { k: 'encarregado', rot: 'Encarregado do LI', tipo: 'militar' },
      { k: 'entrevistados', rot: 'Entrevistado', lista: true, min: 1, tipo: 'pessoa', extra: [{ k: 'data_oitiva', rot: 'Data da entrevista', tipo: 'date' }, { k: 'advogado', rot: 'Advogado/acompanhante (nome e OAB)' }] }
    ],
    contexto: function (c, e) {
      var lin = String(e.dados.diligencias || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      c.diligencias_lista = lin.map(function (t, i) { return { t: t, n: String(i + 3) }; });
      c.conclusao_txt = e.dados.conclusao ? e.dados.conclusao : '==concluir se há ou não indícios de materialidade e/ou autoria e a competência==';
      c.fundamento = c.fundamento || '==fundamentar a partir dos elementos colhidos==';
      c.sugestao = c.sugestao || '==providência sugerida==';
    },
    prazos: [{ rot: 'Conclusão do LI (prazo do despacho)', de: 'data_recebimento', diasCampo: 'prazo_dias', dias: 10 }],
    modelos: {
      entrevista: { titulo: 'Termo de entrevista', arquivo: 'Termo de entrevista LI', por: 'entrevistados', oitiva: true, original: '1F4gr-gacAiFAgXZkR_ALvkXwt8WvTJSw', texto: [
        '# TERMO DE ENTREVISTA', '.',
        '[[p_civil]]',
        '> Aos {p_data_oitiva_dia_ext} dias do mês de {p_data_oitiva_mes} de {p_data_oitiva_ano_ext}, nesta cidade de {cidade}/MG, nas dependências do {unidade}, perante o Encarregado do Levantamento Inicial nº {numero}, {encarregado_posto_nome}, compareceu {p_qualificacao}, a fim de prestar entrevista no âmbito do Levantamento Inicial determinado pelo Despacho Administrativo nº {despacho}, nos termos do art. 100, inciso I, do MAPPA. {#p_advogado}Presente ainda {p_advogado}.{/p_advogado}{#!p_advogado}Não havendo acompanhante.{/p_advogado} Iniciados os trabalhos, foi o(a) entrevistado(a) questionado(a) nos seguintes termos:',
        '[[/p_civil]]',
        '[[p_militar]]',
        '> Aos {p_data_oitiva_dia_ext} dias do mês de {p_data_oitiva_mes} de {p_data_oitiva_ano_ext}, nesta cidade de {cidade}/MG, nas dependências do {unidade}, compareceu o {p_id}, lotado(a) no(a) {p_unidade}, a fim de ser ouvido(a) no âmbito do Levantamento Inicial nº {numero}, instaurado por força do Despacho Administrativo nº {despacho}, nos termos do art. 100, inciso I, do MAPPA, tendo sido cientificado(a) de que, na qualidade de eventual interessado(a) nos fatos apurados, não está obrigado(a) a responder às perguntas que lhe forem formuladas, nos termos do art. 5º, inciso LXIII, da Constituição Federal, sendo-lhe facultado o direito de permanecer em silêncio e de ser assistido(a) por advogado(a).',
        '[[/p_militar]]',
        '> PERGUNTADO: ==pergunta 1==. RESPONDEU QUE: ==descrever o que for relatado, em terceira pessoa==. PERGUNTADO: ==pergunta 2==. RESPONDEU QUE: ==resposta==.',
        '> Nada mais havendo a acrescentar, foi encerrado o presente termo, que, lido e achado conforme, segue assinado pelo(a) entrevistado(a) e pelo Encarregado.',
        '-> {cidade}, {p_data_oitiva_ext}.', '@ {p_ass} | ENTREVISTADO(A)', '@ {encarregado_ass} | ENCARREGADO'
      ].join('\n'), orientacao: 'Militar cuja conduta possa vir a ser apurada: a advertência do direito ao silêncio vai na mesma frase de abertura (sem parágrafo isolado).' },
      quesitos: { titulo: 'Quesitos via Painel Administrativo', arquivo: 'Quesitos via PA', por: 'entrevistados', original: '1G8Y_vg0fmeLv-I78-iat2XlEdD6qj8-D', texto: [
        '< **Assunto:** Levantamento Inicial nº {numero} – quesitos', '< **Ao:** {p_id}', '.',
        '> Na condição de Encarregado do Levantamento Inicial nº {numero}, instaurado por força do Despacho Administrativo nº {despacho}, nos termos do art. 100, I, do MAPPA, solicito que Vossa Senhoria responda, por escrito e pelo Painel Administrativo, até ==data==, aos quesitos abaixo, referentes a {sintese}',
        '> Fica cientificado(a) de que, na qualidade de eventual interessado(a) nos fatos, não está obrigado(a) a responder (art. 5º, LXIII, da CF/88).',
        '< 1) ==quesito==;', '< 2) ==quesito==;', '< 3) Tem algo mais a acrescentar sobre os fatos?', '.',
        '@ {encarregado_ass} | ENCARREGADO'
      ].join('\n'), orientacao: 'Alternativa à entrevista presencial para militares. Junte a resposta e o relatório de leitura.' },
      relatorio: { titulo: 'Relatório final do LI', arquivo: 'Relatorio final LI', original: '1iYOmCmP_YwugMQVJ5nb2-vruZH9gwOum', texto: [
        '# LEVANTAMENTO INICIAL Nº {numero} – RELATÓRIO', '.',
        '< **1 ENCARREGADO:**', '| {encarregado_id}, lotado no {unidade}.',
        '> Tendo sido determinada a realização de levantamento inicial, na forma do art. 100, inciso I, do MAPPA, a fim de coletar informações acerca do fato noticiado, passo a expor os seguintes pontos:',
        '> 2.1 Conforme consta no documento nº {doc_origem}, da {origem}, {reclamante} alegou {sintese}',
        '[[entrevistados_lista]]', '> Em entrevista pessoal, {i_posto_nome} relatou que ==síntese do relato==, conforme Termo de Entrevista à fl. ____.', '[[/entrevistados_lista]]',
        '[[diligencias_lista]]', '> 2.{i_n} {i_t}.', '[[/diligencias_lista]]',
        '< **3 CONCLUSÃO:**', '> Ao término deste levantamento, conclui-se que {conclusao_txt}, pelas razões que se seguem: {fundamento}',
        '< **4 PARECER**', '> Desta forma, diante deste Levantamento Inicial, sugere-se: a) {sugestao}.',
        '-> {cidade}, {data_doc_ext}.', '@ {encarregado_ass} | ENCARREGADO'
      ].join('\n'), orientacao: 'Indique expressamente se a competência é da PM, de outro órgão, ou se cabe arquivamento por atipicidade/insuficiência de indícios.' },
      remessa: { titulo: 'Ofício de remessa', arquivo: 'Oficio de remessa LI', original: '1iYOmCmP_YwugMQVJ5nb2-vruZH9gwOum', texto: [
        '-> {cidade}, {data_doc_ext}.', '< Ofício nº ____/{data_doc_ano}', '.',
        '< **Do:** {encarregado_posto_nome}', '< **Ao:** Sr. {cmt_posto_nome}, Comandante do {unidade}',
        '< **Assunto:** remessa dos autos de Levantamento Inicial', '< **Anexos:** autos do Levantamento Inicial nº {numero}, contendo {fls_total} folhas', '.',
        '> Tendo concluído o procedimento determinado pelo Despacho Administrativo nº {despacho}, remeto a Vossa Senhoria os autos em anexo, para os fins de direito.',
        '@ {encarregado_ass} | ENCARREGADO'
      ].join('\n') }
    },
    fases: [
      { id: 'col', titulo: 'Coleta', passos: [
        { id: 'l01', titulo: 'Recebimento do despacho e da notícia', quem: 'Encarregado', base: 'MAPPA art. 100, I', oque: 'Confira o documento de origem (Ouvidoria, reclamação, REDS) e o prazo fixado no despacho.' },
        { id: 'l02', modelo: 'entrevista', titulo: 'Termo de entrevista', quem: 'Encarregado', base: 'MAPPA art. 100, I', erros: ['Não advertir o militar interessado sobre o direito ao silêncio.'] },
        { id: 'l03', modelo: 'quesitos', titulo: 'Quesitos via Painel Administrativo', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'l04', titulo: 'Diligências e consultas', quem: 'Encarregado', base: 'MAPPA', oque: 'Consultas a sistemas (Intranet, REDS, SIDS, INFOSEG), ofícios e documentos, sempre com a folha dos autos.' }
      ]},
      { id: 'fim', titulo: 'Relatório e remessa', passos: [
        { id: 'l05', modelo: 'relatorio', titulo: 'Relatório final', quem: 'Encarregado', base: 'MAPPA art. 100' },
        { id: 'l06', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Encarregado', base: 'MAPPA' }
      ]}
    ],
    barema: ['Documento de origem e despacho nos autos', 'Entrevistas com advertência ao militar interessado', 'Diligências citadas com a folha', 'Conclusão expressa sobre indícios e competência', 'Sugestão de providência motivada']
  });

  // ======================================================== IPM
  var REF = 'Portaria nº {portaria}';
  A.registrar({
    id: 'ipm', sigla: 'IPM', nome: 'Inquérito Policial Militar', grupo: 'Polícia Judiciária Militar', fase: 1, icone: '🏛️',
    descricao: 'Apuração sumária de fato que, em tese, configure crime militar e de sua autoria (CPPM art. 9º).',
    fonte: 'https://www.bizudoencarregado.com.br/ipm-inqu%C3%A9rito-policial-militar', drive: 'https://drive.google.com/drive/folders/1Fx0eDZyjRJyiPwtrpP7SDkU1SGH4NnJp',
    legislacao: ['CPPM – Decreto-Lei nº 1.002/1969, arts. 9º a 28', 'CPM – Decreto-Lei nº 1.001/1969', 'Manual de Polícia Judiciária Militar (BEPM nº 09/2024)', 'ICC nº 02/2014'],
    fonte_pt: 12, cab_ref: '(Portaria nº {portaria} – IPM)', oitivas: true, reds: true,
    campos: [
      { k: 'portaria', rot: 'Portaria nº', ph: '000000/2026-IPM/34º BPM', obr: true, sec: 'Instauração' },
      { k: 'data_portaria', rot: 'Data da portaria', tipo: 'date', obr: true, sec: 'Instauração', linha: 'Portaria' },
      { k: 'autoridade', rot: 'Autoridade delegante', ph: 'Ten Cel PM NOME, Comandante do 34º BPM', obr: true, sec: 'Instauração', span: 2 },
      { k: 'data_recebimento', rot: 'Recebimento pelo encarregado', tipo: 'date', obr: true, sec: 'Instauração', linha: 'Recebimento' },
      { k: 'preso', rot: 'Indiciado preso?', tipo: 'select', op: ['', 'sim'], sec: 'Instauração' },
      { k: 'reds', rot: 'REDS nº', sec: 'Fato' },
      { k: 'data_fato', rot: 'Data do fato', tipo: 'date', obr: true, sec: 'Fato', linha: 'Fato' },
      { k: 'hora_fato', rot: 'Hora do fato', tipo: 'time', sec: 'Fato' },
      { k: 'local_fato', rot: 'Local do fato', sec: 'Fato', span: 2 },
      { k: 'fato', rot: 'Síntese do fato', tipo: 'textarea', obr: true, sec: 'Fato', span: 3 },
      { k: 'crime', rot: 'Crime militar em tese (CPM)', ph: 'art. 209 do CPM (lesão corporal)', sec: 'Fato', span: 2 },
      { k: 'local_oitivas', rot: 'Local das oitivas', ph: 'Sala do NJD do 34º BPM', sec: 'Instrução', span: 2 },
      { k: 'diligencias', rot: 'Diligências determinadas (uma por linha)', tipo: 'textarea', ph: 'Ouvir o ofendido\nRequisitar exame de corpo de delito\nJuntar escala de serviço', sec: 'Instrução', span: 3 },
      { k: 'requisitado', rot: 'Militar requisitado de outra Unidade (posto, nome, nº, Unidade)', sec: 'Instrução', span: 3 },
      { k: 'conclusao', rot: 'Conclusão do relatório', tipo: 'select', op: ['', 'há indícios de crime militar e de sua autoria', 'não há indícios de crime militar', 'há indícios apenas de transgressão disciplinar (resíduo)', 'o militar agiu amparado por excludente de ilicitude (CPM art. 42)'], sec: 'Relatório', span: 2 },
      { k: 'fls_total', rot: 'Total de folhas', sec: 'Relatório' },
      { k: 'prorrogado', rot: 'Prazo prorrogado (+20)?', tipo: 'select', op: ['', 'sim'], sec: 'Prazos' }
    ],
    grupos: [
      { k: 'encarregado', rot: 'Encarregado do IPM', tipo: 'militar' },
      { k: 'escrivao', rot: 'Escrivão', tipo: 'militar' },
      { k: 'investigados', rot: 'Investigado / indiciado', lista: true, min: 1, tipo: 'pessoa', extra: [{ k: 'data_oitiva', rot: 'Data do interrogatório', tipo: 'date' }, { k: 'hora_oitiva', rot: 'Hora', tipo: 'time' }] },
      { k: 'ofendidos', rot: 'Ofendido', lista: true, min: 0, tipo: 'pessoa', extra: [{ k: 'data_oitiva', rot: 'Data das perguntas', tipo: 'date' }] },
      { k: 'testemunhas', rot: 'Testemunha', lista: true, min: 1, tipo: 'pessoa', extra: [{ k: 'data_oitiva', rot: 'Data da inquirição', tipo: 'date' }, { k: 'hora_oitiva', rot: 'Hora', tipo: 'time' }] }
    ],
    contexto: function (c, e) {
      var lin = String(e.dados.diligencias || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      c.diligencias_lista = lin.map(function (t, i) { return { t: t, l: String.fromCharCode(97 + i) }; });
      if (!c.autoridade && c.cmt_posto_nome) c.autoridade = c.cmt_posto_nome;
      c.conclusao_txt = e.dados.conclusao || '==conclusão fundamentada==';
    },
    prazos: [{ rot: 'Conclusão do IPM (40 dias; 20 se preso – CPPM art. 20)', de: 'data_recebimento', dias: 40, diasSe: { campo: 'preso', valor: 'sim', dias: 20 }, prorrog: 20 }],
    modelos: {
      autuacao: { titulo: 'Autuação', arquivo: '01 - Autuacao IPM', original: '1lW3FSVDJ5NM5tXb_EgtEIsrDqIZRSm5o', texto: [
        '.', '# INQUÉRITO POLICIAL MILITAR', '.', '## PORTARIA Nº {portaria}', '.', '.',
        '< **Encarregado:** {encarregado_id}', '< **Escrivão:** {escrivao_id}', '< **Investigado(s):** {investigados_capa}', '< **Ofendido(s):** {ofendidos}', '.', '.',
        '# AUTUAÇÃO', '.',
        '> Aos {data_recebimento_dia_ext} dias do mês de {data_recebimento_mes} do ano de {data_recebimento_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, no quartel do {unidade}, autuo a portaria e os documentos que a acompanham, que adiante se veem. Do que, para constar, lavrei este termo. Eu, {escrivao_posto_nome}, servindo de escrivão, o digitei e assino.',
        '@ {escrivao_ass} | ESCRIVÃO'
      ].join('\n') },
      portaria: { titulo: 'Portaria de instauração (Comandante)', arquivo: '02 - Portaria de instauracao IPM', original: '1m3wZoch_VOynoKhuMmX3C1TE0sh8g1cR', texto: [
        '# PORTARIA Nº {portaria}', '.',
        '> O {autoridade}, no uso das atribuições de Polícia Judiciária Militar que lhe são conferidas pelo art. 7º do CPPM, tendo em vista {fato}, fato ocorrido em {data_fato}, por volta das {hora_fato}, em {local_fato}, conforme REDS nº {reds}, que, em tese, configura o crime previsto no {crime}, RESOLVE:',
        '> a) instaurar Inquérito Policial Militar para apuração do fato e de sua autoria;',
        '> b) delegar ao {encarregado_id} as atribuições de Polícia Judiciária Militar para a condução do presente IPM, nos termos do art. 7º, § 1º, do CPPM;',
        '> c) fixar o prazo de 40 (quarenta) dias para conclusão, conforme o art. 20 do CPPM.',
        '-> {fecho}', '@ {autoridade} | AUTORIDADE DELEGANTE'
      ].join('\n'), orientacao: 'Peça da autoridade delegante. Incluída para conferência ou quando o encarregado auxilia na minuta.' },
      designacao: { titulo: 'Designação do escrivão', arquivo: '03 - Designacao do escrivao', original: '1Q1LmPGv65aBU7piMnBNF6t7v-eIu0gLN', texto: [
        '# DESIGNAÇÃO DE ESCRIVÃO', '.',
        '> O {encarregado_posto_nome}, Encarregado do Inquérito Policial Militar instaurado pela ' + REF + ', no uso de suas atribuições e com fundamento no art. 11 do CPPM, DESIGNA o {escrivao_id} para servir como escrivão no presente inquérito.',
        '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO DO IPM'
      ].join('\n'), orientacao: 'Escrivão: se o indiciado for oficial, deve ser capitão ou tenente; nos demais casos, sargento, subtenente ou suboficial (CPPM art. 11).' },
      compromisso: { titulo: 'Compromisso do escrivão', arquivo: '04 - Compromisso do escrivao', original: '1iDbYrinfYtHKxtzWmodTnWFVH5InRDPB', texto: [
        '# TERMO DE COMPROMISSO', '.',
        '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no quartel do {unidade}, presente o {encarregado_posto_nome}, Encarregado do IPM, compareceu o {escrivao_id}, designado escrivão, o qual prestou o compromisso legal de manter o sigilo do inquérito e de cumprir fielmente as determinações do CPPM no exercício da função (art. 11, parágrafo único, do CPPM). Do que, para constar, lavrei este termo, que vai assinado.',
        '@ {escrivao_ass} | ESCRIVÃO'
      ].join('\n') },
      diligencias: { titulo: 'Determinação de diligências', arquivo: '06 - Determinacao de diligencias', original: '1FH1NeJ_NGT-UDmmxI1epa_TQUrACHhIJ', texto: [
        '# DESPACHO', '.',
        '> Autuada a portaria e os documentos que a acompanham, determino ao escrivão as seguintes diligências, com fundamento no art. 13 do CPPM:',
        '[[diligencias_lista]]', '> {i_l}) {i_t};', '[[/diligencias_lista]]',
        '[[!diligencias_lista]]', '> a) ==diligência==;', '[[/!diligencias_lista]]',
        '> Cumpra-se.', '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO DO IPM'
      ].join('\n') },
      certidao: { titulo: 'Certidão de cumprimento de diligências', arquivo: '07 - Certidao de cumprimento', original: '1wSFcFP4SNkeuhO3u6W2T2bv7WP7pcsRx', texto: [
        '# CERTIDÃO', '.', '> Certifico que dei cumprimento ao despacho de fl. ____, ==descrever as diligências cumpridas==. O referido é verdade e dou fé.',
        '-> {fecho}', '@ {escrivao_ass} | ESCRIVÃO'
      ].join('\n') },
      juntada: { titulo: 'Termo de juntada', arquivo: '08 - Termo de juntada', original: '1yB8KaoPsi5M2CDdYFS-TsI_C6niZKKHt', texto: [
        '# JUNTADA', '.', '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, faço juntada a estes autos de ==documento==, que adiante se vê. Do que, para constar, lavrei este termo.',
        '@ {escrivao_ass} | ESCRIVÃO'
      ].join('\n') },
      ofendido: { titulo: 'Termo de perguntas ao ofendido', arquivo: '09 - Termo de perguntas ao ofendido', por: 'ofendidos', oitiva: true, original: '1o2yfIFMWM90XPytQB3MQsWKFTtmpAP_N', texto: [
        '# TERMO DE PERGUNTAS AO OFENDIDO', '.',
        '> Aos {p_data_oitiva_dia_ext} dias do mês de {p_data_oitiva_mes} do ano de {p_data_oitiva_ano_ext}, nesta cidade de {cidade}, no(a) {local_oitivas}, presente o {encarregado_posto_nome}, Encarregado do IPM, comigo, escrivão ao final assinado, compareceu {p_qualificacao}, OFENDIDO(A), o(a) qual, sem prestar compromisso (art. 311 do CPPM), às perguntas que lhe foram feitas sobre os fatos constantes da ' + REF + ', respondeu QUE: ==descrever o que for relatado, em terceira pessoa==.',
        '> Nada mais disse, nem lhe foi perguntado. Lido e achado conforme, assina com o Encarregado e comigo, escrivão, que o digitei. Iniciado às ____h____min e encerrado às ____h____min.',
        '@ {p_ass} | OFENDIDO(A)', '@ {encarregado_ass} | ENCARREGADO', '@ {escrivao_ass} | ESCRIVÃO'
      ].join('\n'), orientacao: 'O ofendido não presta compromisso.' },
      intimacao: { titulo: 'Intimação para prestar depoimento', arquivo: '10 - Intimacao para depoimento', por: 'testemunhas', original: '1e6gHv_Y77BkxZPlRxpNqpHBRrhgTmiWU', texto: [
        '# INTIMAÇÃO', '.', '< **Referência:** IPM – ' + REF, '.',
        '> O {encarregado_posto_nome}, Encarregado do Inquérito Policial Militar em referência, INTIMA {p_trat}{#p_militar}, nº {p_num}, lotado(a) no(a) {p_unidade}{/p_militar}{#p_civil}, residente na {p_endereco}{/p_civil}, a comparecer no dia {p_data_oitiva}, às {p_hora_oitiva}, no(a) {local_oitivas}, a fim de prestar depoimento como testemunha (arts. 347 e seguintes do CPPM).',
        '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO DO IPM', '.', '| Ciente em ____/____/________, às ____h____min.', '@ {p_ass} | INTIMADO(A)'
      ].join('\n') },
      inquiricao: { titulo: 'Termo de inquirição de testemunha', arquivo: '10 - Termo de inquiricao de testemunha', por: 'testemunhas', oitiva: true, original: '19ggWvAyIrF7Bm8gIjtrCWI0ZLbplU28s', texto: [
        '# TERMO DE INQUIRIÇÃO DA {p_ordinal} TESTEMUNHA', '.',
        '> Aos {p_data_oitiva_dia_ext} dias do mês de {p_data_oitiva_mes} do ano de {p_data_oitiva_ano_ext}, nesta cidade de {cidade}, no(a) {local_oitivas}, presente o {encarregado_posto_nome}, Encarregado do IPM, comigo, escrivão ao final assinado, compareceu {p_qualificacao}, TESTEMUNHA, aos costumes disse nada, a qual, compromissada na forma da lei (art. 352 do CPPM), inquirida sobre os fatos constantes da ' + REF + ', respondeu QUE: ==descrever o que for relatado, em terceira pessoa==.',
        '> Nada mais disse, nem lhe foi perguntado. Lido e achado conforme, assina com o Encarregado e comigo, escrivão, que o digitei. Iniciado às ____h____min e encerrado às ____h____min.',
        '@ {p_ass} | TESTEMUNHA', '@ {encarregado_ass} | ENCARREGADO', '@ {escrivao_ass} | ESCRIVÃO'
      ].join('\n') },
      notint: { titulo: 'Notificação para interrogatório', arquivo: '11 - Notificacao para interrogatorio', por: 'investigados', original: '1vCVwIQ23G4i97aB9Qwq34jejEb3AQDVZ', texto: [
        '# NOTIFICAÇÃO', '.', '< **Referência:** IPM – ' + REF, '.',
        '> NOTIFICO {p_trat}{#p_militar}, nº {p_num}{/p_militar}, a comparecer no dia {p_data_oitiva}, às {p_hora_oitiva}, no(a) {local_oitivas}, a fim de ser ouvido(a) na qualidade de investigado(a) sobre os fatos apurados no IPM em referência, podendo fazer-se acompanhar de advogado, ciente do direito de permanecer em silêncio (art. 5º, LXIII, da CF/88; art. 305 do CPPM).',
        '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO DO IPM', '.', '| Ciente em ____/____/________, às ____h____min.', '@ {p_ass} | NOTIFICADO(A)'
      ].join('\n') },
      requisicao: { titulo: 'Requisição de militar de outra Unidade', arquivo: '11.1 - Requisicao de militar', original: '17DuanU3-ub-lyWJ8xbgPgdra9VNKPBAh', texto: [
        '< Ofício nº ____/{data_doc_ano} – IPM', '-> {fecho}', '.',
        '< **Do:** {encarregado_posto_nome}, Encarregado do IPM', '< **Ao:** Sr. Comandante da Unidade do militar requisitado',
        '< **Assunto:** requisição de militar', '< **Referência:** ' + REF, '.',
        '> Com fundamento no art. 349 do CPPM, requisito a apresentação do {requisitado} no dia ==data==, às ==hora==, no(a) {local_oitivas}, a fim de ser ouvido(a) nos autos do IPM em referência.',
        '@ {encarregado_ass} | ENCARREGADO DO IPM'
      ].join('\n') },
      indiciado: { titulo: 'Termo de perguntas ao investigado/indiciado', arquivo: '11.2 - Termo de perguntas ao indiciado', por: 'investigados', oitiva: true, original: '1KFTs7GZ4vx9PIK16KXDegLrrTnQd5fsR', texto: [
        '# TERMO DE PERGUNTAS AO INDICIADO', '.',
        '> Aos {p_data_oitiva_dia_ext} dias do mês de {p_data_oitiva_mes} do ano de {p_data_oitiva_ano_ext}, nesta cidade de {cidade}, no(a) {local_oitivas}, presente o {encarregado_posto_nome}, Encarregado do IPM, comigo, escrivão ao final assinado, compareceu {p_qualificacao}, o(a) qual, cientificado(a) dos fatos apurados e de seu direito de permanecer em silêncio, que não importará confissão nem será interpretado em prejuízo de sua defesa (art. 5º, LXIII, da CF/88; art. 305 do CPPM), ==declarou que deseja responder / que fará uso do direito ao silêncio==. Às perguntas formuladas, respondeu QUE: ==descrever o que for relatado, em terceira pessoa==.',
        '> Nada mais disse, nem lhe foi perguntado. Lido e achado conforme, assina com o Encarregado, com o advogado presente (se houver) e comigo, escrivão, que o digitei. Iniciado às ____h____min e encerrado às ____h____min.',
        '@ {p_ass} | INDICIADO(A)', '@ ADVOGADO(A) – OAB', '@ {encarregado_ass} | ENCARREGADO', '@ {escrivao_ass} | ESCRIVÃO'
      ].join('\n') },
      relatorio: { titulo: 'Relatório', arquivo: '12 - Relatorio IPM', original: '1qim_jDX1E9kNgmuC8X-1vC8NfvEpvQLr', texto: [
        '# RELATÓRIO', '.',
        '< **1. INTRODUÇÃO**',
        '> Por meio da ' + REF + ', de {data_portaria}, o {autoridade} delegou a este Encarregado atribuições de Polícia Judiciária Militar para apurar {fato}, fato ocorrido em {data_fato}, em {local_fato}, que, em tese, configura o crime previsto no {crime}.',
        '< **2. DILIGÊNCIAS REALIZADAS**',
        '[[ofendidos_lista]]', '> Perguntas ao ofendido {i_posto_nome}, fl. ____;', '[[/ofendidos_lista]]',
        '[[testemunhas_lista]]', '> Inquirição de {i_posto_nome}, fl. ____;', '[[/testemunhas_lista]]',
        '[[investigados_lista]]', '> Perguntas ao investigado {i_posto_nome}, fl. ____;', '[[/investigados_lista]]',
        '> ==Demais diligências (exames, documentos, mídias), com as folhas.==',
        '< **3. DOS FATOS APURADOS**', '> ==Síntese objetiva dos fatos apurados, correlacionando cada conclusão à prova.==',
        '< **4. CONCLUSÃO**', '> Diante do apurado, concluo que {conclusao_txt}, ==fundamentar (autoria, materialidade, excludentes, eventual resíduo disciplinar)==.',
        '> Remetam-se os autos à autoridade delegante, para solução, nos termos do art. 22 do CPPM.',
        '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO DO IPM'
      ].join('\n'), orientacao: 'O relatório é minucioso quanto ao que foi apurado e conclui sobre indícios de crime militar e autoria. Indiciamento e eventual resíduo disciplinar devem ser fundamentados.' },
      remessa: { titulo: 'Ofício de remessa', arquivo: '13 - Oficio de remessa IPM', texto: [
        '< Ofício nº ____/{data_doc_ano} – IPM', '-> {fecho}', '.',
        '< **Do:** {encarregado_posto_nome}, Encarregado do IPM', '< **Ao:** Sr. {autoridade}', '< **Assunto:** remessa de autos de IPM', '< **Anexo:** autos do IPM – ' + REF + ', com {fls_total} folhas.', '.',
        '> Encaminho a Vossa Senhoria, para solução, os autos do Inquérito Policial Militar instaurado pela ' + REF + ', devidamente relatados, nos termos do art. 22 do CPPM.',
        '@ {encarregado_ass} | ENCARREGADO DO IPM'
      ].join('\n') }
    },
    fases: [
      { id: 'inst', titulo: 'Instauração', passos: [
        { id: 'i01', modelo: 'autuacao', titulo: 'Autuação', quem: 'Escrivão', base: 'CPPM; Manual de PJM 2024' },
        { id: 'i02', modelo: 'portaria', titulo: 'Portaria de instauração', quem: 'Autoridade delegante', base: 'CPPM art. 10', opcional: true },
        { id: 'i03', modelo: 'designacao', titulo: 'Designação do escrivão', quem: 'Encarregado', base: 'CPPM art. 11', erros: ['Escrivão sem o posto exigido quando o indiciado é oficial.'] },
        { id: 'i04', modelo: 'compromisso', titulo: 'Compromisso do escrivão', quem: 'Escrivão', base: 'CPPM art. 11, parágrafo único' },
        { id: 'i05', modelo: 'diligencias', titulo: 'Determinação de diligências', quem: 'Encarregado', base: 'CPPM art. 13' }
      ]},
      { id: 'instr', titulo: 'Instrução', passos: [
        { id: 'i06', modelo: 'certidao', titulo: 'Certidão de cumprimento de diligências', quem: 'Escrivão', base: 'CPPM', opcional: true },
        { id: 'i07', modelo: 'juntada', titulo: 'Termo de juntada', quem: 'Escrivão', base: 'CPPM', opcional: true },
        { id: 'i08', modelo: 'ofendido', titulo: 'Termo de perguntas ao ofendido', quem: 'Encarregado e escrivão', base: 'CPPM arts. 311 a 313', erros: ['Colher compromisso do ofendido.'] },
        { id: 'i09', modelo: 'intimacao', titulo: 'Intimação de testemunha', quem: 'Encarregado', base: 'CPPM art. 347' },
        { id: 'i10', modelo: 'inquiricao', titulo: 'Termo de inquirição de testemunha', quem: 'Encarregado e escrivão', base: 'CPPM arts. 347 a 364' },
        { id: 'i11', modelo: 'requisicao', titulo: 'Requisição de militar de outra Unidade', quem: 'Encarregado', base: 'CPPM art. 349', opcional: true },
        { id: 'i12', modelo: 'notint', titulo: 'Notificação do investigado', quem: 'Encarregado', base: 'CPPM' },
        { id: 'i13', modelo: 'indiciado', titulo: 'Termo de perguntas ao investigado/indiciado', quem: 'Encarregado e escrivão', base: 'CPPM arts. 302 a 306' }
      ]},
      { id: 'final', titulo: 'Relatório e remessa', passos: [
        { id: 'i14', modelo: 'relatorio', titulo: 'Relatório', quem: 'Encarregado', base: 'CPPM art. 22' },
        { id: 'i15', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Encarregado', base: 'CPPM art. 22' }
      ]}
    ],
    barema: ['Autuação, designação e compromisso do escrivão antes das oitivas', 'Ofendido ouvido sem compromisso', 'Testemunhas compromissadas', 'Investigado advertido do direito ao silêncio',
      'Diligências determinadas e certificadas', 'Prazo de 40 dias (20 se preso) observado ou prorrogado', 'Relatório conclusivo sobre crime militar e autoria', 'Ofício de remessa à autoridade delegante']
  });
})();
