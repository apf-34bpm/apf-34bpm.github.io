/* Gerador de Releases 34º BPM – Produção de vídeo
   Fórmula dos vídeos de operação do 34º BPM (ex.: Operação Praça São Dimas): brasão com flash e impacto,
   título na batida, cenas com legenda numerada (01 // ACIONAMENTO), giroflex, sequência rápida de palavras,
   "Segurança e Paz" e a vinheta de 251 anos, tudo cortado no ritmo de uma trilha original gerada no navegador.
   Usa as funções da página publicadas em window.__R34. */
(function(){
const R=window.__R34;if(!R)return;
const {$,esc,up,tr,msg,cover,carregaImg,arquivos,slug,baixar,texto,TIPOS,TIPO_IDS,json,pedirIA,fontes}=R;
let LOGO=null;carregaImg('escudo.png').then(i=>{LOGO=i;if(!RUN&&!$('vid').classList.contains('hidden'))vQuadro()}).catch(()=>{});
/* =========================================================
   PRODUÇÃO DE VÍDEO — fórmula dos vídeos de operação do 34º BPM
   ========================================================= */
const PRE={
 destaque:{estilo:'oper',t1:'OCORRÊNCIA',t2:'DE DESTAQUE',t3:'ÁREA DO 34º BPM',tag:'OCORRÊNCIA // 34º BPM',rap:'PRESENÇA. RESPOSTA. AÇÃO. SEGURANÇA.',etapas:['ACIONAMENTO','RESPOSTA','DILIGÊNCIAS','RESULTADO','RESULTADO','ORIENTAÇÃO'],obj:'com caráter de prestação de contas, mostrando a resposta da PMMG a uma ocorrência relevante na área do 34º BPM e o resultado alcançado',tom:'firme, objetivo e confiável, sem sensacionalismo',cuid:'Não exponha vítimas, testemunhas, crianças e adolescentes. Exiba armas e materiais apreendidos em plano informativo, nunca de forma espetacularizada.',hash:'#PMMG #34BPM #SegurançaEPaz #PresençaQueProtege #Ligue190',post:'O 34º BPM atuou com rapidez e deu uma resposta firme à ocorrência. Atitude suspeita? Ligue 190.'},
 folga:{estilo:'inst',t1:'POLICIAL MILITAR',t2:'DE FOLGA',t3:'COMPROMISSO PERMANENTE',tag:'OCORRÊNCIA // MILITAR DE FOLGA',rap:'COMPROMISSO. APOIO. PRESENÇA. SEGURANÇA.',etapas:['ATENDIMENTO','APOIO','PROVIDÊNCIAS','DESFECHO','ORIENTAÇÃO'],obj:'registrando com respeito e sobriedade uma ocorrência envolvendo policial militar de folga e o apoio institucional à tropa',tom:'respeitoso, sóbrio e humano',cuid:'Preserve a identidade do policial de folga (rosto, nome completo, número de polícia, lotação, residência e família), salvo autorização expressa do militar e do Comando. Não exponha vítimas, autores nem menores.',hash:'#PMMG #34BPM #PolicialMilitar #SegurançaEPaz #PresençaQueProtege',post:'Mesmo de folga, o compromisso com a sociedade continua. A PMMG está ao lado de quem protege Minas.'},
 boas:{estilo:'inst',t1:'BOAS PRÁTICAS',t2:'CAPACITAÇÃO',t3:'34º BPM • PMMG',tag:'BOAS PRÁTICAS // 34º BPM',rap:'PREPARAÇÃO. INTEGRAÇÃO. EXCELÊNCIA. PRONTA RESPOSTA.',etapas:['INSTRUÇÃO','PRÁTICA','INTEGRAÇÃO','RESULTADO'],obj:'valorizando a capacitação e as boas práticas dos militares do 34º BPM',tom:'inspirador, profissional e motivador',cuid:'Não exiba conteúdo de instrução reservado, telas de sistemas policiais nem técnicas operacionais sigilosas.',hash:'#PMMG #34BPM #BoasPráticas #Capacitação #SegurançaEPaz',post:'Capacitação contínua para servir cada vez melhor. O 34º BPM investe em quem protege a comunidade.'},
 comunitaria:{estilo:'inst',t1:'POLÍCIA',t2:'E COMUNIDADE',t3:'34º BPM • PMMG',tag:'POLÍCIA COMUNITÁRIA // 34º BPM',rap:'PRESENÇA. DIÁLOGO. PARCERIA. CONFIANÇA.',etapas:['PRESENÇA','COMUNIDADE','PREVENÇÃO','PARCERIA'],obj:'mostrando a aproximação entre o 34º BPM e a comunidade e reforçando a parceria e a sensação de segurança',tom:'próximo, caloroso e positivo',cuid:'Só exiba rostos de crianças e adolescentes com autorização dos responsáveis.',hash:'#PMMG #34BPM #PolíciaComunitária #RedeDeVizinhosProtegidos #SegurançaEPaz',post:'Presença, diálogo e parceria: o 34º BPM perto de você. Atitude suspeita? Ligue 190.'},
 tco:{estilo:'oper',t1:'TERMO',t2:'CIRCUNSTANCIADO',t3:'34º BPM • PMMG',tag:'TCO // 34º BPM',rap:'PRESENÇA. PREVENÇÃO. ORIENTAÇÃO. SEGURANÇA.',etapas:['ACIONAMENTO','ABORDAGEM','PROVIDÊNCIAS','TCO LAVRADO','ORIENTAÇÃO'],obj:'mostrando a atuação do 34º BPM em infrações de menor potencial ofensivo, resolvidas com a lavratura do Termo Circunstanciado de Ocorrência (TCO) no local',tom:'objetivo, educativo e institucional',cuid:'Não identifique autores, vítimas nem testemunhas. Objetos apreendidos em plano informativo. Não trate o autor do fato como condenado: o TCO é encaminhado ao Juizado Especial Criminal.',hash:'#PMMG #34BPM #TCO #SegurançaEPaz #Ligue190',post:'Presença que previne: o 34º BPM atua também nas ocorrências de menor potencial ofensivo, com a lavratura do TCO no local. Atitude suspeita? Ligue 190.'},
 turno:{estilo:'oper',t1:'RESUMO',t2:'DO TURNO',t3:'34º BPM • PMMG',tag:'PASSAGEM DE TURNO // 34º BPM',rap:'PRESENÇA. RESPOSTA. FISCALIZAÇÃO. SEGURANÇA.',etapas:['OCORRÊNCIA','RESPOSTA','RESULTADO','OCORRÊNCIA','RESULTADO'],obj:'com caráter de prestação de contas, resumindo as principais ocorrências do turno no 34º BPM',tom:'objetivo, claro e institucional',cuid:'Não exponha vítimas, testemunhas, menores e dados pessoais.',hash:'#PMMG #34BPM #SegurançaEPaz #PresençaQueProtege #Ligue190',post:'Confira as principais ocorrências do turno no 34º BPM. Atitude suspeita? Ligue 190.'}
};
const VK='video-34bpm-v2';
const vPad=t=>{const P=PRE[t];return{estilo:P.estilo,tag:P.tag,t1:P.t1,t2:P.t2,t3:P.t3,rap:P.rap,post:P.post+'\n\n'+P.hash}};
let V=Object.assign({tipo:'destaque',l1:'',l2:'34º BPM • PMMG',f1:'34º BPM • PMMG',f2:'SEGURANÇA',f3:'E PAZ.',f4:'EMERGÊNCIA: LIGUE 190',nome:'',bpm:'',res:'1080',giro:true,din:true,glitch:true},vPad('destaque'));
try{Object.assign(V,JSON.parse(localStorage.getItem(VK)||'{}'))}catch(e){}
const VI=[];let vMus=null,vBlob=null,vSRT='',idSeq=0;
$('vTipo').innerHTML=TIPO_IDS.map(t=>`<option value="${t}">${TIPOS[t].nome}</option>`).join('');
const VMAP={vTipo:'tipo',vEstilo:'estilo',vTag:'tag',vT1:'t1',vT2:'t2',vT3:'t3',vL1:'l1',vL2:'l2',vRap:'rap',vF1:'f1',vF2:'f2',vF3:'f3',vF4:'f4',vNome:'nome',vPost:'post',vBpm:'bpm',vRes:'res'};
const VCHK={vGiro:'giro',vDin:'din',vGlitch:'glitch'};
function vCampos(){Object.entries(VMAP).forEach(([id,k])=>$(id).value=V[k]??'');Object.entries(VCHK).forEach(([id,k])=>$(id).checked=!!V[k])}
const vSalvar=()=>{try{localStorage.setItem(VK,JSON.stringify(V))}catch(e){}};
Object.entries(VMAP).forEach(([id,k])=>$(id).addEventListener('input',()=>{
  const antes=V.tipo;V[k]=$(id).value;
  if(k==='tipo'&&antes!==V.tipo){const a=vPad(antes),n=vPad(V.tipo);Object.keys(n).forEach(c=>{if(!tr(V[c])||V[c]===a[c])V[c]=n[c]});V.giro=V.estilo==='oper';vCampos();vLista()}
  if(k==='estilo'){V.giro=V.estilo==='oper';vCampos()}
  vSalvar();vComando();if(!RUN)vQuadro();
}));
Object.entries(VCHK).forEach(([id,k])=>$(id).addEventListener('change',()=>{V[k]=$(id).checked;vSalvar();if(!RUN)vQuadro()}));
$('vMus').addEventListener('change',()=>{vMus=$('vMus').files[0]||null;vComando()});

const BPMv=()=>vMus&&+V.bpm>=60?+V.bpm:(V.estilo==='inst'?105:140);
const etapaPad=i=>{const E=PRE[V.tipo].etapas;return `${String(i+1).padStart(2,'0')} // ${E[Math.min(i,E.length-1)]}`};
$('vMidia').addEventListener('change',async e=>{
  for(const f of arquivos(e)){
    const url=URL.createObjectURL(f),n=VI.length,base={id:++idSeq,url,nome:f.name,etapa:etapaPad(n),tit:'',txt:'',fala:'',rec:false,lt:false};
    if(f.type.startsWith('image/')){try{const img=await carregaImg(url);VI.push({...base,kind:'img',img,comp:2,rap:true})}catch(err){URL.revokeObjectURL(url)}}
    else if(f.type.startsWith('video/')||/\.(mp4|mov|m4v|webm)$/i.test(f.name)){
      msg('vSt',`Abrindo ${f.name}…`);
      const v=await prepVideo(url),d=v.duration;
      if(!d||!isFinite(d)||!v.videoWidth){v.remove();URL.revokeObjectURL(url);msg('vSt',`Este navegador não consegue mostrar ${f.name}. Vídeos do iPhone (formato HEVC) abrem no próprio iPhone ou no Safari do Mac; no computador com Windows, grave no iPhone com Ajustes > Câmera > Formatos > "Mais Compatível" ou envie o vídeo pelo WhatsApp antes.`,'err');continue}
      let thumb='';try{v.currentTime=Math.min(.5,d/2);await esperaEv(v,'seeked',3000);const tc=document.createElement('canvas');tc.width=180;tc.height=320;cover(tc.getContext('2d'),v,0,0,180,320);thumb=tc.toDataURL('image/jpeg',.7)}catch(err){}
      VI.push({...base,kind:'vid',file:f,el:v,thumb,total:+d.toFixed(2),ini:0,fim:+d.toFixed(2),lt:!VI.some(x=>x.kind==='vid')&&!!tr(V.nome)});msg('vSt','');
    }else URL.revokeObjectURL(url);
  }
  $('vMidia').value='';vLista();vComando();vQuadro();
});
function vLista(){
  const B=60/BPMv();
  $('vLista').innerHTML=VI.map((it,i)=>`<div class="vitem">${it.kind==='img'?`<img class="mini" src="${it.url}" alt="">`:`<img class="mini" src="${it.thumb||''}" alt="">`}
  <div><div class="vtop"><span class="tag">${i+1} · ${it.kind==='img'?'FOTO':'TAKE'}</span><b>${esc(it.nome)}</b><button type="button" data-vm="${i}.-1" aria-label="Subir">↑</button><button type="button" data-vm="${i}.1" aria-label="Descer">↓</button><button type="button" data-vx="${i}" aria-label="Remover">×</button></div>
  <div class="g3">${it.kind==='img'?`<label>Tempo na tela<select data-vi="${i}.comp">${[1,2,3].map(c=>`<option value="${c}"${+it.comp===c?' selected':''}>${c} compasso${c>1?'s':''} (${(c*4*B).toFixed(1).replace('.',',')} s)</option>`).join('')}</select></label>`:`<label>Início (s)<input type="number" min="0" step="0.1" max="${it.total}" data-vi="${i}.ini" value="${it.ini}"></label><label>Fim (s)<input type="number" min="0" step="0.1" max="${it.total}" data-vi="${i}.fim" value="${it.fim}"></label>`}</div>
  <div class="fgrid"><label>Etapa<input data-vi="${i}.etapa" value="${esc(it.etapa)}" placeholder="01 // ACIONAMENTO"></label><label>Título da cena<input data-vi="${i}.tit" value="${esc(it.tit)}" placeholder="Ex.: EQUIPES NO LOCAL"></label>
  <label class="w">Texto da legenda (até 3 linhas)<textarea data-vi="${i}.txt" placeholder="Ex.: Viaturas da 8ª Cia chegaram à praça para atender a ocorrência">${esc(it.txt)}</textarea></label>
  ${it.kind==='vid'?`<label class="w">Fala do take (legenda karaokê; *palavra* = destaque)<textarea data-vi="${i}.fala" placeholder="Digite o que foi dito no take">${esc(it.fala)}</textarea></label>`:''}</div>
  <div class="g3">${it.kind==='img'?`<label class="chk"><input type="checkbox" data-vi="${i}.rap"${it.rap?' checked':''}> Na sequência rápida</label>`:`<label class="chk"><input type="checkbox" data-vi="${i}.lt"${it.lt?' checked':''}> Nome do apresentador</label>`}<label class="chk"><input type="checkbox" data-vi="${i}.rec"${it.rec?' checked':''}> Moldura REC</label></div></div></div>`).join('')||'<p class="note">Nenhuma mídia ainda. Sem fotos, o vídeo fica só com brasão, textos e vinheta.</p>';
}
$('vLista').addEventListener('input',e=>{const p=e.target.dataset.vi;if(!p)return;const[i,k]=p.split('.');const it=VI[+i];
  if(e.target.type==='checkbox')it[k]=e.target.checked;else if(e.target.type==='number'){let v=parseFloat(e.target.value);if(isNaN(v))return;v=Math.min(Math.max(0,v),it.total);it[k]=v}else it[k]=e.target.value;
  vComando();if(!RUN)vQuadro(+i);
});
$('vLista').addEventListener('click',e=>{const m=e.target.dataset.vm,x=e.target.dataset.vx;
  if(x!==undefined){if(VI[x].el)VI[x].el.remove();URL.revokeObjectURL(VI[x].url);VI.splice(+x,1)}
  if(m){const[i,d]=m.split('.').map(Number),j=i+d;if(j<0||j>=VI.length)return;[VI[i],VI[j]]=[VI[j],VI[i]]}
  if(x!==undefined||m){vLista();vComando();vQuadro()}
});

/* --- linha do tempo, toda em batidas --- */
const palavras=()=>tr(V.rap).split(/[.;]+/).map(s=>s.trim()).filter(Boolean).slice(0,4).map(s=>up(s)+'.');
function timeline(){
  const B=60/BPMv(),S=[];let b=0;
  const add=(k,beats,ex)=>{S.push({k,b0:b,beats,t0:b*B,dur:beats*B,...ex});b+=beats};
  const imgs=VI.filter(i=>i.kind==='img');
  add('intro',8);
  if(tr(V.t1)||tr(V.t2)||tr(V.t3))add('titulo',8,{img:imgs[0]});
  if(tr(V.l1))add('local',8,{img:imgs[1]||imgs[0]});
  VI.forEach(it=>{const beats=it.kind==='img'?Math.max(1,+it.comp||2)*4:Math.max(2,Math.round(Math.max(.3,(+it.fim||it.total)-(+it.ini||0))/B));add('item',beats,{it})});
  const rf=imgs.filter(i=>i.rap),w=palavras();
  if(rf.length>=1&&w.length)add('rapida',w.length*2,{fotos:rf,w});
  add('final',12,{img:imgs.at(-1)});
  return{S,B,beats:b,total:b*B};
}

/* --- desenho (coordenadas 1080×1920) --- */
const fontesV=document.fonts?Promise.all(['400 80px Anton','700 40px Montserrat','800 40px Montserrat','900 40px Montserrat'].map(f=>document.fonts.load(f))).catch(()=>{}):Promise.resolve();
fontesV.then(()=>{if(!RUN&&!$('vid').classList.contains('hidden'))vQuadro()});
const AMAR='#FFCC00',NAVY='#1B1D5C',OURO='#A08A5B';
const ease=t=>{t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3)};
const PAL=()=>V.estilo==='inst'?{a:'#A08F63',b:'#D9D2C1',ar:[160,143,99],br:[217,210,193],k:'#E3CB86',box:'rgba(42,40,40,.92)',tagBg:'rgba(42,40,40,.85)'}:{a:'rgb(40,110,255)',b:'rgb(230,40,45)',ar:[40,110,255],br:[230,40,45],k:'#96b9ff',box:'rgba(10,14,36,.9)',tagBg:'rgba(10,14,36,.8)'};
function espac(x,v){if('letterSpacing' in x)x.letterSpacing=v}
function quebra(x,t,max){const out=[];let r='';String(t).split(/\s+/).filter(Boolean).forEach(w=>{const n=r?r+' '+w:w;if(x.measureText(n).width>max&&r){out.push(r);r=w}else r=n});if(r)out.push(r);return out}
const FAN=s=>`${s}px Anton, "Barlow Condensed", Impact, sans-serif`,FMO=(w,s)=>`${w} ${s}px Montserrat, Inter, sans-serif`;
function texto1(x,s,X,Y,font,cor,sp=0,al='center',max=980){x.font=font;espac(x,sp+'px');let w=x.measureText(s).width;if(w>max){x.save();x.translate(X,Y);x.scale(max/w,max/w);x.translate(-X,-Y)}x.textAlign=al;x.textBaseline='middle';x.fillStyle=cor;x.fillText(s,X,Y);if(w>max)x.restore();espac(x,'0px');return Math.min(w,max)}
function sombra(x,b=14){x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=b;x.shadowOffsetY=4}
function pop(x,cx,cy,s,op,fn){if(op<=0)return;x.save();x.globalAlpha=Math.min(1,op);x.translate(cx,cy);x.scale(s,s);x.translate(-cx,-cy);fn();x.restore()}
const flash=(x,a)=>{if(a>0){x.fillStyle=`rgba(255,255,255,${Math.min(1,a)})`;x.fillRect(0,0,1080,1920)}};
const escurece=(x,a)=>{if(a>0){x.fillStyle=`rgba(0,0,0,${Math.min(1,a)})`;x.fillRect(0,0,1080,1920)}};
let GT=null;
function glitch(x,amt){
  if(!V.glitch||amt<=0)return;const c=x.canvas,W=c.width,H=c.height,k=W/1080;
  if(!GT||GT.width!==W){GT=document.createElement('canvas');GT.width=W;GT.height=H}
  const g=GT.getContext('2d');g.clearRect(0,0,W,H);g.drawImage(c,0,0);
  x.save();x.setTransform(1,0,0,1,0,0);
  for(let i=0;i<9;i++){const y=Math.random()*H|0,h=(20+Math.random()*130)*k|0,dx=(Math.random()-.5)*130*amt*k;x.drawImage(GT,0,y,W,h,dx,y,W,h)}
  x.globalCompositeOperation='lighter';x.globalAlpha=.22*amt;x.drawImage(GT,16*amt*k,0);x.drawImage(GT,-16*amt*k,0);x.restore();
}
const BGC=new Map();
function fundo(el){
  if(!el)return null;if(BGC.has(el))return BGC.get(el);
  const c=document.createElement('canvas');c.width=270;c.height=480;const g=c.getContext('2d');
  if('filter' in g)g.filter='blur(8px)';cover(g,el,-24,-24,318,528);if('filter' in g)g.filter='none';BGC.set(el,c);return c;
}
function desenhaFundo(x,el,k){const f=fundo(el);if(f){x.drawImage(f,0,0,1080,1920);escurece(x,1-k)}else{const g=x.createRadialGradient(540,820,40,540,820,1250);g.addColorStop(0,'#252a7a');g.addColorStop(.5,'#12153f');g.addColorStop(1,'#05061a');x.fillStyle=g;x.fillRect(0,0,1080,1920)}}
function giroflex(x,gt,B){
  if(!V.giro)return;const P=PAL(),hb=B/2,ph=Math.floor(gt/hb)%2,a=.5+.5*Math.cos((gt%hb)/hb*Math.PI);
  x.save();x.globalCompositeOperation='lighter';
  [[0,ph?P.br:P.ar],[1080,ph?P.ar:P.br]].forEach(([cx,c])=>{const g=x.createRadialGradient(cx,0,0,cx,0,720);g.addColorStop(0,`rgba(${c},${.42*a})`);g.addColorStop(.45,`rgba(${c},${.16*a})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(0,0,1080,1920)});
  x.restore();
}
function etiqueta(x){
  const P=PAL(),s=up(V.tag);if(s){x.save();x.font=FMO(800,22);espac(x,'3px');const w=Math.min(700,x.measureText(s).width)+50;espac(x,'0px');
    x.fillStyle=P.tagBg;x.fillRect(50,70,w,50);x.fillStyle=P.b;x.fillRect(50,70,8,50);texto1(x,s,74,96,FMO(800,22),'#fff',3,'left',w-40);x.restore()}
  if(LOGO){const lw=90,lh=lw*LOGO.height/LOGO.width;x.drawImage(LOGO,1080-50-lw,50,lw,lh)}
}
function legendaCard(x,it,t){
  const P=PAL(),kick=up(it.etapa),tit=up(it.tit);if(!tr(it.tit)&&!tr(it.txt))return false;
  x.save();x.font=FMO(700,36);const linhas=tr(it.txt).split('\n').flatMap(l=>quebra(x,l.trim(),880)).slice(0,3);
  const h=(kick?150:100)+52*linhas.length,y=1920-h-260;
  const op=ease((t-.2)/.3);x.globalAlpha=op;x.translate(-80*(1-op),0);
  sombra(x,24);x.fillStyle=P.box;x.fillRect(50,y,980,h);x.shadowColor='transparent';
  x.fillStyle=P.a;x.fillRect(50,y,12,h/2);x.fillStyle=P.b;x.fillRect(50,y+h/2,12,h/2);
  let yy=y+40;if(kick){texto1(x,kick,92,yy,FMO(800,28),P.k,6,'left',900);yy+=60}else yy+=10;
  texto1(x,tit,90,yy,FAN(66),'#fff',1,'left',900);yy+=65;
  linhas.forEach(l=>{texto1(x,l,92,yy,FMO(700,36),'#e6e8f0',0,'left',900);yy+=52});
  x.restore();return y;
}
function palavra(x,w,size){const P=PAL();x.save();sombra(x,16);const tw=texto1(x,w,540,1420,FAN(size),'#fff',4,'center',980);x.shadowColor='transparent';const y=1420+size*.6;x.fillStyle=P.a;x.fillRect(540-tw/2,y,70,12);x.fillStyle=P.b;x.fillRect(540-tw/2+70,y,70,12);x.restore()}
function brasao(x,t,B){
  if(!LOGO)return;const s=1.3-.3*ease(t/.2),op=ease(t/.08),lw=440*s,lh=lw*LOGO.height/LOGO.width,cy=400+440*LOGO.height/LOGO.width/2;
  x.save();x.globalAlpha=op;x.shadowColor='rgba(120,170,255,.95)';x.shadowBlur=70;x.drawImage(LOGO,540-lw/2,cy-lh/2,lw,lh);x.shadowBlur=30;x.drawImage(LOGO,540-lw/2,cy-lh/2,lw,lh);x.restore();
}
function chunks(fala){
  const ws=String(fala||'').split(/\s+/).filter(Boolean).map(w=>({t:w.replace(/\*/g,''),k:/\*/.test(w)||(/\p{Lu}{2,}/u.test(w)&&w===w.toUpperCase())}));
  const out=[];let c=[];ws.forEach(w=>{c.push(w);const len=c.reduce((s,z)=>s+z.t.length,0);if(c.length>=3||(c.length>=2&&len>14)){out.push(c);c=[]}});if(c.length)out.push(c);return out;
}
function tempos(ch,dur){const a=.15,b=Math.max(a+.2,dur-.15),tot=ch.reduce((s,c)=>s+c.reduce((q,w)=>q+w.t.length+2,0),0)||1;let t=a;return ch.map(c=>{const d=(b-a)*c.reduce((q,w)=>q+w.t.length+2,0)/tot;const r=[t,t+d];t+=d;return r})}
function karaoke(x,it,t,dur,Y){
  const ch=chunks(it.fala);if(!ch.length)return;const tm=tempos(ch,dur);const i=tm.findIndex(([a,b])=>t>=a&&t<b);if(i<0)return;
  const c=ch[i],sc=.88+.12*Math.min(1,(t-tm[i][0])/.12);
  x.save();x.font=FMO(900,80);const sp=x.measureText(' ').width;let lines=[[]],lw=[0];
  c.forEach(w=>{const u=w.t.toUpperCase(),m=x.measureText(u).width,L=lines.length-1;if(lw[L]+m>960&&lines[L].length){lines.push([]);lw.push(0)}const K=lines.length-1;lines[K].push({u,k:w.k,m});lw[K]+=m+sp});
  x.translate(540,Y);x.scale(sc,sc);sombra(x,18);x.textBaseline='middle';x.textAlign='left';
  lines.forEach((ln,li)=>{let xx=-(lw[li]-sp)/2;const y=(li-(lines.length-1)/2)*92;ln.forEach(w=>{x.fillStyle=w.k?AMAR:'#fff';x.fillText(w.u,xx,y);xx+=w.m+sp})});x.restore();
}
function moldRec(x,tAbs){
  x.save();x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=4;const m=56,L=70;
  [[m,m,1,1],[1080-m,m,-1,1],[m,1920-m,1,-1],[1080-m,1920-m,-1,-1]].forEach(([a,b,sx,sy])=>{x.beginPath();x.moveTo(a,b+sy*L);x.lineTo(a,b);x.lineTo(a+sx*L,b);x.stroke()});
  if(Math.floor(tAbs*2)%2===0){x.fillStyle='#e0262f';x.beginPath();x.arc(112,180,13,0,7);x.fill()}
  texto1(x,'REC',136,182,FMO(800,36),'#fff',2,'left');
  const f=Math.floor(tAbs*30)%30,s=Math.floor(tAbs),tc=[Math.floor(s/3600),Math.floor(s/60)%60,s%60,f].map(v=>String(v).padStart(2,'0')).join(':');
  texto1(x,tc,1080-100,182,FMO(700,30),'#fff',0,'right');x.restore();
}
function nomeLT(x,t){
  const nome=up(V.nome);if(!nome||t>4.6)return;const P=PAL(),p=ease(t/.4),q=t>4.2?Math.max(0,1-(t-4.2)/.4):1,X=-780+840*p;
  x.save();x.globalAlpha=q;x.fillStyle=P.box;x.fillRect(X,560,780,140);x.fillStyle=P.a;x.fillRect(X,560,12,70);x.fillStyle=P.b;x.fillRect(X,630,12,70);
  texto1(x,nome,X+50,612,FAN(58),'#fff',1,'left',700);texto1(x,'34º BPM • PMMG',X+52,666,FMO(800,26),P.k,6,'left');x.restore();
}
function cena(x,el,t,dur,kind){
  const iw=el.naturalWidth||el.videoWidth||el.width,ih=el.naturalHeight||el.videoHeight||el.height;if(!iw)return;
  const z=1+.08*Math.min(1,t/dur);
  if(kind==='vid'||ih/iw>1.15){const zz=kind==='vid'&&V.din?(Math.floor(t/(2*TLc.B))%2?1.07:1):z;cover(x,el,0,0,1080,1920,zz,.5,.45);return}
  desenhaFundo(x,el,.32);const ch=Math.min(1100,1080*ih/iw),y0=420;cover(x,el,0,y0,1080,ch,z,.5,.5);
  const P=PAL();x.fillStyle=P.a;x.fillRect(0,y0-2,1080,4);x.fillStyle=P.b;x.fillRect(0,y0+ch-2,1080,4);
}
let TLc=null;
function quadro(x,TL,gt,els){
  TLc=TL;const B=TL.B;let s=TL.S.find(s=>gt>=s.t0&&gt<s.t0+s.dur)||TL.S.at(-1);const t=Math.max(0,gt-s.t0),P=PAL();
  x.fillStyle='#000';x.fillRect(0,0,1080,1920);
  if(s.k==='intro'){
    desenhaFundo(x,VI.find(i=>i.kind==='img')?.img,.35);brasao(x,t,B);
    if(t>=2*B){const tt=t-2*B,o=ease(tt/.25);x.save();x.globalAlpha=o;x.translate(0,30*(1-o));sombra(x,12);texto1(x,'34º BATALHÃO DE POLÍCIA MILITAR',540,1130,FMO(800,34),P.k,8);texto1(x,'POLÍCIA MILITAR DE MINAS GERAIS',540,1194,FMO(700,26),'#dcdce4',8);x.restore()}
    flash(x,t<.3?.9*(1-t/.3):0);if(t>s.dur-.1)glitch(x,(t-(s.dur-.1))/.1);
  }else if(s.k==='titulo'){
    if(s.img){cover(x,s.img.img,0,0,1080,1920,1.1+.06*t/s.dur,.4,.5);escurece(x,.45)}else desenhaFundo(x,null);
    const L=[[up(V.t1),FAN(120),'#fff',14,760],[up(V.t2),FAN(130),'#fff',4,900],[up(V.t3),FMO(800,44),P.k,10,1040]].filter(l=>l[0]);
    L.forEach((l,k)=>{const tb=k*2*B;if(t>=tb){const tt=t-tb;pop(x,540,l[4],1.15-.15*ease(tt/.12),1,()=>{sombra(x,14);texto1(x,l[0],540,l[4],l[1],l[2],l[3])})}});
    flash(x,t<.25?.85*(1-t/.25):0);if(t>s.dur-.1)glitch(x,(t-(s.dur-.1))/.1);
  }else if(s.k==='local'){
    if(s.img){cover(x,s.img.img,0,0,1080,1920,1+.1*t/s.dur,.5,.45);escurece(x,.25)}else desenhaFundo(x,null);
    const o=ease((t-.15)/.3);x.save();x.globalAlpha=o;x.translate(0,40*(1-o));sombra(x,14);texto1(x,up(V.l1),540,1450,FAN(96),'#fff',4);if(tr(V.l2))texto1(x,up(V.l2),540,1550,FMO(800,36),P.k,10);x.restore();
    flash(x,t<.08?.6*(1-t/.08):0);
  }else if(s.k==='item'){
    const it=s.it,el=it.kind==='img'?it.img:els[it.id];
    if(el)cena(x,el,t,s.dur,it.kind);
    flash(x,t<.07?.6*(1-t/.07):0);
    if(it.rec)moldRec(x,gt);else etiqueta(x);
    if(it.lt)nomeLT(x,t);
    const yc=legendaCard(x,it,t);
    if(it.kind==='vid'&&tr(it.fala))karaoke(x,it,t,s.dur,yc?yc-130:1480);
  }else if(s.k==='rapida'){
    const k=Math.floor(t/B),tb=t-k*B,f=s.fotos[k%s.fotos.length];
    cover(x,f.img,0,0,1080,1920,1.12*(1+.08*Math.exp(-tb/.1)),.5,.45);escurece(x,.15);
    if(tb<.06)glitch(x,.7);
    const wi=Math.min(s.w.length-1,Math.floor(k/2)),tw=t-wi*2*B,w=s.w[wi];
    pop(x,540,1420,1.25-.25*ease(tw/.1),1,()=>{x.translate(tw<.08?(Math.random()*8-4):0,0);palavra(x,w,w.length<=10?160:128)});
  }else if(s.k==='final'){
    desenhaFundo(x,s.img?.img,.25);
    [[up(V.f1),FMO(800,40),P.k,10,700,0],[up(V.f2),FAN(150),'#fff',6,840,2],[up(V.f3),FAN(150),'#fff',6,990,4],[up(V.f4),FMO(800,38),'#fff',6,1150,7]].forEach(l=>{if(!l[0])return;const tb=l[5]*B;if(t>=tb){const tt=t-tb;pop(x,540,l[4],1.12-.12*ease(tt/.12),ease(tt/.1),()=>{sombra(x,14);texto1(x,l[0],540,l[4],l[1],l[2],l[3])})}});
    if(LOGO&&t>=7*B){const o=ease((t-7*B)/.3),lw=120,lh=lw*LOGO.height/LOGO.width;x.save();x.globalAlpha=o;x.drawImage(LOGO,540-lw/2,1240,lw,lh);x.restore()}
    flash(x,t<.3?.85*(1-t/.3):0);if(t>s.dur-.4)escurece(x,1-(s.dur-t)/.4);
  }
  if(s.k!=='intro'&&s.k!=='final')giroflex(x,gt,B);
  return s;
}
function vQuadro(idx){
  const c=$('vc'),x=c.getContext('2d');x.setTransform(c.width/1080,0,0,c.width/1080,0,0);
  const TL=timeline();let s=null;
  if(idx!==undefined&&VI[idx])s=TL.S.find(z=>z.it===VI[idx]);
  if(!s)s=TL.S.find(z=>z.k==='titulo')||TL.S[0];
  const gt=s.t0+Math.min(s.dur*.6,s.k==='intro'?s.dur-.2:2.2);
  if(s.k==='item'&&s.it.kind==='vid'&&s.it.el){const v=s.it.el;v.pause();v.onseeked=()=>{v.onseeked=null;quadro(x,TL,gt,{[s.it.id]:v})};v.currentTime=Math.min(s.it.total-.05,(+s.it.ini||0)+.3);quadro(x,TL,gt,{[s.it.id]:v});return}
  quadro(x,TL,gt,{});
}

/* --- trilha original (sintetizada no navegador) --- */
async function compor(TL){
  const B=TL.B,sr=44100,dur=TL.total+4,inst=V.estilo==='inst';
  const oc=new OfflineAudioContext(2,Math.ceil(dur*sr),sr);
  const comp=oc.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;comp.attack.value=.005;comp.release.value=.15;
  const out=oc.createGain();out.gain.value=.85;out.connect(comp).connect(oc.destination);
  const nb=oc.createBuffer(1,sr,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const env=(g,t,a,v,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
  const ruido=(t,d,tipo,f,q,v,a=.002)=>{const s=oc.createBufferSource();s.buffer=nb;s.loop=true;const fl=oc.createBiquadFilter();fl.type=tipo;fl.frequency.value=f;fl.Q.value=q;const g=oc.createGain();env(g,t,a,v,d);s.connect(fl).connect(g).connect(out);s.start(t);s.stop(t+a+d+.05);return fl};
  const osc=(t,f,tipo,v,a,d,lp)=>{const o=oc.createOscillator();o.type=tipo;o.frequency.value=f;const g=oc.createGain();env(g,t,a,v,d);let n=o;if(lp){const fl=oc.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp;n.connect(fl);n=fl}n.connect(g).connect(out);o.start(t);o.stop(t+a+d+.05);return o};
  const kick=(t,v=1)=>{const o=osc(t,160,'sine',v,.002,.42);o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(42,t+.13)};
  const impacto=t=>{const o=osc(t,62,'sine',1,.005,2.2);o.frequency.exponentialRampToValueAtTime(28,t+1.6);[55,82.4,110,164.8].forEach(f=>osc(t,f,'sawtooth',.12,.01,2.4,700));ruido(t,.7,'lowpass',2500,.5,.55);ruido(t,1.6,'bandpass',600,.6,.18,.01)};
  const subida=(t0,t1)=>{const f=ruido(t0,t1-t0,'bandpass',300,2,.3,t1-t0-.01);f.frequency.setValueAtTime(300,t0);f.frequency.exponentialRampToValueAtTime(6000,t1)};
  const prog=inst?[[65.41,[261.6,329.6,392]],[49,[196,246.9,293.7]],[55,[220,261.6,329.6]],[43.65,[174.6,220,261.6]]]:[[55,[220,261.6,329.6]],[55,[220,261.6,329.6]],[43.65,[174.6,220,261.6]],[49,[196,246.9,293.7]]];
  const secDe=b=>TL.S.find(s=>b>=s.b0&&b<s.b0+s.beats);
  const marcos=new Set();TL.S.forEach((s,i)=>{if(s.k==='intro'||s.k==='titulo'||s.k==='rapida'||s.k==='final'||(s.k==='item'&&TL.S[i-1].k!=='item'))marcos.add(s.b0)});
  TL.S.forEach(s=>{if(s.k==='rapida'||s.k==='final'){const t1=s.t0,t0=Math.max(0,t1-4*B);if(t1-t0>.5&&!(s.k==='final'&&TL.S.some(z=>z.k==='rapida')))subida(t0,t1)}});
  for(let b=0;b<TL.beats;b++){
    const t=b*B,s=secDe(b),bar=Math.floor(b/4),bi=b%4,[raiz,acorde]=prog[bar%4];
    if(marcos.has(b))impacto(t);
    if(bi===0){acorde.forEach(f=>[-7,7].forEach(dt=>{const o=osc(t,f,'sawtooth',inst?.03:.022,.25,4*B,inst?1400:900);o.detune.value=dt}))}
    if(s.k==='intro'||s.k==='final'){if(s.k==='final'&&b===s.b0+7)kick(t,.8);continue}
    const cheio=s.k==='item'||s.k==='rapida';
    if(inst){if(bi===0||bi===2||cheio)kick(t,bi%2?.55:.85)}else kick(t,1);
    if(cheio&&(bi===1||bi===3))ruido(t,.18,'bandpass',1700,.8,inst?.35:.5);
    const sub=s.k==='rapida'&&!inst?4:2;for(let h=0;h<sub;h++)ruido(t+h*B/sub,.05,'highpass',7500,.7,h%2?.16:.07);
    if(inst){osc(t,raiz,'triangle',.4,.01,B*.9,500);if(cheio)[0,1].forEach(h=>osc(t+h*B/2,acorde[(b*2+h)%3]*2,'triangle',.07,.005,B*.8))}
    else [0,1].forEach(h=>osc(t+h*B/2,raiz*(h?2:1),'sawtooth',.26,.005,B*.42,420));
  }
  impacto(TL.total-.02);
  return oc.startRendering();
}

/* --- motor de gravação --- */
let RUN=null;
const mimeVid=()=>{for(const m of['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'])if(window.MediaRecorder&&MediaRecorder.isTypeSupported(m))return m;return ''};
const esperaEv=(el,ev,ms=8000)=>new Promise(ok=>{const f=()=>{el.removeEventListener(ev,f);ok(true)};el.addEventListener(ev,f);setTimeout(()=>{el.removeEventListener(ev,f);ok(false)},ms)});
const dorme=ms=>new Promise(r=>setTimeout(r,ms));
/* iPhone: o vídeo só decodifica tocando, e só pode tocar sozinho se estiver sem som. Por isso o vídeo toca mudo
   e o áudio do take é lido do próprio arquivo e mixado à parte. */
let CAIXA=null;
async function prepVideo(url){
  if(!CAIXA){CAIXA=document.createElement('div');CAIXA.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none;z-index:-1';document.body.appendChild(CAIXA)}
  const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('muted','');v.preload='auto';v.src=url;CAIXA.appendChild(v);
  await Promise.race([v.play().catch(()=>{}),dorme(6000)]);
  if(v.readyState<2)await esperaEv(v,'loadeddata',5000);
  v.pause();return v;
}
function iniciaAudio(){
  const ac=new (window.AudioContext||window.webkitAudioContext)();
  try{const b=ac.createBuffer(1,1,22050),s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.start(0)}catch(e){}
  ac.resume().catch(()=>{});return ac;
}
async function audioDe(ac,fonte){try{const ab=fonte instanceof Blob?await fonte.arrayBuffer():await (await fetch(fonte)).arrayBuffer();return await ac.decodeAudioData(ab)}catch(e){return null}}
const laco=fn=>new Promise(ok=>{const p=()=>{if(RUN.stop||fn()===false)return ok();requestAnimationFrame(p)};p()});
function srt(TL=timeline()){
  const f=s=>{const ms=Math.round(s*1000),h=Math.floor(ms/36e5),m=Math.floor(ms/6e4)%60,se=Math.floor(ms/1000)%60;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(se).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`};
  let n=0;const out=[];TL.S.filter(s=>s.k==='item'&&s.it.kind==='vid').forEach(s=>{const ch=chunks(s.it.fala);tempos(ch,s.dur).forEach(([a,b],i)=>out.push(`${++n}\n${f(s.t0+a)} --> ${f(s.t0+b)}\n${ch[i].map(w=>w.t.toUpperCase()).join(' ')}\n`))});return out.join('\n');
}
async function vRodar(gravar,acIni){
  if(RUN)return;
  const c=$('vc'),W=V.res==='720'?720:1080;c.width=W;c.height=W*16/9;const x=c.getContext('2d');x.setTransform(W/1080,0,0,W/1080,0,0);
  const TL=timeline(),total=TL.total;
  RUN={stop:false};$('vParar').classList.remove('hidden');$('vGerar').disabled=$('vPrev').disabled=true;$('vProg').classList.remove('hidden');$('vProg').value=0;
  let ac=acIni,rec,partes=[],ok=false;const els={},auds={};
  try{
    await fontes;await fontesV;
    if(!ac)ac=iniciaAudio();await Promise.race([ac.resume(),dorme(1500)]);
    if(ac.state!=='running')throw new Error('O áudio do aparelho não iniciou. Toque de novo em “'+(gravar?'Gerar vídeo':'Pré-visualizar')+'”.');
    const dest=ac.createMediaStreamDestination(),bus=ac.createGain();bus.connect(dest);bus.connect(ac.destination);
    msg('vSt',vMus?'Carregando a música…':'Compondo a trilha original…');
    let buf;if(vMus)buf=await ac.decodeAudioData(await vMus.arrayBuffer());else buf=await compor(TL);
    const musG=ac.createGain();musG.connect(bus);const ms=ac.createBufferSource();ms.buffer=buf;ms.connect(musG);
    msg('vSt','Preparando os takes…');
    for(const s of TL.S.filter(s=>s.k==='item'&&s.it.kind==='vid')){const it=s.it;if(!it.el||!it.el.isConnected)it.el=await prepVideo(it.url);const v=it.el;v.pause();v.currentTime=+it.ini||0;await esperaEv(v,'seeked',3000);els[it.id]=v;if(!(it.id in auds))auds[it.id]=it.file?await audioDe(ac,it.file):null}
    const fech=await prepVideo('fechamento.mp4');fech.currentTime=0;const fAud=await audioDe(ac,'fechamento.mp4');
    if(gravar){
      if(!window.MediaRecorder||!c.captureStream)throw new Error('Este navegador não grava vídeo. Use o Chrome ou o Edge no computador.');
      const mt=mimeVid(),st=new MediaStream([...c.captureStream(30).getVideoTracks(),...dest.stream.getAudioTracks()]);
      rec=new MediaRecorder(st,mt?{mimeType:mt,videoBitsPerSecond:W>720?10e6:6e6,audioBitsPerSecond:192000}:{});rec.ondataavailable=e=>{if(e.data.size)partes.push(e.data)};rec.start(1000);
    }
    msg('vSt',gravar?'Gravando em tempo real… mantenha esta aba visível.':'Pré-visualizando…');
    const t0=ac.currentTime+.15,base=vMus?.7:1;musG.gain.setValueAtTime(base,t0);ms.start(t0);
    TL.S.forEach(s=>{if(s.k==='item'&&s.it.kind==='vid'){musG.gain.setTargetAtTime(base*.22,t0+s.t0,.06);musG.gain.setTargetAtTime(base,t0+s.t0+s.dur,.1);
      const buf=auds[s.it.id],ini=+s.it.ini||0;if(buf&&ini<buf.duration){const a=ac.createBufferSource();a.buffer=buf;a.connect(bus);a.start(t0+s.t0,ini,Math.max(.05,Math.min(s.dur,buf.duration-ini)))}}});
    musG.gain.setTargetAtTime(base*.5,t0+total,.3);musG.gain.setTargetAtTime(0,t0+total+1.6,.4);
    let ativo=null;
    await laco(()=>{const gt=ac.currentTime-t0;if(gt>=total)return false;const s=quadro(x,TL,Math.max(0,gt),els);
      const v=s.k==='item'&&s.it.kind==='vid'?els[s.it.id]:null;if(v!==ativo){if(ativo)ativo.pause();if(v)v.play().catch(()=>{});ativo=v}
      if(v&&v.currentTime>=(+s.it.fim||s.it.total))v.pause();
      $('vProg').value=Math.min(1,gt/(total+5));});
    if(ativo)ativo.pause();
    if(!RUN.stop){if(fAud){const a=ac.createBufferSource();a.buffer=fAud;a.connect(bus);a.start(ac.currentTime+.02)}await fech.play().catch(()=>{});await laco(()=>{if(fech.ended)return false;x.fillStyle='#000';x.fillRect(0,0,1080,1920);cover(x,fech,0,0,1080,1920);$('vProg').value=Math.min(1,(total+fech.currentTime)/(total+5))});fech.pause()}fech.remove();
    ok=!RUN.stop;
    try{ms.stop()}catch(_){}
    if(rec){await new Promise(r=>{rec.onstop=r;rec.stop()});
      if(ok&&partes.length){vBlob=new Blob(partes,{type:rec.mimeType||'video/webm'});vSRT=srt(TL);const o=$('vOut');if(o.src)URL.revokeObjectURL(o.src);o.src=URL.createObjectURL(vBlob);o.classList.remove('hidden');$('vOutAc').classList.remove('hidden');
        msg('vSt',`Vídeo pronto (${/mp4/.test(vBlob.type)?'MP4':'WebM'}, ${Math.round(total+5)} s, ${(vBlob.size/1048576).toFixed(1)} MB). Confira e baixe.`,'ok')}}
    if(!gravar)msg('vSt',ok?'Pré-visualização concluída.':'Pré-visualização interrompida.');
    if(gravar&&!ok)msg('vSt','Gravação interrompida.');
  }catch(e){msg('vSt',e.message||'Não foi possível gerar o vídeo.','err');try{rec&&rec.state!=='inactive'&&rec.stop()}catch(_){}}
  finally{Object.values(els).forEach(v=>v.pause());try{ac&&ac.close()}catch(_){}RUN=null;$('vParar').classList.add('hidden');$('vGerar').disabled=$('vPrev').disabled=false;$('vProg').classList.add('hidden')}
}
$('vPrev').addEventListener('click',()=>{if(!RUN)vRodar(false,iniciaAudio())});
$('vGerar').addEventListener('click',()=>{if(!RUN)vRodar(true,iniciaAudio())});
$('vParar').addEventListener('click',()=>{if(RUN)RUN.stop=true});
$('vBaixar').addEventListener('click',()=>{if(vBlob)baixar(`video-34bpm-${V.tipo}-${slug(V.t2||V.t1)||'reels'}.${/mp4/.test(vBlob.type)?'mp4':'webm'}`,vBlob,'vSt')});
const copia=async(t,ok)=>{try{await navigator.clipboard.writeText(t);msg('vSt',ok,'ok')}catch(e){msg('vSt','Não foi possível copiar automaticamente.','err')}};
$('vSrt').addEventListener('click',()=>copia(vSRT||srt(),'Legendas .srt copiadas: cole em um arquivo de texto com extensão .srt.'));
$('vCopPost').addEventListener('click',()=>copia(V.post,'Legenda do post copiada.'));
$('vCopCmd').addEventListener('click',()=>copia($('vCmd').value,'Comando copiado.'));

/* --- comando adaptado (mesma estrutura do comando da Operação Praça São Dimas) --- */
function vComando(){
  const P=PRE[V.tipo],TL=timeline(),bpm=BPMv(),nf=VI.filter(i=>i.kind==='img').length,nt=VI.length-nf,fala=VI.some(i=>i.kind==='vid'&&tr(i.fala));
  let n=0;const rot=[];
  rot.push(`${++n}. Abertura: brasão do 34º BPM com flash e impacto + "34º BATALHÃO DE POLÍCIA MILITAR".`);
  if(tr(V.t1)||tr(V.t2))rot.push(`${++n}. Título: "${[V.t1,V.t2].map(up).filter(Boolean).join(' ')}${tr(V.t3)?' – '+up(V.t3):''}".`);
  if(tr(V.l1))rot.push(`${++n}. "${up(V.l1)}${tr(V.l2)?' – '+up(V.l2):''}".`);
  VI.forEach(it=>{rot.push(`${++n}. ${it.kind==='img'?'Foto':'Take'} "${it.nome}"${tr(it.etapa)||tr(it.tit)?` – ${up(it.etapa)}${tr(it.tit)?` – "${tr(it.tit)}"`:''}`:''}${tr(it.txt)?`: ${tr(it.txt).replace(/\s*\n\s*/g,' ')}`:''}${it.kind==='vid'&&tr(it.fala)?` | fala: "${tr(it.fala).replace(/\*/g,'')}"`:''}${it.rec?' | moldura REC':''}.`)});
  const w=palavras();if(w.length&&VI.some(i=>i.kind==='img'&&i.rap))rot.push(`${++n}. Sequência rápida, uma foto por batida, com as palavras: ${w.join(' ')}`);
  rot.push(`${++n}. Encerramento: "${[V.f1,[V.f2,V.f3].map(up).filter(Boolean).join(' '),V.f4].map(s=>up(s)).filter(Boolean).join(' – ')}" e, em seguida, a vinheta de 251 anos.`);
  const oper=V.estilo!=='inst';
  const txt=`# PAPEL
Você é um editor de vídeo especialista em comunicação operacional da Polícia Militar, com domínio de edição para Reels/Instagram, motion graphics e trilha sonora.

# OBJETIVO
Criar um vídeo vertical (9:16, 1080×1920, 30 fps) com ${nf} foto${nf===1?'':'s'}${nt?` e ${nt} take${nt>1?'s':''} de vídeo`:''} e música${fala?'':' (sem narração)'}, ${P.obj}. Tom: ${P.tom}. Duração: cerca de ${Math.round(TL.total+5)} s, incluindo abertura e encerramento.

# MATERIAL
- Brasão do 34º BPM: obrigatório na abertura.
- ${VI.length?`Mídias na ordem do roteiro abaixo (${VI.map(i=>i.nome).join(', ')}).`:'Fotos da ocorrência: selecione as de melhor qualidade, sem repetidas.'}
- Vinheta institucional "PMMG 251 anos" (fechamento.mp4): obrigatória no final, íntegra.

# ROTEIRO (cenas com legenda numerada, na sequência)
${rot.join('\n')}

# ESTILO VISUAL
${oper?`- Estética noturna policial: azul e vermelho, efeito giroflex (brilho azul/vermelho alternando nos cantos superiores no ritmo da música).`:`- Estética institucional: azul-marinho e dourado, sem giroflex, acabamento limpo e sóbrio.`}
- Fotos com movimento suave (zoom lento / Ken Burns); fotos horizontais em faixa central com fundo desfocado da própria foto e filetes ${oper?'azul e vermelho':'dourados'} nas bordas da faixa.
- Cortes e entradas de texto sincronizados com a batida (${bpm} BPM), com flash curto e leve efeito glitch nas trocas.
- Abertura: brasão com brilho azul, entrando com flash branco e escala de 130% para 100%; texto institucional na 2ª batida; glitch na saída.
- Títulos em fonte condensada bold (Anton), caixa alta, entrando um a cada 2 batidas com "pop".
- Legendas em caixa escura translúcida com filete ${oper?'azul/vermelho':'dourado'}: linha pequena de etapa (ex.: "01 // ACIONAMENTO"), título em fonte condensada bold e texto de apoio em até 3 linhas.
- Etiqueta fixa no topo: "${up(V.tag)}" + brasão pequeno no canto superior direito.
- Sequência rápida: uma foto por batida, com zoom de impacto e palavras gigantes sublinhadas por filete ${oper?'azul e vermelho':'dourado'}.
${fala?`
# REGRA SOBRE AS FALAS
Transcreva o áudio de cada take antes de editar: o áudio gravado é a fonte oficial das legendas (karaokê, 2 a 3 palavras por vez, palavra-chave em amarelo). Nunca crie falas, narração artificial ou informações que não foram gravadas. A música baixa sob a fala (ducking).
`:''}
# CUIDADOS
${P.cuid} Use apenas fatos do release/REDS.

# TRILHA
Instrumental ${oper?'operacional e animada (baixo pulsante, tambores, impactos nas viradas)':'corporativa e inspiradora (piano/sintetizador, batida leve)'}, ~${bpm} BPM, livre de direitos autorais. Impactos na entrada do brasão, do título, do bloco de cenas, da sequência rápida e do encerramento; termina com impacto e passa para o áudio da vinheta. Volume final em torno de -14 LUFS, sem distorção.

# ENTREGA
MP4 vertical 1080×1920, H.264 + AAC, pronto para Instagram/WhatsApp.
Legenda do post: "${tr(V.post).replace(/\n+/g,' ')}"`;
  CMD.auto=txt;
  if(!CMD.custom)$('vCmd').value=txt;
  $('vCmdInfo').textContent=CMD.custom?'Comando personalizado: mudanças nos campos e nas mídias não alteram mais este texto. Use “Voltar ao automático” para recomeçar a partir dos campos.':'Comando automático: acompanha o tipo, os campos e as mídias. Edite à mão ou peça um ajuste à IA.';
}
const CMD={auto:'',custom:false,hist:[]};
function cmdMuda(novo,origem){CMD.hist.push({v:$('vCmd').value,custom:CMD.custom});if(CMD.hist.length>20)CMD.hist.shift();$('vCmd').value=novo;CMD.custom=true;$('vDesf').disabled=false;vComando();if(origem)msg('vAjSt',origem,'ok')}
$('vCmd').addEventListener('focus',()=>{CMD.antesEd=$('vCmd').value});
$('vCmd').addEventListener('input',()=>{if(!CMD.custom){CMD.hist.push({v:CMD.antesEd??CMD.auto,custom:false});$('vDesf').disabled=false}CMD.custom=true;vComando()});
$('vDesf').addEventListener('click',()=>{const h=CMD.hist.pop();if(!h)return;CMD.custom=h.custom;$('vCmd').value=h.v;$('vDesf').disabled=!CMD.hist.length;vComando();if(!CMD.custom)$('vCmd').value=CMD.auto;msg('vAjSt','Alteração desfeita.')});
$('vRest').addEventListener('click',()=>{if(!CMD.custom)return msg('vAjSt','O comando já está no automático.');CMD.hist.push({v:$('vCmd').value,custom:true});$('vDesf').disabled=false;CMD.custom=false;vComando();msg('vAjSt','Comando refeito a partir dos campos. Use Desfazer para recuperar a versão personalizada.')});
$('vSug').addEventListener('click',e=>{if(!e.target.classList.contains('sug'))return;const p=$('vPed'),t=e.target.textContent;p.value=tr(p.value)?tr(p.value).replace(/[.;]?$/,'; ')+t.toLowerCase():t;p.focus()});
$('vAjIA').addEventListener('click',async()=>{
  const ped=tr($('vPed').value);if(!ped){msg('vAjSt','Escreva o que você quer mudar no comando, ou toque em uma sugestão.','err');return}
  const b=$('vAjIA');b.disabled=true;msg('vAjSt','A IA está ajustando o comando…');
  try{
    const rel=texto(V.tipo),temRel=!/NATUREZA DA OCORRÊNCIA|TÍTULO DA/.test(rel.split('\n')[0]);
    const p=`Você é um diretor de vídeo e engenheiro de prompt da comunicação do 34º BPM da Polícia Militar de Minas Gerais. Abaixo está um comando de edição de vídeo (prompt para um editor ou IA de edição). Reescreva-o aplicando o pedido do usuário.

PEDIDO DO USUÁRIO:
"""
${ped}
"""

REGRAS
- Aplique o pedido de forma completa e coerente em todas as seções afetadas (objetivo, material, estrutura, duração, trilha, cartelas, entrega etc.). Mantenha intactas as partes que o pedido não muda.
- Preserve a estrutura de seções com títulos "# SEÇÃO" e a linguagem institucional da PMMG.
- Regras que nunca podem sair, mesmo se o pedido sugerir o contrário: vinheta fechamento.mp4 obrigatória, íntegra e no final; brasão do 34º BPM sem alterações; música apenas livre de direitos autorais; não inventar falas, narração artificial nem informações que não estejam no material ou no release; preservar a identidade de vítimas, menores, autores e do policial de folga conforme os cuidados do tipo de ocorrência. Se o pedido conflitar com essas regras, mantenha a regra e explique no campo "nota".
- Use apenas fatos do release, quando houver.
- Responda APENAS com JSON: {"comando":"o comando completo reescrito, em texto puro com quebras de linha","nota":"uma frase curta em português resumindo o que mudou (e qualquer pedido não atendido, com o motivo)"}

TIPO DE OCORRÊNCIA: ${TIPOS[V.tipo].nome}
${temRel?`RELEASE DA OCORRÊNCIA (referência de fatos):\n"""\n${rel}\n"""\n`:''}
COMANDO ATUAL:
"""
${$('vCmd').value}
"""`;
    const o=json(await pedirIA(p,[],'vAjSt'));
    if(typeof o.comando!=='string'||o.comando.trim().length<200)throw new Error('A IA não devolveu um comando completo. Tente reformular o pedido.');
    cmdMuda(o.comando.trim(),'Comando ajustado. '+(typeof o.nota==='string'?o.nota:'')+' Use Desfazer se não gostar.');
    $('vPed').value='';
  }catch(e){msg('vAjSt',(e&&e.code==='rate_limited')?'Muitos pedidos seguidos. Aguarde um minuto.':(e.message||'Não foi possível ajustar o comando.'),'err')}
  b.disabled=false;
});
function vAtualiza(){vCampos();vLista();vComando();vQuadro()}
$('vIA').addEventListener('click',async()=>{
  const b=$('vIA'),rel=texto(V.tipo);
  if(!tr(rel)||(/NATUREZA DA OCORRÊNCIA|TÍTULO DA/.test(rel.split('\n')[0])&&rel.length<220)){msg('vIASt',`Preencha primeiro o release na aba ${TIPOS[V.tipo].nome}.`,'err');return}
  b.disabled=true;msg('vIASt','Montando o roteiro…');
  try{
    const P=PRE[V.tipo],lista=VI.map((it,i)=>({n:i+1,tipo:it.kind==='img'?'foto':'take de vídeo',arquivo:it.nome,tem_fala:!!tr(it.fala)}));
    const p=`Você é o editor de vídeos operacionais do 34º BPM da PMMG. Monte o roteiro de um Reels a partir do release abaixo, no mesmo formato do vídeo "Operação Praça São Dimas": abertura com brasão, título em 3 linhas, área da Cia, cenas com legenda numerada (etapa, título e texto curto), sequência rápida de 4 palavras e encerramento "Segurança e Paz".
Tom: ${P.tom}. ${P.cuid}
Use apenas fatos do release. Não cite nomes de vítimas, autores, menores nem do policial de folga, nem números de REDS. Sem emojis. Tudo em português.
Responda APENAS com JSON:
{"tag":"etiqueta do topo, CAIXA ALTA, formato 'OPERAÇÃO // LOCAL' ou 'OCORRÊNCIA // BAIRRO', até 32 caracteres",
"t1":"linha de cima do título, 1 a 2 palavras","t2":"linha principal, até 18 caracteres","t3":"subtítulo (bairro ou natureza), até 26 caracteres",
"l1":"ex.: 'ÁREA DA 8ª COMPANHIA' se o release indicar a Cia, senão ''","l2":"34º BPM • PMMG",
"cenas":[para CADA item da lista ${JSON.stringify(lista)}, na mesma ordem: {"etapa":"'01 // ACIONAMENTO', numeração sequencial, etapas como ACIONAMENTO, RESPOSTA, OPERAÇÃO, FISCALIZAÇÃO, DILIGÊNCIAS, RESULTADO, ORIENTAÇÃO","titulo":"2 a 4 palavras","texto":"1 a 2 frases curtas (até 90 caracteres) com o fato daquela etapa"}],
"rapidas":"4 palavras em CAIXA ALTA separadas por ponto, ex.: 'PRESENÇA. FISCALIZAÇÃO. ORDEM. SEGURANÇA.'",
"f1":"fração, ex.: '8ª CIA • 34º BPM'","post":"legenda do post com 2 a 3 frases, terminando com as hashtags ${P.hash}"}
Distribua os fatos do release em ordem cronológica pelas cenas, terminando no resultado e numa orientação ao cidadão.
RELEASE:
"""
${rel}
"""`;
    const o=json(await pedirIA(p,[],'vIASt'));
    ['tag','t1','t2','t3','l1','l2','f1','post'].forEach(k=>{if(typeof o[k]==='string')V[k]=k==='post'?tr(o[k]):up(o[k])});
    if(typeof o.rapidas==='string'&&o.rapidas.trim())V.rap=up(o.rapidas);
    if(Array.isArray(o.cenas))VI.forEach((it,i)=>{const c=o.cenas[i];if(!c)return;if(typeof c.etapa==='string')it.etapa=up(c.etapa);if(typeof c.titulo==='string')it.tit=up(c.titulo);if(typeof c.texto==='string')it.txt=tr(c.texto)});
    vSalvar();vAtualiza();msg('vIASt',VI.length?'Roteiro montado. Revise os textos antes de gravar.':'Textos montados. Adicione as fotos e gere de novo para criar as legendas de cada cena.','ok');
  }catch(e){msg('vIASt',(e&&e.code==='rate_limited')?'Muitos pedidos seguidos. Aguarde um minuto.':(e.message||'Não foi possível montar o roteiro.'),'err')}
  b.disabled=false;
});
window.__V34={atualiza:vAtualiza};
if(!$('vid').classList.contains('hidden'))vAtualiza();
})();
