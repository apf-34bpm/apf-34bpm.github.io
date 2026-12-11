/* SAD e PCD – construtor comum das peças disciplinares.
   Fontes: MAPPA (Res. Conj. 4.220/2012), CEDM (Lei 14.310/2002), ICCPM/BM 01/2014, Ofícios Circulares 00855.1.1/2024-CPM,
   1.067.1.1/2023-CPM e 671/2023-CPM, e os modelos do Bizu do Encarregado (bizudoencarregado.com.br). */
(function () {
  'use strict';
  var A = window.APF;

  function construir(R) {
    // R: textos que mudam entre SAD e PCD
    var ENC = R.enc, ACU = R.acu, acu = R.acu.toLowerCase();
    var M = {};

    M.capa = { titulo: 'Autuação (capa – fl. 01)', arquivo: '01 - Autuacao (capa)', original: R.orig.capa, texto: [
      '.', '.', '.', '.',
      '# ' + R.nomeProc.toUpperCase(), '.', '## ' + R.refCapa, '.', '.',
      '< **' + ACU + (R.plural ? '(S)' : '') + ':** {acusados_capa}',
      '< **' + ENC + ':** {encarregado}',
      '< **AUTORIDADE DELEGANTE:** {autoridade}',
      '< **DATA DOS FATOS:** {data_fato}',
      '< **ASSUNTO:** {assunto}',
      '.', '.',
      R.autuacao ? '# AUTUAÇÃO' : '.',
      R.autuacao ? '> Aos {data_recebimento_dia_ext} dias do mês de {data_recebimento_mes} do ano de {data_recebimento_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, no quartel do {unidade}, autuo a portaria e os documentos que a acompanham, que adiante se veem; do que, para constar, lavro este termo.' : '.',
      R.autuacao ? '@ {encarregado_ass} | ' + ENC : '.'
    ].join('\n'), orientacao: 'Capa em papel resistente, protegida com contact. Com vários acusados, só o mais antigo aparece, seguido de "e outros". ' + (R.autuacao ? '' : 'No PCD não há termo de autuação.') };

    if (R.termoAbertura) M.abertura = { titulo: 'Termo de Abertura', arquivo: '02 - Termo de Abertura', original: R.orig.abertura, texto: [
      '# TERMO DE ABERTURA', '.',
      '> Aos {data_abertura_dia_ext} dias do mês de {data_abertura_mes} do ano de {data_abertura_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, em cumprimento à ' + R.ref + ', de fl. {fl_portaria}, dei início a esta ' + R.nomeProc.toLowerCase() + ', após proceder aos levantamentos e às entrevistas preliminares. Foi procedida, ainda, a notificação do(s) ' + acu + '(s) para que tomasse(m) conhecimento da instauração do presente processo e da apresentação de sua Defesa Prévia, conforme adiante se vê. Do que, para constar, lavro e assino o presente termo.',
      '.', '-> {fecho}', '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Certifica que a sindicância começou. Não confundir com o TAV. Data igual ou posterior à da autuação.' };

    M.inicial = R.tavInicial ? { titulo: 'TAV inicial – Alegações de Defesa', arquivo: '02 - TAV Alegacoes de Defesa', por: 'acusados', original: R.orig.inicial, texto: [
      '# TERMO DE ABERTURA DE VISTA (TAV) PARA APRESENTAÇÃO DAS ALEGAÇÕES DE DEFESA', '.',
      '< **Anexo(s):** Comunicação Disciplinar e demais anexos, contendo {fls_iniciais} folhas.',
      '< **Ref.:** ' + R.ref, '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, quartel do {unidade_sigla}, sito à {endereco_unidade}, onde eu, {encarregado_posto_nome}, ' + R.encMin + ', encontrava-me, ao {p_id}, ' + R.acuMin + ', foi feita a abertura de vista para apresentação das alegações de defesa acerca da Comunicação Disciplinar anexa, contendo {fls_iniciais} fls., devidamente numeradas de 01 a {fls_iniciais}, nos termos do inciso LV do art. 5º da Constituição Federal e em observância ao art. 2º do MAPPA, que asseguram o amplo direito de defesa e o exercício do contraditório, e, considerando que o militar supracitado cometeu, em tese, ato que configura transgressão disciplinar, especificada no {tipificacao} do Código de Ética e Disciplina dos Militares (CEDM){#norma_complementar} c/c {norma_complementar}{/norma_complementar}, conforme síntese abaixo:',
      '| “{fato}”',
      '> Passo os documentos anexos, que compõem as peças acusatórias, para que, no prazo de 05 (cinco) dias úteis, apresente suas alegações de defesa, diretamente ou por meio de defensor constituído, ficando advertido quanto ao previsto no art. 316 do CPM, que trata da divulgação/extravio de documentos, e alertado de que a não apresentação das alegações de defesa, injustificadamente, dentro do prazo estipulado, será considerada como preclusão do direito, operando-se os efeitos da revelia, quando lhe será nomeado defensor ad hoc.',
      '> Recebi 01 (uma) via do presente termo e os autos anexos em ____/____/________, às ____h____min.',
      '-> {fecho}',
      '@ {p_ass} | ' + ACU, '@ TESTEMUNHA', '@ {encarregado_ass} | ' + ENC, '@ TESTEMUNHA',
      '.', '< (*) Art. 316 do CPM. Destruir, suprimir ou ocultar, em benefício próprio ou de outrem, ou em prejuízo alheio, documento verdadeiro, de que não podia dispor, desde que o fato atente contra a administração ou o serviço militar.'
    ].join('\n'), orientacao: 'Descreva o fato de forma sucinta e capitule no CEDM. Tipo com vários núcleos: especifique o violado. Norma em branco: cite a complementar (c/c). Duas vias com ciente manuscrito: uma nos autos, outra com o encarregado. Prazo: 5 dias úteis a partir do 1º dia útil seguinte à entrega.' }
    : { titulo: 'Notificação ao sindicado – acusação e Defesa Prévia', arquivo: '03 - Notificacao Defesa Previa', por: 'acusados', original: R.orig.inicial, texto: [
      '# TERMO DE NOTIFICAÇÃO DE MILITAR ' + ACU, '## OBJETO DA ACUSAÇÃO E APRESENTAÇÃO DE DEFESA PRÉVIA', '.',
      '< **Anexos:** autos da ' + R.ref + ', contendo {fls_iniciais} fls.',
      '< **Referência:** ' + R.ref, '< **Notificado:** {p_id}', '.',
      '> Notifico-lhe que, em razão da instauração da ' + R.ref + ', pesa em seu desfavor a seguinte acusação: por haver, em data de {data_fato}, por volta das {hora_fato}, em {local_fato}, praticado, em tese, a transgressão disciplinar descrita no {tipificacao} do CEDM ({tipificacao_texto}), {fato}.',
      '> Em razão das diligências que serão realizadas no processo, faculto-lhe acompanhar, pessoalmente ou por defensor devidamente constituído, todos os atos a serem praticados. O rol de até 03 (três) testemunhas de defesa, a inclusão de documentos e a produção de provas de interesse da defesa, caso não sejam apresentados na defesa prévia, poderão ser apresentados durante a instrução, até a abertura de vista para a defesa final.',
      '> Fica ciente, ainda, de que, ao final da instrução, caso reste alguma acusação contra a sua pessoa, ser-lhe-á dada nova vista dos autos (TAV), para que, no prazo de {prazo_red} dias úteis, apresente suas Razões Escritas de Defesa finais (RED).',
      '> A apresentação de sua Defesa Prévia é facultativa, devendo esta ser entregue em até 02 (dois) dias úteis, a contar do dia útil posterior ao recebimento desta notificação, nos termos do art. 289, III, do MAPPA.',
      '> Fica o militar alertado quanto ao previsto no art. 316 do CPM, que trata da divulgação/extravio de documentos.',
      '> RECEBI a presente NOTIFICAÇÃO em ____/____/________, às ____h____min.',
      '-> {fecho}',
      '@ {p_ass} | ' + ACU, '@ TESTEMUNHA', '@ TESTEMUNHA', '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Apresenta formalmente a acusação, com fato e capitulação no CEDM, e entrega cópia dos autos. Defesa prévia é FACULTATIVA no SAD: se não apresentada, não se nomeia defensor ad hoc. Recusa em assinar: Termo de Recusa. Impossibilidade de assinar: assinatura a rogo com 2 testemunhas.' };

    M.nottest = { titulo: 'Notificação de testemunha para audição', arquivo: 'Notificacao de testemunha', por: 'testemunhas', original: R.orig.nottest, texto: [
      '# NOTIFICAÇÃO PARA AUDIÇÃO DE TESTEMUNHA', '.',
      '< **Referência:** ' + R.ref, '.',
      '[[p_militar]]', '| Ao {p_id}, lotado(a) no(a) {p_unidade}.', '[[/p_militar]]',
      '[[p_civil]]', '| Ao(À) {p_trat}, residente na {p_endereco}.', '[[/p_civil]]', '.',
      '> Na condição de ' + R.encMin + ' do(a) ' + R.nomeProc + ' instaurado(a) por meio da ' + R.ref + ', NOTIFICO Vossa Senhoria a comparecer no dia {p_data_oitiva}, às {p_hora_oitiva}, no(a) {local_oitivas}, a fim de prestar depoimento na qualidade de testemunha acerca dos fatos apurados no referido processo.',
      '[[p_militar]]', '> O não comparecimento sem justo motivo poderá caracterizar transgressão disciplinar, nos termos do CEDM. Em caso de impedimento, comunique-o previamente a este ' + R.encMin + '.', '[[/p_militar]]',
      '[[p_civil]]', '> Solicito que traga documento de identificação com foto. Em caso de impossibilidade de comparecimento, favor entrar em contato previamente pelo telefone {telefone_encarregado}.', '[[/p_civil]]',
      '-> {fecho}',
      '@ {encarregado_ass} | ' + ENC, '.',
      '| Ciente em ____/____/________, às ____h____min.', '@ {p_ass} | TESTEMUNHA NOTIFICADA'
    ].join('\n'), orientacao: 'Antecedência mínima de 24h para testemunhas, vítima e reclamante. A notificação deve conter data, horário e local. Pelo Painel Administrativo, junte o relatório de leitura do militar.' };

    M.notacomp = { titulo: 'Notificação ao ' + acu + ' para acompanhar as audições', arquivo: 'Notificacao para acompanhar audicoes', por: 'acusados', original: R.orig.notacomp, texto: [
      '# NOTIFICAÇÃO PARA CONHECIMENTO DE AUDIÇÃO DE TESTEMUNHA(S)', '.',
      '< **Referência:** ' + R.ref, '< **Notificado:** {p_id}', '.',
      '> NOTIFICO Vossa Senhoria de que serão ouvidas, nos autos do(a) ' + R.nomeProc + ' em referência, as testemunhas abaixo relacionadas, nas datas, horários e local indicados, facultando-lhe acompanhar os atos, pessoalmente ou por meio de defensor constituído, e formular perguntas por intermédio deste ' + R.encMin + ':',
      '[[testemunhas_lista]]', '< {i_n}. {i_posto_nome} – dia {i_data_oitiva}, às {i_hora_oitiva}, no(a) {local_oitivas};', '[[/testemunhas_lista]]',
      '> O não comparecimento do ' + acu + ' ou de seu defensor não impede a realização das audições.',
      '> Recebi a presente notificação em ____/____/________, às ____h____min.',
      '-> {fecho}', '@ {p_ass} | ' + ACU, '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Com vários acusados, cada um deve ser notificado. A defesa deve ter a palavra em cada oitiva, registrando-se expressamente, mesmo que não compareça ou não pergunte.' };

    M.declara = { titulo: 'Termo de declarações do reclamante/ofendido', arquivo: 'Termo de declaracoes do reclamante', por: 'reclamantes', oitiva: true, original: R.orig.depo, texto: [
      '# TERMO DE DECLARAÇÕES DO(A) RECLAMANTE/OFENDIDO(A)', '.',
      '< **Local:** {local_oitivas}', '< **Data da oitiva:** {p_data_oitiva}', '< **' + R.encCap + ':** {encarregado_posto_nome}', '.',
      '< **DECLARAÇÕES que presta:** {p_qualificacao}.', '.',
      '> Advertido(a) de que dar causa à instauração de investigação ou processo administrativo contra alguém, imputando-lhe infração de que o sabe inocente, constitui crime de denunciação caluniosa (art. 343 do CPM / art. 339 do CP), e de que não presta compromisso legal. INQUIRIDO(A) acerca dos fatos constantes da ' + R.ref + ', que lhe foi lida, DECLAROU QUE: ==descrever o que for relatado, em terceira pessoa (PERGUNTADO… RESPONDEU QUE…)==.',
      '> [[!acusado_presente]]O ' + acu + ' foi devidamente notificado da audição, contudo não compareceu.[[/!acusado_presente]]DADA A PALAVRA À DEFESA: ==nada perguntou / registrar as perguntas e respostas==. Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min do mesmo dia, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {p_ass} | DECLARANTE', '@ ' + ACU + ' / DEFENSOR', '@ {encarregado_ass} | ' + ENC
    ].join('\n').replace(/\[\[!acusado_presente\]\]|\[\[\/!acusado_presente\]\]/g, ''), orientacao: 'A vítima/reclamante, em regra, é ouvida primeiro. Não presta compromisso, mas deve ser alertada sobre as consequências de falsa imputação. Se se sentir intimidada, o acusado se retira e fica apenas o defensor.' };

    M.depo = { titulo: 'Termo de depoimento de testemunha', arquivo: 'Termo de depoimento de testemunha', por: 'testemunhas', oitiva: true, original: R.orig.depo, texto: [
      '# TERMO DE DEPOIMENTO DA {p_ordinal} TESTEMUNHA ({p_arrolada})', '.',
      '< **Local:** {local_oitivas}', '< **Data da oitiva:** {p_data_oitiva}', '< **' + R.encCap + ':** {encarregado_posto_nome}', '.',
      '< **DEPOIMENTO que presta:** {p_qualificacao}.',
      '< **Costumes:** disse nada. **Compromisso legal:** na forma da lei.', '.',
      '> INQUIRIDO(A) acerca dos fatos constantes da ' + R.ref + ', que lhe foi lida, PERGUNTADO: ==pergunta 1==; RESPONDEU QUE: ==descrever o que for relatado, em terceira pessoa==. PERGUNTADO: se tem mais algo a relatar sobre os fatos; RESPONDEU QUE: ==resposta==.',
      '> DADA A PALAVRA À DEFESA: ==nada perguntou / registrar perguntas e respostas (se o ' + acu + ' notificado não compareceu, registrar: "O ' + acu + ' foi devidamente notificado da audição, contudo não compareceu")==. Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min do mesmo dia, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {p_ass} | DEPOENTE', '@ ' + ACU + ' / DEFENSOR', '@ TESTEMUNHA', '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Primeiro as testemunhas do processo, depois as da defesa (máx. 3 + 3). Cada uma é ouvida isoladamente. Contradita logo após a qualificação; se acolhida, ouve-se como informante, sem compromisso. A testemunha rubrica as folhas e assina a última. Informação gravemente comprometedora: leia o termo na presença de 2 testemunhas.' };

    M.notint = { titulo: 'Notificação para interrogatório', arquivo: 'Notificacao para interrogatorio', por: 'acusados', original: R.orig.notint, texto: [
      '# NOTIFICAÇÃO PARA INTERROGATÓRIO', '.',
      '< **Referência:** ' + R.ref, '< **Notificado:** {p_id}', '.',
      '> Na condição de ' + R.encMin + ' do(a) ' + R.nomeProc + ' em referência, NOTIFICO Vossa Senhoria a comparecer no dia {p_data_interrogatorio}, às {p_hora_interrogatorio}, no(a) {local_oitivas}, a fim de ser interrogado(a) acerca dos fatos que lhe são imputados, podendo fazer-se acompanhar de defensor constituído.',
      '> Fica ciente de que lhe é assegurado o direito de permanecer em silêncio, total ou parcialmente, o qual não poderá ser interpretado em prejuízo da defesa (art. 5º, LXIII, da CF/88), e de que o comparecimento ao ato é obrigatório, ainda que opte pelo silêncio.',
      '> Recebi a presente notificação em ____/____/________, às ____h____min.',
      '-> {fecho}', '@ {p_ass} | ' + ACU, '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: R.interrogatorioExcepcional ? 'No PCD o interrogatório é EXCEPCIONAL (se necessário ou a pedido da defesa). Antecedência mínima de 48h.' : 'O interrogatório é o ÚLTIMO ato da instrução (Of. Circ. 1.067.1.1/2023-CPM). Antecedência mínima de 48h. Com vários acusados, cada um é notificado com 24h de antecedência dos interrogatórios dos demais.' };

    M.interr = { titulo: 'Termo de interrogatório', arquivo: 'Termo de interrogatorio', por: 'acusados', oitiva: true, original: R.orig.interr, texto: [
      '# TERMO DE INTERROGATÓRIO DO ' + ACU, '.',
      '< **Local:** {local_oitivas}', '< **Data:** {p_data_interrogatorio}', '< **' + R.encCap + ':** {encarregado_posto_nome}', '.',
      '< **INTERROGADO:** {p_qualificacao}.', '< **Defensor:** {defensor_posto_nome}', '.',
      '> Cientificado(a) da acusação que lhe é imputada na ' + R.ref + ' e advertido(a) de que lhe é assegurado o direito de permanecer em silêncio, total ou parcialmente, o qual não importará confissão nem será interpretado em prejuízo da defesa (art. 5º, LXIII, da CF/88), ==declarou que deseja responder às perguntas / declarou que fará uso do direito ao silêncio total (neste caso, não digitar perguntas, apenas registrar a advertência e a opção)==. PERGUNTADO: ==pergunta==; RESPONDEU QUE: ==descrever o que for relatado, em terceira pessoa==.',
      '> DADA A PALAVRA À DEFESA: ==nada perguntou / registrar perguntas e respostas==. Nada mais disse, nem lhe foi perguntado, e, para constar, lavrei este termo, que, iniciado às ____h____min, foi encerrado às ____h____min do mesmo dia, o qual, depois de lido e achado conforme, vai assinado.',
      '-> {fecho}', '@ {p_ass} | INTERROGADO', '@ {defensor_ass} | DEFENSOR', '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Silêncio total: não se digitam perguntas, apenas a advertência e a opção (Of. Circ. 671/2023-CPM). Silêncio parcial: registre só as perguntas respondidas.' };

    M.tavfinal = { titulo: 'TAV final – Razões Escritas de Defesa (RED)', arquivo: 'TAV Defesa Final RED', por: 'acusados', original: R.orig.tavfinal, texto: [
      '# TERMO DE ABERTURA DE VISTA (TAV) PARA APRESENTAÇÃO DAS RAZÕES ESCRITAS DE DEFESA (RED) FINAIS', '.',
      '< **Anexo(s):** autos da ' + R.ref + ', contendo {fls_total} folhas.', '< **Ref.:** ' + R.ref, '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, Estado de Minas Gerais, quartel do {unidade_sigla}, onde eu, {encarregado_posto_nome}, ' + R.encMin + ', encontrava-me, ao {p_id}, ' + R.acuMin + ', foi feita a abertura de vista dos autos, contendo {fls_total} fls., devidamente numeradas de 01 a {fls_total}, para apresentação das Razões Escritas de Defesa finais, nos termos do inciso LV do art. 5º da Constituição Federal e do art. 2º do MAPPA, uma vez que, encerrada a instrução, persistem indícios de que o militar praticou, em tese, a transgressão disciplinar especificada no {tipificacao_final} do CEDM, conforme síntese abaixo:',
      '| “{fato_final}”',
      '> Passo os autos para que, no prazo de {prazo_red} dias úteis, apresente suas Razões Escritas de Defesa, diretamente ou por meio de defensor constituído, ficando advertido quanto ao previsto no art. 316 do CPM e alertado de que a não apresentação, injustificadamente, no prazo estipulado, acarretará a preclusão do direito, operando-se os efeitos da revelia, quando lhe será nomeado defensor ad hoc.',
      '> Recebi 01 (uma) via do presente termo e os autos em ____/____/________, às ____h____min.',
      '-> {fecho}', '@ {p_ass} | ' + ACU, '@ TESTEMUNHA', '@ {encarregado_ass} | ' + ENC, '@ TESTEMUNHA'
    ].join('\n'), orientacao: 'Obrigatório quando persistem indícios após a instrução (art. 302, § 1º, do MAPPA). Se os fatos provados se enquadram em tipo diverso, readeque a imputação aqui (mutatio libelli). Qualquer juntada depois das RED exige NOVO TAV com novo prazo.' };

    M.recusa = { titulo: 'Termo de recusa / revelia', arquivo: 'Termo de recusa', por: 'acusados', original: R.orig.recusa, texto: [
      '# TERMO DE ==RECUSA / REVELIA==', '.', '< **Referência:** ' + R.ref, '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no quartel do {unidade_sigla}, certifico que o {p_id}, ' + R.acuMin + ', ==recusou-se a assinar o(a) [documento], que lhe foi lido(a) e apresentado(a) na presença das testemunhas abaixo / deixou transcorrer o prazo de [x] dias úteis sem apresentar sua defesa, sem justo motivo==. Do que, para constar, lavro o presente termo, que vai assinado por mim e pelas testemunhas.',
      '-> {fecho}', '@ TESTEMUNHA', '@ TESTEMUNHA', '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Após recusa ou revelia na defesa: nomeie defensor ad hoc e reabra o prazo com novo TAV ao defensor.' };

    M.adhoc = { titulo: 'Nomeação de defensor ad hoc', arquivo: 'Nomeacao de defensor ad hoc', original: R.orig.adhoc, texto: [
      '# TERMO DE NOMEAÇÃO DE DEFENSOR AD HOC', '.', '< **Referência:** ' + R.ref, '.',
      '> Considerando ==a revelia / a recusa== do {acusados_id}, ' + R.acuMin + ', na apresentação de ==sua defesa==, e em observância aos princípios do contraditório e da ampla defesa (art. 5º, LV, da CF/88), NOMEIO o {defensor_id} para atuar como defensor ad hoc nos presentes autos, ao qual será aberta vista pelo prazo legal.',
      '-> {fecho}', '@ {encarregado_ass} | ' + ENC, '.', '| Ciente e de acordo em ____/____/________.', '@ {defensor_ass} | DEFENSOR AD HOC'
    ].join('\n'), orientacao: 'O defensor ad hoc deve ter precedência hierárquica sobre o acusado. Se for mais moderno ou subordinado, deve estar na inatividade e inscrito na OAB. Notifique o acusado da nomeação e do motivo.' };

    M.notadhoc = { titulo: 'Notificação ao ' + acu + ' da nomeação de defensor ad hoc', arquivo: 'Notificacao nomeacao defensor ad hoc', por: 'acusados', original: R.orig.notadhoc, texto: [
      '# NOTIFICAÇÃO', '.', '< **Referência:** ' + R.ref, '< **Notificado:** {p_id}', '.',
      '> NOTIFICO Vossa Senhoria de que, em razão de ==sua revelia / recusa== na apresentação de ==sua defesa==, foi nomeado como defensor ad hoc o {defensor_id}, sem prejuízo de que constitua, a qualquer tempo, defensor de sua confiança.',
      '> Recebi a presente notificação em ____/____/________, às ____h____min.',
      '-> {fecho}', '@ {p_ass} | ' + ACU, '@ {encarregado_ass} | ' + ENC
    ].join('\n') };

    M.tavadhoc = { titulo: 'TAV ao defensor ad hoc', arquivo: 'TAV defensor ad hoc', original: R.orig.tavadhoc, texto: [
      '# TERMO DE ABERTURA DE VISTA AO DEFENSOR AD HOC', '.', '< **Ref.:** ' + R.ref, '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, no quartel do {unidade_sigla}, onde eu, {encarregado_posto_nome}, ' + R.encMin + ', encontrava-me, ao {defensor_id}, nomeado defensor ad hoc do {acusados_id}, foi feita a abertura de vista dos autos, contendo {fls_total} fls., para que, no prazo de {prazo_red} dias úteis, apresente ==as alegações de defesa / as Razões Escritas de Defesa finais==, nos termos do art. 5º, LV, da CF/88 e do art. 2º do MAPPA.',
      '> Recebi 01 (uma) via do presente termo e os autos em ____/____/________, às ____h____min.',
      '-> {fecho}', '@ {defensor_ass} | DEFENSOR AD HOC', '@ {encarregado_ass} | ' + ENC
    ].join('\n') };

    M.indefere = { titulo: 'Ofício de indeferimento de pedido da defesa', arquivo: 'Oficio indeferimento pedido da defesa', original: R.orig.indefere, texto: [
      '< Ofício nº ____/{data_doc_ano} – ' + R.sigla, '-> {fecho}', '.',
      '< **Do:** {encarregado_posto_nome}, ' + R.encMin, '< **Ao:** {acusados_id} / defensor constituído',
      '< **Assunto:** indeferimento de diligência', '< **Referência:** ' + R.ref, '.',
      '> Em resposta ao pedido formulado em ==data==, por meio do qual a defesa requereu ==descrever a diligência==, INDEFIRO-O, por ser ==impertinente / protelatório / desnecessário ao esclarecimento dos fatos==, pelas seguintes razões: ==fundamentar==.',
      '> Cientifico-o de que a decisão poderá ser reapreciada pela autoridade delegante por ocasião da solução do processo.',
      '@ {encarregado_ass} | ' + ENC, '.', '| Ciente em ____/____/________.', '@ ' + ACU + ' / DEFENSOR'
    ].join('\n'), orientacao: 'Pedidos impertinentes ou protelatórios são indeferidos por ofício MOTIVADO, com ciência da defesa antes do TAV final.' };

    M.juntada = { titulo: 'Termo de juntada', arquivo: 'Termo de juntada', original: R.orig.juntada, texto: [
      '# TERMO DE JUNTADA', '.',
      '> Aos ____ dias do mês de ____________ do ano de {data_doc_ano_ext}, nesta cidade de {cidade}, faço juntada aos presentes autos de ==descrever o documento==, que adiante se vê, às fls. ____. Do que, para constar, lavro este termo.',
      '-> {fecho}', '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Juntada após as RED finais exige novo TAV com novo prazo, sob pena de nulidade por cerceamento de defesa.' };

    M.sobrest = { titulo: 'Sobrestamento / prorrogação / dessobrestamento', arquivo: 'Pedido de sobrestamento ou prorrogacao', original: R.orig.sobrest, texto: [
      '< Ofício nº ____/{data_doc_ano} – ' + R.sigla, '-> {fecho}', '.',
      '< **Do:** {encarregado_posto_nome}, ' + R.encMin, '< **Ao:** Sr. {autoridade}',
      '< **Assunto:** ==solicitação de sobrestamento / prorrogação de prazo / comunicação de dessobrestamento==', '< **Referência:** ' + R.ref, '.',
      '> Solicito a Vossa Senhoria ==o sobrestamento do prazo / a prorrogação do prazo por 10 (dez) dias / comunico o dessobrestamento a partir de [data]== do(a) ' + R.nomeProc + ' em referência, em razão de ==férias, licença médica impeditiva, aguardo de laudo/documento [especificar]==, conforme ' + R.baseSobrest + '.',
      '> Informo que as diligências realizadas até o momento foram: ==relacionar==.',
      '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Durante o sobrestamento não se praticam atos formais de instrução, mas podem ser expedidos ofícios e mensagens. Comunique o dessobrestamento assim que cessar o motivo. Máximo de 60 dias (art. 548) ou 30 dias nos casos do art. 273, § 1º.' };

    M.relatorio = { titulo: 'Relatório final', arquivo: 'Relatorio final', original: R.orig.relatorio, texto: [
      '# RELATÓRIO', '.',
      '< **1. DADOS INICIAIS**',
      '> a) Procedimento: ' + R.nomeProc + ', ' + R.ref + ', de {data_portaria}, da lavra do {autoridade}.',
      '> b) ' + R.encCap + ': {encarregado_id}.',
      '> c) ' + ACU + (R.plural ? '(S)' : '') + ': {acusados_id}.',
      '> d) Imputação: {tipificacao} do CEDM – {fato}',
      '< **2. DOS FATOS E DA ANÁLISE DAS PROVAS**',
      '> ==Síntese do histórico e da instrução, sem transcrever depoimentos. Correlacione cada fato com a prova que o sustenta (termos, documentos, fls.).==',
      '[[testemunhas_lista]]', '> {i_posto_nome}, ouvido(a) às fls. ____, ==sintetizar o que foi relatado==.', '[[/testemunhas_lista]]',
      '< **3. DAS ALEGAÇÕES DE DEFESA**',
      '> ==Enfrente, motivadamente, TODAS as teses da defesa (prévia e RED finais), acolhendo-as ou rejeitando-as com fundamento.==',
      '< **4. DOS INCIDENTES PROCESSUAIS**',
      '> {incidentes}',
      '< **5. CONCLUSÃO**',
      '> Diante do exposto, concluo que {conclusao_texto}',
      '[[sugestao]]', '< **6. PARECER**', '> {sugestao}', '[[/sugestao]]',
      '-> {fecho}', '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Sintetize sem transcrever; enfrente todas as teses da defesa; correlacione fatos e provas. O encarregado NÃO propõe a medida do art. 10 do CEDM (advertência/repreensão verbal), que cabe ao CEDMU e ao comandante. Indício de envolvimento de superior: pare, registre e suscite o impedimento (art. 178 do MAPPA).' };

    M.remessa = { titulo: 'Ofício de remessa', arquivo: 'Oficio de remessa', original: R.orig.remessa, texto: [
      '< Ofício nº ____/{data_doc_ano} – ' + R.sigla, '-> {fecho}', '.',
      '< **Do:** {encarregado_posto_nome}, ' + R.encMin, '< **Ao:** Sr. {autoridade}',
      '< **Assunto:** remessa de autos de ' + R.nomeProc, '< **Anexo:** autos da ' + R.ref + ', contendo {fls_total} folhas.', '.',
      '> Encaminho a Vossa Senhoria, para os fins de direito, os autos do(a) ' + R.nomeProc + ' instaurado(a) por meio da ' + R.ref + ', em desfavor do {acusados_id}, devidamente concluídos, contendo {fls_total} (folhas), numeradas e rubricadas.',
      '@ {encarregado_ass} | ' + ENC
    ].join('\n'), orientacao: 'Última folha dos autos, numerada e rubricada. Informe a quantidade de folhas SEM contar o ofício. Entregue no NJD ou seção equivalente.' };

    return M;
  }

  // ---------------------------------------------------------- campos e pessoas comuns
  var PESSOA_EXTRA = [{ k: 'data_oitiva', rot: 'Data da oitiva', tipo: 'date' }, { k: 'hora_oitiva', rot: 'Hora da oitiva', tipo: 'time' },
    { k: 'arrolada', rot: 'Arrolada por', tipo: 'select', op: ['PROCESSO', 'DEFESA'] }];
  function grupos(R) {
    return [
      { k: 'encarregado', rot: R.encCap, tipo: 'militar', extra: [{ k: 'telefone', rot: 'Telefone de contato' }] },
      { k: 'acusados', rot: R.acuCap, lista: true, min: 1, tipo: 'militar', extra: [{ k: 'data_interrogatorio', rot: 'Data do interrogatório', tipo: 'date' }, { k: 'hora_interrogatorio', rot: 'Hora', tipo: 'time' }] },
      { k: 'reclamantes', rot: 'Reclamante / ofendido', lista: true, min: 0, tipo: 'pessoa', extra: [PESSOA_EXTRA[0], PESSOA_EXTRA[1]] },
      { k: 'testemunhas', rot: 'Testemunha', lista: true, min: 1, tipo: 'pessoa', extra: PESSOA_EXTRA },
      { k: 'defensor', rot: 'Defensor (constituído ou ad hoc)', tipo: 'pessoa', extra: [{ k: 'oab', rot: 'OAB nº (se advogado)' }] }
    ];
  }
  function campos(R) {
    return [
      { k: 'portaria', rot: R.rotNumero, ph: R.phNumero, obr: true, sec: 'Instauração' },
      { k: 'data_portaria', rot: 'Data da ' + (R.sigla === 'PCD' ? 'designação' : 'portaria'), tipo: 'date', obr: true, sec: 'Instauração', linha: 'Instauração' },
      { k: 'autoridade', rot: 'Autoridade delegante (posto, nome e função)', ph: 'Ten Cel PM NOME, Comandante do 34º BPM', obr: true, sec: 'Instauração', span: 2 },
      { k: 'data_recebimento', rot: 'Recebimento dos autos pelo encarregado', tipo: 'date', obr: true, sec: 'Instauração', linha: 'Recebimento' },
      R.termoAbertura ? { k: 'data_abertura', rot: 'Data do Termo de Abertura', tipo: 'date', sec: 'Instauração', linha: 'Abertura' } : null,
      { k: 'fl_portaria', rot: 'Folha da portaria', ph: '02', sec: 'Instauração' },
      { k: 'fls_iniciais', rot: 'Nº de folhas na abertura de vista inicial', ph: '05', sec: 'Instauração' },
      { k: 'reds', rot: 'REDS / documento de origem', sec: 'Fato' },
      { k: 'data_fato', rot: 'Data do fato', tipo: 'date', obr: true, sec: 'Fato', linha: 'Fato' },
      { k: 'hora_fato', rot: 'Hora do fato', tipo: 'time', sec: 'Fato' },
      { k: 'local_fato', rot: 'Local do fato', sec: 'Fato', span: 2 },
      { k: 'assunto', rot: 'Assunto (capa)', ph: 'ex.: suposta falta ao serviço', sec: 'Fato', span: 3 },
      { k: 'fato', rot: 'Descrição sucinta do fato (vai entre aspas no TAV/notificação)', tipo: 'textarea', obr: true, sec: 'Fato', span: 3 },
      { k: 'tipificacao', rot: 'Tipificação (CEDM)', ph: 'inciso VIII do art. 14', obr: true, sec: 'Fato' },
      { k: 'tipificacao_texto', rot: 'Texto do tipo (núcleo violado)', ph: 'deixar de providenciar medida contra irregularidade…', sec: 'Fato', span: 2 },
      { k: 'norma_complementar', rot: 'Norma complementar (c/c), se norma em branco', ph: 'art. 32, § 6º, da Res. Conj. 4.278/13', sec: 'Fato', span: 3 },
      { k: 'local_oitivas', rot: 'Local das oitivas', ph: 'Sala do NJD do 34º BPM', sec: 'Instrução', span: 2 },
      { k: 'data_tav_final', rot: 'Data da entrega do TAV final (RED)', tipo: 'date', sec: 'Defesa final', linha: 'TAV final' },
      { k: 'tipificacao_final', rot: 'Tipificação após instrução (mutatio libelli, se mudou)', sec: 'Defesa final', span: 2 },
      { k: 'fato_final', rot: 'Síntese do fato para o TAV final', tipo: 'textarea', sec: 'Defesa final', span: 3 },
      { k: 'fls_total', rot: 'Total de folhas dos autos', ph: '45', sec: 'Relatório e remessa' },
      { k: 'incidentes', rot: 'Incidentes processuais', tipo: 'textarea', ph: 'Não houve. / Sobrestado de … a … por …', sec: 'Relatório e remessa', span: 3 },
      { k: 'conclusao', rot: 'Conclusão', tipo: 'select', op: R.conclusoes, sec: 'Relatório e remessa', span: 3 },
      { k: 'sugestao', rot: 'Parecer / sugestão ao final', tipo: 'textarea', sec: 'Relatório e remessa', span: 3 },
      { k: 'prorrogado', rot: 'Prazo prorrogado?', tipo: 'select', op: ['', 'sim'], sec: 'Prazos' },
      { k: 'dias_sobrestado', rot: 'Dias sobrestados (soma)', tipo: 'number', sec: 'Prazos' }
    ].filter(Boolean);
  }
  var CONCLUSOES = ['', 'restou caracterizada a transgressão disciplinar', 'não restou caracterizada a transgressão disciplinar (arquivamento)',
    'há causa de justificação (art. 6º do CEDM)', 'há causa de absolvição (art. 7º do CEDM)', 'há indícios de crime militar e de transgressão disciplinar',
    'os fatos devem ser apurados em PAD / PADS / PAE'];

  function contextoComum(R) {
    return function (c, e) {
      var d = e.dados, n = (e.grupos.acusados || []).filter(function (x) { return x.nome; }).length;
      c.prazo_red = R.sigla === 'SAD' && n > 1 ? '10 (dez)' : '05 (cinco)';
      c.acusados_capa = c.acusados_capa; c.tipificacao_final = c.tipificacao_final || c.tipificacao; c.fato_final = c.fato_final || c.fato;
      c.incidentes = c.incidentes || 'Não houve incidentes processuais.';
      c.telefone_encarregado = c.encarregado_telefone || (A.unidade && A.unidade.telefone) || '';
      c.conclusao_texto = d.conclusao ? d.conclusao + ', ==fundamentar com base nas provas e indicar a capitulação exata (art., inciso, CEDM)==.' : '==conclusão fundamentada==.';
      if (!c.autoridade && c.cmt_posto_nome) c.autoridade = c.cmt_posto_nome;
    };
  }

  var LINK_SAD = 'https://www.bizudoencarregado.com.br/sad-sindic%C3%A2ncia-administrativa-disciplinar';
  var LINK_PCD = 'https://www.bizudoencarregado.com.br/pcd-processo-de-comunica%C3%A7%C3%A3o-disciplinar';

  // ---------------------------------------------------------- SAD
  var RS = { sigla: 'SAD', nomeProc: 'Sindicância Administrativa Disciplinar', enc: 'SINDICANTE', encMin: 'Sindicante', encCap: 'Sindicante',
    acu: 'SINDICADO', acuMin: 'Sindicado', acuCap: 'Sindicado', plural: true, autuacao: true, termoAbertura: true, tavInicial: false,
    ref: 'Portaria nº {portaria}', refCapa: 'PORTARIA Nº {portaria}', rotNumero: 'Portaria nº', phNumero: '000000/2026-SAD/34º BPM',
    baseSobrest: 'os arts. 273, § 1º, e 548 do MAPPA', conclusoes: CONCLUSOES,
    orig: { capa: '1m7GEKqufshY9DWJIfWalmMbQCvi20yy4', abertura: '1Es1pSc9nxQoI44E_1xz5uz9cbUiCOSX8', inicial: '11n7dcKHR3ab8SkDOt-hxyybh6cHk75jl',
      nottest: '1L-0vyqKZlV_4brPp4WmJol1ypcYFP5l9', notacomp: '151y215X_EnNilR_AXc8LADIg1eFROUJ1', depo: '1K9ycboIPihzPZAfEt39eqVKNNBWguP1Y',
      notint: '1AOfzzkR7_Aa4JI_xYkPQ8Zgt3AkgIMct', interr: '17DwP5bGYCRvxMy_RLKA5JDfT4AIkbjaq', tavfinal: '1EwDiWEiipsvqXcEFN4I_ZlRtlthE5W4_',
      recusa: '1XLGsIt0wvkrkS8YmlE73MstuCbn1RqhV', adhoc: '1qwuvIF840LmyW69j99cA3J-UIMrs18cI', notadhoc: '146YzzMjn7sVWMoV6r02Akk1RBoDPH8or',
      tavadhoc: '1v8PMpi6Z-aUfVafNc4czn8Sy_c8uDgKR', indefere: '1-Fonggfmk47eL2_HFKnuyxzUcJhBoD0i', juntada: '16bFfnQpBNUwq9KIk31C_OjiIYWYMJYz3',
      sobrest: '1UcqAxPAVOTPio8XbOh3CV9e5i83rQj2F', relatorio: '1XE-GyeCE5vM3H454hPwo3AlXDnDH616Z', remessa: '1S0XBNCZlCe79qZwMlsu_4OLE1HAylzpd' } };
  A.registrar({
    id: 'sad', sigla: 'SAD', nome: 'Sindicância Administrativa Disciplinar', grupo: 'Disciplinar', fase: 1, icone: '⚖️',
    descricao: 'Processo acusatório para transgressões de maior complexidade que não cabem no PCD.',
    fonte: LINK_SAD, drive: 'https://drive.google.com/drive/folders/1WIAZvAINRTRcc8wOmnB5ZTq42pXdwz5c',
    legislacao: ['CEDM – Lei Estadual nº 14.310/2002, arts. 11 a 15', 'MAPPA – Res. Conjunta nº 4.220/2012, arts. 283 a 316', 'ICCPM/BM nº 01/2014',
      'Of. Circ. nº 1.067.1.1/2023-CPM (interrogatório como último ato)', 'Of. Circ. nº 671/2023-CPM (silêncio)', 'Of. Circ. nº 00855.1.1/2024-CPM (notificações, TAV, oitivas, relatório e checklist)'],
    fonte_pt: 11, cab_ref: '', campos: campos(RS), grupos: grupos(RS), contexto: contextoComum(RS), oitivas: true, reds: true,
    prazos: [
      { rot: 'Conclusão da SAD (30 dias corridos do recebimento, art. 273)', de: 'data_recebimento', dias: 30, prorrog: 10 },
      { rot: 'Defesa prévia (2 dias úteis)', de: 'data_abertura', dias: 2, uteis: true, info: 'conta do dia útil seguinte à notificação' },
      { rot: 'RED finais (5 dias úteis; 10 com vários sindicados)', de: 'data_tav_final', dias: 5, uteis: true, diasVarios: 10 }
    ],
    modelos: construir(RS),
    fases: [
      { id: 'inst', titulo: 'Instauração', passos: [
        { id: 's01', modelo: 'capa', titulo: 'Autuação (capa – fl. 01)', quem: 'Sindicante', base: 'MAPPA; Manual de Elaboração de Documentos', oque: 'Fl. 01, datada no mesmo dia ou antes do Termo de Abertura.', erros: ['Listar todos os sindicados na capa (só o mais antigo + "e outros").'] },
        { id: 's02', titulo: 'Documentos recebidos da autoridade', quem: 'Autoridade delegante', base: 'MAPPA', oque: 'Portaria de instauração (fl. 02) e anexos: REDS, escalas, relatórios.' },
        { id: 's03', modelo: 'abertura', titulo: 'Termo de Abertura', quem: 'Sindicante', base: 'MAPPA', erros: ['Confundir Termo de Abertura com TAV.'] },
        { id: 's04', modelo: 'inicial', titulo: 'Notificação do sindicado – acusação e Defesa Prévia', quem: 'Sindicante', base: 'MAPPA art. 289, III', prazo: true,
          erros: ['Notificar sem descrever o fato e sem a capitulação no CEDM.', 'Nomear defensor ad hoc quando a defesa prévia (facultativa) não é apresentada.'] }
      ]},
      { id: 'instr', titulo: 'Instrução probatória', passos: [
        { id: 's05', modelo: 'notacomp', titulo: 'Notificação do sindicado para acompanhar as audições', quem: 'Sindicante', base: 'MAPPA; Of. Circ. 00855.1.1/2024' },
        { id: 's06', modelo: 'nottest', titulo: 'Notificação de testemunha', quem: 'Sindicante', base: 'MAPPA (24h de antecedência)', erros: ['Notificação sem data, horário e local.'] },
        { id: 's07', modelo: 'declara', titulo: 'Termo de declarações do reclamante/ofendido', quem: 'Sindicante', base: 'MAPPA', opcional: true, erros: ['Colher compromisso do ofendido.'] },
        { id: 's08', modelo: 'depo', titulo: 'Termo de depoimento de testemunha', quem: 'Sindicante', base: 'MAPPA', erros: ['Não registrar a palavra à defesa.', 'Ouvir testemunhas juntas.'] },
        { id: 's09', modelo: 'indefere', titulo: 'Ofício de indeferimento de pedido da defesa', quem: 'Sindicante', base: 'MAPPA', opcional: true },
        { id: 's10', modelo: 'juntada', titulo: 'Termo de juntada', quem: 'Sindicante', base: 'MAPPA', opcional: true },
        { id: 's11', modelo: 'notint', titulo: 'Notificação para interrogatório (48h)', quem: 'Sindicante', base: 'Of. Circ. 1.067.1.1/2023-CPM' },
        { id: 's12', modelo: 'interr', titulo: 'Termo de interrogatório (último ato da instrução)', quem: 'Sindicante', base: 'Of. Circ. 671/2023-CPM', erros: ['Digitar perguntas quando o sindicado opta pelo silêncio total.'] }
      ]},
      { id: 'defesa', titulo: 'Defesa final', passos: [
        { id: 's13', modelo: 'tavfinal', titulo: 'TAV final – RED', quem: 'Sindicante', base: 'MAPPA art. 302, § 1º', prazo: true, erros: ['Juntar documento depois das RED sem novo TAV.'] },
        { id: 's14', modelo: 'recusa', titulo: 'Termo de recusa / revelia', quem: 'Sindicante', base: 'MAPPA', opcional: true },
        { id: 's15', modelo: 'adhoc', titulo: 'Nomeação de defensor ad hoc', quem: 'Sindicante', base: 'MAPPA', opcional: true },
        { id: 's16', modelo: 'notadhoc', titulo: 'Notificação da nomeação de defensor ad hoc', quem: 'Sindicante', base: 'MAPPA', opcional: true },
        { id: 's17', modelo: 'tavadhoc', titulo: 'TAV ao defensor ad hoc', quem: 'Sindicante', base: 'MAPPA', opcional: true }
      ]},
      { id: 'final', titulo: 'Relatório e remessa', passos: [
        { id: 's18', modelo: 'sobrest', titulo: 'Sobrestamento / prorrogação / dessobrestamento', quem: 'Sindicante', base: 'MAPPA arts. 273 e 548', opcional: true },
        { id: 's19', modelo: 'relatorio', titulo: 'Relatório final', quem: 'Sindicante', base: 'MAPPA; ICCPM/BM 01/2014', erros: ['Transcrever depoimentos em vez de sintetizar.', 'Deixar tese da defesa sem resposta.', 'Propor advertência/repreensão verbal (art. 10 do CEDM).'] },
        { id: 's20', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Sindicante', base: 'MAPPA', erros: ['Contar o próprio ofício no total de folhas.'] }
      ]}
    ],
    barema: ['Folhas numeradas no canto superior direito; versos com "v"; versos em branco com "EM BRANCO"', 'Sem marca-texto, sublinhado ou destaques',
      'Rawline/Arial 11, texto justificado, cabeçalho completo só na 1ª folha', 'Capa com o sindicado mais antigo ("e outros")', 'Termo de Abertura após portaria e anexos',
      'Notificação com fato e capitulação no CEDM e entrega dos autos', 'Testemunhas notificadas com 24h; interrogatório com 48h', 'Palavra à defesa registrada em todas as oitivas',
      'Interrogatório como último ato da instrução', 'TAV final com prazo correto (5 ou 10 dias úteis)', 'Nenhuma juntada após as RED sem novo TAV',
      'Relatório enfrenta todas as teses da defesa', 'Ofício de remessa com total de folhas (sem contar o ofício)']
  });

  // ---------------------------------------------------------- PCD
  var RP = { sigla: 'PCD', nomeProc: 'Processo de Comunicação Disciplinar', enc: 'ENCARREGADO DO PROCESSO', encMin: 'Encarregado', encCap: 'Encarregado',
    acu: 'COMUNICADO', acuMin: 'Comunicado', acuCap: 'Comunicado', plural: false, autuacao: false, termoAbertura: false, tavInicial: true, interrogatorioExcepcional: true,
    ref: 'despacho de PCD nº {portaria}', refCapa: 'PCD Nº {portaria}', rotNumero: 'Nº do PCD (despacho)', phNumero: '000.000/26 – 34º BPM',
    baseSobrest: 'o art. 548 do MAPPA', conclusoes: CONCLUSOES,
    orig: { capa: '1JQh1eT5u2FywcrbhBj3EWxJiTchHsMJ_', inicial: '13hPkkFxwKp2V_uINojHHBldYG7pbOG3j', nottest: '1wi5eQ6UrZvBPI21BqcBtZ7uU6kL1Q0JF',
      notacomp: '1aKyK1G17PlPSkepVqGMhOI1yiqNNi9or', depo: '1DiojeWFlslizcMX1b0vqd1I0XP8ngOAI', notint: '1qyR3KYsWOscEFbQJqOdWbrpEy2BQQQ1F',
      interr: '', tavfinal: '12HlztCkSBCd6qF7tPHZS4PG1f1l8chLa', recusa: '1XLGsIt0wvkrkS8YmlE73MstuCbn1RqhV', adhoc: '1qwuvIF840LmyW69j99cA3J-UIMrs18cI',
      notadhoc: '146YzzMjn7sVWMoV6r02Akk1RBoDPH8or', tavadhoc: '1EjMz-pL8a8lWUsd4s6awjXL2gNGnsFTL', indefere: '1-Fonggfmk47eL2_HFKnuyxzUcJhBoD0i',
      juntada: '', sobrest: '1UcqAxPAVOTPio8XbOh3CV9e5i83rQj2F', relatorio: '1rAXbi7bFErLvlNiNXjw62bMnB4RX8ERNgzW4_va3xhI', remessa: '1aJE1_AIq-O5ltinjIqZLCfrRMmcBEjJk' } };
  var MP = construir(RP); delete MP.notadhoc.por; MP.notadhoc.por = 'acusados';
  A.registrar({
    id: 'pcd', sigla: 'PCD', nome: 'Processo de Comunicação Disciplinar', grupo: 'Disciplinar', fase: 1, icone: '📝',
    descricao: 'Apuração de transgressão disciplinar a partir de Comunicação Disciplinar, com TAV para alegações de defesa.',
    fonte: LINK_PCD, drive: 'https://drive.google.com/drive/folders/1eZ5628n2ppbIIUbIC49rZH5jssPm7Lxe',
    legislacao: ['CEDM – Lei Estadual nº 14.310/2002, arts. 11 a 15', 'MAPPA, arts. 37 a 50 (PCD)', 'ICCPM/BM nº 01/2014 (tipificação, art. 78)',
      'Of. Circ. nº 00855.1.1/2024-CPM (notificações, TAV, oitivas, relatório e checklists)', 'ICCPM/BM nº 08/2022 (videoconferência)'],
    fonte_pt: 11, cab_ref: '', campos: campos(RP), grupos: grupos(RP), contexto: contextoComum(RP), oitivas: true, reds: true,
    prazos: [
      { rot: 'Conclusão do PCD (15 dias corridos, prorrogáveis por 10)', de: 'data_recebimento', dias: 15, prorrog: 10 },
      { rot: 'Alegações de defesa (5 dias úteis)', de: 'data_tav_inicial', dias: 5, uteis: true },
      { rot: 'RED finais (5 dias úteis)', de: 'data_tav_final', dias: 5, uteis: true }
    ],
    modelos: MP,
    fases: [
      { id: 'inst', titulo: 'Abertura e defesa inicial', passos: [
        { id: 'c01', modelo: 'capa', titulo: 'Capa', quem: 'Encarregado', base: 'MAPPA', oque: 'Identifique com o nº do processo. Não há termo de autuação.' },
        { id: 'c02', modelo: 'inicial', titulo: 'TAV inicial – Alegações de Defesa', quem: 'Encarregado', base: 'MAPPA arts. 37 a 50', prazo: true,
          erros: ['Abrir vista sem descrição do fato e sem tipificação.', 'Não informar o total e a numeração das folhas.'] },
        { id: 'c03', modelo: 'recusa', titulo: 'Termo de recusa / revelia (fase inicial)', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'c04', modelo: 'adhoc', titulo: 'Nomeação de defensor ad hoc', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'c05', modelo: 'notadhoc', titulo: 'Notificação da nomeação de defensor ad hoc', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'c06', modelo: 'tavadhoc', titulo: 'TAV ao defensor ad hoc', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'c07', titulo: 'Análise da defesa', quem: 'Encarregado', base: 'MAPPA itens 11.1 e 11.2', oque: 'Justificação/absolvição provada de plano: relatório de arquivamento, sem RED final. Confissão ou prova suficiente: relatório tipificando, sem RED final. Caso contrário, instrução.' }
      ]},
      { id: 'instr', titulo: 'Instrução', passos: [
        { id: 'c08', modelo: 'notacomp', titulo: 'Notificação do comunicado para acompanhar as audições', quem: 'Encarregado', base: 'MAPPA' },
        { id: 'c09', modelo: 'nottest', titulo: 'Notificação de testemunha', quem: 'Encarregado', base: 'MAPPA (24h)' },
        { id: 'c10', modelo: 'declara', titulo: 'Termo de declarações do reclamante/vítima', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'c11', modelo: 'depo', titulo: 'Termo de depoimento de testemunha', quem: 'Encarregado', base: 'MAPPA', erros: ['Inverter a ordem (processo antes da defesa) sem justificar.'] },
        { id: 'c12', modelo: 'indefere', titulo: 'Ofício de indeferimento de pedido da defesa', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'c13', modelo: 'notint', titulo: 'Notificação para interrogatório (excepcional)', quem: 'Encarregado', base: 'MAPPA', opcional: true },
        { id: 'c14', modelo: 'interr', titulo: 'Termo de interrogatório (excepcional)', quem: 'Encarregado', base: 'MAPPA', opcional: true }
      ]},
      { id: 'final', titulo: 'Defesa final, relatório e remessa', passos: [
        { id: 'c15', modelo: 'tavfinal', titulo: 'TAV final – RED', quem: 'Encarregado', base: 'MAPPA item 12.1', prazo: true },
        { id: 'c16', modelo: 'sobrest', titulo: 'Sobrestamento / prorrogação / dessobrestamento', quem: 'Encarregado', base: 'MAPPA art. 548', opcional: true },
        { id: 'c17', modelo: 'relatorio', titulo: 'Relatório', quem: 'Encarregado', base: 'MAPPA', erros: ['Deixar tese da defesa sem resposta.'] },
        { id: 'c18', modelo: 'remessa', titulo: 'Ofício de remessa', quem: 'Encarregado', base: 'MAPPA' }
      ]}
    ],
    barema: ['Folhas numeradas cronologicamente; versos com "v"', 'TAV inicial com fato sucinto e capitulação no CEDM', 'Total e numeração das folhas no TAV',
      'Duas vias do TAV com ciente manuscrito', 'Prazo de 5 dias úteis respeitado', 'Testemunhas: máx. 3 do processo e 3 da defesa',
      'Palavra à defesa registrada em todas as oitivas', 'TAV final quando persistem indícios', 'Novo TAV após qualquer juntada pós-RED',
      'Relatório: fatos, provas, defesa e conclusão', 'Ofício de remessa como última folha']
  });
  // PCD: o TAV inicial usa data própria
  A.PROCS.pcd.campos.splice(4, 0, { k: 'data_tav_inicial', rot: 'Data da entrega do TAV inicial', tipo: 'date', sec: 'Instauração', linha: 'TAV inicial' });
})();
