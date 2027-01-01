// Sphinx Tactical OSINT Hub - Autonomous Grid-Down Service Worker
// Version: sphinx-grid-down-v5

const CACHE_NAME = 'sphinx-grid-down-v5';
const TILE_CACHE_NAME = 'sphinx-offline-tiles-v1';
const PACK_CACHE_NAME = 'sphinx-offline-packs-v1';
const PRESERVED_CACHES = new Set([CACHE_NAME, TILE_CACHE_NAME, PACK_CACHE_NAME]);

const BASELINE_DATASETS = [
  'watchtower_baseline.json',
  'cell_towers.geojson',
  'civil_preparedness_catalog.json',
  'critical_infrastructure_global.geojson',
  'public_lands_global.geojson',
  'submarine_cables.geojson',
  'landing_points.geojson',
  'data_centers_global.geojson',
  'boundaries_countries.geojson',
  'boundaries_states.geojson',
  'toxic_sites_global.geojson',
  'wildfires.geojson',
  'road_closures.geojson',
  'lightning.geojson',
  'snowboard_resorts_global.geojson',
  'resorts/bundled_pistes_lifts.geojson',
  'resorts/mt_baldy_pistes_lifts.geojson',
  'evacuation_centers.geojson',
  'noaa-weather-modification.json',
  'tactical_presets.json'
];

const PRECACHE_URLS = [
  '/sphinx/',
  '/sphinx/index.html',
  '/sphinx/manifest.json',
  '/sphinx/tribal-sun-cursor.png',
  '/sphinx/maplibre-gl-shared.mjs',
  '/sphinx/maplibre-gl-worker.mjs'
];

// Add both /data/ and /sphinx/data/ variants for all datasets
BASELINE_DATASETS.forEach(file => {
  PRECACHE_URLS.push('/data/' + file);
  PRECACHE_URLS.push('/sphinx/data/' + file);
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[Sphinx SW] Pre-caching core shell and baseline datasets...');
      // Use Promise.allSettled so missing optional files don't fail installation
      const results = await Promise.allSettled(
        PRECACHE_URLS.map(url =>
          fetch(url)
            .then(res => {
              if (res.ok) return cache.put(url, res);
              console.warn('[Sphinx SW] Precache 404 (skipping):', url);
            })
            .catch(err => console.warn('[Sphinx SW] Precache fetch error:', url, err.message))
        )
      );
      return results;
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => {
          if (!PRESERVED_CACHES.has(k) && k.startsWith('sphinx-grid-down-')) {
            console.log('[Sphinx SW] Evicting deprecated cache:', k);
            return caches.delete(k);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/')) return;
  if (url.hostname.includes('rainviewer.com')) return;

  // 1. Baseline GeoJSON / JSON data: Cache-first with network fallback
  if (url.pathname.includes('/data/') || url.pathname.endsWith('.geojson') || url.pathname.endsWith('.json')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req, { ignoreSearch: true });
        if (cached) return cached;

        // Try alternative prefix (/sphinx/data vs /data)
        const altPath = url.pathname.startsWith('/sphinx/data/')
          ? url.pathname.replace('/sphinx/data/', '/data/')
          : '/sphinx' + url.pathname;
        const altCached = await cache.match(altPath, { ignoreSearch: true });
        if (altCached) return altCached;

        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            cache.put(req, fresh.clone());
          }
          return fresh;
        } catch (e) {
          return new Response(JSON.stringify({ type: 'FeatureCollection', features: [] }), {
            headers: { 'Content-Type': 'application/geo+json' }
          });
        }
      })
    );
    return;
  }

  // 2. MapLibre font glyphs & map tiles: Cache-first (shared with OfflineMapPackEngine)
  if (
    url.hostname.includes('basemaps.cartocdn.com') ||
    url.hostname.includes('tile.openstreetmap.org') ||
    url.hostname.includes('tile.opentopomap.org') ||
    url.hostname.includes('server.arcgisonline.com') ||
    url.hostname.includes('demotiles.maplibre.org') ||
    url.pathname.includes('/font/')
  ) {
    event.respondWith(
      (async () => {
        const tileCache = await caches.open(TILE_CACHE_NAME);
        const tileHit = await tileCache.match(req);
        if (tileHit) return tileHit;

        const coreCache = await caches.open(CACHE_NAME);
        const coreHit = await coreCache.match(req);
        if (coreHit) return coreHit;

        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            tileCache.put(req, fresh.clone());
          }
          return fresh;
        } catch {
          return new Response('', { status: 404 });
        }
      })()
    );
    return;
  }

  // 3. Static assets (_next/static, images, mjs workers): Network-First with cache fallback
  if (url.pathname.includes('/_next/static/') || url.pathname.endsWith('.mjs') || url.pathname.endsWith('.png') || url.pathname.endsWith('.svg')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            cache.put(req, fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await cache.match(req);
          if (cached) return cached;
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  // 4. Default: Network first with offline fallback to cached HTML
  event.respondWith(
    fetch(req).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      const matched = await cache.match(req, { ignoreSearch: true });
      if (matched) return matched;
      return cache.match('/sphinx/index.html') || cache.match('/index.html');
    })
  );
});

// Push Notifications for SPHINX Tactical Alerts
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'SPHINX Tactical Alert', body: event.data ? event.data.text() : 'New tactical advisory.' };
  }

  const title = payload.title || 'SPHINX Tactical Alert';
  const severity = payload.severity || 'medium';
  const vibrate = severity === 'critical' ? [300, 100, 300, 100, 400] : [200, 100, 200];

  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || payload.description || 'Perimeter advisory triggered.',
      icon: '/sphinx/icon-192.png',
      badge: '/sphinx/icon-192.png',
      tag: payload.tag || payload.alertId || 'sphinx-alert',
      requireInteraction: severity === 'critical',
      vibrate,
      data: {
        alertId: payload.alertId || null,
        coords: payload.coords || payload.targetCoords || null,
        url: payload.url || '/sphinx/'
      }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const coords = data.coords;
  const targetUrl =
    coords && typeof coords.lat === 'number' && typeof coords.lng === 'number'
      ? `/sphinx/?alert_lat=${encodeURIComponent(coords.lat)}&alert_lon=${encodeURIComponent(coords.lng)}`
      : data.url || '/sphinx/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'SPHINX_ALERT_FOCUS',
            coords,
            alertId: data.alertId || null
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
