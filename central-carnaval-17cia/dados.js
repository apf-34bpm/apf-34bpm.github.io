/* Acesso aos dados. Este código é público e não contém dados: eles ficam no banco da conta Cloudflare do batalhão
   e só são entregues a quem entra com a senha da equipe. Cada gravação entra no histórico. */
(function(){
'use strict';
/* o endereço do GitHub usa o mesmo banco e a mesma senha */
const API=location.hostname==='apf-34bpm.github.io'?'https://carnaval-17cia-34bpm.pages.dev/api/':'/api/';
const K='carnaval17-link',$=s=>document.querySelector(s);
let ac=null,docs=null,v=0,fila=Promise.resolve(),pronto,espera=new Promise(r=>pronto=r);const ouv=[];
const erro=(code,m)=>Object.assign(Error(m||code),{code});
const token=t=>(String(t).match(/#k=([\w-]{20,})/)||[])[1];
try{ac=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
const guarda=()=>{try{localStorage.setItem(K,JSON.stringify(ac))}catch(e){}};
const usa=k=>{if(!ac||ac.k!==k)ac={k,n:ac?.n||''};guarda()};
{const k=token(location.hash);if(k){usa(k);history.replaceState(null,'',location.pathname+location.search)}}
async function api(cam,corpo,k,ms=15000){let r;try{r=await fetch(API+cam,{signal:AbortSignal.timeout(ms),method:corpo?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+(k||ac?.k||''),...(corpo?{'Content-Type':'application/json'}:{})},body:corpo?JSON.stringify(corpo):undefined})}catch(e){throw erro('unavailable','rede')}
  if(r.status===401)throw erro('revoked');return r}
const junta=(a,b)=>{const r={...a};for(const k in b)r[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?junta(r[k]&&typeof r[k]==='object'?r[k]:{},b[k]):b[k];return r};
/* sem sinal: horários e registros do dia ficam numa fila neste aparelho e seguem sozinhos quando a internet volta.
   A agenda guardada tem só nome, data, horário, local e público dos desfiles, sem nenhum contato. */
const FQ='carnaval17-fila',AG='carnaval17-agenda';let fq=[],parcial=false,enviando=null,falhou=0;
try{fq=JSON.parse(localStorage.getItem(FQ)||'[]')}catch(e){}
const guardaFq=()=>{try{localStorage.setItem(FQ,JSON.stringify(fq));return true}catch(e){return false}};
const deCampo=ops=>ops.every(([t,c,d])=>t==='update'&&c.startsWith('desfiles/')&&Object.keys(d).every(k=>k==='real'||k==='reg'));
const vis=()=>fq.length?fq.reduce((n,i)=>{n={...n};for(const[,c,d]of i.ops)if(n[c])n[c]=junta(n[c],d);return n},docs):docs;
const guardaAgenda=()=>{const o={};for(const k in docs){const x=docs[k],p=l=>Object.fromEntries(l.filter(c=>x[c]!==undefined).map(c=>[c,x[c]]));if(k.startsWith('blocos/'))o[k]={...p(['nome','setor','setor2']),situacao:'Não contatado'};else if(k.startsWith('desfiles/')){o[k]=p(['bloco','data','conc','ini','enc','disp','publico','status','trajeto','equip','rota','pos']);if(x.real){const{obs,...r}=x.real;o[k].real=r}}else if(k.startsWith('apoio/'))o[k]=x;else if(k==='config/geral')o[k]={prazo:x.prazo}}
  try{localStorage.setItem(AG,JSON.stringify({q:Date.now(),docs:o}))}catch(e){}};
function sinal(){const e=$('#sinal');if(!e)return;const n=fq.length,velho=n&&Date.now()-fq[0].h>4000;let t='';
  if(parcial)t='Sem internet. Agenda guardada, sem contatos. O que você marcar será enviado quando o sinal voltar.';
  if(velho)t+=`${t?' ':''}${n} registro${n>1?'s':''} guardado${n>1?'s':''}, aguardando sinal.`;
  e.hidden=!t;e.firstElementChild.textContent=t}
const mandaFila=()=>enviando||(enviando=(async()=>{try{while(fq.length){const i=fq[0],at=Date.now()-i.h>60000;
    if(parcial){await ler();avisa()}
    try{await naFila(()=>grava(i.ops,i.msg+(at?`\nmarcado sem sinal às ${new Date(i.h).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}, enviado depois`:''),i.q))}catch(e){if(e.code!=='invalid_argument')throw e}
    fq.shift();guardaFq();avisa()}falhou=0}catch(e){falhou++;throw e}finally{enviando=null;sinal()}})());
const foto=c=>{const v=vis(),l=Object.keys(v).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1),data:()=>v[k]}));return{docs:l,empty:!l.length,metadata:{fromCache:false}}};
const avisa=()=>ouv.forEach(([c,f])=>f(foto(c)));
async function ler(){const r=await api('dados?v='+v);if(!r.ok)throw erro('unavailable');const j=await r.json();if(j.igual||j.v<=v)return false;v=j.v;docs=j.docs;parcial=false;guardaAgenda();if(j.papel==='admin')try{localStorage.setItem(K+'-admin',ac.k)}catch(e){}return true}
async function envia(novo,msg,q){const r=await api('dados',{v,docs:novo,msg,nome:q??ac.n},null,30000);if(r.status===409)return false;if(r.status===400||r.status===413)throw erro('invalid_argument');if(!r.ok)throw erro('unavailable');v=(await r.json()).v;docs=novo;return true}
// Várias alterações viram uma gravação só. Se outra pessoa salvou antes, relê e reaplica só o que mudou.
const naFila=f=>{const p=fila.then(f);fila=p.catch(()=>{});return p};
const grava=async(ops,msg,q)=>{for(let i=0;i<5;i++){
    const n={...docs};for(const[t,c,d]of ops){if(t==='del')delete n[c];else if(t==='set')n[c]=d;else{if(!n[c])throw erro('invalid_argument','O registro foi excluído por outra pessoa.');n[c]=junta(n[c],d)}}
    if(await envia(n,msg,q)){avisa();return}
    await new Promise(r=>setTimeout(r,400*(i+1)));await ler()}
  throw erro('unavailable','conflito')};
const lote=async(ops,msg)=>{if(deCampo(ops)){fq.push({ops,msg,q:ac.n,h:Date.now()});if(guardaFq()){avisa();mandaFila().catch(()=>{});setTimeout(sinal,4500);return}fq.pop()}
  if(parcial)throw erro('unavailable');return naFila(()=>grava(ops,msg))};
const db={lote,tudo:()=>JSON.parse(JSON.stringify(vis())),collection:c=>({onSnapshot:f=>{ouv.push([c,f]);setTimeout(()=>f(foto(c)))}}),
  async historico(p=1){const r=await api('historico?p='+p);if(!r.ok)throw erro('unavailable');
    return(await r.json()).map(x=>{const[t,...c]=x.msg.split('\n');return{quem:x.quem,quando:x.quando,titulo:t,linhas:c.filter(Boolean)}})}};
const dl={async save({filename,data}){const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000)}};
window.claude={use:async n=>{await espera;return n==='db'?db:n==='downloads'?dl:null}};
const adm=()=>{try{return localStorage.getItem(K+'-admin')}catch(e){return null}};
window.ACESSO={nome:()=>ac?.n||'',mudaNome:n=>{ac.n=n;guarda()},admin:()=>!!adm(),parcial:()=>parcial,pendentes:()=>fq.length,
  foto:async(id,j)=>{const r=await api('foto',{id,j,nome:ac.n},null,60000);if(r.status===507)throw erro('cheio');if(r.status===400)throw erro('invalid_argument');if(!r.ok)throw erro('unavailable')},
  fotoVer:async id=>{const r=await api('foto?id='+encodeURIComponent(id),null,null,30000);if(r.status===404)throw erro('sumiu');if(!r.ok)throw erro('unavailable');return(await r.json()).j},
  fotoApaga:async id=>{const r=await api('foto',{id,apaga:1});if(!r.ok)throw erro('unavailable')},
  sair:()=>{try{localStorage.removeItem(K);localStorage.removeItem(AG)}catch(e){}location.replace(location.pathname)},
  senha:async s=>{const a=adm(),r=await api('senha',{senha:s},a);if(r.status===403)throw erro('invalid_argument','Só o administrador pode definir a senha.');if(r.status===400)throw erro('invalid_argument','Use pelo menos 8 caracteres.');if(!r.ok)throw erro('unavailable');ac.k=a;guarda()}};
function tela(m){
  document.body.classList.add('fora');
  $('#main').innerHTML='<section class="cx entrar"><h2>Senha da equipe</h2><p id="aviso"></p><form id="entrar"><label>Seu posto ou graduação e nome<input id="ent-n" required minlength="3" maxlength="80" autocomplete="name" placeholder="Ex.: 2º Sgt PM Fulano"></label><label>Senha<input id="ent-s" type="password" autocomplete="current-password" autocapitalize="none" required></label><label class="chk"><input id="ent-v" type="checkbox"> Mostrar a senha</label><p id="ent-erro" class="red" role="alert" hidden></p><button class="pri" id="ent-ok">Entrar</button></form></section>';
  $('#aviso').textContent=m||'Acesso restrito à equipe do Carnaval da 17ª Cia. O nome aparece no histórico das alterações. Depois da primeira vez, este aparelho lembra.';
  $('#ent-n').value=ac?.n||'';
  $('#ent-v').onchange=e=>$('#ent-s').type=e.target.checked?'text':'password';
  $('#entrar').onsubmit=async e=>{e.preventDefault();const x=$('#ent-erro'),b=$('#ent-ok');x.hidden=true;b.disabled=true;let t='Sem conexão. Confira a internet e tente de novo.';
    try{const r=await fetch(API+'entrar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({senha:$('#ent-s').value})});
      if(r.ok){usa((await r.json()).k);ac.n=$('#ent-n').value.trim();guarda();location.reload();return}
      t=r.status===403?'Senha incorreta.':r.status===429?'Muitas tentativas erradas. Espere 15 minutos.':r.status===404?'A senha ainda não foi definida pelo administrador.':t}catch(z){}
    x.textContent=t;x.hidden=false;b.disabled=false}}
async function abrir(){
  try{await ler();entra()}catch(e){
    if(e.code==='unavailable'){let g;try{g=JSON.parse(localStorage.getItem(AG)||'null')}catch(z){}if(g?.docs){docs=g.docs;v=0;parcial=true;if(!/^#(operacao|dia-|agenda|mapa|tv)/.test(location.hash))history.replaceState(null,'','#operacao');entra();return}}
    tela(e.code==='revoked'?'Digite a senha da equipe para continuar.':'Sem conexão. Confira a internet e recarregue a página.')}}
function entra(){document.body.classList.remove('fora');$('#main').innerHTML='<p class="vazio">Carregando os dados…</p>';pronto();sinal();navigator.serviceWorker?.register('sw.js').catch(()=>{});$('#sinal button').onclick=()=>ver();
  const f=$('#faixa');let caiu=false;var ver=async()=>{if(document.hidden)return;try{const m=await fila.then(ler);if(fq.length)mandaFila().catch(()=>{});sinal();if(caiu){caiu=false;f.hidden=true}if(m)avisa()}catch(e){caiu=true;sinal();if(parcial&&e.code!=='revoked')return;f.hidden=false;f.textContent=e.code==='revoked'?'A senha da equipe mudou. Recarregue a página e entre de novo.':'Sem conexão. Os dados na tela podem estar desatualizados.'}};
  setInterval(ver,30000);addEventListener('online',()=>setTimeout(ver,800));document.addEventListener('visibilitychange',ver)}
document.addEventListener('DOMContentLoaded',()=>ac?.k?abrir():tela());
window.addEventListener('hashchange',()=>{const k=token(location.hash);if(k){usa(k);history.replaceState(null,'',location.pathname);location.reload()}});
})();
