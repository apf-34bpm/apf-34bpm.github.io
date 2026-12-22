# BIZU DO ENCARREGADO - 34º BPM

Assistente do encarregado de **procedimentos administrativos e de Polícia Judiciária Militar** da PMMG. O militar escolhe o procedimento e o site conduz do recebimento à remessa: roteiro, prazos, conferência e **todas as peças preenchidas** sobre a folha-modelo do 34º BPM, com pré-visualização editável, Word/Google Docs e **assistente de IA gratuito e opcional**.

Desenvolvido por **Arêdes, Asp 26**. Conteúdo de orientação e modelos de referência: [Bizu do Encarregado](https://www.bizudoencarregado.com.br/in%C3%ADcio). Base de código: Sistema APF – 34º BPM.

> Ferramenta de apoio. **Não substitui** o MAPPA, o CEDM, o CPPM, o MAGEF nem os manuais oficiais. Valide sempre com o NJD da Unidade.

## Procedimentos (todos com roteiro e peças)

| Grupo | Procedimentos |
|---|---|
| Disciplinar | SAD, PCD, PAD (CPAD), PADS, PAE, CEDMU |
| Apuração preliminar | LI, RIP |
| Viaturas | PAV Frota Locada, PAV Frota Orgânica, Relatório de Acidente com Viatura |
| Ouvidoria | Reclamação de Atuação Policial |
| Polícia Judiciária Militar | IPM, IPD, IT, APF (cópia do Sistema APF em `apf/`) |
| Saúde e pessoal | AO, PPA, SINSO, PAB |
| Administrativo | PAC, PRU, PAP, PACE |

PADS, PAE, IT, PPA, PAB, PAC, PRU, PAP e PACE ainda não têm guia publicado no Bizu do Encarregado: o roteiro e as peças foram elaborados a partir da legislação e dos Modelos Referenciais do MAPPA, e o site exibe aviso para validação com o NJD.

## Funções

- **❓ Dúvidas do Encarregado** (`#duvidas`): base pesquisável de perguntas e respostas do NJD, por procedimento, com a base legal, e IA que responde usando essa base

- Escolha do procedimento → abas **Dados · Roteiro e peças · Prazos · Conferência**
- Peças por pessoa (uma notificação/termo por testemunha, sindicado, entrevistado…)
- Pré-visualização fiel, edição direta, desfazer, restaurar, Word, Google Docs, .zip, PDF único para o SICOR, roteiro para impressão
- IA na peça (comparativo antes/depois) e **Assistente IA** em todas as telas, com anonimização
- Prazos em dias corridos e úteis (prorrogação, sobrestamento, vários acusados, preso), alertas e linha do tempo
- Validador e barema por procedimento; banco de fundamentos; importação do REDS; oitivas em áudio com transcrição; ditado; QR com PIN para passar a outro militar
- **MAPPA anotado** para baixar; PWA offline; privacidade (Sessão protegida por padrão)

## Privacidade e custo zero

Sem servidor e sem banco de dados: nada é enviado ao site. Sessão protegida (padrão) apaga tudo ao fechar a aba; uso pessoal mantém no aparelho por até 72h sem uso. A IA é de cada usuário (copiar e colar, chave gratuita do Gemini ou IA do navegador) e só funciona quando ligada.

## MAPPA anotado

Envie o PDF para a raiz do repositório com o nome **`mappa-anotado.pdf`** (*Add file › Upload files*). O botão 📘 passa a baixar essa cópia. Sem ela, o botão usa o link do Google Drive definido em `config.js` (`MAPPA_DRIVE`).

## Incluir ou alterar um procedimento

Cada procedimento é um arquivo em `procedimentos/`. Os modelos usam uma notação simples:

| Linha | Resultado |
|---|---|
| `# TEXTO` | título centralizado em negrito |
| `> texto` | parágrafo justificado com recuo |
| `| texto` / `< texto` / `-> texto` / `= texto` | justificado sem recuo / à esquerda / à direita / centralizado |
| `@ NOME | FUNÇÃO` | bloco de assinatura |
| `[[testemunhas_lista]] … [[/testemunhas_lista]]` | repete para cada pessoa (campos `{i_…}`) |
| `**negrito**`, `==trecho a redigir==`, `{campo}`, `{#campo}…{/campo}` | formatação, lacuna em amarelo, dado, condicional |

Peças com `por: 'testemunhas'` saem uma por pessoa (campos `{p_…}`). Depois de editar, aumente a versão do cache em `sw.js`.

## Publicar no GitHub Pages

*Settings › Pages › Deploy from a branch › main / (root)*. Google Docs automático: veja a seção correspondente do README do Sistema APF (mesmo passo a passo; o complemento aqui se chama **Assistente Bizu**).


## Dezembro/2026 – revisão dos procedimentos
- `procedimentos/fase3.js`: IPD, IT, PAB, PAC, PRU, PPA, PAP e PACE com rito, prazos e peças próprios.
- `procedimentos/complementos.js`: `A.acrescentar(id, {...})` soma peças, passos, campos e prazos a um procedimento já registrado (TAD, hora certa, edital, precatória, videoconferência, PAE, PADS, SINSO etc.).
- `folhear.js`: Folheie os autos (caso fictício montado com as peças do site), relatórios por tipo de fato e conferência de hash.
- `recursos.js`: dias úteis descontam feriados nacionais e os locais de "Sua Unidade"; `marco: true` marca datas da contagem que não "vencem" (IPD).
- A redação das peças é própria. A ordem dos atos foi conferida com o site Bizu do Encarregado (bizudoencarregado.com.br). A TAD (Lei nº 25.984/2026) deve ser conferida com o texto oficial.
- Ao alterar arquivos, suba a versão do cache em `sw.js`.
