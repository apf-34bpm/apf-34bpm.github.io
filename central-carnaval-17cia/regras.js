// Regras do painel: datas, público, conflitos, risco e textos. Sem dados e sem tela.
const SITS=['Não contatado','Mensagem enviada','Aguardando respostas','Sem resposta','Concluído'];
const STATUS=['APROVADO','EM ANÁLISE','CADASTRADO','CANCELADO'];
const SETORES=['34.17.1 Ouro Preto','34.17.2 Santa Terezinha','34.17.3 São Luiz','34.17.4 Bandeirantes'];
/* um bloco pode passar por dois setores: o segundo vale enquanto ninguém escolher outro na ficha */
const SET2={'bloco-da-juju-pauline':SETORES[3],'deu-samba':SETORES[2]};
const setor2=b=>b?.setor2??SET2[b?.id]??'';
const setores=b=>b?[...new Set([b.setor,setor2(b)].filter(Boolean))]:[];
const codS=b=>setores(b).map(s=>s.slice(0,7)).join(' e ')||'sem setor';
/* registros feitos em campo, do mais novo para o mais antigo */
const TIPOS={publico:'Público estimado',ocorrencia:'Ocorrência',mudanca:'Atraso ou mudança',obs:'Observação'};
const regs=d=>Object.entries(d.reg||{}).filter(([,x])=>x&&x.h).map(([id,x])=>({...x,id})).sort((a,b)=>b.h.localeCompare(a.h)||(b.z||0)-(a.z||0));
const regTx=x=>x.t==='sit'?`Situação${x.st?' '+x.st.toLowerCase():''}: ${[x.pk?'público '+{abaixo:'abaixo do',dentro:'dentro do',acima:'acima do'}[x.pk]+' previsto':'',x.p!=null?nf(x.p)+' pessoas':'',x.rd!=null?`${x.rd} REDS no total`:'',x.ef!=null?`${x.ef} militares`:'',x.pe==='falta'?`precisa de ${x.n||'reforço'}`:x.pe==='sobra'?`pode ceder ${x.n||''}`.trim():''].filter(Boolean).join(', ')}${x.d?'. '+x.d:''}`:`${TIPOS[x.t]||'Registro'}${x.p?': '+nf(x.p)+' pessoas':''}${x.d?': '+x.d:''}`;
const CAMPOS={data:'data',conc:'concentração',ini:'início',enc:'encerramento',disp:'dispersão',publico:'público',trajeto:'trajeto',equip:'equipamentos'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=n=>n==null||n===''||isNaN(n)?'a informar':Number(n).toLocaleString('pt-BR');
const p2=n=>String(n).padStart(2,'0');
const hojeISO=()=>{const d=new Date();return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const agoraISO=()=>{const d=new Date();return `${hojeISO()}T${p2(d.getHours())}:${p2(d.getMinutes())}`};
const br=s=>s?String(s).slice(0,10).split('-').reverse().join('/'):'';
const hora=s=>String(s||'').slice(11,16);
const dObj=s=>new Date(s+'T12:00:00');
const dias=(a,b)=>Math.round((dObj(b)-dObj(a))/864e5);
const semana=s=>dObj(s).toLocaleDateString('pt-BR',{weekday:'long'});
const minu=h=>{const[a,b]=String(h||'').split(':').map(Number);return a*60+(b||0)};
const de=d=>minu(d.conc),ate=d=>{const f=minu(d.disp);return f<=de(d)?f+1440:f};
const hm=m=>`${p2(Math.floor(m/60)%24)}:${p2(m%60)}`;
/* reunião e BOS: valem para o bloco todo, mas um dia pode ter os seus */
const temBos=(b,ds)=>!!b.bos||ds.length>0&&ds.every(d=>d.bos);
const txBos=(b,ds)=>[b.bos,...ds.filter(d=>d.bos).map(d=>`${d.bos} (${br(d.data).slice(0,5)})`)].filter(Boolean).join(', ');
const txReu=(b,ds)=>[br(b.dataReuniao),...ds.filter(d=>d.dataReuniao).map(d=>`${br(d.dataReuniao)} (desfile de ${br(d.data).slice(0,5)})`)].filter(Boolean).join(', ');
/* cada pergunta específica tem a sua resposta, ligada ao texto da pergunta */
const chP=q=>{let h=5381;for(const c of String(q).toLowerCase().replace(/[^\p{L}\p{N}]/gu,''))h=(h*33^c.codePointAt(0))>>>0;return 'e_'+h.toString(36)};
const linhas=t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean);
const vias=d=>new Set(linhas(d.trajeto).map(x=>x.split(',')[0].trim().toUpperCase()));
const bonito=s=>String(s||'').toLowerCase().replace(/(^|[\s(])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|E) /g,x=>x.toLowerCase());
const digitos=t=>String(t||'').replace(/\D/g,'');
const foneRuim=t=>{const d=digitos(t);return !/^\d{2}9\d{8}$/.test(d)?'formato inválido':/9{8}\d$/.test(d)?'número fictício':''};
// Mesmo dia e mesma via: sobreposição, ou menos de 1 hora entre a saída de um e a chegada do outro
function conflitos(ds){
  const r=[];ds=[...ds].filter(d=>d.conc&&d.disp).sort((a,b)=>a.data.localeCompare(b.data)||de(a)-de(b));
  ds.forEach((a,i)=>ds.slice(i+1).forEach(b=>{
    if(a.data!==b.data)return;const v=[...vias(a)].find(x=>vias(b).has(x));if(!v)return;
    const g=de(b)-ate(a);
    if(g<0)r.push({a,b,via:v,sobre:true,i:de(b),f:Math.min(ate(a),ate(b))});
    else if(g<60)r.push({a,b,via:v,sobre:false,i:ate(a),f:de(b)});
  }));return r}
function pico(ds){return ds.reduce((m,x)=>Math.max(m,ds.filter(d=>de(d)<=de(x)&&ate(d)>de(x)).reduce((s,d)=>s+(+d.publico||0),0)),0)}
const PMAX=11;
function risco(d,b,cf){
  if(b?.risco)return{n:b.risco,pq:['definido manualmente']};
  let p=0;const q=[],pub=+d.publico||0;
  const w=pub>=5e4?4:pub>=3e4?3:pub>=15e3?2:pub>=5e3?1:0;if(w){p+=w;q.push(nf(pub)+' pessoas')}
  const c=cf.filter(x=>x.a.id===d.id||x.b.id===d.id);
  if(c.some(x=>x.sobre)){p+=2;q.push('sobreposição')}else if(c.length){p+=1;q.push('sem intervalo com outro bloco')}
  if(b?.artista==='Sim'){p+=2;q.push('artista de notoriedade')}else if(!b?.artista&&/artista|atraç/i.test(`${b?.motivo||''} ${b?.perguntas||''}`)){p+=1;q.push('artista a confirmar')}
  if(/TRIO/i.test(d.equip||'')){p+=1;q.push('trio elétrico')}
  if(ate(d)>=1320){p+=1;q.push('dispersão às 22h ou depois')}
  if(d.status!=='APROVADO'){p+=1;q.push('desfile não aprovado')}
  return{n:p>=5?'Alto':p>=3?'Médio':'Baixo',pq:q,p}}
const mudou=d=>!d.cadastro?[]:Object.keys(CAMPOS).filter(k=>String(d[k]??'')!==String(d.cadastro[k]??''));
const val=(k,v)=>k==='data'?br(v):k==='publico'?nf(v):k==='trajeto'?linhas(v).join(' → '):v||'não informado';
const pontas=d=>{const l=linhas(d.trajeto);return[l[0]||'local a informar',l[l.length-1]||'local a informar']};
const resumoDesf=d=>{const[a,b]=pontas(d);return `${br(d.data)}: concentração ${d.conc}, início ${d.ini}, encerramento ${d.enc}, dispersão ${d.disp}. Público: ${nf(d.publico)}. Trajeto: de ${a} até ${b}`};
const FALTA={FUNCAO:'função no bloco',SEGURANCA:'segurança, brigadistas e ambulância',EMERGENCIA:'nome e celular',PROBLEMAS:'problemas anteriores',MILITAR:'posto/graduação e nome',DATA_REUNIAO:'data da reunião',HORA_REUNIAO:'hora',ORG2:'2º contato',CEL2:'celular',RESULTADO_2:'resultado'};
const troca=(t,m)=>String(t||'').replace(/\[([A-Z0-9_]+)\]/g,(x,k)=>k in m?(m[k]||`[PREENCHER: ${FALTA[k]||k.toLowerCase().replace(/_/g,' ')}]`):x);
function mensagem(n,b,ds,cfg,eu){
  return troca(cfg['m'+n],{NOME:bonito(String(b.organizador||'').split(' ')[0]),BLOCO:b.nome,MILITAR:eu,DESFILES:ds.map(resumoDesf).join('\n'),PERGUNTAS:b.perguntas})}
function textoBOS(b,ds,cfg,cf,eu){
  const r=b.resp||{},m={DATA_REUNIAO:br(b.dataReuniao),HORA_REUNIAO:hora(b.dataReuniao),MILITAR:b.responsavel||eu,MEIO:b.meio,ORGANIZADOR:r.nome||b.organizador,FUNCAO:r.funcao,CELULAR:b.celular,BLOCO:b.nome.replace(/^BLOCO /,''),
    DESFILES:ds.map(d=>{const[x,y]=pontas(d);return `O desfile está previsto para o dia ${br(d.data)}, com concentração às ${d.conc}, início às ${d.ini}, encerramento às ${d.enc} e dispersão às ${d.disp}, no trajeto de ${x} até ${y}.`}).join(' '),
    PUBLICO:r.publico,ARTISTAS:r.artistas,ESTRUTURA:r.estrutura,SEGURANCA:r.seguranca,PROBLEMAS:r.problemas,EMERGENCIA:r.emergencia,PEDIDOS:r.pedidos,
    DATA_CONTATO:br(b.dataContato),HORA_CONTATO:hora(b.dataContato),AGORA:`${br(hojeISO())}, às ${agoraISO().slice(11)}`,ORG2:b.org2,CEL2:b.cel2,RESULTADO_2:r.resultado2};
  if(b.situacao==='Sem resposta')return troca(cfg.hsem,m);
  const alt=ds.flatMap(d=>mudou(d).map(k=>`${CAMPOS[k]}${ds.length>1?` do desfile de ${br(d.cadastro.data)}`:''}, de ${val(k,d.cadastro[k])} para ${val(k,d[k])}`));
  const t=[troca(cfg.h,m)];
  if(alt.length)t.push(troca(cfg.cmuda,{ALTERACOES:alt.join('; ')}));else if(r.confirmado==='Sim')t.push(cfg.cigual);
  if(r.confirmado==='Não'||r.confirmado==='Ainda não definido')t.push(`O organizador informou que o desfile ${r.confirmado==='Não'?'não ocorrerá':'ainda não está confirmado'}, pelo seguinte motivo: ${r.motivoNao||'[PREENCHER: motivo]'}.`);
  if(r.conflito)cf.forEach(c=>{const o=c.a.bloco===b.id?c.b:c.a;t.push(`Foi abordada a proximidade de local e horário com o bloco ${o.nome}, em ${br(c.a.data)}, ${c.sobre?`das ${hm(c.i)} às ${hm(c.f)}`:`às ${hm(c.i)}`}, na ${bonito(c.via)}. O organizador informou que ${r.conflito}.`)});
  if(r.alinhado==='Sim'&&cfg.calinhado)t.push(cfg.calinhado);
  if(r.belotur==='Sim'||r.belotur==='Não')t.push(`O organizador informou que a mudança ${r.belotur==='Sim'?'já':'ainda não'} foi comunicada à Belotur.`);
  const esp=linhas(b.perguntas).filter(q=>r[chP(q)]).map(q=>`${q} Resposta: ${r[chP(q)].replace(/[.\s]+$/,'')}.`);
  if(esp.length)t.push('Sobre as questões específicas do bloco: '+esp.join(' '));
  if(r.especificas)t.push(`${esp.length?'Informou também':'Sobre as questões específicas do bloco, informou'}: `+r.especificas);
  if(r.pedidos&&!/^(não|nao|nenhum|sem |nada)/i.test(r.pedidos))t.push(troca(cfg.cpedido,m));
  return t.join('\n\n').replace(/([^.])\.\.(?!\.)/g,'$1.')}
// Blocos que dividem algum celular de organizador ou 2º contato
const fones=b=>[b.celular,b.cel2].map(digitos).filter(x=>x.length>=10&&!/9{8}\d$/.test(x));
const mesmoContato=(b,bs)=>bs.filter(x=>x.id!==b.id&&fones(x).some(f=>fones(b).includes(f)));
// O que falta corrigir ou confirmar no cadastro de um bloco
function pendencias(b,ds){const p=[],r1=foneRuim(b.celular),r2=b.cel2?foneRuim(b.cel2):'';
  if(r1)p.push('celular do organizador: '+r1);if(r2)p.push('celular do 2º contato: '+r2);
  if(!ds.length)p.push('sem desfile cadastrado');ds.forEach(d=>{if(d.status!=='APROVADO')p.push(`desfile de ${br(d.data).slice(0,5)} ${d.status==='CADASTRADO'?'com cadastro provisório':'em análise'}`);if(!d.publico)p.push('sem público previsto');if(!linhas(d.trajeto).length)p.push('sem trajeto')});
  if(b.resp?.belotur==='Não')p.push('mudança não comunicada à Belotur');
  if(b.situacao==='Concluído'){if(!b.dataReuniao&&!ds.every(d=>d.dataReuniao))p.push('sem data da reunião');if(!b.resp?.emergencia)p.push('sem contato para parar o som');if(b.resp?.alinhado!=='Sim')p.push('procedimentos não alinhados')}
  return[...new Set(p)]}
if(typeof module!=='undefined')module.exports={conflitos,pico,risco,textoBOS,mensagem,foneRuim,mudou};
