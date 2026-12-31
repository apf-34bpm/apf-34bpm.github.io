/* Guarda só os arquivos do site, para o painel abrir sem sinal. Nunca guarda dados: tudo o que vem de /api/ passa direto. */
const C='c17-fb0f18b1',BASE=['./','estilo.css','central.css','mapa.css','tema.js','dados.js','respostas.js','regras.js','trajetos.js','app.js','leaflet/leaflet.js','leaflet/leaflet.css','../turno/territorio.js','../instalar.js','../brasao_34bpm.png','../favicon.png','../fonts/rawline-latin-400-normal.woff2','../fonts/rawline-latin-600-normal.woff2','../fonts/rawline-latin-700-normal.woff2','../fonts/teko-latin-600-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('c17-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  const alvo=r.mode==='navigate'?'./':r;
  e.respondWith((async()=>{const c=await caches.open(C),rede=fetch(r);rede.catch(()=>{});
    try{return await Promise.race([rede,new Promise((_,n)=>setTimeout(()=>n(Error('lento')),6000))])}catch(x){return(await c.match(alvo,{ignoreSearch:true}))||rede}})())});
