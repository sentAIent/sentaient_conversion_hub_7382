"use client";

import {
  getAlertChannelsUrl,
  getAlertDispatchUrl,
  getAlertProfileUrl,
  getAlertMonitorStatusUrl,
  getAlertMonitorRunUrl,
} from '../apiConfig';
import { tacticalSentinel, SentinelThreatType } from '../sentinel/TacticalSentinelService';
import { WORLDWIDE_DRONE_DOCKS } from '../intelligence/globalDroneDockData';
import {
  computeOptimalSunWindow,
  FitzpatrickType,
  getLocalDateIso,
  OptimalSunWindowSummary,
  computeDailySolarSchedule,
  SpectralBandId,
  SPECTRAL_BAND_ORDER,
  SpectralBandWindow,
  computeSpectralBandWindows,
} from '../solar/sunExposureEngine';

export type AlertCategory = SentinelThreatType;
export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';
export type AlertDomain = 'solar' | 'hazards' | 'airspace' | 'security' | 'infrastructure' | 'terrain';

export type AlertChannelId =
  | 'in_app'
  | 'browser'
  | 'mobile_native'
  | 'maya_voice'
  | 'email'
  | 'sms'
  | 'discord'
  | 'slack'
  | 'telegram'
  | 'web_push'
  | 'ntfy'
  | 'pushover'
  | 'webhook';

export interface WebPushSubscriptionRecord {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceLabel?: string;
  subscribedAt: number;
}

export interface AlertReminderConfig {
  enabled: boolean;
  intervalMinutes: number;
  maxRepeats: number; // 0 = unlimited until acknowledged or window closes
  stopOnAck: boolean;
}

export interface ChannelDeliveryReceipt {
  channel: AlertChannelId;
  status: 'delivered' | 'skipped_severity' | 'skipped_quiet_hours' | 'unconfigured' | 'failed';
  provider?: string;
  message?: string;
  quotaRemaining?: number | null;
  timestamp: number;
}

export interface DispatchedAlertRecord {
  id: string;
  category: AlertCategory;
  title: string;
  description: string;
  severity: AlertSeverity;
  distanceMeters: number;
  targetCoords?: { lat: number; lng: number };
  actionText?: string;
  timestamp: number;
  acknowledged: boolean;
  receipts: ChannelDeliveryReceipt[];
  reminderCount?: number;
  lastRemindedAt?: number;
  snoozedUntil?: number;
  isReminder?: boolean;
}

export interface AlertRuleConfig {
  category: AlertCategory;
  domain: AlertDomain;
  label: string;
  description: string;
  icon: string;
  enabled: boolean;
  minSeverity: AlertSeverity;
  radiusKm: number;
  reminder: AlertReminderConfig;
}

export interface GlobalReminderPreferences {
  globalEnabled: boolean;
  defaultIntervalMinutes: number;
  defaultMaxRepeats: number;
  defaultStopOnAck: boolean;
}

export interface SpectralBandAlertConfig {
  enabled: boolean;
  reminderEnabled: boolean;
  intervalMinutes: number; // 0 = open/close only; 15 / 30 / 60 = recurring interval
  maxRepeats: number; // 0 = unlimited while band is open
  preWindowLeadMinutes: number;
}

export function createDefaultSpectralBandAlerts(): Record<SpectralBandId, SpectralBandAlertConfig> {
  return {
    nir: { enabled: false, reminderEnabled: true, intervalMinutes: 30, maxRepeats: 4, preWindowLeadMinutes: 15 },
    blue: { enabled: false, reminderEnabled: true, intervalMinutes: 30, maxRepeats: 4, preWindowLeadMinutes: 15 },
    uva: { enabled: false, reminderEnabled: true, intervalMinutes: 30, maxRepeats: 4, preWindowLeadMinutes: 15 },
    uvb: { enabled: false, reminderEnabled: true, intervalMinutes: 30, maxRepeats: 4, preWindowLeadMinutes: 15 },
  };
}

export interface SolarAlertPreferences {
  skinType: FitzpatrickType;
  preWindowLeadMinutes: number;
  closingWarningMinutes: number;
  targetMinutesOverride: number | null;
  completedDateIso: string | null;
  spectralBands: Record<SpectralBandId, SpectralBandAlertConfig>;
  completedBandDatesIso?: Partial<Record<SpectralBandId, string>>;
}

export type WeatherBriefingScheduleMode = 'off' | 'daily_morning' | 'morning_evening' | 'every_3h' | 'every_6h';

export interface WeatherBriefingPreferences {
  enabled: boolean;
  voiceEnabled: boolean;
  scheduleMode: WeatherBriefingScheduleMode;
  morningHour: number;
  eveningHour: number;
  notifyOnPrecipitation: boolean;
  notifyOnConditionShift: boolean;
  tempUnit: 'F' | 'C';
}

export interface NearbyPoiScanItem {
  name: string;
  subtitle: string;
  distKm: number;
  lat: number;
  lng: number;
}

export interface NearbyPoiScanGroup {
  category: AlertCategory;
  label: string;
  icon: string;
  count: number;
  items: NearbyPoiScanItem[];
}

export const STATIC_POI_ALERT_CATEGORIES: AlertCategory[] = [
  'outdoor_recreation',
  'atlas_obscura',
  'water_spring_foraging',
  'emergency_medical',
  'power_infrastructure',
  'cell_tower_signal',
  'subsea_datacenter',
  'aviation_facility',
  'military_defense_asset',
  'toxic_chemical_site',
  'alpr_camera',
  'drone_dock_activity',
];

export const UNWIRED_MANUAL_ALERT_CATEGORIES: AlertCategory[] = [
  'acoustic_event',
];

export const LIVE_AUTOMATIC_ALERT_CATEGORIES: AlertCategory[] = [
  'optimal_sun_window',
  'circadian_sunrise_sunset',
  'uv_burn_risk',
  'space_weather',
  'weather_update',
  'air_quality',
  'weather_modification',
  'tap_water_quality',
  'fda_recall_allergen',
  'cbrn_hazard',
  'severe_weather',
  'wildfire_vector',
  'fire_spread_risk',
  'earthquake_seismic',
  'natural_disaster',
  'flood_dam_risk',
  'lightning_strike',
  'aircraft_proximity',
  'aircraft_loiter',
  'drone_proximity',
  'maritime_ais',
  'crime_hotspot',
  'geofence_breach',
  'road_closure',
  'community_report',
  'cyber_attack',
  'grid_outage',
  'system_tactical',
];

export function isAutomaticAlertCategory(category: AlertCategory): boolean {
  return LIVE_AUTOMATIC_ALERT_CATEGORIES.includes(category);
}

export function describeWmoWeatherCode(code: number): {
  label: string;
  isPrecip: boolean;
  isSnow: boolean;
  isStorm: boolean;
} {
  const c = Number(code);
  if (c === 0) return { label: 'Clear skies', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 1) return { label: 'Mainly clear', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 2) return { label: 'Partly cloudy', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 3) return { label: 'Overcast', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 45 || c === 48) return { label: 'Foggy', isPrecip: false, isSnow: false, isStorm: false };
  if (c >= 51 && c <= 57) return { label: 'Drizzle', isPrecip: true, isSnow: false, isStorm: false };
  if (c >= 61 && c <= 67) return { label: 'Rain', isPrecip: true, isSnow: false, isStorm: false };
  if (c >= 71 && c <= 77) return { label: 'Snow', isPrecip: true, isSnow: true, isStorm: false };
  if (c >= 80 && c <= 82) return { label: 'Rain showers', isPrecip: true, isSnow: false, isStorm: false };
  if (c === 85 || c === 86) return { label: 'Snow showers', isPrecip: true, isSnow: true, isStorm: false };
  if (c >= 95) return { label: 'Thunderstorm', isPrecip: true, isSnow: false, isStorm: true };
  return { label: 'Variable conditions', isPrecip: false, isSnow: false, isStorm: false };
}

export function formatAlertTemp(tempC: number, unit: 'F' | 'C' = 'F'): string {
  if (!Number.isFinite(tempC)) return '--';
  if (unit === 'C') return `${Math.round(tempC)}°C`;
  return `${Math.round((tempC * 9) / 5 + 32)}°F`;
}

export interface ParsedSpaceWeatherAlert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  kpIndex: number;
  gScale: number;
  rScale: number;
  sScale: number;
}

export function parseNoaaSpaceWeatherAlert(
  kpRows: any,
  scalesJson?: any
): ParsedSpaceWeatherAlert | null {
  let latestKp = 0;
  let latestTime = '';
  if (Array.isArray(kpRows) && kpRows.length > 1) {
    for (let i = kpRows.length - 1; i >= 1; i--) {
      const row = kpRows[i];
      if (!row) continue;
      const rawKp = Array.isArray(row) ? Number(row[1]) : Number(row.kp_index ?? row.Kp);
      if (Number.isFinite(rawKp)) {
        latestKp = rawKp;
        latestTime = Array.isArray(row) ? String(row[0] || '') : String(row.time_tag || '');
        break;
      }
    }
  }

  const currentScale = scalesJson?.['0'] || scalesJson?.[0] || null;
  const gScaleFromApi = Number(currentScale?.G?.Scale ?? 0) || 0;
  const rScale = Number(currentScale?.R?.Scale ?? 0) || 0;
  const sScale = Number(currentScale?.S?.Scale ?? 0) || 0;
  const gScaleFromKp =
    latestKp >= 9 ? 5 : latestKp >= 8 ? 4 : latestKp >= 7 ? 3 : latestKp >= 6 ? 2 : latestKp >= 5 ? 1 : 0;
  const gScale = Math.max(gScaleFromApi, gScaleFromKp);

  if (latestKp < 5 && gScale < 1 && rScale < 2 && sScale < 2) {
    return null;
  }

  const maxScale = Math.max(gScale, rScale, sScale);
  const severity: AlertSeverity =
    latestKp >= 8 || maxScale >= 4
      ? 'critical'
      : latestKp >= 6 || maxScale >= 3
        ? 'high'
        : 'medium';

  const activeTags: string[] = [];
  if (gScale >= 1) activeTags.push(`G${gScale} Geomagnetic Storm (Kp ${latestKp.toFixed(1)})`);
  if (rScale >= 2) activeTags.push(`R${rScale} Radio Blackout`);
  if (sScale >= 2) activeTags.push(`S${sScale} Solar Radiation Storm`);

  const title =
    activeTags.length > 0
      ? `NOAA Space Weather Alert: ${activeTags[0]}`
      : `Geomagnetic Storm Active (Kp ${latestKp.toFixed(1)})`;

  const impacts: string[] = [];
  if (gScale >= 2) impacts.push('HF radio propagation, GPS accuracy, and power grid voltage fluctuations possible');
  else if (gScale >= 1) impacts.push('Minor geomagnetic fluctuations and high-latitude aurora possible');
  if (rScale >= 2) impacts.push('daylight HF radio fadeouts possible');
  if (sScale >= 2) impacts.push('elevated polar solar radiation flux');

  const description = `NOAA SWPC live reading: ${activeTags.join(' • ') || `Kp ${latestKp.toFixed(1)}`}${
    impacts.length > 0 ? `. ${impacts.join('; ')}.` : '.'
  }${latestTime ? ` (${latestTime} UTC)` : ''}`;

  const dateBucket = latestTime ? latestTime.slice(0, 13) : new Date().toISOString().slice(0, 13);
  return {
    id: `swpc_${dateBucket}_g${gScale}_r${rScale}_s${sScale}`,
    title,
    description,
    severity,
    kpIndex: latestKp,
    gScale,
    rScale,
    sScale,
  };
}

export function scanNearbyWaypointsAndInfrastructureData(
  snapshot: LiveTelemetrySnapshot,
  referenceMode: 'home' | 'viewport',
  radiusKm: number = 25
): NearbyPoiScanGroup[] {
  const anchor = resolveAlertAnchor(
    referenceMode,
    snapshot.homeLocation,
    snapshot.viewportCenter,
    snapshot.homeLocationConfigured
  );
  if (isDefaultUnsetHomeLocation(anchor)) return [];

  const maxDistM = Math.max(1, radiusKm) * 1000;
  const specs: Array<{
    category: AlertCategory;
    label: string;
    icon: string;
    items: any[];
    getName: (p: any) => string;
    getSubtitle: (p: any) => string;
  }> = [
    {
      category: 'outdoor_recreation',
      label: 'Trails, Campsites & Public Lands',
      icon: '🏕️',
      items: [
        ...(Array.isArray(snapshot.campsiteFeatures) ? snapshot.campsiteFeatures : []),
        ...(Array.isArray(snapshot.trailFeatures) ? snapshot.trailFeatures : []),
        ...(Array.isArray(snapshot.publicLandFeatures) ? snapshot.publicLandFeatures : []),
      ],
      getName: (p) => String(p.name || p.title || p.tourism || p.leisure || 'Outdoor Waypoint'),
      getSubtitle: (p) => String(p.tourism || p.leisure || p.designation || p.boundary || 'Public Land / Trail'),
    },
    {
      category: 'emergency_medical',
      label: 'Hospitals, Fire & Emergency Aid',
      icon: '🏥',
      items: Array.isArray(snapshot.emergencyFeatures) ? snapshot.emergencyFeatures : [],
      getName: (p) => String(p.name || p.amenity || 'Emergency Facility'),
      getSubtitle: (p) => String(p.amenity || p.emergency || 'Medical / Shelter'),
    },
    {
      category: 'water_spring_foraging',
      label: 'Natural Water Springs',
      icon: '💧',
      items: Array.isArray(snapshot.springFeatures) ? snapshot.springFeatures : [],
      getName: (p) => String(p.name || 'Natural Water Spring'),
      getSubtitle: (p) => String(p.natural || p.drinking_water || 'Freshwater Source'),
    },
    {
      category: 'power_infrastructure',
      label: 'Power Plants & Substations',
      icon: '🏭',
      items: Array.isArray(snapshot.powerFeatures) ? snapshot.powerFeatures : [],
      getName: (p) => String(p.name || p.operator || 'Power Node'),
      getSubtitle: (p) => String(p.power || p.plant_source || 'Grid Infrastructure'),
    },
    {
      category: 'cell_tower_signal',
      label: 'Cellular & RF Towers',
      icon: '📶',
      items: Array.isArray(snapshot.cellTowerFeatures) ? snapshot.cellTowerFeatures : [],
      getName: (p) => String(p.carrier || p.operator || p.radio || 'Cellular Tower'),
      getSubtitle: (p) => String(p.radio || p.net || 'LTE / 5G Node'),
    },
    {
      category: 'aviation_facility',
      label: 'Airports & Helipads',
      icon: '🛫',
      items: Array.isArray(snapshot.aviationFeatures) ? snapshot.aviationFeatures : [],
      getName: (p) => String(p.name || p.icao || p.iata || 'Aviation Facility'),
      getSubtitle: (p) => String(p.aeroway || 'Airfield / Helipad'),
    },
    {
      category: 'subsea_datacenter',
      label: 'Data Centers & Cable Hubs',
      icon: '🌐',
      items: [
        ...(Array.isArray(snapshot.dataCenterFeatures) ? snapshot.dataCenterFeatures : []),
        ...(Array.isArray(snapshot.landingPointFeatures) ? snapshot.landingPointFeatures : []),
      ],
      getName: (p) => String(p.name || p.operator || 'Data / Cable Hub'),
      getSubtitle: (p) => String(p.city || p.country || 'Critical Comms Node'),
    },
    {
      category: 'alpr_camera',
      label: 'ALPR & Surveillance Cameras',
      icon: '📸',
      items: Array.isArray(snapshot.cameraFeatures) ? snapshot.cameraFeatures : [],
      getName: (p) => String(p.operator || p.name || 'Surveillance Node'),
      getSubtitle: (p) => String(p.surveillance_type || p.type || 'Camera / ALPR'),
    },
    {
      category: 'military_defense_asset',
      label: 'Military & Radar Installations',
      icon: '🎖️',
      items: Array.isArray(snapshot.radarFeatures) ? snapshot.radarFeatures : [],
      getName: (p) => String(p.name || 'Radar / Defense Station'),
      getSubtitle: (p) => String(p.military || p.man_made || 'Defense / Radar'),
    },
    {
      category: 'toxic_chemical_site',
      label: 'Toxic / Superfund Sites',
      icon: '🧪',
      items: Array.isArray(snapshot.toxicSiteFeatures) ? snapshot.toxicSiteFeatures : [],
      getName: (p) => String(p.name || p.site_name || 'Hazmat / EPA Site'),
      getSubtitle: (p) => String(p.hazard_type || p.status || 'Industrial / Superfund'),
    },
    {
      category: 'drone_dock_activity',
      label: 'DFR Drone Docks',
      icon: '📡',
      items: Array.isArray(snapshot.droneDockFeatures) && snapshot.droneDockFeatures.length > 0
        ? snapshot.droneDockFeatures
        : WORLDWIDE_DRONE_DOCKS,
      getName: (p) => String(p.agency || p.name || 'DFR Drone Dock'),
      getSubtitle: (p) => String(p.city || p.state || 'Autonomous UAV Dock'),
    },
    {
      category: 'atlas_obscura',
      label: 'Atlas Obscura Landmarks',
      icon: '🧭',
      items: Array.isArray(snapshot.obscuraFeatures) ? snapshot.obscuraFeatures : [],
      getName: (p) => String(p.title || p.name || 'Obscura Waypoint'),
      getSubtitle: (p) => String(p.location || 'Field Point of Interest'),
    },
  ];

  const groups: NearbyPoiScanGroup[] = [];
  for (const spec of specs) {
    const matched: NearbyPoiScanItem[] = [];
    const seen = new Set<string>();
    for (const raw of spec.items) {
      const pt = extractPointCoords(raw);
      if (!pt) continue;
      const distM = TacticalSentinelEngineDistance(anchor.lat, anchor.lon, pt.lat, pt.lng);
      if (distM > maxDistM) continue;
      const name = spec.getName(pt.props).trim();
      const dedupe = `${name.toLowerCase()}_${pt.lat.toFixed(3)}_${pt.lng.toFixed(3)}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      matched.push({
        name,
        subtitle: spec.getSubtitle(pt.props).trim(),
        distKm: Number((distM / 1000).toFixed(2)),
        lat: pt.lat,
        lng: pt.lng,
      });
    }
    if (matched.length > 0) {
      matched.sort((a, b) => a.distKm - b.distKm);
      groups.push({
        category: spec.category,
        label: spec.label,
        icon: spec.icon,
        count: matched.length,
        items: matched.slice(0, 8),
      });
    }
  }
  return groups;
}

export interface AlertThresholdsConfig {
  earthquakeMinMagnitude: number;
  windGustAlertKnots: number;
  uvBurnAlertIndex: number;
  aqiAlertThreshold: number;
  aircraftMaxAltitudeFt: number;
  extremeTempHighC: number;
  extremeTempLowC: number;
}

export interface AlertPreferences {
  enabled: boolean;
  quietHours: {
    enabled: boolean;
    startHour: number;
    endHour: number;
    criticalOverridesQuietHours: boolean;
  };
  cooldownSeconds: number;
  referenceMode: 'home' | 'viewport';
  earthquakeMinMagnitude: number;
  windGustAlertKnots: number;
  reminders: GlobalReminderPreferences;
  solar: SolarAlertPreferences;
  weatherBriefing: WeatherBriefingPreferences;
  thresholds: AlertThresholdsConfig;
  channels: {
    in_app: { enabled: boolean; minSeverity: AlertSeverity };
    browser: { enabled: boolean; minSeverity: AlertSeverity };
    mobile_native: { enabled: boolean; minSeverity: AlertSeverity };
    maya_voice: { enabled: boolean; minSeverity: AlertSeverity };
    email: { enabled: boolean; minSeverity: AlertSeverity; recipients: string[] };
    sms: {
      enabled: boolean;
      minSeverity: AlertSeverity;
      recipients: string[];
      provider?: 'auto' | 'textbelt' | 'twilio';
      textbeltApiKey?: string;
    };
    discord: { enabled: boolean; minSeverity: AlertSeverity; webhookUrl: string };
    slack: { enabled: boolean; minSeverity: AlertSeverity; webhookUrl: string };
    telegram: { enabled: boolean; minSeverity: AlertSeverity; botToken: string; chatId: string };
    web_push: {
      enabled: boolean;
      minSeverity: AlertSeverity;
      subscriptions: WebPushSubscriptionRecord[];
    };
    ntfy: {
      enabled: boolean;
      minSeverity: AlertSeverity;
      topicUrl: string;
      authToken?: string;
      priorityOverride?: 'auto' | '5' | '4' | '3';
    };
    pushover: {
      enabled: boolean;
      minSeverity: AlertSeverity;
      appToken: string;
      userKey: string;
      emergencyBypassDnd?: boolean;
      sound?: string;
    };
    webhook: { enabled: boolean; minSeverity: AlertSeverity; url: string; secret: string };
  };
  rules: Record<AlertCategory, AlertRuleConfig>;
}

export interface DispatchAlertInput {
  id?: string;
  category: AlertCategory;
  title: string;
  description: string;
  severity: AlertSeverity;
  distanceMeters: number;
  targetCoords?: { lat: number; lng: number };
  actionText?: string;
  isReminder?: boolean;
}

export interface LiveTelemetrySnapshot {
  wildfireFeatures?: any[];
  earthquakeFeatures?: any[];
  disasterFeatures?: any[];
  aircraftFeatures?: any[];
  droneData?: any;
  droneDockFeatures?: any[];
  lightningFeatures?: any[];
  crimeData?: any[];
  cameraFeatures?: any[];
  vesselFeatures?: any[];
  roadClosuresData?: any;
  toxicSiteFeatures?: any[];
  cellTowerFeatures?: any[];
  powerFeatures?: any[];
  dataCenterFeatures?: any[];
  cableFeatures?: any[];
  landingPointFeatures?: any[];
  radarFeatures?: any[];
  aviationFeatures?: any[];
  emergencyFeatures?: any[];
  springFeatures?: any[];
  publicLandFeatures?: any[];
  campsiteFeatures?: any[];
  trailFeatures?: any[];
  obscuraFeatures?: any[];
  communityReports?: any[];
  citizenReports?: any[];
  weather?: {
    windSpeedKnots: number;
    windGustKnots?: number;
    tempC: number;
    humidity?: number;
    cloudCoverPct?: number;
    uvIndex?: number | null;
    visibilityMeters?: number;
    precipitationMm?: number;
    conditionText?: string;
    isLive?: boolean;
  } | null;
  airQuality?: {
    isLive?: boolean;
    usAqi: number;
    pm25?: number;
    pm10?: number;
    ozone?: number;
    dust?: number;
    categoryLabel?: string;
    dominantPollutant?: string;
  } | null;
  radiationReading?: {
    isLive?: boolean;
    maxUSvHr: number;
    avgUSvHr?: number | null;
    sensorCount?: number;
    source?: string;
    lat?: number;
    lon?: number;
  } | null;
  streamGauge?: {
    isLive?: boolean;
    siteCode: string;
    siteName: string;
    gageHeightFt?: number | null;
    dischargeCfs?: number | null;
    lat?: number;
    lon?: number;
  } | null;
  cyberAdvisories?: Array<{
    cveID: string;
    vendorProject: string;
    product: string;
    vulnerabilityName: string;
    dateAdded: string;
    requiredAction?: string;
    ransomwareKnown?: boolean;
    isRecent72h?: boolean;
    isLive?: boolean;
  }> | null;
  gridOutages?: Array<{
    id: string;
    source: 'ODIN' | 'IODA';
    label: string;
    region: string;
    utility?: string | null;
    customersOut?: number | null;
    level: 'warning' | 'high' | 'critical';
    distanceKm?: number | null;
    lat?: number | null;
    lon?: number | null;
  }> | null;
  solarDimming?: {
    isLive?: boolean;
    aod: number;
    attenuationPct: number;
    cloudTotalPct: number;
  } | null;
  soilMobilization?: {
    isLive?: boolean;
    activeRunoff: boolean;
    topsoilMoistureM3: number;
    precip24hMm: number;
    nearestSiteName?: string;
    nearestSiteKm?: number | null;
  } | null;
  homeLocation: { lat: number; lon: number };
  homeLocationConfigured?: boolean;
  viewportCenter: { lat: number; lon: number };
}

export interface ServerChannelProviders {
  email: string | null;
  sms: string | null;
  smsProviders?: { textbelt: boolean; twilio: boolean };
  telegramServerBot: boolean;
  pushoverServerApp: boolean;
  webPush?: boolean;
  vapidPublicKey?: string | null;
  discord: boolean;
  slack: boolean;
  ntfy: boolean;
  webhook: boolean;
}

export interface ServerStatusDetail {
  reachable: boolean;
  endpoint: string;
  providers: ServerChannelProviders | null;
  error?: string;
}

export interface AlertCloudSyncState {
  profileId: string;
  syncToken: string;
  cloudSyncEnabled: boolean;
  backgroundMonitoringEnabled: boolean;
  lastSyncedAt: string | null;
  lastEvaluatedAt: string | null;
  storageBackend: string | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
}

export interface CloudSyncResult {
  ok: boolean;
  storageBackend?: string;
  updatedAt?: string;
  lastEvaluatedAt?: string | null;
  mergedAlerts?: number;
  error?: string;
}

export interface BackgroundMonitorRunResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string | null;
  evaluatedAt?: string;
  feedsChecked?: number;
  candidatesFound?: number;
  alertsTriggered?: number;
  error?: string;
}

export interface MonitorStatusDetail {
  ok: boolean;
  mode?: string;
  running?: boolean;
  schedule?: string;
  intervalMs?: number;
  activeProfiles?: number | null;
  storageBackend?: string;
  lastSweepAt?: string | null;
  error?: string;
}

export function normalizeEmail(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(raw));
}

export function isDefaultUnsetHomeLocation(
  loc?: { lat?: number; lon?: number; lng?: number } | null
): boolean {
  if (!loc || typeof loc !== 'object') return true;
  const lat = Number(loc.lat);
  const lon = Number(loc.lon ?? loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return true;
  return Math.abs(lat - 39.8283) < 0.02 && Math.abs(lon - -98.5795) < 0.02;
}

function isExpandedKansasPlaceholder(
  loc?: { lat?: number; lon?: number; lng?: number } | null
): boolean {
  if (!loc || typeof loc !== 'object') return false;
  const lat = Number(loc.lat);
  const lon = Number(loc.lon ?? loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  return Math.abs(lat - 39.8283) < 0.5 && Math.abs(lon - -98.5795) < 0.5;
}

export function isSyntheticOrOfflineTelemetryItem(item: any): boolean {
  if (!item || typeof item !== 'object') return true;
  if (
    item.isSynthetic === true ||
    item.isOfflineBaseline === true ||
    item._isOfflineBaseline === true ||
    item.properties?.isSynthetic === true ||
    item.properties?.isOfflineBaseline === true
  ) {
    return true;
  }
  const src = String(
    item.feed_source || item.properties?.feed_source || item.source || ''
  ).trim();
  if (!src) return false;
  if (src === 'Sphinx Crime Intel / OpenData') return true;
  return /baseline|estimated|simulated|mock|offline/i.test(src);
}

export function isStaleWildfireFeature(item: any): boolean {
  const rawDate = item?.properties?.acq_date || item?.acq_date;
  if (!rawDate || typeof rawDate !== 'string') return false;
  const ts = Date.parse(`${rawDate}T00:00:00Z`);
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts > 4 * 86_400_000;
}

export function resolveAlertAnchor(
  referenceMode: 'home' | 'viewport',
  homeLocation?: { lat: number; lon?: number; lng?: number } | null,
  viewportCenter?: { lat: number; lon?: number; lng?: number } | null,
  homeLocationConfigured?: boolean
): { lat: number; lon: number; effectiveSource: 'home' | 'viewport' } {
  const vLat = viewportCenter ? Number(viewportCenter.lat) : NaN;
  const vLon = viewportCenter ? Number(viewportCenter.lon ?? viewportCenter.lng) : NaN;
  const hasValidViewport = Number.isFinite(vLat) && Number.isFinite(vLon);

  const hLat = homeLocation ? Number(homeLocation.lat) : NaN;
  const hLon = homeLocation ? Number(homeLocation.lon ?? homeLocation.lng) : NaN;
  const hasValidHome =
    homeLocationConfigured === false ? false : Number.isFinite(hLat) && Number.isFinite(hLon);

  if (referenceMode === 'viewport' && hasValidViewport) {
    return { lat: vLat, lon: vLon, effectiveSource: 'viewport' };
  }

  if (hasValidHome && !isDefaultUnsetHomeLocation(homeLocation)) {
    return { lat: hLat, lon: hLon, effectiveSource: 'home' };
  }

  if (hasValidViewport && !isDefaultUnsetHomeLocation(viewportCenter)) {
    return { lat: vLat, lon: vLon, effectiveSource: 'viewport' };
  }

  if (hasValidHome) {
    return { lat: hLat, lon: hLon, effectiveSource: 'home' };
  }

  if (hasValidViewport) {
    return { lat: vLat, lon: vLon, effectiveSource: 'viewport' };
  }

  return { lat: 39.8283, lon: -98.5795, effectiveSource: 'home' };
}

export function normalizePhoneE164(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[\s().-]+/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) {
    return `+${cleaned.slice(1).replace(/\D/g, '')}`;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return digits ? `+${digits}` : '';
}

export function isValidPhoneE164(raw: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(normalizePhoneE164(raw));
}

export function parseEmailRecipients(raw: string): { valid: string[]; invalid: string[] } {
  const tokens = String(raw || '')
    .split(/[\n,;]+/)
    .map((t) => normalizeEmail(t))
    .filter(Boolean);
  const valid: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    if (isValidEmail(token)) {
      if (!seen.has(token)) {
        seen.add(token);
        valid.push(token);
      }
    } else {
      invalid.push(token);
    }
  }
  return { valid, invalid };
}

export function parsePhoneRecipients(raw: string): { valid: string[]; invalid: string[] } {
  const tokens = String(raw || '')
    .split(/[\n,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const valid: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    const normalized = normalizePhoneE164(token);
    if (isValidPhoneE164(normalized)) {
      if (!seen.has(normalized)) {
        seen.add(normalized);
        valid.push(normalized);
      }
    } else {
      invalid.push(token);
    }
  }
  return { valid, invalid };
}

export const ALERT_DOMAIN_META: Array<{ id: AlertDomain; label: string; icon: string }> = [
  { id: 'solar', label: 'Solar & Sun', icon: '☀️' },
  { id: 'hazards', label: 'Hazards & Weather', icon: '🔥' },
  { id: 'airspace', label: 'Air, Drones & Sea', icon: '✈️' },
  { id: 'security', label: 'Security & Crime', icon: '🛡️' },
  { id: 'infrastructure', label: 'Grid & Comms', icon: '⚡' },
  { id: 'terrain', label: 'Terrain & Aid', icon: '🏕️' },
];

const PREFS_STORAGE_KEY = 'sphinx_alert_preferences_v1';
const HISTORY_STORAGE_KEY = 'sphinx_alert_history_v1';
const SUN_MILESTONE_STORAGE_KEY = 'sphinx_sun_milestones_v1';
const SYNC_STORAGE_KEY = 'sphinx_alert_sync_v1';

function generateSecureHex(byteLen: number): string {
  const bytes = new Uint8Array(byteLen);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function createDefaultCloudSyncState(): AlertCloudSyncState {
  return {
    profileId: `sphx_${generateSecureHex(8)}`,
    syncToken: generateSecureHex(16),
    cloudSyncEnabled: false,
    backgroundMonitoringEnabled: false,
    lastSyncedAt: null,
    lastEvaluatedAt: null,
    storageBackend: null,
    syncStatus: 'idle',
    syncError: null,
  };
}

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

export function meetsSeverity(actual: AlertSeverity, minimum: AlertSeverity): boolean {
  return SEVERITY_RANK[actual] >= SEVERITY_RANK[minimum];
}

function makeRule(
  category: AlertCategory,
  domain: AlertDomain,
  icon: string,
  label: string,
  description: string,
  enabled: boolean,
  minSeverity: AlertSeverity,
  radiusKm: number,
  reminder?: Partial<AlertReminderConfig>
): AlertRuleConfig {
  return {
    category,
    domain,
    icon,
    label,
    description,
    enabled,
    minSeverity,
    radiusKm,
    reminder: {
      enabled: reminder?.enabled ?? false,
      intervalMinutes: reminder?.intervalMinutes ?? 15,
      maxRepeats: reminder?.maxRepeats ?? 3,
      stopOnAck: reminder?.stopOnAck ?? true,
    },
  };
}

export function createDefaultRules(): Record<AlertCategory, AlertRuleConfig> {
  return {
    // 1. Solar & Photobiology
    optimal_sun_window: makeRule(
      'optimal_sun_window',
      'solar',
      '☀️',
      'Optimal Sun / Vitamin D Window',
      'Pre-window heads-up, active UVB/UVA open alerts, closing warnings & recurring reminders until completed.',
      true,
      'low',
      500,
      { enabled: true, intervalMinutes: 15, maxRepeats: 8, stopOnAck: true }
    ),
    circadian_sunrise_sunset: makeRule(
      'circadian_sunrise_sunset',
      'solar',
      '🌅',
      'Sunrise & Sunset Circadian Anchors',
      'Daily Dawn/Dusk NIR & blue entrainment cues for your location.',
      false,
      'low',
      500,
      { enabled: false, intervalMinutes: 15, maxRepeats: 1, stopOnAck: true }
    ),
    uv_burn_risk: makeRule(
      'uv_burn_risk',
      'solar',
      '🕶️',
      'High UV & Erythema Burn Risk',
      'Alert when ambient or solar UV Index meets or exceeds burn threshold.',
      true,
      'medium',
      500,
      { enabled: false, intervalMinutes: 30, maxRepeats: 3, stopOnAck: true }
    ),
    space_weather: makeRule(
      'space_weather',
      'solar',
      '🛰️',
      'Solar Storm (Kp) / HF Blackout',
      'Geomagnetic storm, CME impact, and HF radio absorption warnings.',
      true,
      'high',
      500
    ),

    // 2. Hazards, Weather & Disasters
    wildfire_vector: makeRule(
      'wildfire_vector',
      'hazards',
      '🔥',
      'Wildfire Perimeter & Smoke Vector',
      'NASA FIRMS & thermal hotspot perimeter alerts within configured radius.',
      true,
      'medium',
      75,
      { enabled: true, intervalMinutes: 30, maxRepeats: 4, stopOnAck: true }
    ),
    fire_spread_risk: makeRule(
      'fire_spread_risk',
      'hazards',
      '🌬️',
      'Rapid Wildfire Spread & Wind Vector',
      'Compound alert when active fire coincides with strong wind gusts.',
      true,
      'high',
      75,
      { enabled: true, intervalMinutes: 15, maxRepeats: 4, stopOnAck: true }
    ),
    earthquake_seismic: makeRule(
      'earthquake_seismic',
      'hazards',
      '🌋',
      'Seismic & Earthquake Shocks',
      'USGS earthquake events above your minimum magnitude & range.',
      true,
      'medium',
      250
    ),
    natural_disaster: makeRule(
      'natural_disaster',
      'hazards',
      '🌪️',
      'Natural Disasters (NASA EONET)',
      'Cyclones, volcanoes, landslides, floods, and severe regional disasters.',
      true,
      'medium',
      150,
      { enabled: true, intervalMinutes: 30, maxRepeats: 4, stopOnAck: true }
    ),
    lightning_strike: makeRule(
      'lightning_strike',
      'hazards',
      '⚡',
      'Lightning Strikes Within Range',
      'Active cloud-to-ground lightning discharges near your anchor.',
      true,
      'medium',
      35
    ),
    weather_update: makeRule(
      'weather_update',
      'hazards',
      '🌤️',
      'Weather Updates & Voice Briefings',
      'Scheduled Maya voice & push weather forecasts plus rain, snow, pressure drop & temp shift alerts.',
      true,
      'low',
      25
    ),
    air_quality: makeRule(
      'air_quality',
      'hazards',
      '🌬️',
      'Air Quality (US AQI & PM2.5)',
      'Live EPA US AQI, PM2.5, PM10, Ozone (O₃), and wildfire smoke threshold alerts + daily reading.',
      true,
      'medium',
      25
    ),
    weather_modification: makeRule(
      'weather_modification',
      'hazards',
      '🌧️',
      'Weather Modification & Cloud Seeding (NOAA)',
      'Proximity alerts for active NOAA-filed cloud seeding seasons and newly filed weather modification projects (15 U.S.C. § 330).',
      true,
      'low',
      160
    ),
    tap_water_quality: makeRule(
      'tap_water_quality',
      'hazards',
      '🚰',
      'Tap Water Quality, PFAS & EPA Violations',
      'EPA SDWIS health-based drinking water violations, UCMR 5 PFAS MCL exceedances (4 ppt PFOA/PFOS), and Lead/Copper alerts.',
      true,
      'medium',
      40
    ),
    fda_recall_allergen: makeRule(
      'fda_recall_allergen',
      'hazards',
      '🥫',
      'FDA Recalls & High Pollen Alerts',
      'U.S. FDA Class I food, water & drug recalls (pathogens, heavy metals, allergens) and extreme Copernicus CAMS pollen spikes.',
      true,
      'medium',
      100
    ),
    severe_weather: makeRule(
      'severe_weather',
      'hazards',
      '🌩️',
      'Severe Weather, Wind & Extreme Temps',
      'Official NOAA NWS warnings, high wind gusts, low visibility, and extreme heat/freeze alerts.',
      true,
      'medium',
      100
    ),
    flood_dam_risk: makeRule(
      'flood_dam_risk',
      'hazards',
      '🌊',
      'Flood Zones & Dam Inundation',
      'Official NOAA NWS flood, flash flood, and dam hazard warnings.',
      true,
      'high',
      100
    ),
    cbrn_hazard: makeRule(
      'cbrn_hazard',
      'hazards',
      '☢️',
      'CBRN / Chemical Plume & Fallout',
      'Manual CBRN plume simulation alerts (no automated public feed).',
      false,
      'medium',
      150,
      { enabled: false, intervalMinutes: 15, maxRepeats: 6, stopOnAck: true }
    ),
    toxic_chemical_site: makeRule(
      'toxic_chemical_site',
      'hazards',
      '🧪',
      'Toxic / Superfund / Chemical Spraying',
      'Proximity warning for EPA Superfund, toxic hazard, or spraying corridors.',
      false,
      'medium',
      15
    ),

    // 3. Airspace, Drones & Maritime
    aircraft_proximity: makeRule(
      'aircraft_proximity',
      'airspace',
      '✈️',
      'Planes / ADS-B Aircraft Within Range',
      'Live tracked airplanes entering your configured radius & altitude ceiling.',
      true,
      'medium',
      15
    ),
    aircraft_loiter: makeRule(
      'aircraft_loiter',
      'airspace',
      '🛸',
      'Loitering / ISR / Low-Slow Aircraft',
      'Low-altitude or circling surveillance aircraft near your anchor.',
      true,
      'high',
      25
    ),
    drone_proximity: makeRule(
      'drone_proximity',
      'airspace',
      '🚁',
      'Drones / UAV Telemetry Within Range',
      'Active UAV/drone telemetry tracks detected inside your perimeter.',
      true,
      'medium',
      10,
      { enabled: true, intervalMinutes: 10, maxRepeats: 3, stopOnAck: true }
    ),
    drone_dock_activity: makeRule(
      'drone_dock_activity',
      'airspace',
      '📡',
      'Autonomous DFR Drone Docks Nearby',
      'DFR / autonomous drone deployment docks within proximity.',
      false,
      'low',
      15
    ),
    aviation_facility: makeRule(
      'aviation_facility',
      'airspace',
      '🛫',
      'Airports, Helipads & Airfields',
      'Proximity to active runways, helipads, or controlled airspace hubs.',
      false,
      'low',
      20
    ),
    maritime_ais: makeRule(
      'maritime_ais',
      'airspace',
      '🚢',
      'Maritime Vessels & AIS Tracks',
      'Tracked vessels entering coastal/port monitoring radius.',
      false,
      'medium',
      50
    ),

    // 4. Security, Crime & Surveillance
    crime_hotspot: makeRule(
      'crime_hotspot',
      'security',
      '🚨',
      'Violent Crime Clusters & Live Dispatch',
      'Live crime incidents or high-severity incident clusters nearby.',
      true,
      'high',
      25
    ),
    alpr_camera: makeRule(
      'alpr_camera',
      'security',
      '📸',
      'ALPR / Flock & Surveillance Cameras',
      'On-demand nearby scan only — fixed camera nodes do not auto-alert.',
      false,
      'high',
      5
    ),
    geofence_breach: makeRule(
      'geofence_breach',
      'security',
      '🛡️',
      'Custom Geofence Perimeter Breach',
      'Live track entry into user-drawn SPHINX geofence polygons.',
      true,
      'medium',
      25,
      { enabled: true, intervalMinutes: 10, maxRepeats: 4, stopOnAck: true }
    ),
    acoustic_event: makeRule(
      'acoustic_event',
      'security',
      '🔊',
      'Acoustic Signature / Blast Detection',
      'Manual / local acoustic sensor module only.',
      false,
      'high',
      25
    ),
    cyber_attack: makeRule(
      'cyber_attack',
      'security',
      '☣️',
      'Cyber Infrastructure & CISA KEV Advisories',
      'Live CISA Known Exploited Vulnerabilities (KEV) added in the last 72 hours.',
      false,
      'high',
      500
    ),
    road_closure: makeRule(
      'road_closure',
      'security',
      '🚧',
      'Road Closures, Blockades & Traffic',
      'Active route closures or arterial chokepoints obstructing egress.',
      true,
      'medium',
      20
    ),
    community_report: makeRule(
      'community_report',
      'security',
      '📣',
      'Verified Community & Citizen Recon',
      'Peer-reported field hazards, checkpoints, or situational reports.',
      false,
      'medium',
      25
    ),

    // 5. Critical Infrastructure & Defense
    grid_outage: makeRule(
      'grid_outage',
      'infrastructure',
      '🔌',
      'Power Grid / ISP / Cloud Outages',
      'Live ORNL ODIN county power outages & Georgia Tech IODA internet outage alerts.',
      false,
      'medium',
      250
    ),
    power_infrastructure: makeRule(
      'power_infrastructure',
      'infrastructure',
      '🏭',
      'Power Plants & Substations',
      'High-voltage substations or generation assets within range.',
      false,
      'low',
      15
    ),
    cell_tower_signal: makeRule(
      'cell_tower_signal',
      'infrastructure',
      '📶',
      'Cellular / RF Tower Nodes',
      'Watchtower cellular/RF nodes detected inside local sector.',
      false,
      'low',
      5
    ),
    subsea_datacenter: makeRule(
      'subsea_datacenter',
      'infrastructure',
      '🌐',
      'Data Centers & Subsea Cable Landings',
      'Internet exchange data centers & submarine cable landing stations.',
      false,
      'low',
      30
    ),
    military_defense_asset: makeRule(
      'military_defense_asset',
      'infrastructure',
      '🎖️',
      'Military Bases, Bunkers & Radars',
      'Tracked defense installations, NEXRAD/military radars & bunkers.',
      false,
      'medium',
      40
    ),

    // 6. Terrain, Emergency & Survival
    emergency_medical: makeRule(
      'emergency_medical',
      'terrain',
      '🏥',
      'Hospitals, Fire & Emergency Shelters',
      'Nearest trauma/medical, fire, police, and civil shelter facilities.',
      false,
      'low',
      25
    ),
    water_spring_foraging: makeRule(
      'water_spring_foraging',
      'terrain',
      '💧',
      'Natural Springs, Aqueducts & Flora',
      'Potable natural springs, aquifers, and medicinal foraging corridors.',
      false,
      'low',
      25
    ),
    outdoor_recreation: makeRule(
      'outdoor_recreation',
      'terrain',
      '🏕️',
      'Trails, Campsites, Public Lands & Ski',
      'BLM/public lands, backcountry campsites, trails & alpine resorts.',
      false,
      'low',
      25
    ),
    atlas_obscura: makeRule(
      'atlas_obscura',
      'terrain',
      '🧭',
      'Atlas Obscura & Field Waypoints',
      'Unusual waypoints and field reconnaissance points of interest.',
      false,
      'low',
      25
    ),
    system_tactical: makeRule(
      'system_tactical',
      'terrain',
      '🧠',
      'SPHINX System & Command Advisories',
      'Dispatcher drills, sensor status, and Maya Neural Voice system alerts.',
      true,
      'low',
      500
    ),
  };
}

export function createDefaultAlertPreferences(): AlertPreferences {
  return {
    enabled: true,
    quietHours: {
      enabled: false,
      startHour: 22,
      endHour: 7,
      criticalOverridesQuietHours: true,
    },
    cooldownSeconds: 300,
    referenceMode: 'home',
    earthquakeMinMagnitude: 4.5,
    windGustAlertKnots: 35,
    reminders: {
      globalEnabled: true,
      defaultIntervalMinutes: 15,
      defaultMaxRepeats: 3,
      defaultStopOnAck: true,
    },
    solar: {
      skinType: 'III',
      preWindowLeadMinutes: 30,
      closingWarningMinutes: 15,
      targetMinutesOverride: null,
      completedDateIso: null,
      spectralBands: createDefaultSpectralBandAlerts(),
      completedBandDatesIso: {},
    },
    weatherBriefing: {
      enabled: true,
      voiceEnabled: true,
      scheduleMode: 'morning_evening',
      morningHour: 8,
      eveningHour: 18,
      notifyOnPrecipitation: true,
      notifyOnConditionShift: true,
      tempUnit: 'F',
    },
    thresholds: {
      earthquakeMinMagnitude: 4.5,
      windGustAlertKnots: 35,
      uvBurnAlertIndex: 7,
      aqiAlertThreshold: 101,
      aircraftMaxAltitudeFt: 18000,
      extremeTempHighC: 39,
      extremeTempLowC: -12,
    },
    channels: {
      in_app: { enabled: true, minSeverity: 'low' },
      browser: { enabled: true, minSeverity: 'medium' },
      mobile_native: { enabled: true, minSeverity: 'medium' },
      maya_voice: { enabled: true, minSeverity: 'high' },
      email: { enabled: false, minSeverity: 'high', recipients: [] },
      sms: { enabled: false, minSeverity: 'critical', recipients: [], provider: 'textbelt', textbeltApiKey: '' },
      discord: { enabled: false, minSeverity: 'high', webhookUrl: '' },
      slack: { enabled: false, minSeverity: 'high', webhookUrl: '' },
      telegram: { enabled: false, minSeverity: 'high', botToken: '', chatId: '' },
      web_push: { enabled: false, minSeverity: 'medium', subscriptions: [] },
      ntfy: { enabled: false, minSeverity: 'medium', topicUrl: '', authToken: '', priorityOverride: 'auto' },
      pushover: { enabled: false, minSeverity: 'high', appToken: '', userKey: '', emergencyBypassDnd: true, sound: 'siren' },
      webhook: { enabled: false, minSeverity: 'medium', url: '', secret: '' },
    },
    rules: createDefaultRules(),
  };
}

function mergeRules(
  defaults: Record<AlertCategory, AlertRuleConfig>,
  loaded: Record<string, any> | undefined
): Record<AlertCategory, AlertRuleConfig> {
  const merged = { ...defaults };
  if (!loaded || typeof loaded !== 'object') return merged;
  for (const key of Object.keys(defaults) as AlertCategory[]) {
    const prev = loaded[key];
    if (prev && typeof prev === 'object') {
      merged[key] = {
        ...defaults[key],
        ...prev,
        domain: defaults[key].domain,
        description: defaults[key].description,
        icon: defaults[key].icon,
        reminder: {
          ...defaults[key].reminder,
          ...(prev.reminder || {}),
        },
      };
    }
  }
  return merged;
}

function extractPointCoords(item: any): { lat: number; lng: number; props: any } | null {
  if (!item || typeof item !== 'object') return null;

  // GeoJSON Feature or Geometry
  const geom = item.geometry;
  if (geom) {
    if (geom.type === 'Point' && Array.isArray(geom.coordinates) && geom.coordinates.length >= 2) {
      const lng = Number(geom.coordinates[0]);
      const lat = Number(geom.coordinates[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng, props: item.properties || item };
      }
    }
    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0]?.[0])) {
      const lng = Number(geom.coordinates[0][0][0]);
      const lat = Number(geom.coordinates[0][0][1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng, props: item.properties || item };
      }
    }
    if (geom.type === 'LineString' && Array.isArray(geom.coordinates?.[0])) {
      const lng = Number(geom.coordinates[0][0]);
      const lat = Number(geom.coordinates[0][1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng, props: item.properties || item };
      }
    }
  }

  // Direct coordinate array
  if (Array.isArray(item.coordinates) && item.coordinates.length >= 2) {
    const lng = Number(item.coordinates[0]);
    const lat = Number(item.coordinates[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng, props: item };
    }
  }

  // Flat lat/lon or latitude/longitude objects
  const lat = Number(item.lat ?? item.latitude);
  const lng = Number(item.lng ?? item.lon ?? item.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
    return { lat, lng, props: item.properties || item };
  }

  return null;
}

class AlertDispatchEngine {
  private prefs: AlertPreferences = createDefaultAlertPreferences();
  private history: DispatchedAlertRecord[] = [];
  private cooldownMap = new Map<string, number>();
  private sunMilestonesSent: Record<string, number> = {};
  private subscribers = new Set<() => void>();
  private mayaVoiceListeners = new Set<(record: DispatchedAlertRecord) => void>();
  private jumpListeners = new Set<(coords: { lat: number; lng: number }, alertId?: string) => void>();
  private initialized = false;
  private storageListenerBound = false;
  private storageError: string | null = null;
  private cloudSyncState: AlertCloudSyncState = createDefaultCloudSyncState();
  private homeLocationContext: { lat: number; lon: number; zoom?: number } = { lat: 39.8283, lon: -98.5795, zoom: 4.2 };
  private cloudPushTimer: ReturnType<typeof setTimeout> | null = null;
  private nwsFetchMap = new Map<string, number>();
  private weatherUpdateFetchMap = new Map<string, number>();
  private lastLiveWeatherReading: { tempC: number; pressureHpa: number; weatherCode: number; timestamp: number } | null = null;
  private lastSpaceWeatherFetchAt = 0;

  private hydratePrefsFromRaw(parsed: any): AlertPreferences {
    const def = createDefaultAlertPreferences();
    if (!parsed || typeof parsed !== 'object') return def;
    const eqMag = parsed.thresholds?.earthquakeMinMagnitude ?? parsed.earthquakeMinMagnitude ?? def.earthquakeMinMagnitude;
    const windKt = parsed.thresholds?.windGustAlertKnots ?? parsed.windGustAlertKnots ?? def.windGustAlertKnots;
    const rawEmailList = Array.isArray(parsed.channels?.email?.recipients)
      ? parsed.channels.email.recipients.join(',')
      : String(parsed.channels?.email?.recipients || '');
    const rawSmsList = Array.isArray(parsed.channels?.sms?.recipients)
      ? parsed.channels.sms.recipients.join(',')
      : String(parsed.channels?.sms?.recipients || '');

    return {
      ...def,
      ...parsed,
      earthquakeMinMagnitude: eqMag,
      windGustAlertKnots: windKt,
      quietHours: { ...def.quietHours, ...(parsed.quietHours || {}) },
      reminders: { ...def.reminders, ...(parsed.reminders || {}) },
      solar: {
        ...def.solar,
        ...(parsed.solar || {}),
        spectralBands: {
          nir: { ...def.solar.spectralBands.nir, ...(parsed.solar?.spectralBands?.nir || {}) },
          blue: { ...def.solar.spectralBands.blue, ...(parsed.solar?.spectralBands?.blue || {}) },
          uva: { ...def.solar.spectralBands.uva, ...(parsed.solar?.spectralBands?.uva || {}) },
          uvb: { ...def.solar.spectralBands.uvb, ...(parsed.solar?.spectralBands?.uvb || {}) },
        },
        completedBandDatesIso: {
          ...(def.solar.completedBandDatesIso || {}),
          ...(parsed.solar?.completedBandDatesIso || {}),
        },
      },
      weatherBriefing: { ...def.weatherBriefing, ...(parsed.weatherBriefing || {}) },
      thresholds: {
        ...def.thresholds,
        ...(parsed.thresholds || {}),
        earthquakeMinMagnitude: eqMag,
        windGustAlertKnots: windKt,
      },
      channels: {
        in_app: { ...def.channels.in_app, ...(parsed.channels?.in_app || {}) },
        browser: { ...def.channels.browser, ...(parsed.channels?.browser || {}) },
        mobile_native: { ...def.channels.mobile_native, ...(parsed.channels?.mobile_native || {}) },
        maya_voice: { ...def.channels.maya_voice, ...(parsed.channels?.maya_voice || {}) },
        email: {
          ...def.channels.email,
          ...(parsed.channels?.email || {}),
          recipients: parseEmailRecipients(rawEmailList).valid,
        },
        sms: {
          ...def.channels.sms,
          ...(parsed.channels?.sms || {}),
          recipients: parsePhoneRecipients(rawSmsList).valid,
        },
        discord: { ...def.channels.discord, ...(parsed.channels?.discord || {}) },
        slack: { ...def.channels.slack, ...(parsed.channels?.slack || {}) },
        telegram: { ...def.channels.telegram, ...(parsed.channels?.telegram || {}) },
        web_push: {
          ...def.channels.web_push,
          ...(parsed.channels?.web_push || {}),
          subscriptions: Array.isArray(parsed.channels?.web_push?.subscriptions)
            ? parsed.channels.web_push.subscriptions
            : [],
        },
        ntfy: { ...def.channels.ntfy, ...(parsed.channels?.ntfy || {}) },
        pushover: { ...def.channels.pushover, ...(parsed.channels?.pushover || {}) },
        webhook: { ...def.channels.webhook, ...(parsed.channels?.webhook || {}) },
      },
      rules: mergeRules(def.rules, parsed.rules),
    };
  }

  private loadFromStorageInternal() {
    if (typeof window === 'undefined') return;
    try {
      const rawPrefs = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (rawPrefs) {
        this.prefs = this.hydratePrefsFromRaw(JSON.parse(rawPrefs));
      }
      const rawHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (rawHistory) {
        const parsedH = JSON.parse(rawHistory);
        if (Array.isArray(parsedH)) this.history = parsedH.slice(0, 250);
      }
      const rawSun = window.localStorage.getItem(SUN_MILESTONE_STORAGE_KEY);
      if (rawSun) {
        const parsedSun = JSON.parse(rawSun);
        if (parsedSun && typeof parsedSun === 'object') {
          this.sunMilestonesSent = parsedSun;
        }
      }
      const rawSync = window.localStorage.getItem(SYNC_STORAGE_KEY);
      if (rawSync) {
        const parsedSync = JSON.parse(rawSync);
        if (parsedSync && typeof parsedSync === 'object' && parsedSync.profileId && parsedSync.syncToken) {
          this.cloudSyncState = {
            ...createDefaultCloudSyncState(),
            ...parsedSync,
            syncStatus: parsedSync.syncStatus === 'syncing' ? 'idle' : (parsedSync.syncStatus || 'idle'),
          };
        }
      } else {
        window.localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(this.cloudSyncState));
      }
      this.storageError = null;
    } catch (err: any) {
      this.storageError = err?.message || 'Unable to read alert settings from localStorage.';
    }
  }

  private ensureLoaded() {
    if (typeof window === 'undefined') return;
    if (!this.storageListenerBound) {
      this.storageListenerBound = true;
      window.addEventListener('storage', (ev) => {
        if (
          ev.key === PREFS_STORAGE_KEY ||
          ev.key === HISTORY_STORAGE_KEY ||
          ev.key === SUN_MILESTONE_STORAGE_KEY ||
          ev.key === SYNC_STORAGE_KEY
        ) {
          this.loadFromStorageInternal();
          this.notify();
        }
      });
    }
    if (this.initialized) return;
    this.initialized = true;
    this.loadFromStorageInternal();
    try {
      const scrubKey = 'sphinx_alert_scrub_mock_v1';
      if (!window.localStorage.getItem(scrubKey)) {
        window.localStorage.setItem(scrubKey, '1');
        const before = this.history.length;
        const removedIds: string[] = [];
        this.history = this.history.filter((rec) => {
          const isLegacyMock =
            rec.id?.startsWith('crime_cluster_') ||
            isExpandedKansasPlaceholder(rec.targetCoords);
          if (isLegacyMock) removedIds.push(rec.id);
          return !isLegacyMock;
        });
        for (const id of removedIds) {
          tacticalSentinel.clearAlert(id);
        }
        if (this.history.length !== before) {
          this.persistHistory();
        }
      }
      const staticPoiScrubKey = 'sphinx_alert_scrub_static_poi_v2';
      if (!window.localStorage.getItem(staticPoiScrubKey)) {
        window.localStorage.setItem(staticPoiScrubKey, '1');
        const disabledSet = new Set<AlertCategory>([
          ...STATIC_POI_ALERT_CATEGORIES,
          ...UNWIRED_MANUAL_ALERT_CATEGORIES,
        ]);
        let prefsChanged = false;
        const nextRules = { ...this.prefs.rules };
        for (const cat of disabledSet) {
          if (nextRules[cat]?.enabled) {
            nextRules[cat] = { ...nextRules[cat], enabled: false };
            prefsChanged = true;
          }
        }
        if (prefsChanged) {
          this.prefs = { ...this.prefs, rules: nextRules };
          this.persistPrefs(true);
        }
        const beforeHist = this.history.length;
        const removedStaticIds: string[] = [];
        this.history = this.history.filter((rec) => {
          if (STATIC_POI_ALERT_CATEGORIES.includes(rec.category)) {
            removedStaticIds.push(rec.id);
            return false;
          }
          return true;
        });
        for (const id of removedStaticIds) {
          tacticalSentinel.clearAlert(id);
        }
        if (this.history.length !== beforeHist) {
          this.persistHistory();
        }
      }
    } catch {}
  }

  public reloadFromStorage() {
    this.initialized = true;
    this.loadFromStorageInternal();
    this.notify();
  }

  public getStorageError(): string | null {
    return this.storageError;
  }

  private persistCloudSyncState() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(this.cloudSyncState));
    } catch {}
  }

  private scheduleCloudSyncPush() {
    if (typeof window === 'undefined') return;
    if (!this.cloudSyncState.cloudSyncEnabled && !this.cloudSyncState.backgroundMonitoringEnabled) return;
    if (this.cloudPushTimer) clearTimeout(this.cloudPushTimer);
    this.cloudPushTimer = setTimeout(() => {
      this.cloudPushTimer = null;
      this.pushCloudSync().catch(() => {});
    }, 1500);
  }

  private persistPrefs(skipCloudPush: boolean = false) {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(this.prefs));
      this.storageError = null;
    } catch (err: any) {
      this.storageError = err?.message || 'Browser blocked saving alert preferences to localStorage.';
    }
    if (!skipCloudPush) {
      this.scheduleCloudSyncPush();
    }
  }

  private persistHistory() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(this.history.slice(0, 250)));
    } catch {}
  }

  private persistSunMilestones(activeDateIso?: string) {
    if (typeof window === 'undefined') return;
    try {
      const today = activeDateIso || getLocalDateIso();
      const pruned: Record<string, number> = {};
      for (const [k, v] of Object.entries(this.sunMilestonesSent)) {
        if (k.startsWith(today)) pruned[k] = v;
      }
      this.sunMilestonesSent = pruned;
      window.localStorage.setItem(SUN_MILESTONE_STORAGE_KEY, JSON.stringify(pruned));
    } catch {}
  }

  private notify() {
    this.subscribers.forEach((cb) => {
      try {
        cb();
      } catch {}
    });
  }

  public subscribe(cb: () => void): () => void {
    this.ensureLoaded();
    this.subscribers.add(cb);
    return () => {
      this.subscribers.delete(cb);
    };
  }

  public subscribePreferences(cb: (prefs: AlertPreferences) => void): () => void {
    this.ensureLoaded();
    const wrapped = () => cb(this.prefs);
    this.subscribers.add(wrapped);
    return () => {
      this.subscribers.delete(wrapped);
    };
  }

  public subscribeMayaVoice(cb: (record: DispatchedAlertRecord) => void): () => void {
    this.mayaVoiceListeners.add(cb);
    return () => {
      this.mayaVoiceListeners.delete(cb);
    };
  }

  public subscribeAlertJump(cb: (coords: { lat: number; lng: number }, alertId?: string) => void): () => void {
    this.jumpListeners.add(cb);
    return () => {
      this.jumpListeners.delete(cb);
    };
  }

  public getPreferences(): AlertPreferences {
    this.ensureLoaded();
    return this.prefs;
  }

  public updatePreferences(partial: Partial<AlertPreferences>) {
    this.ensureLoaded();
    const nextThresholds = {
      ...this.prefs.thresholds,
      ...(partial.thresholds || {}),
      ...(typeof partial.earthquakeMinMagnitude === 'number' ? { earthquakeMinMagnitude: partial.earthquakeMinMagnitude } : {}),
      ...(typeof partial.windGustAlertKnots === 'number' ? { windGustAlertKnots: partial.windGustAlertKnots } : {}),
    };
    this.prefs = {
      ...this.prefs,
      ...partial,
      reminders: { ...this.prefs.reminders, ...(partial.reminders || {}) },
      solar: {
        ...this.prefs.solar,
        ...(partial.solar || {}),
        spectralBands: {
          ...(this.prefs.solar.spectralBands || createDefaultSpectralBandAlerts()),
          ...(partial.solar?.spectralBands || {}),
        },
        completedBandDatesIso: {
          ...(this.prefs.solar.completedBandDatesIso || {}),
          ...(partial.solar?.completedBandDatesIso || {}),
        },
      },
      thresholds: nextThresholds,
      earthquakeMinMagnitude: nextThresholds.earthquakeMinMagnitude,
      windGustAlertKnots: nextThresholds.windGustAlertKnots,
    };
    this.persistPrefs();
    this.notify();
  }

  public updateRule(category: AlertCategory, partial: Partial<AlertRuleConfig>) {
    this.ensureLoaded();
    const existing = this.prefs.rules[category] || createDefaultRules()[category];
    this.prefs = {
      ...this.prefs,
      rules: {
        ...this.prefs.rules,
        [category]: {
          ...existing,
          ...partial,
          reminder: {
            ...existing.reminder,
            ...(partial.reminder || {}),
          },
        },
      },
    };
    this.persistPrefs();
    this.notify();
  }

  public updateRuleReminder(category: AlertCategory, partial: Partial<AlertReminderConfig>) {
    this.ensureLoaded();
    const existing = this.prefs.rules[category] || createDefaultRules()[category];
    this.updateRule(category, {
      reminder: {
        ...existing.reminder,
        ...partial,
      },
    });
  }

  public applyReminderSettingsToAll(
    intervalMinutes: number,
    enabled: boolean,
    maxRepeats: number,
    onlyEnabledRules: boolean = true
  ) {
    this.ensureLoaded();
    const nextRules = { ...this.prefs.rules };
    for (const key of Object.keys(nextRules) as AlertCategory[]) {
      const r = nextRules[key];
      if (onlyEnabledRules && !r.enabled) continue;
      nextRules[key] = {
        ...r,
        reminder: {
          ...r.reminder,
          enabled,
          intervalMinutes,
          maxRepeats,
        },
      };
    }
    this.prefs = {
      ...this.prefs,
      reminders: {
        ...this.prefs.reminders,
        globalEnabled: enabled || this.prefs.reminders.globalEnabled,
        defaultIntervalMinutes: intervalMinutes,
        defaultMaxRepeats: maxRepeats,
      },
      rules: nextRules,
    };
    this.persistPrefs();
    this.notify();
  }

  public setDomainRulesEnabled(domain: AlertDomain | 'all', enabled: boolean) {
    this.ensureLoaded();
    const nextRules = { ...this.prefs.rules };
    for (const key of Object.keys(nextRules) as AlertCategory[]) {
      const r = nextRules[key];
      if (!isAutomaticAlertCategory(key)) {
        if (r.enabled) nextRules[key] = { ...r, enabled: false };
        continue;
      }
      if (domain === 'all' || r.domain === domain) {
        nextRules[key] = { ...r, enabled };
      }
    }
    this.prefs = { ...this.prefs, rules: nextRules };
    this.persistPrefs();
    this.notify();
  }

  public exportPreferencesJson(): string {
    this.ensureLoaded();
    return JSON.stringify(this.prefs, null, 2);
  }

  public importPreferencesJson(raw: string): { ok: boolean; error?: string } {
    this.ensureLoaded();
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.channels || !parsed.rules) {
        return { ok: false, error: 'Invalid SPHINX alert configuration JSON.' };
      }
      this.prefs = this.hydratePrefsFromRaw(parsed);
      this.persistPrefs();
      this.notify();
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to parse configuration JSON.' };
    }
  }

  public resetPreferencesToDefaults() {
    this.ensureLoaded();
    this.prefs = createDefaultAlertPreferences();
    this.persistPrefs();
    this.notify();
  }

  public updateChannel<K extends AlertChannelId>(
    channelId: K,
    partial: Partial<AlertPreferences['channels'][K]>
  ) {
    this.ensureLoaded();
    this.prefs = {
      ...this.prefs,
      channels: {
        ...this.prefs.channels,
        [channelId]: { ...this.prefs.channels[channelId], ...partial },
      },
    };
    this.persistPrefs();
    this.notify();
  }

  public getHistory(): DispatchedAlertRecord[] {
    this.ensureLoaded();
    return [...this.history];
  }

  public getUnreadCount(): number {
    this.ensureLoaded();
    return this.history.filter((a) => !a.acknowledged).length;
  }

  public acknowledgeAlert(id: string) {
    this.ensureLoaded();
    this.history = this.history.map((a) => (a.id === id ? { ...a, acknowledged: true } : a));
    tacticalSentinel.clearAlert(id);
    this.persistHistory();
    this.notify();
  }

  public snoozeAlert(id: string, minutes: number = 15) {
    this.ensureLoaded();
    const until = Date.now() + Math.max(1, minutes) * 60_000;
    this.history = this.history.map((a) =>
      a.id === id ? { ...a, snoozedUntil: until } : a
    );
    tacticalSentinel.clearAlert(id);
    this.persistHistory();
    this.notify();
  }

  public snoozeAllActiveAlerts(minutes: number = 15): number {
    this.ensureLoaded();
    const until = Date.now() + Math.max(1, minutes) * 60_000;
    let count = 0;
    this.history = this.history.map((a) => {
      if (!a.acknowledged) {
        count += 1;
        return { ...a, snoozedUntil: until };
      }
      return a;
    });
    tacticalSentinel.clearAllAlerts();
    this.persistHistory();
    this.notify();
    return count;
  }

  public acknowledgeAll() {
    this.ensureLoaded();
    this.history = this.history.map((a) => ({ ...a, acknowledged: true }));
    tacticalSentinel.clearAllAlerts();
    this.persistHistory();
    this.notify();
  }

  public clearHistory() {
    this.ensureLoaded();
    this.history = [];
    this.persistHistory();
    this.notify();
  }

  /**
   * Removes unacknowledged placeholder Kansas alerts, legacy synthetic crime alerts,
   * and (when switching Homes) stale unacknowledged location alerts from prior Home Locations.
   */
  public purgePlaceholderAlerts(newHome?: { lat: number; lon: number }): number {
    this.ensureLoaded();
    const before = this.history.length;
    const removedIds: string[] = [];
    const locationBoundCategories = new Set<AlertCategory>([
      'optimal_sun_window',
      'circadian_sunrise_sunset',
      'severe_weather',
      'uv_burn_risk',
      'crime_hotspot',
    ]);

    this.history = this.history.filter((rec) => {
      const isMockOrKansas =
        !rec.acknowledged &&
        (isExpandedKansasPlaceholder(rec.targetCoords) || rec.id?.startsWith('crime_cluster_'));
      const isOldHomeAlert =
        Boolean(newHome) &&
        !rec.acknowledged &&
        locationBoundCategories.has(rec.category) &&
        Boolean(rec.targetCoords) &&
        TacticalSentinelEngineDistance(
          newHome!.lat,
          newHome!.lon,
          rec.targetCoords!.lat,
          rec.targetCoords!.lng
        ) > 50_000;
      const shouldDrop = isMockOrKansas || isOldHomeAlert;
      if (shouldDrop) removedIds.push(rec.id);
      return !shouldDrop;
    });

    if (newHome) {
      tacticalSentinel.clearAllAlerts();
    } else {
      for (const id of removedIds) {
        tacticalSentinel.clearAlert(id);
      }
    }

    const today = getLocalDateIso();
    let clearedMilestones = false;
    for (const key of Object.keys(this.sunMilestonesSent)) {
      if (key.startsWith(`${today}:`)) {
        delete this.sunMilestonesSent[key];
        clearedMilestones = true;
      }
    }
    if (clearedMilestones) {
      this.persistSunMilestones();
    }

    const removedCount = before - this.history.length;
    if (removedCount > 0) {
      this.persistHistory();
    }
    if (removedCount > 0 || clearedMilestones || newHome) {
      this.notify();
    }
    return removedCount;
  }

  public isSunCompletedToday(): boolean {
    this.ensureLoaded();
    return this.prefs.solar.completedDateIso === getLocalDateIso();
  }

  public markSunExposureCompleteToday() {
    this.ensureLoaded();
    const today = getLocalDateIso();
    this.prefs = {
      ...this.prefs,
      solar: {
        ...this.prefs.solar,
        completedDateIso: today,
      },
    };
    this.history = this.history.map((h) =>
      h.category === 'optimal_sun_window' ? { ...h, acknowledged: true } : h
    );
    tacticalSentinel.clearAlert('sun_window_active');
    tacticalSentinel.clearAlert(`sun_pre_${today}`);
    tacticalSentinel.clearAlert(`sun_open_${today}`);
    tacticalSentinel.clearAlert(`sun_close_${today}`);
    this.persistPrefs();
    this.persistHistory();
    this.notify();
  }

  public getSpectralBandWindows(
    lat: number,
    lon: number,
    now?: Date
  ): Record<SpectralBandId, SpectralBandWindow> {
    this.ensureLoaded();
    return computeSpectralBandWindows({
      lat,
      lon,
      preWindowLeadMinutes: this.prefs.solar.preWindowLeadMinutes,
      closingWarningMinutes: this.prefs.solar.closingWarningMinutes,
      now,
    });
  }

  public updateSpectralBandAlert(
    band: SpectralBandId,
    partial: Partial<SpectralBandAlertConfig>
  ) {
    this.ensureLoaded();
    const defaults = createDefaultSpectralBandAlerts();
    const existingBands = this.prefs.solar.spectralBands || defaults;
    const current = existingBands[band] || defaults[band];
    const nextBandCfg: SpectralBandAlertConfig = { ...current, ...partial };
    const armOptimalRule =
      nextBandCfg.enabled && !this.prefs.rules.optimal_sun_window?.enabled;

    this.prefs = {
      ...this.prefs,
      ...(nextBandCfg.enabled ? { enabled: true } : {}),
      ...(nextBandCfg.enabled && nextBandCfg.reminderEnabled
        ? { reminders: { ...this.prefs.reminders, globalEnabled: true } }
        : {}),
      rules: armOptimalRule
        ? {
            ...this.prefs.rules,
            optimal_sun_window: {
              ...this.prefs.rules.optimal_sun_window,
              enabled: true,
            },
          }
        : this.prefs.rules,
      solar: {
        ...this.prefs.solar,
        spectralBands: {
          ...existingBands,
          [band]: nextBandCfg,
        },
      },
    };
    this.persistPrefs();
    this.notify();
  }

  public setAllSpectralBandAlerts(partial: Partial<SpectralBandAlertConfig>) {
    this.ensureLoaded();
    const defaults = createDefaultSpectralBandAlerts();
    const existingBands = this.prefs.solar.spectralBands || defaults;
    const nextBands = { ...existingBands };
    let anyEnabled = false;
    let anyReminder = false;

    for (const band of SPECTRAL_BAND_ORDER) {
      const merged: SpectralBandAlertConfig = {
        ...(existingBands[band] || defaults[band]),
        ...partial,
      };
      nextBands[band] = merged;
      if (merged.enabled) anyEnabled = true;
      if (merged.enabled && merged.reminderEnabled) anyReminder = true;
    }

    const armOptimalRule =
      anyEnabled && !this.prefs.rules.optimal_sun_window?.enabled;

    this.prefs = {
      ...this.prefs,
      ...(anyEnabled ? { enabled: true } : {}),
      ...(anyReminder
        ? { reminders: { ...this.prefs.reminders, globalEnabled: true } }
        : {}),
      rules: armOptimalRule
        ? {
            ...this.prefs.rules,
            optimal_sun_window: {
              ...this.prefs.rules.optimal_sun_window,
              enabled: true,
            },
          }
        : this.prefs.rules,
      solar: {
        ...this.prefs.solar,
        spectralBands: nextBands,
      },
    };
    this.persistPrefs();
    this.notify();
  }

  public isSpectralBandCompletedToday(band: SpectralBandId, dateIso?: string): boolean {
    this.ensureLoaded();
    const targetIso = dateIso || getLocalDateIso();
    return this.prefs.solar.completedBandDatesIso?.[band] === targetIso;
  }

  public markSpectralBandCompletedToday(band: SpectralBandId, dateIso?: string) {
    this.ensureLoaded();
    const today = dateIso || getLocalDateIso();
    this.prefs = {
      ...this.prefs,
      solar: {
        ...this.prefs.solar,
        completedBandDatesIso: {
          ...(this.prefs.solar.completedBandDatesIso || {}),
          [band]: today,
        },
      },
    };
    const ids = [`band_${band}_pre_${today}`, `band_${band}_open_${today}`, `band_${band}_close_${today}`];
    this.history = this.history.map((h) =>
      ids.includes(h.id) ? { ...h, acknowledged: true } : h
    );
    ids.forEach((id) => tacticalSentinel.clearAlert(id));
    this.persistPrefs();
    this.persistHistory();
    this.notify();
  }

  public clearSpectralBandCompletedToday(band: SpectralBandId) {
    this.ensureLoaded();
    const nextMap = { ...(this.prefs.solar.completedBandDatesIso || {}) };
    delete nextMap[band];
    this.prefs = {
      ...this.prefs,
      solar: {
        ...this.prefs.solar,
        completedBandDatesIso: nextMap,
      },
    };
    this.persistPrefs();
    this.notify();
  }

  public clearSunExposureCompleteToday() {
    this.ensureLoaded();
    this.prefs = {
      ...this.prefs,
      solar: {
        ...this.prefs.solar,
        completedDateIso: null,
      },
    };
    this.persistPrefs();
    this.notify();
  }

  public getSunWindowSnapshot(
    lat: number,
    lon: number,
    cloudCoverPct: number = 0,
    liveUvIndex?: number | null
  ): OptimalSunWindowSummary {
    this.ensureLoaded();
    return computeOptimalSunWindow({
      lat,
      lon,
      skinType: this.prefs.solar.skinType,
      cloudCoverPct,
      liveUvIndex,
      preWindowLeadMinutes: this.prefs.solar.preWindowLeadMinutes,
      closingWarningMinutes: this.prefs.solar.closingWarningMinutes,
      targetMinutesOverride: this.prefs.solar.targetMinutesOverride,
    });
  }

  public exportHistory(format: 'json' | 'csv'): string {
    const rows = this.getHistory();
    if (format === 'json') {
      return JSON.stringify(rows, null, 2);
    }
    const header = 'id,timestamp,severity,category,title,description,distance_m,lat,lng,acknowledged,reminders,channels';
    const lines = rows.map((r) => {
      const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const chans = r.receipts.map((c) => `${c.channel}:${c.status}`).join('|');
      return [
        esc(r.id),
        esc(new Date(r.timestamp).toISOString()),
        esc(r.severity),
        esc(r.category),
        esc(r.title),
        esc(r.description),
        Math.round(r.distanceMeters || 0),
        r.targetCoords?.lat ?? '',
        r.targetCoords?.lng ?? '',
        r.acknowledged,
        r.reminderCount || 0,
        esc(chans),
      ].join(',');
    });
    return [header, ...lines].join('\n');
  }

  public getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  }

  public async ensureServiceWorkerRegistered(): Promise<boolean> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false;
    try {
      const existing = await navigator.serviceWorker.getRegistration();
      if (existing) return true;
      const isSphinxPath = window.location.pathname.startsWith('/sphinx');
      await navigator.serviceWorker
        .register(isSphinxPath ? '/sphinx/sw.js' : '/sw.js', { scope: isSphinxPath ? '/sphinx/' : '/' })
        .catch(() => navigator.serviceWorker.register('/sw.js', { scope: '/' }));
      return true;
    } catch {
      return false;
    }
  }

  public isNativeWebPushSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const buffer = new ArrayBuffer(rawData.length);
    const outputArray = new Uint8Array(buffer);
    for (let i = 0; i < rawData.length; i += 1) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  public async subscribeNativeWebPush(): Promise<{ ok: boolean; error?: string; count?: number }> {
    this.ensureLoaded();
    if (!this.isNativeWebPushSupported()) {
      return { ok: false, error: 'Native Web Push requires a modern HTTPS browser with Service Worker & Push API support.' };
    }
    try {
      const statusRes = await fetch(getAlertChannelsUrl(), { method: 'GET' });
      const statusData = await statusRes.json().catch(() => ({}));
      const vapidPublicKey = String(statusData?.providers?.vapidPublicKey || '').trim();
      if (!vapidPublicKey) {
        return {
          ok: false,
          error: 'Server VAPID keys are not configured yet. Add VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Netlify Environment Variables.',
        };
      }

      const permission =
        Notification.permission === 'granted'
          ? 'granted'
          : await Notification.requestPermission();
      if (permission !== 'granted') {
        return { ok: false, error: 'Notification permission was denied by the browser.' };
      }

      await this.ensureServiceWorkerRegistered();
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(vapidPublicKey),
        });
      }
      const json = sub.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        return { ok: false, error: 'Browser returned an incomplete push subscription.' };
      }

      const existing = Array.isArray(this.prefs.channels.web_push?.subscriptions)
        ? this.prefs.channels.web_push.subscriptions
        : [];
      const deviceLabel = /iPhone|iPad|iPod/i.test(navigator.userAgent)
        ? 'iOS Safari/PWA'
        : /Android/i.test(navigator.userAgent)
          ? 'Android Browser'
          : 'Desktop Browser';
      const nextSubs: WebPushSubscriptionRecord[] = [
        {
          endpoint: json.endpoint,
          keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
          deviceLabel,
          subscribedAt: Date.now(),
        },
        ...existing.filter((s) => s.endpoint !== json.endpoint),
      ].slice(0, 10);

      this.updateChannel('web_push', {
        enabled: true,
        subscriptions: nextSubs,
      });
      return { ok: true, count: nextSubs.length };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to enable native Web Push.' };
    }
  }

  public async unsubscribeNativeWebPush(): Promise<{ ok: boolean; error?: string }> {
    this.ensureLoaded();
    try {
      let removedEndpoint = '';
      if (this.isNativeWebPushSupported()) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          removedEndpoint = sub.endpoint;
          await sub.unsubscribe().catch(() => {});
        }
      }
      const existing = Array.isArray(this.prefs.channels.web_push?.subscriptions)
        ? this.prefs.channels.web_push.subscriptions
        : [];
      const nextSubs = removedEndpoint ? existing.filter((s) => s.endpoint !== removedEndpoint) : [];
      this.updateChannel('web_push', {
        enabled: nextSubs.length > 0 ? this.prefs.channels.web_push.enabled : false,
        subscriptions: nextSubs,
      });
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to unsubscribe Web Push.' };
    }
  }

  public generatePrivateNtfyTopicUrl(): string {
    const bytes = new Uint8Array(10);
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `https://ntfy.sh/sphinx-${hex}`;
  }

  public async checkTextbeltQuota(): Promise<{ ok: boolean; quotaRemaining: number | null; keySource?: string; error?: string }> {
    this.ensureLoaded();
    try {
      const res = await fetch(getAlertDispatchUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'textbelt_quota',
          apiKey: this.prefs.channels.sms.textbeltApiKey?.trim() || undefined,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, quotaRemaining: null, error: d?.error || `HTTP ${res.status}` };
      return {
        ok: Boolean(d.ok),
        quotaRemaining: typeof d.quotaRemaining === 'number' ? d.quotaRemaining : null,
        keySource: d.keySource,
        error: d.error,
      };
    } catch (err: any) {
      return { ok: false, quotaRemaining: null, error: err?.message || 'Alert relay unreachable' };
    }
  }

  public async detectTelegramChatId(): Promise<{ ok: boolean; chatId?: string; label?: string; error?: string }> {
    this.ensureLoaded();
    try {
      const res = await fetch(getAlertDispatchUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'telegram_detect_chat',
          botToken: this.prefs.channels.telegram.botToken?.trim() || undefined,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: d?.error || `HTTP ${res.status}` };
      if (d?.ok && d.chatId) {
        this.updateChannel('telegram', { chatId: String(d.chatId), enabled: true });
      }
      return d;
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Alert relay unreachable' };
    }
  }

  public async requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    try {
      await this.ensureServiceWorkerRegistered();
      const res = await window.Notification.requestPermission();
      this.notify();
      return res;
    } catch {
      return window.Notification.permission;
    }
  }

  public async fetchServerStatusDetail(): Promise<ServerStatusDetail> {
    const endpoint = getAlertChannelsUrl();
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 6000) : null;
    try {
      const res = await fetch(endpoint, { signal: ctrl?.signal });
      if (!res.ok) {
        return {
          reachable: false,
          endpoint,
          providers: null,
          error: `Relay returned HTTP ${res.status}`,
        };
      }
      const data = await res.json();
      return {
        reachable: true,
        endpoint,
        providers: data?.providers || null,
      };
    } catch (err: any) {
      return {
        reachable: false,
        endpoint,
        providers: null,
        error: err?.name === 'AbortError' ? 'Relay check timed out' : err?.message || 'Relay unreachable',
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  public async fetchServerChannelStatus(): Promise<ServerChannelProviders | null> {
    const detail = await this.fetchServerStatusDetail();
    return detail.providers;
  }

  private dispatchBackground(
    input: DispatchAlertInput,
    options?: { bypassCooldown?: boolean; forceTest?: boolean; existingReminderCount?: number }
  ) {
    void this.dispatchAlert(input, options).catch(() => {});
  }

  public async testSingleChannel(
    channelId: AlertChannelId,
    anchor: { lat: number; lon: number }
  ): Promise<ChannelDeliveryReceipt> {
    this.ensureLoaded();
    const record = await this.dispatchAlert(
      {
        id: `channel_test_${channelId}_${Date.now()}`,
        category: 'system_tactical',
        title: `Channel Verification: ${channelId.replace(/_/g, ' ').toUpperCase()}`,
        description: `Single-channel live delivery verification from SPHINX Alert Command Center.`,
        severity: 'high',
        distanceMeters: 0,
        targetCoords: { lat: anchor.lat, lng: anchor.lon },
        actionText: 'Verify channel receipt',
      },
      { forceTest: true, bypassCooldown: true, onlyChannel: channelId }
    );
    const hit = record?.receipts.find((r) => r.channel === channelId);
    return (
      hit || {
        channel: channelId,
        status: 'failed',
        message: 'Channel is disabled or produced no delivery receipt.',
        timestamp: Date.now(),
      }
    );
  }

  public async retryAlertDispatch(alertId: string): Promise<DispatchedAlertRecord | null> {
    this.ensureLoaded();
    const existing = this.history.find((h) => h.id === alertId);
    if (!existing) return null;
    return this.dispatchAlert(
      {
        id: existing.id,
        category: existing.category,
        title: existing.title,
        description: existing.description,
        severity: existing.severity,
        distanceMeters: existing.distanceMeters,
        targetCoords: existing.targetCoords,
        actionText: existing.actionText,
      },
      { bypassCooldown: true, forceTest: true }
    );
  }

  private isInQuietHours(): boolean {
    const q = this.prefs.quietHours;
    if (!q.enabled) return false;
    const h = new Date().getHours();
    if (q.startHour === q.endHour) return true;
    if (q.startHour < q.endHour) {
      return h >= q.startHour && h < q.endHour;
    }
    return h >= q.startHour || h < q.endHour;
  }

  public async dispatchAlert(
    input: DispatchAlertInput,
    options?: {
      bypassCooldown?: boolean;
      forceTest?: boolean;
      existingReminderCount?: number;
      onlyChannel?: AlertChannelId;
      suppressVoice?: boolean;
    }
  ): Promise<DispatchedAlertRecord | null> {
    this.ensureLoaded();
    if (!this.prefs.enabled && !options?.forceTest) return null;

    const rule = this.prefs.rules[input.category];
    if (!options?.forceTest && rule) {
      if (!rule.enabled) return null;
      if (!meetsSeverity(input.severity, rule.minSeverity)) return null;
    }

    const alertId = input.id || `${input.category}_${Date.now()}`;
    const cooldownKey = `${input.category}::${input.id || input.title}`;
    const now = Date.now();
    const cooldownMs = Math.max(10, this.prefs.cooldownSeconds) * 1000;
    if (!options?.bypassCooldown && !options?.forceTest) {
      const prevTs = this.cooldownMap.get(cooldownKey) || 0;
      if (now - prevTs < cooldownMs) return null;
    }
    this.cooldownMap.set(cooldownKey, now);

    const quietSuppressed =
      !options?.forceTest &&
      this.isInQuietHours() &&
      !(input.severity === 'critical' && this.prefs.quietHours.criticalOverridesQuietHours);

    const onlyChannel = options?.onlyChannel;
    const isTargetedChannel = (ch: AlertChannelId) => !onlyChannel || onlyChannel === ch;
    const checkSeverity = (minSev: AlertSeverity) => Boolean(options?.forceTest) || meetsSeverity(input.severity, minSev);

    const receipts: ChannelDeliveryReceipt[] = [];
    const { channels } = this.prefs;

    // 1. In-App Banner + Sound
    if (isTargetedChannel('in_app') && (onlyChannel === 'in_app' || channels.in_app.enabled)) {
      if (!onlyChannel && !checkSeverity(channels.in_app.minSeverity)) {
        receipts.push({ channel: 'in_app', status: 'skipped_severity', timestamp: now });
      } else {
        const suppressBannerSpeech =
          !onlyChannel &&
          channels.maya_voice.enabled &&
          checkSeverity(channels.maya_voice.minSeverity) &&
          this.mayaVoiceListeners.size > 0;
        tacticalSentinel.triggerAlert(
          {
            id: alertId,
            type: input.category,
            title: input.title,
            description: input.description,
            distanceMeters: input.distanceMeters,
            severity: input.severity,
            actionText: input.actionText,
            targetCoords: input.targetCoords,
            reminderCount: options?.existingReminderCount,
          },
          { suppressSpeech: suppressBannerSpeech || quietSuppressed, bypassCooldown: options?.bypassCooldown || options?.forceTest }
        );
        receipts.push({ channel: 'in_app', status: 'delivered', provider: 'sentinel_hud', timestamp: now });
      }
    }

    const prevRecord = this.history.find((h) => h.id === alertId);
    const recordDraft: DispatchedAlertRecord = {
      id: alertId,
      category: input.category,
      title: input.title,
      description: input.description,
      severity: input.severity,
      distanceMeters: input.distanceMeters,
      targetCoords: input.targetCoords,
      actionText: input.actionText,
      timestamp: prevRecord?.timestamp ?? now,
      acknowledged: false,
      receipts,
      reminderCount: options?.existingReminderCount ?? prevRecord?.reminderCount ?? 0,
      lastRemindedAt: input.isReminder ? now : prevRecord?.lastRemindedAt,
      snoozedUntil: undefined,
      isReminder: input.isReminder,
    };

    // 2. Maya Neural Voice Announcement
    const isWeatherUpdate = input.category === 'weather_update';
    const weatherVoiceAllowed =
      isWeatherUpdate && this.prefs.weatherBriefing?.voiceEnabled !== false;
    const weatherVoiceDisabled =
      options?.suppressVoice === true ||
      (isWeatherUpdate && this.prefs.weatherBriefing?.voiceEnabled === false);
    if (
      isTargetedChannel('maya_voice') &&
      !weatherVoiceDisabled &&
      (onlyChannel === 'maya_voice' || channels.maya_voice.enabled || weatherVoiceAllowed)
    ) {
      if (quietSuppressed) {
        receipts.push({ channel: 'maya_voice', status: 'skipped_quiet_hours', timestamp: now });
      } else if (!onlyChannel && !weatherVoiceAllowed && !checkSeverity(channels.maya_voice.minSeverity)) {
        receipts.push({ channel: 'maya_voice', status: 'skipped_severity', timestamp: now });
      } else {
        this.mayaVoiceListeners.forEach((cb) => {
          try {
            cb(recordDraft);
          } catch {}
        });
        receipts.push({ channel: 'maya_voice', status: 'delivered', provider: 'maya_neural_voice', timestamp: now });
      }
    }

    // 3. Browser / Desktop / PWA OS Notification
    if (isTargetedChannel('browser') && (onlyChannel === 'browser' || channels.browser.enabled)) {
      if (quietSuppressed) {
        receipts.push({ channel: 'browser', status: 'skipped_quiet_hours', timestamp: now });
      } else if (!onlyChannel && !checkSeverity(channels.browser.minSeverity)) {
        receipts.push({ channel: 'browser', status: 'skipped_severity', timestamp: now });
      } else {
        const perm = this.getBrowserNotificationPermission();
        if (perm === 'granted') {
          try {
            const rangeSuffix =
              input.distanceMeters > 0
                ? ` (${input.distanceMeters >= 1000 ? `${(input.distanceMeters / 1000).toFixed(1)} km` : `${Math.round(input.distanceMeters)} m`})`
                : '';
            const body = `${input.description}${rangeSuffix}`;
            const notifOptions: NotificationOptions & { vibrate?: number[] } = {
              body,
              icon: '/sphinx/icon-192.png',
              badge: '/sphinx/icon-192.png',
              tag: input.isReminder ? `${alertId}_r_${now}` : alertId,
              requireInteraction: input.severity === 'critical',
              vibrate: input.severity === 'critical' ? [300, 100, 300] : [200, 100, 200],
              data: { alertId, coords: input.targetCoords || null },
            };
            let dispatchedViaSw = false;
            if ('serviceWorker' in navigator) {
              try {
                const reg = await Promise.race([
                  navigator.serviceWorker.ready,
                  new Promise<null>((r) => setTimeout(() => r(null), 500)),
                ]);
                if (reg && 'showNotification' in reg) {
                  await reg.showNotification(`[SPHINX ${input.severity.toUpperCase()}] ${input.title}`, notifOptions);
                  dispatchedViaSw = true;
                }
              } catch {}
            }
            if (!dispatchedViaSw) {
              const n = new Notification(`[SPHINX ${input.severity.toUpperCase()}] ${input.title}`, notifOptions);
              n.onclick = () => {
                window.focus();
                if (input.targetCoords) {
                  this.jumpListeners.forEach((cb) => cb(input.targetCoords!, alertId));
                }
                n.close();
              };
            }
            receipts.push({ channel: 'browser', status: 'delivered', provider: dispatchedViaSw ? 'pwa_sw' : 'web_notification', timestamp: now });
          } catch (err: any) {
            receipts.push({ channel: 'browser', status: 'failed', message: err?.message || 'Notification failed', timestamp: now });
          }
        } else {
          receipts.push({
            channel: 'browser',
            status: 'unconfigured',
            message: perm === 'denied' ? 'Browser notifications blocked in site settings.' : 'Click Enable Push to grant browser permission.',
            timestamp: now,
          });
        }
      }
    }

    // 4. Native Mobile (Capacitor LocalNotifications)
    if (isTargetedChannel('mobile_native') && (onlyChannel === 'mobile_native' || channels.mobile_native.enabled) && typeof window !== 'undefined') {
      const capPlugins = (window as any).Capacitor?.Plugins;
      if (capPlugins?.LocalNotifications) {
        if (quietSuppressed) {
          receipts.push({ channel: 'mobile_native', status: 'skipped_quiet_hours', timestamp: now });
        } else if (!onlyChannel && !checkSeverity(channels.mobile_native.minSeverity)) {
          receipts.push({ channel: 'mobile_native', status: 'skipped_severity', timestamp: now });
        } else {
          try {
            await capPlugins.LocalNotifications.schedule({
              notifications: [
                {
                  id: Math.floor(Math.random() * 1000000),
                  title: `[SPHINX ${input.severity.toUpperCase()}] ${input.title}`,
                  body: input.description,
                  extra: { alertId, coords: input.targetCoords || null },
                },
              ],
            });
            receipts.push({ channel: 'mobile_native', status: 'delivered', provider: 'capacitor', timestamp: now });
          } catch (err: any) {
            receipts.push({ channel: 'mobile_native', status: 'failed', message: err?.message || 'Native schedule error', timestamp: now });
          }
        }
      } else if (onlyChannel === 'mobile_native') {
        receipts.push({
          channel: 'mobile_native',
          status: 'unconfigured',
          message: 'Requires iOS/Android Capacitor build. Use Browser Push or ntfy.sh on web.',
          timestamp: now,
        });
      }
    }

    // 5. Server Remote Channels
    const remotePayload: Record<string, any> = {};
    const remoteKeys: Array<Extract<AlertChannelId, 'email' | 'sms' | 'discord' | 'slack' | 'telegram' | 'web_push' | 'ntfy' | 'pushover' | 'webhook'>> = [
      'email',
      'sms',
      'discord',
      'slack',
      'telegram',
      'web_push',
      'ntfy',
      'pushover',
      'webhook',
    ];

    for (const key of remoteKeys) {
      if (!isTargetedChannel(key)) continue;
      const cfg = channels[key];
      const forceThisChannel = onlyChannel === key;
      if (!cfg.enabled && !forceThisChannel) continue;
      if (quietSuppressed) {
        receipts.push({ channel: key, status: 'skipped_quiet_hours', timestamp: now });
        continue;
      }
      if (!forceThisChannel && !checkSeverity(cfg.minSeverity)) {
        receipts.push({ channel: key, status: 'skipped_severity', timestamp: now });
        continue;
      }
      remotePayload[key] = forceThisChannel ? { ...cfg, enabled: true } : cfg;
    }

    if (Object.keys(remotePayload).length > 0 && typeof window !== 'undefined') {
      try {
        const origin = window.location.origin;
        const basePath = window.location.pathname.startsWith('/sphinx') ? '/sphinx/' : '/';
        const mapUrl = input.targetCoords
          ? `${origin}${basePath}?alert_lat=${encodeURIComponent(input.targetCoords.lat)}&alert_lon=${encodeURIComponent(input.targetCoords.lng)}`
          : `${origin}${basePath}`;

        const res = await fetch(getAlertDispatchUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            alert: {
              id: alertId,
              type: input.category,
              title: input.title,
              description: input.description,
              severity: input.severity,
              distanceMeters: input.distanceMeters,
              targetCoords: input.targetCoords,
              actionText: input.actionText,
              timestamp: now,
              mapUrl,
            },
            channels: remotePayload,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.results) {
          for (const [k, r] of Object.entries<any>(data.results)) {
            receipts.push({
              channel: k as AlertChannelId,
              status: r.status || 'failed',
              provider: r.provider,
              message: r.message || r.detail,
              quotaRemaining: typeof r.quotaRemaining === 'number' ? r.quotaRemaining : undefined,
              timestamp: now,
            });
          }
        } else {
          for (const k of Object.keys(remotePayload)) {
            if (k === 'ntfy') {
              const direct = await this.sendNtfyDirectFromBrowser(input, remotePayload.ntfy, mapUrl, now);
              receipts.push(direct);
            } else {
              receipts.push({
                channel: k as AlertChannelId,
                status: 'failed',
                message: data?.error || `Server HTTP ${res.status}`,
                timestamp: now,
              });
            }
          }
        }
      } catch (err: any) {
        const origin = window.location.origin;
        const basePath = window.location.pathname.startsWith('/sphinx') ? '/sphinx/' : '/';
        const mapUrl = input.targetCoords
          ? `${origin}${basePath}?alert_lat=${encodeURIComponent(input.targetCoords.lat)}&alert_lon=${encodeURIComponent(input.targetCoords.lng)}`
          : `${origin}${basePath}`;
        for (const k of Object.keys(remotePayload)) {
          if (k === 'ntfy') {
            const direct = await this.sendNtfyDirectFromBrowser(input, remotePayload.ntfy, mapUrl, now);
            receipts.push(direct);
          } else {
            receipts.push({
              channel: k as AlertChannelId,
              status: 'failed',
              message: err?.message || 'Alert relay unreachable',
              timestamp: now,
            });
          }
        }
      }
    }

    const finalRecord: DispatchedAlertRecord = { ...recordDraft, receipts };
    this.history = [finalRecord, ...this.history.filter((h) => h.id !== alertId)].slice(0, 250);
    this.persistHistory();
    this.notify();
    return finalRecord;
  }

  private async sendNtfyDirectFromBrowser(
    input: DispatchAlertInput,
    ntfyCfg: AlertPreferences['channels']['ntfy'],
    mapUrl: string,
    now: number
  ): Promise<ChannelDeliveryReceipt> {
    try {
      const parsed = new URL(String(ntfyCfg?.topicUrl || '').trim());
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol !== 'https:' || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) {
        return { channel: 'ntfy', status: 'failed', message: 'Invalid HTTPS ntfy topic URL.', timestamp: now };
      }
      const prio =
        ntfyCfg.priorityOverride && ntfyCfg.priorityOverride !== 'auto'
          ? ntfyCfg.priorityOverride
          : input.severity === 'critical'
            ? '5'
            : input.severity === 'high'
              ? '4'
              : '3';
      const headers: Record<string, string> = {
        Title: `[SPHINX ${input.severity.toUpperCase()}] ${input.title}`.slice(0, 120),
        Priority: prio,
        Tags: input.severity === 'critical' ? 'rotating_light,warning' : input.severity === 'high' ? 'warning' : 'satellite',
        Click: mapUrl,
      };
      if (ntfyCfg.authToken) {
        headers.Authorization = `Bearer ${ntfyCfg.authToken.trim()}`;
      }
      const res = await fetch(parsed.toString(), {
        method: 'POST',
        headers,
        body: `${input.description}\nOpen in SPHINX: ${mapUrl}`,
      });
      return res.ok
        ? { channel: 'ntfy', status: 'delivered', provider: 'ntfy_direct', message: 'Delivered directly via ntfy.sh', timestamp: now }
        : { channel: 'ntfy', status: 'failed', provider: 'ntfy_direct', message: `ntfy HTTP ${res.status}`, timestamp: now };
    } catch (err: any) {
      return { channel: 'ntfy', status: 'failed', provider: 'ntfy_direct', message: err?.message || 'Direct ntfy push failed', timestamp: now };
    }
  }

  /**
   * Generic nearest-feature evaluator to handle any tracked SPHINX dataset uniformly.
   */
  private evaluatePointLayerProximity(params: {
    category: AlertCategory;
    items: any[] | null | undefined;
    refLat: number;
    refLon: number;
    idPrefix: string;
    buildTitle: (props: any, countWithinRadius: number, distKm: number) => string;
    buildDescription: (props: any, countWithinRadius: number, distKm: number) => string;
    computeSeverity?: (props: any, countWithinRadius: number, distKm: number) => AlertSeverity;
    filterItem?: (props: any) => boolean;
    actionText?: string;
    aggregateId?: boolean;
  }) {
    const rule = this.prefs.rules[params.category];
    if (!rule?.enabled || !Array.isArray(params.items) || params.items.length === 0) return;

    const maxDistM = rule.radiusKm * 1000;
    let nearest: { distM: number; lat: number; lng: number; props: any } | null = null;
    let countWithin = 0;

    for (const raw of params.items) {
      if (isSyntheticOrOfflineTelemetryItem(raw)) continue;
      const pt = extractPointCoords(raw);
      if (!pt) continue;
      if (isSyntheticOrOfflineTelemetryItem(pt.props)) continue;
      if (params.filterItem && !params.filterItem(pt.props)) continue;
      const distM = TacticalSentinelEngineDistance(params.refLat, params.refLon, pt.lat, pt.lng);
      if (distM <= maxDistM) {
        countWithin += 1;
        if (!nearest || distM < nearest.distM) {
          nearest = { distM, lat: pt.lat, lng: pt.lng, props: pt.props };
        }
      }
    }

    if (!nearest) return;
    const distKm = nearest.distM / 1000;
    const severity = params.computeSeverity
      ? params.computeSeverity(nearest.props, countWithin, distKm)
      : distKm <= Math.max(2, rule.radiusKm * 0.25)
        ? 'high'
        : 'medium';

    const stableId = params.aggregateId
      ? `${params.idPrefix}_${Math.round(params.refLat * 20)}_${Math.round(params.refLon * 20)}`
      : `${params.idPrefix}_${nearest.props.id || nearest.props.icao24 || nearest.props.mmsi || Math.round(nearest.lat * 100)}_${Math.round(nearest.lng * 100)}`;

    this.dispatchBackground({
      id: stableId,
      category: params.category,
      title: params.buildTitle(nearest.props, countWithin, distKm),
      description: params.buildDescription(nearest.props, countWithin, distKm),
      severity,
      distanceMeters: nearest.distM,
      targetCoords: { lat: nearest.lat, lng: nearest.lng },
      actionText: params.actionText,
    });
  }

  public evaluateLiveTelemetry(snapshot: LiveTelemetrySnapshot) {
    this.ensureLoaded();
    if (!this.prefs.enabled) return;

    const anchor = resolveAlertAnchor(
      this.prefs.referenceMode,
      snapshot.homeLocation,
      snapshot.viewportCenter,
      snapshot.homeLocationConfigured
    );
    if (
      (snapshot.homeLocationConfigured === false && this.prefs.referenceMode === 'home') ||
      isDefaultUnsetHomeLocation(anchor)
    ) {
      return;
    }
    const refLat = anchor.lat;
    const refLon = anchor.lon;

    const thresholds = this.prefs.thresholds;

    // 1. Wildfire Proximity + Compound Fire Spread Risk (live only)
    const fireRule = this.prefs.rules.wildfire_vector;
    if (fireRule?.enabled && Array.isArray(snapshot.wildfireFeatures)) {
      let nearestFire: { distM: number; lat: number; lng: number; props: any } | null = null;
      for (const f of snapshot.wildfireFeatures) {
        if (isSyntheticOrOfflineTelemetryItem(f) || isStaleWildfireFeature(f)) continue;
        const pt = extractPointCoords(f);
        if (!pt) continue;
        const distM = TacticalSentinelEngineDistance(refLat, refLon, pt.lat, pt.lng);
        if (distM <= fireRule.radiusKm * 1000 && (!nearestFire || distM < nearestFire.distM)) {
          nearestFire = { distM, lat: pt.lat, lng: pt.lng, props: pt.props };
        }
      }
      if (nearestFire) {
        const distKm = nearestFire.distM / 1000;
        const sev: AlertSeverity = distKm < 15 ? 'critical' : distKm < 40 ? 'high' : 'medium';
        this.dispatchBackground({
          id: `fire_${nearestFire.props.incident_name || Math.round(nearestFire.lat * 100)}_${Math.round(nearestFire.lng * 100)}`,
          category: 'wildfire_vector',
          title: nearestFire.props.incident_name ? `Active Wildfire: ${nearestFire.props.incident_name}` : 'Thermal Wildfire Hotspot Detected',
          description: `Thermal perimeter ${distKm.toFixed(1)} km from ${this.prefs.referenceMode} anchor (${nearestFire.props.bright_ti4 ? `${Math.round(nearestFire.props.bright_ti4)}K FRP` : 'NASA FIRMS'}).`,
          severity: sev,
          distanceMeters: nearestFire.distM,
          targetCoords: { lat: nearestFire.lat, lng: nearestFire.lng },
          actionText: 'Inspect fire spread vector',
        });

        const spreadRule = this.prefs.rules.fire_spread_risk;
        const windKt = snapshot.weather?.isLive
          ? Number(snapshot.weather.windGustKnots || snapshot.weather.windSpeedKnots || 0)
          : 0;
        if (spreadRule?.enabled && windKt >= 18 && distKm <= spreadRule.radiusKm) {
          this.dispatchBackground({
            id: `fire_spread_${Math.round(nearestFire.lat * 50)}_${Math.round(nearestFire.lng * 50)}`,
            category: 'fire_spread_risk',
            title: `Rapid Fire Spread Warning (${Math.round(windKt)} kt winds)`,
            description: `Wildfire ${distKm.toFixed(1)} km away under ${Math.round(windKt)} kt wind gusts increases ember & spread risk.`,
            severity: distKm < 25 || windKt >= 30 ? 'critical' : 'high',
            distanceMeters: nearestFire.distM,
            targetCoords: { lat: nearestFire.lat, lng: nearestFire.lng },
          });
        }
      }
    }

    // 2. Earthquakes (live USGS only, within 48h)
    const quakeRule = this.prefs.rules.earthquake_seismic;
    if (quakeRule?.enabled && Array.isArray(snapshot.earthquakeFeatures)) {
      const quakeCutoffMs = Date.now() - 48 * 3600_000;
      for (const q of snapshot.earthquakeFeatures) {
        if (isSyntheticOrOfflineTelemetryItem(q)) continue;
        const pt = extractPointCoords(q);
        if (!pt) continue;
        const qTime = Number(pt.props?.time);
        if (Number.isFinite(qTime) && qTime < quakeCutoffMs) continue;
        const mag = Number(pt.props?.mag ?? pt.props?.magnitude ?? 0);
        if (!Number.isFinite(mag) || mag < thresholds.earthquakeMinMagnitude) continue;
        const distM = TacticalSentinelEngineDistance(refLat, refLon, pt.lat, pt.lng);
        if (distM <= quakeRule.radiusKm * 1000) {
          const coords = q?.geometry?.coordinates;
          const sev: AlertSeverity = mag >= 6.0 || distM < 50000 ? 'critical' : mag >= 5.0 ? 'high' : 'medium';
          this.dispatchBackground({
            id: `quake_${q.id || Math.round(pt.lat * 100)}_${mag.toFixed(1)}`,
            category: 'earthquake_seismic',
            title: `M${mag.toFixed(1)} Earthquake ${pt.props?.place ? `— ${pt.props.place}` : ''}`,
            description: `Seismic event detected ${(distM / 1000).toFixed(1)} km away at depth ${coords?.[2] ? `${Number(coords[2]).toFixed(1)} km` : 'shallow'}.`,
            severity: sev,
            distanceMeters: distM,
            targetCoords: { lat: pt.lat, lng: pt.lng },
          });
          break;
        }
      }
    }

    // 3. Natural Disasters (NASA EONET)
    this.evaluatePointLayerProximity({
      category: 'natural_disaster',
      items: snapshot.disasterFeatures,
      refLat,
      refLon,
      idPrefix: 'disaster',
      buildTitle: (p) => (p.title ? `Disaster Event: ${p.title}` : 'Regional Natural Disaster Alert'),
      buildDescription: (p, cnt, d) =>
        `${p.category || 'Disaster'} event ${d.toFixed(1)} km from ${this.prefs.referenceMode} anchor (${cnt} tracked in range).`,
      computeSeverity: (_p, _cnt, d) => (d < 35 ? 'critical' : 'high'),
    });

    // 4. Lightning Strikes
    this.evaluatePointLayerProximity({
      category: 'lightning_strike',
      items: snapshot.lightningFeatures,
      refLat,
      refLon,
      idPrefix: 'lightning',
      aggregateId: true,
      buildTitle: (_p, cnt, d) => `Lightning Activity (${cnt} strike${cnt === 1 ? '' : 's'}, nearest ${d.toFixed(1)} km)`,
      buildDescription: (_p, cnt, d) =>
        `${cnt} cloud-to-ground strike${cnt === 1 ? '' : 's'} detected within ${this.prefs.rules.lightning_strike.radiusKm} km (closest ${d.toFixed(1)} km).`,
      computeSeverity: (_p, _cnt, d) => (d < 8 ? 'critical' : d < 18 ? 'high' : 'medium'),
    });

    // 5. Severe Weather + UV Burn Risk (only evaluate live Open-Meteo / core weather telemetry)
    const wxRule = this.prefs.rules.severe_weather;
    if (wxRule?.enabled && snapshot.weather && snapshot.weather.isLive === true) {
      const windKt = Number(snapshot.weather.windGustKnots || snapshot.weather.windSpeedKnots || 0);
      if (windKt >= thresholds.windGustAlertKnots) {
        this.dispatchBackground({
          id: `wx_wind_${Math.floor(windKt / 10) * 10}`,
          category: 'severe_weather',
          title: `High Wind Advisory (${Math.round(windKt)} kt)`,
          description: `Sustained/gust winds reached ${Math.round(windKt)} knots at monitored sector (${Math.round(snapshot.weather.tempC)}°C).`,
          severity: windKt >= 50 ? 'critical' : 'high',
          distanceMeters: 0,
          targetCoords: { lat: refLat, lng: refLon },
        });
      }
      if (snapshot.weather.tempC >= thresholds.extremeTempHighC) {
        this.dispatchBackground({
          id: `wx_heat_${Math.floor(snapshot.weather.tempC / 3)}`,
          category: 'severe_weather',
          title: `Extreme Heat Advisory (${Math.round(snapshot.weather.tempC)}°C)`,
          description: `Ambient temperature ${Math.round(snapshot.weather.tempC)}°C exceeds heat threshold (${thresholds.extremeTempHighC}°C). Hydrate & limit strenuous exposure.`,
          severity: snapshot.weather.tempC >= 43 ? 'critical' : 'high',
          distanceMeters: 0,
          targetCoords: { lat: refLat, lng: refLon },
        });
      } else if (snapshot.weather.tempC <= thresholds.extremeTempLowC) {
        this.dispatchBackground({
          id: `wx_freeze_${Math.floor(snapshot.weather.tempC / 3)}`,
          category: 'severe_weather',
          title: `Freeze / Hypothermia Advisory (${Math.round(snapshot.weather.tempC)}°C)`,
          description: `Ambient temperature ${Math.round(snapshot.weather.tempC)}°C dropped below freeze threshold (${thresholds.extremeTempLowC}°C).`,
          severity: snapshot.weather.tempC <= -20 ? 'critical' : 'high',
          distanceMeters: 0,
          targetCoords: { lat: refLat, lng: refLon },
        });
      }
      if (typeof snapshot.weather.visibilityMeters === 'number' && snapshot.weather.visibilityMeters < 1500) {
        this.dispatchBackground({
          id: 'wx_low_vis',
          category: 'severe_weather',
          title: `Low Visibility Warning (${Math.round(snapshot.weather.visibilityMeters)}m)`,
          description: `Atmospheric visibility dropped to ${(snapshot.weather.visibilityMeters / 1000).toFixed(2)} km.`,
          severity: snapshot.weather.visibilityMeters < 500 ? 'high' : 'medium',
          distanceMeters: 0,
          targetCoords: { lat: refLat, lng: refLon },
        });
      }
    }

    const uvRule = this.prefs.rules.uv_burn_risk;
    if (
      uvRule?.enabled &&
      snapshot.weather &&
      snapshot.weather.isLive === true &&
      typeof snapshot.weather.uvIndex === 'number'
    ) {
      if (snapshot.weather.uvIndex >= thresholds.uvBurnAlertIndex) {
        this.dispatchBackground({
          id: `uv_burn_${getLocalDateIso()}_${Math.floor(snapshot.weather.uvIndex)}`,
          category: 'uv_burn_risk',
          title: `High UV Burn Warning (UVI ${snapshot.weather.uvIndex.toFixed(1)})`,
          description: `Live UV Index ${snapshot.weather.uvIndex.toFixed(1)} exceeds threshold (${thresholds.uvBurnAlertIndex}). Seek shade or SPF protection after short Vitamin D dose.`,
          severity: snapshot.weather.uvIndex >= 10 ? 'high' : 'medium',
          distanceMeters: 0,
          targetCoords: { lat: refLat, lng: refLon },
        });
      }
    }

    const aqRule = this.prefs.rules.air_quality;
    if (
      aqRule?.enabled &&
      snapshot.airQuality &&
      snapshot.airQuality.isLive === true &&
      typeof snapshot.airQuality.usAqi === 'number' &&
      Number.isFinite(snapshot.airQuality.usAqi)
    ) {
      const aqi = Math.round(snapshot.airQuality.usAqi);
      const aqiThreshold = Number(thresholds.aqiAlertThreshold ?? 101);
      if (aqi >= aqiThreshold) {
        const pm25Part =
          typeof snapshot.airQuality.pm25 === 'number'
            ? ` • PM2.5 ${snapshot.airQuality.pm25.toFixed(1)} µg/m³`
            : '';
        const domPart = snapshot.airQuality.dominantPollutant
          ? ` • Dominant: ${snapshot.airQuality.dominantPollutant}`
          : '';
        this.dispatchBackground({
          id: `aq_${getLocalDateIso()}_${Math.floor(aqi / 25) * 25}`,
          category: 'air_quality',
          title: `Air Quality Alert: US AQI ${aqi}${snapshot.airQuality.categoryLabel ? ` (${snapshot.airQuality.categoryLabel})` : ''}`,
          description: `Live air quality reached US AQI ${aqi} (threshold ${aqiThreshold})${pm25Part}${domPart}.`,
          severity: aqi >= 201 ? 'critical' : aqi >= 151 ? 'high' : 'medium',
          distanceMeters: 0,
          targetCoords: { lat: refLat, lng: refLon },
          actionText: 'Open SPHINX Air Quality HUD for pollutant breakdown & 5-day outlook',
        });
      }
    }

    const cbrnRule = this.prefs.rules.cbrn_hazard;
    if (
      cbrnRule?.enabled &&
      snapshot.radiationReading &&
      snapshot.radiationReading.isLive === true &&
      typeof snapshot.radiationReading.maxUSvHr === 'number' &&
      Number.isFinite(snapshot.radiationReading.maxUSvHr)
    ) {
      const uSvHr = snapshot.radiationReading.maxUSvHr;
      if (uSvHr >= 0.5) {
        const src = snapshot.radiationReading.source || 'Safecast';
        const rLat = snapshot.radiationReading.lat ?? refLat;
        const rLon = snapshot.radiationReading.lon ?? refLon;
        this.dispatchBackground({
          id: `cbrn_rad_${getLocalDateIso()}_${Math.floor(uSvHr * 2)}`,
          category: 'cbrn_hazard',
          title: `Elevated Gamma Radiation (${uSvHr.toFixed(3)} µSv/h)`,
          description: `Live ${src} sensor detected ${uSvHr.toFixed(3)} µSv/h (normal background ~0.05–0.20 µSv/h). Verify against official EPA RadNet monitors.`,
          severity: uSvHr >= 1.5 ? 'critical' : 'high',
          distanceMeters: 0,
          targetCoords: { lat: rLat, lng: rLon },
          actionText: 'Open Atmospheric Radar → RADIATION tab & EPA RadNet links',
        });
      }
    }

    const cyberRule = this.prefs.rules.cyber_attack;
    if (cyberRule?.enabled && Array.isArray(snapshot.cyberAdvisories)) {
      const recentAdvs = snapshot.cyberAdvisories
        .filter((a) => a && a.isLive !== false && a.isRecent72h)
        .slice(0, 3);
      for (const adv of recentAdvs) {
        this.dispatchBackground({
          id: `cisa_kev_${adv.cveID}`,
          category: 'cyber_attack',
          title: `CISA KEV Active Exploit: ${adv.cveID}`,
          description: `${adv.vendorProject} ${adv.product} — ${adv.vulnerabilityName}.${adv.ransomwareKnown ? ' Known ransomware campaign use.' : ''}`,
          severity: adv.ransomwareKnown ? 'critical' : 'high',
          distanceMeters: 0,
          targetCoords: { lat: refLat, lng: refLon },
          actionText: adv.requiredAction || 'Apply vendor patches or mitigations immediately.',
        });
      }
    }

    const gridRule = this.prefs.rules.grid_outage;
    if (gridRule?.enabled && Array.isArray(snapshot.gridOutages)) {
      const maxKm = Math.max(50, Number(gridRule.radiusKm || 250));
      const userInUS = refLat >= 18 && refLat <= 72 && refLon >= -180 && refLon <= -65;
      for (const ev of snapshot.gridOutages) {
        if (!ev) continue;
        if (ev.source === 'ODIN') {
          const outCount = Number(ev.customersOut || 0);
          const dist = typeof ev.distanceKm === 'number' ? ev.distanceKm : null;
          if (outCount < 1000 || (dist !== null && dist > maxKm)) continue;
          this.dispatchBackground({
            id: ev.id,
            category: 'grid_outage',
            title: ev.label,
            description: `${ev.utility ? `${ev.utility} • ` : ''}${Math.round(outCount).toLocaleString()} meters affected in ${ev.region}${dist !== null ? ` (${dist.toFixed(1)} km away)` : ''}.`,
            severity: outCount >= 10000 || (dist !== null && dist <= 40 && outCount >= 2500) ? 'critical' : 'high',
            distanceMeters: dist !== null ? Math.round(dist * 1000) : 0,
            targetCoords: { lat: ev.lat ?? refLat, lng: ev.lon ?? refLon },
            actionText: 'Verify backup power, charge comms devices, and check utility restoration ETA.',
          });
        } else if (ev.source === 'IODA' && ev.level === 'critical') {
          const matchesUS = userInUS && /\(US\)/i.test(ev.region);
          if (!matchesUS && ev.level !== 'critical') continue;
          if (userInUS && !matchesUS) continue;
          this.dispatchBackground({
            id: ev.id,
            category: 'grid_outage',
            title: ev.label,
            description: `Georgia Tech IODA detected a critical internet connectivity anomaly in ${ev.region}.`,
            severity: 'high',
            distanceMeters: 0,
            targetCoords: { lat: refLat, lng: refLon },
            actionText: 'Confirm offline maps and backup mesh/radio links remain ready.',
          });
        }
      }
    }

    if (
      this.prefs.rules.air_quality?.enabled &&
      snapshot.solarDimming?.isLive === true &&
      snapshot.solarDimming.aod >= 0.55 &&
      snapshot.solarDimming.cloudTotalPct < 35
    ) {
      this.dispatchBackground({
        id: `solar_aod_dimming_${getLocalDateIso()}`,
        category: 'air_quality',
        title: `Clear-Sky Aerosol Dimming (AOD ${snapshot.solarDimming.aod.toFixed(2)})`,
        description: `High atmospheric aerosol load attenuated sunlight by ~${snapshot.solarDimming.attenuationPct}% under low cloud cover (${snapshot.solarDimming.cloudTotalPct}%). Likely smoke, dust, or heavy haze.`,
        severity: snapshot.solarDimming.aod >= 0.85 ? 'high' : 'medium',
        distanceMeters: 0,
        targetCoords: { lat: refLat, lng: refLon },
        actionText: 'Open Weather HUD → SRM & AIR tabs for live optical depth and PM2.5',
      });
    }

    if (this.prefs.rules.fda_recall_allergen?.enabled) {
      import('../intelligence/recallsPollenEngine')
        .then(async ({ fetchLiveFdaRecalls, fetchLivePollenForecast }) => {
          const [recalls, pollen] = await Promise.all([
            fetchLiveFdaRecalls({ limit: 15 }).catch(() => null),
            fetchLivePollenForecast(refLat, refLon, false).catch(() => null),
          ]);
          if (recalls && recalls.classICount > 0) {
            const top = recalls.recalls.find((r) => r.classification === 'Class I');
            if (top) {
              this.dispatchBackground({
                id: `fda_recall_${getLocalDateIso()}_${top.recallNumber || 'class1'}`,
                category: 'fda_recall_allergen',
                title: `FDA Class I Recall: ${top.firm}`,
                description: `${top.hazardTags.join(', ')} — ${top.reasonForRecall.slice(0, 140)}`,
                severity: 'high',
                distanceMeters: 0,
                targetCoords: { lat: refLat, lng: refLon },
                actionText: 'Open SPHINX → FDA Recalls & Pollen Tracker for affected products',
              });
            }
          }
          if (pollen && (pollen.overallLevel === 'high' || pollen.overallLevel === 'very_high')) {
            this.dispatchBackground({
              id: `pollen_spike_${getLocalDateIso()}_${pollen.dominantSpecies}`,
              category: 'fda_recall_allergen',
              title: `${pollen.overallLevel === 'very_high' ? 'Very High' : 'High'} ${pollen.dominantSpecies} Pollen (${pollen.overallPeak} gr/m³)`,
              description: `Elevated airborne ${pollen.dominantSpecies.toLowerCase()} allergen load detected nearby.`,
              severity: pollen.overallLevel === 'very_high' ? 'medium' : 'low',
              distanceMeters: 0,
              targetCoords: { lat: refLat, lng: refLon },
              actionText: 'Open SPHINX → FDA Recalls & Pollen Tracker for 3-day outlook',
            });
          }
        })
        .catch(() => {});
    }

    if (this.prefs.rules.tap_water_quality?.enabled) {
      const waterRadiusKm = Number(this.prefs.rules.tap_water_quality.radiusKm || 40);
      import('../intelligence/tapWaterEngine')
        .then(({ fetchTapWaterIntelligence }) => fetchTapWaterIntelligence(refLat, refLon, { radiusKm: waterRadiusKm }))
        .then((water) => {
          if (!water?.assessment) return;
          if (water.assessment.healthViolationCount <= 0 && water.assessment.pfasExceedanceCount <= 0) return;
          this.dispatchBackground({
            id: `tap_water_alert_${getLocalDateIso()}_${water.systems[0]?.pwsid || 'local'}`,
            category: 'tap_water_quality',
            title: `EPA Drinking Water Alert (Grade ${water.assessment.grade})`,
            description: water.assessment.summary,
            severity: water.assessment.healthViolationCount > 0 ? 'high' : 'medium',
            distanceMeters: 0,
            targetCoords: { lat: refLat, lng: refLon },
            actionText: 'Open SPHINX → Tap Water & PFAS Intelligence for utility breakdown',
          });
        })
        .catch(() => {});
    }

    if (this.prefs.rules.weather_modification?.enabled) {
      const wmRadiusKm = Number(this.prefs.rules.weather_modification.radiusKm || 160);
      import('../intelligence/weatherModificationEngine')
        .then(({ fetchNearbyWeatherModification }) => fetchNearbyWeatherModification(refLat, refLon, wmRadiusKm))
        .then((summary) => {
          if (!summary || summary.activeNearbyCount <= 0) return;
          const nearest = summary.nearestActive;
          const agentLabel = nearest?.agents?.length ? ` • Agents: ${nearest.agents.slice(0, 2).join(', ')}` : '';
          this.dispatchBackground({
            id: `weather_mod_active_${getLocalDateIso()}_${summary.stateCode || 'local'}`,
            category: 'weather_modification',
            title: `${summary.activeNearbyCount} Active NOAA Cloud Seeding Program(s) Nearby`,
            description: nearest
              ? `${nearest.title} (${nearest.noaaNumber}) is active within ${Math.round(nearest.distanceKm ?? 0)} km${agentLabel}.`
              : `${summary.activeNearbyCount} active weather modification filing(s) within ${Math.round(wmRadiusKm)} km.`,
            severity: 'low',
            distanceMeters: Math.round((nearest?.distanceKm ?? 0) * 1000),
            targetCoords: nearest ? { lat: nearest.lat, lng: nearest.lon } : { lat: refLat, lng: refLon },
            actionText: 'Open SPHINX → Weather Mod (NOAA) Registry to inspect filings and PDFs',
          });
        })
        .catch(() => {});
    }

    if (
      this.prefs.rules.flood_dam_risk?.enabled &&
      snapshot.soilMobilization?.isLive === true &&
      snapshot.soilMobilization.activeRunoff &&
      typeof snapshot.soilMobilization.nearestSiteKm === 'number' &&
      snapshot.soilMobilization.nearestSiteKm <= 25
    ) {
      this.dispatchBackground({
        id: `soil_runoff_mob_${getLocalDateIso()}`,
        category: 'flood_dam_risk',
        title: `Soil Runoff Mobilization Risk Near ${snapshot.soilMobilization.nearestSiteName || 'Legacy Site'}`,
        description: `Topsoil moisture (${snapshot.soilMobilization.topsoilMoistureM3.toFixed(2)} m³/m³) + ${snapshot.soilMobilization.precip24hMm.toFixed(1)} mm 24h rain elevates contaminant runoff/leaching within ${snapshot.soilMobilization.nearestSiteKm.toFixed(1)} km.`,
        severity: 'high',
        distanceMeters: Math.round(snapshot.soilMobilization.nearestSiteKm * 1000),
        targetCoords: { lat: refLat, lng: refLon },
        actionText: 'Open Atmospheric Radar → SOIL CONTAMINATION tab',
      });
    }

    // 6. Planes Within Range & Loitering Aircraft
    this.evaluatePointLayerProximity({
      category: 'aircraft_proximity',
      items: snapshot.aircraftFeatures,
      refLat,
      refLon,
      idPrefix: 'aircraft_prox',
      aggregateId: true,
      filterItem: (p) => {
        const altFt = Number(p.alt_baro ?? p.altitude_ft ?? p.altitude ?? 0);
        return !Number.isFinite(altFt) || altFt <= thresholds.aircraftMaxAltitudeFt;
      },
      buildTitle: (p, cnt, d) => {
        const callsign = String(p.callsign || p.flight || p.icao24 || 'Aircraft').trim();
        return cnt > 1
          ? `${cnt} Aircraft Within Range (Nearest: ${callsign} @ ${d.toFixed(1)} km)`
          : `Plane Overhead: ${callsign} (${d.toFixed(1)} km)`;
      },
      buildDescription: (p, _cnt, d) => {
        const alt = p.alt_baro ?? p.altitude_ft ?? p.altitude;
        const altStr = Number.isFinite(Number(alt)) ? `${Math.round(Number(alt))} ft` : 'alt unknown';
        const spd = p.velocity ?? p.speed ?? p.gs;
        const spdStr = Number.isFinite(Number(spd)) ? `${Math.round(Number(spd))} kt` : '';
        return `ADS-B contact ${d.toFixed(1)} km away (${altStr}${spdStr ? `, ${spdStr}` : ''}).`;
      },
      computeSeverity: (_p, _cnt, d) => (d <= 3 ? 'high' : 'medium'),
    });

    this.evaluatePointLayerProximity({
      category: 'aircraft_loiter',
      items: snapshot.aircraftFeatures,
      refLat,
      refLon,
      idPrefix: 'aircraft_loiter',
      filterItem: (p) => {
        const altFt = Number(p.alt_baro ?? p.altitude_ft ?? p.altitude ?? 99999);
        const spd = Number(p.velocity ?? p.speed ?? p.gs ?? 999);
        const callsign = String(p.callsign || p.flight || '').toUpperCase();
        const isGovOrIsr = /^(RCH|PAT|SAM|N\d+PD|N\d+LA|AIR|POL|SHRF)/.test(callsign);
        return isGovOrIsr || (altFt > 200 && altFt <= 4500 && spd < 150);
      },
      buildTitle: (p, _cnt, d) => `Loitering / Low-Alt Track: ${String(p.callsign || p.icao24 || 'Unknown').trim()} (${d.toFixed(1)} km)`,
      buildDescription: (p, _cnt, d) =>
        `Low-altitude / ISR flight profile ${d.toFixed(1)} km from ${this.prefs.referenceMode} anchor.`,
      computeSeverity: (_p, _cnt, d) => (d <= 5 ? 'critical' : 'high'),
    });

    // 7. Live Drones Within Range (Drone Docks are static POIs — handled via on-demand Nearby Scan only)
    const droneItems = Array.isArray(snapshot.droneData)
      ? snapshot.droneData
      : snapshot.droneData && typeof snapshot.droneData === 'object'
        ? [snapshot.droneData]
        : [];
    this.evaluatePointLayerProximity({
      category: 'drone_proximity',
      items: droneItems,
      refLat,
      refLon,
      idPrefix: 'drone_prox',
      buildTitle: (p, _cnt, d) => `Drone Telemetry In Range: ${p.id || p.callsign || 'UAV-1'} (${d.toFixed(1)} km)`,
      buildDescription: (p, _cnt, d) =>
        `Active UAV contact ${d.toFixed(1)} km from ${this.prefs.referenceMode} anchor${p.altitude ? ` at ${Math.round(p.altitude)}m AGL` : ''}.`,
      computeSeverity: (_p, _cnt, d) => (d <= 2 ? 'critical' : 'high'),
    });

    // 8. Crime Clusters (strictly live 911 / ODP dispatches only — never synthetic crime baseline models)
    const crimeRule = this.prefs.rules.crime_hotspot;
    if (crimeRule?.enabled && Array.isArray(snapshot.crimeData) && snapshot.crimeData.length > 0) {
      const withinCrime = snapshot.crimeData.filter((inc: any) => {
        if (isSyntheticOrOfflineTelemetryItem(inc)) return false;
        if (typeof inc?.lat !== 'number' || typeof inc?.lon !== 'number') return false;
        return TacticalSentinelEngineDistance(refLat, refLon, inc.lat, inc.lon) <= crimeRule.radiusKm * 1000;
      });
      const highIncidents = withinCrime.filter((i: any) => i.severity === 'high' || i.severity === 'critical');
      const targetPool = highIncidents.length >= 2 ? highIncidents : withinCrime;
      if (targetPool.length >= 3) {
        const first = targetPool[0];
        const distM = TacticalSentinelEngineDistance(refLat, refLon, first.lat, first.lon);
        this.dispatchBackground({
          id: `crime_cluster_${Math.round(first.lat * 50)}_${Math.round(first.lon * 50)}`,
          category: 'crime_hotspot',
          title: `Crime Activity Cluster (${targetPool.length} Incidents)`,
          description: `${targetPool.length} incidents reported within ${crimeRule.radiusKm} km (latest: ${first.type || 'Incident'}).`,
          severity: highIncidents.length >= 5 ? 'critical' : 'high',
          distanceMeters: distM,
          targetCoords: { lat: first.lat, lng: first.lon },
        });
      }
    }

    // 9. Live Dynamic Events Only: Road Closures, Maritime AIS, Community Reports
    // (Fixed POIs like Trails/Campsites, Cell Towers, Power Plants, Hospitals, Springs, ALPR Cameras,
    //  Airports, Data Centers, Military Sites, Toxic Sites, and Atlas Obscura are strictly ON-DEMAND
    //  via scanNearbyWaypointsAndInfrastructure() and NEVER auto-alert.)
    const roadClosureItems = snapshot.roadClosuresData?._isOfflineBaseline
      ? []
      : Array.isArray(snapshot.roadClosuresData)
        ? snapshot.roadClosuresData
        : Array.isArray(snapshot.roadClosuresData?.features)
          ? snapshot.roadClosuresData.features
          : [];
    this.evaluatePointLayerProximity({
      category: 'road_closure',
      items: roadClosureItems,
      refLat,
      refLon,
      idPrefix: 'road_closure',
      aggregateId: true,
      buildTitle: (p, cnt, d) => `Road Closure / Blockade (${cnt} nearby, ${d.toFixed(1)} km)`,
      buildDescription: (p, _cnt, d) => `${p.street || p.title || p.description || 'Route obstruction'} ${d.toFixed(1)} km away.`,
    });

    this.evaluatePointLayerProximity({
      category: 'maritime_ais',
      items: snapshot.vesselFeatures,
      refLat,
      refLon,
      idPrefix: 'ais',
      aggregateId: true,
      buildTitle: (p, cnt, d) => `Maritime Traffic: ${p.name || p.shipname || 'AIS Vessel'} (${d.toFixed(1)} km)`,
      buildDescription: (_p, cnt, d) => `${cnt} AIS vessel track${cnt === 1 ? '' : 's'} within maritime perimeter (closest ${d.toFixed(1)} km).`,
    });

    const combinedCommunity = [
      ...(Array.isArray(snapshot.communityReports) ? snapshot.communityReports : []),
      ...(Array.isArray(snapshot.citizenReports) ? snapshot.citizenReports : []),
    ];
    this.evaluatePointLayerProximity({
      category: 'community_report',
      items: combinedCommunity,
      refLat,
      refLon,
      idPrefix: 'community',
      aggregateId: true,
      buildTitle: (p, cnt, d) => `Community Recon: ${p.title || p.category || p.type || 'Field Report'} (${d.toFixed(1)} km)`,
      buildDescription: (_p, cnt, d) => `${cnt} citizen/community field report${cnt === 1 ? '' : 's'} nearby (closest ${d.toFixed(1)} km).`,
    });
  }

  /**
   * On-demand scan for fixed terrain waypoints & infrastructure within radiusKm.
   * Never fires automatic background alerts.
   */
  public scanNearbyWaypointsAndInfrastructure(
    snapshot: LiveTelemetrySnapshot,
    radiusKm: number = 25
  ): NearbyPoiScanGroup[] {
    this.ensureLoaded();
    return scanNearbyWaypointsAndInfrastructureData(snapshot, this.prefs.referenceMode, radiusKm);
  }

  /**
   * 60-second heartbeat driving Optimal Sun Window alerts, circadian anchors,
   * UV burn checks, and universal optional recurring reminders for ALL active alerts.
   */
  public tickRecurringReminders(params: {
    homeLocation: { lat: number; lon: number };
    homeLocationConfigured?: boolean;
    viewportCenter: { lat: number; lon: number };
    cloudCoverPct?: number;
    liveUvIndex?: number | null;
    nowMs?: number;
  }) {
    this.ensureLoaded();
    if (!this.prefs.enabled) return;

    const now = typeof params.nowMs === 'number' ? params.nowMs : Date.now();
    const anchor = resolveAlertAnchor(
      this.prefs.referenceMode,
      params.homeLocation,
      params.viewportCenter,
      params.homeLocationConfigured
    );
    if (
      (params.homeLocationConfigured === false && this.prefs.referenceMode === 'home') ||
      isDefaultUnsetHomeLocation(anchor)
    ) {
      return;
    }
    const cloudPct = params.cloudCoverPct ?? 0;

    // A. Optimal Sun Exposure Window & Circadian Evaluation
    const sunRule = this.prefs.rules.optimal_sun_window;
    const sun = this.getSunWindowSnapshot(anchor.lat, anchor.lon, cloudPct, params.liveUvIndex);
    const completedToday = this.prefs.solar.completedDateIso === sun.dateIso;

    if (sunRule?.enabled && !completedToday) {
      const modeLabel =
        sun.mode === 'uvb_vitamin_d'
          ? 'Optimal UVB Vitamin D Window'
          : sun.mode === 'uva_peak_midday'
            ? 'Peak Midday Sun Window'
            : 'Solar Window';

      const preKey = `${sun.dateIso}:pre`;
      const openKey = `${sun.dateIso}:open`;
      const closeKey = `${sun.dateIso}:closing`;

      if (sun.status === 'pre_window' && !this.sunMilestonesSent[preKey]) {
        this.sunMilestonesSent[preKey] = now;
        this.persistSunMilestones();
        this.dispatchBackground({
          id: `sun_pre_${sun.dateIso}`,
          category: 'optimal_sun_window',
          title: `${modeLabel} Opens in ~${sun.minutesUntilOpen} min`,
          description: `Today's window: ${sun.windowRangeLabel}. Recommended dose for Skin Type ${this.prefs.solar.skinType}: ~${sun.recommendedMinutes} min (UVI ${sun.effectiveUVI}).`,
          severity: 'medium',
          distanceMeters: 0,
          targetCoords: { lat: anchor.lat, lng: anchor.lon },
          actionText: 'Step outside when window opens',
        }, { bypassCooldown: true });
      } else if (sun.status === 'open' && !this.sunMilestonesSent[openKey]) {
        this.sunMilestonesSent[openKey] = now;
        this.sunMilestonesSent[`${sun.dateIso}:last_reminder`] = now;
        this.persistSunMilestones();
        this.dispatchBackground({
          id: `sun_open_${sun.dateIso}`,
          category: 'optimal_sun_window',
          title: `${modeLabel} is OPEN NOW`,
          description: `Solar elevation ${sun.currentElevationDeg}° (UVI ${sun.effectiveUVI}). Target ~${sun.recommendedMinutes} min for Skin Type ${this.prefs.solar.skinType}. Window closes in ${sun.minutesUntilClose} min (${sun.windowRangeLabel}).`,
          severity: 'high',
          distanceMeters: 0,
          targetCoords: { lat: anchor.lat, lng: anchor.lon },
          actionText: 'Mark "Got My Sun Today" once done',
        }, { bypassCooldown: true });
      } else if (sun.status === 'closing_soon' && !this.sunMilestonesSent[closeKey]) {
        this.sunMilestonesSent[closeKey] = now;
        this.sunMilestonesSent[`${sun.dateIso}:last_reminder`] = now;
        this.persistSunMilestones();
        this.dispatchBackground({
          id: `sun_close_${sun.dateIso}`,
          category: 'optimal_sun_window',
          title: `Don't Miss Sun Window — Only ${sun.minutesUntilClose} min Left!`,
          description: `Optimal exposure ends soon (${sun.windowRangeLabel}). Recommended Skin Type ${this.prefs.solar.skinType} dose: ~${sun.recommendedMinutes} min.`,
          severity: 'high',
          distanceMeters: 0,
          targetCoords: { lat: anchor.lat, lng: anchor.lon },
          actionText: 'Step into sunlight now',
        }, { bypassCooldown: true });
      } else if (
        (sun.status === 'open' || sun.status === 'closing_soon') &&
        this.prefs.reminders.globalEnabled &&
        sunRule.reminder.enabled
      ) {
        // Active Sun Recurring Reminder loop so the user doesn't miss the window
        const sunSnoozed = this.history.some(
          (h) =>
            h.category === 'optimal_sun_window' &&
            h.snoozedUntil &&
            now < h.snoozedUntil
        );
        const countToday = this.sunMilestonesSent[`${sun.dateIso}:rem_count`] || 0;
        const lastRem = this.sunMilestonesSent[`${sun.dateIso}:last_reminder`] || 0;
        const intervalMs = Math.max(1, sunRule.reminder.intervalMinutes) * 60_000;
        const underMax =
          sunRule.reminder.maxRepeats === 0 || countToday < sunRule.reminder.maxRepeats;

        if (!sunSnoozed && underMax && now - lastRem >= intervalMs) {
          const nextNum = countToday + 1;
          this.sunMilestonesSent[`${sun.dateIso}:rem_count`] = nextNum;
          this.sunMilestonesSent[`${sun.dateIso}:last_reminder`] = now;
          this.persistSunMilestones();
          this.dispatchBackground(
            {
              id: `sun_open_${sun.dateIso}`,
              category: 'optimal_sun_window',
              title: `[REMINDER #${nextNum}] Sun Window Active — ${sun.minutesUntilClose} min Left`,
              description: `Don't miss today's optimal sun exposure (${sun.windowRangeLabel}). Recommended ~${sun.recommendedMinutes} min for Skin Type ${this.prefs.solar.skinType} (UVI ${sun.effectiveUVI}).`,
              severity: sun.status === 'closing_soon' ? 'high' : 'medium',
              distanceMeters: 0,
              targetCoords: { lat: anchor.lat, lng: anchor.lon },
              isReminder: true,
            },
            { bypassCooldown: true, existingReminderCount: nextNum }
          );
        }
      }
    }

    // B. Circadian Sunrise / Sunset reminders if armed
    const circRule = this.prefs.rules.circadian_sunrise_sunset;
    if (circRule?.enabled) {
      const sched = computeDailySolarSchedule(anchor.lat, anchor.lon, new Date(now));
      const checkAnchorEvent = (eventDate: Date | null, keySuffix: string, title: string, desc: string) => {
        if (!eventDate) return;
        const diffMin = Math.round((eventDate.getTime() - now) / 60_000);
        const key = `${sun.dateIso}:${keySuffix}`;
        if (diffMin >= -2 && diffMin <= 15 && !this.sunMilestonesSent[key]) {
          this.sunMilestonesSent[key] = now;
          this.persistSunMilestones();
          this.dispatchBackground({
            id: `circadian_${keySuffix}_${sun.dateIso}`,
            category: 'circadian_sunrise_sunset',
            title,
            description: desc,
            severity: 'low',
            distanceMeters: 0,
            targetCoords: { lat: anchor.lat, lng: anchor.lon },
          }, { bypassCooldown: true });
        }
      };
      checkAnchorEvent(
        sched.sunrise,
        'sunrise',
        'Sunrise Circadian NIR Cue',
        'Sun rising near horizon — optimal 5-10 min outdoor daylight viewing for circadian entrainment.'
      );
      checkAnchorEvent(
        sched.sunset,
        'sunset',
        'Sunset Dusk NIR Cue',
        'Solar dusk approaching — view low-angle horizon light & begin blue-light dimming.'
      );
    }

    // B2. Individual & All-Bands Spectral Band Alerts & Recurring Reminders
    const bandConfigs = this.prefs.solar.spectralBands || createDefaultSpectralBandAlerts();
    const anyBandArmed = SPECTRAL_BAND_ORDER.some((b) => bandConfigs[b]?.enabled);
    if (anyBandArmed) {
      const nowDateObj = new Date(now);
      const dateIso = getLocalDateIso(nowDateObj);
      const bandWindows = computeSpectralBandWindows({
        lat: anchor.lat,
        lon: anchor.lon,
        preWindowLeadMinutes: 15,
        closingWarningMinutes: 15,
        now: nowDateObj,
      });

      for (const bandId of SPECTRAL_BAND_ORDER) {
        const cfg = bandConfigs[bandId];
        if (!cfg?.enabled) continue;
        if (this.prefs.solar.completedBandDatesIso?.[bandId] === dateIso) continue;
        const win = bandWindows[bandId];
        if (!win || win.status === 'unavailable' || win.status === 'passed') continue;

        const bandPreKey = `${dateIso}:band_${bandId}_pre`;
        const bandOpenKey = `${dateIso}:band_${bandId}_open`;
        const bandCloseKey = `${dateIso}:band_${bandId}_close`;
        const bandLastRemKey = `${dateIso}:band_${bandId}_last_rem`;
        const bandCountKey = `${dateIso}:band_${bandId}_rem_count`;

        if (win.status === 'pre_window' && cfg.preWindowLeadMinutes > 0 && !this.sunMilestonesSent[bandPreKey]) {
          this.sunMilestonesSent[bandPreKey] = now;
          this.persistSunMilestones(dateIso);
          this.dispatchBackground(
            {
              id: `band_${bandId}_pre_${dateIso}`,
              category: 'optimal_sun_window',
              title: `${win.shortLabel} Band Opens in ~${win.minutesUntilOpen} min`,
              description: `${win.name} window: ${win.rangeLabel}. ${win.benefit}.`,
              severity: 'medium',
              distanceMeters: 0,
              targetCoords: { lat: anchor.lat, lng: anchor.lon },
              actionText: `Prepare for ${win.shortLabel} exposure window`,
            },
            { bypassCooldown: true }
          );
        } else if (win.status === 'open' && !this.sunMilestonesSent[bandOpenKey]) {
          this.sunMilestonesSent[bandOpenKey] = now;
          this.sunMilestonesSent[bandLastRemKey] = now;
          this.persistSunMilestones(dateIso);
          this.dispatchBackground(
            {
              id: `band_${bandId}_open_${dateIso}`,
              category: 'optimal_sun_window',
              title: `${win.shortLabel} Band is OPEN (${win.rangeLabel})`,
              description: `${win.name} active for the next ${win.minutesUntilClose} min. ${win.benefit}.`,
              severity: 'medium',
              distanceMeters: 0,
              targetCoords: { lat: anchor.lat, lng: anchor.lon },
              actionText: `Mark ${win.shortLabel} done in Solar panel when complete`,
            },
            { bypassCooldown: true }
          );
        } else if (win.status === 'closing_soon' && !this.sunMilestonesSent[bandCloseKey]) {
          this.sunMilestonesSent[bandCloseKey] = now;
          this.sunMilestonesSent[bandLastRemKey] = now;
          this.persistSunMilestones(dateIso);
          this.dispatchBackground(
            {
              id: `band_${bandId}_close_${dateIso}`,
              category: 'optimal_sun_window',
              title: `${win.shortLabel} Band Closing in ${win.minutesUntilClose} min`,
              description: `Today's ${win.name} period (${win.rangeLabel}) ends soon.`,
              severity: 'high',
              distanceMeters: 0,
              targetCoords: { lat: anchor.lat, lng: anchor.lon },
              actionText: `Capture remaining ${win.shortLabel} sunlight`,
            },
            { bypassCooldown: true }
          );
        } else if (
          (win.status === 'open' || win.status === 'closing_soon') &&
          this.prefs.reminders.globalEnabled &&
          cfg.reminderEnabled &&
          cfg.intervalMinutes > 0
        ) {
          const openAlertId = `band_${bandId}_open_${dateIso}`;
          const bandSnoozed = this.history.some(
            (h) =>
              (h.id === openAlertId || h.id === `band_${bandId}_close_${dateIso}`) &&
              h.snoozedUntil &&
              now < h.snoozedUntil
          );
          const countToday = this.sunMilestonesSent[bandCountKey] || 0;
          const lastRem = this.sunMilestonesSent[bandLastRemKey] || 0;
          const intervalMs = Math.max(1, cfg.intervalMinutes) * 60_000;
          const underMax = cfg.maxRepeats === 0 || countToday < cfg.maxRepeats;

          if (!bandSnoozed && underMax && now - lastRem >= intervalMs) {
            const nextNum = countToday + 1;
            this.sunMilestonesSent[bandCountKey] = nextNum;
            this.sunMilestonesSent[bandLastRemKey] = now;
            this.persistSunMilestones(dateIso);
            this.dispatchBackground(
              {
                id: openAlertId,
                category: 'optimal_sun_window',
                title: `[REMINDER #${nextNum}] ${win.shortLabel} Active (${win.minutesUntilClose} min Left)`,
                description: `${win.name} (${win.rangeLabel}) is open now. ${win.benefit}.`,
                severity: win.status === 'closing_soon' ? 'high' : 'medium',
                distanceMeters: 0,
                targetCoords: { lat: anchor.lat, lng: anchor.lon },
                isReminder: true,
              },
              { bypassCooldown: true, existingReminderCount: nextNum }
            );
          }
        }
      }
    }

    // C. Universal Recurring Reminders for ALL Other Unacknowledged Alerts
    if (!this.prefs.reminders.globalEnabled) return;
    const maxAgeMs = 6 * 60 * 60 * 1000;

    for (const record of this.history) {
      if (record.category === 'optimal_sun_window') continue;
      if (now - record.timestamp > maxAgeMs) continue;
      const rule = this.prefs.rules[record.category];
      if (!rule?.enabled || !rule.reminder?.enabled) continue;
      if (rule.reminder.stopOnAck && record.acknowledged) continue;
      if (record.snoozedUntil && now < record.snoozedUntil) continue;

      const sentCount = record.reminderCount || 0;
      if (rule.reminder.maxRepeats > 0 && sentCount >= rule.reminder.maxRepeats) continue;

      const lastSentAt = record.lastRemindedAt || record.timestamp;
      const intervalMs = Math.max(1, rule.reminder.intervalMinutes) * 60_000;
      if (now - lastSentAt < intervalMs) continue;

      const nextCount = sentCount + 1;
      const cleanTitle = record.title.replace(/^\[REMINDER #\d+\]\s*/i, '');
      this.dispatchBackground(
        {
          id: record.id,
          category: record.category,
          title: `[REMINDER #${nextCount}] ${cleanTitle}`,
          description: record.description,
          severity: record.severity,
          distanceMeters: record.distanceMeters,
          targetCoords: record.targetCoords,
          actionText: record.actionText,
          isReminder: true,
        },
        { bypassCooldown: true, existingReminderCount: nextCount }
      );
      // Dispatch at most one reminder per tick cycle to avoid multi-burst audio pileup
      break;
    }
  }

  /**
   * Queries official NOAA / National Weather Service active alerts for the given coordinates.
   * Silently returns 0 outside US territories or when offline.
   */
  public async evaluateLiveNwsAlerts(lat: number, lon: number): Promise<number> {
    this.ensureLoaded();
    if (!this.prefs.enabled) return 0;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
    if (isDefaultUnsetHomeLocation({ lat, lon })) return 0;

    const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const now = Date.now();
    const lastFetch = this.nwsFetchMap.get(cacheKey) || 0;
    if (now - lastFetch < 5 * 60_000) return 0;
    this.nwsFetchMap.set(cacheKey, now);

    try {
      const res = await fetch(
        `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`,
        {
          headers: { Accept: 'application/geo+json' },
          signal: AbortSignal.timeout(5000),
        }
      );
      if (!res.ok) return 0;
      const geo = await res.json();
      const features = Array.isArray(geo?.features) ? geo.features : [];
      let triggered = 0;

      for (const feat of features) {
        const props = feat?.properties;
        if (!props?.event) continue;
        const evName = String(props.event);

        let category: AlertCategory = 'severe_weather';
        if (/flood|flash flood|dam/i.test(evName)) category = 'flood_dam_risk';
        else if (/red flag|fire/i.test(evName)) category = 'fire_spread_risk';
        else if (/tornado|hurricane|tsunami|volcano|earthquake/i.test(evName)) category = 'natural_disaster';

        const rule = this.prefs.rules[category];
        if (!rule?.enabled) continue;

        const rawSev = String(props.severity || '').toLowerCase();
        const severity: AlertSeverity =
          rawSev === 'extreme'
            ? 'critical'
            : rawSev === 'severe'
              ? 'high'
              : rawSev === 'moderate'
                ? 'medium'
                : 'low';

        const nwsId = String(props.id || `${evName}_${props.sent || Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(-48);
        const headline = String(props.headline || evName);
        const instruction = props.instruction ? ` ${String(props.instruction).split('\n')[0]}` : '';
        const areaDesc = props.areaDesc ? ` (${String(props.areaDesc)})` : '';

        this.dispatchBackground({
          id: `nws_${nwsId}`,
          category,
          title: `NWS: ${evName}`,
          description: `${headline}${areaDesc}.${instruction}`.slice(0, 320),
          severity,
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: 'Review official NOAA / NWS advisory',
        });
        triggered += 1;
      }

      return triggered;
    } catch {
      return 0;
    }
  }

  /**
   * Fetches live Open-Meteo current + next-2h + daily forecast for proactive Weather Briefings
   * (spoken via Maya Voice + alerts) and rain/snow/pressure/temperature shift alerts.
   */
  public async evaluateLiveWeatherUpdates(
    lat: number,
    lon: number,
    locationLabel?: string,
    options?: { forceBriefing?: boolean; mockWeatherData?: any; nowDate?: Date; suppressVoice?: boolean }
  ): Promise<DispatchedAlertRecord | null> {
    this.ensureLoaded();
    const forceBriefing = Boolean(options?.forceBriefing);
    if (!forceBriefing && !this.prefs.enabled) return null;
    if (!forceBriefing && (!this.prefs.rules.weather_update?.enabled || !this.prefs.weatherBriefing?.enabled)) {
      return null;
    }
    if (!options?.mockWeatherData && typeof navigator !== 'undefined' && !navigator.onLine) return null;
    if (isDefaultUnsetHomeLocation({ lat, lon })) return null;

    const nowDate = options?.nowDate || new Date();
    const nowMs = nowDate.getTime();
    const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    if (!forceBriefing && !options?.mockWeatherData) {
      const lastFetch = this.weatherUpdateFetchMap.get(cacheKey) || 0;
      if (nowMs - lastFetch < 10 * 60_000) return null;
    }
    this.weatherUpdateFetchMap.set(cacheKey, nowMs);

    try {
      let data: any = options?.mockWeatherData || null;
      if (!data) {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_gusts_10m,uv_index&hourly=precipitation_probability,precipitation,weather_code,temperature_2m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2&timezone=auto&wind_speed_unit=kn`;
        const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
        if (!res.ok) return null;
        data = await res.json();
      }
      const curr = data?.current;
      if (!curr || typeof curr.temperature_2m !== 'number') return null;

      const wb = this.prefs.weatherBriefing;
      const unit: 'F' | 'C' = wb?.tempUnit === 'C' ? 'C' : 'F';
      const wmoCode = Number(curr.weather_code ?? 0);
      const cond = describeWmoWeatherCode(wmoCode);
      const tempC = Number(curr.temperature_2m);
      const feelsC = Number(curr.apparent_temperature ?? tempC);
      const windKt = Math.round(Number(curr.wind_speed_10m ?? 0));
      const gustKt = Math.round(Number(curr.wind_gusts_10m ?? windKt));
      const precipMm = Number(curr.precipitation ?? 0);
      const pressureHpa = Number(curr.pressure_msl ?? 1013.2);
      const humidity = Math.round(Number(curr.relative_humidity_2m ?? 0));
      const uvIdx = typeof curr.uv_index === 'number' ? Number(curr.uv_index) : null;

      const dailyHighC = Number(data?.daily?.temperature_2m_max?.[0]);
      const dailyLowC = Number(data?.daily?.temperature_2m_min?.[0]);
      const dailyPrecipMax = Number(data?.daily?.precipitation_probability_max?.[0] ?? 0);

      let next2hProb = 0;
      let next2hPrecipMm = 0;
      let next2hCode = wmoCode;
      if (Array.isArray(data?.hourly?.time)) {
        const curIsoHour = String(curr.time || '').slice(0, 13);
        let idx = curIsoHour ? data.hourly.time.findIndex((t: string) => String(t).startsWith(curIsoHour)) : 0;
        if (idx < 0) idx = 0;
        for (let offset = 1; offset <= 2; offset++) {
          const j = idx + offset;
          if (j < data.hourly.time.length) {
            const pProb = Number(data.hourly.precipitation_probability?.[j] ?? 0);
            const pMm = Number(data.hourly.precipitation?.[j] ?? 0);
            const hCode = Number(data.hourly.weather_code?.[j] ?? 0);
            if (pProb > next2hProb) {
              next2hProb = pProb;
              next2hCode = hCode;
            }
            if (pMm > next2hPrecipMm) next2hPrecipMm = pMm;
          }
        }
      }

      const locTag = locationLabel ? ` for ${locationLabel}` : '';
      let aqBriefingText = '';
      try {
        const aqRes = await fetch(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=us_aqi,pm2_5,pm10,ozone,dust&timezone=auto`
        );
        if (aqRes.ok) {
          const aqJson = await aqRes.json();
          const curAq = aqJson?.current;
          const usAqi = Number(curAq?.us_aqi);
          if (Number.isFinite(usAqi)) {
            const pm25 = Number(curAq?.pm2_5 ?? 0);
            const pm10 = Number(curAq?.pm10 ?? 0);
            const ozone = Number(curAq?.ozone ?? 0);
            const dust = Number(curAq?.dust ?? 0);
            const aqLabel =
              usAqi <= 50 ? 'Good'
                : usAqi <= 100 ? 'Moderate'
                  : usAqi <= 150 ? 'Unhealthy for Sensitive Groups'
                    : usAqi <= 200 ? 'Unhealthy'
                      : usAqi <= 300 ? 'Very Unhealthy'
                        : 'Hazardous';
            aqBriefingText = ` Air quality: US AQI ${Math.round(usAqi)} (${aqLabel}, PM2.5 ${pm25.toFixed(1)} µg/m³).`;
            const aqiThreshold = Number(this.prefs.thresholds.aqiAlertThreshold ?? 101);
            if (!forceBriefing && this.prefs.rules.air_quality?.enabled && usAqi >= aqiThreshold) {
              this.dispatchBackground({
                id: `aq_${getLocalDateIso(nowDate)}_${Math.floor(usAqi / 25) * 25}`,
                category: 'air_quality',
                title: `Air Quality Alert: US AQI ${Math.round(usAqi)} (${aqLabel})${locTag}`,
                description: `Live US AQI ${Math.round(usAqi)} (threshold ${aqiThreshold}) • PM2.5 ${pm25.toFixed(1)} µg/m³ • PM10 ${pm10.toFixed(1)} µg/m³ • O₃ ${ozone.toFixed(1)} µg/m³ • Dust ${dust.toFixed(1)} µg/m³.`,
                severity: usAqi >= 201 ? 'critical' : usAqi >= 151 ? 'high' : 'medium',
                distanceMeters: 0,
                targetCoords: { lat, lng: lon },
                actionText: 'Open SPHINX Air Quality HUD for pollutant breakdown & 5-day outlook',
              });
            }
          }
        }
      } catch {}

      const hiLoText =
        Number.isFinite(dailyHighC) && Number.isFinite(dailyLowC)
          ? ` High ${formatAlertTemp(dailyHighC, unit)}, low ${formatAlertTemp(dailyLowC, unit)}.`
          : '';
      const rainText =
        dailyPrecipMax > 0 ? ` Rain chance ${Math.round(dailyPrecipMax)}% today.` : '';
      const briefingDescription = `${cond.label}, ${formatAlertTemp(tempC, unit)} (feels like ${formatAlertTemp(feelsC, unit)}).${hiLoText} Winds ${windKt} knots${gustKt > windKt + 6 ? ` gusting ${gustKt}` : ''}, humidity ${humidity}%.${rainText}${aqBriefingText}`;

      const dateIso = getLocalDateIso(nowDate);
      const localHour = nowDate.getHours();
      let dispatchedRecord: DispatchedAlertRecord | null = null;

      let scheduledSlotKey: string | null = null;
      let slotLabel = 'Weather Briefing';
      if (forceBriefing) {
        scheduledSlotKey = `manual_${nowMs}`;
        slotLabel = `Live Weather Update${locTag}`;
      } else if (wb?.scheduleMode && wb.scheduleMode !== 'off') {
        if (wb.scheduleMode === 'daily_morning' && localHour === (wb.morningHour ?? 8)) {
          scheduledSlotKey = `${dateIso}:wx_morning`;
          slotLabel = `Morning Weather Briefing${locTag}`;
        } else if (wb.scheduleMode === 'morning_evening') {
          if (localHour === (wb.morningHour ?? 8)) {
            scheduledSlotKey = `${dateIso}:wx_morning`;
            slotLabel = `Morning Weather Briefing${locTag}`;
          } else if (localHour === (wb.eveningHour ?? 18)) {
            scheduledSlotKey = `${dateIso}:wx_evening`;
            slotLabel = `Evening Weather Briefing${locTag}`;
          }
        } else if (wb.scheduleMode === 'every_3h' && localHour % 3 === 0) {
          scheduledSlotKey = `${dateIso}:wx_3h_${localHour}`;
          slotLabel = `3-Hour Weather Update${locTag}`;
        } else if (wb.scheduleMode === 'every_6h' && localHour % 6 === 0) {
          scheduledSlotKey = `${dateIso}:wx_6h_${localHour}`;
          slotLabel = `6-Hour Weather Update${locTag}`;
        }
      }

      if (scheduledSlotKey && (forceBriefing || !this.sunMilestonesSent[scheduledSlotKey])) {
        if (!forceBriefing) {
          this.sunMilestonesSent[scheduledSlotKey] = nowMs;
          this.persistSunMilestones();
        }
        dispatchedRecord = await this.dispatchAlert(
          {
            id: forceBriefing ? `wx_brief_manual_${nowMs}` : `wx_brief_${scheduledSlotKey}`,
            category: 'weather_update',
            title: slotLabel,
            description: briefingDescription,
            severity: 'low',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
            actionText: 'Open Weather Panel for 10-day hourly forecast',
          },
          { bypassCooldown: forceBriefing, forceTest: forceBriefing, suppressVoice: options?.suppressVoice }
        );
      }

      if (!forceBriefing && wb?.notifyOnPrecipitation !== false) {
        const nextCond = describeWmoWeatherCode(next2hCode);
        const precipKey = `${dateIso}:wx_precip_${Math.floor(localHour / 3)}`;
        if (
          !this.sunMilestonesSent[precipKey] &&
          (precipMm > 0.2 || cond.isPrecip || next2hProb >= 50 || next2hPrecipMm > 0.3)
        ) {
          this.sunMilestonesSent[precipKey] = nowMs;
          this.persistSunMilestones();
          const isStorm = cond.isStorm || nextCond.isStorm;
          const isSnow = cond.isSnow || nextCond.isSnow;
          const precipTitle = isStorm
            ? `Thunderstorm Activity${locTag}`
            : precipMm > 0.2 || cond.isPrecip
              ? `${isSnow ? 'Snow' : 'Rain'} Starting Now${locTag}`
              : `${isSnow ? 'Snow' : 'Rain'} Approaching (${Math.round(next2hProb)}% Next 2h)${locTag}`;
          const rec = await this.dispatchAlert({
            id: `wx_precip_${dateIso}_${Math.floor(localHour / 3)}`,
            category: 'weather_update',
            title: precipTitle,
            description: `${cond.label}, ${formatAlertTemp(tempC, unit)}. ${
              precipMm > 0.2
                ? `Active precipitation ${precipMm.toFixed(1)} mm/h.`
                : `Up to ${Math.round(next2hProb)}% precipitation chance over the next 2 hours.`
            } Winds ${windKt} knots.`,
            severity: isStorm ? 'high' : 'medium',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
            actionText: 'Check live radar in Weather Panel',
          });
          if (!dispatchedRecord && rec) dispatchedRecord = rec;
        }
      }

      const prev = this.lastLiveWeatherReading;
      if (!forceBriefing && wb?.notifyOnConditionShift !== false && prev && nowMs - prev.timestamp <= 3 * 3600_000) {
        const tempDeltaC = tempC - prev.tempC;
        const pressureDropHpa = prev.pressureHpa - pressureHpa;
        if (Math.abs(tempDeltaC) >= 6 || pressureDropHpa >= 4) {
          const shiftTitle =
            pressureDropHpa >= 4
              ? `Rapid Pressure Drop (-${pressureDropHpa.toFixed(1)} hPa)${locTag}`
              : `Sharp Temperature ${tempDeltaC > 0 ? 'Surge' : 'Drop'} (${formatAlertTemp(tempC, unit)})${locTag}`;
          const shiftDesc =
            pressureDropHpa >= 4
              ? `Barometric pressure fell ${pressureDropHpa.toFixed(1)} hPa to ${pressureHpa.toFixed(0)} hPa — approaching front or gusty weather likely. Currently ${cond.label}, ${formatAlertTemp(tempC, unit)}.`
              : `Temperature shifted from ${formatAlertTemp(prev.tempC, unit)} to ${formatAlertTemp(tempC, unit)}. Currently ${cond.label}, winds ${windKt} knots.`;
          const rec = await this.dispatchAlert({
            id: `wx_shift_${dateIso}_${Math.floor(localHour / 3)}`,
            category: 'weather_update',
            title: shiftTitle,
            description: shiftDesc,
            severity: 'medium',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
          });
          if (!dispatchedRecord && rec) dispatchedRecord = rec;
        }
      }

      this.lastLiveWeatherReading = { tempC, pressureHpa, weatherCode: wmoCode, timestamp: nowMs };

      if (!forceBriefing) {
        const thresholds = this.prefs.thresholds;
        if (this.prefs.rules.uv_burn_risk?.enabled && uvIdx !== null && uvIdx >= thresholds.uvBurnAlertIndex) {
          this.dispatchBackground({
            id: `uv_burn_${dateIso}_${Math.floor(uvIdx)}`,
            category: 'uv_burn_risk',
            title: `High UV Burn Warning (UVI ${uvIdx.toFixed(1)})`,
            description: `Live UV Index ${uvIdx.toFixed(1)} exceeds threshold (${thresholds.uvBurnAlertIndex}).`,
            severity: uvIdx >= 10 ? 'high' : 'medium',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
          });
        }
        if (this.prefs.rules.severe_weather?.enabled && gustKt >= thresholds.windGustAlertKnots) {
          this.dispatchBackground({
            id: `wx_wind_${Math.floor(gustKt / 10) * 10}`,
            category: 'severe_weather',
            title: `High Wind Gusts (${gustKt} kt)`,
            description: `Live gusts reached ${gustKt} knots${locTag} (${formatAlertTemp(tempC, unit)}).`,
            severity: gustKt >= 50 ? 'critical' : 'high',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
          });
        }
      }

      return dispatchedRecord;
    } catch {
      return null;
    }
  }

  /**
   * Fetches official live NOAA Space Weather Prediction Center (SWPC) planetary K-index
   * and R/S/G storm scales, dispatching real space_weather alerts on Kp >= 5 or scale >= 2.
   */
  public async evaluateLiveSpaceWeather(
    lat: number,
    lon: number,
    options?: { mockKpRows?: any; mockScalesJson?: any }
  ): Promise<DispatchedAlertRecord | null> {
    this.ensureLoaded();
    if (!this.prefs.enabled || !this.prefs.rules.space_weather?.enabled) return null;
    if (!options?.mockKpRows && typeof navigator !== 'undefined' && !navigator.onLine) return null;

    const nowMs = Date.now();
    if (!options?.mockKpRows && nowMs - this.lastSpaceWeatherFetchAt < 15 * 60_000) return null;
    this.lastSpaceWeatherFetchAt = nowMs;

    try {
      const [kpRows, scalesJson] = options?.mockKpRows
        ? [options.mockKpRows, options.mockScalesJson ?? null]
        : await Promise.all([
            fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
              signal: AbortSignal.timeout(5000),
            })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null),
            fetch('https://services.swpc.noaa.gov/products/noaa-scales.json', {
              signal: AbortSignal.timeout(5000),
            })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null),
          ]);

      const parsed = parseNoaaSpaceWeatherAlert(kpRows, scalesJson);
      if (!parsed) return null;

      return await this.dispatchAlert({
        id: parsed.id,
        category: 'space_weather',
        title: parsed.title,
        description: parsed.description,
        severity: parsed.severity,
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: 'Open Solar & Space Weather monitor',
      });
    } catch {
      return null;
    }
  }

  /**
   * Schedules upcoming Optimal Sun Window notifications natively on Capacitor mobile builds.
   */
  public async scheduleNativeSunWindowReminders(
    lat: number,
    lon: number,
    cloudCoverPct: number = 0
  ) {
    this.ensureLoaded();
    if (typeof window === 'undefined') return;
    const capPlugins = (window as any).Capacitor?.Plugins;
    if (!capPlugins?.LocalNotifications) return;

    const sunRule = this.prefs.rules.optimal_sun_window;
    if (!this.prefs.enabled || !sunRule?.enabled || !this.prefs.channels.mobile_native.enabled) return;

    const sun = this.getSunWindowSnapshot(lat, lon, cloudCoverPct);
    if (!sun.windowStart || !sun.windowEnd || this.prefs.solar.completedDateIso === sun.dateIso) return;

    const nowMs = Date.now();
    const notifications: any[] = [];
    const leadMs = this.prefs.solar.preWindowLeadMinutes * 60_000;
    if (leadMs > 0 && sun.windowStart.getTime() - leadMs > nowMs) {
      notifications.push({
        id: 990001,
        title: `Sun Window Opens in ${this.prefs.solar.preWindowLeadMinutes} min`,
        body: `${sun.windowRangeLabel} • ~${sun.recommendedMinutes} min safe exposure (Type ${this.prefs.solar.skinType})`,
        schedule: { at: new Date(sun.windowStart.getTime() - leadMs) },
      });
    }
    if (sun.windowStart.getTime() > nowMs) {
      notifications.push({
        id: 990002,
        title: 'Optimal Sun Window OPEN NOW',
        body: `Recommended ~${sun.recommendedMinutes} min (Type ${this.prefs.solar.skinType}) until ${sun.windowEnd.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`,
        schedule: { at: sun.windowStart },
      });
    }
    if (sunRule.reminder.enabled && sunRule.reminder.intervalMinutes >= 5) {
      const intervalMs = sunRule.reminder.intervalMinutes * 60_000;
      const limit = sunRule.reminder.maxRepeats > 0 ? Math.min(6, sunRule.reminder.maxRepeats) : 6;
      for (let i = 1; i <= limit; i++) {
        const atMs = sun.windowStart.getTime() + i * intervalMs;
        if (atMs > nowMs && atMs < sun.windowEnd.getTime()) {
          notifications.push({
            id: 990010 + i,
            title: `[REMINDER #${i}] Optimal Sun Window Active`,
            body: `Still open! Recommended ~${sun.recommendedMinutes} min for Skin Type ${this.prefs.solar.skinType}.`,
            schedule: { at: new Date(atMs) },
          });
        }
      }
    }
    if (notifications.length > 0) {
      try {
        await capPlugins.LocalNotifications.schedule({ notifications });
      } catch {}
    }
  }

  public setHomeLocationContext(loc: { lat: number; lon: number; zoom?: number }) {
    if (!loc || !Number.isFinite(loc.lat) || !Number.isFinite(loc.lon)) return;
    const changed =
      Math.abs(this.homeLocationContext.lat - loc.lat) > 0.0005 ||
      Math.abs(this.homeLocationContext.lon - loc.lon) > 0.0005;
    this.homeLocationContext = { lat: loc.lat, lon: loc.lon, zoom: loc.zoom ?? 4.2 };
    if (changed) {
      this.scheduleCloudSyncPush();
    }
  }

  public getHomeLocationContext(): { lat: number; lon: number; zoom?: number } {
    return { ...this.homeLocationContext };
  }

  public getCloudSyncState(): AlertCloudSyncState {
    this.ensureLoaded();
    return { ...this.cloudSyncState };
  }

  private getResolvedTimezone(): string {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }

  public async setCloudSyncOptions(opts: {
    cloudSyncEnabled?: boolean;
    backgroundMonitoringEnabled?: boolean;
    homeLocation?: { lat: number; lon: number; zoom?: number };
  }): Promise<CloudSyncResult> {
    this.ensureLoaded();
    if (opts.homeLocation) {
      this.setHomeLocationContext(opts.homeLocation);
    }
    const nextBg =
      typeof opts.backgroundMonitoringEnabled === 'boolean'
        ? opts.backgroundMonitoringEnabled
        : this.cloudSyncState.backgroundMonitoringEnabled;
    const nextSync =
      nextBg || (typeof opts.cloudSyncEnabled === 'boolean' ? opts.cloudSyncEnabled : this.cloudSyncState.cloudSyncEnabled);

    this.cloudSyncState = {
      ...this.cloudSyncState,
      cloudSyncEnabled: nextSync,
      backgroundMonitoringEnabled: nextBg,
    };
    this.persistCloudSyncState();
    this.notify();

    if (nextSync) {
      return this.pushCloudSync(opts.homeLocation);
    }
    return { ok: true };
  }

  public async pushCloudSync(homeLocationOverride?: { lat: number; lon: number; zoom?: number }): Promise<CloudSyncResult> {
    this.ensureLoaded();
    if (homeLocationOverride && Number.isFinite(homeLocationOverride.lat) && Number.isFinite(homeLocationOverride.lon)) {
      this.homeLocationContext = { ...homeLocationOverride };
    }
    this.cloudSyncState = {
      ...this.cloudSyncState,
      syncStatus: 'syncing',
      syncError: null,
    };
    this.persistCloudSyncState();
    this.notify();

    try {
      const res = await fetch(getAlertProfileUrl(), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Sync-Token': this.cloudSyncState.syncToken,
        },
        body: JSON.stringify({
          profileId: this.cloudSyncState.profileId,
          syncToken: this.cloudSyncState.syncToken,
          prefs: this.prefs,
          homeLocation: this.homeLocationContext,
          timezone: this.getResolvedTimezone(),
          backgroundMonitoringEnabled: this.cloudSyncState.backgroundMonitoringEnabled,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        const errMsg = data?.error || `Sync failed (HTTP ${res.status})`;
        this.cloudSyncState = {
          ...this.cloudSyncState,
          syncStatus: 'error',
          syncError: errMsg,
          storageBackend: data?.storageBackend || this.cloudSyncState.storageBackend,
        };
        this.persistCloudSyncState();
        this.notify();
        return { ok: false, error: errMsg, storageBackend: data?.storageBackend };
      }

      const lastEvaluatedAt = data?.profile?.monitorState?.lastEvaluatedAt ?? this.cloudSyncState.lastEvaluatedAt;
      this.cloudSyncState = {
        ...this.cloudSyncState,
        lastSyncedAt: data.updatedAt || new Date().toISOString(),
        lastEvaluatedAt,
        storageBackend: data.storageBackend || this.cloudSyncState.storageBackend,
        syncStatus: 'synced',
        syncError: null,
      };
      this.persistCloudSyncState();
      this.notify();
      return {
        ok: true,
        storageBackend: data.storageBackend,
        updatedAt: data.updatedAt,
        lastEvaluatedAt,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'Unable to reach cloud sync endpoint.';
      this.cloudSyncState = {
        ...this.cloudSyncState,
        syncStatus: 'error',
        syncError: errMsg,
      };
      this.persistCloudSyncState();
      this.notify();
      return { ok: false, error: errMsg };
    }
  }

  private mergeBackgroundAlertsIntoHistory(records: any[]): number {
    if (!Array.isArray(records) || records.length === 0) return 0;
    const existingIds = new Set(this.history.map((h) => h.id));
    const additions: DispatchedAlertRecord[] = [];
    for (const r of records) {
      if (!r || !r.id || existingIds.has(r.id)) continue;
      existingIds.add(r.id);
      additions.push({
        id: String(r.id),
        category: r.category || 'severe_weather',
        title: String(r.title || '24/7 Background Alert'),
        description: String(r.description || ''),
        severity: r.severity || 'medium',
        distanceMeters: Number(r.distanceMeters || 0),
        targetCoords: r.targetCoords,
        actionText: r.actionText,
        timestamp: Number(r.timestamp || Date.now()),
        acknowledged: Boolean(r.acknowledged),
        receipts: Array.isArray(r.receipts) ? r.receipts : [],
        isReminder: Boolean(r.isReminder),
      });
    }
    if (additions.length > 0) {
      this.history = [...additions, ...this.history]
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 250);
      this.persistHistory();
    }
    return additions.length;
  }

  public async pullCloudSync(): Promise<CloudSyncResult> {
    this.ensureLoaded();
    this.cloudSyncState = {
      ...this.cloudSyncState,
      syncStatus: 'syncing',
      syncError: null,
    };
    this.persistCloudSyncState();
    this.notify();

    try {
      const url = `${getAlertProfileUrl()}?profileId=${encodeURIComponent(this.cloudSyncState.profileId)}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Sync-Token': this.cloudSyncState.syncToken,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.profile) {
        const errMsg = data?.error || `Pull failed (HTTP ${res.status})`;
        this.cloudSyncState = {
          ...this.cloudSyncState,
          syncStatus: 'error',
          syncError: errMsg,
          storageBackend: data?.storageBackend || this.cloudSyncState.storageBackend,
        };
        this.persistCloudSyncState();
        this.notify();
        return { ok: false, error: errMsg, storageBackend: data?.storageBackend };
      }

      const remoteProfile = data.profile;
      if (remoteProfile.prefs && typeof remoteProfile.prefs === 'object') {
        this.prefs = this.hydratePrefsFromRaw(remoteProfile.prefs);
        this.persistPrefs(true);
      }
      if (remoteProfile.homeLocation && Number.isFinite(remoteProfile.homeLocation.lat) && Number.isFinite(remoteProfile.homeLocation.lon)) {
        this.homeLocationContext = { ...remoteProfile.homeLocation };
      }
      const mergedAlerts = this.mergeBackgroundAlertsIntoHistory(
        remoteProfile.monitorState?.recentBackgroundAlerts || []
      );

      this.cloudSyncState = {
        ...this.cloudSyncState,
        cloudSyncEnabled: true,
        backgroundMonitoringEnabled: Boolean(remoteProfile.backgroundMonitoringEnabled),
        lastSyncedAt: remoteProfile.updatedAt || new Date().toISOString(),
        lastEvaluatedAt: remoteProfile.monitorState?.lastEvaluatedAt || null,
        storageBackend: data.storageBackend || this.cloudSyncState.storageBackend,
        syncStatus: 'synced',
        syncError: null,
      };
      this.persistCloudSyncState();
      this.notify();
      return {
        ok: true,
        storageBackend: data.storageBackend,
        updatedAt: remoteProfile.updatedAt,
        lastEvaluatedAt: this.cloudSyncState.lastEvaluatedAt,
        mergedAlerts,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'Unable to reach cloud sync endpoint.';
      this.cloudSyncState = {
        ...this.cloudSyncState,
        syncStatus: 'error',
        syncError: errMsg,
      };
      this.persistCloudSyncState();
      this.notify();
      return { ok: false, error: errMsg };
    }
  }

  public async fetchMonitorStatus(): Promise<MonitorStatusDetail> {
    try {
      const res = await fetch(getAlertMonitorStatusUrl());
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || `HTTP ${res.status}` };
      }
      return data as MonitorStatusDetail;
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Monitor endpoint unreachable.' };
    }
  }

  public async runBackgroundMonitorNow(
    homeLocationOverride?: { lat: number; lon: number; zoom?: number }
  ): Promise<BackgroundMonitorRunResult> {
    this.ensureLoaded();
    const pushRes = await this.pushCloudSync(homeLocationOverride);
    if (!pushRes.ok) {
      return { ok: false, error: pushRes.error || 'Failed to sync profile before running monitor sweep.' };
    }
    try {
      const res = await fetch(getAlertMonitorRunUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sync-Token': this.cloudSyncState.syncToken,
        },
        body: JSON.stringify({
          profileId: this.cloudSyncState.profileId,
          syncToken: this.cloudSyncState.syncToken,
          force: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        return { ok: false, error: data?.error || `Sweep failed (HTTP ${res.status})` };
      }
      if (Array.isArray(data.dispatchedRecords) && data.dispatchedRecords.length > 0) {
        this.mergeBackgroundAlertsIntoHistory(data.dispatchedRecords);
      }
      this.cloudSyncState = {
        ...this.cloudSyncState,
        lastEvaluatedAt: data.evaluatedAt || new Date().toISOString(),
      };
      this.persistCloudSyncState();
      this.notify();
      return {
        ok: true,
        skipped: Boolean(data.skipped),
        reason: data.reason || null,
        evaluatedAt: data.evaluatedAt,
        feedsChecked: data.feedsChecked,
        candidatesFound: data.candidatesFound,
        alertsTriggered: data.alertsTriggered,
      };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to reach monitor run endpoint.' };
    }
  }

  public getPairingCode(): string {
    this.ensureLoaded();
    const raw = JSON.stringify({
      profileId: this.cloudSyncState.profileId,
      syncToken: this.cloudSyncState.syncToken,
    });
    if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
      return `sphinx-sync:${window.btoa(raw)}`;
    }
    return `sphinx-sync:${raw}`;
  }

  public async applyPairingCode(code: string): Promise<CloudSyncResult> {
    this.ensureLoaded();
    const trimmed = String(code || '').trim();
    if (!trimmed) {
      return { ok: false, error: 'Pairing code is required.' };
    }
    try {
      const payloadStr = trimmed.startsWith('sphinx-sync:') ? trimmed.slice('sphinx-sync:'.length) : trimmed;
      const decodedStr =
        payloadStr.startsWith('{')
          ? payloadStr
          : typeof window !== 'undefined' && typeof window.atob === 'function'
            ? window.atob(payloadStr)
            : payloadStr;
      const parsed = JSON.parse(decodedStr);
      if (!parsed?.profileId || !parsed?.syncToken || String(parsed.syncToken).length < 16) {
        return { ok: false, error: 'Invalid SPHINX pairing code.' };
      }
      this.cloudSyncState = {
        ...this.cloudSyncState,
        profileId: String(parsed.profileId).trim(),
        syncToken: String(parsed.syncToken).trim(),
        cloudSyncEnabled: true,
        syncError: null,
      };
      this.persistCloudSyncState();
      this.notify();
      return this.pullCloudSync();
    } catch {
      return { ok: false, error: 'Could not decode pairing code. Paste the full sphinx-sync:... string.' };
    }
  }

  public async deleteCloudSyncProfile(): Promise<{ ok: boolean; error?: string }> {
    this.ensureLoaded();
    try {
      const url = `${getAlertProfileUrl()}?profileId=${encodeURIComponent(this.cloudSyncState.profileId)}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: {
          'X-Sync-Token': this.cloudSyncState.syncToken,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        return { ok: false, error: data?.error || `Delete failed (HTTP ${res.status})` };
      }
      this.cloudSyncState = {
        ...this.cloudSyncState,
        cloudSyncEnabled: false,
        backgroundMonitoringEnabled: false,
        lastSyncedAt: null,
        lastEvaluatedAt: null,
        syncStatus: 'idle',
        syncError: null,
      };
      this.persistCloudSyncState();
      this.notify();
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to delete cloud profile.' };
    }
  }
}

function TacticalSentinelEngineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const alertDispatchEngine = new AlertDispatchEngine();
