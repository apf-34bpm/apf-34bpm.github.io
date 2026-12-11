/**
 * Assistente Bizu (34º BPM) – complemento do Google Docs (barra lateral).
 * - Importa os dados do procedimento exportados pelo site ("Copiar dados para o Google Docs").
 * - Insere dados, fundamentos e textos da IA no cursor ou na seleção.
 * - IA 100% gratuita e opcional: "copiar e colar" ou chave gratuita do Gemini DO PRÓPRIO USUÁRIO
 *   (guardada em UserProperties, individual; nunca em ScriptProperties).
 * - Conferência rápida: lacunas "__________", trechos em amarelo, [COMPLETAR], orientações não apagadas.
 */

function onOpen(e) {
  DocumentApp.getUi().createAddonMenu()
    .addItem('Abrir assistente', 'abrirAssistente')
    .addToUi();
}
function onInstall(e) { onOpen(e); }

function abrirAssistente() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar').setTitle('Assistente Bizu');
  DocumentApp.getUi().showSidebar(html);
}

// ------------------------------------------------------------------ dados do APF (por usuário)
function salvarDadosApf(codigo) {
  var json = Utilities.newBlob(Utilities.base64Decode(String(codigo).trim())).getDataAsString('UTF-8');
  var obj = JSON.parse(json);
  if (!obj || obj.app !== 'bizu34') throw new Error('Código inválido. Use o botão "Copiar dados para o Google Docs" do site.');
  PropertiesService.getUserProperties().setProperty('bizu_dados', json);
  return resumoDados();
}
function apagarDadosApf() { PropertiesService.getUserProperties().deleteProperty('bizu_dados'); return null; }
function resumoDados() {
  var j = PropertiesService.getUserProperties().getProperty('bizu_dados');
  return j ? JSON.parse(j) : null;
}

// ------------------------------------------------------------------ chave do Gemini (do próprio usuário)
function salvarChave(chave) {
  var p = PropertiesService.getUserProperties();
  if (chave) p.setProperty('bizu_chave', String(chave).trim()); else p.deleteProperty('bizu_chave');
  return !!chave;
}
function temChave() { return !!PropertiesService.getUserProperties().getProperty('bizu_chave'); }

// ------------------------------------------------------------------ documento
function textoSelecionado() {
  var doc = DocumentApp.getActiveDocument(), sel = doc.getSelection();
  if (sel) {
    return sel.getRangeElements().map(function (r) {
      var el = r.getElement();
      if (el.editAsText) {
        var t = el.editAsText().getText();
        return r.isPartial() ? t.substring(r.getStartOffset(), r.getEndOffsetInclusive() + 1) : t;
      }
      return '';
    }).join('\n');
  }
  var cur = doc.getCursor();
  if (cur) { var par = cur.getElement(); while (par && par.getType() !== DocumentApp.ElementType.PARAGRAPH) par = par.getParent(); return par ? par.asParagraph().getText() : ''; }
  return '';
}
function textoDocumento() { return DocumentApp.getActiveDocument().getBody().getText(); }

function inserirNoCursor(texto) {
  var doc = DocumentApp.getActiveDocument(), cur = doc.getCursor();
  if (cur) { var el = cur.insertText(texto); if (!el) throw new Error('Não foi possível inserir aqui.'); el.setBackgroundColor(null); return 'ok'; }
  var sel = doc.getSelection();
  if (sel) return substituirSelecao(texto);
  throw new Error('Clique no documento para posicionar o cursor.');
}
function substituirSelecao(texto) {
  var doc = DocumentApp.getActiveDocument(), sel = doc.getSelection();
  if (!sel) throw new Error('Selecione o trecho a substituir.');
  var rs = sel.getRangeElements(), primeiro = true;
  for (var i = rs.length - 1; i >= 0; i--) {
    var r = rs[i], el = r.getElement();
    if (!el.editAsText) continue;
    var t = el.editAsText();
    var ini = r.isPartial() ? r.getStartOffset() : 0, fim = r.isPartial() ? r.getEndOffsetInclusive() : t.getText().length - 1;
    if (i === 0) {
      if (fim >= ini) t.deleteText(ini, fim);
      t.insertText(ini, texto); t.setBackgroundColor(ini, ini + texto.length - 1, null);
      primeiro = false;
    } else if (fim >= ini) t.deleteText(ini, fim);
  }
  if (primeiro) throw new Error('Seleção sem texto editável.');
  return 'ok';
}

// ------------------------------------------------------------------ conferência rápida
function conferir() {
  var body = DocumentApp.getActiveDocument().getBody(), achados = [];
  function conta(re, rot) { var n = 0, r = body.findText(re); while (r) { n++; r = body.findText(re, r); } if (n) achados.push(rot + ': ' + n); }
  conta('_{8,}', 'Lacunas "__________" (campos sem dado)');
  conta('\\[COMPLETAR', 'Marcações [COMPLETAR] deixadas pela IA');
  conta('ORIENTAÇÃO DO SISTEMA', 'Orientações do sistema não apagadas');
  conta('__h__min', 'Horários de início/término não preenchidos');
  var amarelos = 0, pars = body.getParagraphs();
  pars.forEach(function (p) {
    var t = p.editAsText(), s = t.getText(), idx = t.getTextAttributeIndices();
    idx.forEach(function (i) { var bg = t.getBackgroundColor(i); if (bg && /^#ffff00$/i.test(bg) && s.length) amarelos++; });
  });
  if (amarelos) achados.push('Trechos em amarelo por redigir: ' + amarelos);
  return achados;
}
function irParaProxima(padrao) {
  var doc = DocumentApp.getActiveDocument(), body = doc.getBody();
  var r = body.findText(padrao || '_{8,}|\\[COMPLETAR|__h__min');
  if (!r) return false;
  var rb = doc.newRange().addElement(r.getElement(), r.getStartOffset(), r.getEndOffsetInclusive()).build();
  doc.setSelection(rb);
  return true;
}

// ------------------------------------------------------------------ IA (Gemini com a chave do próprio usuário)
var SISTEMA = 'Você é assistente de redação de peças de procedimentos administrativos e de Polícia Judiciária Militar da PMMG (NJD do 34º BPM). Escreva em português formal, impessoal, na terceira pessoa, ' +
  'conforme o MAPPA, o CEDM, o CPPM, o CPM, o MAGEF e o Manual de PJM (BEPM 09/2024). NUNCA invente fatos, nomes, horários, números de documentos ou artigos de lei. ' +
  'Use apenas os dados fornecidos; onde faltar informação, escreva [COMPLETAR: descrição]. Responda SOMENTE com o texto final, sem comentários.';

function montarComando(pedido, usarSelecao, anonimizar) {
  var trecho = usarSelecao ? textoSelecionado() : textoDocumento();
  var dados = resumoDados();
  var ctx = dados ? JSON.stringify(dados.contexto || {}, null, 1) : '(sem dados do procedimento importados)';
  var txt = 'PEDIDO: ' + pedido + '\n\nDADOS DO PROCEDIMENTO:\n' + ctx + '\n\nTEXTO ' + (usarSelecao ? 'SELECIONADO' : 'DO DOCUMENTO') + ':\n' + trecho;
  if (anonimizar && dados && dados.anonimizar) {
    dados.anonimizar.forEach(function (p) { txt = txt.split(p[0]).join(p[1]); });
  }
  return { sistema: SISTEMA, usuario: txt };
}
function comandoParaColar(pedido, usarSelecao, anonimizar) {
  var c = montarComando(pedido, usarSelecao, anonimizar);
  return 'INSTRUÇÕES (siga à risca):\n' + c.sistema + '\n\n' + c.usuario;
}
function desanonimizar(texto) {
  var dados = resumoDados();
  if (dados && dados.anonimizar) {
    var vistos = {};
    dados.anonimizar.forEach(function (p) { if (!vistos[p[1]]) { vistos[p[1]] = 1; texto = texto.split(p[1]).join(p[0]); } });
  }
  return texto;
}
function pedirGemini(pedido, usarSelecao, anonimizar, modelo) {
  var chave = PropertiesService.getUserProperties().getProperty('bizu_chave');
  if (!chave) throw new Error('Informe sua chave gratuita do Gemini (Google AI Studio).');
  var c = montarComando(pedido, usarSelecao, anonimizar);
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo || 'gemini-flash-latest') + ':generateContent';
  var r = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': chave },
    payload: JSON.stringify({ systemInstruction: { parts: [{ text: c.sistema }] }, contents: [{ role: 'user', parts: [{ text: c.usuario }] }], generationConfig: { temperature: 0.2 } })
  });
  var code = r.getResponseCode();
  if (code === 429) throw new Error('Limite gratuito do Gemini atingido. Tente mais tarde ou use "Copiar e colar".');
  if (code !== 200) throw new Error('Gemini respondeu ' + code + '.');
  var j = JSON.parse(r.getContentText());
  var t = j.candidates && j.candidates[0] && j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
  return desanonimizar(String(t || '').trim());
}
