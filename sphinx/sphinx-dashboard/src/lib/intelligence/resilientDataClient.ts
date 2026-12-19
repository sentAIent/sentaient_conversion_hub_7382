// resilientDataClient.ts
// Robust, zero-latency failover client for offline & distributed data ingestion.
// Prevents network hangs, handles Chrome Private Network Access blocks, and ensures
// the dashboard is 100% resilient with immediate fallback to bundled baseline datasets.

import { getSphinxApiBaseUrl, isSphinxApiUrl } from '../apiConfig';

export interface ResilientFetchOptions {
  timeoutMs?: number;
  headers?: Record<string, string>;
  preferCache?: boolean;
}

export class ResilientDataClient {
  private static endpointCooldowns = new Map<string, number>();
  private static cachedBaseline: any = null;
  private static inflightBaselinePromise: Promise<any> | null = null;

  public static tagOfflineBaselinePayload<T>(payload: T): T {
    if (!payload || typeof payload !== 'object') return payload;
    const obj: any = Array.isArray(payload) ? [...payload] : { ...(payload as any) };
    if (!Array.isArray(obj)) {
      obj._isOfflineBaseline = true;
      if (Array.isArray(obj.features)) {
        obj.features = obj.features.map((f: any) =>
          f && typeof f === 'object'
            ? {
                ...f,
                isOfflineBaseline: true,
                properties: {
                  ...(f.properties || {}),
                  isOfflineBaseline: true,
                  feed_source: f.properties?.feed_source || 'offline_static_baseline',
                },
              }
            : f
        );
      }
    }
    return obj as T;
  }

  private static isStaticDataUrl(url?: string): boolean {
    if (!url) return false;
    return (
      url.includes('/sphinx/data/') ||
      url.startsWith('/data/') ||
      (/\.(geojson|json)(\?|$)/i.test(url) && !isSphinxApiUrl(url))
    );
  }

  private static getCooldownKey(url?: string): string {
    if (!url) return 'default';
    try {
      const base =
        typeof window !== 'undefined'
          ? window.location.origin
          : getSphinxApiBaseUrl() || 'https://sentaient.com';
      const parsed = new URL(url, base);
      return parsed.pathname || 'default';
    } catch {
      return url.split('?')[0] || 'default';
    }
  }

  /**
   * Check if running in a browser environment with a configured SPHINX backend and endpoint not in cooldown.
   */
  public static isLocalServerViable(url?: string): boolean {
    if (typeof window === 'undefined') return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    const key = this.getCooldownKey(url);
    const downUntil = this.endpointCooldowns.get(key) || 0;
    if (Date.now() < downUntil) return false;
    return Boolean(getSphinxApiBaseUrl());
  }

  /**
   * Circuit breaker: trip cooldown for a specific endpoint on timeout or error (default 15s)
   */
  public static tripCircuitBreaker(durationMs = 15000, url?: string): void {
    const key = this.getCooldownKey(url);
    this.endpointCooldowns.set(key, Date.now() + durationMs);
  }

  /**
   * Normalize data filepaths between /sphinx/data/ and /data/
   */
  public static resolveDataPath(relPath: string): string {
    const clean = relPath.startsWith('/') ? relPath.slice(1) : relPath;
    if (clean.startsWith('sphinx/data/')) {
      return `/${clean}`;
    }
    if (clean.startsWith('data/')) {
      return `/sphinx/${clean}`;
    }
    return `/sphinx/data/${clean}`;
  }

  /**
   * Resilient fetch: Tries primary relative or direct endpoint with a tight timeout,
   * failing fast over to fallback bundled static data without locking UI thread.
   */
  public static async fetchWithFallback<T>(
    primaryUrl: string,
    fallbackUrl?: string,
    options: ResilientFetchOptions = {}
  ): Promise<T | null> {
    const isSphinxEndpoint = isSphinxApiUrl(primaryUrl);
    const timeoutMs = options.timeoutMs ?? (isSphinxEndpoint ? 300 : 1500);

    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

    // Try primary if not in cooldown and online
    if (!isOffline && (this.isLocalServerViable(primaryUrl) || !isSphinxEndpoint)) {
      let timer: ReturnType<typeof setTimeout> | null = null;
      try {
        const controller = new AbortController();
        timer = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch(primaryUrl, {
          signal: controller.signal,
          headers: options.headers
        });

        if (res.ok) {
          const parsed = (await res.json()) as T;
          return this.isStaticDataUrl(primaryUrl)
            ? this.tagOfflineBaselinePayload(parsed)
            : parsed;
        } else {
          if (isSphinxEndpoint) this.tripCircuitBreaker(15000, primaryUrl);
        }
      } catch (err) {
        if (isSphinxEndpoint) this.tripCircuitBreaker(15000, primaryUrl);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    // Secondary fallback
    if (fallbackUrl) {
      try {
        const primaryFallback = this.resolveDataPath(fallbackUrl);
        let res = await fetch(primaryFallback);
        if (!res.ok) {
          // Try alternative root /data/
          const altFallback = fallbackUrl.startsWith('/') ? fallbackUrl : `/${fallbackUrl}`;
          res = await fetch(altFallback);
        }
        if (res.ok) {
          const parsed = (await res.json()) as T;
          return this.tagOfflineBaselinePayload(parsed);
        }
      } catch (err) {
        // Fallback failed
      }
    }

    return null;
  }

  /**
   * Retrieve the watchtower baseline dataset containing 1,500+ authentic features
   */
  public static async getWatchtowerBaseline(): Promise<any> {
    if (this.cachedBaseline) return this.cachedBaseline;
    if (this.inflightBaselinePromise) return this.inflightBaselinePromise;

    this.inflightBaselinePromise = (async () => {
      try {
        const paths = ['/sphinx/data/watchtower_baseline.json', '/data/watchtower_baseline.json'];
        for (const p of paths) {
          try {
            const res = await fetch(p);
            if (res.ok) {
              const data = await res.json();
              if (data && Object.keys(data).length > 0) {
                this.cachedBaseline = data;
                return data;
              }
            }
          } catch (e) {}
        }
      } finally {
        this.inflightBaselinePromise = null;
      }
      return null;
    })();

    return this.inflightBaselinePromise;
  }

  /**
   * Retrieve baseline aircraft features for instant offline hydration
   */
  public static async getAircraftBaseline(): Promise<any> {
    const data = await this.getWatchtowerBaseline();
    const raw = Array.isArray(data?.aircraft) ? data.aircraft : [];
    const features = raw.map((f: any) =>
      f && typeof f === 'object'
        ? {
            ...f,
            isOfflineBaseline: true,
            properties: {
              ...(f.properties || {}),
              isOfflineBaseline: true,
              feed_source: f.properties?.feed_source || 'offline_watchtower_baseline',
            },
          }
        : f
    );
    return { features, _isOfflineBaseline: true };
  }
}
