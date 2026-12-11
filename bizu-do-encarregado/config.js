/* Configuração pública do site (sem segredos). */
window.APF_CONFIG = {
  /* Client ID OAuth do Google (gratuito) para "Abrir no Google Docs". Veja o README.
     Sem ele, o site baixa o .docx e mostra como abrir no Google Docs manualmente. */
  GOOGLE_CLIENT_ID: '',
  /* Endereço alternativo para baixar o modelo de voz (transcrição no aparelho). Vazio = Hugging Face. */
  HOST_MODELOS_VOZ: '',
  /* MAPPA anotado: cópia hospedada no próprio site (envie o PDF com este nome para o repositório)
     e, como alternativa, o link do Google Drive. */
  MAPPA_LOCAL: 'mappa-anotado.pdf',
  MAPPA_DRIVE: 'https://drive.google.com/file/d/1jV-mzauHKILhE6qhZGABRL0d2zy2jfnM/view?usp=sharing'
};
