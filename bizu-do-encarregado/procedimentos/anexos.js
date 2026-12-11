/* Procedimentos trazidos pelo usuário (34º BPM):
   1) Relatório de Acidente com Viatura (modelo do Relatório VP 37602 – 8ª Cia/34º BPM, 26/11/2026)
   2) Reclamação de Atuação Policial – Ficha de Atendimento e Termo de Declarações (Seção de Ouvidoria) */
(function () {
  'use strict';
  var A = window.APF;

  // ======================================================== RELATÓRIO DE ACIDENTE COM VIATURA
  A.registrar({
    id: 'racv', sigla: 'Relatório de Acidente com VTR', nome: 'Relatório de Acidente com Viatura', grupo: 'Viaturas', fase: 1, icone: '🚨',
    descricao: 'Relatório do oficial (CPU/coordenador) ao Comandante sobre acidente ou dano em viatura, com anexos de documentos, fotos e REDS. Base do futuro PAV.',
    fonte: '', drive: '', legislacao: ['MAGEF – Res. nº 5.142/2021 (comunicação de acidente/dano em viatura; FAV)', 'Manual de Elaboração de Documentos da PMMG'],
    fonte_pt: 12, cab_ref: '', oitivas: false, reds: true,
    campos: [
      { k: 'destinatario', rot: 'Destinatário (A:)', ph: 'Sra. Ten Cel PM, Comandante do 34º BPM', obr: true, sec: 'Cabeçalho', span: 2 },
      { k: 'funcao_relator', rot: 'Função do relator (abaixo da assinatura)', ph: 'CPU-2 DO 34º BPM', sec: 'Cabeçalho' },
      { k: 'assunto', rot: 'Assunto', ph: 'Dano em viatura policial (VP 37602) causado por condutor de motocicleta em fuga, com prisão em flagrante por direção perigosa', obr: true, sec: 'Cabeçalho', span: 3 },
      { k: 'reds', rot: 'REDS nº', obr: true, sec: 'Ocorrência' },
      { k: 'fav', rot: 'FAV nº', ph: '2026-FAV-015507', sec: 'Ocorrência' },
      { k: 'natureza', rot: 'Natureza (como no relatório)', ph: 'direção perigosa de veículo na via pública, com dano causado a viatura policial', sec: 'Ocorrência', span: 3 },
      { k: 'tipo_acidente', rot: 'Tipo de acidente', ph: 'colisão lateral', sec: 'Ocorrência' },
      { k: 'data_fato', rot: 'Data', tipo: 'date', obr: true, sec: 'Ocorrência', linha: 'Acidente' },
      { k: 'hora_fato', rot: 'Hora', tipo: 'time', sec: 'Ocorrência' },
      { k: 'local_fato', rot: 'Local (rua, nº, bairro, cidade/UF)', obr: true, sec: 'Ocorrência', span: 3 },
      { k: 'vtr_prefixo', rot: 'Prefixo da viatura', obr: true, sec: 'Viatura' },
      { k: 'vtr_placa', rot: 'Placa', obr: true, sec: 'Viatura' },
      { k: 'vtr_modelo', rot: 'Marca/modelo', ph: 'Renault/Duster INTP MT', sec: 'Viatura' },
      { k: 'vtr_ano', rot: 'Ano de fabricação', sec: 'Viatura' },
      { k: 'vtr_hodometro', rot: 'Hodômetro (km)', sec: 'Viatura' },
      { k: 'turno', rot: 'Turno/fração', ph: 'GEPAR da 8ª Cia PM/34º BPM/1ª RPM (2º turno, das 15h00min às 00h30min)', sec: 'Viatura', span: 3 },
      { k: 'cnh_vtr', rot: 'CNH do condutor da VTR (categoria, desde, registro, validade)', ph: 'habilitado na categoria AB desde 18/07/2014, registro nº 06124723946, com validade até 04/05/2031', sec: 'Viatura', span: 3 },
      { k: 'veiculo_terceiro', rot: 'Veículo do terceiro (marca/modelo, cor, ano, chassi, placa, município)', tipo: 'textarea', ph: 'motocicleta Honda/CG 160 Start, cor vermelha, ano de fabricação e modelo 2026, chassi 9C2KC2500TR231888, registrada em Belo Horizonte/MG sob a placa UWL-5B82 (não afixada no veículo)', sec: 'Terceiro', span: 3 },
      { k: 'cnh_terceiro', rot: 'Habilitação do terceiro', ph: 'habilitado na categoria A desde 23/10/2020, registro nº 07481850740, com validade até 21/11/2034', sec: 'Terceiro', span: 3 },
      { k: 'dinamica', rot: 'Dinâmica dos fatos (conforme histórico do REDS)', tipo: 'textarea', obr: true, sec: 'Narrativa', span: 3 },
      { k: 'desfecho', rot: 'Desfecho (prisão, uso de força/algemas, direitos, assistência médica)', tipo: 'textarea', sec: 'Narrativa', span: 3 },
      { k: 'etilometro', rot: 'Etilômetro (marca, modelo, série, INMETRO, certificado, verificação, validade)', tipo: 'textarea', ph: 'marca ELEC, modelo BAF 300, nº de série 08415, registro INMETRO nº 15736172, Certificado de Verificação INMETRO nº 136430 (código validador 13J27G73), com verificação realizada em 14/09/2026 e validade até 14/09/2027', sec: 'Exames', span: 3 },
      { k: 'etilometro_resultado', rot: 'Resultado do etilômetro', ph: 'tendo todos os testes apresentado resultado negativo', sec: 'Exames', span: 3 },
      { k: 'pericia', rot: 'Perícia técnica', tipo: 'textarea', ph: 'Segundo o Perito Miguel Resende, MASP nº 293680, a perícia será realizada posteriormente, razão pela qual foi solicitado ao Delegado responsável a confecção de ficha de guia pericial.', sec: 'Exames', span: 3 },
      { k: 'versao_terceiro', rot: 'Versão do condutor do outro veículo', tipo: 'textarea', sec: 'Narrativa', span: 3 },
      { k: 'danos', rot: 'Danos na viatura', ph: 'amassamento na porta dianteira do lado direito', obr: true, sec: 'Danos e providências', span: 3 },
      { k: 'aits', rot: 'AITs lavrados', ph: '8 (oito) Autos de Infração de Trânsito (AIT nº BH00009563 a BH00009570)', sec: 'Danos e providências', span: 3 },
      { k: 'remocao', rot: 'Remoção do veículo', ph: 'apreendida por crime de trânsito e removida ao pátio Novo BH pelo reboquista Tarcísio Hericles, com o reboque de placa EFU-0H52, ficha de vistoria nº 004437', sec: 'Danos e providências', span: 3 },
      { k: 'presentes', rot: 'Compareceram ao local', ph: 'o Coordenador do turno, Sr. Ten França, e este Aspirante', sec: 'Danos e providências', span: 3 },
      { k: 'anexos', rot: 'Anexos (um por linha)', tipo: 'textarea', ph: 'REDS nº …\nFicha de Acidente com Viatura (FAV nº …)\nCNH dos condutores envolvidos\nCRLV dos veículos envolvidos\nExtrato da escala de serviço\nCertificado de verificação do etilômetro\nRegistro fotográfico', sec: 'Anexos', span: 3 }
    ],
    grupos: [
      { k: 'relator', rot: 'Relator (Do:)', tipo: 'militar' },
      { k: 'guarnicao', rot: 'Integrante da guarnição', lista: true, min: 1, tipo: 'militar', extra: [{ k: 'funcao', rot: 'Função', tipo: 'select', op: ['', 'comandante da guarnição', 'condutor', 'patrulheiro'] }] },
      { k: 'terceiro', rot: 'Condutor do outro veículo', tipo: 'pessoa' }
    ],
    contexto: function (c, e) {
      var g = (e.grupos.guarnicao || []).filter(function (x) { return x.nome; });
      var cond = g.filter(function (x) { return x.funcao === 'condutor'; })[0];
      c.guarnicao_desc = A.fmt.junta(g.map(function (x) { var p = A.ctxPessoa(x); return p.posto_nome + (x.funcao ? ' (' + x.funcao + ')' : ''); }));
      var pc = cond ? A.ctxPessoa(cond) : null;
      c.condutor_vtr = pc ? pc.posto_nome + (cond.num ? ', matrícula nº ' + cond.num : '') : '';
      c.anexos_lista = String(e.dados.anexos || '').split('\n').map(function (s) { return { t: s.trim() }; }).filter(function (x) { return x.t; });
      c.relator_cab = c.relator_num ? 'n. ' + c.relator_num + ', ' + c.relator_posto + ' ' + (c.relator_nome_mixed || '') : '';
      var r = e.grupos.relator || {};
      c.relator_do = r.nome ? 'n. ' + (r.num || '____') + ', ' + (r.posto || '') + (A.OFICIAIS.indexOf(r.posto) >= 0 && r.posto === 'Asp Of' ? '' : ' PM') + ' ' + String(r.nome).trim() : '';
      if (r.posto === 'Asp Of') c.relator_do = 'n. ' + (r.num || '____') + ', Asp a Of ' + String(r.nome).trim();
      c.relator_assinatura = r.nome ? A.fmt.up(r.nome) + ', ' + A.fmt.up(r.posto === 'Asp Of' ? 'Asp a Of' : r.posto) + ' PM' : '';
      c.fecho_rel = (c.cidade || '') + ', ' + c.data_doc_ext + '.';
      c.terceiro_desc = c.terceiro_trat ? c.terceiro_trat + (c.terceiro_cpf ? ', CPF nº ' + c.terceiro_cpf : '') + (c.terceiro_nascimento ? ', nascido em ' + c.terceiro_nascimento : '') + (c.terceiro_endereco ? ', residente na ' + c.terceiro_endereco : '') : '';
    },
    modelos: {
      relatorio: { titulo: 'Relatório de acidente com viatura', arquivo: 'Relatorio de Acidente com Viatura', texto: [
        '# RELATÓRIO', '.',
        '< **Do:** {relator_do}', '< **A:** {destinatario}', '< **Assunto:** {assunto}', '< **Anexos:** REDS nº {reds}',
        '[[anexos_lista]]', '< {i_t}', '[[/anexos_lista]]', '.',
        '| Levo ao conhecimento de V. Sa. que foi registrada ocorrência (REDS nº {reds}){#fav}, com a respectiva Ficha de Acidente com Viatura (FAV nº {fav}){/fav}, de {natureza} (acidente do tipo {tipo_acidente}), ocorrida em {data_fato_ext}, por volta das {hora_fato}, na {local_fato}, envolvendo a viatura policial prefixo {vtr_prefixo}, placa {vtr_placa}, {vtr_modelo}, ano de fabricação {vtr_ano}, hodômetro {vtr_hodometro} km, empregada no turno do {turno}, composta pelo(s) {guarnicao_desc}, sendo a viatura conduzida pelo {condutor_vtr}, {cnh_vtr}, e credenciado para condução de viatura policial; e {veiculo_terceiro}, conduzido(a) pelo(a) {terceiro_desc}, {cnh_terceiro}.',
        '.', '| {dinamica}',
        '[[desfecho]]', '.', '| {desfecho}', '[[/desfecho]]',
        '[[etilometro]]', '.', '| Foi realizado teste de alcoolemia nos condutores envolvidos, por meio do etilômetro {etilometro}, {etilometro_resultado}.', '[[/etilometro]]',
        '[[pericia]]', '.', '| Em razão do envolvimento de viatura policial, foi acionada a Perícia Técnica. {pericia}', '[[/pericia]]',
        '[[versao_terceiro]]', '.', '| {versao_terceiro}', '[[/versao_terceiro]]',
        '.', '| Quanto aos danos materiais, a viatura {vtr_modelo}, placa {vtr_placa}, apresentou {danos}.{#aits} Foram lavrados {aits}, com as codificações registradas no REDS.{/aits}{#remocao} O veículo foi {remocao}.{/remocao}',
        '.', '| Compareceram ao local dos fatos {presentes}. Seguem anexos a este relatório os documentos acima relacionados.',
        '.', '| Assim, levo ao conhecimento de V. Sa. os fatos narrados, para análise e deliberações.',
        '.', '-> {fecho_rel}', '.', '.',
        '= {relator_assinatura}', '= {funcao_relator}'
      ].join('\n'), orientacao: 'Modelo extraído do seu Relatório VP 37602 (8ª Cia, 26/11/2026). Mantém o padrão: parágrafo único de qualificação, dinâmica conforme o REDS, etilômetro, perícia, versão do terceiro, danos/AIT/remoção e presentes.' },
      anexo1: { titulo: 'Anexo I – Documentos', arquivo: 'Anexo I - Documentos', texto: [
        '# ANEXO I – DOCUMENTOS', '.',
        '| ==Insira aqui, no Word ou no Google Docs, uma tabela 2 colunas com as imagens: CNH do condutor da VTR; CNH do condutor do outro veículo; CRLV da viatura; CRLV do outro veículo; escala de serviço; certificado do etilômetro.==',
        '.', '< CNH do condutor da VP {vtr_prefixo} – {condutor_vtr}', '< CNH do condutor do outro veículo – {terceiro_nome}', '< CRLV da VP {vtr_prefixo} – {vtr_modelo}, placa {vtr_placa}', '< CRLV do outro veículo', '< Escala de serviço de {data_fato} – {turno}', '< Certificado de verificação do etilômetro'
      ].join('\n'), orientacao: 'As imagens são inseridas no Word/Google Docs (o site gera as legendas).' },
      anexo2: { titulo: 'Anexo II – Registro fotográfico', arquivo: 'Anexo II - Registro fotografico', texto: [
        '# ANEXO II – REGISTRO FOTOGRÁFICO', '.',
        '| ==Insira as fotos em tabela 2 colunas, com legenda acima de cada uma.==', '.',
        '< VP {vtr_prefixo} – vista traseira (prefixo e placa {vtr_placa})', '< Local do fato – {local_fato}', '< Vista geral do local', '< Dano na viatura – {danos}', '< Veículo do terceiro – vistas lateral, frontal e traseira'
      ].join('\n') },
      anexo3: { titulo: 'Anexo III – REDS', arquivo: 'Anexo III - REDS', texto: ['# ANEXO III – REDS Nº {reds}', '.', '| ==Anexe aqui a impressão do REDS (PDF).=='].join('\n') }
    },
    fases: [{ id: 'rel', titulo: 'Relatório e anexos', passos: [
      { id: 'r01', titulo: 'Reunir os documentos', quem: 'Relator', base: 'MAGEF', oque: 'REDS, FAV, CNH e CRLV (consultas), escala, certificado do etilômetro, fotos do local e dos danos.' },
      { id: 'r02', modelo: 'relatorio', titulo: 'Relatório', quem: 'Relator', base: 'Manual de Elaboração de Documentos', erros: ['Divergência de horário/local com o REDS.', 'Não informar se o condutor da VTR é credenciado.'] },
      { id: 'r03', modelo: 'anexo1', titulo: 'Anexo I – Documentos', quem: 'Relator', base: '—' },
      { id: 'r04', modelo: 'anexo2', titulo: 'Anexo II – Registro fotográfico', quem: 'Relator', base: '—' },
      { id: 'r05', modelo: 'anexo3', titulo: 'Anexo III – REDS', quem: 'Relator', base: '—' }
    ]}],
    barema: ['Dados da VTR (prefixo, placa, modelo, ano, hodômetro) conferem com o CRLV', 'Guarnição e condutor conferem com a escala', 'Condutor credenciado e CNH válida',
      'Etilômetro com certificado INMETRO válido', 'Perícia acionada ou justificativa', 'Danos descritos e fotografados', 'Anexos I, II e III juntados']
  });

  // ======================================================== RECLAMAÇÃO DE ATUAÇÃO POLICIAL
  A.registrar({
    id: 'recl', sigla: 'Reclamação de Atuação Policial', nome: 'Reclamação de Atuação Policial (Ouvidoria)', grupo: 'Ouvidoria', fase: 1, icone: '📣',
    descricao: 'Ficha de Atendimento e Termo de Declarações do reclamante na Seção de Ouvidoria, com a advertência dos arts. 343/344 do CPM e 339/340 do CP.',
    fonte: '', drive: '', legislacao: ['CPM arts. 343 e 344 (denunciação caluniosa e comunicação falsa de crime)', 'CP arts. 339 e 340', 'MAPPA (recebimento de reclamações)'],
    fonte_pt: 12, cab_ref: '', oitivas: true, reds: true,
    campos: [
      { k: 'ficha_n', rot: 'Ficha de Atendimento nº', ph: '001/2026', sec: 'Atendimento' },
      { k: 'secao', rot: 'Seção onde é colhido o termo', ph: 'Seção de Ouvidoria do 34º BPM', sec: 'Atendimento', span: 2 },
      { k: 'data_termo', rot: 'Data do termo', tipo: 'date', obr: true, sec: 'Atendimento', linha: 'Termo' },
      { k: 'hora_ini', rot: 'Início', tipo: 'time', sec: 'Atendimento' },
      { k: 'hora_fim', rot: 'Término', tipo: 'time', sec: 'Atendimento' },
      { k: 'data_fato', rot: 'Data do fato', tipo: 'date', sec: 'Fato', linha: 'Fato' },
      { k: 'hora_fato', rot: 'Hora do fato', tipo: 'time', sec: 'Fato' },
      { k: 'reds', rot: 'REDS', sec: 'Fato' },
      { k: 'local_fato', rot: 'Local dos fatos', sec: 'Fato', span: 3 },
      { k: 'militares', rot: 'Descrição dos militares envolvidos', tipo: 'textarea', sec: 'Fato', span: 3 },
      { k: 'viaturas', rot: 'Viaturas', sec: 'Fato', span: 3 },
      { k: 'outro_orgao', rot: 'Procurou outro órgão?', tipo: 'select', op: ['', 'Não', 'Sim'], sec: 'Fato' },
      { k: 'outro_orgao_qual', rot: 'Qual?', sec: 'Fato', span: 2 },
      { k: 'iml', rot: 'Encaminhado ao IML?', tipo: 'select', op: ['', 'Não', 'Sim'], sec: 'Fato' },
      { k: 'iml_obs', rot: 'Obs. (IML)', sec: 'Fato', span: 2 },
      { k: 'anexos', rot: 'Anexos', sec: 'Fato', span: 3 },
      { k: 'declaracao', rot: 'Relato do reclamante', tipo: 'textarea', sec: 'Declarações', span: 3 }
    ],
    grupos: [
      { k: 'reclamante', rot: 'Reclamante', tipo: 'pessoa', extra: [{ k: 'naturalidade', rot: 'Naturalidade' }, { k: 'escolaridade', rot: 'Escolaridade' }, { k: 'genero', rot: 'Gênero' },
        { k: 'estado_civil', rot: 'Estado civil' }, { k: 'bairro', rot: 'Bairro' }, { k: 'cep', rot: 'CEP' }, { k: 'cidade', rot: 'Cidade' }, { k: 'tel_res', rot: 'Tel. residencial' }, { k: 'tel_com', rot: 'Tel. comercial' },
        { k: 'le', rot: 'Lê?', tipo: 'select', op: ['Sim', 'Não'] }, { k: 'escreve', rot: 'Escreve?', tipo: 'select', op: ['Sim', 'Não'] }] },
      { k: 'encarregado', rot: 'Militar que colhe o termo', tipo: 'militar' }
    ],
    contexto: function (c, e) {
      var r = e.grupos.reclamante || {};
      c.sabe_ler = r.le === 'Não' || r.escreve === 'Não' ? 'não sabendo ler e/ou escrever, assinando a rogo na presença de duas testemunhas' : 'sabendo ler e escrever';
      c.declaracao = c.declaracao || '==descrever o que for relatado, em terceira pessoa==';
      c.encarregado_posto_curto = (e.grupos.encarregado || {}).posto || '';
    },
    modelos: {
      ficha: { titulo: 'Ficha de Atendimento', arquivo: 'Ficha de Atendimento', texto: [
        '# FICHA DE ATENDIMENTO Nº {ficha_n}', '.',
        '< **Nome:** {reclamante_nome}     **CPF:** {reclamante_cpf}',
        '< **RG:** {reclamante_rg}     **Profissão:** {reclamante_profissao}',
        '< **Filiação:** {reclamante_filiacao}',
        '< **Naturalidade:** {reclamante_naturalidade}     **Escolaridade:** {reclamante_escolaridade}     **Gênero:** {reclamante_genero}',
        '< **Idade:** {reclamante_idade}     **Data nasc.:** {reclamante_nascimento}     **Est. civil:** {reclamante_estado_civil}',
        '< **Logradouro:** {reclamante_endereco}', '< **Bairro:** {reclamante_bairro}     **CEP:** {reclamante_cep}',
        '< **Cidade:** {reclamante_cidade}     **Estado:** MG',
        '< **Tel. celular:** {reclamante_telefone}     **Tel. residencial:** {reclamante_tel_res}     **Tel. comercial:** {reclamante_tel_com}',
        '< **Lê:** {reclamante_le}     **Escreve:** {reclamante_escreve}', '.',
        '< **Data do fato:** {data_fato}     **Hora do fato:** {hora_fato}     **REDS:** {reds}',
        '< **Local dos fatos:** {local_fato}',
        '< **Descrição dos militares envolvidos:** {militares}',
        '< **Viaturas:** {viaturas}',
        '< **Procurou outro órgão?** {outro_orgao}{#outro_orgao_qual} – Qual? {outro_orgao_qual}{/outro_orgao_qual}',
        '< **Encaminhado ao IML?** {iml}{#iml_obs} – Obs.: {iml_obs}{/iml_obs}',
        '< **Anexos:** {anexos}'
      ].join('\n'), orientacao: 'Ficha do modelo enviado (Reclamação de Atuação Policial), com o cabeçalho da sua Unidade. Campos sem dado saem como __________ para preenchimento à mão.' },
      termo: { titulo: 'Termo de Declarações', arquivo: 'Termo de Declaracoes', oitiva: true, texto: [
        '# TERMO DE DECLARAÇÕES', '.',
        '> Aos {data_termo_dia_ext} dias do mês de {data_termo_mes} do ano de {data_termo_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, na {secao}, onde eu, {encarregado_nome}, {encarregado_posto_curto} PM, me encontrava, compareceu {reclamante_nome} (reclamante), {sabe_ler}, que “foi advertido(a) de que dar causa à instauração de investigação policial ou administrativa contra alguém, imputando-lhe crime de que o sabe inocente, e que provocar a ação da autoridade, comunicando-lhe a ocorrência de crime que sabe não se ter verificado, constituem, respectivamente, crime de denunciação caluniosa e comunicação falsa de crime (arts. 343 e 344 do CPM ou 339 e 340 do CP).” Perguntado(a) a respeito dos fatos que deram origem ao presente termo, respondeu que: {declaracao}',
        '> Nada mais disse, nem lhe foi perguntado, do que, para constar, lavrei este termo, que, iniciado às {hora_ini}, foi encerrado às {hora_fim} do mesmo dia, e que, depois de lido e achado conforme, é assinado pelo(a) declarante e por mim, {encarregado_nome}, {encarregado_posto_curto} PM, que o digitei.',
        '@ {reclamante_ass} | RECLAMANTE', '@ TESTEMUNHA', '@ TESTEMUNHA', '@ {encarregado_ass} | ENCARREGADO DA AUDIÇÃO'
      ].join('\n'), orientacao: 'Texto fiel ao modelo enviado. Reclamante que não sabe ler/escrever: assinatura a rogo com duas testemunhas.' }
    },
    fases: [{ id: 'at', titulo: 'Atendimento ao reclamante', passos: [
      { id: 'o01', modelo: 'ficha', titulo: 'Ficha de Atendimento', quem: 'Militar da Ouvidoria', base: 'MAPPA' },
      { id: 'o02', modelo: 'termo', titulo: 'Termo de Declarações', quem: 'Militar da Ouvidoria', base: 'CPM arts. 343/344; CP arts. 339/340', erros: ['Omitir a advertência sobre denunciação caluniosa.', 'Deixar de registrar hora de início e término.'] },
      { id: 'o03', titulo: 'Encaminhamento', quem: 'Seção de Ouvidoria', base: 'MAPPA art. 100', oque: 'Encaminhe à autoridade para Levantamento Inicial (LI), RIP ou outra providência. O LI pode ser montado neste site.' }
    ]}],
    barema: ['Qualificação completa do reclamante', 'Advertência dos arts. 343/344 do CPM lida', 'Horas de início e término', 'Assinaturas do reclamante, testemunhas e encarregado']
  });
})();
