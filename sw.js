/*
 * Firmo — service worker: guarda o app para abrir sem internet.
 * Os dados não passam por aqui (ficam no IndexedDB do aparelho e na planilha do Google).
 * Ao publicar uma versão nova, aumente o número em VERSAO.
 */
const VERSAO = 'firmo-v2';
const ARQUIVOS = [
  './', 'index.html', 'privacidade.html', 'manifest.webmanifest', 'css/app.css', 'assets/icone.svg',
  'js/config.js', 'js/util.js', 'js/icones.js', 'js/db.js', 'js/regras.js', 'js/pdf.js', 'js/sinc.js',
  'js/demo.js', 'js/telas-base.js', 'js/telas-docs.js', 'js/telas-cadastros.js', 'js/app.js'
];
const EXTERNOS = ['https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then(async (c) => {
    await c.addAll(ARQUIVOS);
    for (const u of EXTERNOS) { try { await c.add(new Request(u, { mode: 'cors' })); } catch (err) { /* tenta de novo depois */ } }
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('firmo-') && k !== VERSAO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const proprio = url.origin === location.origin;
  const externoGuardado = EXTERNOS.includes(req.url) || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com';
  if (!proprio && !externoGuardado) return; // Google APIs e login sempre pela rede
  // rede primeiro (para receber atualizações), cópia guardada se estiver sem internet
  e.respondWith(fetch(req).then((resp) => {
    if (resp.ok || resp.type === 'opaque') { const copia = resp.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
    return resp;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('./') : undefined))));
});
