{
const $=s=>document.querySelector(s),M=$('#main'),S={blocos:null,desfiles:null,pontos:null,config:null};
let db=null,dl=null,podeEscrever=true,sujo=false,novo=null,filtro={t:'',s:'',r:'',st:''},rasc=null,carregou=false,fichaId='';
let eu='';
const cfg=()=>S.config?.[0]||{};
const B=id=>S.blocos.find(b=>b.id===id);
const D=()=>S.desfiles.map(d=>({...d,nome:B(d.bloco)?.nome||'Sem bloco'})).sort((a,b)=>String(a.data).localeCompare(b.data)||de(a)-de(b));
const todos=()=>D().filter(d=>d.status!=='CANCELADO');
let foco='';try{foco=localStorage.getItem('carnaval17-setor')||''}catch(e){}
const noFoco=b=>!foco||b?.setor===foco;
const ativos=()=>todos().filter(d=>noFoco(B(d.bloco)));
const confl=()=>{const s=new Set(ativos().map(d=>d.id));return conflitos(todos()).filter(k=>s.has(k.a.id)||s.has(k.b.id))};
const barSetor=()=>`<div class="barset"><label for="foco" style="margin:0">Setor</label><select id="foco">${opt(SETORES,foco,'Toda a 17ª Cia')}</select></div>`;
const doBloco=id=>D().filter(d=>d.bloco===id);
const cancelado=b=>{const x=doBloco(b.id);return x.length>0&&x.every(d=>d.status==='CANCELADO')};
const vivosT=()=>S.blocos.filter(b=>!cancelado(b)),vivos=()=>vivosT().filter(noFoco);
const NR={Alto:3,'Médio':2,Baixo:1};
const riscoB=(b,cf)=>doBloco(b.id).filter(d=>d.status!=='CANCELADO').map(d=>risco(d,b,cf)).sort((x,y)=>NR[y.n]-NR[x.n])[0]||{n:b.risco||'Baixo',pq:[]};
const tagR=r=>`<span class="tag ${r.n==='Alto'?'alto':r.n==='Médio'?'medio':''}" title="${esc(r.pq.join(', '))}">Risco ${r.n.toLowerCase()}</span>`;
const opt=(l,v,vz)=>(vz!=null?`<option value="">${vz}</option>`:'')+l.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const ro=()=>podeEscrever?'':' disabled';

/* gravação */
let tt;
function toast(t,f){clearTimeout(tt);const e=$('#toast');e.hidden=false;e.textContent=t;if(f){const b=document.createElement('button');b.textContent='Desfazer';b.onclick=()=>{e.hidden=true;f()};e.append(b)}tt=setTimeout(()=>e.hidden=true,f?9000:4500)}
const limpo=o=>{const{id,nome:_n,...r}=o;return JSON.parse(JSON.stringify(r))};
const corpo=(col,id)=>{const x=S[col==='config'?'config':col].find(y=>y.id===id);if(!x)return null;const{id:_,...r}=x;return JSON.parse(JSON.stringify(r))};
const NOMES={nome:'nome',organizador:'organizador',celular:'celular',fixo:'telefone fixo',email:'e-mail',org2:'2º contato',cel2:'celular do 2º contato',email2:'e-mail do 2º contato',outros:'outros contatos',setor:'setor',responsavel:'responsável',situacao:'situação',dataContato:'data do contato',dataReuniao:'data da reunião',meio:'meio da reunião',bos:'nº do BOS',enviadoP3:'envio à P3',artista:'artista de notoriedade',risco:'risco',perguntas:'perguntas específicas',motivo:'motivo das perguntas',obs:'observações',status:'status',estilo:'estilo',prazo:'prazo da P3',meta:'meta interna',horario:'horário',local:'local',blocos:'blocos',...CAMPOS};
function descreve(ops,antes,msg){
  const curto=v=>{v=v==null||v===''?'vazio':/^\d{4}-\d\d-\d\d(T|$)/.test(v)?br(v)+(hora(v)?' '+hora(v):''):String(v).replace(/\n/g,' ');return v.length>90?v.slice(0,90)+'…':v},ls=[],alvos=new Set();
  ops.forEach(([t,c,d],i)=>{const[col,id]=c.split('/'),v=antes[i][1]||{},x=t==='del'?v:{...v,...d};
    const n=col==='blocos'?x.nome:col==='desfiles'?`${B(x.bloco)?.nome||S.blocos.find(b=>b.id===x.bloco)?.nome||'Bloco'}`:col==='pontos'?'Ponto de atenção':'Modelos';alvos.add(n);
    const pre=col==='desfiles'?`desfile de ${br(v.data||x.data)}: `:'';
    if(t==='del')ls.push(pre+(col==='desfiles'?'excluído':n+' excluído'));else if(!antes[i][1])ls.push(pre+(col==='desfiles'?'incluído':n+' incluído'));
    else for(const k in d){if(k==='cadastro'||k==='id')continue;const o=d[k];if(o&&typeof o==='object'){for(const s in o)if(String(v[k]?.[s]??'')!==String(o[s]??''))ls.push(`${pre}${k==='real'?'no dia, '+(ETP[s]||s).toLowerCase():(ROT[s]||s).toLowerCase()}: ${curto(v[k]?.[s])} → ${curto(o[s])}`)}
      else if(String(v[k]??'')!==String(o??''))ls.push(`${pre}${NOMES[k]||'texto do modelo'}: ${curto(v[k])} → ${curto(o)}`)}});
  return [...alvos].join(', ').slice(0,120)+' - '+msg.split('. ')[0].replace(/\.$/,'')+'\n\n'+ls.join('\n')}
// Valores anteriores só dos campos alterados: desfazer não mexe no que outra pessoa salvou
const volta=(d,v)=>Object.fromEntries(Object.entries(d).map(([k,n])=>[k,n&&typeof n==='object'&&!Array.isArray(n)?volta(n,v?.[k]||{}):v?.[k]??(typeof n==='number'?null:'')]));
async function gravar(ops,msg,desf=true){
  if(!db){toast('O banco de dados não está disponível agora.');return false}
  const antes=ops.map(o=>[o[1],corpo(...o[1].split('/'))]);
  try{await db.lote(ops,descreve(ops,antes,msg));
    toast(msg,desf&&(()=>gravar(antes.map(([c,v],i)=>!v?['del',c]:ops[i][0]==='update'?['update',c,volta(ops[i][2],v)]:['set',c,v]),'Alteração desfeita.',false)));return true}
  catch(e){toast(e.code==='invalid_argument'?(e.message!=='invalid_argument'?e.message:'Sua chave não permite gravar. Peça um código novo ao administrador.'):e.code==='revoked'?'A chave de acesso venceu ou foi cancelada. O que você digitou continua na tela; copie antes de sair.':'Não foi possível salvar tudo. O que você digitou continua na tela; tente de novo.');return false}}
function pergunta(t,txt,ok,f){const d=$('#dlg');d.innerHTML=`<h2>${esc(t)}</h2><p style="margin-top:12px">${esc(txt)}</p><div class="lin"><button data-x="fechar">Voltar</button><button class="per" id="dlg-ok">${esc(ok)}</button></div>`;d.showModal();$('#dlg-ok').onclick=()=>{d.close();f()}}
const novoId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
async function copiar(t){try{await navigator.clipboard.writeText(t);toast('Texto copiado.')}catch(e){const d=$('#dlg');d.innerHTML='<h3>Copie o texto</h3><textarea style="min-height:260px"></textarea><button data-x="fechar">Fechar</button>';d.querySelector('textarea').value=t;d.showModal();d.querySelector('textarea').select()}}

/* painel */
function painel(){
  const bs=vivos(),ds=ativos(),cf=confl(),c=cfg(),n=bs.length,falta=c.prazo?dias(hojeISO(),c.prazo):null;
  const cont=[['Reuniões concluídas',b=>b.situacao==='Concluído'],['BOS registrados',b=>b.bos],['Enviados à P3',b=>b.enviadoP3]];
  const tot=ds.reduce((s,d)=>s+(+d.publico||0),0),nc=ds.filter(d=>d.status!=='APROVADO').reduce((s,d)=>s+(+d.publico||0),0);
  const dd=[...new Set(ds.map(d=>d.data))].map(x=>{const l=ds.filter(d=>d.data===x),t=l.reduce((s,d)=>s+(+d.publico||0),0);return{x,l,t,n:l.filter(d=>d.status!=='APROVADO').reduce((s,d)=>s+(+d.publico||0),0)}}),mx=Math.max(1,...dd.map(d=>d.t));
  const v={};ds.forEach(d=>{const k=[...vias(d)][0]||'LOCAL A INFORMAR';v[k]=(v[k]||0)+(+d.publico||0)});
  const vv=Object.entries(v).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const fila=bs.filter(b=>b.situacao!=='Concluído').map(b=>({b,r:riscoB(b,cf),d:doBloco(b.id).find(d=>d.status!=='CANCELADO')})).sort((a,b)=>{const p=x=>x.d&&dias(hojeISO(),x.d.data)<=30?0:1;return p(a)-p(b)||NR[b.r.n]-NR[a.r.n]||String(a.d?.data).localeCompare(b.d?.data)});
  const abertas=bs.filter(b=>b.situacao!=='Concluído').length,mt=c.meta?dias(hojeISO(),c.meta):null,ritmo=!abertas||mt==null?'':mt<0?`A meta interna (${br(c.meta).slice(0,5)}) passou com ${abertas} reuni${abertas>1?'ões':'ão'} em aberto.`:`Meta interna: ${br(c.meta).slice(0,5)}. Para cumprir, ${Math.ceil(abertas/(mt+1))} reuni${Math.ceil(abertas/(mt+1))>1?'ões':'ão'} por dia, contando hoje.`;
  const pend=bs.map(b=>({b,p:pendencias(b,doBloco(b.id).filter(d=>d.status!=='CANCELADO'))})).filter(x=>x.p.length),semSetor=bs.filter(b=>!b.setor).length;
  const semP3=bs.filter(b=>b.situacao==='Concluído'&&(!b.bos||!b.enviadoP3));
  const ps=foco?[]:SETORES.map(s=>{const l=vivosT().filter(b=>b.setor===s);return{s,l,f:l.filter(b=>b.situacao==='Concluído').length,p:todos().filter(d=>B(d.bloco)?.setor===s).reduce((x,d)=>x+(+d.publico||0),0)}});
  if(!bs.length)return barSetor()+'<p class="vazio">Nenhum bloco neste setor. Se for o caso, a ordem pede justificar formalmente a inexistência à P3.</p>';
  return barSetor()+`<section class="topo"><div class="prazo"><p>${falta==null?'Prazo da P3 não definido':falta>=0?(falta===1?'Falta':'Faltam'):'Prazo vencido há'}</p><b>${falta==null?'–':Math.abs(falta)}</b><p>${falta==null?'':`dia${Math.abs(falta)===1?'':'s'} para o retorno à P3 (${br(c.prazo)}, ${semana(c.prazo)})`}</p></div>
  <div class="anda">${cont.map(([t,f],i)=>{const q=bs.filter(f).length;return `<div><div class="t"><span>${t}</span><b>${q} de ${n}</b></div><div class="seg">${bs.map((_,j)=>`<i class="${j<q?'ok':''}"></i>`).join('')}</div></div>`}).join('')}${ritmo?`<p style="margin:0;font-weight:600">${ritmo}</p>`:''}</div></section>
  <div class="kp"><div><b>${ds.length}</b>${ds.length===1?'desfile':'desfiles'} em ${dd.length} dia${dd.length===1?'':'s'}</div><div><b>${nf(tot)}</b>público previsto</div><div><b>${nf(nc)}</b>em desfiles não aprovados</div><div><b class="red">${cf.length}</b>conflitos de local e horário</div></div>
  <section class="cx"><h2>Público por dia</h2><p class="peq">Toque em um dia para abrir a agenda. Área listrada: desfiles ainda não aprovados. O mesmo folião pode ir a mais de um desfile.</p>
  <div class="cols">${dd.map(d=>`<a href="#dia-${d.x}" title="${br(d.x)}: ${nf(d.t)} pessoas"><b>${d.t>=1e4?Math.round(d.t/1e3)+'<em> mil</em>':d.t<1e3?d.t:(d.t/1e3).toLocaleString('pt-BR',{maximumFractionDigits:1})+'<em> mil</em>'}</b><i class="n" style="height:${d.n/mx*78}%;${d.n?'':'display:none'}"></i><i style="height:${(d.t-d.n)/mx*78}%"></i><span>${br(d.x).slice(0,5)}</span></a>`).join('')}</div></section>
  ${ps.length?`<section class="cx"><h2>Por setor</h2>${ps.map(x=>`<div class="item"><span><b>${esc(x.s)}</b><br><span class="peq">${x.l.length} bloco${x.l.length===1?'':'s'} · ${nf(x.p)} pessoas</span></span><button data-x="foco" data-id="${esc(x.s)}">${x.f} de ${x.l.length} reuniões</button><div class="barra"><i style="width:${x.l.length?x.f/x.l.length*100:0}%"></i></div></div>`).join('')}</section>`:''}
  <div class="g2"><section class="cx"><h2>Falar primeiro com</h2><p class="peq">Desfiles nos próximos 30 dias e, depois, maior risco.</p>${fila.slice(0,8).map(x=>`<a class="item" href="#b-${esc(x.b.id)}"><span><b>${esc(x.b.nome)}</b><br><span class="peq">${x.d?br(x.d.data):'sem data'} · ${esc(x.b.situacao)}</span></span>${tagR(x.r)}</a>`).join('')||'<p>Todas as reuniões foram concluídas.</p>'}${fila.length>8?`<a href="#blocos" class="peq">Ver os outros ${fila.length-8}</a>`:''}
  ${semP3.length?`<h3 style="margin-top:18px">Falta BOS ou envio à P3</h3>${semP3.map(b=>`<a class="item" href="#b-${esc(b.id)}"><b>${esc(b.nome)}</b><span class="tag av">${!b.bos?'Sem BOS':'Sem envio'}</span></a>`).join('')}`:''}
  <h3 style="margin-top:22px">Público por via principal</h3>${vv.map(([k,q])=>`<div class="item"><span>${esc(bonito(k))}</span><b>${nf(q)}</b><div class="barra"><i style="width:${q/vv[0][1]*100}%"></i></div></div>`).join('')}</section>
  <section class="cx"><h2>Conflitos</h2><p class="peq">Calculados pela via e pelo horário. Mudam quando o desfile muda.</p>${cf.map(k=>`<a class="item" href="#dia-${k.a.data}"><span><b>${esc(k.a.nome)} e ${esc(k.b.nome)}</b><br><span class="peq">${br(k.a.data).slice(0,5)}, ${k.sobre?`${hm(k.i)} às ${hm(k.f)}`:`às ${hm(k.i)}`} · ${esc(bonito(k.via))}</span></span><span class="tag ${k.sobre?'av':''}">${k.sobre?'Sobreposição':'Sem intervalo'}</span></a>`).join('')||'<p>Nenhum conflito.</p>'}</section></div>
  <section class="cx"><h2>Dados a corrigir ou confirmar</h2>${semSetor?`<p style="margin-top:8px">${semSetor===bs.length?'Nenhum bloco tem':semSetor+' blocos ainda não têm'} setor definido. A ordem é por comandante de setor: preencha na ficha de cada bloco.</p>`:''}${pend.map(x=>`<a class="item" href="#b-${esc(x.b.id)}"><span><b>${esc(x.b.nome)}</b><br>${esc(x.p.join('; '))}</span></a>`).join('')}</section>
  <section class="cx"><div class="lin entre"><h2>Pontos de atenção</h2><button data-x="ponto"${ro()}>Novo ponto</button></div>${[...S.pontos].sort((a,b)=>(a.data||'9').localeCompare(b.data||'9')||a.ordem-b.ordem).map(p=>`<div class="item"><span><b>${p.data?br(p.data).slice(0,5):'A confirmar'}${p.horario?', '+esc(p.horario):''} · ${esc(p.blocos)}</b><br>${esc(p.obs)}<br><span class="peq">${esc(p.local)}</span></span><button data-x="ponto" data-id="${esc(p.id)}"${ro()}>Editar</button></div>`).join('')}</section>`}

/* agenda */
const mapa=d=>{let l=linhas(d.trajeto).filter((x,i,a)=>x!==a[i-1]);if(l.length>9){const k=l;l=Array.from({length:9},(_,i)=>k[Math.round(i*(k.length-1)/8)])}return 'https://www.google.com/maps/dir/'+l.map(x=>encodeURIComponent(x+', Belo Horizonte - MG')).join('/')};
function agenda(dia){
  const ds=ativos(),dd=[...new Set(ds.map(d=>d.data))];if(!dd.length)return barSetor()+'<p class="vazio">Nenhum desfile neste setor.</p>';
  if(!dd.includes(dia))dia=dd.find(x=>x>=hojeISO())||dd[dd.length-1];
  const l=ds.filter(d=>d.data===dia),cf=confl().filter(k=>k.a.data===dia),a=Math.floor(Math.min(...l.map(de))/60)*60,z=Math.ceil(Math.max(...l.map(ate))/60)*60,pc=m=>(m-a)/(z-a)*100,ps=(z-a)/60>9?120:60;
  let hs='';for(let m=a;m<z;m+=ps)hs+=`<i style="left:${pc(m)}%">${Math.floor(m/60)%24}h</i>`;
  return barSetor()+`<h2>Agenda dos desfiles</h2><div class="dias">${dd.map(x=>`<a class="bt ${x===dia?'pri':''}" href="#dia-${x}"><span>${br(x).slice(0,5)}</span><small>${semana(x).slice(0,3)}</small></a>`).join('')}</div>
  <section class="cx"><div class="lin entre"><h2>${br(dia).slice(0,5)}, ${semana(dia)}</h2><button data-x="copiadia" data-id="${dia}">Copiar resumo do dia</button></div>
  <p style="margin-top:8px">${l.length} desfile${l.length>1?'s':''} · ${nf(l.reduce((s,d)=>s+(+d.publico||0),0))} pessoas · pico simultâneo estimado de ${nf(pico(l))}</p>
  <div class="regua"><div class="hr">${hs}</div>${l.map(d=>{const f=x=>{x=minu(x);return x<de(d)?x+1440:x};return `<a class="fx" href="#b-${esc(d.bloco)}"><span class="n">${esc(d.nome)}<small>${nf(d.publico)} · ${esc(d.conc)} às ${esc(d.disp)}</small></span><span class="tr"><i style="left:${pc(de(d))}%;width:${pc(ate(d))-pc(de(d))}%"></i><i class="d" style="left:${pc(f(d.ini))}%;width:${pc(f(d.enc))-pc(f(d.ini))}%"></i>${cf.filter(k=>k.sobre&&(k.a.id===d.id||k.b.id===d.id)).map(k=>`<i class="c" style="left:${pc(k.i)}%;width:${pc(k.f)-pc(k.i)}%"></i>`).join('')}</span></a>`}).join('')}</div>
  <p class="peq" style="margin-top:14px"><i class="ch d"></i> desfile &nbsp; <i class="ch"></i> concentração e dispersão &nbsp; <i class="ch c"></i> sobreposição na mesma via</p>
  ${cf.map(k=>`<p class="red">${k.sobre?'Sobreposição':'Sem intervalo'}: ${esc(k.a.nome)} e ${esc(k.b.nome)}, ${k.sobre?`das ${hm(k.i)} às ${hm(k.f)}`:`às ${hm(k.i)}`}, na ${esc(bonito(k.via))}.</p>`).join('')}</section>
  <div class="g2">${l.map(d=>{const b=B(d.bloco)||{},r=b.resp||{};return `<section class="cx"><div class="lin entre"><h3 style="margin:0"><a href="#b-${esc(d.bloco)}">${esc(d.nome)}</a></h3>${tagR(risco(d,b,cf))}</div><dl style="margin-top:12px"><dt>Horários</dt><dd>${esc(d.conc)} concentração, ${esc(d.ini)} início, ${esc(d.enc)} fim, ${esc(d.disp)} dispersão</dd><dt>Público</dt><dd>${nf(d.publico)}</dd><dt>Status</dt><dd>${esc(d.status)}</dd><dt>Trajeto</dt><dd>${esc(pontas(d)[0])} até ${esc(pontas(d)[1])}<br><a href="${esc(mapa(d))}" target="_blank" rel="noopener">Abrir no Google Maps</a></dd><dt>Estrutura</dt><dd>${esc(r.estrutura||d.equip||'a informar')}</dd><dt>Organizador</dt><dd>${esc(b.organizador)}, ${esc(b.celular)}</dd><dt>2º contato</dt><dd>${esc(b.org2)}, ${esc(b.cel2)}</dd><dt>Parar o som</dt><dd>${r.emergencia?esc(r.emergencia):'<span class="red">a confirmar na reunião</span>'}</dd></dl>${dia<=hojeISO()?aoVivo(d):''}</section>`}).join('')}</div>${dia>hojeISO()?'<p class="peq" style="margin-top:14px">No dia do desfile, aparecem aqui os botões para marcar os horários reais e o público observado.</p>':''}`}
const ETP={conc:'Concentração',ini:'Início',enc:'Som encerrado',disp:'Via liberada'};
const aoVivo=d=>{const r=d.real||{};return `<h3 style="margin:18px 0 8px">Acompanhamento do dia</h3><div class="etp">${Object.entries(ETP).map(([k,t])=>`<button data-x="marca" data-id="${esc(d.id)}|${k}" class="${r[k]?'pri':''}"${ro()}>${t}<b>${esc(r[k]||'marcar')}</b></button>`).join('')}</div><p class="peq" style="margin:10px 0">${r.publico?'Público observado: '+nf(r.publico)+'. ':''}${esc(r.obs||'')}</p><button data-x="real" data-id="${esc(d.id)}"${ro()}>Público observado e ocorrências</button>`};
function locais(){const ds=ativos(),v={};ds.forEach(d=>vias(d).forEach(k=>(v[k]=v[k]||[]).push(d)));
  return barSetor()+`<h2>Locais</h2><p class="peq" style="margin-top:8px">Cada via dos trajetos, com os desfiles que passam por ela. Um desfile aparece em todas as vias do seu trajeto.</p><div class="g2">${Object.entries(v).map(([k,l])=>({k,l,t:l.reduce((s,d)=>s+(+d.publico||0),0)})).sort((a,b)=>b.t-a.t).map(x=>`<section class="cx"><h3>${esc(bonito(x.k))}</h3><p>${x.l.length} desfile${x.l.length>1?'s':''} · ${nf(x.t)} pessoas · <a href="https://www.google.com/maps/search/${encodeURIComponent(x.k+', Belo Horizonte - MG')}" target="_blank" rel="noopener">abrir no mapa</a></p>${x.l.map(d=>`<a class="item" href="#dia-${esc(d.data)}"><span><b>${esc(d.nome)}</b><br><span class="peq">${br(d.data).slice(0,5)}, ${esc(d.conc)} às ${esc(d.disp)}</span></span><b>${nf(d.publico)}</b></a>`).join('')}</section>`).join('')}</div>`}
function textoDia(dia){return `BLOCOS EM ${br(dia)} (${semana(dia)}) - 17ª Cia / 34º BPM\n\n`+ativos().filter(d=>d.data===dia).map(d=>{const b=B(d.bloco)||{};return `${d.nome}${d.status==='APROVADO'?'':` (${d.status})`}\n${resumoDesf(d)}\nOrganizador: ${b.organizador}, ${b.celular}\nPode parar o som: ${b.resp?.emergencia||'a confirmar'}`}).join('\n\n')}

/* blocos */
function lista(){
  const cf=conflitos(todos());let l=S.blocos.map(b=>({b,r:riscoB(b,cf),d:doBloco(b.id),c:cancelado(b)}));
  l=l.filter(x=>(filtro.s==='Cancelados'?x.c:!x.c)&&(!filtro.s||filtro.s==='Cancelados'||x.b.situacao===filtro.s)&&(!filtro.r||x.r.n===filtro.r)&&(!filtro.st||(x.b.setor||'Sem setor')===filtro.st)&&(!filtro.t||JSON.stringify([x.b.nome,x.b.organizador,x.b.org2,x.b.celular,x.d.map(d=>[d.trajeto,br(d.data)])]).toLowerCase().includes(filtro.t.toLowerCase()))).sort((a,b)=>String(a.d[0]?.data||'9').localeCompare(b.d[0]?.data||'9'));
  return `<p class="peq" style="margin:12px 0">${l.length} bloco${l.length===1?'':'s'}</p>`+l.map(({b,r,d})=>`<div class="bl"><a href="#b-${esc(b.id)}">${esc(b.nome)}</a><span class="peq">${d.map(x=>br(x.data).slice(0,5)).join(', ')||'sem data'}<br>${d[0]?nf(Math.max(...d.map(x=>+x.publico||0)))+' pessoas'+(d.length>1?' por dia':''):''}</span>${tagR(r)}<select id="sit-${esc(b.id)}" data-sit="${esc(b.id)}" aria-label="Situação de ${esc(b.nome)}"${ro()}>${opt(SITS,b.situacao)}</select><span class="peq">${esc(b.setor||'Setor a definir')}<br>${b.bos?'BOS '+esc(b.bos):'Sem BOS'}${b.enviadoP3?' · enviado à P3':''}</span></div>`).join('')}
function blocos(){
  const st=[...new Set(S.blocos.map(b=>b.setor||'Sem setor'))].sort();
  return `<div class="lin entre"><h2>Blocos</h2><button class="pri" data-x="novobloco"${ro()}>Novo bloco</button></div><div class="filt"><input id="f-t" type="search" placeholder="Buscar bloco, organizador, rua ou data" aria-label="Buscar" value="${esc(filtro.t)}"><select id="f-s" aria-label="Situação">${opt([...SITS,'Cancelados'],filtro.s,'Todas as situações')}</select><select id="f-r" aria-label="Risco">${opt(['Alto','Médio','Baixo'],filtro.r,'Todos os riscos')}</select><select id="f-st" aria-label="Setor">${opt(st,filtro.st,'Todos os setores')}</select></div><section class="cx" id="lista">${lista()}</section>`}

/* ficha */
const fid=k=>'c-'+k.replace(/[^\w-]/g,'-');
const inp=(k,r,v,t='text',cl='',ex='')=>`<label class="${cl}">${r}${t==='area'?`<textarea id="${fid(k)}" data-f="${esc(k)}"${ex}${ro()}>${esc(v)}</textarea>`:`<input id="${fid(k)}" data-f="${esc(k)}" type="${t}" value="${esc(v)}"${ex}${ro()}>`}</label>`;
const sel=(k,r,v,l,vz)=>`<label>${r}<select id="${fid(k)}" data-f="${esc(k)}"${ro()}>${opt(l,v,vz)}</select></label>`;
function ficha(id){
  const b=novo&&novo.id===id?novo:B(id);if(!b)return '<p class="vazio">Este bloco não existe mais. <a href="#blocos">Voltar aos blocos</a></p>';
  const ds=doBloco(id),av=ds.filter(d=>d.status!=='CANCELADO'),cf=conflitos(todos()),meus=cf.filter(k=>k.a.bloco===id||k.b.bloco===id),r=b.resp||{},R=riscoB(b,cf),B_='b.',ruim=foneRuim(b.celular),ruim2=b.cel2?foneRuim(b.cel2):'';
  const f=(k,t,ty,cl)=>inp(B_+k,t,b[k],ty,cl),q=(k,t,ty='area')=>inp('r.'+k,t,r[k],ty);
  const url=n=>`https://wa.me/55${digitos(b.celular)}?text=${encodeURIComponent(mensagem(n,b,av,cfg(),eu))}`;
  return `<p><a href="#blocos">Voltar aos blocos</a></p><div class="lin entre"><h2>${esc(b.nome||'Novo bloco')}</h2>${tagR(R)}</div>${R.pq.length?`<p class="peq">Motivos do risco: ${esc(R.pq.join(', '))}.</p>`:''}
  ${meus.map(k=>`<p class="red">${br(k.a.data).slice(0,5)}: ${k.sobre?'sobreposição':'sem intervalo'} com ${esc(k.a.bloco===id?k.b.nome:k.a.nome)}, ${k.sobre?`das ${hm(k.i)} às ${hm(k.f)}`:`às ${hm(k.i)}`}.</p>`).join('')}
  ${(x=>x.length?`<p><b>Mesmo contato em:</b> ${x.map(y=>`<a href="#b-${esc(y.id)}">${esc(y.nome)}</a>`).join(', ')}. Uma conversa pode adiantar todos, com um registro para cada bloco.</p>`:'')(mesmoContato(b,vivosT()))}
  <form id="ficha" data-id="${esc(id)}" autocomplete="off">
  <section class="cx"><h3>Andamento</h3><div class="f3">${sel(B_+'situacao','Situação',b.situacao,SITS)}${f('dataContato','Data e hora do contato','datetime-local')}${f('dataReuniao','Data e hora da reunião','datetime-local')}${sel(B_+'meio','Meio da reunião',b.meio,['aplicativo WhatsApp','ligação telefônica','videochamada','encontro presencial'],'A definir')}${f('bos','Nº do BOS (A19099)')}${f('enviadoP3','Enviado à P3 em','date')}${sel(B_+'setor','Setor',b.setor,SETORES,'A definir')}${f('responsavel','Militar responsável')}${sel(B_+'risco','Risco',b.risco,['Alto','Médio','Baixo'],'Automático')}</div><p style="margin-top:12px"><button type="button" data-x="feita"${ro()}>Reunião feita agora</button></p></section>
  <section class="cx"><h3>Contatos</h3><div class="f3">${f('nome','Nome do bloco')}${f('organizador','Organizador')}${f('celular','Celular')}${f('email','E-mail')}${f('fixo','Telefone fixo')}<span></span>${f('org2','2º contato')}${f('cel2','Celular do 2º contato')}${f('email2','E-mail do 2º contato')}${f('outros','Outros contatos','area','w')}</div>${ruim&&!novo?`<p class="red">Celular do organizador: ${ruim}. Use o 2º contato ou o e-mail.</p>`:''}${ruim2?`<p class="red">Celular do 2º contato: ${ruim2}.</p>`:''}</section>
  ${novo&&novo.id===id?'<p class="peq" style="margin-top:14px">Salve o bloco para incluir os desfiles e gerar as mensagens.</p>':`
  <section class="cx"><div class="lin entre"><h3 style="margin:0">Desfiles</h3><button type="button" data-x="novodesf"${ro()}>Incluir desfile</button></div>${ds.map(d=>{const p='d.'+d.id+'.',m=mudou(d);return `<div class="desf"><div class="f5">${inp(p+'data','Data',d.data,'date')}${inp(p+'conc','Concentração',d.conc,'time')}${inp(p+'ini','Início',d.ini,'time')}${inp(p+'enc','Encerramento',d.enc,'time')}${inp(p+'disp','Dispersão',d.disp,'time')}${inp(p+'publico','Público previsto',d.publico,'number')}</div><div class="f3" style="margin-top:12px">${sel(p+'status','Status',d.status,STATUS)}${inp(p+'equip','Equipamentos',d.equip)}${inp(p+'estilo','Estilo',d.estilo)}${inp(p+'trajeto','Trajeto (um endereço por linha)',d.trajeto,'area','w')}</div><div class="lin entre" style="margin-top:8px"><span class="peq">Público anterior: ${nf(d.pubAnt)} · declarado: ${nf(d.pubDecl)} · planejado: ${nf(d.pubPlan)}${d.linha?` · linha ${esc(d.linha)} da planilha · ${esc(d.cia)} Cia`:''}</span><span class="lin"><a class="bt" href="${esc(mapa(d))}" target="_blank" rel="noopener">Ver no mapa</a><button type="button" class="per" data-x="deldesf" data-id="${esc(d.id)}"${ro()}>Excluir</button></span></div>${m.length?`<p style="margin-top:8px"><span class="tag medio">Mudou do cadastro</span> ${m.map(k=>`${CAMPOS[k]}: era ${esc(val(k,d.cadastro[k]))}`).join('; ')}</p>`:''}</div>`}).join('')||'<p>Nenhum desfile cadastrado.</p>'}</section>
  <section class="cx"><h3>Conversa no WhatsApp</h3>${ruim?`<p class="red">O celular cadastrado não serve para WhatsApp (${ruim}). Corrija o número ou contate por e-mail: ${esc(b.email)}</p>`:!eu?`<p>Informe seu posto/graduação e nome para montar a mensagem. Fica salvo só neste aparelho.</p><div class="lin"><input id="eu" style="max-width:360px" placeholder="Ex.: 2º Sgt PM Fulano" aria-label="Seu posto, graduação e nome"><button type="button" class="pri" data-x="eu">Usar este nome</button></div>`:`<p class="peq">Mensagens em nome de ${esc(eu)}. <a href="#modelos">Mudar</a>. O WhatsApp abre com o texto pronto e você confirma o envio. Depois, atualize a situação.</p><div class="lin">${['Abertura','Perguntas gerais','Perguntas específicas','Encerramento'].map((t,i)=>`<a class="bt" target="_blank" rel="noopener" href="${esc(url(i+1))}">${i+1}. ${t}</a>`).join('')}</div><details><summary>Ler as mensagens</summary><div class="pre">${[1,2,3,4].map(n=>esc(mensagem(n,b,av,cfg(),eu))).join('\n\n—\n\n')}</div></details>`}
  <div class="g2">${f('perguntas','Perguntas específicas (vão na mensagem 3)','area')}${f('motivo','Por que perguntar (uso interno, não é enviado)','area')}</div></section>
  <section class="cx"><div class="lin entre" style="margin-bottom:12px"><h3 style="margin:0">Respostas do organizador</h3><button type="button" class="pri" data-x="conversa"${ro()}>Preencher com a conversa</button></div><div class="f3">${sel('r.confirmado','Desfile confirmado?',r.confirmado,['Sim','Sim, com alterações','Ainda não definido','Não'],'A responder')}${q('funcao','Função no bloco','text')}${sel(B_+'artista','Artista de notoriedade?',b.artista,['Sim','Não'],'A confirmar')}${q('publico','Público esperado pelo organizador','text')}${q('publicoAnt','Público na última edição','text')}${q('emergencia','Quem pode parar o som (nome e celular)','text')}${sel('r.alinhado','Procedimentos alinhados?',r.alinhado,['Sim','Não'],'A responder')}</div><div class="g2">${q('artistas','Artistas ou atrações, com horário')}${q('estrutura','Estrutura')}${q('seguranca','Segurança, brigadistas e ambulância')}${q('divulgacao','Divulgação, patrocínio e abadás')}${q('problemas','Problemas anteriores ou preocupações')}${q('pedidos','Pedidos à PM')}${q('especificas','Respostas às perguntas específicas')}${q('conflito','Resposta sobre o bloco vizinho')}${q('motivoNao','Se não confirmado, por quê')}${q('resultado2','Resultado do contato com o 2º contato')}</div><div style="margin-top:18px">${f('obs','Observações internas','area')}</div><p class="peq" style="margin:10px 0 0">Se o horário, o trajeto ou o público mudou, altere também no desfile acima.</p></section>
  <section class="cx"><div class="lin entre"><h3 style="margin:0">Histórico para o BOS</h3><button type="button" class="pri" data-x="copiabos" data-id="${esc(id)}">Copiar histórico</button></div><p class="peq" style="margin-top:8px">Montado com o que foi salvo nesta ficha. Os trechos com PREENCHER ainda faltam. Leia antes de registrar.</p><div class="pre" id="bos">${esc(textoBOS(b,av,cfg(),meus,eu))}</div></section>`}
  <div class="salvar lin entre"><span class="lin"><button class="pri" id="salvar"${ro()}>Salvar</button><button type="button" data-x="descartar">Descartar</button><span id="estado" class="peq"></span></span>${novo&&novo.id===id?'':`<button type="button" class="per" data-x="delbloco" data-id="${esc(id)}"${ro()}>Excluir bloco</button>`}</div></form>`}

/* histórico */
let hist=[],hpag=0,hfim=false,hocup=false;
const itemH=h=>`<div class="hist"><b>${esc(h.titulo)}</b><br><span class="peq">${esc(h.quem)}, ${esc(new Date(h.quando).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}))}</span>${h.linhas.length?`<ul>${h.linhas.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`:''}</div>`;
function listaH(){const t=semAc($('#h-t')?.value),l=hist.filter(h=>!t||semAc([h.titulo,h.quem,...h.linhas].join(' ')).includes(t));$('#hist').innerHTML=(l.map(itemH).join('')||`<p>${hocup?'Carregando…':'Nenhuma alteração encontrada.'}</p>`)+(hfim?'':'<p style="margin-top:12px"><button data-x="maishist">Carregar mais antigas</button></p>')}
async function carregaHist(){if(hocup)return;hocup=true;try{const l=await db.historico(++hpag);hist.push(...l);hfim=l.length<50}catch(e){hpag--;toast('Não foi possível ler o histórico agora.')}hocup=false;if($('#hist'))listaH()}
function historico(){hist=[];hpag=0;hfim=false;setTimeout(carregaHist);return '<h2>Histórico de alterações</h2><p class="peq" style="margin-top:8px">Quem mudou, quando e o quê. O nome é o que cada pessoa informou ao entrar.</p><input id="h-t" type="search" placeholder="Buscar por bloco, pessoa ou campo" aria-label="Buscar no histórico"><section class="cx" id="hist"><p>Carregando…</p></section>'}

/* relatório e modelos */
function relatorio(){const bs=vivos(),ds=ativos(),q=f=>bs.filter(f).length,l=(t,f)=>{const x=bs.filter(f);return x.length?`\n${t}:\n`+x.map(b=>`- ${b.nome}${b.bos?`, BOS ${b.bos}`:''}${b.dataReuniao?`, reunião em ${br(b.dataReuniao)}`:''}${b.obs?` (${b.obs})`:''}`).join('\n')+'\n':''},cn=foco?[]:S.blocos.filter(cancelado);
  const mud=ds.filter(d=>mudou(d).length);
  return `REUNIÕES COM ORGANIZADORES DE BLOCOS - CARNAVAL 2027\n34º BPM - 17ª Cia${foco?`\nSetor ${foco}`:''}\nPosição em ${br(hojeISO())}\n\nBlocos: ${bs.length} (${ds.length} desfiles)\nReuniões concluídas: ${q(b=>b.situacao==='Concluído')}\nBOS registrados (natureza ${cfg().natureza||'A19099'}): ${q(b=>b.bos)}\nSem resposta: ${q(b=>b.situacao==='Sem resposta')}\nPúblico previsto: ${nf(ds.reduce((s,d)=>s+(+d.publico||0),0))}\n${l('Reuniões concluídas',b=>b.situacao==='Concluído')}${l('Em contato',b=>['Mensagem enviada','Aguardando respostas'].includes(b.situacao))}${l('Sem resposta',b=>b.situacao==='Sem resposta')}${l('Ainda não contatados',b=>b.situacao==='Não contatado')}${mud.length?'\nAlterações em relação ao cadastro:\n'+mud.map(d=>`- ${d.nome}, ${br(d.data)}: `+mudou(d).map(k=>`${CAMPOS[k]} de ${val(k,d.cadastro[k])} para ${val(k,d[k])}`).join('; ')).join('\n')+'\n':''}\nConflitos de local e horário:\n${confl().map(k=>`- ${br(k.a.data)}: ${k.a.nome} e ${k.b.nome}, ${k.sobre?`das ${hm(k.i)} às ${hm(k.f)}`:`sem intervalo às ${hm(k.i)}`}`).join('\n')||'- Nenhum'}\n${(x=>x.length?'\nDados a confirmar:\n'+x.map(([b,p])=>`- ${b.nome}: ${p.join('; ')}`).join('\n')+'\n':'')(bs.map(b=>[b,pendencias(b,ds.filter(d=>d.bloco===b.id))]).filter(x=>x[1].length))}${(x=>x.length?'\nDesfiles acompanhados:\n'+x.map(d=>`- ${d.nome}, ${br(d.data)}: `+Object.entries(ETP).filter(([k])=>d.real[k]).map(([k,t])=>`${t.toLowerCase()} ${d.real[k]}`).join(', ')+(d.real.publico?`, público observado ${nf(d.real.publico)}`:'')+(d.real.obs?`. ${d.real.obs}`:'')).join('\n')+'\n':'')(ds.filter(d=>d.real))}${cn.length?'\nCancelados (fora da demanda): '+cn.map(b=>b.nome).join(', ')+'\n':''}`}
const relTela=()=>barSetor()+`<div class="lin entre"><h2>Relatório para a P3</h2><span class="lin"><button class="pri" data-x="copiarel">Copiar relatório</button>${dl?'<button data-x="pdf">Baixar PDF</button><button data-x="csv">Baixar tabela (CSV)</button><button data-x="json">Baixar cópia de segurança</button>':''}</span></div><section class="cx"><div class="pre" style="max-height:none">${esc(relatorio())}</div></section><section class="cx"><div class="lin entre"><h3 style="margin:0">Dúvidas para enviar à P3</h3><button data-x="copiap3">Copiar mensagem</button></div><div class="pre" style="margin-top:12px">${esc(cfg().p3||'')}</div><p class="peq" style="margin-top:8px">Edite este texto em Modelos.</p></section>`;
function modelos(){const c=cfg(),f=(k,t,ty='area')=>inp('g.'+k,t,c[k],ty);
  return `<h2>Modelos e configurações</h2><section class="cx"><h3>Seu acesso</h3><div class="lin"><input id="eu" style="max-width:360px" value="${esc(eu)}" placeholder="Ex.: 2º Sgt PM Fulano" aria-label="Seu posto, graduação e nome"><button data-x="eu">Usar este nome</button><button data-x="convite">Copiar código para a equipe</button><button class="per" data-x="sair">Sair</button></div></section>
  <form id="ficha" data-id="config" autocomplete="off"><section class="cx"><h3>Demanda</h3><div class="f3">${f('prazo','Prazo de retorno à P3','date')}${f('meta','Meta interna','date')}${f('natureza','Natureza do BOS','text')}</div></section>
  <section class="cx"><h3>Mensagens do WhatsApp</h3><p class="peq">Os trechos entre colchetes são preenchidos sozinhos. A mudança vale para todos os blocos.</p><div class="g2">${f('m1','1. Abertura')}${f('m2','2. Perguntas gerais')}${f('m3','3. Perguntas específicas')}${f('m4','4. Encerramento')}</div></section>
  <section class="cx"><h3>Histórico do BOS</h3><div class="g2">${f('h','Histórico principal')}${f('hsem','Organizador sem resposta')}${f('cigual','Complemento: sem alteração')}${f('cmuda','Complemento: com alteração')}${f('cpedido','Complemento: pedido à PM')}${f('calinhado','Complemento: procedimentos alinhados')}</div></section>
  <section class="cx"><h3>Mensagem para a P3</h3>${f('p3','Dúvidas sobre a demanda')}</section>
  <section class="cx"><h3>Como o risco é calculado</h3><p>Critério sugerido, sem valor de doutrina: soma pontos por público (1 a partir de 5 mil, 2 de 15 mil, 3 de 30 mil, 4 de 50 mil), sobreposição (2) ou falta de intervalo (1), artista de notoriedade (2), dispersão às 22h ou depois (1) e desfile não aprovado (1). Com 5 pontos o risco é alto; com 3, médio. Você pode fixar outro nível na ficha do bloco.</p></section>
  <div class="salvar lin"><button class="pri" id="salvar"${ro()}>Salvar</button><button type="button" data-x="descartar">Descartar</button><span id="estado" class="peq"></span></div></form>`}
function csv(){const c=v=>{v=String(v??'');if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const H=['Bloco','Setor','Responsável','Situação','Data','Concentração','Início','Encerramento','Dispersão','Público previsto','Público anterior','Status','Risco','Equipamentos','Trajeto','Organizador','Celular','E-mail','2º contato','Celular 2º contato','E-mail 2º contato','Data da reunião','Nº do BOS','Enviado à P3'],cf=conflitos(todos());
  return '\ufeff'+[H,...D().map(d=>{const b=B(d.bloco)||{};return[d.nome,b.setor,b.responsavel,b.situacao,br(d.data),d.conc,d.ini,d.enc,d.disp,d.publico,d.pubAnt,d.status,risco(d,b,cf).n,d.equip,linhas(d.trajeto).join(' → '),b.organizador,b.celular,b.email,b.org2,b.cel2,b.email2,b.dataReuniao?br(b.dataReuniao)+' '+hora(b.dataReuniao):'',b.bos,br(b.enviadoP3)]})].map(r=>r.map(c).join(';')).join('\r\n')}
let libPDF;
const carregaPDF=()=>libPDF=libPDF||new Promise((ok,no)=>{const s=document.createElement('script');s.src='jspdf.umd.min.js';s.onload=()=>ok(window.jspdf.jsPDF);s.onerror=()=>{libPDF=null;no(Error('pdf'))};document.head.append(s)});
async function pdf(){let J;try{J=await carregaPDF()}catch(e){toast('Não foi possível montar o PDF agora. Use Copiar relatório.');return}
  const d=new J({unit:'mm',format:'a4'}),fim=280;let y=20;
  relatorio().replace(/→/g,'>').split('\n').forEach((l,i)=>{const t=i===0,s=/:$/.test(l)&&!l.startsWith('-');d.setFont('helvetica',t||s?'bold':'normal');d.setFontSize(t?14:11);const p=d.splitTextToSize(l||' ',170);
    if(y+p.length*5.5+(s?11:0)>fim){d.addPage();y=20}d.text(p,20,y);y+=p.length*5.5});
  const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFont('helvetica','normal');d.setFontSize(9);d.text(`Uso interno - página ${i} de ${n}`,105,290,{align:'center'})}
  baixar('relatorio-blocos-17cia-carnaval-2027.pdf',d.output('blob'))}
async function baixar(n,t){try{await dl.save({filename:n,data:t})}catch(e){if(e.code!=='declined')toast('Não foi possível baixar o arquivo aqui.')}}

/* salvar o formulário: só os campos que mudaram */
let base={};
const lerForm=()=>Object.fromEntries([...M.querySelectorAll('[data-f]')].map(e=>[e.dataset.f,e.value]));
const mudancas=()=>{const a=lerForm();return Object.entries(a).filter(([k,v])=>base[k]!==v)};
function marca(){const n=mudancas().length;sujo=n>0;const e=$('#estado');if(e)e.textContent=sujo?`${n} campo${n>1?'s':''} alterado${n>1?'s':''}, ainda não salvo${n>1?'s':''}`:''}
async function salvar(){
  const id=$('#ficha').dataset.id,mu=mudancas(),ops=[],b={},r={},g={},d={};
  mu.forEach(([k,v])=>{const[t,x,y]=k.split('.');if(t==='b')b[x]=v.trim();else if(t==='r')r[x]=v.trim();else if(t==='g')g[x]=v;else(d[x]=d[x]||{})[y]=y==='publico'?(v===''?null:+v):v.trim()});
  if('nome'in b&&!b.nome||novo&&!b.nome){toast('Informe o nome do bloco.');return}
  for(const[x,v]of Object.entries(d))if(['data','conc','ini','enc','disp'].some(k=>k in v&&!v[k])){toast('Preencha a data e os quatro horários do desfile.');return}
  if(novo){const{id:_,...n}=novo;ops.push(['set','blocos/'+id,{...n,...b}])}
  else{if(Object.keys(r).length)b.resp=r;if(Object.keys(b).length)ops.push(['update','blocos/'+id,b])}
  if(Object.keys(g).length)ops.push([S.config.length?'update':'set','config/geral',g]);
  Object.entries(d).forEach(([x,v])=>ops.push(['update','desfiles/'+x,v]));
  if(!ops.length){toast('Nada para salvar.');return}
  $('#salvar').disabled=true;const era=novo;
  if(await gravar(ops,'Salvo.')){sujo=false;novo=null;if(era&&!B(id))S.blocos.push({...ops[0][2],id});desenha(true)}else if($('#salvar'))$('#salvar').disabled=false}

/* rotas e desenho */
const rota=()=>location.hash.slice(1)||'painel';let atual='';
function desenha(forca){
  if(!S.blocos||!S.desfiles||!S.pontos||!S.config)return;
  const r=rota(),mudaRota=r!==atual;
  if(!mudaRota&&!forca&&(sujo||M.contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))){if(r==='historico')return;if(r==='blocos')$('#lista').contains(document.activeElement)||($('#lista').innerHTML=lista());return}
  if(!mudaRota&&!forca&&r==='historico')return;
  const y=scrollY;atual=r;
  if(!S.blocos.length&&!S.config.length&&!novo)M.innerHTML='<p class="vazio">Nenhum bloco cadastrado ainda.</p><button class="pri" data-x="novobloco">Cadastrar o primeiro bloco</button>';
  else M.innerHTML=r.startsWith('b-')?ficha(r.slice(2)):r.startsWith('dia-')||r==='agenda'?agenda(r.slice(4)):r==='blocos'?blocos():r==='locais'?locais():r==='historico'?historico():r==='relatorio'?relTela():r==='modelos'?modelos():painel();
  document.querySelectorAll('nav a').forEach(a=>{const h=a.hash.slice(1),on=h===r||h==='blocos'&&r.startsWith('b-')||h==='agenda'&&r.startsWith('dia-');on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  base=lerForm();sujo=false;scrollTo(0,mudaRota?0:y);
  if(rasc&&rasc.r===r){for(const[k,v]of rasc.c){const e=[...M.querySelectorAll('[data-f]')].find(x=>x.dataset.f===k);if(e)e.value=v}rasc=null;marca()}}
addEventListener('beforeunload',e=>{if(sujo)e.preventDefault()});
let voltando=false;
addEventListener('hashchange',()=>{
  if(voltando){voltando=false;return}
  if(sujo){const ir=location.hash;voltando=true;location.hash=atual;pergunta('Sair sem salvar?','As alterações desta ficha serão perdidas.','Sair sem salvar',()=>{sujo=false;novo=null;location.hash=ir});return}
  if(novo&&rota()!=='b-'+novo.id)novo=null;desenha(true)});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.f)marca();if(t.id==='h-t')listaH();if(t.id==='f-t'){filtro.t=t.value;$('#lista').innerHTML=lista()}});
document.addEventListener('change',e=>{const t=e.target,m={'f-s':'s','f-r':'r','f-st':'st'}[t.id];if(m){filtro[m]=t.value;$('#lista').innerHTML=lista()}
  if(t.id==='foco'){focar(t.value);return}
  if(t.dataset.sit)gravar([['update','blocos/'+t.dataset.sit,{situacao:t.value}]],'Situação atualizada.').then(()=>{t.blur();desenha(true)})});
function focar(v){foco=v;try{localStorage.setItem('carnaval17-setor',v)}catch(e){}desenha(true)}
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='ficha')salvar();if(e.target.id==='fp')salvaPonto(e.target);if(e.target.id==='fr'){const v=Object.fromEntries(new FormData(e.target)),id=e.target.dataset.id;v.publico=v.publico===''?null:+v.publico;$('#dlg').close();gravar([['update','desfiles/'+id,{real:v}]],'Acompanhamento salvo.').then(()=>desenha(true))}});
async function salvaPonto(f){const v=Object.fromEntries(new FormData(f)),id=f.dataset.id;$('#dlg').close();await gravar([[id?'update':'set','pontos/'+(id||novoId('p')),id?v:{...v,ordem:99}]],'Ponto de atenção salvo.')}
const comDesf=async(ops,m)=>{if(sujo){toast('Salve ou descarte as alterações da ficha antes.');return}if(await gravar(ops,m))desenha(true)};
const acoes={
  fechar:()=>$('#dlg').close(),
  descartar:()=>{sujo=false;if(novo){novo=null;location.hash='blocos'}else desenha(true)},
  eu:()=>{const v=$('#eu').value.trim();if(!v){toast('Informe seu posto/graduação e nome.');return}eu=v;window.ACESSO.mudaNome(v);if(sujo){toast('Nome guardado. Salve a ficha para ver as mensagens.');return}desenha(true);toast('Nome atualizado.')},
  feita:()=>{const p=(k,v)=>{const e=$('#'+fid('b.'+k));e.value=v};p('situacao','Concluído');p('dataReuniao',agoraISO());if(!$('#'+fid('b.meio')).value)p('meio','aplicativo WhatsApp');if(eu&&!$('#'+fid('b.responsavel')).value)p('responsavel',eu);marca();toast('Confira os campos e clique em Salvar.')},
  conversa:()=>{const d=$('#dlg');d.innerHTML=`<h2>Preencher com a conversa</h2><p style="margin-top:10px">Cole as respostas do organizador. Se ele respondeu pelos números, os campos são preenchidos aqui mesmo, sem enviar nada para fora.</p><label>Conversa<textarea id="cv" style="min-height:220px"></textarea></label><label class="chk"><input id="cv-sub" type="checkbox"> Substituir o que já está preenchido</label><p id="cv-av" class="red" role="alert"></p><div class="lin"><button type="button" class="pri" data-x="cvok">Preencher campos</button><button type="button" data-x="cvia">Organizar com a IA</button><button type="button" data-x="fechar">Voltar</button></div><p class="peq" style="margin:12px 0 0">Sem números na resposta? Use a IA gratuita do 34º BPM. O texto vai para o Gemini (Google); telefones, e-mails e os nomes dos contatos cadastrados são trocados por marcadores antes, mas outros nomes digitados na conversa seguem no texto. Não cole dados sigilosos.</p>`;d.showModal()},
  cvia:async()=>{const e=$('#cv'),t=e.value.trim(),av=$('#cv-av'),bt=$('[data-x=cvia]');if(!t){av.textContent='Cole a conversa primeiro.';return}const b=B($('#ficha').dataset.id);bt.disabled=true;av.textContent='A IA está lendo a conversa…';
    try{const x=await perguntaIA(t,b);if(!e.isConnected||e.value.trim()!==t)return;if(lerConversa(x).modo!=='ia')throw Error('fora');e.value=x;acoes.cvok()}
    catch(x){if(e.isConnected)av.textContent=x.message==='cota'?'A cota gratuita da IA acabou por hoje. Numere as respostas de 1 a 9 no texto ou preencha à mão.':'A IA não respondeu agora. Numere as respostas de 1 a 9 no texto ou preencha à mão.'}
    if(bt.isConnected)bt.disabled=false},
  cvok:()=>{const{r,soltas,modo}=lerConversa($('#cv').value),sub=$('#cv-sub').checked;
    if(!Object.keys(r).length){$('#cv-av').textContent='Não encontrei respostas numeradas (1 a 9). Use "Organizar com a IA" ou preencha à mão.';return}
    let n=0,pul=[];M.querySelectorAll('.novo-v').forEach(e=>e.classList.remove('novo-v'));
    for(const[k,v]of Object.entries(r)){const e=$('#'+fid((k==='artista'||k==='obs'?'b.':'r.')+k));if(!e||e.value===v)continue;if(e.value.trim()&&!sub){if(k==='obs')e.value+='\n'+v;else{pul.push(ROT[k]);continue}}else e.value=v;e.classList.add('novo-v');n++}
    if(soltas&&modo==='numeros'){const e=$('#'+fid('b.obs'));if(!e.value.includes(soltas)){e.value=(e.value?e.value+'\n':'')+'Trecho sem número: '+soltas;e.classList.add('novo-v');n++}}
    $('#dlg').close();marca();M.querySelector('.novo-v')?.scrollIntoView({block:'center'});toast(`${n} campo${n===1?'':'s'} preenchido${n===1?'':'s'}, com contorno amarelo. Confira e salve.${pul.length?' Mantidos: '+pul.join(', ')+'.':''}`)},
  foco:v=>{focar(v);scrollTo(0,0)},
  sair:()=>pergunta('Sair do painel?','O código de acesso será apagado deste aparelho.','Sair',()=>{sujo=false;window.ACESSO.sair()}),
  convite:()=>pergunta('Copiar o código de acesso?','Quem tiver este código vê e altera todos os dados. Envie só a quem precisa, em conversa individual. Para cortar o acesso de todos, apague a chave no GitHub.','Copiar código',()=>copiar(window.ACESSO.convite())),
  maishist:()=>carregaHist(),
  novobloco:()=>{const id=novoId('b');novo={id,nome:'',organizador:'',celular:'',fixo:'',email:'',org2:'',cel2:'',email2:'',outros:'',setor:'',responsavel:'',situacao:'Não contatado',dataContato:'',dataReuniao:'',meio:'',bos:'',enviadoP3:'',artista:'',risco:'',perguntas:'',motivo:'',obs:'',resp:{}};location.hash='b-'+id},
  novodesf:()=>{const b=$('#ficha').dataset.id,u=doBloco(b)[0];comDesf([['set','desfiles/'+novoId('d'),{bloco:b,status:'CADASTRADO',cia:'17ª',estilo:u?.estilo||'',linha:'',data:u?.data||cfg().prazo||hojeISO(),conc:'13:00',ini:'14:00',enc:'18:00',disp:'19:00',publico:null,trajeto:u?.trajeto||'',equip:u?.equip||'',pubAnt:null,pubDecl:null,pubPlan:null}]],'Desfile incluído. Ajuste a data e os horários.')},
  deldesf:id=>pergunta('Excluir este desfile?','Se o desfile foi cancelado, prefira mudar o status para CANCELADO e manter o registro.','Excluir desfile',()=>comDesf([['del','desfiles/'+id]],'Desfile excluído.')),
  delbloco:id=>pergunta('Excluir este bloco?','O bloco, seus desfiles e as respostas saem do painel para todos. Se ele foi cancelado, prefira mudar o status dos desfiles.','Excluir bloco',async()=>{sujo=false;if(await gravar([...doBloco(id).map(d=>['del','desfiles/'+d.id]),['del','blocos/'+id]],'Bloco excluído.'))location.hash='blocos'}),
  copiabos:id=>{if(sujo){toast('Salve a ficha antes, para o texto sair completo.');return}copiar($('#bos').textContent)},
  copiadia:id=>copiar(textoDia(id)),copiarel:()=>copiar(relatorio()),
  csv:()=>baixar('blocos-carnaval-2027.csv',csv()),
  json:()=>baixar('carnaval-2027-copia-de-seguranca.json',JSON.stringify({gerado:agoraISO(),...S},null,1)),
  ponto:id=>{const p=S.pontos.find(x=>x.id===id)||{},d=$('#dlg'),f=(k,t,ty='text')=>`<label>${t}<input name="${k}" type="${ty}" value="${esc(p[k])}"></label>`;d.innerHTML=`<form id="fp" data-id="${esc(id||'')}"><h3>Ponto de atenção</h3>${f('data','Data (vazio se a confirmar)','date')}${f('horario','Horário')}${f('blocos','Blocos')}${f('local','Local')}<label>Observação<textarea name="obs">${esc(p.obs)}</textarea></label><div class="lin"><button class="pri">Salvar</button><button type="button" data-x="fechar">Voltar</button>${id?`<button type="button" class="per" data-x="delponto" data-id="${esc(id)}">Excluir</button>`:''}</div></form>`;d.showModal()},
  marca:x=>{const[id,k]=x.split('|'),d=S.desfiles.find(y=>y.id===id);const f=()=>gravar([['update','desfiles/'+id,{real:{[k]:agoraISO().slice(11)}}]],ETP[k]+' marcado.').then(()=>desenha(true));d.real?.[k]?pergunta('Marcar de novo?',`${ETP[k]} já está em ${d.real[k]}. O horário será trocado pelo de agora.`,'Trocar horário',f):f()},
  real:id=>{const r=S.desfiles.find(y=>y.id===id)?.real||{},d=$('#dlg');d.innerHTML=`<form id="fr" data-id="${esc(id)}"><h3>Acompanhamento do dia</h3>${Object.entries(ETP).map(([k,t])=>`<label>${t}<input name="${k}" type="time" value="${esc(r[k])}"></label>`).join('')}<label>Público observado<input name="publico" type="number" min="0" value="${esc(r.publico)}"></label><label>Ocorrências e observações<textarea name="obs">${esc(r.obs)}</textarea></label><div class="lin"><button class="pri">Salvar</button><button type="button" data-x="fechar">Voltar</button></div></form>`;d.showModal()},
  copiap3:()=>copiar(cfg().p3||''),
  pdf:()=>pdf(),
  delponto:id=>{$('#dlg').close();gravar([['del','pontos/'+id]],'Ponto excluído.')}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b)acoes[b.dataset.x](b.dataset.id)});

/* início */
const faixa=t=>{const f=$('#faixa');f.hidden=!t;f.textContent=t||''};
async function inicio(h){
  if(h?.r){rasc=h;if(!location.hash&&h.r!=='painel')location.hash=h.r;if(h.novo)novo=h.novo}
  db=await window.claude.use('db');eu=window.ACESSO.nome();
  const demora=setTimeout(()=>faixa('Os dados ainda não responderam. Confira a internet; a página continua tentando.'),10000);
  if(!db){clearTimeout(demora);M.innerHTML='<p class="vazio">Entre na sua conta do Claude, com acesso a esta página, para ver os dados.</p>';return}
  const certos=new Set();
  for(const c of['blocos','desfiles','pontos','config'])db.collection(c).onSnapshot(s=>{
    if(s.metadata?.fromCache&&s.empty)return;
    S[c]=s.docs.map(d=>({...d.data(),id:d.id}));if(!s.metadata?.fromCache){certos.add(c);if(certos.size===4){clearTimeout(demora);faixa(podeEscrever?'':'Você pode consultar, mas não editar. Fale com o administrador.')}}desenha()
  },()=>{clearTimeout(demora);faixa('A ligação com os dados caiu. Recarregue a página antes de editar.')});
  window.claude.use('downloads').then(x=>{dl=x;if(rota()==='relatorio')desenha()});
  window.claude.use('user').then(async u=>{if(u&&await u.can('data.write')===false){podeEscrever=false;faixa('Você pode consultar, mas não editar. Fale com o administrador.');desenha(true)}});
}
window.claude?.hot?.snapshot?.(()=>({r:rota(),novo,c:sujo?mudancas():[]}));
window.claude?.hot?.ready?window.claude.hot.ready(inicio):inicio(window.claude?.hot?.data);
}
