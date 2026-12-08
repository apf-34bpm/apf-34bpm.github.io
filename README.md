# SISTEMA APF - 34º BPM

Assistente do escrivão de **Auto de Prisão em Flagrante (APF)** da PMMG: roteiro, prazos, conferência final e **todas as peças dos fluxos RATIFICADOR e NÃO RATIFICADOR**, redigidas sobre a folha-modelo oficial com cabeçalho. Tem pré-visualização com edição direta, assistente de IA **gratuito e opcional**, gravação e transcrição das oitivas, e abertura no Word ou no Google Docs.

Desenvolvido por **Arêdes, Asp 26**. Inspirado no [Sistema APF – PMMG](https://github.com/apf-pmmg/Sistema-APF-PMMG), de onde vieram o conteúdo de orientação do roteiro e os modelos das peças do ratificador, do IPM e das peças eventuais.

> Ferramenta de apoio. **Não substitui** o CPPM, a ICC 02/2014 nem o Manual de PJM (BEPM nº 09/2024). Valide sempre com o NJD da Unidade.

---

## O que o site faz

| Área | Funções |
|---|---|
| Tipo de APF | Não ratificador / ratificador, troca a qualquer momento sem perder dados |
| Unidade | 34º BPM pré-cadastrado (endereço completo); comandante sempre preenchido pelo usuário; "Outra unidade" |
| Dados do APF | Portaria, REDS, datas e horários (inclusive das oitivas), presidente, escrivão, condutor, vários conduzidos, ofendido, várias testemunhas, fato, tipificação, AJME |
| Roteiro | Fases e passos com quem faz, base legal, "evite estes erros", progresso, "pronta e assinada" |
| Peças | 29 modelos sobre a folha-modelo; download preenchido ou em branco; .zip do fluxo; PDF único (P/B) para o SICOR |
| Pré-visualização | Folha A4 fiel ao .docx, edição direta, desfazer, restaurar do modelo, abrir no Word ou no Google Docs |
| IA (opcional) | Copiar e colar (grátis, sem chave), chave gratuita do Gemini do próprio usuário, ou IA do próprio navegador; comparativo antes/depois; anonimização |
| Oitivas em áudio | Gravar pelo site, enviar áudio pronto, transcrever (no aparelho, Gemini ou copiar e colar) e inserir direto no termo da pessoa |
| Ditado | Microfone com reconhecimento de voz do navegador |
| REDS | Importa PDF ou texto do REDS por regras locais (nada é enviado) |
| Prazos | Contagem regressiva a partir da voz de prisão, alertas no celular (sem nomes) e linha do tempo |
| Conferência | Validador automático (erros e pontos de atenção) + barema |
| Fundamentos | Banco pesquisável de redações de apoio (CPM, CPPM, SV 11) |
| Plantão | Passa o APF para outro aparelho por QR code criptografado com PIN, sem internet |
| Google Docs | Complemento "Assistente APF" com barra lateral (arquivos `Code.gs`, `Sidebar.html` e `addon-appsscript.json`) |
| Offline | PWA: depois do 1º acesso funciona sem internet (exceto IA automática e Google) |

## Privacidade (site público)

- **Não há servidor nem banco de dados.** Nada do APF é enviado ao site.
- **Sessão protegida (padrão):** os dados do APF ficam só na aba e **somem ao fechar**. Ideal para computador compartilhado.
- **Uso pessoal (opcional):** mantém os dados no aparelho; são apagados após **72h sem uso**.
- Só os dados da **Unidade** (não sigilosos) e as preferências ficam salvos permanentemente.
- **Áudios das oitivas:** ficam só na memória da aba; baixe-os se forem para os autos.
- **Google Drive:** arquivos vão só para o Drive do próprio usuário, em pasta privada (escopo `drive.file`).
- **IA:** só quando o usuário liga e pede. Com anonimização (padrão), nomes, números de polícia, REDS, CPF e RG são trocados por marcadores antes do envio.
- O cache do aplicativo (service worker) guarda só os arquivos do site, nunca peças ou dados.

## Custo zero

Nenhuma chave de API do dono do site, nenhum servidor, nenhum custo recorrente. A IA é de cada usuário:
1. **Copiar e colar:** o site monta o comando; o usuário cola no Gemini, ChatGPT ou Claude gratuitos e traz a resposta.
2. **Minha chave gratuita do Gemini:** o usuário cria a chave em <https://aistudio.google.com/apikey> e cola em ⚙️ Configurações. O plano gratuito tem limite baixo de pedidos por minuto e por dia; algumas contas novas pedem um meio de pagamento cadastrado para ativar o plano gratuito.
3. **IA do navegador (experimental):** Prompt API do Chrome de computador. Ainda não suporta oficialmente o português.

**Transcrição no aparelho:** usa o Whisper (transformers.js) dentro do navegador. O 1º uso baixa o modelo de voz do Hugging Face (~80 MB no "Básico"); depois fica em cache e funciona sem internet. O áudio não sai do aparelho.

---

## Publicar no GitHub Pages (grátis)

1. Crie uma conta no GitHub e um repositório (ex.: `sistema-apf-34bpm`).
2. Envie **todo o conteúdo desta pasta** para o repositório (botão *Add file › Upload files*).
3. Em *Settings › Pages*, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.
4. Em 1–2 minutos o site estará em `https://SEU-USUARIO.github.io/sistema-apf-34bpm/`.

## Ativar "Abrir no Google Docs" automático (opcional, grátis)

Sem esta etapa, o botão baixa o .docx e mostra como abri-lo no Google Docs em 30 segundos.

1. Acesse <https://console.cloud.google.com/>, crie um projeto (ex.: "Sistema APF").
2. *APIs e serviços › Biblioteca* › ative a **Google Drive API**.
3. *Tela de consentimento OAuth*: tipo **Externo**, preencha nome e e-mail; escopo `.../auth/drive.file`.
4. *Credenciais › Criar credenciais › ID do cliente OAuth* › tipo **Aplicativo da Web**; em *Origens JavaScript autorizadas* coloque `https://SEU-USUARIO.github.io`.
5. Copie o *Client ID* e cole em `config.js` (`GOOGLE_CLIENT_ID`).
6. Enquanto o app estiver "em teste", só os e-mails cadastrados como testadores conseguem entrar. Para liberar a todos, publique o app na tela de consentimento (o Google pode pedir verificação da marca).

## Instalar o complemento do Google Docs (Assistente APF)

**Para testar (você e quem você autorizar):**
1. Abra um Google Doc › *Extensões › Apps Script*.
2. Crie os arquivos `Code.gs`, `Sidebar.html` e, em *Configurações do projeto*, marque "Mostrar arquivo de manifesto" e cole o conteúdo de `addon-appsscript.json`.
3. Salve, recarregue o documento: aparece *Extensões › Assistente APF › Abrir assistente*.
4. Para usar em qualquer documento: *Implantar › Testar implantações › Complemento do editor › Docs*.

**Para todos:** publique no Google Workspace Marketplace (passa por análise do Google).

**Uso:** no site, clique em **"Copiar dados para o Google Docs"**; na barra lateral, aba *Dados*, cole o código. Depois use as abas *IA*, *§ Fundamentos* e *Conferir*.

## Cadastrar outra Unidade

Edite `unidades.js` e copie um bloco. `cab_comando` é a 2ª linha do cabeçalho. O nome da Unidade e o Comando são convertidos por extenso automaticamente (34º → TRIGÉSIMO QUARTO).

## Atualizar os modelos das peças

Os textos ficam em `assets/modelos-docx/*.docx` com marcações `{campo}` e blocos `{#lista}…{/lista}`. Depois de editar, rode:

```
pip install python-docx
python3 ferramentas/importar_modelos.py assets/modelos-docx assets/MODELO_DE_FOLHA.docx
```

Isso regenera `modelos.js` e `folha.js`. Para testar a geração de todas as peças: `npm i pizzip` e `node testes/gerar.test.js`.

## Hospedar o modelo de voz no próprio site (opcional)

Se o Hugging Face for bloqueado na rede da Unidade, baixe os arquivos de `onnx-community/whisper-base` e publique-os numa pasta do site, por exemplo `/modelos-voz/onnx-community/whisper-base/...`. Depois indique o endereço em `config.js` (`HOST_MODELOS_VOZ`).

---

## Suposições registradas

- O cabeçalho aparece **na 1ª página de cada peça** (tabela no início do corpo, como na folha-modelo). A 4ª coluna "fantasma" da tabela, que ultrapassava a margem, foi removida.
- O escudo das **peças** é o da folha-modelo (escudo PMMG). O **brasão do 34º BPM** é usado no site (topo, ícone e impressão do roteiro).
- Telefones de remessa à AJME vieram do site de referência: **confirme se continuam atualizados**.
- O banco de fundamentos traz **redações de apoio**, não transcrições oficiais da lei.

## Ideias futuras (não implementadas)

- Gerar automaticamente um ofício ao IML **por periciado**.
- Numeração automática das folhas nas certidões e juntadas.
- Tutorial de primeiro uso e modo treinamento com caso fictício.
- Editor de modelos pela própria Unidade e painel de conferência do NJD.
