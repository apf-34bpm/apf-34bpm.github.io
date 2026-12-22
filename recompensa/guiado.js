/* Modo guiado da Proposta de Recompensa: conversa em 8 passos. Usa o estado S e as funções do index.html (mesmos dados do modo completo). */
'use strict';
const GUIA=(()=>{
  const el=$('guia'),FIM=8,TIT=['Documentos','O fato','Quem indicar','O que cada um fez','Repercussão','Situações do MAPPA','Recompensa','Quem assina'];
  const g=()=>(S.g=S.g||{passo:0});
  let ocup=false,erro='',bloco=null;
  const nomeM=m=>[m.grad,m.nome].filter(Boolean).join(' ')||'Militar';
  const ativo=()=>document.body.classList.contains('guiado');
  function sync(){salvar();pintaForm()}
  function bt(t,a,cls='pri',x=''){return`<button class="btn ${cls}" type="button" data-g="${a}" ${x}>${t}</button>`}
  function pode(v){return ocup?' disabled':''}

  /* ---------- documentos ---------- */
  const junta=()=>RedsR.juntar(S.docs||[]);
  function aplicarDocs(){const j=junta();S.doc=j.texto;S.anexos=(S.docs||[]).map(d=>d.reds?'cópia do REDS nº '+d.reds:d.nome);
    const p=j.principal;if(p){S.data=p.data||S.data;S.hora=p.hora||S.hora;S.local=p.local||S.local;S.natureza=p.natureza;const nr=j.docs.filter(d=>d.reds).map(d=>d.reds);S.reds=nr.join(' e ')||S.reds}
    // militares: mantém o que já foi escolhido e escrito
    const ant=S.todos||[];S.todos=j.militares.map(m=>{const v=ant.find(x=>chaveMil(x)===chaveMil(m));return Object.assign(milNovo(),v||{ind:m.guarnicao},{num:m.num,grad:m.grad||'',nome:m.nome,unidade:m.unidade||'',papel:papel(m),doDoc:true})}).concat(ant.filter(x=>!x.doDoc));
    if(j.docs.length&&!S.todos.some(x=>x.ind)&&S.todos.length===1)S.todos[0].ind=true}
  function papel(m){const t=d=>d.guarnicao?'guarnição'+(d.prefixo?' da viatura '+d.prefixo:''):d.relator?'relator do REDS, sem viatura':'sem viatura no REDS',l=[...new Set(m.docs.map(t))];return l.length===1?l[0]:m.docs.map(d=>t(d)+' (REDS nº '+d.reds+')').join('; ')}
  async function lerArquivos(){
    ocup=true;erro='';desenha();const rot=S.rotulos=S.rotulos||{};S.docs=S.docs||[];
    try{for(const f of DOCS.splice(0)){msg('gSt','Lendo '+f.name+' neste aparelho…');
        let r=await F34Leitor.ler([f],{ocr:true,imagens:!!CAP,maxPaginas:15,progresso:t=>msg('gSt',t)}),t=r.texto||'';
        if(t.replace(/\s/g,'').length<120&&CAP&&r.imagens.length){const sample=await CAP('sample');if(sample)t=await F34Leitor.transcrever(sample,r.imagens,x=>msg('gSt',x))}
        if(t.replace(/\s/g,'').length<120)throw new Error('Não consegui ler o texto de “'+f.name+'”. Tente uma foto mais nítida, o PDF original, ou conte o fato com suas palavras.');
        S.docs.push(RedsR.processar(t,f.name,rot))}
      chips();aplicarDocs()}
    catch(e){erro=e.message||String(e);chips()}finally{ocup=false}}

  /* ---------- IA: um pedido com condutas, quesitos e síntese ---------- */
  function resTxt(){return RedsR.resultados(S.doc||'').filter(x=>x.sim).map(x=>x.rot).join('; ')}
  function autoQ(){const G=grupos(),img=(S.reperc||[]).includes(REPS[0]),pr=tr(S.repProva),docn=S.reds?' (REDS nº '+S.reds+')':'';
    S.mil.forEach(m=>Object.values(G).forEach(k=>Q[k].itens.forEach(([q])=>{
      if(/sem_negativa/.test(q))m.q[q]=tr(m.negativa)?['nao',tr(m.negativa)]:['sim','Não há registro de conduta negativa ou ilícita do militar no fato'+docn+'.'];
      if(/repercussao/.test(q)){const vale=q==='eo_repercussao'?img:(S.reperc||[]).length>0;m.q[q]=vale&&pr?['sim',(S.reperc||[]).join('; ')+', conforme '+pr.replace(/\.$/,'')+'.']:(S.reperc||[]).length&&!vale?['falta','Houve repercussão, mas sem divulgação na imprensa.']:vale?['falta','Falta a prova da repercussão.']:['falta','']}})));}
  async function escrever(){
    ocup=true;erro='';desenha();S.mil.forEach(m=>{m.cond=m.cond||[]});
    try{const d=Object.assign(dadosBase(),{fato:RedsR.mascarar(S.fato),resultados:resTxt(),militares:S.mil});
      const j=lerJSON(await pedirIA(R.montarGuia(d),[],'gSt')),fonte=[S.doc,S.fato].filter(Boolean).join('\n');
      if(tr(j.sintese))S.sintese=limpaRot(tr(j.sintese));S.alertas=(j.alertas||[]).filter(Boolean).map(limpaRot);
      (j.militares||[]).forEach((x,k)=>{const m=S.mil[Number.isFinite(+x.id)?+x.id:k];if(!m)return;
        const cs=(x.condutas||[]).filter(c=>c&&tr(c.t)).map(c=>({t:ponto(limpaRot(tr(c.t))),trecho:tr(c.trecho),ok:RedsR.temTrecho(c.trecho,fonte)&&!RedsR.conferir(c.t,fonte).length}));
        m.cond=cs;if(!tr(m.atuacao))m.atuacao=cs.filter(c=>c.ok).map(c=>c.t).join(' ');
        Object.entries(x.quesitos||{}).forEach(([q,v])=>{if(!Array.isArray(v))return;let s=String(v[0]||'').toLowerCase();s=s.startsWith('s')?'sim':s.startsWith('n')?'nao':'falta';const f=ponto(limpaRot(tr(v[1])));
          if(s==='sim'&&(!RedsR.temTrecho(v[2],fonte)||RedsR.conferir(f,fonte).length))s='falta';m.q[q]=[s,f]})});
      S.mil.forEach(m=>m.feitoIA=true)}
    catch(e){erro=(e.message||String(e))+' Você pode seguir: marque as frases de apoio ou escreva com suas palavras.'}
    finally{if(!tr(S.sintese))S.sintese=sintLocal();S.analisado=true;autoQ();ocup=false;sync()}}
  const ponto=t=>t?t.replace(/\s*\.*$/,'.'):'';
  const limpaRot=t=>t.replace(/\b(?:o|a) senhora? (?=\[)/gi,'').replace(/(?:\b[oa] )?\[(vítima|testemunha|solicitante) \d+\]/gi,'a $1').replace(/(?:\b[oa] )?\[(autor|envolvido) \d+\]/gi,'o $1').replace(/\[(placa|CPF|telefone|e-mail|chassi|CEP|documento|endereço|nome)\]/g,'').replace(/a solicitante/g,'o solicitante').replace(/\bo a (?=vítima|testemunha)/g,'a ').replace(/,?\s+placa\s*(?=[,.;])/gi,'').replace(/ {2,}/g,' ');
  function sintLocal(){return`No dia ${dataBr(S.data)||'[data]'}, por volta das ${(S.hora||'[hora]').replace(':','h')}, em ${S.local||'[local]'}, os policiais militares atuaram em ocorrência${S.natureza?' de '+S.natureza.toLowerCase():''}${S.reds?', registrada no REDS nº '+S.reds:''}.${tr(S.fato)?' '+tr(RedsR.mascarar(S.fato)):' [descrever o que ocorreu]'}`}

  /* ---------- perguntas ---------- */
  const P=[
    { q:'Me mande o REDS e o que mais tiver do caso.', s:'Pode anexar vários de uma vez, inclusive o REDS de continuação: eu confiro se são do mesmo caso e junto os fatos em ordem.',
      h:()=>`<div class="seg" role="group" aria-label="Tipo de atividade">${[['operacional','🚓 Operacional'],['administrativa','🗂️ Administrativa']].map(([v,t])=>`<button type="button" data-gt="${v}" aria-pressed="${S.tipo===v}">${t}</button>`).join('')}</div>
        <label class="drop" tabindex="0" id="gDrop"><input id="gArq" type="file" multiple accept=".pdf,.docx,.txt,image/*"><b>Anexar documentos</b><span>REDS, continuação, relatório, reportagem ou foto</span></label>
        ${docsHTML(true)}
        <details${tr(S.fato)?' open':''}><summary>Não tenho documento, ou quero contar com minhas palavras</summary><label>O que aconteceu<textarea id="gFato" class="big" placeholder="Conte do seu jeito: quem, quando, onde, o que cada um fez e como terminou.">${esc(S.fato)}</textarea></label>${SR?'<button class="btn ghost mini" type="button" data-ditar="gFato">🎙️ Ditar</button>':''}</details>
        <p class="note">A leitura é feita neste aparelho. Antes de ir para a IA, tiro nome, CPF, filiação, endereço, telefone e placa de civis.</p>
        <div class="actions">${bt('Continuar →','doc','pri',pode())}</div>`,
      r:()=>(S.docs||[]).length?(S.docs.length===1?S.docs[0].reds?'REDS nº '+S.docs[0].reds:S.docs[0].nome:S.docs.length+' documentos'):'Relato escrito' },
    { q:()=>(S.docs||[]).length?'Li tudo. O fato é este?':'Confira os dados do fato.',
      h:()=>{const j=junta(),n=j.docs.filter(d=>d.ehReds).length,sem=j.elos.filter(e=>!e.motivos.length);
        return`${j.docs.length>1||j.elos.length?`<ol class="gdocs">${j.docs.map((d,i)=>{const e=j.elos.find(x=>x.doc===d);return`<li><b>${d.ehReds?(i?'Continuação':'Fato inicial')+': REDS nº '+esc(d.reds||'não lido'):esc(d.nome)}</b><span>${esc([d.natureza&&d.natureza.toLowerCase(),dataBr(d.data),d.hora].filter(Boolean).join(' · ')||'documento de apoio')}</span><span>${d.res.length?'Registra: '+esc(d.res.map(k=>(RedsR.FATOS.find(f=>f.k===k)||{}).rot).join(', ')):'Não registra resultado'}</span>${e&&e.motivos.length?`<span class="liga">🔗 Mesmo caso: ${esc(e.motivos.join('; '))}</span>`:''}</li>`}).join('')}</ol>`:''}
        ${sem.length?`<div class="alerta"><b>Não achei ligação entre os REDS.</b> Não há placa, pessoa ou número em comum. Confirme se são do mesmo caso, ou remova o que não for.${docsHTML(true)}</div>`:''}
        <div class="fgrid"><label>Data do fato<input type="date" data-gs="data" value="${esc(S.data)}"></label><label>Hora<input type="time" data-gs="hora" value="${esc(S.hora)}"></label><label class="w">Local<input data-gs="local" value="${esc(S.local)}"></label><label class="w">REDS ou documento<input data-gs="reds" value="${esc(S.reds)}"></label></div>
        ${S.doc?resHTML(n):''}
        <details><summary>Ver o texto que irá para a IA</summary><div class="minuta" style="max-height:260px;font-size:13px">${esc([S.doc,RedsR.mascarar(S.fato)].filter(Boolean).join('\n\n'))}</div></details>
        <div class="actions">${bt('Está certo →','fato')}${bt('📎 Anexar outro documento','volta0','ghost')}</div>`},
      r:()=>[S.natureza&&RedsR.titulo(S.natureza),dataBr(S.data),S.hora,S.local].filter(Boolean).join(', ')||'dados conferidos' },
    { q:()=>{const n=(S.todos||[]).length;return n?`Encontrei ${n} militar${n>1?'es':''}. Quem vai ser indicado?`:'Quem vai ser indicado?'}, s:'Toque para marcar. Recompensa é individual: indique só quem atuou.',
      h:()=>`<div class="gmil">${(S.todos||[]).map((m,i)=>`<button type="button" data-gi="${i}" aria-pressed="${!!m.ind}"><b>${esc(nomeM(m))}</b><small>${esc([m.num&&'nº '+m.num,m.unidade].filter(Boolean).join(' · '))}</small>${m.papel?`<small class="${/guarnição/.test(m.papel)?'':'aten'}">${esc(m.papel)}</small>`:''}</button>`).join('')}</div>
        <details${(S.todos||[]).length?'':' open'}><summary>Acrescentar outro militar</summary><div class="f3"><label>Nº<input id="gnNum" inputmode="numeric"></label><label>Posto/graduação<select id="gnGrad">${GRADS.map(x=>`<option>${x}</option>`).join('')}</select></label><label>Nome completo<input id="gnNome"></label></div><label>Unidade<input id="gnUni" placeholder="1ª Cia/34º BPM"></label>${bt('Acrescentar','addm','ghost mini')}</details>
        <div class="actions">${bt('Continuar →','quem','pri',pode())}</div>`,
      r:()=>S.mil.map(nomeM).join('; ') },
    { q:'O que cada um fez?', s:'Já marquei o que está nos documentos, com o trecho que comprova. O que tem “confirme” não consta: use só se aconteceu e se houver prova.',
      h:()=>S.mil.map((m,i)=>`<section class="gbox"><h3>${esc(nomeM(m))}</h3><div class="gcond">${(m.cond||[]).map((c,k)=>`<label class="${c.ok?'':'conf'}"><input type="checkbox" data-gc="${i}:${k}"${(m.atuacao||'').includes(c.t)?' checked':''}><span>${esc(c.t)}<small>${c.ok?'📄 no documento: “'+esc(c.trecho.replace(/\[|\]/g,'').toLowerCase())+'”':'⚠️ confirme: não achei no documento'}</small></span></label>`).join('')||'<p class="note">Não achei nos documentos uma ação individual deste militar. Escreva abaixo o que ele fez.</p>'}</div>
        <details><summary>Outras frases (troque os colchetes)</summary><div class="tags">${FRASES[S.tipo].map((f,k)=>`<button type="button" data-gf="${i}:${k}">${esc(f[0])}</button>`).join('')}</div></details>
        <label>Texto da proposta (pode editar)<textarea data-ga="${i}" id="gA${i}">${esc(m.atuacao)}</textarea></label><div class="tags">${SR?`<button type="button" data-ditar="gA${i}">🎙️ Ditar</button>`:''}<button type="button" data-gx="${i}">✨ Melhorar a redação</button></div>
        <label>Houve alguma conduta irregular dele? <small>(deixe em branco se não)</small><input data-gn="${i}" value="${esc(m.negativa)}"></label></section>`).join('')+`<div class="actions">${bt('Continuar →','feito','pri',pode())}${bt('↻ Escrever de novo','reesc','ghost',pode())}</div>`,
      r:()=>'Condutas de '+S.mil.length+' militar'+(S.mil.length>1?'es':'') },
    { q:'Como foi a repercussão?', s:'Marque só o que dá para provar com link, print, ofício ou mensagem. O elogio operacional exige divulgação na imprensa.',
      h:()=>`<div class="tags">${REPS.map((t,i)=>`<button type="button" data-gr="${i}" aria-pressed="${(S.reperc||[]).includes(t)}">${esc(t)}</button>`).join('')}</div><label>Qual é a prova?<input data-gs="repProva" value="${esc(S.repProva)}" placeholder="Ex.: matéria do portal X de 12/12/2026; ofício nº 10/2026"></label><div class="actions">${bt('Continuar →','rep')}${bt('Não houve','semrep','ghost')}</div>`,
      r:()=>(S.reperc||[]).length?S.reperc.join('; ')+(tr(S.repProva)?'':' (sem prova)'):'Não houve' },
    { q:'Quais destas situações aconteceram?', s:'São os requisitos da Tabela do MAPPA. “Sim” precisa do fato que comprova, e ele vai para o texto.',
      h:()=>S.mil.map((m,i)=>{const G=grupos(),l=[G.elogio,G.nota].flatMap(k=>Q[k].itens),o=['dispensa','mee','mev'].flatMap(k=>Q[k].itens),aut=l.filter(x=>/repercussao|sem_negativa/.test(x[0]));
        return`<section class="gbox"><h3>${esc(nomeM(m))}</h3>${l.filter(x=>!aut.includes(x)).map(x=>linhaQ(m,i,x)).join('')}<details><summary>Dispensa do serviço e menções</summary>${o.map(x=>linhaQ(m,i,x)).join('')}</details><p class="note" style="margin-top:8px">Conduta e repercussão já foram respondidas: ${aut.map(x=>(m.q[x[0]]||[])[0]==='sim'?'✔':'✖').join(' ')}</p></section>`}).join('')+`<div class="actions">${bt('Ver a recompensa →','sit')}</div>`,
      r:()=>S.mil.map(m=>nomeCurto(m)+': '+Object.values(m.q).filter(v=>v[0]==='sim').length+' com prova').join('; ') },
    { q:()=>{const c=[...new Set(S.mil.map(cabivel))];return c.length===1&&c[0]!=='nenhuma'?'Com o que está provado, cabe '+NOMES[c[0]].toLowerCase()+'.':c.length===1?'Com o que está provado até aqui, ainda não cabe recompensa.':'O que cabe para cada um:'},
      h:()=>S.mil.map((m,i)=>{const G=grupos(),cab=cabivel(m),fin=final(m);return`<section class="gbox"><h3>${esc(nomeM(m))}</h3><div class="grec">${[...ORDEM,'nenhuma'].map(r=>{const f=r==='nenhuma'?[]:faltas(m,G[r]),c=r!=='nenhuma'&&cumpre(m,G[r]).ok;return`<label class="${fin===r?'on':''}"><input type="radio" name="rec${i}" data-gp="${i}:${r}"${fin===r?' checked':''}><span><b>${esc(NOMES[r])}</b>${r===cab&&r!=='nenhuma'?' <em class="ok">a que cabe</em>':''}<small>${r==='nenhuma'?'Não propor agora':c?'Requisitos atendidos':'Falta: '+esc(f.join('; '))}</small></span></label>`}).join('')}</div>${fin==='dispensa'?`<label>Dias de dispensa<input type="number" min="1" max="20" data-gd="${i}" value="${m.dias||''}"></label>`:''}
        ${fin!=='nenhuma'&&!cumpre(m,G[fin]).ok?'<div class="alerta"><b>Os requisitos marcados não sustentam esta escolha.</b> A proposta sairá com “Ainda não envie” até você provar o que falta.</div>':''}</section>`}).join('')+(S.mil.every(m=>cabivel(m)==='nenhuma')?`<div class="dica"><b>O que costuma faltar:</b> o resultado. Se o caso teve desfecho depois (prisão, recuperação, socorro), anexe o REDS de continuação.<div class="actions">${bt('📎 Anexar outro documento','volta0','ghost mini')}</div></div>`:'')+`<div class="actions">${bt('Continuar →','rec')}</div>`,
      r:()=>[...new Set(S.mil.map(m=>NOMES[final(m)]))].join('; ') },
    { q:'Última: quem assina a proposta?',
      h:()=>`<div class="seg" role="group" aria-label="Quem assina">${[['chefe','O chefe direto'],['militar','O militar interessado']].map(([v,t])=>`<button type="button" data-gz="${v}" aria-pressed="${(S.assina||'chefe')===v}">${t}</button>`).join('')}</div>${S.assina==='militar'?`<div class="tags">${S.mil.map((m,i)=>`<button type="button" data-gy="${i}" aria-pressed="${S.pNome===assin(m)}">${esc(nomeM(m))}</button>`).join('')}</div>`:''}
        <div class="fgrid"><label>Posto/graduação e nome<input data-gs="pNome" value="${esc(S.pNome)}" placeholder="2º Ten PM Fulano de Tal"></label><label>Função<input data-gs="pFunc" value="${esc(S.pFunc)}" placeholder="Comandante do 1º Pelotão"></label><label>Cidade<input data-gs="pCidade" value="${esc(S.pCidade)}"></label></div><div class="actions">${bt('Criar a proposta →','ass')}</div>`,
      r:()=>[S.pNome,S.pFunc].filter(Boolean).join(', ')||'a preencher' }
  ];
  const assin=m=>[m.grad,m.nome].filter(Boolean).join(' ')+(m.num?', nº '+m.num:'');
  function faltas(m,k){const c=Q[k],sim=x=>(m.q[x]||[])[0]==='sim',ob=c.itens.filter(x=>x[2]&&!sim(x[0])).map(x=>x[1]);const n=c.itens.filter(x=>sim(x[0])).length;
    if(c.itens.length===1)return[c.itens[0][1]];return ob.concat(n+ob.length<c.min?['mais '+(c.min-n-ob.length)+' situação(ões)']:[])}
  function linhaQ(m,i,[k,t,ob]){const v=m.q[k]||[];return`<div class="q"><div class="t">${ob?'<span class="ob" title="obrigatório">* </span>':''}${esc(t)}${v[0]==='sim'?`<textarea class="jus" data-gj="${i}:${k}" aria-label="Fato que comprova: ${esc(t)}" placeholder="Fato que comprova">${esc(v[1]||'')}</textarea>`:v[1]?`<i>${esc(v[1])}</i>`:''}</div><span class="tri" role="group" aria-label="${esc(t)}">${[['sim','Sim'],['falta','Falta prova'],['nao','Não']].map(([a,b])=>`<button type="button" data-gq="${i}:${k}:${a}" data-v="${a}" aria-pressed="${v[0]===a}">${b}</button>`).join('')}</span></div>`}
  function docsHTML(rem){return(S.docs||[]).length||DOCS.length?`<div class="chips">${(S.docs||[]).map((d,i)=>`<span><i>${esc(d.reds?'REDS '+d.reds:d.nome)}</i>${rem?`<button class="x" type="button" data-gu="${i}" aria-label="Remover ${esc(d.nome)}">✖</button>`:''}</span>`).join('')}${DOCS.map((f,i)=>`<span><i>${esc(f.name)}</i><button class="x" type="button" data-gv="${i}" aria-label="Remover ${esc(f.name)}">✖</button></span>`).join('')}</div>`:''}
  function resHTML(n){const r=RedsR.resultados(S.doc),so=['prisao','apreensao','recuperacao','socorro'];return`<div class="${r.some(x=>x.sim&&so.includes(x.k))?'dica':'alerta'}"><b>${n>1?'Os documentos registram':'O documento registra'}:</b> ${so.map(k=>{const x=r.find(y=>y.k===k);return(x.sim?'✔ ':'✖ ')+x.rot}).join(' · ')}${r.some(x=>x.sim&&so.includes(x.k))?'':'<br>Sem resultado registrado, dificilmente se sustenta elogio ou nota meritória. Se houve desfecho depois, anexe o REDS de continuação.'}</div>`}

  /* ---------- desenho ---------- */
  function desenha(foco){if(!ativo())return;const p=g().passo,val=x=>typeof x==='function'?x():x;
    let h=`<div class="card gtopo"><div><b>${p>=FIM?'Proposta pronta':'Passo '+(p+1)+' de '+FIM}</b> <span>${p>=FIM?'':TIT[p]}</span></div><div class="gbar" role="progressbar" aria-label="Andamento" aria-valuemin="0" aria-valuemax="${FIM}" aria-valuenow="${p}">${TIT.map((_,i)=>`<i class="${i<p?'on':i===p?'at':''}"></i>`).join('')}</div></div>`;
    if(p>=FIM)h+='<details class="gtodas"><summary>Suas respostas (toque para alterar)</summary>';
    for(let i=0;i<Math.min(p,FIM);i++)h+=`<div class="gresp"><span class="gt">${TIT[i]}</span><span class="gv">${esc(val(P[i].r))}</span><button type="button" data-gal="${i}" aria-label="Alterar ${TIT[i].toLowerCase()}">Alterar</button></div>`;
    if(p<FIM){const x=P[p];h+=`<div class="card gperg"><h2 tabindex="-1" id="gQ">${esc(val(x.q))}</h2>${x.s?`<p class="note">${esc(x.s)}</p>`:''}${ocup?'<div class="gesp"><i></i><span>Um momento…</span></div>':val(x.h)}<div class="msg${erro?' err':''}" id="gSt" role="status">${esc(erro)}</div></div>`}
    else h+=`<div class="card gperg"><h2 tabindex="-1" id="gQ">Proposta escrita.</h2><p class="note" id="gFim" role="status"></p></div>`;
    if(p>=FIM)h=h.replace('<div class="card gperg">','</details><div class="card gperg">');
    el.innerHTML=h;$('e4').classList.toggle('hidden',p<FIM);if(p>=FIM){minuta();situacao()}
    const dz=$('gDrop');if(dz){['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('on')}));['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('on')}));dz.addEventListener('drop',e=>{DOCS.push(...e.dataTransfer.files);desenha()});dz.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('gArq').click()}})}
    if(foco){const q=$('gQ');q.focus({preventScroll:true});q.closest('.card').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}barra()}
  /* o título só diz "pronta" quando a conferência não acha erro */
  function situacao(){const q=$('gQ'),t=$('gFim');if(!t||!ativo()||docAtual==='despacho')return;const n=conferir().e.length;q.textContent=n?`Quase lá: falta${n>1?'m':''} ${n} ponto${n>1?'s':''}.`:'Pronta. Confira e leve ao SICOR.';t.textContent=n?'Veja a lista abaixo e corrija antes de enviar. Você pode mudar as respostas ou editar o texto.':'Quem assina responde pelos fatos: leia uma última vez.'}
  function ir(n){g().passo=n;erro='';sync();desenha(true)}
  const maxi=n=>ir(n);

  /* ---------- respostas ---------- */
  const A={
    async doc(){S.fato=$('gFato')?$('gFato').value:S.fato;if(!DOCS.length&&!(S.docs||[]).length&&!tr(S.fato)){erro='Anexe um documento ou conte o que aconteceu.';desenha();return}
      if(DOCS.length){await lerArquivos();if(erro){sync();desenha();return}S.mil.forEach(m=>m.feitoIA=false);S.sintese=''}else aplicarDocs();ir(1)},
    volta0(){ir(0)}, fato(){ir(2)},
    addm(){const n=tr($('gnNome').value);if(!n){$('gnNome').focus();return}(S.todos=S.todos||[]).push(Object.assign(milNovo(),{num:tr($('gnNum').value),grad:$('gnGrad').value,nome:n,unidade:tr($('gnUni').value),ind:true}));salvar();desenha()},
    async quem(){const s=(S.todos||[]).filter(m=>m.ind);if(!s.length){erro='Marque ao menos um militar.';desenha();return}
      const ant=S.mil;S.mil=s.map(m=>{const v=ant.find(x=>tr(x.nome)&&chaveMil(x)===chaveMil(m));return v?Object.assign(v,{papel:m.papel}):Object.assign(milNovo(),m)});
      if(S.mil.some(m=>!m.feitoIA))await escrever();const e=erro;g().passo=3;sync();erro=e;desenha(true)},
    async reesc(){S.mil.forEach(m=>{m.atuacao='';m.simples=''});await escrever();const e=erro;desenha(true);erro=e},
    feito(){const v=S.mil.find(m=>tr(m.atuacao).length<20);if(v){erro='Escreva o que '+nomeCurto(v)+' fez.';desenha();return}S.mil.forEach(m=>{m.atuacaoIA=''});autoQ();ir(4)},
    rep(){autoQ();ir(5)}, semrep(){S.reperc=[];S.repProva='';autoQ();ir(5)}, sit(){ir(6)}, rec(){ir(7)}, ass(){S.mil.forEach(m=>{m.fund=''});ir(8)}
  };
  el.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||ocup)return;const d=b.dataset;
    if(d.g){erro='';await A[d.g]()}
    else if(d.gal!=null)ir(+d.gal);
    else if(d.gt){S.tipo=d.gt;salvar();S.fato=$('gFato')?$('gFato').value:S.fato;desenha()}
    else if(d.gu!=null){S.docs.splice(+d.gu,1);aplicarDocs();S.mil.forEach(m=>m.feitoIA=false);sync();desenha()}
    else if(d.gv!=null){DOCS.splice(+d.gv,1);desenha()}
    else if(d.gi!=null){const m=S.todos[+d.gi];m.ind=!m.ind;salvar();b.setAttribute('aria-pressed',m.ind)}
    else if(d.gf){const[i,k]=d.gf.split(':').map(Number),t=$('gA'+i),f=FRASES[S.tipo][k][1]+'.';t.value=(tr(t.value)?tr(t.value)+' ':'')+f;S.mil[i].atuacao=t.value;salvar();t.focus();const p=t.value.lastIndexOf('['+f.split('[')[1].split(']')[0]);t.setSelectionRange(p,t.value.indexOf(']',p)+1)}
    else if(d.gx!=null){const i=+d.gx;b.disabled=true;sync();const o=new MutationObserver(()=>{const s=$('gSt');if(s){s.textContent=$('melSt').textContent;s.className=$('melSt').className}});o.observe($('melSt'),{childList:true,characterData:true,subtree:true,attributes:true});try{await melhorar([i])}finally{o.disconnect()}const t=$('melSt').textContent,c=$('melSt').className;desenha();$('gSt').textContent=t;$('gSt').className=c}
    else if(d.gr!=null){const t=REPS[+d.gr];S.reperc=(S.reperc||[]).includes(t)?S.reperc.filter(x=>x!==t):[...(S.reperc||[]),t];salvar();b.setAttribute('aria-pressed',S.reperc.includes(t))}
    else if(d.gq){const[i,k,v]=d.gq.split(':'),m=S.mil[+i];m.q[k]=[v,(m.q[k]||[])[1]||''];salvar();const y=scrollY,ab=[...el.querySelectorAll('details')].map(x=>x.open);desenha();[...el.querySelectorAll('details')].forEach((x,n)=>x.open=ab[n]);scrollTo(0,y);const n=el.querySelector(`[data-gq="${CSS.escape(d.gq)}"]`);if(n)n.focus({preventScroll:true})}
    else if(d.gz){S.assina=d.gz;if(d.gz==='militar')S.pFunc='Militar interessado';else if(S.pFunc==='Militar interessado')S.pFunc='';salvar();desenha()}
    else if(d.gy!=null){S.pNome=assin(S.mil[+d.gy]);salvar();desenha()}});
  el.addEventListener('change',e=>{const t=e.target,d=t.dataset;
    if(t.id==='gArq'){DOCS.push(...t.files);S.fato=$('gFato')?$('gFato').value:S.fato;desenha()}
    else if(d.gc){const[i,k]=d.gc.split(':').map(Number),m=S.mil[i],f=m.cond[k].t,a=$('gA'+i);m.atuacao=t.checked?(tr(m.atuacao)?tr(m.atuacao)+' ':'')+f:tr(m.atuacao.replace(f,'').replace(/ {2,}/g,' '));a.value=m.atuacao;salvar()}
    else if(d.gp){const[i,r]=d.gp.split(':'),m=S.mil[+i];m.escolha=r===cabivel(m)?'auto':r;salvar();const y=scrollY;desenha();scrollTo(0,y)}
    else if(d.gd!=null){S.mil[+d.gd].dias=+t.value||0;salvar()}});
  el.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(d.gs)S[d.gs]=t.value;else if(d.ga!=null)S.mil[+d.ga].atuacao=t.value;else if(d.gn!=null)S.mil[+d.gn].negativa=t.value;else if(d.gj){const[i,k]=d.gj.split(':');S.mil[+i].q[k]=['sim',t.value]}else if(t.id==='gFato')S.fato=t.value;else return;salvar()});
  /* síntese: mais curta, completa ou de outro jeito */
  $('sintBts').addEventListener('click',async e=>{const b=e.target.closest('[data-sint]');if(!b)return;const bs=$('sintBts').querySelectorAll('button');bs.forEach(x=>x.disabled=true);
    try{const j=lerJSON(await pedirIA(R.montarSintese(Object.assign(dadosBase(),{fato:RedsR.mascarar(S.fato),sintese:S.sintese}),b.dataset.sint),[],'pSt'));if(tr(j.sintese)){S.sintese=limpaRot(tr(j.sintese));salvar();minuta();msg('pSt','Descrição refeita. Confira os fatos.','ok')}}catch(x){msg('pSt',x.message||String(x),'err')}finally{bs.forEach(x=>x.disabled=false)}});

  /* ---------- troca de modo ---------- */
  function modo(m,semSalvar){document.body.classList.toggle('guiado',m==='guiado');document.querySelectorAll('[data-modo]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo===m));if(!semSalvar&&window.F34)F34.LS.set('recompensa34-modo',m);
    if(m==='guiado'){document.querySelectorAll('.etapa').forEach(x=>x.classList.add('hidden'));el.classList.remove('hidden');desenha()}else{el.classList.add('hidden');const at=document.querySelector('.tabs [aria-selected=true]');etapa(g().passo>=FIM?'e4':at?at.dataset.e:'e1')}}
  document.querySelectorAll('[data-modo]').forEach(b=>b.addEventListener('click',()=>{sync();modo(b.dataset.modo)}));
  $('trocaIA').addEventListener('click',()=>{const h=$('iaCard').classList.toggle('mostra');$('trocaIA').setAttribute('aria-expanded',h)});
  return{situacao,modo,desenha,ativo,ir,
    /* depois de carregar rascunho, histórico ou ocorrência do Gerador de Releases */
    apos(){if(!ativo())return;if(!S.g&&S.analisado&&S.mil.some(m=>tr(m.nome)))S.g={passo:FIM};if(!S.todos&&S.mil.some(m=>tr(m.nome)))S.todos=S.mil.map(m=>Object.assign(m,{ind:true}));g();desenha(true)},
    inicio(){const m=(window.F34&&F34.LS.get('recompensa34-modo','guiado'))||'guiado',velho=!S.g&&(tr(S.fato)||S.mil.some(x=>tr(x.nome)));modo(velho?'completo':m,true)}};
})();
