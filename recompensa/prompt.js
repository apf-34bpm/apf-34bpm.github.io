/* PROPOSTA DE RECOMPENSA – 34º BPM · prompt da IA
   Desenvolvido por Arêdes, Asp 26.
   Base normativa: Lei 14.310/2002 (CEDM), Decreto 42.843/2002 (concessão de recompensas e CEDMU)
   e MAPPA (Resolução Conjunta 4.220/2012), Capítulo XIII – Da concessão de recompensas, com a
   "Tabela de referência para a concessão de recompensas" e os modelos referenciais 87 a 92.
   Confira sempre a norma vigente: a IA ajuda a analisar, a decisão é da autoridade competente. */
(function () {
  'use strict';

  /* Quesitos da Tabela de referência do MAPPA (modelo 88). obrig = requisito obrigatório (*). */
  var Q = {
    elogio_op: { nome: 'Elogio individual – atuação operacional', regra: 'no mínimo 5 das 6 situações, incluindo as obrigatórias (*)', min: 5, itens: [
      ['eo_voluntaria', 'Ação consciente e voluntária'],
      ['eo_risco', 'Risco à vida ou à integridade física'],
      ['eo_audacia', 'Transcendência da ação em audácia e coragem, com obtenção de pleno sucesso'],
      ['eo_inteligencia', 'Inteligência e perspicácia no planejamento e na ação'],
      ['eo_sem_negativa', 'Inexistência de conduta negativa ou ilícita', 1],
      ['eo_repercussao', 'Repercussão positiva da ação na comunidade do local do fato (divulgação na imprensa escrita, falada ou televisada)', 1]] },
    elogio_adm: { nome: 'Elogio individual – atuação administrativa', regra: 'todas as situações', min: 4, itens: [
      ['ea_inovacao', 'Inovação, com extremo grau de dificuldade e complexidade, dedicação além do normal e pleno sucesso', 1],
      ['ea_criacao', 'Criação, com extremo grau de dificuldade e complexidade, dedicação além do normal e pleno sucesso', 1],
      ['ea_execucao', 'Execução, com extremo grau de dificuldade e complexidade, dedicação além do normal e pleno sucesso', 1],
      ['ea_alem_unidade', 'Atuação destacada com efeitos positivos e reflexos além da Unidade', 1]] },
    nota_op: { nome: 'Nota meritória – atuação operacional', regra: 'todos os requisitos, comprovados', min: 4, itens: [
      ['no_destacada', 'Destacada atuação profissional', 1],
      ['no_beneficio', 'Relevante benefício para a comunidade', 1],
      ['no_sem_negativa', 'Inexistência de conduta negativa ou ilícita', 1],
      ['no_repercussao', 'Repercussão positiva interna ou externa da atuação profissional', 1]] },
    nota_adm: { nome: 'Nota meritória – atuação administrativa', regra: 'todos os requisitos, comprovados', min: 4, itens: [
      ['na_destacada', 'Destacada atuação administrativa', 1],
      ['na_beneficio', 'Relevantes benefícios para a Unidade', 1],
      ['na_sem_negativa', 'Inexistência de conduta negativa ou ilícita', 1],
      ['na_repercussao', 'Repercussão positiva interna ou externa da atuação profissional', 1]] },
    dispensa: { nome: 'Dispensa do serviço', regra: 'no mínimo 1 dos requisitos', min: 1, itens: [
      ['ds_reiteradas', 'Reiteradas ações destacadas no âmbito operacional ou administrativo (mínimo 3 situações distintas)'],
      ['ds_ocorrencia', 'Atuação em ocorrência que não chegou a se enquadrar nas condições do elogio ou da nota meritória'],
      ['ds_alem_jornada', 'Atividade que exigiu dedicação além da jornada normal, com repercussão positiva interna ou externa']] },
    mee: { nome: 'Menção elogiosa escrita', regra: 'a situação descrita', min: 1, itens: [
      ['me_escrita', 'Ação ou atuação merecedora de registro, por se destacar entre as demais ocorrências ou atividades']] },
    mev: { nome: 'Menção elogiosa verbal', regra: 'a situação descrita', min: 1, itens: [
      ['me_verbal', 'Ação ou atuação merecedora de destaque, por se diferenciar das demais ocorrências ou atividades']] }
  };

  var CAMINHO = {
    elogio: 'Elogio individual: o chefe direto indica; a autoridade instaura Procedimento de Recompensa (PR) para apurar sumariamente o fato (art. 10 do Dec. 42.843/02) e ouve o CEDMU antes de decidir. Se a ação reunir requisitos de promoção por ato de bravura, o fato vai à comissão de promoção (art. 7º, parágrafo único).',
    nota: 'Nota meritória: o chefe direto indica e a autoridade encaminha ao CEDMU para parecer antes de conceder (arts. 17 a 19 do Dec. 42.843/02).',
    dispensa: 'Dispensa do serviço: o chefe direto descreve as razões em relatório e a autoridade ouve o CEDMU antes de conceder (art. 21). Formalizada por escrito e publicada; dias de 24 horas. Comandante de Unidade concede até 10 dias; Comandante de Cia ou Pelotão destacados, até 3 dias.',
    mee: 'Menção elogiosa escrita: decidida pelo Comandante da Unidade, sem parecer do CEDMU, e publicada em Boletim Interno.',
    mev: 'Menção elogiosa verbal: concedida pelo comandante, sem parecer do CEDMU, de preferência no início das atividades ou em chamada, na presença da tropa e o mais próximo possível do fato.'
  };

  var BASE = [
    'BASE NORMATIVA (use só esta base; não invente artigos):',
    '- Lei Estadual 14.310/2002 (CEDM): define as recompensas e o CEDMU.',
    '- Decreto Estadual 42.843/2002: princípios da concessão (proporcionalidade, individualidade, oportunidade, merecimento e justiça; a concessão é precedida de análise acurada da situação, evitando concessões coletivas e benefícios a quem não os mereça).',
    '  Recompensas por ordem decrescente: I elogio; II comendas; III nota meritória; IV dispensa do serviço; V cancelamento de punições; VI menção elogiosa escrita; VII menção elogiosa verbal (art. 5º).',
    '  Elogio: maior recompensa, preferencialmente individual (art. 6º); condições operacionais (art. 7º) e administrativas (art. 8º); indicação pelo chefe direto, PR e parecer do CEDMU (arts. 9º a 11); divergência decidida pela autoridade superior (art. 12). Ato de bravura: art. 7º, parágrafo único.',
    '  Nota meritória: destacada atuação com relevantes benefícios para a comunidade (atividade-fim) ou para a Unidade (atividade administrativa), preferencialmente individual (arts. 17 a 19).',
    '  Dispensa do serviço: arts. 20 a 24 (relatório do chefe direto, CEDMU, documento escrito, dias de 24 horas, não se concede a discente em período letivo nem durante manobras; fora da sede segue as regras de férias). Competência: art. 35.',
    '  Menção elogiosa escrita: arts. 26 a 30 (Cmt da Unidade, sem CEDMU, publicada em BI). Menção elogiosa verbal: arts. 31 a 34.',
    '  CEDMU: assessora o Comandante em recompensas e emite parecer motivado (art. 37); prazo de 5 dias úteis para propostas de recompensa (art. 42).',
    '- MAPPA (Resolução Conjunta 4.220/2012), Capítulo XIII – Da concessão de recompensas: Tabela de referência e modelos referenciais (proposta, despacho, PR, relatório e solução). Uma ação meritória comporta apenas um tipo de recompensa.'
  ].join('\n');

  function tabelaTexto() {
    return Object.keys(Q).map(function (k) {
      var g = Q[k];
      return '[' + k + '] ' + g.nome + ' – exige ' + g.regra + ':\n' + g.itens.map(function (it) { return '   ' + it[0] + ': ' + it[1] + (it[2] ? ' (*)' : ''); }).join('\n');
    }).join('\n');
  }

  /* Monta o pedido completo. d = { tipo, data, hora, local, reds, unidade, fato, documento, militares:[{num,grad,nome,unidade,atuacao,servico,negativa}] } */
  function montar(d) {
    var mil = (d.militares || []).map(function (m, i) {
      return 'MILITAR ' + (i + 1) + ' (id ' + i + '): ' + [m.num && ('nº ' + m.num), m.grad, m.nome, m.unidade].filter(Boolean).join(', ') +
        '\n  Situação: ' + (m.servico || 'não informado') +
        (m.negativa ? '\n  Observação do proponente sobre conduta: ' + m.negativa : '') +
        '\n  Atuação individual informada: ' + (m.atuacao || '(não informada)');
    }).join('\n\n');
    return [
      'Você é o assessor de Justiça e Disciplina do 34º Batalhão de Polícia Militar de Minas Gerais (PMMG), experiente em propostas de recompensa e em pareceres do CEDMU. Sua tarefa é ajudar o chefe direto a decidir QUAL recompensa é cabível para CADA militar e a redigir a proposta no padrão do MAPPA.',
      '',
      BASE,
      '',
      'TABELA DE REFERÊNCIA DO MAPPA (quesitos; (*) = obrigatório):',
      tabelaTexto(),
      '',
      'COMO ANALISAR:',
      '1. Trabalhe militar por militar (princípio da individualidade). Cada um só recebe o que a SUA atuação comprova. Quem só deu apoio não recebe o mesmo que quem protagonizou a ação.',
      '2. Para cada quesito da tabela que se aplica ao tipo de atividade (' + (d.tipo === 'administrativa' ? 'ADMINISTRATIVA' : 'OPERACIONAL') + '), marque "sim" (há fato concreto no texto que o comprova), "nao" (o texto mostra que não ocorreu) ou "falta" (pode ter ocorrido, mas o texto não comprova). Justifique cada marcação em uma frase, citando o fato. Nunca marque "sim" por suposição. As justificativas vão para a proposta: cada uma com um fato próprio e a prova (REDS, laudo, matéria), sem repetir a mesma frase em quesitos diferentes. Repercussão só é "sim" se houver prova informada; sem prova, "falta". O local do fato é o que consta no documento: não confunda com o endereço da Unidade ou de encaminhamento.',
      '3. Escolha a MAIOR recompensa cujos requisitos estejam cumpridos, na ordem: elogio > nota meritória > dispensa do serviço > menção elogiosa escrita > menção elogiosa verbal. Não proponha comendas nem cancelamento de punições (têm rito próprio). Se nenhuma couber, diga "nenhuma".',
      '4. Indique também a recompensa que passaria a caber se o proponente juntar o que falta (ex.: matéria de imprensa para a repercussão, REDS, depoimento, escala), e o que juntar.',
      '5. Aponte riscos: concessão coletiva sem individualização, conduta negativa ou ilícita na ocorrência (uso de força sem registro, lesão, apreensão sem formalidade), atuação que é mero cumprimento do dever, fato antigo (princípio da oportunidade), indício de ato de bravura (levar à comissão de promoção – PAB), militar de folga.',
      '6. Escreva em português do Brasil, linguagem técnica, sóbria e impessoal da PMMG, terceira pessoa, sem adjetivos exagerados e sem gírias. Datas no formato dd/mm/aaaa e horas no formato 00h00min. Use "policial militar", "guarnição", "autor", "vítima". Não invente nomes, números, horários, locais ou fatos: o que não estiver no texto fica como [completar].',
      '7. Não inclua CPF, RG, endereço residencial nem nome de vítima menor de idade.',
      '',
      'DADOS DA OCORRÊNCIA:',
      'Tipo de atividade: ' + (d.tipo || 'operacional'),
      'Data: ' + (d.data || '[completar]') + '   Hora: ' + (d.hora || '[completar]'),
      'Local: ' + (d.local || '[completar]'),
      'REDS/documento: ' + (d.reds || '[completar]'),
      'Unidade: ' + (d.unidade || '34º BPM'),
      'Relato do proponente: ' + (d.fato || '(não informado)'),
      d.documento ? '\nTEXTO DO DOCUMENTO ANEXADO (REDS, BOS, relatório):\n"""\n' + String(d.documento).slice(0, 30000) + '\n"""' : '',
      '',
      'MILITARES INDICADOS:',
      mil || '(nenhum militar informado: extraia do documento os policiais militares que atuaram, sem inventar dados)',
      '',
      'RESPONDA SOMENTE com um JSON válido, sem texto antes ou depois e sem cercas de código, neste formato:',
      '{',
      '  "sintese": "descrição sucinta do ocorrido para o item 1 da proposta: circunstâncias, origem, dia, hora e local (4 a 8 linhas)",',
      '  "militares": [',
      '    {',
      '      "id": 0,',
      '      "num": "", "grad": "", "nome": "", "unidade": "",',
      '      "atuacao": "conduta individualizada do militar para o item 2 da proposta (3 a 6 linhas, terceira pessoa)",',
      '      "quesitos": { "eo_voluntaria": ["sim|nao|falta", "justificativa curta"], "...": ["...", "..."] },',
      '      "recompensa": "elogio|nota|dispensa|mee|mev|nenhuma",',
      '      "dias_dispensa": 0,',
      '      "fundamento": "artigos do Decreto 42.843/02 e item da tabela do MAPPA que amparam",',
      '      "por_que": "2 a 4 linhas explicando a escolha e por que a recompensa acima não cabe",',
      '      "se_juntar": "recompensa que caberia se juntar documentos e quais (ou vazio)"',
      '    }',
      '  ],',
      '  "alertas": ["riscos e cuidados (ver item 5)"],',
      '  "anexos": ["documentos que devem acompanhar a proposta"],',
      '  "bravura": false,',
      '  "faltando": ["informações que o proponente precisa completar"]',
      '}',
      'Inclua em "quesitos" apenas os quesitos dos grupos da atividade ' + (d.tipo === 'administrativa' ? 'administrativa (elogio_adm, nota_adm)' : 'operacional (elogio_op, nota_op)') + ', mais dispensa, mee e mev.'
    ].join('\n');
  }

  function cabecalhoFato(d) {
    return [
      'Tipo de atividade: ' + (d.tipo || 'operacional'),
      'Data: ' + (d.data || '[completar]') + '   Hora: ' + (d.hora || '[completar]'),
      'Local: ' + (d.local || '[completar]'),
      'REDS/documento: ' + (d.reds || '[completar]'),
      'Relato do proponente: ' + (d.fato || '(não informado)'),
      d.documento ? '\nTEXTO DO DOCUMENTO ANEXADO (REDS, BOS, relatório):\n"""\n' + String(d.documento).slice(0, 30000) + '\n"""' : ''
    ].join('\n');
  }

  /* 1) Lê o REDS e descreve a atuação de cada policial militar. */
  function montarExtracao(d) {
    return [
      'Você é o assessor de Justiça e Disciplina do 34º BPM da PMMG. Leia o REDS (ou BOS/relatório) e o relato abaixo e identifique TODOS os policiais militares que atuaram na ocorrência.',
      'Para cada um, descreva a atuação individual em 3 a 6 linhas, em terceira pessoa, na linguagem técnica e sóbria da PMMG, destacando o que ele fez de concreto: iniciativa, risco enfrentado, decisões, resultado (prisão, apreensão, resgate, socorro), e o papel na guarnição (comandante, motorista, patrulheiro, apoio).',
      'Regras: use só o que está no documento e no relato; não invente nomes, números de polícia, postos, horários nem fatos. Quando o documento não disser o que um militar fez individualmente, escreva o que consta e acrescente "[detalhar a participação individual]". Datas dd/mm/aaaa, horas 00h00min. Não inclua CPF, RG, endereço residencial nem nome de vítima menor de idade.',
      '',
      cabecalhoFato(d),
      '',
      'RESPONDA SOMENTE com um JSON válido, sem texto antes ou depois e sem cercas de código:',
      '{ "data": "dd/mm/aaaa ou vazio", "hora": "hh:mm ou vazio", "local": "bairro, cidade", "reds": "número do REDS ou vazio",',
      '  "tipo": "operacional|administrativa",',
      '  "sintese": "descrição sucinta do ocorrido: circunstâncias, origem, dia, hora e local (4 a 8 linhas)",',
      '  "militares": [ { "num": "", "grad": "posto/graduação abreviado como Sd PM, Cb PM, 3º Sgt PM, 2º Ten PM", "nome": "", "unidade": "", "servico": "em serviço|de folga", "atuacao": "" } ] }'
    ].join('\n');
  }

  /* 2) Reescreve a atuação de cada militar para demonstrar os requisitos da recompensa escolhida, sem inventar fatos. */
  function montarAdequacao(d, tipo) {
    var G = tipo === 'administrativa' ? { elogio: 'elogio_adm', nota: 'nota_adm' } : { elogio: 'elogio_op', nota: 'nota_op' };
    G.dispensa = 'dispensa'; G.mee = 'mee'; G.mev = 'mev';
    var NOM = { elogio: 'ELOGIO INDIVIDUAL', nota: 'NOTA MERITÓRIA', dispensa: 'DISPENSA DO SERVIÇO', mee: 'MENÇÃO ELOGIOSA ESCRITA', mev: 'MENÇÃO ELOGIOSA VERBAL' };
    var mil = (d.militares || []).map(function (m, i) {
      var g = Q[G[m.alvo]];
      return 'MILITAR ' + (i + 1) + ' (id ' + i + '): ' + [m.num && ('nº ' + m.num), m.grad, m.nome, m.unidade].filter(Boolean).join(', ') +
        '\n  Recompensa pretendida: ' + NOM[m.alvo] + ' (grupo ' + G[m.alvo] + ', exige ' + g.regra + ')' +
        '\n  Quesitos a demonstrar:\n' + g.itens.map(function (it) { return '    ' + it[0] + ': ' + it[1] + (it[2] ? ' (*)' : ''); }).join('\n') +
        '\n  Atuação informada: ' + (m.atuacao || '(não informada)');
    }).join('\n\n');
    return [
      'Você é o assessor de Justiça e Disciplina do 34º BPM da PMMG e redige propostas de recompensa que passam no CEDMU.',
      'O chefe direto já escolheu a recompensa pretendida para cada militar. Reescreva a atuação individual de cada um para que a redação DEMONSTRE, quesito por quesito, os requisitos da recompensa escolhida, conforme a Tabela de referência do MAPPA e o Decreto 42.843/2002.',
      '',
      BASE,
      '',
      'COMO REDIGIR:',
      '1. Use SOMENTE fatos que constam no documento, no relato ou na atuação informada. Você pode organizar, dar ênfase técnica e explicitar a ligação entre o fato e o quesito (ex.: "agiu por iniciativa própria, de forma consciente e voluntária, ao..."), mas NUNCA acrescente fato, risco, resultado, repercussão ou circunstância que não esteja nos textos. Proposta com fato inventado expõe o proponente a responsabilização.',
      '2. Para cada quesito exigido: marque "sim" se há fato que o sustenta (e cite o fato) ou "falta" se não há. Quando faltar, NÃO escreva como se existisse: inclua na lista "pendencias" o que o proponente precisa comprovar ou juntar (ex.: matéria da imprensa, depoimento da vítima, escala comprovando a jornada estendida, relatório de outras 2 ações destacadas).',
      '3. Se um quesito obrigatório (*) não puder ser sustentado, diga em "viavel": false e indique em "alternativa" a recompensa que os fatos sustentam.',
      '4. Texto em 5 a 10 linhas por militar, terceira pessoa, linguagem técnica, sóbria e impessoal da PMMG, sem adjetivos exagerados. Datas dd/mm/aaaa, horas 00h00min. Sem CPF, RG, endereço residencial ou nome de vítima menor.',
      '',
      'DADOS DA OCORRÊNCIA:',
      cabecalhoFato(d),
      '',
      'MILITARES E RECOMPENSA PRETENDIDA:',
      mil,
      '',
      'RESPONDA SOMENTE com um JSON válido, sem texto antes ou depois e sem cercas de código:',
      '{ "sintese": "descrição sucinta do ocorrido, ressaltando os elementos que sustentam as recompensas pretendidas, sem inventar",',
      '  "militares": [ { "id": 0, "atuacao": "texto reescrito", "quesitos": { "codigo_do_quesito": ["sim|falta", "fato que sustenta ou o que falta"] },',
      '    "viavel": true, "alternativa": "", "pendencias": ["o que comprovar ou juntar"], "fundamento": "artigos do Decreto 42.843/02 e item da tabela do MAPPA" } ],',
      '  "anexos": ["documentos que devem acompanhar a proposta"], "alertas": [] }'
    ].join('\n');
  }

  /* 3) Melhora a redação do que o proponente escreveu de forma simples sobre cada militar. */
  function montarMelhoria(d, tipo) {
    var NOM = { elogio: 'elogio individual', nota: 'nota meritória', dispensa: 'dispensa do serviço', mee: 'menção elogiosa escrita', mev: 'menção elogiosa verbal' };
    var mil = (d.militares || []).map(function (m, i) {
      return 'MILITAR ' + (i + 1) + ' (id ' + i + '): ' + [m.grad, m.nome].filter(Boolean).join(' ') +
        (m.alvo ? '\n  Recompensa pretendida: ' + NOM[m.alvo] : '') +
        '\n  O que o proponente escreveu (linguagem simples): ' + (m.atuacao || '(nada)');
    }).join('\n\n');
    return [
      'Você é o assessor de Justiça e Disciplina do 34º BPM da PMMG. O chefe direto escreveu, do jeito dele e em linguagem simples, o que cada policial militar fez na ocorrência, porque o REDS não detalha a participação individual.',
      'Reescreva cada texto como "individualização da conduta" de uma proposta de recompensa (MAPPA, modelo referencial, item 2): terceira pessoa, linguagem técnica, sóbria e impessoal da PMMG, frases completas e encadeadas, 4 a 8 linhas.',
      'Deixe claro, quando os fatos permitirem, os elementos que a Tabela de referência do MAPPA valoriza: iniciativa (ação consciente e voluntária), risco à vida ou à integridade física, audácia e coragem, inteligência e perspicácia no planejamento e na ação, resultado obtido (prisão, apreensão, resgate, socorro), dedicação além da jornada, benefício à comunidade ou à Unidade e repercussão.' + (tipo === 'administrativa' ? ' Como a atividade é administrativa, valorize inovação, criação, execução com alto grau de dificuldade, dedicação além do normal e efeitos além da Unidade.' : ''),
      'Regras: mantenha TODOS os fatos que o proponente escreveu e NÃO acrescente fato, número, horário, risco, resultado ou repercussão que ele não tenha dito nem que não esteja no REDS. Troque gíria e linguagem informal pelos termos técnicos (ex.: "trocou tiro" → "houve confronto armado"; "rendeu o vagabundo" → "contiveram o autor"; "viatura" e "guarnição" mantêm-se). Use "policial militar", "autor", "vítima", "guarnição". Se o texto for vago, redija o que há e acrescente "[detalhar: ...]" indicando o que falta. Sem CPF, RG, endereço residencial ou nome de vítima menor.',
      '',
      'DADOS DA OCORRÊNCIA (para contexto; não copie trechos que não sejam deste militar):',
      cabecalhoFato(d),
      '',
      'TEXTOS A MELHORAR:',
      mil,
      '',
      'RESPONDA SOMENTE com um JSON válido, sem texto antes ou depois e sem cercas de código:',
      '{ "militares": [ { "id": 0, "atuacao": "texto reescrito", "faltou": "o que o proponente ainda poderia acrescentar para fortalecer (ou vazio)" } ] }'
    ].join('\n');
  }

  /* 4) Modo guiado: um só pedido com a síntese, as condutas em frases (cada uma com o trecho do documento) e os quesitos. */
  var ESTILO = [
    'ESTILO DO TEXTO (proposta pronta para o SICOR):',
    '- Frases curtas e diretas, terceira pessoa, passado, linguagem técnica e sóbria da PMMG, sem adjetivos exagerados.',
    '- Síntese: comece por "No dia dd/mm/aaaa, por volta das HHhMM, em [local], ..." e diga a natureza e "registrada no REDS nº ...". Se houver mais de um documento, conte em ordem cronológica e ligue os fatos ("Em continuidade, conforme o REDS nº ..., ..."). Termine pelo resultado, só se o documento o registrar.',
    '- Condutas: cada frase narra UMA ação concreta do militar ("Constatou a existência de câmeras de monitoramento nas proximidades."). Função na guarnição só se o documento disser.',
    '- Diga "a vítima", "o autor", "a testemunha": nunca copie rótulos como [vítima 1] nem nomes de civis, placas ou endereços residenciais. Omita detalhe íntimo ou constrangedor da vítima que não interesse à recompensa.'
  ].join('\n');
  function montarGuia(d) {
    var ops = d.tipo === 'administrativa' ? ['elogio_adm', 'nota_adm'] : ['elogio_op', 'nota_op'];
    var qs = ops.concat(['dispensa', 'mee', 'mev']).map(function (g) { return Q[g].itens.filter(function (it) { return !/repercussao|sem_negativa/.test(it[0]); }).map(function (it) { return '  ' + it[0] + ': ' + it[1]; }).join('\n'); }).join('\n');
    return [
      'Você é o assessor de Justiça e Disciplina do 34º BPM da PMMG. Prepare o material de uma proposta de recompensa a partir dos documentos abaixo.',
      '',
      'REGRA PRINCIPAL: use SOMENTE o que está escrito nos documentos e no relato. Cada conduta e cada quesito "sim" precisa do campo "trecho": cópia literal, de 6 a 20 palavras seguidas, do documento que comprova. Sem trecho literal, não escreva a conduta. NUNCA afirme prisão, apreensão, recuperação, risco, reação do autor, função na guarnição ou repercussão que o documento não registre. Diligência em andamento não é resultado.',
      'Atribua a ação a um militar só quando o documento o ligar a ela: ação "da guarnição" vale para os integrantes daquela guarnição; ação das "viaturas do turno" não individualiza ninguém; o relator do REDS apenas redigiu, salvo se o texto disser mais.',
      'Pode haver documentos de continuação do mesmo caso: combine-os em ordem cronológica. O registro posterior atualiza o anterior (ex.: veículo não recuperado no primeiro e recuperado no segundo). Diga de qual REDS vem o resultado.',
      '', ESTILO, '',
      'RESULTADOS QUE OS DOCUMENTOS REGISTRAM (conferência automática): ' + (d.resultados || 'nenhum') + '.', '',
      'DOCUMENTOS E RELATO:', cabecalhoFato(d), '',
      'MILITARES:', (d.militares || []).map(function (m, i) { return 'id ' + i + ': ' + [m.grad, m.nome, m.num && 'nº ' + m.num, m.papel].filter(Boolean).join(', '); }).join('\n'), '',
      'QUESITOS (código: significado). Marque "sim" só com fato e trecho; "falta" se pode ter ocorrido mas não está provado; "nao" se o documento mostra que não ocorreu:', qs, '',
      'RESPONDA SOMENTE com um JSON válido, sem texto antes ou depois:',
      '{ "sintese": "5 a 9 linhas", "militares": [ { "id": 0, "condutas": [ { "t": "frase pronta", "trecho": "cópia literal do documento" } ], "quesitos": { "codigo": ["sim|falta|nao", "fato deste militar em uma frase, diferente para cada quesito", "trecho literal"] } } ], "alertas": ["cuidado objetivo"], "anexos": ["documento que deve instruir a proposta"] }'
    ].join('\n');
  }
  /* 5) Reescreve só a descrição do fato: curta, completa ou de outro jeito. */
  function montarSintese(d, modo) {
    var M = { curta: 'mais curta (3 a 4 linhas)', completa: 'mais completa (10 a 14 linhas), com a sequência dos fatos', outra: 'com outra redação, do mesmo tamanho' };
    return ['Reescreva a "Descrição sucinta do ocorrido" de uma proposta de recompensa da PMMG, ' + (M[modo] || M.outra) + '. Use SOMENTE fatos do documento; não afirme resultado que ele não registre.', '', ESTILO, '', 'TEXTO ATUAL:', d.sintese || '(vazio)', '', 'DOCUMENTOS E RELATO:', cabecalhoFato(d), '', 'RESPONDA SOMENTE com JSON: { "sintese": "texto" }'].join('\n');
  }

  window.RECOMP = { Q: Q, CAMINHO: CAMINHO, BASE: BASE, montar: montar, montarExtracao: montarExtracao, montarAdequacao: montarAdequacao, montarMelhoria: montarMelhoria, montarGuia: montarGuia, montarSintese: montarSintese };
})();
