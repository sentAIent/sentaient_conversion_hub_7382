export function isLocalHost(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  );
}

export function isNativeCapacitorRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const protocol = window.location.protocol;
  return (
    protocol === 'capacitor:' ||
    protocol === 'ionic:' ||
    protocol === 'file:' ||
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())
  );
}

function resolveRemoteOrLocalOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_BILLING_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com';
  return '';
}

export function getSphinxApiBaseUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SPHINX_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isLocalHost() && !isNativeCapacitorRuntime()) return 'http://127.0.0.1:3117';
  return null;
}

export function getSphinxApiUrl(path: string): string | null {
  const base = getSphinxApiBaseUrl();
  if (!base) return null;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

export function getSphinxWsUrl(): string | null {
  const configuredWs = process.env.NEXT_PUBLIC_SPHINX_WS_URL?.trim();
  if (configuredWs) return configuredWs;
  const configuredApi = process.env.NEXT_PUBLIC_SPHINX_API_URL?.trim().replace(/\/+$/, '');
  if (configuredApi) {
    if (configuredApi.startsWith('https://')) return configuredApi.replace(/^https:\/\//, 'wss://');
    if (configuredApi.startsWith('http://')) return configuredApi.replace(/^http:\/\//, 'ws://');
  }
  if (isLocalHost() && !isNativeCapacitorRuntime()) return 'ws://localhost:3117';
  return null;
}

export function isSphinxApiUrl(url?: string): boolean {
  if (!url) return false;
  const base = getSphinxApiBaseUrl();
  if (base && url.startsWith(base)) return true;
  return url.includes(':3117') || url.includes('/api/osint/');
}

export function getBillingApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_BILLING_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com';
  return isLocalHost() ? 'http://127.0.0.1:3117' : '';
}

export function getAccountDeletionUrl(): string {
  return `${getBillingApiBaseUrl()}/api/account/delete`;
}

export function getAlertDispatchUrl(): string {
  return getSphinxApiUrl('/api/alerts/dispatch') || `${resolveRemoteOrLocalOrigin()}/api/alerts/dispatch`;
}

export function getAlertChannelsUrl(): string {
  return getSphinxApiUrl('/api/alerts/channels') || `${resolveRemoteOrLocalOrigin()}/api/alerts/channels`;
}

export function getAlertProfileUrl(): string {
  return getSphinxApiUrl('/api/alerts/profile') || `${resolveRemoteOrLocalOrigin()}/api/alerts/profile`;
}

export function getAlertMonitorStatusUrl(): string {
  return getSphinxApiUrl('/api/alerts/monitor/status') || `${resolveRemoteOrLocalOrigin()}/api/alerts/monitor/status`;
}

export function getAlertMonitorRunUrl(): string {
  return getSphinxApiUrl('/api/alerts/monitor/run') || `${resolveRemoteOrLocalOrigin()}/api/alerts/monitor/run`;
}

export function getMayaTtsUrl(): string {
  return getSphinxApiUrl('/api/maya/tts') || `${resolveRemoteOrLocalOrigin()}/api/maya/tts`;
}

export function getMayaTtsStatusUrl(): string {
  return getSphinxApiUrl('/api/maya/tts/status') || `${resolveRemoteOrLocalOrigin()}/api/maya/tts/status`;
}

export function getSoilIntelUrl(): string {
  return getSphinxApiUrl('/api/soil/intel') || `${resolveRemoteOrLocalOrigin()}/api/soil/intel`;
}

export function getAnalyticsIngestUrl(): string {
  const configured = process.env.NEXT_PUBLIC_BILLING_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return `${configured}/.netlify/functions/analytics-ingest`;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com/.netlify/functions/analytics-ingest';
  return '/.netlify/functions/analytics-ingest';
}

export function getGeocodeApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_GEOCODE_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com/api/geocode';
  return '/api/geocode';
}

export function getWeatherModApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_WEATHER_MOD_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com/api/weather-modification';
  return '/api/weather-modification';
}

export function getWaterIntelApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_WATER_INTEL_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com/api/water-intel';
  return '/api/water-intel';
}

export function getRadiationIntelApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_RADIATION_INTEL_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com/api/radiation-intel';
  return '/api/radiation-intel';
}

export function getRecallsIntelApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_RECALLS_INTEL_API_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (isNativeCapacitorRuntime()) return 'https://sentaient.com/api/recalls-intel';
  return '/api/recalls-intel';
}
