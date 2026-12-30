const ORIGEM='https://apf-34bpm.github.io';const PERMITIDAS=[ORIGEM,'https://carnaval-17cia-34bpm.pages.dev'];
const MODELOS=['gemini-flash-latest','gemini-flash-lite-latest'];
const API='https://generativelanguage.googleapis.com';
const MAX_JSON=20971520, MAX_VIDEO=31457280;
function cors(x){return Object.assign({'Access-Control-Allow-Origin':ORIGEM,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, X-Modelo, X-Nome','Access-Control-Max-Age':'86400','Vary':'Origin'},x||{});}
function erro(msg,st){return new Response(JSON.stringify({erro:msg}),{status:st,headers:cors({'Content-Type':'application/json'})});}
async function gerar(env,modelo,contents){
  const m=MODELOS.includes(modelo)?modelo:MODELOS[0];
  return fetch(API+'/v1beta/models/'+m+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_KEY},body:JSON.stringify({contents:contents,generationConfig:{temperature:0.3,maxOutputTokens:16384}})});
}
/* Vídeo grande (até 30 MB): envia para a área de arquivos do Gemini, espera ficar pronto, pede a análise e apaga o arquivo */
async function video(req,env,url){
  const tam=Number(req.headers.get('Content-Length')||0), tipo=req.headers.get('Content-Type')||'video/mp4';
  if(!tam)return erro('tamanho desconhecido',411);
  if(tam>MAX_VIDEO)return erro('video acima de 30 MB',413);
  const pedido=url.searchParams.get('p')||'Descreva o video.';
  const ini=await fetch(API+'/upload/v1beta/files',{method:'POST',headers:{'x-goog-api-key':env.GEMINI_KEY,'X-Goog-Upload-Protocol':'resumable','X-Goog-Upload-Command':'start','X-Goog-Upload-Header-Content-Length':String(tam),'X-Goog-Upload-Header-Content-Type':tipo,'Content-Type':'application/json'},body:JSON.stringify({file:{display_name:'video-procedimento'}})});
  const up=ini.headers.get('x-goog-upload-url');
  if(!ini.ok||!up)return erro('falha ao iniciar envio ('+ini.status+')',502);
  const env2=await fetch(up,{method:'POST',headers:{'Content-Length':String(tam),'X-Goog-Upload-Offset':'0','X-Goog-Upload-Command':'upload, finalize'},body:req.body});
  if(!env2.ok)return erro('falha no envio ('+env2.status+')',502);
  const arq=(await env2.json()).file||{};
  let est=arq.state, nome=arq.name, uri=arq.uri, mime=arq.mimeType||tipo;
  for(let i=0;i<40&&est==='PROCESSING';i++){
    await new Promise(r=>setTimeout(r,2000));
    const g=await fetch(API+'/v1beta/'+nome,{headers:{'x-goog-api-key':env.GEMINI_KEY}});
    const j=await g.json(); est=j.state; uri=j.uri||uri;
  }
  try{
    if(est!=='ACTIVE')return erro('o Gemini nao processou o video ('+est+')',502);
    let r=await gerar(env,req.headers.get('X-Modelo'),[{role:'user',parts:[{text:pedido},{file_data:{mime_type:mime,file_uri:uri}}]}]);
    if((r.status===429||r.status===503))r=await gerar(env,'gemini-flash-lite-latest',[{role:'user',parts:[{text:pedido},{file_data:{mime_type:mime,file_uri:uri}}]}]);
    const corpo=await r.text();
    return new Response(corpo,{status:r.status,headers:cors({'Content-Type':'application/json'})});
  }finally{
    if(nome)await fetch(API+'/v1beta/'+nome,{method:'DELETE',headers:{'x-goog-api-key':env.GEMINI_KEY}}).catch(()=>{});
  }
}
const app={
async fetch(req,env){
if(!PERMITIDAS.includes(req.headers.get('Origin')||''))return new Response('Origem nao autorizada',{status:403});
if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors()});
if(req.method!=='POST')return new Response('Use POST',{status:405,headers:cors()});
if(!env.GEMINI_KEY)return erro('sem chave',500);
const url=new URL(req.url);
if(url.searchParams.get('acao')==='video')return video(req,env,url);
if(Number(req.headers.get('Content-Length')||0)>MAX_JSON)return new Response('Grande demais',{status:413,headers:cors()});
let c;try{c=await req.json();}catch(e){return new Response('JSON invalido',{status:400,headers:cors()});}
const r=await gerar(env,c.modelo,c.contents);
return new Response(r.body,{status:r.status,headers:cors({'Content-Type':'application/json'})});
}
};export default {async fetch(req,env){const r=await app.fetch(req,env),h=new Headers(r.headers),o=req.headers.get('Origin');if(PERMITIDAS.includes(o)){h.set('Access-Control-Allow-Origin',o);h.set('Vary','Origin')}return new Response(r.body,{status:r.status,headers:h})}};
