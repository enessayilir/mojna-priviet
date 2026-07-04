const CACHE_NAME = 'ortalama-hesapla-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/src/main.tsx',
  '/src/App.tsx',
  '/src/index.css',
  '/src/types.ts',
  '/public/manifest.json'
];

// Service Worker Kurulumu ve Caching
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Tüm varlıklar önbelleğe alınıyor');
      return cache.addAll(ASSETS_TO_CACHE).catch(err => {
        console.warn('[Service Worker] Bazı varlıklar önbelleğe alınamadı, bu normaldir (geliştirme ortamında dynamic bundler kullanıldığı için):', err);
      });
    })
  );
  self.skipWaiting();
});

// Eski Önbellekleri Temizleme
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Eski önbellek siliniyor:', cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Ağ İsteklerini İzleme ve Önbellekten Sunma (Offline Desteği)
self.addEventListener('fetch', (event) => {
  // Yalnızca GET isteklerini önbelleğe al
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        // Geçerli bir yanıt aldığımızdan emin olalım
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }

        // Dinamik olarak yeni varlıkları önbelleğe ekle (geliştirme aşamasındaki geçici dosyalar hariç)
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          // websocket ve sıcak güncelleme dosyalarını önbelleğe eklemekten kaçın
          if (!event.request.url.includes('ws') && !event.request.url.includes('hot-update')) {
            cache.put(event.request, responseToCache);
          }
        });

        return networkResponse;
      }).catch(() => {
        // Çevrimdışı durumdayken fallback sunabiliriz
        return caches.match('/index.html');
      });
    })
  );
});
