import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { getSphinxApiUrl } from './apiConfig';

export interface LocationState {
  lat: number;
  lon: number;
  zoom: number;
}

export interface SavedLocation extends LocationState {
  id: string;
  name: string;
}

export interface HomeLocationPreset extends LocationState {
  id: string;
  name: string;
  createdAt?: string;
}

export interface CustomPin {
  id: string;
  lat: number;
  lon: number;
  label: string;
  description?: string;
  color?: string;
  category?: string;
  createdAt?: string;
}

export type CursorShape = 'default' | 'sun' | 'sun2' | 'moon' | 'heart' | 'lotus' | 'mindwave' | 'crosshair';

export interface CursorSettings {
  shape: CursorShape;
  color: string;
  secondaryColor?: string;
  opacity: number;
}

export interface UserSettings {
  home_location: LocationState;
  home_location_configured?: boolean;
  home_location_name?: string;
  home_locations?: HomeLocationPreset[];
  active_home_location_id?: string | null;
  saved_locations: SavedLocation[];
  custom_pins: CustomPin[];
  default_timeframe: 'live' | 'historical';
  layers: {
    aircraft: boolean;
    cell_towers: boolean;
    springs: boolean;
    disasters: boolean;
    earthquakes: boolean;
    power: boolean;
    aviation: boolean;
    emergency: boolean;
    cameras: boolean;
    weather_radar: boolean;
    weather_stations: boolean;
    data_centers: boolean;
    radars: boolean;
    public_lands: boolean;
    campsites: boolean;
    trails: boolean;
    custom_pins: boolean;
    drone: boolean;
    radio: boolean;
    crime_live: boolean;
    crime_historical: boolean;
    defense: boolean;
    submarine_cables: boolean;
    wildfires: boolean;
    fire_spread_forecast: boolean;
    vessels: boolean;
    atlas_obscura: boolean;
    range_rings: boolean;
    satellite: boolean;
    lightning: boolean;
    labels: boolean;
    boundaries: boolean;
    wind_hud: boolean;
    crime_heatmap: boolean;
    road_closures: boolean;
    weather_ar: boolean;
    solar_terminator: boolean;
    drone_docks: boolean;
    blind_spots: boolean;
    land_ownership: boolean;
    zero_blind_spot_hud: boolean;
    toxic_sites: boolean;
    snowboard_trails: boolean;
    historical_cameras: boolean;
    community_reports: boolean;
    weather_clouds: boolean;
    weather_pressure: boolean;
    weather_apple_hud: boolean;
    atmospheric_radar: boolean;
    chemical_spraying: boolean;
    weather_modification: boolean;
    power_lines: boolean;
    utility_companies: boolean;
    fiber_cables: boolean;
    hospitals: boolean;
    urgent_care: boolean;
    military_bunkers: boolean;
    citizen_bunkers: boolean;
    bomb_storage_depots: boolean;
    military_bases: boolean;
    dams: boolean;
    flood_zones: boolean;
    dam_inundation: boolean;
    elevation_topography: boolean;
    farms_ranches: boolean;
    medicinal_flora: boolean;
    fuel_pipelines: boolean;
    water_aqueducts: boolean;
    strategic_facilities: boolean;
    cyber_attacks: boolean;
    [key: string]: boolean | undefined;
  };
  basemap_mode?: 'street' | 'dark' | 'satellite';
  satellite_provider?: 'hd_arcgis' | 'nasa_viirs' | 'nasa_modis' | 'goes_live';
  tier?: 'free' | 'pro' | 'sovereign';
  clustering_enabled: boolean;
  cursor: CursorSettings;
}

const DEFAULT_SETTINGS: UserSettings = {
  home_location: { lat: 39.8283, lon: -98.5795, zoom: 4.2 },
  home_location_configured: false,
  home_location_name: '',
  home_locations: [],
  active_home_location_id: null,
  saved_locations: [],
  custom_pins: [],
  default_timeframe: 'live',
  layers: {
    aircraft: true,
    cell_towers: true,
    springs: true,
    disasters: true,
    earthquakes: true,
    power: true,
    aviation: true,
    emergency: true,
    cameras: true,
    weather_radar: false,
    weather_stations: true,
    data_centers: true,
    radars: true,
    public_lands: true,
    campsites: true,
    trails: true,
    custom_pins: true,
    drone: false,
    radio: false,
    crime_live: false,
    crime_historical: false,
    defense: false,
    submarine_cables: true,
    wildfires: true,
    fire_spread_forecast: false,
    vessels: true,
    atlas_obscura: true,
    range_rings: false,
    satellite: false,
    lightning: true,
    labels: true,
    boundaries: true,
    wind_hud: false,
    crime_heatmap: false,
    road_closures: false,
    weather_ar: false,
    solar_terminator: false,
    drone_docks: false,
    blind_spots: false,
    land_ownership: false,
    zero_blind_spot_hud: false,
    toxic_sites: false,
    snowboard_trails: true,
    historical_cameras: false,
    community_reports: true,
    weather_clouds: false,
    weather_pressure: false,
    weather_apple_hud: false,
    atmospheric_radar: false,
    chemical_spraying: false,
    weather_modification: false,
    power_lines: false,
    utility_companies: false,
    fiber_cables: false,
    hospitals: false,
    urgent_care: false,
    military_bunkers: false,
    citizen_bunkers: false,
    bomb_storage_depots: false,
    military_bases: false,
    dams: false,
    flood_zones: false,
    dam_inundation: false,
    elevation_topography: true,
    farms_ranches: false,
    medicinal_flora: false,
    fuel_pipelines: false,
    water_aqueducts: false,
    strategic_facilities: false,
    cyber_attacks: true,
  },
  basemap_mode: 'street',
  satellite_provider: 'hd_arcgis',
  tier: 'free',
  clustering_enabled: true,
  cursor: {
    shape: 'sun',
    color: '#00e5ff',
    secondaryColor: '#fb7185',
    opacity: 1.0,
  }
};

const STORAGE_KEY = 'sphinx_user_settings_v1';

export function isHomeLocationConfigured(
  settings?: Pick<UserSettings, 'home_location' | 'home_location_configured'> | null
): boolean {
  if (!settings?.home_location) return false;
  if (settings.home_location_configured === true) return true;
  if (settings.home_location_configured === false) return false;
  const { lat, lon } = settings.home_location;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  const isKansasDefault = Math.abs(lat - 39.8283) < 0.02 && Math.abs(lon - -98.5795) < 0.02;
  return !isKansasDefault;
}

export function normalizeHomeLocations(
  settings: Pick<
    UserSettings,
    'home_location' | 'home_location_configured' | 'home_location_name' | 'home_locations' | 'active_home_location_id'
  >
): { home_locations: HomeLocationPreset[]; active_home_location_id: string | null } {
  const existing = Array.isArray(settings.home_locations)
    ? settings.home_locations.filter(
        (h): h is HomeLocationPreset =>
          Boolean(h && typeof h.id === 'string' && h.id && Number.isFinite(Number(h.lat)) && Number.isFinite(Number(h.lon)))
      )
    : [];

  if (existing.length === 0) {
    if (isHomeLocationConfigured(settings)) {
      const seeded: HomeLocationPreset = {
        id: 'home_primary',
        name: (settings.home_location_name || '').trim() || 'Primary Home',
        lat: Number(settings.home_location.lat),
        lon: Number(settings.home_location.lon),
        zoom: Number.isFinite(Number(settings.home_location.zoom)) && Number(settings.home_location.zoom) > 0
          ? Number(settings.home_location.zoom)
          : 11,
      };
      return {
        home_locations: [seeded],
        active_home_location_id: seeded.id,
      };
    }
    return {
      home_locations: [],
      active_home_location_id: null,
    };
  }

  const activeId = settings.active_home_location_id;
  if (activeId && existing.some((h) => h.id === activeId)) {
    return { home_locations: existing, active_home_location_id: activeId };
  }

  if (isHomeLocationConfigured(settings)) {
    const hLat = Number(settings.home_location.lat);
    const hLon = Number(settings.home_location.lon);
    const coordMatch = existing.find(
      (h) => Math.abs(h.lat - hLat) < 0.001 && Math.abs(h.lon - hLon) < 0.001
    );
    if (coordMatch) {
      return { home_locations: existing, active_home_location_id: coordMatch.id };
    }
  }

  return { home_locations: existing, active_home_location_id: null };
}

export function upsertHomeLocationPreset(
  settings: UserSettings,
  preset: { id?: string; name: string; lat: number; lon: number; zoom?: number },
  makeActive = true
): Partial<UserSettings> {
  const norm = normalizeHomeLocations(settings);
  const cleanName = (preset.name || '').trim() || `Home ${norm.home_locations.length + 1}`;
  const cleanZoom =
    Number.isFinite(Number(preset.zoom)) && Number(preset.zoom) > 0 ? Number(preset.zoom) : 11;

  const targetId =
    preset.id && norm.home_locations.some((h) => h.id === preset.id)
      ? preset.id
      : `home_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const existingIdx = norm.home_locations.findIndex((h) => h.id === targetId);
  const entry: HomeLocationPreset = {
    id: targetId,
    name: cleanName,
    lat: Number(preset.lat),
    lon: Number(preset.lon),
    zoom: cleanZoom,
    createdAt: existingIdx >= 0 ? norm.home_locations[existingIdx].createdAt : new Date().toISOString(),
  };

  const nextList =
    existingIdx >= 0
      ? norm.home_locations.map((h, i) => (i === existingIdx ? entry : h))
      : [...norm.home_locations, entry];

  if (!makeActive) {
    return {
      home_locations: nextList,
      active_home_location_id: norm.active_home_location_id,
    };
  }

  return {
    home_locations: nextList,
    active_home_location_id: entry.id,
    home_location: { lat: entry.lat, lon: entry.lon, zoom: entry.zoom },
    home_location_name: entry.name,
    home_location_configured: true,
  };
}

export function activateHomeLocationPreset(
  settings: UserSettings,
  id: string
): { updates: Partial<UserSettings>; preset: HomeLocationPreset } | null {
  const norm = normalizeHomeLocations(settings);
  const preset = norm.home_locations.find((h) => h.id === id);
  if (!preset) return null;

  return {
    preset,
    updates: {
      home_locations: norm.home_locations,
      active_home_location_id: preset.id,
      home_location: { lat: preset.lat, lon: preset.lon, zoom: preset.zoom },
      home_location_name: preset.name,
      home_location_configured: true,
    },
  };
}

export function removeHomeLocationPreset(
  settings: UserSettings,
  id: string
): { updates: Partial<UserSettings>; nextActive: HomeLocationPreset | null } {
  const norm = normalizeHomeLocations(settings);
  const remaining = norm.home_locations.filter((h) => h.id !== id);
  const wasActive = norm.active_home_location_id === id;

  if (!wasActive) {
    return {
      updates: {
        home_locations: remaining,
        active_home_location_id: norm.active_home_location_id,
      },
      nextActive: remaining.find((h) => h.id === norm.active_home_location_id) || null,
    };
  }

  if (remaining.length > 0) {
    const next = remaining[0];
    return {
      updates: {
        home_locations: remaining,
        active_home_location_id: next.id,
        home_location: { lat: next.lat, lon: next.lon, zoom: next.zoom },
        home_location_name: next.name,
        home_location_configured: true,
      },
      nextActive: next,
    };
  }

  return {
    updates: {
      home_locations: [],
      active_home_location_id: null,
      home_location: { lat: 39.8283, lon: -98.5795, zoom: 4.2 },
      home_location_name: '',
      home_location_configured: false,
    },
    nextActive: null,
  };
}

export function useSettings() {
  const [settings, setSettings] = useState<UserSettings>(() => {
    if (typeof window !== 'undefined') {
      try {
        const local = localStorage.getItem(STORAGE_KEY);
        if (local) {
          const parsed = JSON.parse(local);
          const merged: UserSettings = {
            ...DEFAULT_SETTINGS,
            ...parsed,
            basemap_mode: parsed.basemap_mode || (parsed.layers?.satellite ? 'satellite' : 'street'),
            layers: { ...DEFAULT_SETTINGS.layers, ...(parsed.layers || {}) },
            cursor: { ...DEFAULT_SETTINGS.cursor, ...(parsed.cursor || {}) }
          };
          merged.home_location_configured = isHomeLocationConfigured(merged);
          const norm = normalizeHomeLocations(merged);
          merged.home_locations = norm.home_locations;
          merged.active_home_location_id = norm.active_home_location_id;
          return merged;
        }
      } catch (e) {}
    }
    return DEFAULT_SETTINGS;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadSettings() {
      try {
        const pinsUrl = getSphinxApiUrl('/api/profile/pins');
        if (!pinsUrl) return;

        const pRes = await fetch(pinsUrl, { signal: AbortSignal.timeout(300) });
        if (pRes.ok) {
          const pData = await pRes.json();
          if (pData.pins && Array.isArray(pData.pins)) {
            setSettings(prev => {
              const localPins = prev.custom_pins || [];
              const map = new Map();
              localPins.forEach(p => map.set(p.id, p));
              pData.pins.forEach((p: CustomPin) => map.set(p.id, p));
              const merged = Array.from(map.values());
              const updated = { ...prev, custom_pins: merged };
              if (typeof window !== 'undefined') {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
              }
              return updated;
            });
          }
        }
      } catch (e) {}

      if (!isSupabaseConfigured()) {
        if (isMounted) setLoading(false);
        return;
      }
      try {
        const { data: authData } = await supabase.auth.getUser();
        const authUid = authData?.user?.id;
        if (!authUid) {
          if (isMounted) setLoading(false);
          return;
        }
        const { data, error } = await supabase
          .from('user_settings')
          .select('*')
          .eq('id', authUid)
          .single();

        if (error && error.code !== 'PGRST116') {
          return;
        }

        if (data) {
          const remoteBase: UserSettings = {
            home_location: data.home_location,
            home_location_configured: isHomeLocationConfigured({
              home_location: data.home_location,
              home_location_configured: data.home_location_configured,
            }),
            home_location_name: data.home_location_name || '',
            home_locations: Array.isArray(data.home_locations) ? data.home_locations : [],
            active_home_location_id: data.active_home_location_id || null,
            saved_locations: data.saved_locations || [],
            custom_pins: data.custom_pins || [],
            default_timeframe: data.default_timeframe,
            basemap_mode: data.basemap_mode || (data.layers?.satellite ? 'satellite' : 'street'),
            layers: { ...DEFAULT_SETTINGS.layers, ...(data.layers || {}) },
            clustering_enabled: data.clustering_enabled ?? DEFAULT_SETTINGS.clustering_enabled,
            cursor: { ...DEFAULT_SETTINGS.cursor, ...(data.cursor || {}) }
          };
          const normRemote = normalizeHomeLocations(remoteBase);
          const remoteSettings: UserSettings = {
            ...remoteBase,
            home_locations: normRemote.home_locations,
            active_home_location_id: normRemote.active_home_location_id,
          };
          if (isMounted) {
            setSettings(remoteSettings);
            if (typeof window !== 'undefined') {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteSettings));
            }
          }
        }
      } catch (err) {
        // Fallback already loaded from localStorage/defaults
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadSettings();
    return () => { isMounted = false; };
  }, []);

  const updateSettings = async (updates: Partial<UserSettings>) => {
    let latestSettings: UserSettings | null = null;
    setSettings(prev => {
      const mergedLayers = updates.layers ? { ...prev.layers, ...updates.layers } : prev.layers;
      const inferredConfigured =
        typeof updates.home_location_configured === 'boolean'
          ? updates.home_location_configured
          : updates.home_location
            ? true
            : prev.home_location_configured;
      const nextSettings: UserSettings = {
        ...prev,
        ...updates,
        home_location_configured: inferredConfigured,
        layers: mergedLayers,
      };
      latestSettings = nextSettings;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
        } catch (e) {}
      }
      return nextSettings;
    });

    const syncUrl = updates.custom_pins ? getSphinxApiUrl('/api/profile/sync') : null;
    if (syncUrl && updates.custom_pins) {
      try {
        fetch(syncUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ custom_pins: updates.custom_pins }),
          signal: AbortSignal.timeout(500)
        }).catch(() => {});
      } catch (e) {}
    }

    if (!isSupabaseConfigured() || !latestSettings) return;

    try {
      const { data: authData } = await supabase.auth.getUser();
      const authUid = authData?.user?.id;
      if (!authUid) return;
      const s = latestSettings as UserSettings;
      await supabase
        .from('user_settings')
        .upsert({
          id: authUid,
          home_location: s.home_location,
          home_location_configured: s.home_location_configured,
          home_locations: s.home_locations,
          active_home_location_id: s.active_home_location_id,
          saved_locations: s.saved_locations,
          custom_pins: s.custom_pins,
          default_timeframe: s.default_timeframe,
          layers: s.layers,
          clustering_enabled: s.clustering_enabled,
          tier: s.tier,
          cursor: s.cursor,
          updated_at: new Date().toISOString()
        });
    } catch (e) {}
  };

  return { settings, updateSettings, loading };
}

export type UserTier = 'free' | 'pro' | 'sovereign';

export const TIER_CONFIG = {
  free: {
    label: 'FREE CITIZEN',
    color: '#94a3b8',
    bg: 'bg-slate-800 text-slate-200 border-slate-700'
  },
  pro: {
    label: 'PRO TACTICAL',
    color: '#00e5ff',
    bg: 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
  },
  sovereign: {
    label: 'SOVEREIGN SENTINEL',
    color: '#a855f7',
    bg: 'bg-purple-950 text-purple-300 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)]'
  }
};

export function isFeatureAllowed(feature: string, tier: UserTier = 'free'): boolean {
  if (tier === 'sovereign') return true;
  if (tier === 'pro') {
    const sovereignOnly = ['offline_downloader', 'range_rings', 'celestial_dome', 'drone', 'radio', 'defense'];
    return !sovereignOnly.includes(feature);
  }
  // Free tier has UNLIMITED pins per user requirement!
  const freeAllowed = [
    'custom_pins',
    'carto_map',
    'wildfires',
    'earthquakes',
    'disasters',
    'power',
    'cell_towers',
    'springs',
    'campsites',
    'trails',
    'radars',
    'data_centers',
    'cameras_basic',
    'crime_live',
    'standard_ai',
    'standard_aviation'
  ];
  return freeAllowed.includes(feature);
}
