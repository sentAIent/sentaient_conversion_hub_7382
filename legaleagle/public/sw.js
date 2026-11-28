// LegalEagle PWA Service Worker
const CACHE_NAME = 'legaleagle-v1.0.0';
const STATIC_ASSETS = [
    '/legaleagle/',
    '/legaleagle/index.html',
    '/legaleagle/legal_eagle_logo.png',
    '/legaleagle/manifest.webmanifest'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS).catch(() => {});
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    // Only handle GET requests
    if (event.request.method !== 'GET') return;

    // Do not cache analytics or Supabase auth/API calls
    const url = new URL(event.request.url);
    if (url.pathname.includes('/api/') || url.hostname.includes('supabase.co') || url.hostname.includes('google')) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                // Fetch fresh in background
                fetch(event.request).then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
                    }
                }).catch(() => {});
                return cachedResponse;
            }

            return fetch(event.request).catch(() => {
                // Return offline fallback if navigating to HTML
                if (event.request.headers.get('accept')?.includes('text/html')) {
                    return caches.match('/legaleagle/index.html');
                }
            });
        })
    );
});
