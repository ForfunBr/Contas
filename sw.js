// Service worker do app Contas da casa.
// Troque o número da versão abaixo quando quiser forçar a limpeza do cache.
const CACHE = 'contas-casa-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // A planilha sempre vem da rede (nunca de cache), para refletir o que está no GitHub.
  if (url.pathname.endsWith('/contas.xlsx')) return;

  // Página: tenta a rede primeiro (pega atualizações) e cai para o cache se estiver offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Bibliotecas, fontes e ícones: usa o cache e atualiza em segundo plano.
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req)
        .then(res => {
          if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
