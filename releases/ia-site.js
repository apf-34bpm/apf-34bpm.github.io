/* "IA do site" do Gerador de Releases – 34º BPM.
   Os pedidos vão para o intermediário do batalhão no Cloudflare (conta ferramentas34bpm@gmail.com),
   que guarda a chave gratuita do Gemini como segredo e só aceita pedidos vindos de https://apf-34bpm.github.io.
   Código do intermediário: releases/worker-ia-site.js. Nenhuma chave fica neste arquivo.
   Se o intermediário falhar ou a cota do dia acabar, o Gerador usa a IA no aparelho (ou o copiar e colar). */
window.IA_SITE = {
  proxy: 'https://ia-releases-34bpm.ferramentas34bpm.workers.dev/',
  gemini: '',
  modelo: 'gemini-flash-latest'
};
