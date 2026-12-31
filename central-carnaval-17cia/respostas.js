// Distribui a conversa do WhatsApp nos campos da ficha, no próprio aparelho, pelo número de cada resposta.
const PERG={1:'confirmacao',2:'publico',3:'artistas',4:'divulgacao',5:'estrutura',6:'seguranca',7:'problemas',8:'emergencia',9:'pedidos'};
const ROT={confirmado:'Desfile confirmado?',motivoNao:'Se não confirmado, por quê',publico:'Público esperado',artistas:'Artistas',artista:'Artista de notoriedade?',divulgacao:'Divulgação',estrutura:'Estrutura',seguranca:'Segurança',problemas:'Problemas anteriores',emergencia:'Quem pode parar o som',pedidos:'Pedidos à PM',especificas:'Perguntas específicas',belotur:'Mudança comunicada à Belotur?',funcao:'Função',publicoAnt:'Público na última edição',alinhado:'Procedimentos alinhados?',conflito:'Resposta sobre o bloco vizinho',obs:'Observações'};
const semAc=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const NEG=/^(nao|n|negativo|nenhum[a]?|sem|nada)\b/;
function lerConversa(t){
  t=String(t||'').replace(/\r/g,'').replace(/[\u200e\u200f\u202a-\u202e]/g,'');
  const i=t.indexOf('{'),f=t.lastIndexOf('}');
  if(i>=0&&f>i){try{const j=JSON.parse(t.slice(i,f+1)),r={};for(const k in ROT)if(typeof j[k]==='string'&&j[k].trim())r[k]=j[k].trim();
    if(r.confirmado&&!['Sim','Sim, com alterações','Ainda não definido','Não'].includes(r.confirmado))delete r.confirmado;for(const k of['artista','alinhado'])if(r[k]&&!['Sim','Não'].includes(r[k]))delete r[k];
    return{r,soltas:'',modo:'ia'}}catch(e){}}
  const L=t.split('\n').map(l=>l.replace(/^\[?\d{1,2}\/\d{1,2}(\/\d{2,4})?,?\s+\d{1,2}:\d{2}(:\d{2})?\]?\s*(-\s*)?([^:\n]{1,60}:\s)?/,'').replace(/^\[\d{1,2}:\d{2},\s*\d{1,2}\/\d{1,2}\/\d{2,4}\]\s*([^:\n]{1,60}:\s)?/,'').trim());
  // descarta as nossas próprias perguntas, se vierem junto
  const nossa=/^(\d\.\s*)?(O desfile está confirmado\?|Qual público você espera\?|Haverá artista, banda, DJ|Como está a divulgação\?|Qual será a estrutura \(trio|Haverá segurança particular, brigadistas ou|Houve problemas em edições anteriores\?|Quem pode mandar parar o som|Tem algum pedido ou sugestão para a PM|Dados cadastrados do desfile|Por favor, responda pelo número)/;
  const b={};let at=0;const soltas=[];
  for(const l of L){if(!l||nossa.test(l))continue;const m=l.match(/^([1-9])\s*(?:[.)\-:–]|°|ª|º)\s*(.*)$/)||l.match(/^([1-9])\s+(?=[^\d\s])(.*)$/);
    if(m&&+m[1]>at){at=+m[1];b[at]=m[2]?[m[2]]:[]}else if(at)b[at].push(l);else if(!(l.length<30&&/^(oi|ola|bom dia|boa tarde|boa noite)/.test(semAc(l))))soltas.push(l)}
  const r={};for(const n in b){const x=b[n].join('\n').trim();if(x)r[PERG[n]]=x}
  if(r.confirmacao){const c=r.confirmacao,s=semAc(c);delete r.confirmacao;
    if(NEG.test(s)&&!/nao (houve |teve )?(mudou|mudanca|alter)/.test(s)){r.confirmado='Não';r.motivoNao=c}
    else if(/ainda nao|nao sei|a definir|talvez/.test(s)){r.confirmado='Ainda não definido';r.motivoNao=c}
    else if(/(mudou|mudamos|alter(ou|amos|acao)|passou para|agora (e|sera)|novo (horario|trajeto))/.test(s)&&!/(nada|nao|sem) (mudou|mudanca|alter)/.test(s)){r.confirmado='Sim, com alterações';r.obs='Confirmação: '+c}
    else if(/^(sim|s|confirmad|ok|esta|tudo|correto|certo|isso)\b/.test(s)||/confirmad/.test(s)){r.confirmado='Sim';if(c.length>25)r.obs='Confirmação: '+c}
    else r.obs='Confirmação: '+c}
  if(r.artistas&&NEG.test(semAc(r.artistas)))r.artista='Não';
  return{r,soltas:soltas.join('\n'),modo:at?'numeros':'nada'}}
const pedidoIA=(t,perguntas)=>`Organize a conversa abaixo, entre a Polícia Militar e o organizador de um bloco de carnaval. Responda SOMENTE com um objeto JSON. Use apenas o que o organizador disse, sem inventar. Omita as chaves sem resposta. Todos os valores são textos.
Chaves: confirmado ("Sim", "Sim, com alterações", "Ainda não definido" ou "Não"), motivoNao, funcao, publico, publicoAnt, artista ("Sim" ou "Não", se há artista de fama regional ou nacional), artistas, divulgacao, estrutura, seguranca, problemas, emergencia (quem pode parar o som, nome e celular), pedidos, alinhado ("Sim" só se ele concordou com os procedimentos), especificas, conflito (o que disse sobre o bloco vizinho), obs (mudanças de data, horário ou trajeto).
Perguntas específicas feitas a este bloco: ${String(perguntas||'').replace(/\n/g,' ')}

Conversa:
${t}`;
// IA gratuita do batalhão (a mesma dos outros sites). Nomes, telefones e e-mails viram marcadores antes de sair do aparelho.
const IA_34='https://ia-releases-34bpm.ferramentas34bpm.workers.dev/';
function mascara(t,nomes){const m=[];const poe=(v,tipo)=>{let i=m.findIndex(x=>x[1]===v);if(i<0){m.push([`[${tipo}_${m.length+1}]`,v]);i=m.length-1}return m[i][0]};
  t=t.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g,v=>poe(v,'EMAIL')).replace(/(\+?55\s?)?\(?\d{2}\)?\s?9?\s?\d{4}[-.\s]?\d{4}\b/g,v=>poe(v,'TELEFONE'));
  const ps=[...new Set(nomes.filter(Boolean).flatMap(n=>[n,...n.split(/\s+/).filter(p=>p.length>3)]))].sort((a,b)=>b.length-a.length);
  for(const p of ps)t=t.replace(new RegExp('(?<![\\p{L}])'+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}])','giu'),v=>poe(v,'NOME'));
  return{t,volta:x=>m.reduceRight((s,[k,v])=>s.split(k).join(v),x)}}
async function perguntaIA(t,b,modelo='gemini-flash-latest'){
  const k=mascara(pedidoIA(t,b.perguntas),[b.organizador,b.org2]);
  const r=await fetch(IA_34,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({modelo,contents:[{role:'user',parts:[{text:k.t+'\n\nMantenha os marcadores entre colchetes, como [NOME_1], exatamente como estão.'}]}]})});
  if((r.status===429||r.status>=500)&&modelo!=='gemini-flash-lite-latest')return perguntaIA(t,b,'gemini-flash-lite-latest');
  if(!r.ok)throw Error(r.status===429?'cota':'fora');
  const x=((await r.json()).candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('');if(!x)throw Error('fora');return k.volta(x)}
if(typeof module!=='undefined')module.exports={lerConversa,mascara};
