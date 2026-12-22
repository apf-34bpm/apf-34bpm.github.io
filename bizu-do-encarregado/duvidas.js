/* Dúvidas do Encarregado – base de perguntas e respostas + IA que responde usando a base.
   Respostas resumidas a partir do MAPPA, CEDM, CPPM, MAGEF, Res. 5.213/2022-CG, Ofícios Circulares da CPM e das orientações
   do Bizu do Encarregado. Sempre conferir a redação vigente e validar com o NJD. */
(function () {
  'use strict';
  var A = window.APF, $ = A.$, esc = A.esc;

  // p: pergunta · r: resposta · b: base legal · t: procedimentos (ids) / temas
  A.DUVIDAS = [
    // ---------------- gerais
    { p: 'Como contar prazo em dias úteis?', r: 'Exclui-se o dia do recebimento e conta-se a partir do primeiro dia útil seguinte; sábados, domingos e feriados não contam. Se o último dia cair em dia sem expediente, prorroga-se para o próximo dia útil.', b: 'MAPPA (contagem de prazos)', t: ['geral'] },
    { p: 'Prazo do processo é contado em dias corridos ou úteis?', r: 'O prazo para conclusão do processo/procedimento (SAD, PCD, RIP, AO, IPM) é em dias corridos, começando no dia seguinte ao recebimento dos autos pelo encarregado. Já os prazos de defesa (defesa prévia, alegações, RED) são em dias úteis.', b: 'MAPPA; CPPM art. 20 (IPM)', t: ['geral'] },
    { p: 'O que é sobrestamento e o que posso fazer durante ele?', r: 'É a suspensão do prazo por motivo justificado (férias, licença médica impeditiva, aguardo de laudo/documento externo). Durante o sobrestamento não se praticam atos formais de instrução (oitivas, juntadas), mas podem ser expedidos ofícios e mensagens. O dessobrestamento deve ser comunicado assim que cessar o motivo.', b: 'MAPPA arts. 273, § 1º, e 548', t: ['geral'] },
    { p: 'Qual o prazo máximo de sobrestamento?', r: 'Regra geral de até 60 dias (art. 548 do MAPPA); nos casos do art. 273, § 1º, até 30 dias. No AO, o sobrestamento para documentos externos também é de no máximo 60 dias.', b: 'MAPPA arts. 273, § 1º, e 548; Res. 5.213/2022-CG', t: ['geral', 'sad', 'ao'] },
    { p: 'Como numerar as folhas dos autos?', r: 'Numeração cronológica no canto superior direito, rubricada. Verso com conteúdo recebe o número com "v" (ex.: 5v); verso em branco recebe a inscrição "EM BRANCO". Não use marca-texto, sublinhado ou destaques.', b: 'MAPPA; Of. Circ. 00855.1.1/2024-CPM', t: ['geral'] },
    { p: 'Qual fonte e formatação usar nas peças?', r: 'Nos disciplinares, Rawline (ou Arial) 11, texto justificado, cabeçalho completo apenas na primeira folha. O Bizu gera as peças nesse padrão sobre a folha do 34º BPM.', b: 'Of. Circ. 00855.1.1/2024-CPM; Manual de Elaboração de Documentos', t: ['geral', 'sad', 'pcd'] },
    { p: 'Posso ser encarregado de procedimento contra militar mais antigo?', r: 'Não. O encarregado deve ter precedência hierárquica sobre o acusado/investigado. Se surgirem indícios de envolvimento de militar mais antigo, pare os atos em relação a ele, registre e suscite o impedimento à autoridade delegante.', b: 'MAPPA art. 178', t: ['geral', 'sad', 'pcd', 'ipm'] },
    { p: 'O ofício de remessa entra na contagem de folhas?', r: 'Não. O ofício de remessa é a última folha, numerada e rubricada, mas o total informado nele não inclui o próprio ofício.', b: 'Orientação do Bizu do Encarregado; MAPPA', t: ['geral'] },
    { p: 'Como juntar provas digitais (vídeos, áudios, prints)?', r: 'Grave em mídia ou repositório institucional, descreva o conteúdo nos autos e registre o código HASH do arquivo para garantir a integridade. Junte o termo/relatório de extração.', b: 'MAPPA; orientações do Bizu (RIP)', t: ['geral', 'rip'] },
    { p: 'Como notificar militar pelo Painel Administrativo (PA)?', r: 'Envie a notificação pelo PA e junte aos autos a mensagem e o relatório de leitura/acesso, que comprova a ciência e o horário.', b: 'MAPPA; Of. Circ. 00855.1.1/2024-CPM', t: ['geral', 'cedmu', 'rip', 'li'] },
    // ---------------- oitivas
    { p: 'Com quanta antecedência notifico testemunhas e o acusado?', r: 'Testemunhas, vítima e reclamante: mínimo de 24 horas. Interrogatório do acusado: mínimo de 48 horas. Com vários acusados, cada um é notificado com 24 horas de antecedência do interrogatório dos demais. A notificação deve conter data, horário e local.', b: 'Of. Circ. 00855.1.1/2024-CPM; Of. Circ. 1.067.1.1/2023-CPM', t: ['oitivas', 'sad', 'pcd', 'pad'] },
    { p: 'Qual a ordem das oitivas?', r: 'Em regra: vítima/reclamante, testemunhas do processo, testemunhas da defesa e, por último, o interrogatório do acusado (último ato da instrução). Cada testemunha é ouvida isoladamente.', b: 'Of. Circ. 1.067.1.1/2023-CPM; MAPPA', t: ['oitivas', 'sad', 'pcd', 'pad', 'pads'] },
    { p: 'Quantas testemunhas podem ser ouvidas?', r: 'No PCD e na SAD, até 3 do processo e 3 da defesa. No PAD, a defesa pode indicar até 5. No RIP, entre 1 e 3 termos formais, apenas quando não houver outros meios de prova.', b: 'MAPPA; modelos referenciais do MAPPA', t: ['oitivas', 'sad', 'pcd', 'pad', 'rip'] },
    { p: 'A vítima/reclamante presta compromisso?', r: 'Não. O ofendido/reclamante não presta compromisso, mas deve ser advertido sobre a denunciação caluniosa e a comunicação falsa de crime (arts. 343 e 344 do CPM; 339 e 340 do CP).', b: 'CPPM art. 311; CPM arts. 343 e 344', t: ['oitivas', 'sad', 'pcd', 'ipm', 'recl', 'rip'] },
    { p: 'O que fazer se a testemunha for contraditada?', r: 'A contradita é feita logo após a qualificação. Se acolhida, a pessoa é ouvida como informante, sem compromisso, registrando-se o fato no termo.', b: 'MAPPA; CPPM (subsidiário)', t: ['oitivas'] },
    { p: 'Como registrar a palavra à defesa no termo?', r: 'Em todas as oitivas registre "DADA A PALAVRA À DEFESA:" seguido das perguntas e respostas ou de "nada perguntou". Se o acusado notificado não compareceu, registre que foi notificado e não compareceu.', b: 'Of. Circ. 00855.1.1/2024-CPM', t: ['oitivas', 'sad', 'pcd', 'pad'] },
    { p: 'E se o acusado ficar em silêncio no interrogatório?', r: 'Silêncio total: não se digitam perguntas; registre apenas a advertência do direito ao silêncio e a opção do acusado, encerrando o termo. Silêncio parcial: registre só as perguntas respondidas (e as da defesa). O comparecimento é obrigatório, mesmo para ficar em silêncio.', b: 'CF art. 5º, LXIII; Of. Circ. 671/2023-CPM', t: ['oitivas', 'sad', 'pcd', 'pad', 'pads', 'ipm'] },
    { p: 'A vítima se sente intimidada com a presença do acusado. O que fazer?', r: 'O acusado se retira e permanece apenas o seu defensor, registrando-se a circunstância no termo.', b: 'MAPPA; CPP art. 217 (subsidiário)', t: ['oitivas'] },
    { p: 'Posso fazer oitiva por videoconferência?', r: 'Sim, nos termos da norma interna que regula a videoconferência, registrando no termo o meio utilizado e a identificação dos participantes.', b: 'ICCPM/BM nº 08/2022', t: ['oitivas'] },
    { p: 'A testemunha não sabe ler ou escrever. Como faço?', r: 'Leia o termo em voz alta e colha a assinatura a rogo, na presença de duas testemunhas, que também assinam.', b: 'MAPPA', t: ['oitivas', 'recl'] },
    { p: 'A testemunha não compareceu à oitiva. O que fazer?', r: 'Certifique o não comparecimento nos autos e renotifique, com nova data, hora e local (24 horas de antecedência). Militar: o não comparecimento injustificado pode configurar transgressão; comunique ao comandante dele. Civil: não há obrigação de comparecer na via administrativa; esgotadas as tentativas, registre e prossiga com as demais provas.', b: 'MAPPA; Of. Circ. 00855.1.1/2024-CPM', t: ['oitivas', 'sad', 'pcd', 'pad', 'pavl', 'pavo'] },
    { p: 'O acusado notificado não compareceu à oitiva das testemunhas. Posso fazer a oitiva?', r: 'Sim. Se foi regularmente notificado, a oitiva é realizada e registra-se no termo que o acusado foi notificado e não compareceu. A ausência não impede o ato.', b: 'Of. Circ. 00855.1.1/2024-CPM; MAPPA', t: ['oitivas', 'sad', 'pcd'] },
    { p: 'O acusado não compareceu ao interrogatório. E agora?', r: 'Certifique a ausência e renotifique com 48 horas. Persistindo a ausência injustificada, registre nos autos e prossiga para a defesa final; o comparecimento é obrigatório, ainda que para ficar em silêncio, e a ausência injustificada pode configurar transgressão.', b: 'Of. Circ. 1.067.1.1/2023-CPM; MAPPA', t: ['oitivas', 'sad', 'pcd', 'pad'] },
    { p: 'O militar se machucou em serviço. Qual procedimento abrir?', r: 'O acidentado (ou o comandante de fração) comunica o fato pela CAc em até 10 dias úteis; após a inspeção na UAPS e o LDL, o Comandante decide se instaura Atestado de Origem (AO). O AO apura se o acidente ocorreu em serviço e o nexo causal, para amparo.', b: 'Res. 5.213/2022-CG', t: ['ao'] },
    // ---------------- SAD
    { p: 'A defesa prévia na SAD é obrigatória?', r: 'Não, é facultativa. O prazo é de 2 dias úteis a partir do dia útil seguinte à notificação. Se não for apresentada, NÃO se nomeia defensor ad hoc por esse motivo.', b: 'MAPPA art. 289, III', t: ['sad'] },
    { p: 'Qual o prazo da SAD?', r: '30 dias corridos a partir do recebimento dos autos pelo sindicante, prorrogáveis por mais 10, observados eventuais sobrestamentos.', b: 'MAPPA art. 273', t: ['sad'] },
    { p: 'Qual o prazo das RED finais na SAD?', r: '5 dias úteis para um sindicado; 10 dias úteis quando houver dois ou mais sindicados.', b: 'MAPPA; modelo de notificação do Bizu', t: ['sad'] },
    { p: 'Qual a diferença entre Termo de Abertura e TAV?', r: 'O Termo de Abertura certifica o início da sindicância (após portaria e anexos). O TAV (Termo de Abertura de Vista) entrega os autos à defesa para manifestação. São peças diferentes.', b: 'MAPPA; modelos do Bizu', t: ['sad'] },
    { p: 'Juntei um documento depois das RED. E agora?', r: 'Qualquer juntada após as razões escritas de defesa exige NOVO TAV com novo prazo, sob pena de nulidade por cerceamento de defesa.', b: 'MAPPA art. 302, § 1º; Of. Circ. 00855.1.1/2024-CPM', t: ['sad', 'pcd', 'pad'] },
    { p: 'A instrução mostrou outro tipo disciplinar. Posso mudar a imputação?', r: 'Sim (mutatio libelli): readeque a imputação no TAV final, descrevendo o fato e a nova capitulação, e reabra o prazo integral de defesa.', b: 'MAPPA', t: ['sad', 'pcd', 'pad'] },
    { p: 'O sindicante pode propor advertência ou repreensão verbal?', r: 'Não. A medida do art. 10 do CEDM não é proposta pelo encarregado; cabe ao CEDMU e ao comandante na solução.', b: 'CEDM art. 10; Of. Circ. 00855.1.1/2024-CPM', t: ['sad', 'pcd'] },
    // ---------------- PCD
    { p: 'Qual o prazo do PCD?', r: '15 dias corridos, prorrogáveis por 10. As alegações de defesa têm prazo de 5 dias úteis.', b: 'MAPPA arts. 37 a 50', t: ['pcd'] },
    { p: 'Como tipificar a conduta no TAV do PCD?', r: 'Descreva o fato de forma sucinta e capitule no CEDM. Se o tipo tiver vários núcleos, especifique o violado. Se for norma em branco, cite a norma complementar com "c/c".', b: 'ICCPM/BM nº 01/2014, art. 78', t: ['pcd', 'sad'] },
    { p: 'No PCD sempre há interrogatório?', r: 'Não. No PCD o interrogatório é excepcional: só se necessário ou a pedido da defesa.', b: 'MAPPA; modelo do Bizu', t: ['pcd'] },
    { p: 'Quando o PCD vai direto para relatório, sem RED final?', r: 'Se a justificação ou absolvição estiver provada de plano, faz-se relatório de arquivamento. Se houver confissão ou prova suficiente, relatório tipificando. Nos dois casos, sem RED final; caso contrário, segue a instrução.', b: 'MAPPA itens 11.1 e 11.2', t: ['pcd'] },
    { p: 'O comunicado não apresentou defesa. O que faço?', r: 'Lavre o termo de revelia, nomeie defensor ad hoc com precedência hierárquica sobre o acusado (se mais moderno, deve estar na inatividade e inscrito na OAB), notifique o acusado da nomeação e reabra o prazo com novo TAV ao defensor.', b: 'MAPPA', t: ['pcd', 'sad', 'pad'] },
    // ---------------- PAV
    { p: 'No PAV, o laudo pericial é obrigatório?', r: 'Não. Sem perícia no local, verifique perícia posterior ou indireta (fotos). A ausência do laudo deve ser justificada no relatório.', b: 'MAGEF item 9.4.3.4', t: ['pavl', 'pavo'] },
    { p: 'O que é uso regular da viatura?', r: 'É a condução por militar habilitado e credenciado, escalado em atividade policial e em atuação responsável, sem culpa ou dolo. Quando o condutor é militar, o relatório deve dizer expressamente se houve ou não uso regular.', b: 'MAGEF itens 9.3.3 e 9.3.4', t: ['pavl', 'pavo'] },
    { p: 'O que o relatório do PAV precisa conter?', r: 'O valor exato a ressarcir; as circunstâncias e o responsável (Militar, Civil ou Estado); a forma de ressarcimento ou a negativa. Se o responsável for civil, qualificação completa e endereço.', b: 'MAGEF item 9.4', t: ['pavl', 'pavo'] },
    { p: 'Como abrir vista no PAV?', r: 'Militar ou servidor da PMMG: pelo SICOR, tramitando o processo ao interessado. Civil: notificação escrita com cópia de REDS, oitivas, laudos e orçamentos. Prazo de 5 dias úteis; o silêncio é recusa tácita.', b: 'MAGEF itens 9.4.4.1 a 9.4.4.6', t: ['pavl', 'pavo'] },
    { p: 'Como obter o orçamento da viatura locada?', r: 'Pelo Portal de Serviços da Intranet: "Processo de Avarias – Viaturas Locadas". O pedido por e-mail à locadora deixou de ser o meio.', b: 'Orientação do Bizu (PAV Frota Locada)', t: ['pavl'] },
    { p: 'Quando há perda total na frota orgânica?', r: 'Quando o custo de recuperação ultrapassa 40% do valor de mercado (tabela do IPVA mais adaptações operacionais), conforme Laudo Técnico de Avaliação da CPARM.', b: 'MAGEF item 9.7.4', t: ['pavo'] },
    { p: 'Quantos orçamentos preciso na frota orgânica?', r: 'Três orçamentos (de preferência: um do compromitente, um da PMMG via contrato de manutenção e um de oficina com capacidade técnica). Se a viatura já foi reparada, junte a certidão de satisfatoriedade.', b: 'MAGEF item 9.7', t: ['pavo'] },
    // ---------------- LI / RIP
    { p: 'Na entrevista do LI preciso advertir o militar do direito ao silêncio?', r: 'Sim, se ele for eventual interessado nos fatos. A advertência vai na mesma frase de abertura do termo, sem parágrafo isolado.', b: 'MAPPA art. 100, I; CF art. 5º, LXIII', t: ['li'] },
    { p: 'O que o relatório do LI deve concluir?', r: 'Se há ou não indícios de materialidade e/ou autoria e de quem é a competência (PM, outro órgão), sugerindo instauração (PCD, SAD, PADS, IPM), remessa a outro órgão ou arquivamento.', b: 'MAPPA art. 100', t: ['li'] },
    { p: 'No RIP posso sugerir a instauração de SAD ou PCD?', r: 'Não. Havendo indícios, a conclusão é apenas "remeto os autos à autoridade delegante para os fins de direito", sem parecer, sem sugestão de procedimento e sem citar artigo do CEDM. Sem indícios, conclui-se pelo arquivamento, indicando a causa de justificação ou absolvição.', b: 'MAPPA (modelo referencial do RIP)', t: ['rip'] },
    { p: 'Qual o prazo do RIP?', r: 'Fixado no despacho, de 5 a 15 dias corridos conforme a complexidade, contados do dia seguinte ao recebimento; prorrogável por 10.', b: 'MAPPA (modelo de despacho do RIP)', t: ['rip'] },
    { p: 'Devo ouvir o militar investigado no RIP?', r: 'É possível (de preferência por quesitos via PA), mas em casos graves, com necessidade de sigilo, o investigado não deve ser ouvido nesta fase e o RIP recebe caráter RESERVADO.', b: 'MAPPA (modelo referencial do RIP)', t: ['rip'] },
    // ---------------- IPM / IPD
    { p: 'Qual o prazo do IPM?', r: '40 dias a contar da instauração, prorrogáveis por mais 20; 20 dias se o indiciado estiver preso.', b: 'CPPM art. 20', t: ['ipm'] },
    { p: 'Quem pode ser escrivão no IPM?', r: 'Se o indiciado for oficial, um capitão ou tenente; nos demais casos, sargento, subtenente ou suboficial. O escrivão presta compromisso.', b: 'CPPM art. 11', t: ['ipm'] },
    { p: 'Quando se consuma a deserção?', r: 'À zero hora do 9º dia (dia da falta + 9). A contagem começa à zero hora do dia seguinte à falta. Exemplo: falta em 02/05; parte de ausência a partir de 04/05; último dia para se apresentar sem crime, 10/05; deserção consumada às 0h de 11/05. Só então se lavram a parte e o termo de deserção.', b: 'CPM art. 187; CPPM arts. 451, § 1º, e 456', t: ['ipd'] },
    { p: 'O militar ausente se apresentou antes do 9º dia. O que faço?', r: 'Não houve crime de deserção. Remeta os autos ao Comandante por perda do objeto, para arquivamento, sem prejuízo da apuração disciplinar das faltas. Não se remete ao juízo militar.', b: 'CPM art. 187; Manual de PJ (Res. Conj. 5.346/2024)', t: ['ipd'] },
    { p: 'O desertor foi capturado ou se apresentou. Lavro APF?', r: 'Pela deserção, não: lavra-se o termo de apresentação ou captura, com REDS, nota de culpa, ciência de direitos, exame de corpo de delito, comunicação ao juízo militar e inspeção de saúde. APF só se ele tiver praticado outro crime militar em flagrante.', b: 'Of. Circ. nº 1420.1.1/2024-CPM', t: ['ipd'] },
    { p: 'O que é a TAD (Transação Administrativa Disciplinar) e quando cabe?', r: 'É um acordo para transgressão LEVE: o militar aceita ressarcir o dano ou cumprir escala extraordinária e, cumprido o acordo, não há processo nem sanção. Requisitos: no mínimo conceito "B" sem pontuação negativa; sem TAD nos últimos 12 meses; não ter sido punido por mais de uma falta grave em 24 meses; não estar submetido a PAD, PADS ou PAE. Presentes os requisitos, a autoridade deve propor. Não é confissão. O MAPPA anotado deste site é anterior: confira o texto oficial com o NJD.', b: 'CEDM arts. 62-A a 62-E (Lei nº 25.984/2026); MAPPA atualizado pela Res. Conj. nº 5.530/2026', t: ['sad', 'pcd', 'geral'] },
    { p: 'O que acontece se o militar descumprir o TADIS?', r: 'Se o descumprimento for injustificado, o acordo é revogado e o processo disciplinar é instaurado ou retomado. A escala deve ser cumprida em até 45 dias, sem remuneração e sem contar na carga horária, com descanso de 12 horas.', b: 'CEDM arts. 62-A a 62-E', t: ['sad', 'pcd'] },
    { p: 'O acusado está se escondendo para não ser notificado. O que faço?', r: 'Certifique as tentativas em dias e horários variados e os indícios concretos de ocultação. Depois, notifique por hora certa (marcando retorno com pessoa da casa ou vizinho) ou por edital em jornal de grande circulação no domicílio dele. Não havendo defesa, certifique o decurso e nomeie defensor. O mesmo vale para o defensor constituído.', b: 'MAPPA art. 176', t: ['sad', 'pcd', 'pad', 'pads', 'pae'] },
    { p: 'Como ouvir testemunha que mora ou serve em outra cidade?', r: 'Por videoconferência ou carta precatória. Na precatória, envie ao menos a cópia da portaria e os quesitos; antes da remessa, notifique a defesa com 48 horas para acrescentar perguntas; e, de novo, com 48 horas, da data da oitiva. Em PAD, PADS e PAE, o acusado não é ouvido por precatória.', b: 'MAPPA art. 186', t: ['oitivas', 'sad', 'pcd', 'pad', 'pads', 'pae'] },
    { p: 'No PRU, quem é o interessado: devedor ou credor?', r: 'Credor. O PRU verifica se o militar tem direito a ser ressarcido por uniforme danificado em acidente de serviço ou sinistro. Ele pede em 30 dias, com três orçamentos, nota fiscal e REDS; o encarregado conclui em 15 dias corridos. Paga-se o menor orçamento por peça, limitado ao gasto. Dolo ou culpa afasta o direito.', b: 'Res. nº 5.242/2022', t: ['pru'] },
    { p: 'Qual o prazo de defesa no PACE?', r: '10 dias corridos para a defesa e 10 para o recurso. São três notificações separadas: defesa; decisão e recurso; cobrança do valor atualizado. O PACE é só para quem já não tem vínculo com a PMMG.', b: 'Decreto nº 46.668/2014, arts. 30, 40, 41 e 45', t: ['pace'] },
    { p: 'No PAP, o fornecedor tem quantos dias para se defender?', r: 'Contrato regido pela Lei 14.133/2021: 15 dias úteis. Contrato antigo, regido pela Lei 8.666/1993: 5 dias úteis, ou 10 se houver risco de inidoneidade.', b: 'Lei 14.133/2021, arts. 157 e 158; Lei 8.666/1993, art. 87; Res. nº 4.886/2020', t: ['pap'] },
    { p: 'No IT, como classifico a causa?', r: 'Técnica, se o fato decorreu de defeito do material alheio ao operador e à manutenção: o prejuízo é do Estado. Pessoal, se houve imperícia, imprudência, negligência ou falta de manutenção, inspeção ou habilitação: apura-se a responsabilidade e o ressarcimento.', b: 'MADAM (Res. nº 4.149/2011), itens 5.3 e 6.4', t: ['it'] },
    { p: 'Quais os requisitos do ato de bravura?', r: 'Seis: ação consciente e voluntária; risco evidente à vida; audácia e coragem qualificada; ação além dos limites do dever; conhecimento do risco de morte da vítima; e não ter dado causa à situação. Prove cada um, militar por militar. Se faltar algum, avalie medalha ou outra recompensa.', b: 'Res. nº 4.353/2014-CG, arts. 3º, 4º, 8º, 12 e 18', t: ['pab'] },
    { p: 'Como confiro se o vídeo que recebi é o mesmo da certidão?', r: 'Use "Conferir hash da certidão": abra a certidão (ou cole o código) e o arquivo recebido. O sistema calcula o hash no aparelho e diz se confere. Cópia enviada por aplicativo de mensagem costuma ser comprimida e não confere: peça o original.', b: 'Boa prática de cadeia de custódia (CPP, arts. 158-A e seguintes)', t: ['geral', 'rip', 'ipm'] },
    // ---------------- AO
    { p: 'No AO há fase de defesa?', r: 'Não. O acidentado atua como interessado e principal fonte de informação. Não há prazo mínimo de notificação e a juntada da notificação não é obrigatória.', b: 'Res. 5.213/2022-CG', t: ['ao'] },
    { p: 'Qual o prazo do AO?', r: '15 dias corridos, prorrogáveis por 10; sobrestamento para documentos externos de até 60 dias.', b: 'Res. 5.213/2022-CG; MAPPA', t: ['ao'] },
    { p: 'Lesão preexistente ou moléstia profissional no AO: o que fazer?', r: 'É obrigatório submeter à JCS/JRS (com consultoria da TeleJCS). Sem esse parecer, o AO não pode ser solucionado.', b: 'Res. 5.213/2022-CG', t: ['ao'] },
    { p: 'Quem pede os documentos médicos do militar acidentado?', r: 'O próprio militar, pois só ele pode requisitá-los. O encarregado solicita ao acidentado que os apresente.', b: 'Res. 5.213/2022-CG', t: ['ao'] },
    // ---------------- PAD / PADS / CEDMU
    { p: 'Qual o prazo para instalar o PAD?', r: 'A reunião de instalação deve ocorrer em até 10 dias corridos da publicação da portaria. O prazo da apuração (40 dias, +20) começa no 1º dia útil seguinte à instalação.', b: 'MAPPA; orientação do Bizu (PAD)', t: ['pad'] },
    { p: 'Posso ouvir testemunhas na reunião de instalação do PAD?', r: 'Não. Na instalação não se faz interrogatório, oitiva nem diligência; é apenas compromisso, autuação, defensor e arguição de impedimento/suspeição.', b: 'MAPPA art. 377, § 2º', t: ['pad'] },
    { p: 'A CPAD pode se reunir sem um dos membros?', r: 'Não. É vedada reunião sem a totalidade dos membros; a ausência deve ser registrada em ata como incidente.', b: 'MAPPA (modelos referenciais do PAD)', t: ['pad'] },
    { p: 'Qual a antecedência da notificação para a reunião do CEDMU?', r: 'Mínimo de 48 horas, com registro do horário da ciência (presencial) ou relatório de leitura (PA). Notificação fora do prazo pode anular a reunião.', b: 'MAPPA art. 546; CEDM art. 83', t: ['cedmu'] },
    { p: 'O CEDMU sugere o tipo de recompensa?', r: 'Não. Desde a Res. Conjunta 5.403/2024, o CEDMU emite apenas parecer FAVORÁVEL ou NÃO FAVORÁVEL.', b: 'Res. Conjunta nº 5.403/2024, art. 12', t: ['cedmu'] },
    { p: 'O voto vencido no CEDMU precisa ser justificado?', r: 'Sim. Se o parecer for por maioria, o voto vencido deve ser justificado na ata.', b: 'MAPPA (modelo de ata do CEDMU)', t: ['cedmu'] }
  ];

  // ---------------------------------------------------------- entendimento da dúvida (sem IA): normalização, radicais,
  // sinônimos e linguagem do dia a dia, abreviações e tolerância a erros de digitação
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' '); }
  var STOP = {};
  ('de da do das dos a o e em no na nos nas para pra pro por com um uma uns umas que qual quais como se os as eu ele ela eles me meu minha ' +
   'posso devo faco fazer ou ao aos pelo pela pelos pelas tem ter tenho esta estou isso esse essa este esta aqui ai la quando onde porque ' +
   'sobre mais muito ja nao sim seu sua quem foi era ser sao vai vou preciso precisa sei saber gostaria queria favor duvida pergunta caso agora q p pra pro vc voce cara ai entao tipo fica ficou hora quanto quantos quanta quantas tenho temos fazer faz feito').split(' ').forEach(function (w) { STOP[w] = 1; });
  function stem(w) {
    if (w.length <= 4) return w;
    var r = [['coes', 'cao'], ['soes', 'sao'], ['oes', 'ao'], ['aes', 'ao'], ['ais', 'al'], ['eis', 'el'], ['ois', 'ol'], ['izes', 'iz'], ['res', 'r'], ['mente', ''],
      ['ando', ''], ['endo', ''], ['indo', ''], ['aram', ''], ['eram', ''], ['iram', ''], ['ados', ''], ['idos', ''], ['adas', ''], ['idas', ''],
      ['ado', ''], ['ido', ''], ['ada', ''], ['ida', ''], ['ou', ''], ['eu', ''], ['iu', ''], ['ar', ''], ['er', ''], ['ir', ''], ['as', 'a'], ['os', 'o'], ['es', 'e'], ['s', '']];
    for (var i = 0; i < r.length; i++) { var s = r[i][0]; if (w.length - s.length >= 4 && w.slice(-s.length) === s) return w.slice(0, -s.length) + r[i][1]; }
    return w;
  }
  /* Cada linha: termos equivalentes (doutrina + linguagem do dia a dia + abreviações). */
  var GRUPOS = [
    'faltar falta faltou ausente ausencia compareceu compareceu veio sumiu furou apareceu comparecimento comparecer',
    'depor depoimento declarar declaracao',
    'notificar notificacao intimar intimacao chamar convocar convocacao avisar aviso ciencia cientificar mandar papel',
    'testemunha depoente depoimento testemunhar',
    'oitiva ouvir ouvida escutar inquirir inquiricao tomar depoimento pegar depoimento colher depoimento audicao termo',
    'interrogatorio interrogar perguntas ao acusado ouvir o acusado',
    'acusado sindicado comunicado investigado indiciado processado militar acusado o cara o policial',
    'vitima ofendido reclamante denunciante queixoso',
    'defensor advogado adv ad hoc defesa procurador',
    'silencio calado ficar calado nao responder nao falar recusa responder',
    'prazo tempo vence vencimento venceu estourou estorou expirou limite',
    'prorrogar prorrogacao estender mais prazo dilatar',
    'sobrestar sobrestamento suspender suspensao parar paralisar congelar',
    'util uteis dia util dias uteis',
    'corrido corridos dias corridos',
    'viatura vtr carro veiculo patrulha',
    'acidente batida bateu colisao abalroamento sinistro capotamento avaria dano amassado arranhao',
    'laudo pericia perito periciar',
    'orcamento orcamentos conserto reparo valor custo',
    'ressarcir ressarcimento pagar indenizar reembolso cobrar cobranca',
    'tav vista abertura de vista termo de abertura de vista',
    'red razoes escritas defesa final alegacoes finais',
    'defesa previa alegacoes de defesa defesa inicial',
    'portaria despacho instauracao abrir instaurar',
    'relatorio relatorio final conclusao parecer',
    'remessa remeter enviar encaminhar oficio de remessa entregar',
    'juntada juntar anexar anexo incluir documento doc docs',
    'folha folhas fls numerar numeracao paginas pagina',
    'assinar assinatura rogo nao sabe ler analfabeto',
    'revelia revel nao apresentou defesa',
    'tipificar tipificacao enquadrar enquadramento capitular capitulacao artigo inciso',
    'transgressao falta disciplinar infracao disciplinar',
    'crime militar delito',
    'sad sindicancia sindicante',
    'pcd comunicacao cd',
    'pad cpad comissao demissao demissorio',
    'pads sumario',
    'ipm inquerito inquerito policial militar',
    'ipd desercao desertor desertar deserto abandonou consuma consumacao',
    'li levantamento inicial levantamento',
    'rip investigacao preliminar relatorio de investigacao',
    'ao atestado de origem acidente em servico machucou machucado lesao ferido ferimento lesionado cac ldl',
    'cedmu conselho de etica',
    'pav procedimento de viatura',
    'mais antigo superior hierarquia precedencia antiguidade impedimento',
    'video gravacao audio print foto imagem camera digital hash',
    'pa painel administrativo intranet mensagem'
  ].map(function (g) { return norm(g).split(/\s+/).filter(function (w) { return w.length > 1 && (!STOP[w] || A.PROCS[w]); }).map(function (w) { return A.PROCS[w] ? w : stem(w); }); });
  var IDX = {}; GRUPOS.forEach(function (g, i) { g.forEach(function (w) { (IDX[w] = IDX[w] || []).push(i); }); });
  var VOCAB = null;
  function vocab() {
    if (VOCAB) return VOCAB; VOCAB = {};
    A.DUVIDAS.forEach(function (d) { norm(d.p + ' ' + d.r).split(/\s+/).forEach(function (w) { if (w.length > 3) VOCAB[stem(w)] = 1; }); });
    Object.keys(IDX).forEach(function (w) { VOCAB[w] = 1; });
    return VOCAB;
  }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p = []; for (var j = 0; j <= b.length; j++) p[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var c = [i], mn = i;
      for (var k = 1; k <= b.length; k++) { c[k] = Math.min(p[k] + 1, c[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); if (c[k] < mn) mn = c[k]; }
      if (mn > max) return max + 1; p = c;
    }
    return p[b.length];
  }
  function corrigir(w) {
    var v = vocab(); if (v[w] || w.length < 5) return w;
    var max = w.length >= 8 ? 2 : 1, best = w, bd = max + 1;
    Object.keys(v).forEach(function (x) { var d = lev(w, x, max); if (d < bd) { bd = d; best = x; } });
    return best;
  }
  /* Termos da pergunta → radicais corrigidos + equivalentes */
  function entender(q) {
    var base = norm(q).split(/\s+/).filter(function (w) { return w.length > 1 && !STOP[w]; }).map(stem).map(corrigir);
    var exp = {};
    base.forEach(function (w) { exp[w] = 2; (IDX[w] || []).forEach(function (gi) { GRUPOS[gi].forEach(function (x) { if (!exp[x]) exp[x] = 1; }); }); });
    // expressões de duas palavras ("nao veio", "dia util")
    var t = norm(q).split(/\s+/);
    for (var i = 0; i < t.length - 1; i++) { var bi = stem(t[i]) + ' ' + stem(t[i + 1]); GRUPOS.forEach(function (g) { if (g.join(' ').indexOf(bi) >= 0) g.forEach(function (x) { if (!exp[x]) exp[x] = 1; }); }); }
    return exp;
  }
  A.entenderDuvida = entender;
  function radicais(s) { var o = {}; norm(s).split(/\s+/).forEach(function (w) { if (w.length > 1 && !STOP[w]) o[stem(w)] = 1; }); return o; }
  var CACHE_R = null;
  var DF = null;
  A.buscarDuvidas = function (q, proc, n, extras) {
    var exp = entender(q + ' ' + (extras || '')), termos = Object.keys(exp), temQ = termos.length > 0;
    if (!CACHE_R) {
      CACHE_R = A.DUVIDAS.map(function (d) { var t = radicais(d.p + ' ' + d.r + ' ' + d.b); d.t.forEach(function (x) { t[x] = 1; }); return { p: radicais(d.p), t: t }; });
      DF = {}; CACHE_R.forEach(function (R) { Object.keys(R.t).forEach(function (w) { DF[w] = (DF[w] || 0) + 1; }); });
    }
    var N = A.DUVIDAS.length;
    function idf(w) { return Math.log(1 + N / (1 + (DF[w] || 0))); }
    return A.DUVIDAS.map(function (d, i) {
      var R = CACHE_R[i], s = 0;
      termos.forEach(function (w) { var peso = exp[w] * idf(w); if (R.t[w]) s += peso * 0.8; if (R.p[w]) s += peso * 1.2; });
      if (proc && proc !== 'todos' && d.t.indexOf(proc) >= 0) s += temQ ? 1.5 : 1;
      if (proc && proc !== 'todos' && d.t.indexOf(proc) < 0 && d.t.indexOf('geral') < 0 && d.t.indexOf('oitivas') < 0) s -= 2;
      // procedimento citado na própria pergunta
      d.t.forEach(function (t) { if (exp[t]) s += 1.5; });
      return { d: d, i: i, s: s };
    }).filter(function (x) { return temQ ? x.s >= 3 : (!proc || proc === 'todos' || x.d.t.indexOf(proc) >= 0); })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, n || 50);
  };

  // ---------------------------------------------------------- tela
  var historico = [], filtro = 'todos', pend = null, peca = '';
  // ---------------------------------------------------------------- acervo da Doutrina Operacional (integração)
  A.ACERVO_URL = 'https://apf-34bpm.github.io/doutrina-operacional/data/pacote-bizu.json';
  A.DOUTRINA_URL = 'https://apf-34bpm.github.io/doutrina-operacional/';
  var ACV = null, ACV_P = null, ACV_DF = {};
  function carregarAcervo() {
    if (ACV || ACV_P) return ACV_P || Promise.resolve(ACV);
    ACV_P = fetch(A.ACERVO_URL, { cache: 'default' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      ACV = { docs: j.docs || {}, partes: (j.partes || []).map(function (p) { var R = radicais(p[2]); Object.keys(R).forEach(function (w) { ACV_DF[w] = (ACV_DF[w] || 0) + 1; }); return { k: p[0], p: p[1], t: p[2], R: R }; }) };
      return ACV;
    }).catch(function () { ACV_P = null; return null; });
    return ACV_P;
  }
  A.carregarAcervo = carregarAcervo;
  function trecho(t, exp) {
    var ws = t.split(/(?<=[.;:!?])\s+/), melhor = 0, mi = 0;
    ws.forEach(function (fr, i) { var R = radicais(fr), s = 0; Object.keys(exp).forEach(function (w) { if (R[w]) s += exp[w]; }); if (s > melhor) { melhor = s; mi = i; } });
    var out = ws.slice(Math.max(0, mi - 1), mi + 2).join(' ');
    return out.length > 420 ? out.slice(0, 417) + '…' : out;
  }
  A.buscarAcervo = function (q, n) {
    if (!ACV) return [];
    var exp = entender(q), termos = Object.keys(exp); if (!termos.length) return [];
    var N = ACV.partes.length;
    return ACV.partes.map(function (p) {
      var s = 0, ach = 0; termos.forEach(function (w) { if (p.R[w]) { s += exp[w] * Math.log(1 + N / (1 + (ACV_DF[w] || 0))); ach++; } });
      return { p: p, s: s * (ach > 1 ? 1 + ach * 0.15 : 1) };
    }).filter(function (x) { return x.s >= 6; }).sort(function (a, b) { return b.s - a.s; }).filter(function (x) { var c = x.p.k + '|' + x.p.p; if (this[c]) return false; this[c] = 1; return true; }, {}).slice(0, n || 3).map(function (x) {
      var d = ACV.docs[x.p.k] || {}; return { k: x.p.k, doc: d.n || x.p.k, pag: x.p.p, pdf: !!d.pdf, txt: trecho(x.p.t, exp), completo: x.p.t };
    });
  };
  function linkAcervo(a, q) {
    return A.DOUTRINA_URL + (a.pdf ? '#/pdf?k=' + a.k + '&p=' + a.pag + '&q=' + encodeURIComponent(q.slice(0, 60)) : '#/busca?q=' + encodeURIComponent(q.slice(0, 80)));
  }
  function htmlAcervo(q) {
    var r = A.buscarAcervo(q, 3);
    if (!r.length) return '';
    return '<h4 class="dv-tit">📚 No acervo da Doutrina Operacional</h4>' + r.map(function (a) {
      return '<div class="dv-acv" data-f34-bloco><p>' + esc(a.txt) + '</p><p class="muted"><b>' + esc(a.doc) + '</b>, p. ' + esc(a.pag) + ' · <a href="' + esc(linkAcervo(a, q)) + '" target="_blank" rel="noopener">abrir na Doutrina ↗</a> ' + (window.F34 ? F34.botaoLer('') : '') + '</p></div>';
    }).join('');
  }
  function chips() {
    var usados = {}; A.DUVIDAS.forEach(function (d) { d.t.forEach(function (t) { usados[t] = 1; }); });
    var ops = [['todos', 'Todos'], ['geral', 'Gerais'], ['oitivas', 'Oitivas']].concat(A.ORDEM.filter(function (id) { return usados[id]; }).map(function (id) { return [id, A.PROCS[id].sigla]; }));
    $('#dv-chips').innerHTML = ops.map(function (o) { return '<button class="chip' + (o[0] === filtro ? ' ativo' : '') + '" data-dv-filtro="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('');
  }
  function lista() {
    var q = $('#dv-pergunta').value.trim(), r = A.buscarDuvidas(q, filtro, q ? 6 : 50);
    $('#dv-chips').hidden = !!q;
    $('#dv-lista-tit').textContent = q ? 'Pode ser isto (resposta pronta do NJD):' : 'Respostas prontas do NJD';
    $('#dv-lista').innerHTML = r.length ? r.map(function (x, k) {
      return '<details class="dv-item"' + (q && k === 0 ? ' open' : '') + '><summary>' + esc(x.d.p) + '</summary><div data-f34-bloco><p>' + esc(x.d.r) + '</p><p class="muted">📚 ' + esc(x.d.b) + ' ' + (window.F34 ? F34.botaoLer('') : '') + '</p></div></details>';
    }).join('') : '<p class="muted">Nada pronto na base para isso. Toque em <b>🤖 Perguntar à IA</b>.</p>';
    if (q) { var hA = htmlAcervo(q); if (hA) $('#dv-lista').insertAdjacentHTML('beforeend', hA); else if (!ACV) carregarAcervo().then(function (a) { if (a && $('#dv-pergunta').value.trim() === q) lista(); }); }
  }
  function renderConversa() {
    $('#dv-conversa').innerHTML = historico.map(function (h) {
      if (h.role === 'user') return '<div class="as-msg eu">' + esc(h.text) + '</div>';
      return '<div class="as-msg ia" data-f34-bloco>' + A.formatarIA(h.text) + (h.fontes ? '<p class="muted f34-nao-ler">Base consultada: ' + h.fontes.map(esc).join(' · ') + '</p>' : '') +
        '<div class="acoes-linha"><button class="btn sec mini" data-dv-copiar="' + historico.indexOf(h) + '">📋 Copiar</button>' + (window.F34 ? F34.botaoLer('') : '') + '</div></div>';
    }).join('');
  }
  A.formatarIA = function (t) { return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/^#+\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*]\s+/gm, '• ').replace(/\n/g, '<br>'); };

  var SISTEMA = 'Você é o "Tira-dúvidas do Encarregado" do Núcleo de Justiça e Disciplina do 34º BPM (PMMG). Responde dúvidas de encarregados, sindicantes, ' +
    'presidentes de CPAD e escrivães sobre procedimentos administrativos e de Polícia Judiciária Militar (MAPPA – Res. Conj. 4.220/2012; CEDM – Lei 14.310/2002; ' +
    'CPPM; CPM; MAGEF – Res. 5.142/2021; Res. 5.213/2022-CG; Manual de PJM BEPM 09/2024; ICCPM/BM; Ofícios Circulares da CPM). ' +
    'O usuário costuma escrever na linguagem do dia a dia, com gírias, abreviações (vtr, cd, tav, red), erros de digitação e sem os termos técnicos ' +
    '(ex.: "o cara não veio depor" = testemunha que não compareceu à oitiva; "bateu a vtr" = acidente com viatura; "o prazo estourou" = prazo vencido; ' +
    '"posso pôr advogado?" = constituição de defensor). Interprete a INTENÇÃO, não as palavras literais, usando também o contexto da conversa anterior. ' +
    'Formato da resposta: 1) "Entendi que você quer saber:" + a dúvida reescrita em termos técnicos (uma linha); se houver mais de uma leitura possível, ' +
    'diga qual adotou e, ao final, pergunte se era isso; 2) resposta objetiva; 3) passo a passo, se couber; 4) "Base legal:" com os dispositivos. ' +
    'Use PRIMEIRO os trechos da BASE DO NJD e os TRECHOS DO ACERVO DA DOUTRINA OPERACIONAL fornecidos (ao usar um trecho do acervo, cite o documento e a página, ex.: "MAPPA Anotado, p. 45"); complemente com seu conhecimento só se tiver segurança. Se não tiver certeza de um artigo, prazo ou ' +
    'da vigência, diga claramente e recomende conferir no MAPPA anotado ou com o NJD. Nunca invente dispositivos, números ou prazos. Não peça nem repita dados pessoais.';
  var SISTEMA_INTERPRETA = 'Você interpreta dúvidas de policiais militares sobre procedimentos administrativos e de PJM da PMMG, escritas em linguagem comum. ' +
    'Reescreva a dúvida em termos técnicos da doutrina (MAPPA, CEDM, CPPM, MAGEF) e extraia palavras-chave técnicas. Responda SOMENTE com JSON: ' +
    '{"entendimento":"dúvida reescrita em termos técnicos","termos":["palavra-chave técnica", "..."],"procedimento":"sigla ou vazio","ambigua":false}';

  function contextoConversa() {
    return historico.slice(-4).map(function (h) { return (h.role === 'user' ? 'Usuário: ' : 'Resposta anterior: ') + String(h.text).slice(0, 600); }).join('\n');
  }
  function acervoTexto(q) {
    var r = A.buscarAcervo(q, 4); if (!r.length) return '';
    return 'TRECHOS DO ACERVO DA DOUTRINA OPERACIONAL (34º BPM):\n' + r.map(function (a, i) { return '[A' + (i + 1) + '] ' + a.doc + ', p. ' + a.pag + ': ' + (a.completo.length > 900 ? a.completo.slice(0, 900) + '…' : a.completo); }).join('\n\n') + '\n\n';
  }
  function fontesAcervo(q) { return A.buscarAcervo(q, 2).map(function (a) { return a.doc + ', p. ' + a.pag; }); }
  function montarTexto(q, base, interp, mapa) {
    var ctx = base.map(function (d, i) { return '[' + (i + 1) + '] P: ' + d.p + '\nR: ' + d.r + '\nBase: ' + d.b; }).join('\n\n');
    var proc = filtro !== 'todos' && A.PROCS[filtro] ? A.PROCS[filtro] : null, conv = contextoConversa();
    var texto = (proc ? 'PROCEDIMENTO EM ANDAMENTO: ' + proc.sigla + ' – ' + proc.nome + ' (' + (proc.legislacao || []).join('; ') + ')\n' : '') +
      (peca ? 'ETAPA/PEÇA EM QUE O ENCARREGADO ESTÁ: ' + peca + '\n' : '') + (proc || peca ? '\n' : '') +
      (conv ? 'CONVERSA ANTERIOR:\n' + conv + '\n\n' : '') +
      (interp ? 'INTERPRETAÇÃO PRÉVIA DA DÚVIDA: ' + interp + '\n\n' : '') +
      'BASE DO NJD (trechos relacionados):\n' + (ctx || '(nenhum trecho relacionado)') + '\n\n' + acervoTexto(q + ' ' + (interp || '')) + 'DÚVIDA DO ENCARREGADO (como ele escreveu): ' + q;
    return mapa.length ? A.anonimizar(texto, mapa) : texto;
  }
  function perguntar() {
    var q = $('#dv-pergunta').value.trim();
    if (!q) { A.toast('Escreva a sua dúvida.'); return; }
    if (A.pref.ia === 'off') { $('#dv-config').hidden = false; A.toast('Escolha um modo de IA (o copiar e colar é grátis e sem chave).', 6000); return; }
    var mapa = A.estado && A.pref.anonimizar ? A.mapaAnonimizacao() : [];
    var procF = filtro === 'todos' ? '' : filtro;
    // o contexto da conversa ajuda a entender perguntas de continuação ("e se ele não vier de novo?")
    var ultimo = historico.filter(function (h) { return h.role === 'user'; }).slice(-1)[0];
    var extra = ultimo ? ultimo.text : '';
    historico.push({ role: 'user', text: q }); $('#dv-pergunta').value = ''; renderConversa(); lista();
    if (A.pref.ia === 'copiar' && !ACV && !perguntar._esperou) { perguntar._esperou = 1; historico.pop(); $('#dv-pergunta').value = q; carregarAcervo().then(function () { perguntar(); perguntar._esperou = 0; }); return; }
    if (A.pref.ia === 'copiar') {
      var base = A.buscarDuvidas(q, procF, 8, extra).map(function (x) { return x.d; });
      pend = { mapa: mapa, fontes: base.slice(0, 4).map(function (d) { return d.b; }).concat(fontesAcervo(q)) };
      var txt = 'INSTRUÇÕES:\n' + SISTEMA + '\n\n' + montarTexto(q, base, '', mapa);
      $('#dv-colar').hidden = false;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { A.toast('Pergunta copiada. Abra o ' + ({ gemini: 'Gemini', chatgpt: 'ChatGPT', claude: 'Claude' }[A.pref.ia_colar] || 'Gemini') + ' (botão abaixo), cole e traga a resposta.', 6000); })
        .catch(function () { $('#dv-resposta').value = txt; A.toast('Copie o texto da caixa, cole na IA e substitua pela resposta.', 6000); });
      return;
    }
    $('#dv-perguntar').disabled = true; $('#dv-perguntar').textContent = 'Entendendo a dúvida…';
    var qa = mapa.length ? A.anonimizar(q, mapa) : q, conv = contextoConversa();
    A.chamarIA({ sistema: SISTEMA_INTERPRETA, usuario: (conv ? 'CONVERSA ANTERIOR:\n' + (mapa.length ? A.anonimizar(conv, mapa) : conv) + '\n\n' : '') + 'DÚVIDA: ' + qa, json: true, mapa: mapa })
      .then(function (t) { try { return JSON.parse(String(t).replace(/^```(json)?|```$/g, '').trim()); } catch (e) { return null; } }, function () { return null; })
      .then(function (it) {
        var interp = it && it.entendimento ? it.entendimento : '', termos = it && it.termos ? it.termos.join(' ') : '';
        var proc2 = procF || (it && it.procedimento ? String(it.procedimento).toLowerCase().replace(/[^a-z]/g, '') : '');
        if (proc2 && !A.PROCS[proc2]) proc2 = procF;
        var base = A.buscarDuvidas(q, proc2, 8, interp + ' ' + termos + ' ' + extra).map(function (x) { return x.d; });
        $('#dv-perguntar').textContent = 'Respondendo…';
        return A.chamarIA({ sistema: SISTEMA, usuario: montarTexto(q, base, interp, mapa), json: false, mapa: mapa })
          .then(function (r) { historico.push({ role: 'model', text: A.desanonimizar(r, mapa), fontes: base.slice(0, 4).map(function (d) { return d.b; }).concat(fontesAcervo(q + ' ' + interp)) }); });
      })
      .catch(function (e) { historico.push({ role: 'model', text: '⚠️ ' + e.message }); })
      .then(function () { renderConversa(); rolarFim(); $('#dv-perguntar').disabled = false; $('#dv-perguntar').textContent = '🤖 Perguntar à IA'; });
  }

  function rolarFim() { var c = $('.dv-rolagem'); if (c) c.scrollTop = 0; }
  A.fecharDuvidas = function () { $('#tela-duvidas').hidden = true; $('#dv-fab').hidden = false; document.body.classList.remove('dv-aberto'); if (location.hash === '#duvidas') history.replaceState(null, '', '#inicio'); };
  A.abrirDuvidas = function (proc, etapa) {
    if (A.fecharAssistente) A.fecharAssistente();
    filtro = proc && A.PROCS[proc] ? proc : 'todos'; peca = etapa || '';
    $('#tela-duvidas').hidden = false; $('#dv-fab').hidden = true; document.body.classList.add('dv-aberto');
    $('#dv-onde').textContent = filtro !== 'todos' ? 'No ' + A.PROCS[filtro].sigla + (peca ? ' · ' + peca : '') : 'Todos os procedimentos';
    if (peca && !$('#dv-pergunta').value) $('#dv-pergunta').placeholder = 'Sua dúvida sobre "' + peca + '"…';
    else $('#dv-pergunta').placeholder = 'Escreva do seu jeito. Ex.: a testemunha não veio, e agora?';
    setTimeout(function () { $('#dv-pergunta').focus(); }, 50); carregarAcervo();
    A.atualizarSeletoresIA();
    $('#dv-config').hidden = A.pref.ia !== 'off';
    chips(); lista(); renderConversa();
  };

  document.addEventListener('bizu-ia-trocada', function () { if (!$('#tela-duvidas').hidden) { $('#dv-config').hidden = A.pref.ia !== 'off'; if (A.pref.ia !== 'copiar') $('#dv-colar').hidden = true; } });
  var tLista; document.addEventListener('input', function (e) { if (e.target.id === 'dv-pergunta') { clearTimeout(tLista); tLista = setTimeout(lista, 150); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#tela-duvidas').hidden && $('#janela').hidden) A.fecharDuvidas(); });
  document.addEventListener('keydown', function (e) { if (e.target && e.target.id === 'dv-pergunta' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); perguntar(); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dvFiltro) { filtro = b.dataset.dvFiltro; chips(); lista(); }
    if (b.id === 'dv-perguntar') perguntar();
    if (b.id === 'dv-processar') {
      var r = $('#dv-resposta').value.trim(); if (!r) { A.toast('Cole a resposta da IA.'); return; }
      historico.push({ role: 'model', text: A.desanonimizar(r, pend ? pend.mapa : []), fontes: pend && pend.fontes });
      $('#dv-resposta').value = ''; $('#dv-colar').hidden = true; renderConversa();
    }
    if (b.dataset.dvCopiar) { var h = historico[+b.dataset.dvCopiar], u = historico[+b.dataset.dvCopiar - 1];
      var t = (u ? 'Dúvida: ' + u.text + '\n\n' : '') + 'Resposta: ' + h.text + '\n\n(Bizu do Encarregado – 34º BPM. Confira com o NJD.)';
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { A.toast('Copiado.'); }); }
    if (b.id === 'dv-limpar') { historico = []; renderConversa(); }
    if (b.id === 'dv-fechar') A.fecharDuvidas();
    if (b.dataset.dvModo) {
      A.pref.ia_termo = true; if (!A.trocarIA(b.dataset.dvModo === 'copiar' ? 'copiar:' + (A.pref.ia_colar || 'gemini') : b.dataset.dvModo)) return;
      A.abrirDuvidas(filtro, peca);
    }
  });
})();
