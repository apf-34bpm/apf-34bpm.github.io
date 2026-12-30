/* Acesso aos dados. Este código é público e não contém dados: eles ficam em dados.json,
   num repositório PRIVADO do GitHub, lido e gravado com a chave de cada equipe. Cada gravação é um commit (histórico). */
(function(){
'use strict';
const API='https://api.github.com/repos/',ARQ='dados.json',K='carnaval17-acesso',$=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let ac=null,docs=null,sha=null,etag=null,fila=Promise.resolve(),pronto,espera=new Promise(r=>pronto=r);const velhos=new Set(),ouv=[];
const erro=(code,m)=>Object.assign(Error(m||code),{code});
const para64=t=>{const b=new TextEncoder().encode(t);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
const de64=t=>new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function api(cam,o={}){let r;try{r=await fetch(API+ac.r+cam,{...o,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+ac.k,'X-GitHub-Api-Version':'2022-11-28',...o.headers}})}catch(e){throw erro('unavailable','rede')}return r}
const guarda=(lembrar)=>{try{sessionStorage.setItem(K,JSON.stringify(ac));lembrar?localStorage.setItem(K,JSON.stringify(ac)):localStorage.removeItem(K)}catch(e){}};
const esquece=()=>{try{sessionStorage.removeItem(K);localStorage.removeItem(K)}catch(e){}};
const junta=(a,b)=>{const r={...a};for(const k in b)r[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?junta(r[k]&&typeof r[k]==='object'?r[k]:{},b[k]):b[k];return r};
const foto=c=>{const l=Object.keys(docs).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1),data:()=>docs[k]}));return{docs:l,empty:!l.length,metadata:{fromCache:false}}};
const avisa=()=>ouv.forEach(([c,f])=>f(foto(c)));
async function ler(){
  const r=await api('/contents/'+ARQ,{headers:etag?{'If-None-Match':etag}:{}});
  if(r.status===304)return false;if(r.status===404)return null;
  if(r.status===401)throw erro('revoked');if(!r.ok)throw erro('unavailable','GitHub '+r.status);
  const j=await r.json();if(velhos.has(j.sha))return false;
  etag=r.headers.get('etag');if(j.sha===sha)return false;
  if(sha)velhos.add(sha);sha=j.sha;docs=JSON.parse(de64(j.content)).docs||{};return true}
async function envia(novo,msg){
  const nome=(ac.n||'Sem nome').replace(/[<>\n]/g,' ').slice(0,80);
  const r=await api('/contents/'+ARQ,{method:'PUT',body:JSON.stringify({message:msg,content:para64(JSON.stringify({docs:novo},null,1)),...(sha?{sha}:{}),author:{name:nome,email:'carnaval17cia@users.noreply.github.com'}})});
  if(r.status===409||r.status===422)return false;if(r.status===401)throw erro('revoked');
  if(r.status===403||r.status===404)throw erro('invalid_argument');if(!r.ok)throw erro('unavailable','GitHub '+r.status);
  const j=await r.json();if(sha)velhos.add(sha);sha=j.content.sha;etag=null;docs=novo;return true}
// Várias alterações viram uma gravação só. Se outra pessoa salvou antes, relê e reaplica só o que mudou.
const lote=(ops,msg)=>{const f=async()=>{for(let i=0;i<5;i++){
    const n={...docs};for(const[t,c,d]of ops){if(t==='del')delete n[c];else if(t==='set')n[c]=d;else{if(!n[c])throw erro('invalid_argument','O registro foi excluído por outra pessoa.');n[c]=junta(n[c],d)}}
    if(await envia(n,msg)){avisa();return}
    await new Promise(r=>setTimeout(r,400*(i+1)));etag=null;await ler()}
  throw erro('unavailable','conflito')};const p=fila.then(f);fila=p.catch(()=>{});return p};
const db={lote,collection:c=>({onSnapshot:f=>{ouv.push([c,f]);setTimeout(()=>f(foto(c)))}}),
  async historico(p=1){const r=await api(`/commits?path=${ARQ}&per_page=50&page=${p}`);if(!r.ok)throw erro('unavailable');
    return(await r.json()).map(x=>{const[t,...c]=x.commit.message.split('\n');return{quem:x.commit.author.name,quando:x.commit.author.date,titulo:t,linhas:c.filter(Boolean)}})}};
const dl={async save({filename,data}){const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000)}};
window.claude={use:async n=>{await espera;return n==='db'?db:n==='downloads'?dl:null}};
const codigo=a=>'C17-'+btoa(a.r+'|'+a.k);
window.ACESSO={nome:()=>ac?.n||'',mudaNome:n=>{ac.n=n;let l=false;try{l=!!localStorage.getItem(K)}catch(e){}guarda(l)},convite:()=>codigo(ac),sair:()=>{esquece();location.hash='';location.reload()}};

const msgE=t=>{const e=$('#ent-erro');e.textContent=t;e.hidden=!t};
function tela(){
  document.body.classList.add('fora');
  $('#main').innerHTML=`<section class="cx entrar"><h2>Entrar</h2><p>Os dados dos blocos são protegidos. Use o código que você recebeu de quem administra o painel.</p>
  <form id="entrar" autocomplete="off"><label>Seu posto/graduação e nome<input id="ent-nome" required maxlength="80" placeholder="Ex.: 2º Ten PM Fulano"></label><label>Código de acesso<input id="ent-cod" type="password" autocomplete="off" placeholder="Começa com C17-"></label>
  <label class="chk"><input id="ent-lem" type="checkbox"> Lembrar neste aparelho (não marque em computador compartilhado)</label>
  <details id="ent-conf"><summary>Primeira configuração (só o administrador)</summary><ol><li><a href="https://github.com/new?name=carnaval-17cia-dados&visibility=private" target="_blank" rel="noopener">Crie o repositório dos dados</a> e confira se está como <b>Private</b>.</li><li><a href="https://github.com/settings/personal-access-tokens/new?name=Carnaval%2017%20Cia&expires_in=90&contents=write" target="_blank" rel="noopener">Crie a chave</a> na mesma conta. Em Repository access, escolha <b>Only select repositories</b> e marque só esse repositório. Em Permissions, deixe Contents como <b>Read and write</b>.</li><li>Preencha abaixo e entre.</li></ol><label>Repositório dos dados<input id="ent-rep" placeholder="usuario/carnaval-17cia-dados"></label><label>Chave do GitHub<input id="ent-chave" type="password" autocomplete="off" placeholder="github_pat_..."></label></details>
  <p id="ent-erro" class="red" role="alert" hidden></p><button class="pri" id="ent-ok">Entrar</button></form></section>`;
  $('#entrar').onsubmit=async e=>{e.preventDefault();msgE('');const c=$('#ent-cod').value.trim(),n=$('#ent-nome').value.trim();let r=$('#ent-rep').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\.git$|\/$/g,''),k=$('#ent-chave').value.trim();
    if(c){try{[r,k]=atob(c.replace(/^C17-/,'')).split('|')}catch(x){r=''}}
    if(!n)return msgE('Informe seu posto/graduação e nome.');
    if(!/^[\w.-]+\/[\w.-]+$/.test(r)||!k)return msgE(c?'O código está incompleto. Copie de novo, inteiro.':'Informe o código de acesso ou faça a primeira configuração.');
    ac={r,k,n};$('#ent-ok').disabled=true;await abrir($('#ent-lem').checked);if($('#ent-ok'))$('#ent-ok').disabled=false}}
async function abrir(lembrar){
  try{const r=await api('');
    if(r.status===401)throw erro('x','A chave é inválida, venceu ou foi cancelada. Peça um código novo.');
    if(!r.ok)throw erro('x','O repositório dos dados não foi encontrado com essa chave.');
    if(!(await r.json()).private)throw erro('x','O repositório dos dados está PÚBLICO. Mude para Private nas configurações do GitHub antes de usar.');
    const x=await ler();guarda(lembrar);if(x===null)return importar();entra()
  }catch(e){if(!$('#entrar'))tela();msgE(e.code==='x'?e.message:e.code==='revoked'?'A chave é inválida, venceu ou foi cancelada. Peça um código novo.':'Sem conexão com o GitHub. Confira a internet e tente de novo.')}}
function importar(){
  $('#main').innerHTML='<section class="cx entrar"><h2>Carregar os dados</h2><p>O repositório está vazio. Escolha o arquivo <b>carnaval-2027-dados.json</b> para começar. Também serve a cópia de segurança baixada em Relatório.</p><label>Arquivo de dados<input id="imp" type="file" accept=".json,application/json"></label><p id="ent-erro" class="red" role="alert" hidden></p></section>';
  $('#imp').onchange=async e=>{try{let j=JSON.parse(await e.target.files[0].text()),d=j.docs;
      if(!d){d={};for(const c of['blocos','desfiles','pontos','config','recursos','eventos'])for(const x of j[c]||[]){const{id,...r}=x;d[c+'/'+id]=r}}
      if(!Object.keys(d).some(k=>k.startsWith('blocos/')))throw 0;
      msgE('');if(!await envia(d,`Carga inicial: ${Object.keys(d).filter(k=>k.startsWith('blocos/')).length} blocos`))throw 1;entra()
    }catch(x){msgE(x===0||x instanceof SyntaxError?'Este arquivo não é a base do painel.':x.code==='invalid_argument'?'A chave não permite gravar. Refaça com Contents em Read and write.':'Não foi possível gravar. Tente de novo.')}}}
function entra(){document.body.classList.remove('fora');$('#main').innerHTML='<p class="vazio">Carregando os dados…</p>';pronto();
  const f=$('#faixa');let caiu=false;const ver=async()=>{if(document.hidden)return;try{const m=await fila.then(ler);if(caiu){caiu=false;f.hidden=true}if(m)avisa()}catch(e){caiu=true;f.hidden=false;f.textContent=e.code==='revoked'?'A chave de acesso venceu ou foi cancelada. Saia e entre com um código novo.':'Sem conexão com o GitHub. Os dados na tela podem estar desatualizados.'}};
  setInterval(ver,30000);document.addEventListener('visibilitychange',ver)}
document.addEventListener('DOMContentLoaded',()=>{try{ac=JSON.parse(sessionStorage.getItem(K)||localStorage.getItem(K)||'null')}catch(e){}
  let l=false;try{l=!!localStorage.getItem(K)}catch(e){}if(ac?.k)abrir(l);else{ac=null;tela()}});
})();
