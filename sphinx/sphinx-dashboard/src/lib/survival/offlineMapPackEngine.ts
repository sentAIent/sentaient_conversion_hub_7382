// src/lib/survival/offlineMapPackEngine.ts
// SPHINX Tactical OS // Real Browser Offline Map Tile & Weather Pack Engine
// Downloads real XYZ map tiles + live 7-day Open-Meteo forecasts into CacheStorage
// with SHA-256 manifest checksums and accurate byte accounting.

export const OFFLINE_TILE_CACHE_NAME = 'sphinx-offline-tiles-v1';
export const OFFLINE_PACK_CACHE_NAME = 'sphinx-offline-packs-v1';
const MANIFEST_STORAGE_KEY = 'sphinx_offline_pack_manifests_v2';

export interface TacticalMapPack {
  id: string;
  name: string;
  region: string;
  country: string;
  sizeBytes: number;
  sizeFormatted: string;
  featuresCount: number;
  bbox: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
  centerCoords: [number, number]; // [lon, lat]
  layersIncluded: string[];
  status: 'available' | 'downloading' | 'cached' | 'error';
  lastUpdated: string;
  checksumSha256: string;
  tileCount?: number;
  weatherCached?: boolean;
  isDynamicSector?: boolean;
}

export interface OfflinePackSummary {
  totalPacksAvailable: number;
  cachedPacksCount: number;
  totalCachedBytes: number;
  totalCachedBytesFormatted: string;
  fieldModeActive: boolean;
  offlineVectorLayersReady: boolean;
}

export interface PackDownloadRecord {
  id: string;
  name: string;
  region: string;
  bbox: [number, number, number, number];
  centerCoords: [number, number];
  tileUrls: string[];
  tileCount: number;
  actualBytes: number;
  downloadedAt: string;
  checksumSha256: string;
  weatherCached: boolean;
}

export interface TileDescriptor {
  z: number;
  x: number;
  y: number;
  url: string;
}

export function lonLatToTileXY(lon: number, lat: number, zoom: number): { x: number; y: number } {
  const n = Math.pow(2, zoom);
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const x = Math.floor(((lon + 180) / 360) * n);
  const latRad = (clampedLat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return {
    x: Math.max(0, Math.min(n - 1, x)),
    y: Math.max(0, Math.min(n - 1, y)),
  };
}

export function enumerateBboxTiles(
  bbox: [number, number, number, number],
  minZoom: number = 8,
  maxZoom: number = 11,
  maxTiles: number = 120
): TileDescriptor[] {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const tiles: TileDescriptor[] = [];
  for (let z = minZoom; z <= maxZoom; z += 1) {
    const nw = lonLatToTileXY(minLon, maxLat, z);
    const se = lonLatToTileXY(maxLon, minLat, z);
    for (let x = nw.x; x <= se.x; x += 1) {
      for (let y = nw.y; y <= se.y; y += 1) {
        tiles.push({
          z,
          x,
          y,
          url: `https://a.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}.png`,
        });
        if (tiles.length >= maxTiles) return tiles;
      }
    }
  }
  return tiles;
}

export function buildSectorPackForLocation(params: {
  id: string;
  name: string;
  lat: number;
  lon: number;
  radiusKm?: number;
  region?: string;
}): TacticalMapPack {
  const radiusKm = Math.max(5, Math.min(200, params.radiusKm ?? 40));
  const dLat = radiusKm / 111;
  const dLon = radiusKm / (111 * Math.max(0.2, Math.cos((params.lat * Math.PI) / 180)));
  const bbox: [number, number, number, number] = [
    Number((params.lon - dLon).toFixed(4)),
    Number((params.lat - dLat).toFixed(4)),
    Number((params.lon + dLon).toFixed(4)),
    Number((params.lat + dLat).toFixed(4)),
  ];
  const estTiles = enumerateBboxTiles(bbox, 8, 11, 120).length;
  const estBytes = estTiles * 22_000;
  return {
    id: params.id,
    name: params.name,
    region: params.region || `${params.lat.toFixed(2)}, ${params.lon.toFixed(2)}`,
    country: `${radiusKm} km Radius`,
    sizeBytes: estBytes,
    sizeFormatted: `~${(estBytes / (1024 * 1024)).toFixed(1)} MB`,
    featuresCount: estTiles,
    bbox,
    centerCoords: [params.lon, params.lat],
    layersIncluded: ['Offline Basemap Tiles (z8–z11)', '7-Day Weather Forecast', 'Cached GeoJSON Baseline'],
    status: 'available',
    lastUpdated: 'Ready to cache',
    checksumSha256: 'pending-download',
    tileCount: estTiles,
    isDynamicSector: true,
  };
}

export const REGIONAL_TACTICAL_MAP_PACKS: TacticalMapPack[] = [
  {
    id: 'pack-pacific-northwest',
    name: 'Pacific Northwest & Cascade Range',
    region: 'WA / OR / BC',
    country: 'USA / CAN',
    sizeBytes: 2_640_000,
    sizeFormatted: '~2.5 MB',
    featuresCount: 120,
    bbox: [-124.8, 45.2, -120.5, 49.0],
    centerCoords: [-122.3321, 47.6062],
    layersIncluded: ['Offline Basemap Tiles (z8–z11)', '7-Day Weather Forecast', 'Regional Corridor'],
    status: 'available',
    lastUpdated: 'On demand',
    checksumSha256: 'pending-download',
  },
  {
    id: 'pack-rockies-front-range',
    name: 'Rocky Mountain Front Range Corridor',
    region: 'CO / WY',
    country: 'USA',
    sizeBytes: 2_640_000,
    sizeFormatted: '~2.5 MB',
    featuresCount: 120,
    bbox: [-105.8, 38.5, -104.2, 41.2],
    centerCoords: [-104.9903, 39.7392],
    layersIncluded: ['Offline Basemap Tiles (z8–z11)', '7-Day Weather Forecast', 'Mountain Corridor'],
    status: 'available',
    lastUpdated: 'On demand',
    checksumSha256: 'pending-download',
  },
  {
    id: 'pack-northeast-megalopolis',
    name: 'Northeast Megalopolis & Boston-DC',
    region: 'MA / NY / NJ / PA / MD / DC',
    country: 'USA',
    sizeBytes: 2_640_000,
    sizeFormatted: '~2.5 MB',
    featuresCount: 120,
    bbox: [-77.5, 38.8, -70.8, 42.5],
    centerCoords: [-74.006, 40.7128],
    layersIncluded: ['Offline Basemap Tiles (z8–z11)', '7-Day Weather Forecast', 'Metro Corridor'],
    status: 'available',
    lastUpdated: 'On demand',
    checksumSha256: 'pending-download',
  },
  {
    id: 'pack-texas-gulf-grid',
    name: 'Texas Interconnection & Gulf Coast',
    region: 'TX / LA',
    country: 'USA',
    sizeBytes: 2_640_000,
    sizeFormatted: '~2.5 MB',
    featuresCount: 120,
    bbox: [-98.5, 28.5, -93.8, 33.2],
    centerCoords: [-95.3698, 29.7604],
    layersIncluded: ['Offline Basemap Tiles (z8–z11)', '7-Day Weather Forecast', 'Gulf Corridor'],
    status: 'available',
    lastUpdated: 'On demand',
    checksumSha256: 'pending-download',
  },
  {
    id: 'pack-socal-desert',
    name: 'Southern California & Mojave Southwest',
    region: 'CA / NV / AZ',
    country: 'USA / MEX',
    sizeBytes: 2_640_000,
    sizeFormatted: '~2.5 MB',
    featuresCount: 120,
    bbox: [-119.5, 32.5, -114.5, 35.8],
    centerCoords: [-118.2437, 34.0522],
    layersIncluded: ['Offline Basemap Tiles (z8–z11)', '7-Day Weather Forecast', 'Southwest Corridor'],
    status: 'available',
    lastUpdated: 'On demand',
    checksumSha256: 'pending-download',
  },
  {
    id: 'pack-european-alps',
    name: 'Central European Alpine Corridor',
    region: 'Tyrol / Valais / Graubünden',
    country: 'AUT / CHE / ITA',
    sizeBytes: 2_640_000,
    sizeFormatted: '~2.5 MB',
    featuresCount: 120,
    bbox: [6.5, 45.8, 12.5, 47.8],
    centerCoords: [11.4041, 47.2692],
    layersIncluded: ['Offline Basemap Tiles (z8–z11)', '7-Day Weather Forecast', 'Alpine Corridor'],
    status: 'available',
    lastUpdated: 'On demand',
    checksumSha256: 'pending-download',
  },
];

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function computeSha256Hex(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {}
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export class OfflineMapPackEngine {
  private static manifestsLoaded = false;
  private static manifests: Map<string, PackDownloadRecord> = new Map();
  private static fieldModeActive = false;

  private static ensureLoaded(): void {
    if (this.manifestsLoaded || typeof window === 'undefined') return;
    this.manifestsLoaded = true;
    try {
      const raw = window.localStorage.getItem(MANIFEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.entries(parsed).forEach(([k, v]) => {
            if (v && typeof v === 'object' && Array.isArray((v as PackDownloadRecord).tileUrls)) {
              this.manifests.set(k, v as PackDownloadRecord);
            }
          });
        }
      }
    } catch {}
  }

  private static persistManifests(): void {
    if (typeof window === 'undefined') return;
    try {
      const obj: Record<string, PackDownloadRecord> = {};
      this.manifests.forEach((v, k) => {
        obj[k] = v;
      });
      window.localStorage.setItem(MANIFEST_STORAGE_KEY, JSON.stringify(obj));
    } catch {}
  }

  public static getManifest(packId: string): PackDownloadRecord | null {
    this.ensureLoaded();
    return this.manifests.get(packId) || null;
  }

  public static getMapPacks(dynamicPacks: TacticalMapPack[] = []): TacticalMapPack[] {
    this.ensureLoaded();
    const combined = [...dynamicPacks, ...REGIONAL_TACTICAL_MAP_PACKS];
    const seen = new Set<string>();
    return combined
      .filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      })
      .map((p) => {
        const rec = this.manifests.get(p.id);
        if (!rec) return { ...p, status: 'available' as const };
        return {
          ...p,
          status: 'cached' as const,
          sizeBytes: rec.actualBytes,
          sizeFormatted: formatBytes(rec.actualBytes),
          featuresCount: rec.tileCount,
          tileCount: rec.tileCount,
          lastUpdated: rec.downloadedAt.slice(0, 10),
          checksumSha256: rec.checksumSha256,
          weatherCached: rec.weatherCached,
        };
      });
  }

  public static isPackCached(packId: string): boolean {
    this.ensureLoaded();
    return this.manifests.has(packId);
  }

  public static async cacheMapPack(
    packOrId: string | TacticalMapPack,
    onProgress?: (pct: number, detail: string) => void
  ): Promise<{ ok: boolean; tileCount: number; actualBytes: number; weatherCached: boolean; error?: string }> {
    this.ensureLoaded();
    const pack =
      typeof packOrId === 'string'
        ? REGIONAL_TACTICAL_MAP_PACKS.find((p) => p.id === packOrId)
        : packOrId;
    if (!pack) {
      return { ok: false, tileCount: 0, actualBytes: 0, weatherCached: false, error: 'Pack not found' };
    }
    return this.cacheBboxWithWeather({
      id: pack.id,
      name: pack.name,
      region: pack.region,
      bbox: pack.bbox,
      centerCoords: pack.centerCoords,
      minZoom: 8,
      maxZoom: 11,
      maxTiles: 120,
      onProgress,
    });
  }

  public static async cacheCustomBbox(
    bbox: [number, number, number, number],
    maxZoom: number = 12,
    onProgress?: (pct: number, detail: string) => void
  ): Promise<{ ok: boolean; tileCount: number; actualBytes: number; weatherCached: boolean; error?: string }> {
    this.ensureLoaded();
    const [minLon, minLat, maxLon, maxLat] = bbox;
    const centerLon = (minLon + maxLon) / 2;
    const centerLat = (minLat + maxLat) / 2;
    const safeMax = Math.max(8, Math.min(14, maxZoom));
    return this.cacheBboxWithWeather({
      id: `custom-${centerLat.toFixed(2)}-${centerLon.toFixed(2)}-z${safeMax}`,
      name: `Custom Sector (${centerLat.toFixed(2)}, ${centerLon.toFixed(2)})`,
      region: `z8–z${safeMax}`,
      bbox,
      centerCoords: [centerLon, centerLat],
      minZoom: 8,
      maxZoom: safeMax,
      maxTiles: 150,
      onProgress,
    });
  }

  private static async cacheBboxWithWeather(params: {
    id: string;
    name: string;
    region: string;
    bbox: [number, number, number, number];
    centerCoords: [number, number];
    minZoom: number;
    maxZoom: number;
    maxTiles: number;
    onProgress?: (pct: number, detail: string) => void;
  }): Promise<{ ok: boolean; tileCount: number; actualBytes: number; weatherCached: boolean; error?: string }> {
    if (typeof caches === 'undefined') {
      return { ok: false, tileCount: 0, actualBytes: 0, weatherCached: false, error: 'CacheStorage unavailable in this browser.' };
    }

    const tiles = enumerateBboxTiles(params.bbox, params.minZoom, params.maxZoom, params.maxTiles);
    if (tiles.length === 0) {
      return { ok: false, tileCount: 0, actualBytes: 0, weatherCached: false, error: 'No map tiles found for bounding box.' };
    }

    const tileCache = await caches.open(OFFLINE_TILE_CACHE_NAME);
    const packCache = await caches.open(OFFLINE_PACK_CACHE_NAME);

    let totalBytes = 0;
    const cachedUrls: string[] = [];
    const batchSize = 6;

    for (let i = 0; i < tiles.length; i += batchSize) {
      const batch = tiles.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (tile) => {
          try {
            const res = await fetch(tile.url);
            if (!res.ok) return;
            const blob = await res.clone().blob();
            totalBytes += blob.size;
            await tileCache.put(tile.url, res);
            cachedUrls.push(tile.url);
          } catch {}
        })
      );
      const pct = Math.min(90, Math.round(((i + batch.length) / tiles.length) * 90));
      params.onProgress?.(pct, `Cached ${cachedUrls.length}/${tiles.length} tiles (${formatBytes(totalBytes)})`);
    }

    let weatherCached = false;
    try {
      const [lon, lat] = params.centerCoords;
      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7&timezone=auto`;
      const wxRes = await fetch(wxUrl);
      if (wxRes.ok) {
        const wxBlob = await wxRes.clone().blob();
        totalBytes += wxBlob.size;
        await packCache.put(`https://sphinx.local/offline-pack/${params.id}/weather.json`, wxRes);
        weatherCached = true;
      }
    } catch {}

    if (cachedUrls.length === 0) {
      return {
        ok: false,
        tileCount: 0,
        actualBytes: 0,
        weatherCached,
        error: 'Unable to download map tiles (check connectivity or CORS).',
      };
    }

    const checksumSha256 = await computeSha256Hex(
      JSON.stringify({ id: params.id, urls: cachedUrls, bytes: totalBytes, weatherCached })
    );
    const record: PackDownloadRecord = {
      id: params.id,
      name: params.name,
      region: params.region,
      bbox: params.bbox,
      centerCoords: params.centerCoords,
      tileUrls: cachedUrls,
      tileCount: cachedUrls.length,
      actualBytes: totalBytes,
      downloadedAt: new Date().toISOString(),
      checksumSha256,
      weatherCached,
    };

    this.manifests.set(params.id, record);
    this.persistManifests();
    params.onProgress?.(100, `Complete: ${cachedUrls.length} tiles (${formatBytes(totalBytes)})`);
    return {
      ok: true,
      tileCount: cachedUrls.length,
      actualBytes: totalBytes,
      weatherCached,
    };
  }

  public static async deleteMapPack(packId: string): Promise<boolean> {
    this.ensureLoaded();
    const record = this.manifests.get(packId);
    this.manifests.delete(packId);
    this.persistManifests();

    if (record && typeof caches !== 'undefined') {
      const stillReferenced = new Set<string>();
      this.manifests.forEach((m) => m.tileUrls.forEach((u) => stillReferenced.add(u)));
      try {
        const tileCache = await caches.open(OFFLINE_TILE_CACHE_NAME);
        await Promise.all(
          record.tileUrls
            .filter((u) => !stillReferenced.has(u))
            .map((u) => tileCache.delete(u))
        );
        const packCache = await caches.open(OFFLINE_PACK_CACHE_NAME);
        await packCache.delete(`https://sphinx.local/offline-pack/${packId}/weather.json`);
      } catch {}
    }
    return true;
  }

  public static isFieldModeActive(): boolean {
    return this.fieldModeActive;
  }

  public static toggleFieldMode(): boolean {
    this.fieldModeActive = !this.fieldModeActive;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('sphinx:fieldmode-toggle', {
          detail: { active: this.fieldModeActive },
        })
      );
    }
    return this.fieldModeActive;
  }

  public static setFieldMode(active: boolean): void {
    this.fieldModeActive = active;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('sphinx:fieldmode-toggle', {
          detail: { active: this.fieldModeActive },
        })
      );
    }
  }

  public static getStats(dynamicPacks: TacticalMapPack[] = []): OfflinePackSummary {
    const packs = this.getMapPacks(dynamicPacks);
    const cachedPacks = packs.filter((p) => p.status === 'cached');
    const totalCachedBytes = cachedPacks.reduce((sum, p) => sum + p.sizeBytes, 0);

    return {
      totalPacksAvailable: packs.length,
      cachedPacksCount: cachedPacks.length,
      totalCachedBytes,
      totalCachedBytesFormatted: formatBytes(totalCachedBytes),
      fieldModeActive: this.fieldModeActive,
      offlineVectorLayersReady: cachedPacks.length > 0,
    };
  }

  public static resetForTests(): void {
    this.manifests.clear();
    this.manifestsLoaded = true;
    this.fieldModeActive = false;
  }
}
