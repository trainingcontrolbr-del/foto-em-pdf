// Service worker: guarda o app no aparelho para funcionar sem internet.
// Ao publicar uma versão nova do app, troque o número em CACHE (v1 -> v2).
const CACHE = 'fotoempdf-v8';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
// Conversores de PDF, Word, planilhas e páginas: guardados também, para funcionar sem internet.
// Se algum falhar, o app instala mesmo assim (as fontes e cmaps do PDF.js são guardados quando usados).
const LIBS = ['lib/html2canvas.min.js', 'lib/jszip.min.js', 'lib/docx-preview.js', 'lib/mammoth.browser.min.js', 'lib/xlsx.full.min.js', 'lib/pdfjs/pdf.min.mjs', 'lib/pdfjs/pdf.worker.min.mjs'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => c.addAll(LIBS).catch(() => {}))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const same = url.origin === location.origin;
  const page = e.request.mode === 'navigate' || (same && /(\/|index\.html|sw\.js|manifest\.json)$/.test(url.pathname));
  const save = res => { if (res.ok && same) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; };
  // A página busca primeiro na internet: a versão nova aparece na hora. Sem internet, usa a guardada.
  if (page) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(save).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(save).catch(() => caches.match('index.html')))
  );
});
