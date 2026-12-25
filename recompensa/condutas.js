/* Proposta de Recompensa: texto pronto sem IA e sem digitar.
   - Liga cada militar às frases do REDS que falam da viatura dele (prova).
   - Oferece frases prontas por função e por resultado; só aparece resultado que o documento registra.
   - Escreve a descrição do fato, a conduta de cada um e as justificativas dos quesitos. Nada é enviado. */
(function () {
  'use strict';
  var B = function (s) { return window.RedsR.base(s); };
  var tr = function (s) { return String(s || '').trim(); };

  /* ---------- funções ---------- */
  var FUNC = {
    comandante: ['Comandante da guarnição', 'comandante da guarnição'],
    motorista: ['Motorista da viatura', 'motorista da viatura'],
    patrulheiro: ['Patrulheiro', 'patrulheiro da guarnição'],
    cpu: ['Coordenador do Policiamento da Unidade (CPU)', 'Coordenador do Policiamento da Unidade (CPU)'],
    apoio: ['Guarnição de apoio', 'integrante da guarnição de apoio'],
    inteligencia: ['Serviço de inteligência', 'integrante do serviço de inteligência'],
    cao: ['Condutor de cão', 'condutor de cão policial'],
    admin: ['Função administrativa', 'responsável pela atividade administrativa']
  };
  var POSTO = ['Sd PM', 'Cb PM', '3º Sgt PM', '2º Sgt PM', '1º Sgt PM', 'Subten PM', 'Cad PM', 'Asp Of PM', '2º Ten PM', '1º Ten PM', 'Cap PM', 'Maj PM', 'Ten Cel PM', 'Cel PM'];
  /* o REDS não traz a função: sugere pela graduação dentro de cada viatura; o usuário confirma */
  function sugerirFuncoes(mils, tipo) {
    var g = {};
    mils.forEach(function (m) { if (m.func && m.func.length) return; if (tipo === 'administrativa') { m.func = ['admin']; return; } var k = m.prefixo || m.vtr || (m.guarnicao ? 'x' : ''); if (!k) { m.func = []; return; } (g[k] = g[k] || []).push(m); });
    Object.keys(g).forEach(function (k) {
      var l = g[k].slice().sort(function (a, b) { return POSTO.indexOf(b.grad) - POSTO.indexOf(a.grad); });
      l.forEach(function (m, i) { m.func = [i === 0 ? (m.cpu ? 'cpu' : 'comandante') : i === l.length - 1 ? 'motorista' : 'patrulheiro']; m.funcSug = true; });
    });
  }

  /* ---------- o caso: resultados somados de todos os documentos ---------- */
  function caso(S) {
    var ds = (S.docs || []).filter(function (d) { return d.ehReds; }), c = { docs: ds, presos: 0, adol: 0, bens: [], r: {} };
    ds.forEach(function (d) { c.presos = Math.max(c.presos, d.presos || 0); c.adol = Math.max(c.adol, d.adolescentes || 0); (d.bens || []).forEach(function (b) { if (/recuperad|apreendid|arrecadad|localizad/.test(b.sit) && !c.bens.some(function (x) { return x.d === b.d; })) c.bens.push(b); }); });
    window.RedsR.resultados([S.doc, S.fato].filter(Boolean).join('\n')).forEach(function (x) { c.r[x.k] = x.sim; });
    if (c.presos || c.adol) c.r.prisao = true;
    if (c.bens.some(function (b) { return /recuperad/.test(b.sit); })) c.r.recuperacao = true;
    var h = B(ds.map(function (d) { return d.hist; }).join(' ') + ' ' + tr(S.fato));
    c.pl = c.presos + c.adol > 1 || (!(c.presos + c.adol) && /\b(autores|suspeitos|infratores)\b/.test(h));
    c.subtraido = /\b(furto|roubo|furtad|roubad|subtra)/.test(h + ' ' + B(S.natureza));
    c.nat = tr(S.natureza).toLowerCase();
    return c;
  }
  function aut(c, t) { var p = c.pl; return t.replace(/\{o\}/g, p ? 'os autores' : 'o autor').replace(/\{ao\}/g, p ? 'aos autores' : 'ao autor').replace(/\{do\}/g, p ? 'dos autores' : 'do autor').replace(/\{no\}/g, p ? 'nos autores' : 'no autor').replace(/\{lhe\}/g, p ? 'lhes' : 'lhe').replace(/\{est\}/g, p ? 'estavam' : 'estava').replace(/\{sub\}/g, c.subtraido ? 'subtraídos' : 'relacionados ao fato').replace(/\{preso\}/g, p ? 'os presos' : 'o preso'); }

  /* ---------- frases prontas. f: funções; r: resultado exigido; doc: termos que provam no REDS; q: quesito que sustenta; p: peso na justificativa ---------- */
  var OP = [
    { id: 'inicial', p: 2, doc: /\b(colhid\w+ as informac\w+|colheu|colheram|informacoes iniciais|em contato com|depar\w+ com a (vitima|testemunha))/g, t: ['Compareceu ao local do fato e participou da coleta das informações iniciais', 'Esteve no local do fato e reuniu as primeiras informações que orientaram as diligências'] },
    { id: 'rastreou', p: 7, doc: /\b(rastreamento|rastrear\w*|rastre(?:ou|aram)|diligencias|buscas? (?:nas|pel[ao]s?) (?:imediac\w+|proximidades|regiao))/g, t: ['Realizou rastreamento nas imediações à procura {do}', 'Atuou no rastreamento iniciado logo após o recebimento das informações'] },
    { id: 'localizou', r: 'prisao', p: 9, doc: /\b(localiz\w+ e abord\w+|abord(?:ou|aram) (?:os?|as?) (?:autor|suspeit|infrator|individuo)\w*|(?:autor|suspeit|infrator|individuo)\w*[^.]{0,60}(?:localizad|abordad|alcancad)[oa]s?)/g, t: ['Localizou e abordou {o}{posse}', 'Participou da localização e da abordagem {do}{posse}'] },
    { id: 'prendeu', r: 'prisao', p: 10, resp: 1, doc: /\b(deu voz de prisao|deram voz de prisao|prendeu|prenderam|efetu\w+ a prisao)\b/g, t: ['Foi o responsável pela prisão {do}, com a ciência dos direitos constitucionais', 'Respondeu pela prisão {do} e pela garantia dos direitos constitucionais no ato'] },
    { id: 'conteve', r: 'prisao', p: 6, doc: /\b(conteve|contiveram|contencao|imobiliz(?:ou|aram)|algem(?:ou|aram))\b/g, t: ['Participou da contenção e da busca pessoal {no}', 'Atuou na contenção {do} e na revista pessoal'] },
    { id: 'recuperou', r: 'recuperacao', p: 8, doc: /\b(recuper(?:ou|aram)|logr\w+ (?:exito )?(?:em )?recuperar)\b/g, t: ['Contribuiu para a recuperação dos bens {sub}', 'Atuou na recuperação dos bens {sub}, reduzindo o prejuízo da vítima'] },
    { id: 'guardou', r: ['apreensao', 'recuperacao'], p: 4, doc: /\b(apreendeu|apreenderam|arrecadou|arrecadaram)\b/g, t: ['Arrecadou os materiais e os manteve sob guarda até a entrega na delegacia', 'Zelou pela guarda dos materiais arrecadados até a entrega à Polícia Civil'] },
    { id: 'persegue', r: 'perseguicao', p: 8, doc: /\b(persegu(?:iu|iram|icao)|acompanhamento|cerco|bloqueio)\b/g, t: ['Participou do acompanhamento e do cerco que impediram a fuga', 'Atuou no cerco montado durante a fuga {do}'] },
    { id: 'confronto', r: 'disparo', p: 10, q: ['eo_risco', 'eo_audacia'], doc: /\b(troca de tiros|confronto|alvejad\w+|efetu\w+ disparos?)\b/g, t: ['Atuou sob risco à própria vida durante o confronto armado', 'Manteve a ação policial mesmo exposto a disparos de arma de fogo'] },
    { id: 'arma', r: 'arma', p: 9, q: ['eo_risco'], doc: /\b(apreend\w+|localiz\w+|arrecad\w+)[^.]{0,60}\b(arma|revolver|pistola|municoes|municao)\b/g, t: ['Localizou e apreendeu a arma de fogo relacionada ao fato', 'Atuou na localização e na apreensão da arma de fogo'] },
    { id: 'droga', r: 'droga', p: 9, doc: /\b(apreend\w+|localiz\w+|arrecad\w+)[^.]{0,60}\b(droga|entorpecente|maconha|cocaina|crack)\w*/g, t: ['Localizou e apreendeu as substâncias entorpecentes', 'Atuou nas buscas que resultaram na apreensão das drogas'] },
    { id: 'socorreu', r: 'socorro', p: 10, doc: /\b(socorr\w+|primeiros socorros|resgat\w+|reanimacao)\b/g, t: ['Prestou socorro à vítima e acompanhou o encaminhamento ao atendimento médico', 'Atuou no socorro à vítima até a entrega aos cuidados médicos'] },
    { id: 'sinais', r: 'adulteracao', p: 8, q: ['eo_inteligencia'], doc: /\b(adulter\w+|clonad\w+|sina(?:l|is) identificador\w*)\b/g, t: ['Percebeu os sinais de adulteração do veículo durante a verificação', 'Constatou, na vistoria, a adulteração dos sinais identificadores'] },
    { id: 'cmd1', f: ['comandante'], p: 5, t: ['Comandou a guarnição e dividiu as tarefas entre os integrantes', 'Distribuiu as tarefas e conduziu a atuação da equipe'] },
    { id: 'cmd2', f: ['comandante', 'cpu'], p: 5, q: ['eo_inteligencia'], t: ['Definiu a forma da abordagem e o posicionamento dos policiais', 'Planejou a abordagem de acordo com o risco e o local'] },
    { id: 'cmd3', f: ['comandante', 'cpu'], p: 3, t: ['Acompanhou a ocorrência até o encerramento na delegacia', 'Permaneceu à frente das providências até a entrega na delegacia'] },
    { id: 'cpu1', f: ['cpu'], p: 6, t: ['Coordenou as guarnições empenhadas e orientou a distribuição das equipes', 'Exerceu a coordenação das viaturas empenhadas no atendimento'] },
    { id: 'mot1', f: ['motorista'], p: 5, t: ['Conduziu a viatura com rapidez e segurança durante o atendimento', 'Dirigiu a viatura de forma segura, garantindo a pronta resposta'] },
    { id: 'mot2', f: ['motorista'], p: 4, t: ['Posicionou a viatura de modo a apoiar a abordagem', 'Empregou a viatura como apoio e proteção à equipe na abordagem'] },
    { id: 'mot3', f: ['motorista', 'patrulheiro', 'apoio'], p: 3, t: ['Manteve a segurança do perímetro enquanto a equipe atuava', 'Fez a vigilância do entorno durante a intervenção'] },
    { id: 'pat1', f: ['patrulheiro', 'apoio', 'cao'], p: 5, t: ['Fez a segurança dos companheiros durante a abordagem', 'Garantiu a cobertura da equipe no momento da abordagem'] },
    { id: 'pat2', f: ['patrulheiro', 'apoio', 'cao'], p: 5, t: ['Realizou buscas no local e nas proximidades', 'Vistoriou o local e o entorno à procura de materiais de interesse'] },
    { id: 'apo1', f: ['apoio'], p: 5, t: ['Apoiou a guarnição principal e reforçou a presença policial no local', 'Reforçou o efetivo no local em apoio à guarnição principal'] },
    { id: 'int1', f: ['inteligencia'], p: 7, q: ['eo_inteligencia'], t: ['Levantou informações que orientaram a localização {do}', 'Reuniu e repassou dados que direcionaram as diligências'] },
    { id: 'cao1', f: ['cao'], p: 7, t: ['Conduziu o cão policial nas buscas', 'Empregou o cão policial na varredura do local'] },
    { id: 'relat', rel: 1, p: 3, t: ['Redigiu o REDS e relacionou os envolvidos e os materiais', 'Foi o relator do REDS, com o registro dos envolvidos e dos materiais'] },
    { id: 'entrega', r: 'prisao', p: 3, t: ['Apresentou {preso} e os materiais à autoridade de polícia judiciária', 'Conduziu {preso} e os materiais à delegacia para as providências legais'] },
    { id: 'algema', r: 'prisao', p: 2, t: ['Fez a escolta {do} até a delegacia', 'Cuidou da segurança na condução {do}'] },
    { id: 'cerco', p: 5, t: ['Auxiliou no fechamento das rotas de fuga com base nas informações da rede de rádio', 'Atuou no cerco das vias próximas conforme os dados irradiados'] },
    { id: 'suspeita', p: 6, q: ['eo_inteligencia'], t: ['Percebeu a atitude suspeita e alertou a equipe', 'Identificou comportamento suspeito e comunicou de imediato à equipe'] },
    { id: 'preserva', p: 2, t: ['Preservou o local e orientou a vítima e as testemunhas', 'Prestou orientação à vítima e às testemunhas e preservou o local'] }
  ];
  var ELO = [
    { id: 'e1', p: 5, q: ['eo_voluntaria'], t: ['Agiu por iniciativa própria, de forma consciente e voluntária', 'Tomou a iniciativa da ação de modo consciente e voluntário'] },
    { id: 'e2', p: 9, q: ['eo_risco'], t: ['Expôs-se a risco à própria integridade física durante a ação', 'Assumiu risco concreto à integridade física para concluir a ação'] },
    { id: 'e3', p: 8, q: ['eo_audacia'], t: ['Demonstrou coragem acima do comum e alcançou pleno êxito na ação', 'Agiu com audácia e coragem, com pleno sucesso no resultado'] },
    { id: 'e4', p: 7, q: ['eo_inteligencia'], t: ['Usou as informações disponíveis para planejar a ação, o que levou ao resultado', 'Planejou a ação com perspicácia a partir dos dados levantados'] }
  ];
  var ADM = [
    { id: 'a1', p: 8, q: ['ea_criacao'], t: ['Criou rotina ou ferramenta de trabalho de alta complexidade, com dedicação além do normal e pleno sucesso', 'Desenvolveu solução própria, de grande dificuldade, com dedicação além do normal e pleno sucesso'] },
    { id: 'a2', p: 8, q: ['ea_inovacao'], t: ['Inovou na forma de executar o serviço, com solução complexa e pleno sucesso', 'Introduziu método novo e complexo no serviço, com pleno sucesso'] },
    { id: 'a3', p: 7, q: ['ea_execucao'], t: ['Executou tarefa de extrema dificuldade e complexidade até a conclusão, com pleno sucesso', 'Concluiu com pleno sucesso trabalho de extrema dificuldade e complexidade'] },
    { id: 'a4', p: 9, q: ['ea_alem_unidade'], t: ['Produziu resultado aproveitado também por outras Unidades', 'Teve o trabalho adotado além da própria Unidade'] },
    { id: 'a5', p: 6, t: ['Organizou processos e reduziu pendências da seção', 'Colocou em dia as demandas da seção e padronizou as rotinas'] },
    { id: 'a6', p: 6, t: ['Dedicou-se além da jornada normal para cumprir o trabalho no prazo', 'Empenhou-se fora do horário de expediente para concluir o trabalho'] },
    { id: 'a7', p: 6, t: ['Planejou e coordenou evento ou instrução de interesse da Unidade', 'Esteve à frente do planejamento e da execução de evento ou instrução da Unidade'] },
    { id: 'a8', p: 5, t: ['Orientou e capacitou outros militares no desempenho da atividade', 'Compartilhou conhecimento e treinou militares da Unidade'] }
  ];

  /* ---------- prova: frases do REDS que falam da viatura (ou do nome) do militar ---------- */
  var ABR = /\b(n|art|sr|sra|dr|dra|av|r|sgt|sd|cb|ten|cap|cel|maj|asp|vtr|km|gu|cia|pel)\.$/i;
  function frases(t) { var out = []; String(t || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9"“\[])/).forEach(function (f) { if (out.length && ABR.test(out[out.length - 1])) out[out.length - 1] += ' ' + f; else if (tr(f)) out.push(f); }); return out; }
  function frasesDe(m, c) {
    var out = [];
    c.docs.forEach(function (d) {
      var x = d.militares.filter(function (y) { return y.num === m.num; })[0]; if (!x) return;
      var vs = d.viaturas || [], sob = B(x.nome).split(' ').filter(function (p) { return p.length > 3; });
      frases(d.hist).forEach(function (f) {
        var b = B(f), cit = vs.filter(function (v) { return b.indexOf(v.prefixo) >= 0; }).map(function (v) { return v.prefixo; }); if (d.cpu && /\bcpu\b/.test(b) && cit.indexOf(d.cpu) < 0) cit.push(d.cpu);
        var nome = sob.some(function (p) { return new RegExp('\\b(?:sd|cb|sgt|ten|asp|cap|maj|soldado|cabo|sargento|tenente|aspirante|capitao|militar)\\b[ .\\w]{0,14}\\b' + p + '\\b').test(b); });
        if (nome || x.prefixo && cit.indexOf(x.prefixo) >= 0 || !cit.length && x.vtr && vs.length < 2 && /\b(guarnicao|equipe|militares|policiais|viatura)\b/.test(b)) out.push(f);
      });
    });
    return out;
  }
  function trecho(f, re) { var a = window.RedsR.achar(f, re); if (!a) return ''; var i = Math.max(0, a.i - 60), s = f.slice(i, a.i + 90); return (i ? '…' : '') + s.replace(/^\S*\s/, i ? '' : '$&') + (a.i + 90 < f.length ? '…' : ''); }

  /* opções de um militar: [{id, t, doc, trecho, q, p}], as provadas primeiro */
  function opcoes(m, S, c, rec) {
    c = c || caso(S); var fs = frasesDe(m, c), fun = m.func || [], v = m.v ? 1 : 0;
    var L = (S.tipo === 'administrativa' ? ADM : rec === 'elogio' ? OP.concat(ELO) : OP).filter(function (o) {
      if (o.rel && !m.relator) return false; if (o.f && !o.f.some(function (x) { return fun.indexOf(x) >= 0; })) return false;
      return !o.r || [].concat(o.r).some(function (k) { return c.r[k]; });
    }).map(function (o) {
      var x = { id: o.id, q: o.q || [], p: o.p, doc: false, trecho: '', pap: !!o.f };
      if (o.doc) fs.some(function (f) { var a = trecho(f, o.doc); if (a) { x.doc = true; x.trecho = a; x.f = f; } return !!a; });
      if (o.resp && m.prendeu) { x.doc = true; x.trecho = 'consta como responsável pela prisão/apreensão'; }
      if (o.rel) { x.doc = true; x.trecho = 'consta como relator da ocorrência'; }
      if (o.id === 'recuperou' && !x.doc) fs.some(function (f) { var a = trecho(f, /\bposse d\w+ [^.]{0,30}(furtad|roubad|subtraid)\w*/g); if (a) { x.doc = true; x.trecho = a; } return !!a; });
      var tt = o.resp && !m.prendeu ? ['Participou da prisão {do} e da ciência dos direitos constitucionais', 'Atuou na prisão {do}, com a comunicação dos direitos constitucionais'] : o.t;
      var pos = x.f && /\bposse d\w+ [^.]{0,30}(furtad|roubad|subtraid)/.test(B(x.f)) ? aut(c, ', que {est} na posse dos materiais {sub}') : '';
      x.t = aut(c, tt[v] || tt[0]).replace('{posse}', pos); return x;
    });
    (m.ia || []).forEach(function (o, i) { L.push({ id: 'ia' + i, t: tr(o.t).replace(/\.$/, ''), doc: !!o.ok, trecho: o.ok ? o.trecho : '', q: [], p: 8, ia: true }); });
    var ord = function (o) { return o.doc ? 0 : o.pap || /^(e|a)\d/.test(o.id) ? 1 : 2; };
    return L.map(function (o, i) { return [ord(o), i, o]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
  }
  function marcadas(m, S, c, rec) { return opcoes(m, S, c, rec).filter(function (o) { return (m.sel || {})[o.id]; }); }
  function funcTxt(m) { var l = (m.func || []).map(function (k) { return FUNC[k] ? FUNC[k][1] : k; }); return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
  /* conduta individual */
  function conduta(m, S, c, rec) {
    var ms = marcadas(m, S, c, rec); if (!ms.length) return '';
    var f = funcTxt(m), vt = S.tipo !== 'administrativa' && m.prefixo ? 'integrou a equipe da viatura prefixo ' + m.prefixo : '', ini = f ? 'Na função de ' + f + ', ' : '';
    if (ini && vt) return ini + vt + '. ' + ms.map(function (o) { return o.t + '.'; }).join(' ');
    var p = ms[0].t; return (ini ? ini + p.charAt(0).toLowerCase() + p.slice(1) : vt ? 'Integrou' + vt.slice(8) + '. ' + p : p) + '.' + ms.slice(1).map(function (o) { return ' ' + o.t + '.'; }).join('');
  }

  /* ---------- texto normal a partir do histórico em maiúsculas ---------- */
  var SIG = 'UFMG PMMG CPU VP VTR RP REDS SAMU UPA BH MG BR PM PC PRF CPF RG CNH CRLV GPS BPM CIA ROTAM ROCCA GER BOPE COPOM CIAD CAD CEASA UBS SUV TV DVD GM VW LG HP JBL SP RJ ES GO DF'.split(' '), ACENTO = { conexoes: 'conexões', televisao: 'televisão', municao: 'munição', municoes: 'munições', veiculo: 'veículo', veiculos: 'veículos', substancia: 'substância', maquina: 'máquina', eletronico: 'eletrônico', eletronicos: 'eletrônicos', bateria: 'bateria', computador: 'computador', cartao: 'cartão', cartoes: 'cartões', relogio: 'relógio', oculos: 'óculos', fogao: 'fogão', botijao: 'botijão', calca: 'calça', tenis: 'tênis', camera: 'câmera', cameras: 'câmeras', revolver: 'revólver', cocaina: 'cocaína', porcao: 'porção', porcoes: 'porções', dolar: 'dólar' };
  var MARCAS = 'samsung dell apple iphone motorola xiaomi philco sony honda fiat volkswagen chevrolet ford toyota hyundai yamaha renault nissan jeep peugeot citroen taurus glock rossi lenovo acer asus positivo multilaser nokia makita bosch dewalt stihl electrolux brastemp consul gol uno palio onix corsa celta civic corolla hilux strada'.split(' ');
  var LUG = /^(avenida|av|rua|alameda|praca|rodovia|travessa|beco|bairro|regional|vila|aglomerado|parque|viaduto|conjunto|hospital|shopping|estacao|corrego|municipio|cidade)$/, PAR = /^(com|na|no|nas|nos|em|onde|quando|foi|que|a|o|as|os|e|para|por|ao|aos|altura|proximo|esquina|sentido|sendo|numero|n|local|havia|momento|pela|pelo|sem|vitima|autor|autora|testemunha|publica|publico|citada|citado|supracitad[ao]|acima|houve|estava|proximidades|qual|apos|deste|desta|dest[ae]|dess[ae]|dele|dela)$/;
  function maius(p) { return p.replace(/^([^A-Za-zÀ-ú]*)([a-zà-ú])/, function (_, a, b) { return a + b.toUpperCase(); }); }
  function normal(t, S) {
    t = String(t || ''); var letras = t.replace(/\[[^\]]*\]|[^A-Za-zÀ-ú]/g, ''), up = letras.replace(/[^A-ZÀ-Ú]/g, '').length; if (!letras || up / letras.length < 0.6) return t;
    var conh = (S.docs || []).map(function (d) { return d.local; }).concat(S.local || '').join(' ').split(/[\s,\/]+/).map(B).filter(function (x) { return x.length > 3 && !/^(avenida|rua|praca|rodovia)$/.test(x); });
    var w = t.split(' '), ult = 0; // ult: quantas palavras seguintes ainda podem ser nome de lugar
    return w.map(function (p, i) {
      if (/^\[|\]$/.test(p)) { ult = 0; return p; }
      var nu = p.replace(/[^A-Za-zÀ-ú0-9]/g, ''), b = B(nu), fim = /[,.;:)]$/.test(p), l = p.toLowerCase(), out = l;
      if (SIG.indexOf(nu.toUpperCase()) >= 0 && nu === nu.toUpperCase() && b !== 'es') out = p;
      else if (ult > 0 && b) { if (PAR.test(b)) ult = 0; else if (/^(da|de|do|das|dos)$/.test(b)) { var nx = B(String(w[i + 1] || '').replace(/[^A-Za-zÀ-ú]/g, '')); if (!nx || PAR.test(nx)) ult = 0; } else { out = maius(l); ult--; } }
      else if (conh.indexOf(b) >= 0 || MARCAS.indexOf(b) >= 0) out = maius(l);
      if (fim) ult = 0; else if (LUG.test(b)) { ult = 4; if (/^(avenida|av|rua|alameda|praca|rodovia|travessa|beco)$/.test(b) && w[i + 1] && !PAR.test(B(w[i + 1].replace(/\W/g, ''))) && !/^\[/.test(w[i + 1])) out = maius(l); }
      return out;
    }).join(' ').replace(/(^|[.!?]\s+)([a-zà-ú])/g, function (_, a, c) { return a + c.toUpperCase(); }).replace(/polícia (militar|civil|federal|penal)/g, function (_, a) { return 'Polícia ' + maius(a); });
  }
  /* rótulos de civis viram palavras comuns; nenhum nome fica no texto */
  function semRotulo(t) {
    return t.replace(/,?\s*(?:posteriormente |depois )?(?:identificad[oa]s?|qualificad[oa]s?)(?: posteriormente)? (?:como|por|como sendo)(?: sendo)?(?: [oa])? ?\[[^\]]+\],?/gi, ',').replace(/,? (?:de nome|chamad[oa]|nome) \[[^\]]+\]/gi, '')
      .replace(/\b((?:o|a|os|as|ao|do|da|no|na|pelo|pela|à) )?(autor|autora|vítima|testemunha|solicitante|envolvid[oa]|suspeito|infrator),? \[(?:autor|vítima|testemunha|solicitante|envolvido) \d+\]/gi, function (_, a, b) { return (a || '') + b; })
      .replace(/\b(senhora?|sra?\.?) \[(autor|vítima|testemunha|solicitante|envolvido) \d+\]/gi, '$2')
      .replace(/\b(o|a|ao|à|do|da|no|na|pelo|pela|de|por|com|e|em) \[(autor|vítima|testemunha|solicitante|envolvido) \d+\]/gi, function (_, a, b) { var fem = /vítima|testemunha/.test(b), k = a.toLowerCase(), M = fem ? { o: 'a', ao: 'à', 'do': 'da', no: 'na', pelo: 'pela', de: 'da', por: 'pela', com: 'com a', e: 'e a', em: 'na' } : { a: 'o', 'à': 'ao', da: 'do', na: 'no', pela: 'pelo', de: 'do', por: 'pelo', com: 'com o', e: 'e o', em: 'no' }, y = M[k] || k; return (a.charAt(0) !== a.charAt(0).toLowerCase() ? maius(y) : y) + ' ' + b; })
      .replace(/^\[(autor|vítima|testemunha|solicitante|envolvido) \d+\]/i, function (_, b) { return (/vítima|testemunha/.test(b) ? 'A ' : 'O ') + b; })
      .replace(/([A-Za-zÀ-ú]) \[(vítima) \d+\]/g, '$1 $2').replace(/\[(autor|vítima|testemunha|solicitante|envolvido) \d+\]/g, function (_, b) { return (/vítima|testemunha/.test(b) ? 'a ' : 'o ') + b; })
      .replace(/,? ?(?:de )?placas? \[placa\]/gi, '').replace(/ ?\[(placa|CPF|telefone|e-mail|chassi|CEP|documento|nome|endereço)\]/g, '').replace(/\ba (autor|solicitante|envolvido)\b/g, 'o $1').replace(/,\s*,/g, ',').replace(/ +([,.;])/g, '$1').replace(/ {2,}/g, ' ');
  }
  var FORA = /\b(trajava|trajavam|trajando|vestia|vestiam|vestindo|camisa|camiseta|bermuda|tatuagem|pericia|perito|cpf|filiacao|campo proprio|resguardo|hospital de|toxicolog|imagens? (?:anex|encaminh))\b/, LISTA = /\b(recuperad|apreendid|arrecadad)\w+ (?:os |as )?(?:seguintes|:)|\bseguintes (?:materiais|objetos|itens)\b/;
  var FORTE = /\b(rastre\w+|abord\w+|localiz\w+|voz de prisao|pres[oa]s?\b|cerco|persegu\w+|socorr\w+|confronto|apreend\w+|recuper\w+)/;
  function e(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
  var EXT = ['', 'um autor', 'dois autores', 'três autores', 'quatro autores', 'cinco autores', 'seis autores', 'sete autores', 'oito autores', 'nove autores', 'dez autores'];
  function bem(d) { return d.replace(/^0+(?=\d)/, '').replace(/[A-Za-zÀ-ú]+/g, function (p) { var b = B(p); return MARCAS.indexOf(b) >= 0 ? maius(p) : ACENTO[b] || p; }); }
  function resultado(c, n) {
    var l = [], g = function (re) { return c.bens.filter(function (b) { return re.test(b.sit); }).map(function (b) { return bem(b.d); }); }, cut = function (a) { return e(n && a.length > n ? a.slice(0, n).concat('outros materiais') : a); };
    if (c.presos) l.push('a prisão em flagrante de ' + (EXT[c.presos] || c.presos + ' autores')); else if (c.r.prisao && !c.adol) l.push('a prisão ' + aut(c, '{do}'));
    if (c.adol) l.push('a apreensão de ' + c.adol + ' adolescente' + (c.adol > 1 ? 's' : ''));
    var r = g(/recuperad|localizad/), a = g(/apreendid|arrecadad/); if (r.length) l.push('a recuperação de ' + cut(r)); else if (c.r.recuperacao) l.push('a recuperação de bens');
    if (a.length) l.push('a apreensão de ' + cut(a)); else if (!r.length && c.r.apreensao && !c.adol) l.push('a apreensão de materiais');
    if (c.r.socorro) l.push('o socorro à vítima'); return l;
  }
  function local(l) { l = tr(l); if (!l) return ''; var m = l.match(/^(.*), ([^,]+\/[A-Z]{2})$/), a = m ? m[1] : l; a = (/^(avenida|av\.?|rua|alameda|praça|rodovia|travessa|vila)\b/i.test(a) ? 'na ' : /^(beco|largo|bairro|parque|viaduto|anel)\b/i.test(a) ? 'no ' : 'em ') + a; return a + (m ? ', em ' + m[2] : ''); }
  function data(d) { var p = String(d || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }

  /* descrição do fato: 'curta', 'media' ou 'completa' */
  function sintese(S, modo) {
    var c = caso(S), P = [], res = resultado(c), forma = (c.docs[0] || {}).forma;
    if (S.tipo === 'administrativa') P.push('Trabalho administrativo' + (tr(S.local) ? ' desenvolvido ' + local(S.local) : '') + ', com data de referência de ' + (data(S.data) || '[data]') + (tr(S.reds) ? ', conforme o documento nº ' + tr(S.reds) : '') + '.');
    else P.push('No dia ' + (data(S.data) || '[data]') + (tr(S.hora) ? ', por volta das ' + tr(S.hora).replace(':', 'h') : '') + ', ' + (local(S.local) || 'em [local]') + ', os policiais militares atuaram em ocorrência' + (c.nat ? ' de ' + c.nat + (forma === 'tentado' ? ' (tentado)' : '') : '') + (tr(S.reds) ? ', registrada no REDS nº ' + tr(S.reds) : '') + '.' + (res.length ? ' A atuação resultou n' + e(res).replace(/ e (o|a) (?=prisão|apreensão|recuperação|socorro)/g, ' e n$1 ').replace(/, (o|a) (?=prisão|apreensão|recuperação|socorro)/g, ', n$1 ') + '.' : ''));
    c.docs.forEach(function (d, i) {
      var fs = frases(d.hist); if (modo === 'curta') fs = fs.filter(function (f) { var b = B(f); return FORTE.test(b) && !FORA.test(b) && !LISTA.test(b) && !/direitos|autoridade de policia|relat|testemunha|transeunte|informou/.test(b); }).slice(0, 2);
      else fs = fs.filter(function (f) { var b = B(f); return !FORA.test(b) && !(LISTA.test(b) && c.bens.length) && (modo === 'completa' || !/^os? (conduzid|pres[oa]s?\b|materia)/.test(b)); }).slice(0, modo === 'completa' ? 40 : 9);
      var t = fs.map(function (f) { return semRotulo(normal(f, S)); }), g = []; if (!t.length) return;
      if (i) t[0] = 'Em continuidade' + (d.reds ? ', conforme o REDS nº ' + d.reds : '') + ', em ' + (data(d.data) || 'data posterior') + ': ' + t[0].charAt(0).toLowerCase() + t[0].slice(1);
      while (t.length) g.push(t.splice(0, 2).join(' ')); P = P.concat(g);
    });
    if (tr(S.fato)) P.push(maius(window.RedsR.mascarar(tr(S.fato))).replace(/([^.!?])$/, '$1.')); else if (!c.docs.length) P.push('[descrever o que ocorreu]');
    if (S.tipo !== 'administrativa' && modo !== 'curta' && res.length) P.push('O resultado atendeu diretamente à vítima e à comunidade local, com a pronta resposta da Polícia Militar.');
    return P.join('\n');
  }

  /* ---------- quesitos da recompensa escolhida, preenchidos com o que foi marcado ---------- */
  function quesitos(m, S, rec, Q, G) {
    var c = caso(S), ms = marcadas(m, S, c, rec).slice().sort(function (a, b) { var A = a.doc && a.p > 3, D = b.doc && b.p > 3; return (D - A) || b.p - a.p; }), f = funcTxt(m), q = m.q = {}, ref = tr(S.reds) ? ' (REDS nº ' + tr(S.reds) + ')' : '', min = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); }, pre = f ? 'Como ' + f + (m.prefixo ? ' (prefixo ' + m.prefixo + ')' : '') + ', ' : '', res = resultado(c, 3);
    var txt = m.livre ? tr(m.livre).split(/(?<=\.)\s/)[0].replace(/\.$/, '') : ms.length ? pre + min(ms[0].t) : '', cap = txt ? maius(txt) + (!m.livre && ms[0].doc ? ref : '') + '.' : '';
    var img = (S.reperc || []).indexOf('Imprensa (TV, rádio, jornal ou portal)') >= 0, pr = tr(S.repProva);
    Object.keys(G).map(function (k) { return Q[G[k]]; }).forEach(function (g) { g.itens.forEach(function (it) {
      var k = it[0];
      if (/sem_negativa/.test(k)) q[k] = tr(m.negativa) ? ['nao', tr(m.negativa)] : S.semNeg ? ['sim', 'Não há registro de conduta negativa ou ilícita do militar no fato.'] : ['falta', ''];
      else if (/repercussao/.test(k)) { var ok = k === 'eo_repercussao' ? img : (S.reperc || []).length > 0; q[k] = ok && pr ? ['sim', S.reperc.join('; ') + '. Prova: ' + pr.replace(/\.$/, '') + '.'] : ['falta', '']; }
      else if (/_destacada$/.test(k)) q[k] = cap ? ['sim', cap] : ['falta', ''];
      else if (k === 'no_beneficio') q[k] = res.length && cap ? ['sim', (pre || 'O militar ') + 'contribuiu para ' + e(res) + ', em benefício da vítima e da comunidade.'] : ['falta', ''];
      else if (k === 'na_beneficio') { var o2 = ms[1] || ms[0]; q[k] = o2 ? ['sim', 'A Unidade foi beneficiada pelo trabalho: ' + min(o2.t) + '.'] : m.livre ? ['sim', cap] : ['falta', '']; }
      else if (/^(eo|ea)_/.test(k)) { var o = ms.filter(function (x) { return x.q.indexOf(k) >= 0; })[0]; q[k] = o ? ['sim', o.t + (o.doc ? ref : '') + '.'] : ['falta', '']; }
      else if (/^ds_/.test(k)) q[k] = (S.dispMot || 'ds_ocorrencia') === k && cap ? ['sim', cap] : ['falta', ''];
      else q[k] = cap ? ['sim', cap] : ['falta', ''];
    }); });
  }

  /* ---------- prazo: 5 dias úteis, sem feriados nacionais ---------- */
  function feriado(d) {
    var y = d.getFullYear(), md = (d.getMonth() + 1) * 100 + d.getDate(); if ([101, 421, 501, 907, 1012, 1102, 1115, 1120, 1225].indexOf(md) >= 0) return true;
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114, s = new Date(y, Math.floor(n / 31) - 1, n % 31 + 1, 12); s.setDate(s.getDate() - 2);
    return s.getMonth() === d.getMonth() && s.getDate() === d.getDate();
  }
  function prazo(iso, n) { if (!iso) return null; var d = new Date(iso + 'T12:00:00'), k = 0; if (isNaN(d)) return null; while (k < (n || 5)) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 && !feriado(d)) k++; } return d; }

  window.COND = { FUNC: FUNC, sugerirFuncoes: sugerirFuncoes, caso: caso, opcoes: opcoes, conduta: conduta, funcTxt: funcTxt, sintese: sintese, quesitos: quesitos, resultado: resultado, prazo: prazo, feriado: feriado, frases: frases };
})();
