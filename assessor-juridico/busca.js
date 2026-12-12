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
    [/(tortur|choque|afogou|saco na cabeca)/, 'tortura sofrimento']
  ];
  SIN.forEach(function (p) { p[0] = new RegExp('(?:^|[^a-z0-9])(?:' + p[0].source + ')'); });
  function expandir(q) { var n = ' ' + norm(q), extra = []; SIN.forEach(function (p) { if (p[0].test(n)) extra.push(p[1]); }); return { texto: q + ' ' + extra.join(' '), extras: extra }; }

  function Indice(docs, campos) {
    this.docs = docs; this.N = docs.length; this.df = new Map(); this.tf = []; this.len = []; var tot = 0, self = this;
    docs.forEach(function (d) {
      var m = new Map(), n = 0;
      campos.forEach(function (c) { toks(d[c[0]] || '').forEach(function (t) { m.set(t, (m.get(t) || 0) + c[1]); n += c[1]; }); });
      self.tf.push(m); self.len.push(n); tot += n; m.forEach(function (_, t) { self.df.set(t, (self.df.get(t) || 0) + 1); });
    });
    this.avg = tot / Math.max(1, this.N);
  }
  Indice.prototype.buscar = function (q, k) {
    var qt = toks(q), sc = [], self = this, uniq = Array.from(new Set(qt));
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
