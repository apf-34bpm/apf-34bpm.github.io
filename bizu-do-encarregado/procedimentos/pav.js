/* PAV – Procedimento Administrativo de Viaturas (Frota Locada e Frota Orgânica).
   Fontes: MAGEF (Res. 5.142/2021), itens 9.3.3, 9.3.4, 9.4.1 a 9.4.4.6, 9.7; Instrução Conjunta 001/2021-DAL-DTS (arts. 47 a 54);
   Contrato 01/2022 CMI (item 7.9); apresentações DAL 2025; modelos do Bizu do Encarregado. */
(function () {
  'use strict';
  var A = window.APF;

  function modelos(locada) {
    var M = {};
    var REF = 'Portaria nº {portaria}';
    M.depmil = { titulo: 'Termo de depoimento – condutor militar', arquivo: 'Termo de depoimento condutor militar', oitiva: true, original: '15lfUYKzEVG9XNNdcESq0lY1BW6iIK4_J', texto: [
      '# TERMO DE DEPOIMENTO DO CONDUTOR DA VIATURA', '.',
      '< **Referência:** ' + REF + ' – Procedimento Administrativo de Viatura', '< **Local:** {local_oitivas}', '< **Encarregado:** {encarregado_posto_nome}', '.',
      '< **DEPOIMENTO que presta:** {condutor_qualificacao}, habilitado(a) na categoria {cnh_vtr_categoria}, registro nº {cnh_vtr_registro}, válida até {cnh_vtr_validade}.', '.',
      '> INQUIRIDO(A) acerca do acidente envolvendo a viatura prefixo {vtr_prefixo}, placa {vtr_placa}, ocorrido em {data_fato}, por volta das {hora_fato}, em {local_fato}, registrado no REDS nº {reds}, PERGUNTADO: se estava escalado e credenciado para conduzir a viatura; RESPONDEU QUE: ==resposta==. PERGUNTADO: como ocorreram os fatos; RESPONDEU QUE: ==descrever o que for relatado, em terceira pessoa==. PERGUNTADO: se os sinais luminosos e sonoros estavam acionados, qual a velocidade aproximada e as condições da via; RESPONDEU QUE: ==resposta==. PERGUNTADO: se assinou ou deseja assinar Termo de Compromisso de Ressarcimento de Dano; RESPONDEU QUE: ==resposta==.',
      '> Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {condutor_ass} | DEPOENTE', '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n'), orientacao: 'Condutor militar pode ser agendado sem formalidades. Escaneie e anexe as oitivas ao SICOR.' };

    M.notciv = { titulo: 'Notificação de audição – condutor civil', arquivo: 'Notificacao condutor civil', original: '17ggAHkJAhCz13faodeKAcDEa1zZ-1Dxe', texto: [
      '# NOTIFICAÇÃO PARA AUDIÇÃO', '.', '< **Referência:** ' + REF + ' – Procedimento Administrativo de Viatura', '.',
      '| Ao(À) {terceiro_trat}, residente na {terceiro_endereco}.', '.',
      '> Na condição de Encarregado do Procedimento Administrativo instaurado para apurar os danos causados à viatura policial prefixo {vtr_prefixo}, placa {vtr_placa}, em acidente ocorrido em {data_fato}, em {local_fato}, NOTIFICO Vossa Senhoria a comparecer no dia {terceiro_data_oitiva}, às {terceiro_hora_oitiva}, no(a) {local_oitivas}, sito(a) à {endereco_unidade}, a fim de prestar declarações sobre os fatos, munido(a) de documento de identidade, CNH e documento do veículo.',
      '> Em caso de impossibilidade, favor entrar em contato previamente pelo telefone {encarregado_telefone}.',
      '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO', '.', '| Recebi em ____/____/________, às ____h____min.', '@ {terceiro_ass} | NOTIFICADO(A)'
    ].join('\n'), orientacao: 'Recomenda-se notificação formal ao civil, para comprovar a ausência caso não compareça (lavre a certidão de não comparecimento).' };

    M.depciv = { titulo: 'Termo de depoimento – condutor civil', arquivo: 'Termo de depoimento condutor civil', oitiva: true, original: '1pFZiMWzquwgr0oVVyFb6Qo2fFcpl1fQb', texto: [
      '# TERMO DE DECLARAÇÕES DO CONDUTOR DO VEÍCULO PARTICULAR', '.',
      '< **Referência:** ' + REF + ' – Procedimento Administrativo de Viatura', '< **Local:** {local_oitivas}', '< **Encarregado:** {encarregado_posto_nome}', '.',
      '< **DECLARAÇÕES que presta:** {terceiro_qualificacao}{#terceiro_cnh}, CNH nº {terceiro_cnh}{/terceiro_cnh}.', '.',
      '> INQUIRIDO(A) acerca do acidente envolvendo o veículo {veiculo_terceiro} e a viatura policial prefixo {vtr_prefixo}, placa {vtr_placa}, ocorrido em {data_fato}, por volta das {hora_fato}, em {local_fato}, PERGUNTADO: como ocorreram os fatos; RESPONDEU QUE: ==descrever o que for relatado, em terceira pessoa==. PERGUNTADO: se reconhece ter dado causa ao acidente e se tem interesse em ressarcir os danos causados à viatura; RESPONDEU QUE: ==resposta==.',
      '> Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {terceiro_ass} | DECLARANTE', '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n') };

    M.naocomp = { titulo: 'Certidão de não comparecimento', arquivo: 'Certidao de nao comparecimento', original: '1Npv0BzVNYbNmjycaqT6Rl8H2YzI-l8AN', texto: [
      '# CERTIDÃO DE NÃO COMPARECIMENTO', '.',
      '> Certifico, para os devidos fins, que o(a) {terceiro_trat}, devidamente notificado(a) em ____/____/________ para comparecer no dia {terceiro_data_oitiva}, às {terceiro_hora_oitiva}, no(a) {local_oitivas}, a fim de prestar declarações nos autos da ' + REF + ', não compareceu nem apresentou justificativa até a presente data. O referido é verdade e dou fé.',
      '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n') };

    M.deptest = { titulo: 'Termo de depoimento – testemunha', arquivo: 'Termo de depoimento testemunha', por: 'testemunhas', oitiva: true, original: '1u0fdp1WLNxamVVWCaEUy-AM4eTbLTRdf', texto: [
      '# TERMO DE DEPOIMENTO DA {p_ordinal} TESTEMUNHA', '.',
      '< **Referência:** ' + REF + ' – Procedimento Administrativo de Viatura', '< **Local:** {local_oitivas}', '< **Data:** {p_data_oitiva}', '.',
      '< **DEPOIMENTO que presta:** {p_qualificacao}.', '.',
      '> INQUIRIDO(A) acerca do acidente envolvendo a viatura policial prefixo {vtr_prefixo}, placa {vtr_placa}, ocorrido em {data_fato}, por volta das {hora_fato}, em {local_fato}, PERGUNTADO: se presenciou os fatos e como ocorreram; RESPONDEU QUE: ==descrever o que for relatado, em terceira pessoa==.',
      '> Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {p_ass} | DEPOENTE', '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n'), orientacao: 'Testemunhas: pessoas que presenciaram o acidente (inclusive integrantes da guarnição).' };

    M.laudo = { titulo: 'Ofício de solicitação de laudo pericial', arquivo: 'Oficio solicitacao de laudo pericial', original: '1V6EJtyZug9rnDJmvvM7B5Eml4TPHDKL0', texto: [
      '< Ofício nº ____/{data_doc_ano} – PAV/{unidade_sigla}', '-> {fecho}', '.',
      '< **Do:** {encarregado_posto_nome}, Encarregado de PAV', '< **Ao:** Sr(a). Delegado(a) de Polícia – {delegacia}',
      '< **Assunto:** solicitação de laudo pericial', '< **Referência:** REDS nº {reds}', '.',
      '> Na condição de Encarregado do Procedimento Administrativo de Viatura instaurado por meio da ' + REF + ', solicito a Vossa Senhoria a gentileza de remeter a este Encarregado cópia do laudo pericial referente ao acidente de trânsito envolvendo a viatura policial prefixo {vtr_prefixo}, placa {vtr_placa}, ocorrido em {data_fato}, por volta das {hora_fato}, em {local_fato}, registrado no REDS nº {reds}.',
      '> O documento é necessário à instrução do referido procedimento, que tem por finalidade apurar a responsabilidade pelos danos causados ao patrimônio público.',
      '> Respeitosamente,', '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n'), orientacao: 'Sem perícia no local: verifique com o Gestor/Garagista se houve perícia posterior ou indireta (fotos). O laudo NÃO é obrigatório para encerrar: justifique a ausência no relatório (MAGEF 9.4.3.4).' };

    if (!locada) M.avaliacao = { titulo: 'Laudo Técnico de Avaliação de Viatura (perda total)', arquivo: 'Laudo tecnico de avaliacao de viatura', original: '176r2mWvSA0fxo2A6yKOgnUJoyPIUHxR4', texto: [
      '# LAUDO TÉCNICO DE AVALIAÇÃO DE VIATURA', '.',
      '< **Viatura:** prefixo {vtr_prefixo}, placa {vtr_placa}, {vtr_modelo}', '< **Referência:** ' + REF, '.',
      '> Valor de mercado (tabela do IPVA): ==R$ [valor]==. Adaptações operacionais (plotagem, cela, ar-condicionado etc.): ==R$ [valor]==. Valor de referência: ==R$ [soma]==.',
      '> Custo estimado de recuperação: {valor}. Percentual em relação ao valor de referência: ==[x]%==.',
      '> Conclusão: ==caracteriza / não caracteriza== perda total, nos termos do item 9.7.4 do MAGEF (custo de recuperação superior a 40% do valor de mercado).',
      '-> {fecho}', '@ RESPONSÁVEL PELA AVALIAÇÃO (CPARM)'
    ].join('\n'), orientacao: 'Perda total quando a recuperação ultrapassa 40% do valor de mercado (tabela do IPVA + adaptações), MAGEF 9.7.4. Contate a CPARM da Unidade.' };

    M.tavsicor = { titulo: 'Termo de Abertura de Vistas – militar (SICOR)', arquivo: 'Termo de Abertura de Vistas SICOR', original: '1piSuld-t-xXOQBsVaS_VCzyjuj16_RTS', texto: [
      '# TERMO DE ABERTURA DE VISTAS', '.', '< **Referência:** ' + REF + ' – Procedimento Administrativo de Viatura', '.',
      '> Concluídas as diligências, abro vista dos autos ao {condutor_id}, condutor da viatura prefixo {vtr_prefixo}, placa {vtr_placa}, para que, no prazo de 05 (cinco) dias úteis, apresente defesa quanto à possível imputação de responsabilidade pelo ressarcimento dos danos causados à viatura no acidente ocorrido em {data_fato}, em {local_fato}, estimados em {valor} ({valor_ext}), conforme {fonte_valor}.',
      '> A abertura de vista é feita por tramitação do processo ao interessado no SICOR, nos termos dos itens 9.4.4.1 a 9.4.4.6 do MAGEF. O silêncio no prazo será considerado recusa tácita.',
      '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n'), orientacao: 'Militar ou servidor civil da PMMG: abra vista diretamente pelo SICOR, tramitando o processo ao interessado.' };

    M.tavciv = { titulo: 'TAV – condutor civil (terceiro)', arquivo: 'TAV condutor civil terceiro', original: '1QX1Eeiu5OgWBMMPOgR1lT_CcnjnYVF4g', texto: [
      '# TERMO DE ABERTURA DE VISTAS E NOTIFICAÇÃO', '.', '< **Referência:** ' + REF + ' – Procedimento Administrativo de Viatura',
      '< **Notificado(a):** {terceiro_qualificacao}', '< **Anexos:** cópias do REDS nº {reds}, das oitivas, dos laudos e dos orçamentos.', '.',
      '> NOTIFICO Vossa Senhoria de que, concluída a instrução do procedimento administrativo instaurado para apurar os danos causados à viatura policial prefixo {vtr_prefixo}, placa {vtr_placa}, no acidente ocorrido em {data_fato}, por volta das {hora_fato}, em {local_fato}, apurou-se a sua possível responsabilidade pelos danos, no valor de {valor} ({valor_ext}), conforme {fonte_valor}.',
      '> Fica-lhe concedido o prazo de 05 (cinco) dias úteis, a contar do recebimento desta, para apresentar defesa escrita, pessoalmente ou por procurador, ou manifestar interesse no ressarcimento voluntário. A ausência de manifestação no prazo será considerada recusa tácita, e os autos seguirão para as providências de cobrança cabíveis.',
      '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO', '.', '| Recebi 01 (uma) via deste termo e cópias dos documentos em ____/____/________, às ____h____min.', '@ {terceiro_ass} | NOTIFICADO(A)'
    ].join('\n'), orientacao: 'Civil: notifique por escrito, com cópia de REDS, oitivas, laudos e orçamentos. Prazo de 5 dias úteis. A assinatura pode ser digital. Se recusar a assinar, use o Termo de Recusa.' };

    M.recusa = { titulo: 'Termo de recusa', arquivo: 'Termo de recusa', original: '1bmy1bRskOKa4LCKpjWquNfZWPjzBxHM3', texto: [
      '# TERMO DE RECUSA', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, certifico que o(a) {terceiro_trat}, a quem foi apresentado e lido o Termo de Abertura de Vistas referente à ' + REF + ', recusou-se a assiná-lo e a receber sua via, na presença das testemunhas abaixo. Do que, para constar, lavro o presente termo.',
      '-> {fecho}', '@ TESTEMUNHA', '@ TESTEMUNHA', '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n') };

    if (locada) M.email = { titulo: 'E-mail à CS Brasil – ressarcimento por terceiro', arquivo: 'E-mail CS Brasil ressarcimento terceiro', original: '1Ah6G4ge6oxuITJD5G0FtmU3SzP_7ywoC', texto: [
      '< **Assunto:** solicitação de boleto para ressarcimento – viatura {vtr_placa} – ' + REF, '.',
      '| Prezados,',
      '> Na condição de Encarregado do Procedimento Administrativo de Viatura instaurado por meio da ' + REF + ', referente ao sinistro ocorrido em {data_fato} com a viatura locada placa {vtr_placa} (prefixo {vtr_prefixo}), Relatório de Cobrança de Avarias nº {fonte_valor}, informo que o condutor do veículo particular manifestou interesse em ressarcir os danos e solicito a emissão de boleto no valor de {valor}, em nome de:',
      '< Nome: {terceiro_nome}', '< CPF: {terceiro_cpf}', '< Endereço: {terceiro_endereco}', '< Telefone: {terceiro_telefone}', '.',
      '| Atenciosamente,', '| {encarregado_posto_nome}', '| Encarregado – {unidade_sigla}'
    ].join('\n'), orientacao: 'Se o terceiro quiser pagar, solicite o boleto à CS Brasil com os dados do condutor.' };

    M.sobrest = { titulo: 'Pedido de sobrestamento', arquivo: 'Pedido de sobrestamento', original: '1UcqAxPAVOTPio8XbOh3CV9e5i83rQj2F', texto: [
      '< Ofício nº ____/{data_doc_ano} – PAV/{unidade_sigla}', '-> {fecho}', '.',
      '< **Do:** {encarregado_posto_nome}, Encarregado', '< **Ao:** Sr. {autoridade}', '< **Assunto:** sobrestamento de prazo', '< **Referência:** ' + REF, '.',
      '> Solicito a Vossa Senhoria o sobrestamento do prazo do Procedimento Administrativo de Viatura em referência, uma vez que todas as diligências foram realizadas, restando pendente ==o orçamento / o laudo pericial==, solicitado em ==data== ' + (locada ? 'pelo Portal de Serviços (Processo de Avarias – Viaturas Locadas)' : 'ao Gestor de Frota / Seção de Frota da RPM') + '.',
      '@ {encarregado_ass} | ENCARREGADO'
    ].join('\n') };

    M.relatorio = { titulo: 'Relatório final', arquivo: 'Relatorio final PAV', original: '1rNvZ5ZD53BH1bSrYSDcbyW1KGaVffULT', texto: [
      '# RELATÓRIO', '.',
      '< **1. Dados**',
      '> A. Procedimento Administrativo de Viatura (PAV) – ' + REF + '.',
      '> B. Fato: este procedimento teve por finalidade apurar os fatos, quantificar os danos e identificar o responsável pelos danos causados à viatura policial prefixo {vtr_prefixo}, placa {vtr_placa}, {vtr_modelo}' + (locada ? ' (frota locada)' : ' (frota orgânica)') + ', ocorridos em {data_fato}, por volta das {hora_fato}, em {local_fato}, em razão de {tipo_acidente}{#veiculo_terceiro} com o veículo {veiculo_terceiro}{/veiculo_terceiro}.',
      '< **2. Pessoas ouvidas**',
      '< {condutor_posto_nome} (condutor da viatura)', '[[terceiro_nome]]', '< {terceiro_trat} (condutor do veículo particular)', '[[/terceiro_nome]]',
      '[[testemunhas_lista]]', '< {i_posto_nome} (testemunha)', '[[/testemunhas_lista]]',
      '< **3. Documentos anexados**', '| {documentos}',
      '< **4. Incidentes processuais**', '| {incidentes}',
      '< **5. Dos fatos e da análise das provas**',
      '> Do que foi apurado, constata-se que, em {data_fato}, o {condutor_id}, habilitado na categoria {cnh_vtr_categoria} e credenciado para a condução de viaturas, encontrava-se escalado como condutor da viatura prefixo {vtr_prefixo}, conforme escala de serviço anexa.',
      '> {dinamica}',
      '> Os danos à viatura consistiram em {danos}. {#laudo_info}{laudo_info}{/laudo_info}',
      '> O valor para reparo dos danos totalizou {valor} ({valor_ext}), conforme {fonte_valor}.',
      '> {analise_uso_regular}',
      '< **6. Das alegações de defesa**', '> {defesa}',
      '< **7. Conclusão**', '> {conclusao_pav}',
      '< **8. Parecer**', '> {parecer_pav}',
      '-> {fecho}', '@ {encarregado_ass} | ENCARREGADO DO PROCESSO'
    ].join('\n'), orientacao: 'O relatório deve indicar: (1) o valor exato a ressarcir; (2) as circunstâncias e o responsável (Militar, Civil ou Estado); (3) a forma de ressarcimento ou a negativa. Civil: qualificação completa e endereço. Militar: é OBRIGATÓRIO dizer se houve ou não Uso Regular da Viatura (MAGEF 9.3.3 e 9.3.4).' };
    return M;
  }

  function campos(locada) {
    return [
      { k: 'portaria', rot: 'Portaria nº', ph: '000000/2026-PAV/34º BPM', obr: true, sec: 'Instauração' },
      { k: 'data_portaria', rot: 'Data da portaria', tipo: 'date', sec: 'Instauração' },
      { k: 'autoridade', rot: 'Autoridade delegante', ph: 'Ten Cel PM NOME, Comandante do 34º BPM', sec: 'Instauração', span: 2 },
      { k: 'data_recebimento', rot: 'Recebimento pelo encarregado', tipo: 'date', sec: 'Instauração', linha: 'Recebimento' },
      { k: 'reds', rot: 'REDS nº', obr: true, sec: 'Acidente' },
      { k: 'fav', rot: 'FAV nº', sec: 'Acidente' },
      { k: 'data_fato', rot: 'Data do acidente', tipo: 'date', obr: true, sec: 'Acidente', linha: 'Acidente' },
      { k: 'hora_fato', rot: 'Hora', tipo: 'time', sec: 'Acidente' },
      { k: 'local_fato', rot: 'Local', obr: true, sec: 'Acidente', span: 2 },
      { k: 'tipo_acidente', rot: 'Tipo de acidente', ph: 'colisão lateral', sec: 'Acidente' },
      { k: 'vtr_prefixo', rot: 'Prefixo da viatura', obr: true, sec: 'Viatura' },
      { k: 'vtr_placa', rot: 'Placa', obr: true, sec: 'Viatura' },
      { k: 'vtr_modelo', rot: 'Marca/modelo', ph: 'Renault/Duster', sec: 'Viatura' },
      { k: 'cnh_vtr_categoria', rot: 'CNH do condutor – categoria', sec: 'Viatura' },
      { k: 'cnh_vtr_registro', rot: 'CNH – registro nº', sec: 'Viatura' },
      { k: 'cnh_vtr_validade', rot: 'CNH – validade', tipo: 'date', sec: 'Viatura' },
      { k: 'veiculo_terceiro', rot: 'Veículo do terceiro (marca/modelo e placa)', ph: 'Fiat/Palio, placa DEF-0G00', sec: 'Terceiro', span: 2 },
      { k: 'delegacia', rot: 'Delegacia (ofício do laudo)', sec: 'Perícia e valores' },
      { k: 'laudo_info', rot: 'Situação do laudo pericial', tipo: 'textarea', ph: 'O laudo pericial às fls. __ corrobora… / Não houve perícia; a ausência não prejudica a apuração (MAGEF 9.4.3.4).', sec: 'Perícia e valores', span: 3 },
      { k: 'danos', rot: 'Danos na viatura', ph: 'amassamento na porta dianteira direita', obr: true, sec: 'Perícia e valores', span: 2 },
      { k: 'valor', rot: 'Valor dos danos (R$)', tipo: 'reais', ph: '4.251,27', sec: 'Perícia e valores' },
      { k: 'fonte_valor', rot: locada ? 'Relatório de Cobrança de Avarias (CS Brasil) nº' : 'Fonte do valor (3 orçamentos / certidão de satisfatoriedade)', sec: 'Perícia e valores', span: 2 },
      { k: 'dinamica', rot: 'Dinâmica do acidente (conforme REDS e oitivas)', tipo: 'textarea', obr: true, sec: 'Relatório', span: 3 },
      { k: 'documentos', rot: 'Documentos anexados', tipo: 'textarea', ph: 'REDS; FAV; fotografias; CNH e CRLV; escala; etilômetro; termo de compromisso; ' + (locada ? 'relatório CS Brasil' : '3 orçamentos') + '; parecer do gestor de frota; laudo', sec: 'Relatório', span: 3 },
      { k: 'incidentes', rot: 'Incidentes processuais', ph: 'Não houve. / Sobrestado aguardando…', sec: 'Relatório', span: 3 },
      { k: 'responsavel', rot: 'Responsável pelos danos', tipo: 'select', op: ['', 'Civil (terceiro)', 'Militar (condutor)', 'Estado (uso regular, sem terceiro responsável)'], obr: true, sec: 'Relatório' },
      { k: 'uso_regular', rot: 'Uso regular da viatura (MAGEF 9.3.4)?', tipo: 'select', op: ['', 'sim', 'não'], obr: true, sec: 'Relatório' },
      { k: 'defesa', rot: 'Alegações de defesa / manifestação do imputado', tipo: 'textarea', sec: 'Relatório', span: 3 },
      { k: 'forma_ressarcimento', rot: 'Forma de ressarcimento', ph: 'boleto CS Brasil / desconto em folha / GRE', sec: 'Relatório', span: 2 },
      { k: 'prorrogado', rot: 'Prazo prorrogado?', tipo: 'select', op: ['', 'sim'], sec: 'Prazos' },
      { k: 'dias_sobrestado', rot: 'Dias sobrestados (soma)', tipo: 'number', sec: 'Prazos' },
      { k: 'data_tav', rot: 'Data da abertura de vistas', tipo: 'date', sec: 'Prazos', linha: 'Vistas' },
      { k: 'local_oitivas', rot: 'Local das oitivas', ph: 'Sala do NJD do 34º BPM', sec: 'Instauração', span: 2 }
    ];
  }
  function contexto(c, e) {
    var d = e.dados;
    var reg = d.uso_regular === 'sim', resp = d.responsavel || '';
    c.analise_uso_regular = d.uso_regular ? (reg
      ? 'O condutor da viatura utilizou-a conforme prevê o item 9.3.4 do MAGEF (Res. nº 5.142/2021), estando devidamente habilitado e credenciado, escalado em atividade policial e em atuação responsável, sem ter concorrido com culpa ou dolo para o evento, o que caracteriza o uso regular da viatura.'
      : 'A conduta do condutor da viatura não se amolda ao uso regular previsto no item 9.3.4 do MAGEF, uma vez que ==fundamentar (imprudência, negligência, imperícia ou dolo, nos termos do item 9.3.3)==.') : '==Fundamentar se houve ou não uso regular da viatura (MAGEF 9.3.3 e 9.3.4).==';
    c.defesa = c.defesa || '==Registre a manifestação do imputado ou que o prazo de 5 dias úteis transcorreu sem manifestação, o que configura recusa tácita (MAGEF).==';
    c.incidentes = c.incidentes || 'Não houve incidentes processuais.';
    c.documentos = c.documentos || '==relacionar os documentos juntados==';
    var t = c.terceiro_trat ? c.terceiro_trat + (c.terceiro_cpf ? ', CPF nº ' + c.terceiro_cpf : '') + (c.terceiro_endereco ? ', residente na ' + c.terceiro_endereco : '') : '==terceiro==';
    if (/^Civil/.test(resp)) {
      c.conclusao_pav = 'Da apuração, conclui-se que não restou evidenciado excesso culposo ou doloso na atuação do condutor da viatura e que os danos causados à viatura prefixo ' + (c.vtr_prefixo || '__') + ' foram ocasionados pelo(a) ' + (c.terceiro_trat || '==terceiro==') + ', condutor(a) do veículo ' + (c.veiculo_terceiro || '==veículo==') + ', que ==descrever a infração/conduta que deu causa ao acidente==.';
      c.parecer_pav = 'A responsabilidade pelo ressarcimento dos danos causados à viatura, no valor de ' + (c.valor || '==valor==') + (c.valor_ext ? ' (' + c.valor_ext + ')' : '') + ', deverá recair sobre ' + t + (c.forma_ressarcimento ? ', mediante ' + c.forma_ressarcimento : '') + '.';
    } else if (/^Militar/.test(resp)) {
      c.conclusao_pav = 'Da apuração, conclui-se que o ' + (c.condutor_posto_nome || '==condutor==') + ' deu causa aos danos causados à viatura, não estando sua conduta amparada pelo uso regular da viatura (MAGEF 9.3.4), pelas razões expostas.';
      c.parecer_pav = 'A responsabilidade pelo ressarcimento dos danos, no valor de ' + (c.valor || '==valor==') + (c.valor_ext ? ' (' + c.valor_ext + ')' : '') + ', deverá recair sobre o ' + (c.condutor_id || '==condutor==') + (c.forma_ressarcimento ? ', mediante ' + c.forma_ressarcimento : '') + ', observados os itens 9.7.1 a 9.7.3 do MAGEF.';
    } else if (/^Estado/.test(resp)) {
      c.conclusao_pav = 'Da apuração, conclui-se que o condutor da viatura agiu em uso regular (MAGEF 9.3.4) e que não há terceiro identificado a quem imputar os danos.';
      c.parecer_pav = 'Os danos, no valor de ' + (c.valor || '==valor==') + ', deverão ser suportados pelo Estado, sem imputação de responsabilidade ao condutor.';
    } else { c.conclusao_pav = '==Conclusão: responsável (Militar, Civil ou Estado) e fundamentos.=='; c.parecer_pav = '==Valor, responsável e forma de ressarcimento.=='; }
    c.dinamica = c.dinamica || '==Descrever a dinâmica do acidente conforme REDS, laudo e oitivas.==';
    if (!c.autoridade && c.cmt_posto_nome) c.autoridade = c.cmt_posto_nome;
  }
  var GRUPOS = [
    { k: 'encarregado', rot: 'Encarregado', tipo: 'militar', extra: [{ k: 'telefone', rot: 'Telefone de contato' }] },
    { k: 'condutor', rot: 'Condutor da viatura', tipo: 'militar' },
    { k: 'terceiro', rot: 'Condutor do veículo particular (se houver)', tipo: 'pessoa', extra: [{ k: 'cnh', rot: 'CNH nº' }, { k: 'data_oitiva', rot: 'Data da oitiva', tipo: 'date' }, { k: 'hora_oitiva', rot: 'Hora', tipo: 'time' }] },
    { k: 'testemunhas', rot: 'Testemunha', lista: true, min: 0, tipo: 'pessoa', extra: [{ k: 'data_oitiva', rot: 'Data da oitiva', tipo: 'date' }] }
  ];
  function fases(locada) {
    return [
      { id: 'inst', titulo: 'Instauração e referências', passos: [
        { id: 'v01', titulo: 'Leitura prévia', quem: 'Encarregado', base: 'MAGEF (Res. 5.142/21) itens 9.4.1 a 9.4.3.6' + (locada ? '; Contrato 01/2022 CMI item 7.9; IC 001/2021-DAL-DTS arts. 47 a 54' : ''), oque: 'Leia as referências antes de iniciar a instrução.' },
        { id: 'v02', titulo: 'Conferir documentos da instauração', quem: 'Encarregado', base: 'MAGEF', oque: 'REDS; levantamento fotográfico; Relatório Circunstanciado do Oficial de Serviço; Termo de Compromisso de Ressarcimento (se houver); CNH e escala (ou CAD) do condutor; Parecer do Gestor da Frota.' }
      ]},
      { id: 'instr', titulo: 'Fase instrutória (oitivas)', passos: [
        { id: 'v03', modelo: 'depmil', titulo: 'Termo de depoimento – condutor militar', quem: 'Encarregado', base: 'MAGEF 9.4' },
        { id: 'v04', modelo: 'notciv', titulo: 'Notificação de audição – condutor civil', quem: 'Encarregado', base: 'MAGEF', opcional: true },
        { id: 'v05', modelo: 'depciv', titulo: 'Termo de declarações – condutor civil', quem: 'Encarregado', base: 'MAGEF', opcional: true },
        { id: 'v06', modelo: 'naocomp', titulo: 'Certidão de não comparecimento (civil)', quem: 'Encarregado', base: 'MAGEF', opcional: true },
        { id: 'v07', modelo: 'deptest', titulo: 'Termo de depoimento – testemunha', quem: 'Encarregado', base: 'MAGEF' }
      ]},
      { id: 'pericia', titulo: 'Perícia e ' + (locada ? 'orçamento (CS Brasil)' : 'orçamentos'), passos: [
        { id: 'v08', modelo: 'laudo', titulo: 'Ofício de solicitação de laudo pericial', quem: 'Encarregado', base: 'MAGEF 9.4.3.4', opcional: true },
        locada ? { id: 'v09', titulo: 'Processo de Avarias (CS Brasil)', quem: 'Encarregado', base: 'Portal de Serviços – IntranetPM', oque: 'Se o orçamento não está no SICOR, solicite pelo Portal de Serviços: "Processo de Avarias – Viaturas Locadas". Pedido por e-mail à CS Brasil não é mais o meio.' }
          : { id: 'v09', titulo: '3 orçamentos / certidão de satisfatoriedade', quem: 'Encarregado / Gestor de Frota', base: 'MAGEF 9.7', oque: 'Junte 3 orçamentos (de preferência: 1 do compromitente, 1 da PMMG via CMI/Ticket Log, 1 de oficina com capacidade técnica). Viatura já reparada: certidão de satisfatoriedade.' },
        !locada ? { id: 'v10', modelo: 'avaliacao', titulo: 'Laudo Técnico de Avaliação (perda total)', quem: 'CPARM', base: 'MAGEF 9.7.4', opcional: true } : null,
        { id: 'v11', modelo: 'sobrest', titulo: 'Pedido de sobrestamento', quem: 'Encarregado', base: 'MAGEF', opcional: true }
      ].filter(Boolean)},
      { id: 'vista', titulo: 'Abertura de vista ao imputado', passos: [
        { id: 'v12', modelo: 'tavsicor', titulo: 'Abertura de vistas – militar (SICOR)', quem: 'Encarregado', base: 'MAGEF 9.4.4.1 a 9.4.4.6', opcional: true },
        { id: 'v13', modelo: 'tavciv', titulo: 'TAV – condutor civil (terceiro)', quem: 'Encarregado', base: 'MAGEF 9.4.4', opcional: true, prazo: true },
        { id: 'v14', modelo: 'recusa', titulo: 'Termo de recusa', quem: 'Encarregado', base: 'MAGEF', opcional: true },
        locada ? { id: 'v15', modelo: 'email', titulo: 'E-mail à CS Brasil – boleto para o terceiro', quem: 'Encarregado', base: 'Contrato CMI', opcional: true } : null
      ].filter(Boolean)},
      { id: 'final', titulo: 'Relatório final e encerramento no SICOR', passos: [
        { id: 'v16', modelo: 'relatorio', titulo: 'Relatório final', quem: 'Encarregado', base: 'MAGEF 9.3.3, 9.3.4 e 9.4', erros: ['Não indicar o valor exato.', 'Militar condutor: não fundamentar o (não) uso regular da viatura.', 'Civil responsável sem qualificação completa e endereço.'] },
        { id: 'v17', titulo: 'Encerrar a apuração no SICOR', quem: 'Encarregado', base: 'Orientações de encerramento do PAV no SICOR', oque: 'Redija o relatório no SICOR ou anexe o PDF assinado digitalmente e encerre a apuração.' }
      ]}
    ];
  }
  [true, false].forEach(function (locada) {
    A.registrar({
      id: locada ? 'pavl' : 'pavo', sigla: locada ? 'PAV – Locada' : 'PAV – Orgânica', nome: 'Procedimento Administrativo de Viaturas – Frota ' + (locada ? 'Locada' : 'Orgânica'),
      grupo: 'Viaturas', fase: 1, icone: '🚓',
      descricao: 'Apura danos em viatura ' + (locada ? 'locada (CS Brasil/CMI)' : 'da frota própria') + ', quantifica o prejuízo e define o responsável pelo ressarcimento.',
      fonte: 'https://www.bizudoencarregado.com.br/pav-procedimento-administrativo-de-viaturas/pav-frota-' + (locada ? 'locada' : 'org%C3%A2nica'),
      drive: locada ? 'https://drive.google.com/drive/folders/1vi0dEiwf5xAKGJ2QFtp7tLaKK6zNkbgX' : 'https://drive.google.com/drive/folders/13MuXJ19tSeudDpnfKXs3-VBVqexXxPqh',
      legislacao: ['MAGEF – Res. nº 5.142/2021, itens 9.3.3, 9.3.4, 9.4.1 a 9.4.4.6 e 9.7'].concat(locada ? ['Contrato 01/2022 CMI, item 7.9', 'Instrução Conjunta 001/2021-DAL-DTS, arts. 47 a 54'] : ['MAGEF item 9.7.4 (perda total: recuperação > 40% do valor de mercado)']),
      fonte_pt: 12, cab_ref: '', campos: campos(locada), grupos: GRUPOS, contexto: contexto, oitivas: true, reds: true,
      prazos: [{ rot: 'Defesa do imputado (5 dias úteis da abertura de vistas)', de: 'data_tav', dias: 5, uteis: true }],
      modelos: modelos(locada), fases: fases(locada),
      barema: ['REDS, fotos, relatório do oficial de serviço e parecer do gestor nos autos', 'Oitivas escaneadas e anexadas ao SICOR', 'Laudo juntado ou ausência justificada (9.4.3.4)',
        locada ? 'Orçamento da CS Brasil (Processo de Avarias) juntado' : '3 orçamentos ou certidão de satisfatoriedade juntados', 'Vista ao imputado com prazo de 5 dias úteis',
        'Relatório com valor exato, responsável e forma de ressarcimento', 'Uso regular da viatura fundamentado (se condutor militar)', 'Apuração encerrada no SICOR']
    });
  });
})();
