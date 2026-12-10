const ORIGEM='https://apf-34bpm.github.io';
const MODELOS=['gemini-flash-latest','gemini-flash-lite-latest'];
function cors(x){return Object.assign({'Access-Control-Allow-Origin':ORIGEM,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'},x||{});}
export default {
async fetch(req,env){
if((req.headers.get('Origin')||'')!==ORIGEM)return new Response('Origem nao autorizada',{status:403});
if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors()});
if(req.method!=='POST')return new Response('Use POST',{status:405,headers:cors()});
if(!env.GEMINI_KEY)return new Response('{"erro":"sem chave"}',{status:500,headers:cors({'Content-Type':'application/json'})});
if(Number(req.headers.get('Content-Length')||0)>12582912)return new Response('Grande demais',{status:413,headers:cors()});
let c;try{c=await req.json();}catch(e){return new Response('JSON invalido',{status:400,headers:cors()});}
const m=MODELOS.includes(c.modelo)?c.modelo:MODELOS[0];
const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_KEY},body:JSON.stringify({contents:c.contents,generationConfig:{temperature:0.3,maxOutputTokens:4096}})});
return new Response(r.body,{status:r.status,headers:cors({'Content-Type':'application/json'})});
}
};
