/* Instalar o site como aplicativo. Não guarda dados dos blocos: sem internet, o painel não abre. */
(function(){
'use strict';
const fora=matchMedia('(display-mode: standalone)').matches||navigator.standalone;if(fora)return;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,cel=ios||/Android/.test(navigator.userAgent),K='carnaval17-instalar';
let ev=null,visto=false;try{visto=!!localStorage.getItem(K)}catch(e){}
const some=()=>{try{localStorage.setItem(K,'1')}catch(e){}document.getElementById('inst')?.remove()};
const passos=()=>ios?['Toque no botão de compartilhar do navegador (quadrado com a seta para cima).','Role a lista e toque em <b>Adicionar à Tela de Início</b>.','Toque em <b>Adicionar</b>.','Abra pelo ícone novo e digite a senha da equipe uma vez.']
  :cel?['Toque nos três pontos do navegador.','Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.','Confirme e abra pelo ícone novo.']
  :['Use o Chrome ou o Edge.','Clique no ícone de instalar, no fim da barra de endereço, ou no menu do navegador em <b>Instalar</b>.'];
async function instalar(){if(ev){const e=ev;ev=null;e.prompt();const r=await e.userChoice;if(r.outcome==='accepted'){some();document.getElementById('inst-r')?.remove()}return}
  const d=document.getElementById('dlg');d.innerHTML='<h3>Instalar como aplicativo</h3><ol>'+passos().map(x=>'<li style="margin:8px 0">'+x+'</li>').join('')+'</ol><p class="peq">O aplicativo precisa de internet, como o site.</p><div class="lin"><button type="button" class="pri" data-x="fechar">Entendi</button></div>';d.showModal()}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e});
addEventListener('appinstalled',()=>{some();document.getElementById('inst-r')?.remove()});
document.addEventListener('DOMContentLoaded',()=>{
  const r=document.createElement('p');r.id='inst-r';r.innerHTML='<button type="button">Instalar como aplicativo</button>';r.firstChild.onclick=instalar;document.querySelector('footer .larg').append(r);
  if(!cel||visto)return;
  const a=document.createElement('div');a.id='inst';a.innerHTML='<span>Deixe este painel como aplicativo no celular.</span><button type="button" class="pri">Instalar</button><button type="button">Agora não</button>';
  const[b,c]=a.querySelectorAll('button');b.onclick=instalar;c.onclick=some;document.getElementById('main').before(a)});
})();
