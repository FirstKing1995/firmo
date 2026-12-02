/*
 * Firmo — configuração.
 * GOOGLE_CLIENT_ID: o ID do app de login da BRASA no Google Cloud (tipo "Aplicativo da Web").
 * Enquanto estiver vazio, o sistema funciona só neste aparelho (e na demonstração).
 */
window.FIRMO_CONFIG = {
  // Projeto Google Cloud "BRASA Firmo" (brasa-firmo), conta dhionematheus. O ID do cliente é público (não é senha).
  GOOGLE_CLIENT_ID: '761056263266-s6e4ec7sgauerp0t42f2l76d3hvf9tkp.apps.googleusercontent.com',
  VERSAO: '0.1.0',
  NOME_PRODUTO: 'Firmo',
  // Intervalo da sincronização automática (ms) quando há conta Google ligada.
  SINC_INTERVALO: 60000
};
