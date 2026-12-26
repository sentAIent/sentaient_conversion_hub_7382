export interface ResolvedUserLocation {
  lat: number;
  lon: number;
  label: string;
  source: 'gps' | 'network' | 'ip';
  accuracyMeters?: number;
}

function isValidResolvedCoords(lat: number, lon: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return false;
  if (lat === 0 && lon === 0) return false;
  // Never treat US-center Kansas placeholder as a resolved user position
  if (Math.abs(lat - 39.8283) < 0.02 && Math.abs(lon - -98.5795) < 0.02) return false;
  return true;
}

function getBrowserPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation API unavailable'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

async function reverseGeocodeLabel(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok) return '';
    const json = await res.json();
    const props = json?.features?.[0]?.properties;
    if (!props) return '';
    const city = props.city || props.town || props.village || props.county;
    const state = props.state || props.country;
    return [city, state].filter(Boolean).join(', ');
  } catch {
    return '';
  }
}

async function resolveViaIpFallback(): Promise<ResolvedUserLocation | null> {
  const providers: Array<{
    url: string;
    parse: (data: any) => { lat: number; lon: number; label: string } | null;
  }> = [
    {
      url: 'https://get.geojs.io/v1/ip/geo.json',
      parse: (d) => {
        const lat = Number(d?.latitude);
        const lon = Number(d?.longitude);
        if (!isValidResolvedCoords(lat, lon)) return null;
        const label = [d?.city, d?.region || d?.country].filter(Boolean).join(', ');
        return { lat, lon, label };
      },
    },
    {
      url: 'https://ipwho.is/',
      parse: (d) => {
        if (d?.success === false) return null;
        const lat = Number(d?.latitude);
        const lon = Number(d?.longitude);
        if (!isValidResolvedCoords(lat, lon)) return null;
        const label = [d?.city, d?.region || d?.country].filter(Boolean).join(', ');
        return { lat, lon, label };
      },
    },
    {
      url: 'https://ipapi.co/json/',
      parse: (d) => {
        const lat = Number(d?.latitude);
        const lon = Number(d?.longitude);
        if (!isValidResolvedCoords(lat, lon)) return null;
        const label = [d?.city, d?.region || d?.country_name].filter(Boolean).join(', ');
        return { lat, lon, label };
      },
    },
  ];

  for (const provider of providers) {
    try {
      const res = await fetch(provider.url, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) continue;
      const data = await res.json();
      const parsed = provider.parse(data);
      if (parsed) {
        return {
          lat: parsed.lat,
          lon: parsed.lon,
          label: parsed.label || 'Approximate Network Location',
          source: 'ip',
        };
      }
    } catch {
      // Try next HTTPS IP geolocation provider
    }
  }
  return null;
}

/**
 * Resolves user location resiliently across 3 tiers:
 * 1. High-accuracy browser GPS
 * 2. Standard Wi-Fi / network browser geolocation
 * 3. CORS-enabled HTTPS IP geolocation providers (when CoreLocation/GPS is unavailable)
 */
export async function resolveUserLocation(): Promise<ResolvedUserLocation> {
  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    try {
      const pos = await getBrowserPosition({
        enableHighAccuracy: true,
        timeout: 4500,
        maximumAge: 120000,
      });
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      if (isValidResolvedCoords(lat, lon)) {
        const rev = await reverseGeocodeLabel(lat, lon);
        return {
          lat,
          lon,
          label: rev || 'GPS Location',
          source: 'gps',
          accuracyMeters: pos.coords.accuracy,
        };
      }
    } catch (err: any) {
      const code = typeof err?.code === 'number' ? err.code : 0;
      if (code !== 1) {
        try {
          const pos = await getBrowserPosition({
            enableHighAccuracy: false,
            timeout: 5500,
            maximumAge: 300000,
          });
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          if (isValidResolvedCoords(lat, lon)) {
            const rev = await reverseGeocodeLabel(lat, lon);
            return {
              lat,
              lon,
              label: rev || 'Network Location',
              source: 'network',
              accuracyMeters: pos.coords.accuracy,
            };
          }
        } catch {
          // Fall through to Tier 3 IP fallback
        }
      }
    }
  }

  const ipResult = await resolveViaIpFallback();
  if (ipResult) {
    return ipResult;
  }

  throw new Error(
    'Unable to detect location automatically (GPS unavailable and network lookup offline). Search your city/ZIP or enter coordinates manually.'
  );
}
