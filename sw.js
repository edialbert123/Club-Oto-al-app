const CACHE_NAME = 'club-otonal-v10';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './multimedia/imagenes/banner.jpeg',
  './multimedia/imagenes/Icono.jpeg',
  './textos/proxima_actividad.html',
  './textos/colaborar.html',
  './textos/contacto.html',
  './textos/donativos.html',
  './textos/aliento.txt',
  './multimedia/documentos/Proyecto_APP.html',
  './multimedia/documentos/guia_dones.html',
  './multimedia/documentos/Conócete.pdf'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.all(
        urlsToCache.map(url => cache.add(url).catch(() => null))
      );
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin || url.pathname.includes('OneSignal')) {
    return;
  }

  // 1. NETWORK FIRST para index.html y toda la carpeta /textos/
  if (
    event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('index.html') ||
    url.pathname.includes('/textos/')
  ) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }) // Ignora la caché HTTP del navegador
        .then(networkResponse => {
          if (networkResponse && networkResponse.status === 200) {
            const copia = networkResponse.clone();
            // Guarda la versión nueva en caché por si luego se quedan sin internet
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copia));
          }
          return networkResponse;
        })
        .catch(() => {
          // Si no hay conexión, devuelve lo último guardado
          return caches.match(event.request, { ignoreSearch: true });
        })
    );
    return;
  }

  // 2. CACHE FIRST para imágenes y PDFs pesados (ahorra datos y carga rápido)
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      return cachedResponse || fetch(event.request);
    })
  );
});
