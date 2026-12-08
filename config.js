/* Configuração pública do site (sem segredos). */
window.APF_CONFIG = {
  /* Client ID OAuth do Google (gratuito) para "Abrir no Google Docs". Veja o README.
     Sem ele, o site baixa o .docx e mostra como abrir no Google Docs manualmente. */
  GOOGLE_CLIENT_ID: '',
  /* Endereço alternativo para baixar o modelo de voz (transcrição no aparelho). Vazio = Hugging Face.
     Ex.: '/modelos-voz/' para hospedar os arquivos do modelo no próprio site. */
  HOST_MODELOS_VOZ: ''
};
