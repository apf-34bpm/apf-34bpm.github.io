/* ASSESSOR JURÍDICO – 34º BPM · busca local nos materiais (BM25 simples, sem servidor).
   Traduz o jeito de falar do turno para os termos da lei antes de buscar. */
(function () {
  'use strict';
  var STOP = new Set('a o os as um uma uns umas de do da dos das no na nos nas em por para pra pro com sem que se ao aos e ou mas foi era ser estar esta estava tava ele ela eles elas eu nos voce lhe isso esse essa este aquele aquela ja nao sim mais muito pouco quando onde como entao depois antes tambem ate sua seu suas seus meu minha tinha tem ter ha la ali aqui la dia hoje ontem vez cara mano tipo'.split(' '));
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' '); }
  function radical(w) {
    if (w.length <= 4) return w;
    return w.replace(/(amentos|imentos|amento|imento|acoes|icoes|acao|icao|mente|ados|idas|idos|adas|ando|endo|indo|ado|ido|ada|ida|oes|aes|eis|ais|res|ar|er|ir|os|as|es|s)$/, '') || w;
  }
  function toks(s) { return norm(s).split(/\s+/).filter(function (w) { return w && w.length > 1 && !STOP.has(w); }).map(radical); }

  /* gírias e jeito de falar → termos da lei */
  var SIN = [
    [/\b(baculejo|enquadro|geral|dura)\b/, 'abordagem busca pessoal'],
    [/\b157\b/, 'roubo grave ameaca violencia subtrair'], [/\b155\b/, 'furto subtrair'], [/\b171\b/, 'estelionato fraude'],
    [/\b180\b/, 'receptacao produto de crime'], [/\b33\b/, 'trafico droga'], [/\b121\b/, 'homicidio matar'], [/\b129\b/, 'lesao corporal'],
    [/\b(oitao|berro|ferro|cano|treisoitao|38|380|pistola|revolver|garrucha|espingarda|cartucheira|municao|calibre)\b/, 'arma de fogo porte posse municao'],
    [/\b(fuzil|ponto 40|\.40|9mm|9 mm|numeracao raspada|raspada|granada)\b/, 'arma de fogo uso restrito proibido'],
    [/\b(faca|facao|canivete|estilete|punhal|peixeira|fura)\b/, 'arma branca'],
    [/\b(pino|pinos|pedra|pedras|bucha|buchas|papelote|papelotes|trouxinha|maconha|cocaina|crack|droga|drogas|bagulho|lanca perfume|loló|lolo|ecstasy|bala|tablete|baseado|beck|erva)\b/, 'droga entorpecente trafico consumo'],
    [/\b(boca|biqueira|vapor|aviaozinho|aviao)\b/, 'trafico droga venda'],
    [/\b(olheiro|fogueteiro|radinho)\b/, 'informante trafico'],
    [/(xingou|xingando|ofendeu|desrespeitou|humilhou).{0,30}(policia|pm|militar|guarnicao|agente|servidor|guarda|sargento|soldado|tenente|cabo)/, 'desacato funcionario publico'],
    [/(xingou|xingando|ofendeu|chamou de)/, 'injuria ofender dignidade decoro'],
    [/(macaco|preto|negro|neguinho|cor da pele|raca)/, 'injuria racial raca cor'],
    [/(nao parou|furou a blitz|furou o bloqueio|desobedeceu|nao obedeceu|ignorou a ordem)/, 'desobediencia ordem legal funcionario'],
    [/(resistiu|resistencia|reagiu a prisao|reagiu a abordagem|nao deixou algemar|se debateu)/, 'resistencia oposicao ato legal violencia'],
    [/(fugiu da viatura|fugiu do presidio|evadiu|fuga do preso)/, 'evasao fuga preso'],
    [/(bateu|agrediu|socou|soco|chute|chutou|espancou|tapa|murro|empurrou|enforcou)/, 'agressao lesao corporal vias de fato'],
    [/(esposa|marido|mulher dele|companheira|companheiro|namorada|namorado|ex-mulher|ex mulher|ex marido|ex-marido|ex-namorad)/, 'violencia domestica familiar mulher'],
    [/(medida protetiva|protetiva)/, 'descumprimento medidas protetivas urgencia'],
    [/(ameacou|ameaca|ameacando|vou te matar|vai morrer|jurou de morte)/, 'ameaca mal injusto grave'],
    [/(arrombou|arrombamento|quebrou a porta|quebrou o vidro|forcou|pe de cabra|rompeu)/, 'rompimento obstaculo destruicao'],
    [/(pulou o muro|pulou a janela|subiu no telhado|escalou)/, 'escalada'],
    [/(celular|telefone|notebook|computador|tablet)/, 'aparelho telefonia celular dispositivo eletronico'],
    [/(carro|moto|motocicleta|veiculo|caminhonete)/, 'veiculo automotor'],
    [/(pix|golpe|boleto falso|whatsapp clonado|falso parente|link falso|maquininha)/, 'estelionato fraude eletronica'],
    [/(sequestro relampago|levou a vitima no carro|saque no caixa)/, 'extorsao restricao liberdade sequestro'],
    [/(comprou|comprado|vendeu|vendendo).{0,40}(roubad|furtad|sem nota|sem procedencia)/, 'receptacao produto de crime'],
    [/(roubad|furtad)/, 'receptacao'],
    [/(bebado|embriagado|bafometro|etilometro|alcoolizado|cheiro de alcool|teste do bafo)/, 'embriaguez alcool capacidade psicomotora'],
    [/(sem cnh|sem carteira|sem habilitacao|inabilitado|nao habilitado)/, 'direcao sem habilitacao permissao'],
    [/(racha|pega|empinando|grau|cavalo de pau|zerinho)/, 'competicao nao autorizada via publica racha'],
    [/(atropel|batida|colisao|capotou|acidente)/, 'acidente transito veiculo culposo'],
    [/(som alto|barulho|paredao|algazarra|gritaria|perturbando)/, 'perturbacao sossego'],
    [/(passou a mao|apalpou|encoxou|beijo a forca|ejaculou|se masturbou)/, 'importunacao sexual ato libidinoso'],
    [/(mostrou as partes|ficou pelado|nu na rua|abaixou as calcas)/, 'ato obsceno lugar publico'],
    [/(estupr|abusou sexual|relacao forcada)/, 'estupro conjuncao carnal ato libidinoso'],
    [/(menor de 14|crianca de|menina de \d|menino de \d)/, 'vulneravel menor de 14 anos'],
    [/(adolescente|menor de idade|de menor|di menor|\b1[2-7] anos)/, 'adolescente ato infracional corrupcao de menores'],
    [/(idoso|idosa|senhor de \d|senhora de \d)/, 'pessoa idosa'],
    [/(cachorro|cao|gato|cavalo|animal|passarinho|passaro|gaiola)/, 'animal maus tratos fauna'],
    [/(pichou|pichacao|spray)/, 'pichacao'], [/(quebrou|depredou|danificou|riscou|furou o pneu|rasgou)/, 'dano destruir deteriorar'],
    [/(invadiu a casa|entrou na casa|entrou no quintal|pulou pra dentro)/, 'violacao de domicilio'],
    [/(perseguindo|perseguicao|stalker|fica seguindo|nao para de mandar mensagem)/, 'perseguicao reiteradamente'],
    [/(nudes|foto intima|video intimo|vazou)/, 'registro nao autorizado intimidade divulgacao cena sexo'],
    [/(propina|dinheiro pra liberar|cervejinha|acerto)/, 'corrupcao ativa passiva vantagem indevida'],
    [/(documento falso|cnh falsa|placa adulterada|adulterou a placa|chassi)/, 'falsidade documento adulteracao sinal identificador veiculo'],
    [/(nome falso|deu outro nome|mentiu o nome|identidade falsa)/, 'falsa identidade'],
    [/(trote|ligacao falsa|comunicou crime falso|inventou)/, 'comunicacao falsa de crime'],
    [/(militar|policial militar|\bpm\b|soldado|\bsd\b|cabo|\bcb\b|sargento|sgt|tenente|\bten\b|capitao|major|subtenente|fardado|de servico|viatura|quartel|batalhao)/, 'militar crime militar servico'],
    [/(superior|comandante|oficial de dia|sargento|tenente|capitao|major|subtenente)/, 'superior hierarquico violencia contra superior'],
    [/(dormiu no servico|dormindo no posto)/, 'dormir em servico'], [/(abandonou o posto|saiu do posto)/, 'abandono de posto'],
    [/(faltou|nao apareceu no servico|sumiu do quartel|ausente)/, 'desercao ausencia'],
    [/(matou|morreu|morte|assassin|executou|homicid)/, 'homicidio matar morte'],
    [/(tentou matar|atirou|tiro|disparou|baleado|esfaque)/, 'tentativa homicidio disparo arma lesao'],
    [/(incendi|tacou fogo|ateou fogo|queimou)/, 'incendio fogo'],
    [/(bullying|intimidando|zoando sempre)/, 'intimidacao sistematica bullying'],
    [/(hackeou|invadiu o celular|invadiu a conta|senha)/, 'invasao dispositivo informatico'],
    [/(suicid|se matar|automutil)/, 'induzimento suicidio automutilacao'],
    [/(furou fila|nao pagou|calote|saiu sem pagar)/, 'fraude pagamento refeicao alojamento transporte'],
    [/(tortur|choque|afogou|saco na cabeca)/, 'tortura sofrimento'],
    /* saúde mental e drogas */
    [/(doido|doida|doidao|doidona|louco|louca|maluco|maluca|pirado|pirou|surtad|surtou|surto|surtando|fora de si|transtornad|desequilibrad|esquizofren|bipolar|psicotic|delirando|delirio|alucinad|vendo coisa|ouvindo voz|ataque de nervos|crise nervosa|crise de ansiedade|remedio controlado|tarja preta|caps\b|parou de tomar o remedio)/, 'pessoa em surto saude mental emergencia psiquiatrica comportamental transtorno mental doenca mental inimputavel internacao'],
    [/(noia|noiado|noiada|chapad|drogad|muito louco|loucao|na fissura|fissurado|cracudo|cracuda|virado na droga|overdose)/, 'surto psicotico drogas usuario entorpecente porte para consumo'],
    [/(quer se matar|vai se matar|tentou se matar|pular da ponte|pular do predio|cortou os pulsos|se jogar|tomou veneno|tomou chumbinho)/, 'tentativa suicidio induzimento automutilacao emergencia'],
    /* pessoas e situações */
    [/(mendigo|morador de rua|andarilho|pedinte|flanelinha)/, 'pessoa em situacao de rua'],
    [/(desaparecid|sumiu de casa|nao voltou pra casa|fugiu de casa)/, 'desaparecimento pessoa desaparecida'],
    [/(achou um corpo|encontrou um corpo|cadaver|presunto|corpo no mato|ossada)/, 'encontro de cadaver morte'],
    [/(largou a crianca|deixou a crianca sozinha|crianca sozinha|abandonou o filho|abandonou a mae|idoso sozinho|abandonou o idoso)/, 'abandono de incapaz idoso'],
    [/(briga de casal|barraco|discussao de casal|bateu na mulher|bateu no marido|agrediu a esposa)/, 'violencia domestica familiar lesao corporal'],
    [/(briga generalizada|porradaria|quebra pau|pancadaria|tumulto|confusao generalizada)/, 'rixa vias de fato lesao corporal tumulto'],
    /* crimes patrimoniais */
    [/(assalt|enquadrou a vitima|anunciou o assalto|arrastao|saidinha de banco|tomou o celular|tomou a bolsa|levou a moto na mao armada|mao armada)/, 'roubo grave ameaca violencia subtrair'],
    [/(trombadinha|batedor de carteira|bateu a carteira|levou sem ninguem ver|sumiu com|pegou escondido|surrupiou|afanou|levou a bicicleta)/, 'furto subtrair'],
    [/(arrombou o carro|quebrou o vidro do carro|levou o estepe|levou o som)/, 'furto rompimento obstaculo veiculo'],
    [/(agiota|cobranca violenta|cobrando divida|cobrou com ameaca)/, 'extorsao usura exercicio arbitrario'],
    [/(clonad|duble|placa fria|placa clonada|chassi raspado|motor raspado)/, 'adulteracao sinal identificador veiculo automotor'],
    [/(gato de luz|gato de energia|gato de agua|ligacao clandestina|desviou energia)/, 'furto energia eletrica agua'],
    [/(rachadinha|desviou dinheiro|sumiu com o dinheiro do quartel|pegou combustivel da viatura)/, 'peculato apropriacao'],
    /* honra e ofensas */
    [/(falou mal|espalhou mentira|difamou|fofoca|queimou o filme)/, 'difamacao reputacao'],
    [/(acusou de roubo|chamou de ladrao|acusou falsamente|caluniou)/, 'calunia imputar falsamente crime'],
    [/(vagabundo|safado|lixo|merda|filho da puta|fdp|corno|piranha|vadia|vagabunda)/, 'injuria ofender dignidade decoro'],
    /* trânsito */
    [/(fugiu do acidente|nao prestou socorro|largou a vitima|evadiu do local)/, 'omissao de socorro fuga do local acidente transito'],
    [/(cavalo de pau|empinou|grau na moto|manobra perigosa)/, 'manobra perigosa competicao racha via publica'],
    [/(som automotivo|paredao de som|carro de som)/, 'perturbacao sossego poluicao sonora'],
    /* serviço policial */
    [/(enquadro|enquadrou|baculejou|revistou|revista|tateamento)/, 'abordagem busca pessoal'],
    [/(entrou sem mandado|entrou na casa sem autorizacao|invadiu a casa do suspeito|arrombou a porta da casa)/, 'ingresso domicilio sem mandado inviolabilidade flagrante'],
    [/(algemou|algemado|algemas)/, 'algemas uso da forca sumula vinculante 11'],
    [/(spray|gas de pimenta|espargidor|bala de borracha|elastomero|granada de efeito|bomba de efeito|taser|choque eletrico|dispositivo eletrico)/, 'uso da forca instrumento menor potencial ofensivo'],
    [/(deu fuga|deixou fugir|ajudou a fugir|facilitou a fuga)/, 'fuga de preso facilitacao']
  ];
  /* distância de edição com corte: aceita até "max" letras diferentes */
  function perto(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    var prev = [], i, j; for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], menor = i;
      for (j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < menor) menor = cur[j]; }
      if (menor > max) return false; prev = cur;
    }
    return prev[b.length] <= max;
  }
  /* palavras-gatilho da lista acima, para reconhecer também quando vêm escritas errado */
  var GAT = [];
  SIN.forEach(function (p) { (p[0].source.match(/[a-z]{5,}/g) || []).forEach(function (w) { if (GAT.indexOf(w) < 0) GAT.push(w); }); });
  SIN.forEach(function (p) { p[0] = new RegExp('(?:^|[^a-z0-9])(?:' + p[0].source + ')'); });
  /* som parecido: s/ss/ç/z/x, c antes de e/i, u ou i no fim, h mudo, k, y */
  function som(w) { return w.replace(/ch/g, 'x').replace(/qu/g, 'k').replace(/c(?=[ei])/g, 's').replace(/ss/g, 's').replace(/[zx]/g, 's').replace(/h/g, '').replace(/y/g, 'i').replace(/k/g, 'c').replace(/u$/, 'o').replace(/i$/, 'e').replace(/(.)\1/g, '$1'); }
  function corrigir(n) {
    var add = [];
    (n.match(/[a-z]{5,}/g) || []).forEach(function (w) {
      if (GAT.some(function (g) { return w.indexOf(g) === 0 || g.indexOf(w) === 0; })) return;
      var sw = som(w), max = w.length >= 8 ? 2 : 1;
      for (var i = 0; i < GAT.length; i++) { var g = GAT[i]; if (g[0] === w[0] && perto(sw, som(g), max)) { add.push(g); break; } }
    });
    return add;
  }
  function expandir(q) {
    var n = ' ' + norm(q), fix = corrigir(n), m = n + ' ' + fix.join(' '), extra = fix.slice();
    SIN.forEach(function (p) { if (p[0].test(m)) extra.push(p[1]); });
    return { texto: q + ' ' + extra.join(' '), extras: extra };
  }

  function Indice(docs, campos) {
    this.docs = docs; this.N = docs.length; this.df = new Map(); this.tf = []; this.len = []; var tot = 0, self = this;
    docs.forEach(function (d) {
      var m = new Map(), n = 0;
      campos.forEach(function (c) { toks(d[c[0]] || '').forEach(function (t) { m.set(t, (m.get(t) || 0) + c[1]); n += c[1]; }); });
      self.tf.push(m); self.len.push(n); tot += n; m.forEach(function (_, t) { self.df.set(t, (self.df.get(t) || 0) + 1); });
    });
    this.avg = tot / Math.max(1, this.N);
  }
  /* troca as palavras que não existem na base pelas parecidas que existem (erro de digitação, plural, sotaque) */
  Indice.prototype.aproximar = function (qt) {
    var self = this, out = [];
    if (!this.vocab) this.vocab = Array.from(this.df.keys()).filter(function (t) { return t.length >= 4; });
    qt.forEach(function (t) {
      if (self.df.has(t) || t.length < 4 || /^\d+$/.test(t)) return;
      var max = t.length >= 8 ? 2 : 1, ach = [];
      for (var i = 0; i < self.vocab.length && ach.length < 3; i++) { var v = self.vocab[i]; if (v[0] === t[0] && perto(som(t), som(v), max)) ach.push(v); }
      ach.forEach(function (v) { out.push(v); });
    });
    return out;
  };
  Indice.prototype.buscar = function (q, k) {
    var qt = toks(q), sc = [], self = this, uniq = Array.from(new Set(qt.concat(this.aproximar(qt))));
    for (var i = 0; i < this.N; i++) {
      var s = 0, tf = this.tf[i], L = this.len[i];
      uniq.forEach(function (t) { var f = tf.get(t); if (!f) return; var df = self.df.get(t), idf = Math.log(1 + (self.N - df + .5) / (df + .5)); s += idf * (f * 2.2) / (f + 1.2 * (.25 + .75 * L / self.avg)); });
      if (s > 0) sc.push([s, i]);
    }
    sc.sort(function (a, b) { return b[0] - a[0]; });
    return sc.slice(0, k || 10).map(function (x) { return Object.assign({ _s: x[0] }, self.docs[x[1]]); });
  };
  window.BUSCA = { norm: norm, toks: toks, expandir: expandir, Indice: Indice };
})();
