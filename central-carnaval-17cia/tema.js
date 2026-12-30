// Aplica o tema antes de desenhar a página
try{document.documentElement.dataset.theme=localStorage.getItem('carnaval17-tema')||'dark'}catch(e){}
document.addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('tema'),t=()=>document.documentElement.dataset.theme,n=()=>b.textContent=t()==='dark'?'Tema claro':'Tema escuro';n();b.onclick=()=>{const x=t()==='dark'?'light':'dark';document.documentElement.dataset.theme=x;try{localStorage.setItem('carnaval17-tema',x)}catch(e){}n()}});
