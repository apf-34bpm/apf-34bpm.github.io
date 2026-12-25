/* Modo guiado da Proposta de Recompensa: conversa em 7 passos, só com cliques. O texto sai de condutas.js, sem IA;
   a IA é opcional. Usa o estado S e as funções do index.html (mesmos dados do modo completo). */
'use strict';
const GUIA=(()=>{
  const el=$('guia'),FIM=7,TIT=['Documentos','O fato','Quem indicar','Recompensa','Repercussão','Condutas','Assinatura'];
  let erro='';
  const g=()=>{const x=S.g=S.g||{passo:0,v:2};if(x.v!==2){x.v=2;x.passo=x.passo>=8?FIM:0;if(!x.passo&&(S.docs||[]).some(d=>d.hist==null)){S.docs=[];S.todos=[];S.doc='';S.sintese='';erro='A leitura do REDS melhorou: anexe o documento de novo.'}}return x};
  let ocup=false,editM=-1,corr=false,mais=false,meu=false;
  const nomeM=m=>[m.grad,m.nome].filter(Boolean).join(' ')||'Militar';
  const abrev=m=>[tr(m.grad).replace(/ PM$/,''),tr(m.nome).split(/\s+/)[0]].filter(Boolean).join(' ');
  const ativo=()=>document.body.classList.contains('guiado');
  function sync(){salvar();pintaForm()}
  function bt(t,a,cls='pri',x=''){return`<button class="btn ${cls}" type="button" data-g="${a}" ${x}>${t}</button>`}
  function pode(v){return ocup?' disabled':''}
  const chip=(t,on,x)=>`<button type="button" aria-pressed="${!!on}" ${x}>${esc(t)}</button>`;
  const recDe=m=>final(m);

  /* ---------- documentos ---------- */
  const junta=()=>RedsR.juntar(S.docs||[]);
  function aplicarDocs(){const j=junta();S.doc=j.texto;S.anexos=(S.docs||[]).map(d=>d.reds?'cópia do REDS nº '+d.reds:d.nome);
    const p=j.principal;if(p){S.data=p.data||S.data;S.hora=p.hora||S.hora;S.local=p.local||S.local;S.natureza=p.natureza;const mu=(p.local.match(/([^,]+)\/[A-Z]{2}$/)||[])[1];if(mu&&(!tr(S.pCidade)||S.pCidade==='Contagem'))S.pCidade=mu.trim();const nr=j.docs.filter(d=>d.reds).map(d=>d.reds);S.reds=nr.join(' e ')||S.reds}
    // militares: mantém o que já foi escolhido e escrito
    const ant=S.todos||[];S.todos=j.militares.map(m=>{const v=ant.find(x=>chaveMil(x)===chaveMil(m));return Object.assign(milNovo(),{ind:m.guarnicao,num:m.num,grad:m.grad||'',nome:m.nome,unidade:unid(m.unidade)},v||{},{papel:papel(m),vtr:m.vtr||'',prefixo:m.prefixo||'',cpu:!!m.cpu,prendeu:!!m.prendeu,relator:!!m.relator,guarnicao:!!m.guarnicao,doDoc:true})}).concat(ant.filter(x=>!x.doDoc));
    if(j.docs.length&&!S.todos.some(x=>x.ind)&&S.todos.length===1)S.todos[0].ind=true;COND.sugerirFuncoes(S.todos,S.tipo)}
  const unid=u=>{const p=String(u||'').split('/').filter(x=>/Cia|BPM/.test(x));return p.join('/')||u||''};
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

  /* ---------- texto automático ---------- */
  function preparaMil(m){if(!m.sel){m.sel={};COND.opcoes(m,S,null,recDe(m)).forEach(o=>{if(o.doc)m.sel[o.id]=true})}}
  function compoe(){const c=COND.caso(S),G=grupos();S.conf=[];S.nConf=0;S.mil.forEach(m=>{preparaMil(m);const rec=recDe(m);m.atuacaoIA='';m.atuacao=tr(m.livre)||COND.conduta(m,S,c,rec);
      if(!m.livre){if(tr(S.doc))RedsR.conferir(m.atuacao,S.doc+'\n'+S.fato).forEach(x=>{if(!S.conf.includes(x.k))S.conf.push(x.k)});S.nConf+=COND.opcoes(m,S,c,rec).filter(o=>m.sel[o.id]&&!o.doc).length}
      COND.quesitos(m,S,rec,Q,G)});S.analisado=true;
    if(!tr(S.sintese)||S.sintese===S.sintAuto)S.sintese=S.sintAuto=COND.sintese(S,S.sintModo||'media')}
  /* opcional: a IA procura no documento outras condutas; só entram como provadas as que têm trecho literal */
  async function escrever(){ocup=true;erro='';desenha();
    try{const d=Object.assign(dadosBase(),{fato:RedsR.mascarar(S.fato),resultados:RedsR.resultados(S.doc||'').filter(x=>x.sim).map(x=>x.rot).join('; '),militares:S.mil});
      const j=lerJSON(await pedirIA(R.montarGuia(d),[],'gSt')),fonte=[S.doc,S.fato].filter(Boolean).join('\n');let n=0;
      (j.militares||[]).forEach((x,k)=>{const m=S.mil[Number.isFinite(+x.id)?+x.id:k];if(!m)return;m.ia=(x.condutas||[]).filter(c=>c&&tr(c.t)).map(c=>({t:ponto(limpaRot(tr(c.t))),trecho:tr(c.trecho).replace(/\[|\]/g,''),ok:RedsR.temTrecho(c.trecho,fonte)&&!RedsR.conferir(c.t,fonte).length})).filter(c=>c.ok);n+=m.ia.length});
      if(!n)erro='A IA não achou outra conduta com prova no documento.'}
    catch(e){erro=e.message||String(e)}finally{ocup=false;salvar()}}
  const ponto=t=>t?t.replace(/\s*\.*$/,'.'):'';
  const limpaRot=t=>t.replace(/\b(?:o|a) senhora? (?=\[)/gi,'').replace(/(?:\b[oa] )?\[(vítima|testemunha|solicitante) \d+\]/gi,'a $1').replace(/(?:\b[oa] )?\[(autor|envolvido) \d+\]/gi,'o $1').replace(/\[(placa|CPF|telefone|e-mail|chassi|CEP|documento|endereço|nome)\]/g,'').replace(/a solicitante/g,'o solicitante').replace(/\bo a (?=vítima|testemunha)/g,'a ').replace(/,?\s+placa\s*(?=[,.;])/gi,'').replace(/ {2,}/g,' ');

  /* ---------- perguntas ---------- */
  const RECS=[['nota','operacional','Nota meritória (operacional)','Boa ocorrência, com resultado para a comunidade.'],['elogio','operacional','Elogio individual (operacional)','Ação com risco, coragem ou inteligência fora do comum e divulgação na imprensa.'],['nota','administrativa','Nota meritória (administrativa)','Trabalho administrativo, de ensino ou de apoio que beneficiou a Unidade.'],['elogio','administrativa','Elogio individual (administrativo)','Trabalho de extrema dificuldade, com efeito além da Unidade.'],['dispensa','','Dispensa do serviço','Ações reiteradas, dedicação além da jornada ou ocorrência que não chega à nota.'],['mee','','Menção elogiosa escrita','Atuação que se destacou entre as demais e merece registro.'],['mev','','Menção elogiosa verbal','Reconhecimento na presença da tropa.']];
  const sugRec=()=>{if(S.tipo==='administrativa')return'nota';const r=COND.caso(S).r;return r.prisao||r.apreensao||r.recuperacao||r.socorro?'nota':'mee'};
  const recTodos=()=>{const l=[...new Set(S.mil.map(recDe))];return l.length===1?l[0]:''};
  const MOT=[['ds_ocorrencia','Ocorrência destacada que não chega a elogio ou nota'],['ds_reiteradas','Três ou mais ações destacadas'],['ds_alem_jornada','Dedicação além da jornada']];
  const PROVAS=['print da publicação','link da publicação','ofício recebido','mensagem de agradecimento','publicação em boletim da Unidade','registro no próprio REDS'];
  const FCH=['Comandante de Pelotão','Comandante de Companhia','Comandante do Policiamento da Unidade','Comandante da guarnição'];
  const salvos=()=>{const v=window.F34&&F34.LS.get('recompensa34-assina',[]);return Array.isArray(v)?v:[]};
  const linhaF=m=>[m.num&&'nº '+m.num,m.unidade,[(m.func||[]).map(k=>(COND.FUNC[k]||[k])[0]).join(' e '),m.relator&&'relator do REDS',m.prendeu&&'responsável pela prisão'].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
  const dispHTML=()=>`<div class="gsub"><p class="note">Qual é o motivo?</p><div class="tags">${MOT.map(([k,t])=>chip(t,(S.dispMot||'ds_ocorrencia')===k,`data-gmo="${k}"`)).join('')}</div><p class="note">Quantos dias?</p><div class="tags">${[1,2,3,4,5,8,10].map(n=>chip(n+(n>1?' dias':' dia'),S.mil.some(m=>m.dias===n),`data-gdi="${n}"`)).join('')}</div></div>`;
  const P=[
    { q:'Me mande o REDS. Eu leio e escrevo; você só confere e clica.', s:'Pode anexar vários de uma vez, inclusive o REDS de continuação: eu confiro se são do mesmo caso e junto os fatos em ordem.',
      h:()=>`<label class="drop" tabindex="0" id="gDrop"><input id="gArq" type="file" multiple accept=".pdf,.docx,.txt,image/*"><b>Anexar documentos</b><span>REDS, continuação, relatório, reportagem ou foto</span></label>
        ${docsHTML(true)}
        <details${tr(S.fato)?' open':''}><summary>Não tenho documento: quero contar ou colar um texto</summary><label>O que aconteceu<textarea id="gFato" class="big" placeholder="Conte do seu jeito: quem, quando, onde, o que cada um fez e como terminou.">${esc(S.fato)}</textarea></label>${SR?'<button class="btn ghost mini" type="button" data-ditar="gFato">🎙️ Ditar</button>':''}</details>
        <p class="note">A leitura é feita neste aparelho. Nada é enviado, e os nomes de civis não vão para a proposta.</p>
        <div class="actions">${bt('Criar a proposta →','doc','pri',pode())}</div>`,
      r:()=>(S.docs||[]).length?(S.docs.length===1?S.docs[0].reds?'REDS nº '+S.docs[0].reds:S.docs[0].nome:S.docs.length+' documentos'):'Relato escrito' },
    { q:()=>(S.docs||[]).length&&S.data?`Li tudo. ${[S.natureza&&RedsR.titulo(S.natureza),'em '+dataBr(S.data)].filter(Boolean).join(' ')}. Está certo?`:'Confira os dados do fato.',
      h:()=>{const j=junta(),n=j.docs.filter(d=>d.ehReds).length,sem=j.elos.filter(e=>!e.motivos.length),res=COND.resultado(COND.caso(S)),falta=!S.data||!tr(S.local);
        return`${j.docs.length>1||j.elos.length?`<ol class="gdocs">${j.docs.map((d,i)=>{const e=j.elos.find(x=>x.doc===d);return`<li><b>${d.ehReds?(i?'Continuação':'Fato inicial')+': REDS nº '+esc(d.reds||'não lido'):esc(d.nome)}</b><span>${esc([d.natureza&&d.natureza.toLowerCase(),dataBr(d.data),d.hora].filter(Boolean).join(' · ')||'documento de apoio')}</span>${e&&e.motivos.length?`<span class="liga">🔗 Mesmo caso: ${esc(e.motivos.join('; '))}</span>`:''}</li>`}).join('')}</ol>`:''}
        ${sem.length?`<div class="alerta"><b>Não achei ligação entre os REDS.</b> Não há placa, pessoa ou número em comum. Confirme se são do mesmo caso, ou remova o que não for.${docsHTML(true)}</div>`:''}
        <div class="gfato"><p><b>${esc([S.natureza&&RedsR.titulo(S.natureza),dataBr(S.data),tr(S.hora).replace(':','h')].filter(Boolean).join(', ')||'Fato sem data')}</b></p><p>${esc(S.local||'Local não identificado')}</p>${S.reds?`<p>REDS nº ${esc(S.reds)}</p>`:''}</div>
        ${S.doc?(res.length?`<div class="dica"><b>${n>1?'Os documentos registram':'O documento registra'}:</b> ${esc(res.join('; '))}.</div>`:'<div class="alerta">Não achei resultado registrado (prisão, apreensão, recuperação ou socorro). Se houve desfecho depois, anexe o REDS de continuação.</div>'):''}
        <details${falta||corr?' open':''} id="gCorr"><summary>Corrigir os dados</summary><div class="fgrid"><label>Natureza<input data-gs="natureza" value="${esc(S.natureza||'')}"></label><label>REDS ou documento<input data-gs="reds" value="${esc(S.reds)}"></label><label>Data do fato<input type="date" data-gs="data" value="${esc(S.data)}"></label><label>Hora<input type="time" data-gs="hora" value="${esc(S.hora)}"></label><label class="w">Local<input data-gs="local" value="${esc(S.local)}"></label></div></details>
        <div class="actions">${bt('Está certo →','fato')}${bt('📎 Anexar outro documento','volta0','ghost')}</div>`},
      r:()=>[S.natureza&&RedsR.titulo(S.natureza),dataBr(S.data),tr(S.hora).replace(':','h')].filter(Boolean).join(', ')||'dados conferidos' },
    { q:()=>{const n=(S.todos||[]).length;return n?`Encontrei ${n} militar${n>1?'es':''} no fato. Quem vai ser indicado?`:'Quem vai ser indicado?'}, s:'Recompensa é individual: deixe marcado só quem atuou. O REDS não informa a função de cada um: eu sugiro pela graduação e pela viatura. Se não for essa, toque em Corrigir.',
      h:()=>{const n=(S.todos||[]).filter(m=>m.ind).length;return`<div class="gmil">${(S.todos||[]).map((m,i)=>`<div class="gmi"><button type="button" data-gi="${i}" aria-pressed="${!!m.ind}"><b>${esc(nomeM(m))}</b><small>${esc(linhaF(m))}</small>${m.papel?`<small class="${/guarnição/.test(m.papel)?'':'aten'}">${esc(m.papel)}</small>`:''}</button><button type="button" class="gco" data-ged="${i}" aria-expanded="${editM===i}" aria-label="Corrigir ${esc(nomeM(m))}">${editM===i?'Fechar':'Corrigir'}</button>${editM===i?`<div class="gsub"><p class="note">Qual era a função no fato? Se acumulou, marque mais de uma.</p><div class="tags">${Object.keys(COND.FUNC).map(k=>chip(COND.FUNC[k][0],(m.func||[]).includes(k),`data-gfu="${i}:${k}"`)).join('')}</div><div class="tags">${chip('Relator do REDS',m.relator,`data-gfl="${i}:relator"`)}${chip('Responsável pela prisão',m.prendeu,`data-gfl="${i}:prendeu"`)}</div><div class="fgrid"><label>Posto/graduação<select data-gt2="${i}:grad">${GRADS.map(x=>`<option${x===m.grad?' selected':''}>${x}</option>`).join('')}</select></label><label>Nº de polícia<input data-gt2="${i}:num" value="${esc(m.num)}" inputmode="numeric"></label><label class="w">Nome completo<input data-gt2="${i}:nome" value="${esc(m.nome)}"></label><label class="w">Companhia e Unidade<input data-gt2="${i}:unidade" value="${esc(m.unidade)}"></label></div></div>`:''}</div>`).join('')}</div>
        <details${(S.todos||[]).length?'':' open'}><summary>Incluir outro militar</summary><div class="f3"><label>Nº<input id="gnNum" inputmode="numeric"></label><label>Posto/graduação<select id="gnGrad">${GRADS.map(x=>`<option>${x}</option>`).join('')}</select></label><label>Nome completo<input id="gnNome"></label></div><label>Unidade<input id="gnUni" placeholder="1ª Cia/34º BPM"></label>${bt('Incluir','addm','ghost mini')}</details>
        <div class="actions">${bt(n>1?`Indicar os ${n} →`:n?'Indicar este militar →':'Continuar →','quem','pri',pode())}</div>`},
      r:()=>S.mil.map(nomeM).join('; ') },
    { q:()=>`Pelo que li, o melhor caminho é ${S.tipo==='administrativa'||sugRec()==='nota'?'nota meritória':'menção elogiosa escrita'}.`, s:'Se preferir outra, é só tocar.',
      h:()=>{const at=recTodos(),card=([r,t,n,d])=>`<label class="${!S.cada&&at===r&&(!t||t===S.tipo)?'on':''}"><input type="radio" name="grecT" data-grt="${r}:${t}"${!S.cada&&at===r&&(!t||t===S.tipo)?' checked':''}><span><b>${esc(n)}</b>${r===sugRec()&&(!t||t===S.tipo)?' <em class="ok">sugerida</em>':''}<small>${esc(d)}</small></span></label>`;
        return`<div class="tags">${chip('A mesma para todos',!S.cada,'data-gca="0"')}${S.mil.length>1?chip('Escolher para cada militar',S.cada,'data-gca="1"'):''}</div>
        ${S.cada?S.mil.map((m,i)=>`<section class="gbox"><h3>${esc(nomeM(m))}</h3><div class="tags">${ORDEM.map(r=>chip(NOMES[r],recDe(m)===r,`data-gp="${i}:${r}"`)).join('')}</div></section>`).join(''):`<div class="grec">${RECS.map(card).join('')}</div>`}
        ${S.mil.some(m=>recDe(m)==='dispensa')?dispHTML():''}<div class="actions">${bt('Continuar →','rec')}</div>`},
      r:()=>[...new Set(S.mil.map(m=>NOMES[recDe(m)]))].join('; ') },
    { q:'Como foi a repercussão?', s:'Marque só o que dá para provar. O elogio operacional exige divulgação na imprensa.',
      h:()=>{const on=(S.reperc||[]).length;return`<div class="tags">${REPS.map((t,i)=>chip(t,(S.reperc||[]).includes(t),`data-gr="${i}"`)).join('')}</div>
        ${on?`<div class="gsub"><p class="note">Qual prova você vai anexar?</p><div class="tags">${PROVAS.map((t,i)=>chip(t,(S.provaL||[]).includes(t),`data-gpv="${i}"`)).join('')}</div><details><summary>Detalhar a prova (opcional)</summary><label>Veículo, data ou número<input data-gs="repProva" value="${esc(S.repProva)}" placeholder="Ex.: matéria do portal X de 12/12/2026"></label></details></div>`:''}
        <div class="dica">Ao continuar, você confirma que <b>não houve conduta negativa ou ilícita</b> dos indicados no fato. É requisito da nota meritória e do elogio.</div>
        <details${S.mil.some(m=>tr(m.negativa))?' open':''}><summary>Houve conduta irregular de alguém</summary>${S.mil.map((m,i)=>`<label>${esc(nomeM(m))}<input data-gn="${i}" value="${esc(m.negativa)}" placeholder="deixe em branco se não houve"></label>`).join('')}</details>
        <div class="actions">${bt('Confirmo, continuar →','rep')}</div>${on?'':'<p class="note" style="margin-top:8px">Sem repercussão, falta um requisito da nota e do elogio. Dá para completar depois.</p>'}`},
      r:()=>(S.reperc||[]).length?S.reperc.join('; ')+(tr(S.repProva)?'':' (sem prova)'):'Sem repercussão informada' },
    { q:'O que cada um fez?', s:'Já marquei o que está nos documentos. O que tem “Confirme” é sugestão: marque só se aconteceu, porque vai assinado na proposta.',
      h:()=>{const k=g().mi=Math.min(g().mi||0,S.mil.length-1),m=S.mil[k];preparaMil(m);const c=COND.caso(S),os=COND.opcoes(m,S,c,recDe(m)),base=os.filter((o,i)=>i<9||m.sel[o.id]||o.doc),vis=mais?os:base,sug=vis.filter(o=>!o.doc&&!m.sel[o.id]),tx=tr(m.livre)||COND.conduta(m,S,c,recDe(m)),prox=S.mil[k+1];
        return`<div class="tags gabas" role="tablist" aria-label="Militares">${S.mil.map((x,i)=>`<button type="button" role="tab" aria-selected="${i===k}" aria-pressed="${i===k}" data-gab="${i}">${temCond(x,c)?'✓ ':''}${esc(abrev(x))}</button>`).join('')}</div>
        <section class="gbox"><h3>${esc(nomeM(m))}</h3><p class="note">${esc(linhaF(m))}</p>
        ${m.livre!=null&&m.livre!==''||meu?'':`<div class="gcond">${vis.map(o=>`<label class="${o.doc?'':'conf'}"><input type="checkbox" data-gc="${esc(o.id)}"${m.sel[o.id]?' checked':''}><span>${esc(o.t)}<small>${o.doc?'📄 No REDS: '+esc(o.trecho.toLowerCase()):'Confirme: não está nos documentos'}</small></span></label>`).join('')||'<p class="note">Escolha a função deste militar em “Quem indicar”, ou escreva do seu jeito.</p>'}</div>
        <div class="tags">${os.length>base.length||mais?`<button type="button" data-gma>${mais?'Menos opções':'Mais opções ('+(os.length-base.length)+')'}</button>`:''}${sug.length?`<button type="button" data-gto>Aconteceu tudo: marcar as sugestões</button>`:''}<button type="button" data-gme>Escrever do meu jeito</button></div>`}
        ${tr(m.livre)||meu?`<label>Texto deste militar<textarea data-gl="${k}" id="gLivre" class="big">${esc(tx)}</textarea></label><div class="tags">${SR?'<button type="button" data-ditar="gLivre">🎙️ Ditar</button>':''}<button type="button" data-gx="${k}">✨ Melhorar com a IA</button><button type="button" data-gvo>Voltar às opções</button></div>`:`<div class="gprev"><b>Como fica na proposta</b><p id="gPrev">${esc(tx)||'Marque ao menos uma opção.'}</p><button type="button" class="lnkb" data-gtr>Trocar as frases</button></div>`}</section>
        <div class="actions">${prox?bt('Próximo: '+esc(abrev(prox))+' →','prox'):bt('Continuar →','feito')}${prox?bt('Aceitar as marcadas para todos','feito','ghost'):''}</div>
        <p style="margin:10px 0 0"><button type="button" class="lnkb" data-g="ia">✨ Procurar mais condutas no documento com a IA (opcional)</button></p>`},
      r:()=>'Condutas de '+S.mil.length+' militar'+(S.mil.length>1?'es':'')+' escolhidas' },
    { q:'Última: quem assina a proposta?',
      h:()=>{const a=S.assina||'militar',sv=salvos();return`<div class="tags">${[['militar','O próprio militar'],['chefe','Chefe direto'],['cmt','Comandante de serviço']].map(([v,t])=>chip(t,a===v,`data-gz="${v}"`)).join('')}</div>
        ${a!=='chefe'?`<p class="note">Qual militar?</p><div class="tags">${S.mil.map((m,i)=>chip(assin(m),S.pNome===assin(m),`data-gy="${i}"`)).join('')}</div>`:`${sv.length?`<p class="note">Usados antes neste aparelho</p><div class="tags">${sv.map((x,i)=>chip(x[0]+(x[1]?' · '+x[1]:''),S.pNome===x[0],`data-gsv="${i}"`)).join('')}</div>`:''}<p class="note">Função</p><div class="tags">${FCH.map((t,i)=>chip(t,S.pFunc===t,`data-gfc="${i}"`)).join('')}</div>`}
        <details${a==='chefe'&&!tr(S.pNome)?' open':''}><summary>${a==='chefe'?'Nome de quem assina':'Outro nome, cidade ou Unidade'}</summary><div class="fgrid"><label class="w">Posto/graduação, nome e número<input data-gs="pNome" value="${esc(S.pNome)}" placeholder="2º Ten PM Fulano de Tal, nº 000.000-0"></label><label>Função<input data-gs="pFunc" value="${esc(S.pFunc)}"></label><label>Cidade<input data-gs="pCidade" value="${esc(S.pCidade)}"></label><label class="w">Unidade no cabeçalho<input data-gs="unid" value="${esc(S.unid)}"></label></div></details>
        <div class="actions">${bt('Ver a proposta pronta →','ass')}</div>`},
      r:()=>[S.pNome,S.pFunc].filter(Boolean).join(', ')||'a preencher' }
  ];
  const assin=m=>[m.grad,m.nome].filter(Boolean).join(' ')+(m.num?', nº '+m.num:'');
  const temCond=(m,c)=>{preparaMil(m);return!!(tr(m.livre)||COND.conduta(m,S,c,recDe(m)))};
  function docsHTML(rem){return(S.docs||[]).length||DOCS.length?`<div class="chips">${(S.docs||[]).map((d,i)=>`<span><i>${esc(d.reds?'REDS '+d.reds:d.nome)}</i>${rem?`<button class="x" type="button" data-gu="${i}" aria-label="Remover ${esc(d.nome)}">✖</button>`:''}</span>`).join('')}${DOCS.map((f,i)=>`<span><i>${esc(f.name)}</i><button class="x" type="button" data-gv="${i}" aria-label="Remover ${esc(f.name)}">✖</button></span>`).join('')}</div>`:''}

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
  function situacao(){const q=$('gQ'),t=$('gFim');if(!t||!ativo()||docAtual==='despacho')return;const n=conferir().e.length;q.textContent=n?`Quase lá: falta${n>1?'m':''} ${n} ponto${n>1?'s':''}.`:'Pronta. Confira e leve ao SICOR.';t.textContent=(n?'Veja a lista abaixo e corrija antes de enviar.':'Copie o texto para o SICOR ou baixe em Word.')+prazoTx()}
  function prazoTx(){const d=COND.prazo(S.data);if(!d)return'';const f=d.toLocaleDateString('pt-BR'),h=new Date();h.setHours(0,0,0,0);return d<h?` O prazo de 5 dias úteis terminou em ${f}: justifique o atraso.`:` Envie até ${f}: 5 dias úteis do fato (feriado municipal não entra na conta).`}
  function ir(n){g().passo=n;erro='';sync();desenha(true)}

  /* ---------- respostas ---------- */
  const redes=()=>{salvar();const y=scrollY,ab=[...el.querySelectorAll('.gperg details')].map(x=>x.open);desenha();[...el.querySelectorAll('.gperg details')].forEach((x,n)=>{if(ab[n])x.open=true});scrollTo(0,y)};
  const provaTx=()=>{const l=S.provaL||[];S.repProva=l.length?l[0].charAt(0).toUpperCase()+l[0].slice(1)+(l.length>1?', '+l.slice(1).join(', '):''):''};
  const A={
    async doc(){S.fato=$('gFato')?$('gFato').value:S.fato;if(!DOCS.length&&!(S.docs||[]).length&&!tr(S.fato)){erro='Anexe um documento ou conte o que aconteceu.';desenha();return}
      if(DOCS.length){await lerArquivos();if(erro){sync();desenha();return}S.sintese='';S.mil.forEach(m=>{m.sel=null})}else aplicarDocs();corr=false;ir(1)},
    volta0(){ir(0)}, fato(){if(!S.data){erro='Informe a data do fato.';corr=true;desenha();return}ir(2)},
    addm(){const n=tr($('gnNome').value);if(!n){$('gnNome').focus();return}(S.todos=S.todos||[]).push(Object.assign(milNovo(),{num:tr($('gnNum').value),grad:$('gnGrad').value,nome:n,unidade:tr($('gnUni').value),ind:true,func:S.tipo==='administrativa'?['admin']:['patrulheiro']}));salvar();editM=S.todos.length-1;desenha()},
    quem(){const s=(S.todos||[]).filter(m=>m.ind);if(!s.length){erro='Marque ao menos um militar.';desenha();return}
      const ant=S.mil;S.mil=s.map(m=>{const v=ant.find(x=>tr(x.nome)&&chaveMil(x)===chaveMil(m)),n=Object.assign(milNovo(),v||{},m);if(v){n.sel=v.sel;n.livre=v.livre;n.escolha=v.escolha;n.dias=v.dias;n.negativa=v.negativa;n.ia=v.ia;if(JSON.stringify(v.func)!==JSON.stringify(m.func)||v.prendeu!==m.prendeu||v.relator!==m.relator)n.sel=null}return n});
      if(S.mil.some(m=>!m.escolha||m.escolha==='auto'||m.escolha==='nenhuma')){const r=sugRec();S.mil.forEach(m=>{if(!m.escolha||m.escolha==='auto'||m.escolha==='nenhuma')m.escolha=r})}
      const vf={};S.mil.forEach(m=>{const k=(m.func||[])[0]||'';vf[k]=(vf[k]||0)+1;if(m.v==null)m.v=(vf[k]-1)%2});editM=-1;ir(3)},
    rec(){if(S.mil.some(m=>recDe(m)==='dispensa'&&!m.dias)){erro='Escolha quantos dias de dispensa.';desenha();return}ir(4)},
    rep(){S.semNeg=true;g().mi=0;mais=meu=false;ir(5)},
    prox(){g().mi=(g().mi||0)+1;mais=meu=false;erro='';sync();desenha(true)},
    async ia(){await escrever();const e=erro;desenha();erro=e;msg('gSt',e||'Pronto: as condutas achadas aparecem no topo de cada militar. Marque as que quiser.',e?'err':'ok')},
    feito(){const c=COND.caso(S),i=S.mil.findIndex(m=>!temCond(m,c));if(i>=0){g().mi=i;erro='Marque ao menos uma conduta de '+abrev(S.mil[i])+'.';desenha(true);return}mais=meu=false;if(!tr(S.pNome)&&(S.assina||'militar')==='militar'){const m=S.mil.find(x=>x.prendeu)||S.mil[0];S.pNome=assin(m);S.pFunc='Militar interessado';S.assina='militar'}ir(6)},
    ass(){if(!tr(S.pNome)){erro='Informe quem assina.';desenha();return}if((S.assina||'militar')==='chefe'&&window.F34)F34.LS.set('recompensa34-assina',[[tr(S.pNome),tr(S.pFunc)],...salvos().filter(x=>x[0]!==tr(S.pNome))].slice(0,4));S.mil.forEach(m=>{m.fund=''});compoe();ir(FIM)}
  };
  el.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||ocup)return;const d=b.dataset,M=()=>S.mil[g().mi||0];
    if(d.g){erro='';await A[d.g]()}
    else if(d.gal!=null){mais=meu=false;ir(+d.gal)}
    else if(d.gu!=null){S.docs.splice(+d.gu,1);aplicarDocs();S.mil.forEach(m=>m.sel=null);S.sintese='';sync();desenha()}
    else if(d.gv!=null){DOCS.splice(+d.gv,1);desenha()}
    else if(d.gi!=null){const m=S.todos[+d.gi];m.ind=!m.ind;redes();const n=el.querySelector(`[data-gi="${d.gi}"]`);if(n)n.focus({preventScroll:true})}
    else if(d.ged!=null){editM=editM===+d.ged?-1:+d.ged;redes();const n=el.querySelector(`[data-ged="${d.ged}"]`);if(n)n.focus({preventScroll:true})}
    else if(d.gfu){const[i,k]=d.gfu.split(':'),m=S.todos[+i];m.func=(m.func||[]).includes(k)?m.func.filter(x=>x!==k):[...(m.func||[]),k];redes()}
    else if(d.gfl){const[i,k]=d.gfl.split(':');S.todos[+i][k]=!S.todos[+i][k];redes()}
    else if(d.gca!=null){S.cada=d.gca==='1';if(!S.cada&&!recTodos()){const r=sugRec();S.mil.forEach(m=>m.escolha=r)}redes()}
    else if(d.gp){const[i,r]=d.gp.split(':');S.mil[+i].escolha=r;redes()}
    else if(d.gmo){S.dispMot=d.gmo;redes()}
    else if(d.gdi){S.mil.forEach(m=>{m.dias=+d.gdi});redes()}
    else if(d.gr!=null){const t=REPS[+d.gr];S.reperc=(S.reperc||[]).includes(t)?S.reperc.filter(x=>x!==t):[...(S.reperc||[]),t];if(!S.reperc.length){S.provaL=[];S.repProva=''}redes()}
    else if(d.gpv!=null){const t=PROVAS[+d.gpv];S.provaL=(S.provaL||[]).includes(t)?S.provaL.filter(x=>x!==t):[...(S.provaL||[]),t];provaTx();redes()}
    else if(d.gab!=null){g().mi=+d.gab;mais=meu=false;erro='';redes()}
    else if('gma' in d){mais=!mais;redes()}
    else if('gto' in d){const m=M();el.querySelectorAll('[data-gc]').forEach(x=>{m.sel[x.dataset.gc]=true});redes()}
    else if('gme' in d){meu=true;redes();$('gLivre').focus()}
    else if('gvo' in d){M().livre='';meu=false;redes()}
    else if('gtr' in d){M().v=M().v?0:1;redes()}
    else if(d.gx!=null){const i=+d.gx,m=S.mil[i];m.atuacao=tr($('gLivre').value);b.disabled=true;sync();const o=new MutationObserver(()=>{const s=$('gSt');if(s){s.textContent=$('melSt').textContent;s.className=$('melSt').className}});o.observe($('melSt'),{childList:true,characterData:true,subtree:true,attributes:true});try{await melhorar([i])}finally{o.disconnect()}S.mil[i].livre=S.mil[i].atuacao;const t=$('melSt').textContent,c=$('melSt').className;salvar();desenha();$('gSt').textContent=t;$('gSt').className=c}
    else if(d.gz){S.assina=d.gz;if(d.gz==='chefe'){if(S.mil.some(m=>assin(m)===S.pNome)){S.pNome='';S.pFunc=''}}else{if(!S.mil.some(m=>assin(m)===S.pNome))S.pNome=assin(S.mil.find(m=>m.prendeu)||S.mil[0]);S.pFunc=d.gz==='militar'?'Militar interessado':'Comandante de serviço'}redes()}
    else if(d.gy!=null){S.pNome=assin(S.mil[+d.gy]);redes()}
    else if(d.gsv!=null){[S.pNome,S.pFunc]=salvos()[+d.gsv];redes()}
    else if(d.gfc!=null){S.pFunc=FCH[+d.gfc];redes()}});
  el.addEventListener('change',e=>{const t=e.target,d=t.dataset;
    if(t.id==='gArq'){DOCS.push(...t.files);S.fato=$('gFato')?$('gFato').value:S.fato;desenha()}
    else if(d.gc){const m=S.mil[g().mi||0];if(t.checked)m.sel[d.gc]=true;else delete m.sel[d.gc];redes();const n=el.querySelector(`[data-gc="${CSS.escape(d.gc)}"]`);if(n)n.focus({preventScroll:true})}
    else if(d.grt){const[r,tp]=d.grt.split(':');if(tp&&tp!==S.tipo){S.tipo=tp;S.mil.concat(S.todos||[]).forEach(m=>{m.func=[];m.sel=null});COND.sugerirFuncoes(S.todos||[],tp);S.mil.forEach(m=>{const v=(S.todos||[]).find(x=>chaveMil(x)===chaveMil(m));m.func=v?v.func:tp==='administrativa'?['admin']:['patrulheiro']})}S.mil.forEach(m=>{m.escolha=r});redes();const n=el.querySelector(`[data-grt="${d.grt}"]`);if(n)n.focus({preventScroll:true})}});
  el.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(d.gs){S[d.gs]=t.value;if(d.gs==='repProva')S.provaL=S.provaL||[]}else if(d.gl!=null)S.mil[+d.gl].livre=t.value;else if(d.gn!=null)S.mil[+d.gn].negativa=t.value;else if(d.gt2){const[i,k]=d.gt2.split(':');S.todos[+i][k]=t.value}else if(t.id==='gFato')S.fato=t.value;else return;salvar()});
  /* descrição do fato: curta e completa saem na hora; “de outro jeito” usa a IA */
  $('sintBts').addEventListener('click',async e=>{const b=e.target.closest('[data-sint]');if(!b)return;
    if(b.dataset.sint!=='outra'){S.sintModo=b.dataset.sint;S.sintese=S.sintAuto=COND.sintese(S,S.sintModo);salvar();minuta();msg('pSt','Descrição refeita.','ok');return}
    const bs=$('sintBts').querySelectorAll('button');bs.forEach(x=>x.disabled=true);
    try{const j=lerJSON(await pedirIA(R.montarSintese(Object.assign(dadosBase(),{fato:RedsR.mascarar(S.fato),sintese:S.sintese}),b.dataset.sint),[],'pSt'));if(tr(j.sintese)){S.sintese=limpaRot(tr(j.sintese));salvar();minuta();msg('pSt','Descrição refeita. Confira os fatos.','ok')}}catch(x){msg('pSt',x.message||String(x),'err')}finally{bs.forEach(x=>x.disabled=false)}});

  /* ---------- troca de modo ---------- */
  function modo(m,semSalvar){document.body.classList.toggle('guiado',m==='guiado');document.querySelectorAll('[data-modo]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo===m));if(!semSalvar&&window.F34)F34.LS.set('recompensa34-modo',m);
    if(m==='guiado'){document.querySelectorAll('.etapa').forEach(x=>x.classList.add('hidden'));el.classList.remove('hidden');desenha()}else{el.classList.add('hidden');const at=document.querySelector('.tabs [aria-selected=true]');etapa(g().passo>=FIM?'e4':at?at.dataset.e:'e1')}}
  document.querySelectorAll('[data-modo]').forEach(b=>b.addEventListener('click',()=>{sync();modo(b.dataset.modo)}));
  $('trocaIA').addEventListener('click',()=>{const h=$('iaCard').classList.toggle('mostra');$('trocaIA').setAttribute('aria-expanded',h)});
  $('pronta').addEventListener('click',e=>{if(e.target.closest('[data-irrep]')){modo('guiado');ir(4)}});
  return{situacao,modo,desenha,ativo,ir,
    /* depois de carregar rascunho, histórico ou ocorrência do Gerador de Releases */
    apos(){if(!ativo())return;if(!S.g&&S.analisado&&S.mil.some(m=>tr(m.nome)))S.g={passo:FIM,v:2};if(!S.todos&&S.mil.some(m=>tr(m.nome)))S.todos=S.mil.map(m=>Object.assign({},m,{ind:true}));g();desenha(true)},
    inicio(){const m=(window.F34&&F34.LS.get('recompensa34-modo','guiado'))||'guiado',velho=!S.g&&(tr(S.fato)||S.mil.some(x=>tr(x.nome)));modo(velho?'completo':m,true)}};
})();
