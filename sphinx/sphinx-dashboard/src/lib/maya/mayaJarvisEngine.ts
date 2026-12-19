"use client";

import { askSphinxAI, MapAction, MapContext } from '../intelligence/aiClient';
import {
  alertDispatchEngine,
  AlertCategory,
  AlertChannelId,
  AlertSeverity,
  resolveAlertAnchor,
} from '../alerts/alertDispatchEngine';
import { computeOptimalSunWindow, OptimalSunWindowSummary } from '../solar/sunExposureEngine';
import { fetchUnifiedWeatherTelemetry } from '../intelligence/weatherSentinelEngine';
import { getMayaTtsUrl } from '../apiConfig';

export type MayaState = 'standby' | 'listening' | 'thinking' | 'speaking' | 'alert';
export type MayaVoiceId = 'maya' | 'elena' | 'aria' | 'sage' | 'atlas';

export const MAYA_VOICE_OPTIONS: Array<{ id: MayaVoiceId; label: string; desc: string }> = [
  { id: 'maya', label: 'Maya (Warm Neural)', desc: 'Natural human co-pilot' },
  { id: 'elena', label: 'Elena (Expressive)', desc: 'Engaging warm female' },
  { id: 'aria', label: 'Aria (Crisp)', desc: 'Clear studio narrator' },
  { id: 'sage', label: 'Sage (Composed)', desc: 'Calm tactical analyst' },
  { id: 'atlas', label: 'Atlas (Deep)', desc: 'Commanding baritone' },
];

export type MayaHudAction =
  | { type: 'FLY_TO'; payload: { lat: number; lon: number; zoom?: number; pitch?: number; label?: string } }
  | { type: 'GO_HOME' }
  | { type: 'CAMERA_CONTROL'; payload: { zoomDelta?: number; pitch?: number; bearing?: number; reset?: boolean } }
  | { type: 'SET_BASEMAP'; payload: { mode: 'street' | 'dark' | 'satellite' } }
  | { type: 'TOGGLE_LAYER'; payload: { layers: Record<string, boolean> } }
  | { type: 'APPLY_PRESET'; payload: { presetId: string } }
  | {
      type: 'OPEN_MODULE';
      payload: {
        module:
          | 'alerts'
          | 'directions'
          | 'weather'
          | 'crime'
          | 'cbrn'
          | 'space_weather'
          | 'cyberchef'
          | 'blacks_law'
          | 'constitution'
          | 'flora'
          | 'outages'
          | 'geofence'
          | 'settings'
          | 'ai_analyst'
          | 'tier_upgrade';
      };
    }
  | { type: 'TEST_ALERT' }
  | { type: 'ACKNOWLEDGE_ALERTS' }
  | { type: 'LOAD_CRIME' | 'SIMULATE_DAM_BREACH' | 'SIMULATE_DISASTER' | 'HIGHLIGHT_ZONE'; payload: any };

export interface MayaContext {
  center: { lat: number; lon: number };
  zoom: number;
  pitch?: number;
  city?: string;
  homeLocation?: { lat: number; lon: number; zoom: number };
  basemapMode?: string;
  activeLayers: Record<string, boolean | undefined>;
  layerCounts: {
    wildfires: number;
    earthquakes: number;
    aircraft: number;
    vessels: number;
    cellTowers: number;
    cameras: number;
    cables: number;
    disasters: number;
  };
  weather?: {
    windSpeedKnots: number;
    windDirectionDeg: number;
    tempC: number;
    humidity?: number;
    pressureHpa?: number;
  };
  unreadAlerts: number;
  activeAlertsCount: number;
}

export interface MayaResponse {
  text: string;
  spokenText: string;
  actions: MayaHudAction[];
  quickFollowups?: string[];
  sources?: string[];
  isDeepIntel?: boolean;
}

const LAYER_SYNONYMS: Array<{ patterns: string[]; keys: string[]; label: string }> = [
  { patterns: ['wildfire', 'wildfires', 'fire', 'fires', 'thermal'], keys: ['wildfires'], label: 'Wildfires' },
  { patterns: ['earthquake', 'earthquakes', 'quake', 'quakes', 'seismic'], keys: ['earthquakes'], label: 'Earthquakes' },
  { patterns: ['aircraft', 'planes', 'flights', 'ads-b', 'adsb', 'aviation'], keys: ['aircraft'], label: 'Live Aircraft' },
  { patterns: ['vessel', 'vessels', 'ships', 'maritime', 'ais', 'boats'], keys: ['vessels'], label: 'Maritime AIS' },
  { patterns: ['cell tower', 'cell towers', 'towers', 'antennas'], keys: ['cell_towers'], label: 'Cell Towers' },
  { patterns: ['camera', 'cameras', 'alpr', 'flock', 'surveillance'], keys: ['cameras'], label: 'ALPR Cameras' },
  { patterns: ['crime heatmap', 'heatmap'], keys: ['crime_heatmap'], label: 'Crime Heatmap' },
  { patterns: ['crime', 'incidents'], keys: ['crime_live'], label: 'Live Crime' },
  { patterns: ['weather radar', 'precipitation', 'rain', 'doppler', 'radar'], keys: ['weather_radar'], label: 'Weather Radar' },
  { patterns: ['lightning', 'strikes', 'storms'], keys: ['lightning'], label: 'Lightning' },
  { patterns: ['power', 'grid', 'substations', 'power lines'], keys: ['power', 'power_lines'], label: 'Power Grid' },
  { patterns: ['dam', 'dams', 'inundation'], keys: ['dams'], label: 'Dams' },
  { patterns: ['flood', 'flooding', 'flood zones'], keys: ['flood_zones'], label: 'Flood Zones' },
  { patterns: ['military base', 'military bases', 'bases'], keys: ['military_bases'], label: 'Military Bases' },
  { patterns: ['bunker', 'bunkers', 'shelters'], keys: ['military_bunkers', 'citizen_bunkers'], label: 'Bunkers' },
  { patterns: ['cyber', 'cyber attack', 'cyber attacks', 'ddos'], keys: ['cyber_attacks'], label: 'Cyber Attacks' },
  { patterns: ['cable', 'cables', 'submarine'], keys: ['submarine_cables'], label: 'Subsea Cables' },
  { patterns: ['trail', 'trails', 'hiking'], keys: ['trails'], label: 'Trails' },
  { patterns: ['campsite', 'campsites', 'camping'], keys: ['campsites'], label: 'Campsites' },
  { patterns: ['spring', 'springs', 'water'], keys: ['springs'], label: 'Natural Springs' },
  { patterns: ['public land', 'public lands', 'blm'], keys: ['public_lands'], label: 'Public Lands' },
  { patterns: ['toxic', 'superfund', 'hazmat'], keys: ['toxic_sites'], label: 'Toxic Sites' },
  { patterns: ['road closure', 'road closures', 'closures', 'traffic'], keys: ['road_closures'], label: 'Road Closures' },
  { patterns: ['snowboard', 'ski', 'resorts', 'piste'], keys: ['snowboard_trails'], label: 'Alpine Resorts' },
  { patterns: ['solar', 'terminator', 'day night', 'night line'], keys: ['solar_terminator'], label: 'Solar Terminator' },
  { patterns: ['wind', 'wind hud'], keys: ['wind_hud'], label: 'Wind HUD' },
];

const KNOWN_PLACES: Record<string, { lat: number; lon: number; zoom: number; label: string }> = {
  'washington dc': { lat: 38.9072, lon: -77.0369, zoom: 11.5, label: 'Washington, D.C.' },
  'dc': { lat: 38.9072, lon: -77.0369, zoom: 11.5, label: 'Washington, D.C.' },
  'pentagon': { lat: 38.8719, lon: -77.0563, zoom: 14.5, label: 'The Pentagon' },
  'new york': { lat: 40.7128, lon: -74.006, zoom: 11.5, label: 'New York City' },
  'nyc': { lat: 40.7128, lon: -74.006, zoom: 11.5, label: 'New York City' },
  'manhattan': { lat: 40.7831, lon: -73.9712, zoom: 12.5, label: 'Manhattan' },
  'los angeles': { lat: 34.0522, lon: -118.2437, zoom: 11, label: 'Los Angeles' },
  'la': { lat: 34.0522, lon: -118.2437, zoom: 11, label: 'Los Angeles' },
  'san francisco': { lat: 37.7749, lon: -122.4194, zoom: 12, label: 'San Francisco' },
  'chicago': { lat: 41.8781, lon: -87.6298, zoom: 11.5, label: 'Chicago' },
  'miami': { lat: 25.7617, lon: -80.1918, zoom: 11.5, label: 'Miami' },
  'seattle': { lat: 47.6062, lon: -122.3321, zoom: 11.5, label: 'Seattle' },
  'austin': { lat: 30.2672, lon: -97.7431, zoom: 11.5, label: 'Austin' },
  'denver': { lat: 39.7392, lon: -104.9903, zoom: 11.5, label: 'Denver' },
  'tahoe': { lat: 39.0968, lon: -120.0324, zoom: 11, label: 'Lake Tahoe' },
  'lake tahoe': { lat: 39.0968, lon: -120.0324, zoom: 11, label: 'Lake Tahoe' },
  'area 51': { lat: 37.2431, lon: -115.793, zoom: 12.5, label: 'Groom Lake Sector' },
  'london': { lat: 51.5072, lon: -0.1276, zoom: 11, label: 'London' },
  'tokyo': { lat: 35.6762, lon: 139.6503, zoom: 11, label: 'Tokyo' },
  'taipei': { lat: 25.033, lon: 121.5654, zoom: 11.5, label: 'Taipei' },
  'kyiv': { lat: 50.4501, lon: 30.5234, zoom: 11, label: 'Kyiv' },
};

export function stripMarkdownForSpeech(text: string): string {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function describeSunWindow(sun: OptimalSunWindowSummary, doneToday: boolean): string {
  if (doneToday) return `Sun exposure logged complete today (${sun.windowRangeLabel})`;
  if (sun.status === 'open') return `Sun window OPEN NOW (${sun.minutesUntilClose ?? '?'} min left, ${sun.windowRangeLabel})`;
  if (sun.status === 'closing_soon') return `Sun window CLOSING SOON (${sun.minutesUntilClose ?? '?'} min left, ${sun.windowRangeLabel})`;
  if (sun.status === 'pre_window' || sun.status === 'before_window') {
    return `Sun window opens in ~${sun.minutesUntilOpen ?? '?'} min (${sun.windowRangeLabel})`;
  }
  if (sun.status === 'passed') return `Sun window passed today (${sun.windowRangeLabel})`;
  return `Peak solar elevation below threshold today (${sun.peakElevationDeg.toFixed(1)}°)`;
}

export function buildSitrepSummary(ctx: MayaContext): MayaResponse {
  const sector = ctx.city || `${ctx.center.lat.toFixed(2)}°, ${ctx.center.lon.toFixed(2)}°`;
  const wind = ctx.weather
    ? `${Math.round(ctx.weather.windSpeedKnots)} knots (${Math.round(ctx.weather.tempC)}°C)`
    : 'telemetry nominal';
  const totalAlerts = ctx.unreadAlerts;
  const sun = alertDispatchEngine.getSunWindowSnapshot(ctx.center.lat, ctx.center.lon);
  const sunDesc = describeSunWindow(sun, alertDispatchEngine.isSunCompletedToday());
  const readiness = Math.max(
    15,
    100 - totalAlerts * 7 - Math.min(25, ctx.layerCounts.wildfires * 2) - Math.min(20, ctx.layerCounts.disasters * 4)
  );

  const text = [
    `### MAYA TACTICAL SITREP — ${sector}`,
    `- **Readiness Index:** \`${readiness}%\` | **Coords:** \`${ctx.center.lat.toFixed(4)}, ${ctx.center.lon.toFixed(4)}\` (Zoom \`${ctx.zoom.toFixed(1)}\`)`,
    `- **Atmospheric & Solar:** ${wind} • ${sunDesc}`,
    `- **Tracked Assets:** ${ctx.layerCounts.aircraft} aircraft, ${ctx.layerCounts.vessels} maritime vessels, ${ctx.layerCounts.cellTowers} cell nodes, ${ctx.layerCounts.cameras} cameras`,
    `- **Active Hazards:** ${ctx.layerCounts.wildfires} wildfires, ${ctx.layerCounts.earthquakes} seismic events, ${ctx.layerCounts.disasters} disaster feeds`,
    `- **Alert Posture:** ${totalAlerts > 0 ? `${totalAlerts} unacknowledged tactical alerts` : 'Perimeter nominal, zero unread alerts'}`,
  ].join('\n');

  const spokenText = `Sitrep for ${sector}. Readiness index ${readiness} percent. Wind is ${wind}. Tracking ${ctx.layerCounts.aircraft} aircraft, ${ctx.layerCounts.cellTowers} cell towers, ${ctx.layerCounts.wildfires} wildfires, and ${ctx.layerCounts.earthquakes} seismic events. ${totalAlerts > 0 ? `You have ${totalAlerts} unread alerts.` : 'All perimeter alerts are nominal.'} ${sunDesc}.`;

  return {
    text,
    spokenText,
    actions: [],
    quickFollowups: ['10-day weather', 'Optimal sun window', 'Emergency protocol', 'Airspace watch'],
    sources: ['Live SPHINX Telemetry Matrix', 'Solar Horizon Ephemeris'],
  };
}

async function resolvePlace(query: string): Promise<{ lat: number; lon: number; zoom: number; label: string } | null> {
  const trimmed = query.trim();
  const coordMatch = trimmed.match(/(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      return { lat, lon, zoom: 13, label: `${lat.toFixed(4)}, ${lon.toFixed(4)}` };
    }
  }

  const lower = trimmed.toLowerCase();
  if (KNOWN_PLACES[lower]) return KNOWN_PLACES[lower];

  try {
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=1`, {
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const data = await res.json();
      const feat = data?.features?.[0];
      if (feat?.geometry?.coordinates?.length >= 2) {
        const [lon, lat] = feat.geometry.coordinates;
        const p = feat.properties || {};
        const label = [p.name, p.city, p.state, p.country].filter(Boolean).slice(0, 2).join(', ') || trimmed;
        return { lat: Number(lat), lon: Number(lon), zoom: 12, label };
      }
    }
  } catch {}
  return null;
}

function handleSunWindowCommand(q: string, ctx: MayaContext): MayaResponse | null {
  const isSunDone = /\b(got my sun|took my sun|sun complete|completed sun|finished sun|done with sun)\b/i.test(q);
  if (isSunDone) {
    alertDispatchEngine.markSunExposureCompleteToday();
    return {
      text: `Logged your sun exposure for today and silenced **Optimal Sun Window** recurring reminders until tomorrow.`,
      spokenText: `Sun exposure marked complete for today. Recurring sun reminders are paused until tomorrow.`,
      actions: [],
      quickFollowups: ['Full sitrep', 'Open alerts'],
    };
  }

  const mentionsSunWindow = /\b(sun\s*(time|window|exposure)|vitamin\s*d|uvb\s*window|optimal\s*sun)\b/i.test(q);
  if (!mentionsSunWindow) return null;

  const prefs = alertDispatchEngine.getPreferences();
  const anchor = resolveAlertAnchor(prefs.referenceMode, ctx.homeLocation, ctx.center);
  const minMatch = q.match(/every\s+(\d+)\s*(m|min|mins|minute|minutes|h|hr|hour|hours)/i);
  const wantsReminder = /\b(remind|alert|notify|arm|enable|recurring|repeat|miss)\b/i.test(q);

  if (wantsReminder) {
    const intervalMin = minMatch
      ? minMatch[2].toLowerCase().startsWith('h')
        ? Math.max(5, Number(minMatch[1]) * 60)
        : Math.max(5, Number(minMatch[1]))
      : prefs.rules.optimal_sun_window?.reminder?.intervalMinutes || 15;
    alertDispatchEngine.updatePreferences({
      enabled: true,
      reminders: { ...prefs.reminders, globalEnabled: true },
    });
    alertDispatchEngine.updateRule('optimal_sun_window', {
      enabled: true,
      reminder: {
        enabled: true,
        intervalMinutes: intervalMin,
        maxRepeats: prefs.rules.optimal_sun_window?.reminder?.maxRepeats ?? 8,
        stopOnAck: true,
      },
    });
  }

  const sun = alertDispatchEngine.getSunWindowSnapshot(anchor.lat, anchor.lon);
  const doneToday = alertDispatchEngine.isSunCompletedToday();
  const armed = alertDispatchEngine.getPreferences().rules.optimal_sun_window;
  const remText = armed?.reminder?.enabled
    ? `Recurring reminders **ON** every **${armed.reminder.intervalMinutes} min**`
    : 'Recurring reminders OFF';

  const statusLine = doneToday
    ? 'Status: **Completed today**'
    : sun.status === 'open'
      ? `Status: **OPEN NOW** (${sun.minutesUntilClose} min remaining)`
      : sun.status === 'closing_soon'
        ? `Status: **CLOSING SOON** (${sun.minutesUntilClose} min left!)`
        : sun.status === 'pre_window'
          ? `Status: Opens in **~${sun.minutesUntilOpen} min**`
          : sun.status === 'before_window'
            ? `Status: Upcoming in **~${sun.minutesUntilOpen} min**`
            : sun.status === 'passed'
              ? 'Status: Today\'s window has passed'
              : 'Status: Peak solar elevation below threshold today';

  return {
    text: [
      `### ☀️ OPTIMAL SUN / VITAMIN D WINDOW`,
      `- **Window:** \`${sun.windowRangeLabel}\` (${sun.mode === 'uvb_vitamin_d' ? 'Active UVB' : sun.mode === 'uva_peak_midday' ? 'Midday UVA Peak' : 'Low Angle'})`,
      `- **${statusLine}**`,
      `- **Safe Dose (Skin Type ${prefs.solar.skinType}):** **~${sun.recommendedMinutes} min** (Current Elev \`${sun.currentElevationDeg}°\`, Peak \`${sun.peakElevationDeg}°\`, UVI \`${sun.effectiveUVI}\`)`,
      `- **Reminders:** ${remText}`,
    ].join('\n'),
    spokenText: `Your optimal sun window today is ${sun.windowRangeLabel}. Recommended safe exposure for skin type ${prefs.solar.skinType} is about ${sun.recommendedMinutes} minutes. ${doneToday ? 'You already marked today complete.' : sun.status === 'open' ? `The window is open now with ${sun.minutesUntilClose} minutes left.` : sun.minutesUntilOpen !== null ? `It opens in ${sun.minutesUntilOpen} minutes.` : ''} ${wantsReminder ? `I armed recurring reminders every ${armed.reminder.intervalMinutes} minutes.` : ''}`,
    actions: wantsReminder ? [{ type: 'OPEN_MODULE', payload: { module: 'alerts' } }] : [],
    quickFollowups: ['I got my sun today', 'Remind me every 15m for sun window', 'Open alerts'],
  };
}

function handleVoiceAlertRuleCommand(q: string): MayaResponse | null {
  const categoryMap: Array<{ words: string[]; category: AlertCategory; label: string }> = [
    { words: ['optimal sun', 'sun window', 'vitamin d', 'sun exposure'], category: 'optimal_sun_window', label: 'Optimal Sun Window' },
    { words: ['uv burn', 'uv index'], category: 'uv_burn_risk', label: 'High UV Burn Risk' },
    { words: ['loiter', 'loitering', 'isr'], category: 'aircraft_loiter', label: 'Loitering Aircraft' },
    { words: ['drone dock', 'dfr'], category: 'drone_dock_activity', label: 'Drone Dock Proximity' },
    { words: ['drone', 'drones', 'uav', 'quadcopter'], category: 'drone_proximity', label: 'Drones Within Range' },
    { words: ['plane', 'planes', 'aircraft', 'airplane', 'flight', 'flights'], category: 'aircraft_proximity', label: 'Planes Within Range' },
    { words: ['wildfire', 'fire spread', 'fire', 'fires'], category: 'wildfire_vector', label: 'Wildfire' },
    { words: ['earthquake', 'quake', 'seismic'], category: 'earthquake_seismic', label: 'Earthquake' },
    { words: ['disaster', 'disasters', 'cyclone', 'volcano'], category: 'natural_disaster', label: 'Natural Disasters' },
    { words: ['lightning', 'thunderstorm'], category: 'lightning_strike', label: 'Lightning Strikes' },
    { words: ['space weather', 'solar storm', 'kp index', 'geomagnetic'], category: 'space_weather', label: 'Space Weather (Kp / Solar Storm)' },
    { words: ['weather update', 'weather briefing', 'weather alerts', 'rain alert', 'snow alert'], category: 'weather_update', label: 'Weather Updates & Briefings' },
    { words: ['weather', 'wind', 'storm', 'freeze', 'heat'], category: 'severe_weather', label: 'Severe Weather' },
    { words: ['flood', 'dam', 'inundation'], category: 'flood_dam_risk', label: 'Flood & Dam Risk' },
    { words: ['toxic', 'superfund', 'chemical spray'], category: 'toxic_chemical_site', label: 'Toxic / Superfund Sites' },
    { words: ['crime', 'shooting', 'robbery'], category: 'crime_hotspot', label: 'Crime Cluster' },
    { words: ['camera', 'alpr', 'flock'], category: 'alpr_camera', label: 'ALPR Surveillance' },
    { words: ['road closure', 'roadblock', 'closure', 'traffic'], category: 'road_closure', label: 'Road Closures' },
    { words: ['vessel', 'ship', 'maritime', 'ais'], category: 'maritime_ais', label: 'Maritime AIS' },
    { words: ['outage', 'grid', 'internet'], category: 'grid_outage', label: 'Infrastructure Outage' },
    { words: ['power plant', 'substation'], category: 'power_infrastructure', label: 'Power Infrastructure' },
    { words: ['cell tower', 'tower', 'rf node'], category: 'cell_tower_signal', label: 'Cell Towers' },
    { words: ['data center', 'cable'], category: 'subsea_datacenter', label: 'Data Centers & Cables' },
    { words: ['military', 'bunker', 'radar'], category: 'military_defense_asset', label: 'Military & Defense' },
    { words: ['hospital', 'emergency', 'shelter'], category: 'emergency_medical', label: 'Emergency Medical' },
    { words: ['spring', 'water source'], category: 'water_spring_foraging', label: 'Natural Springs' },
    { words: ['cyber', 'ddos', 'breach'], category: 'cyber_attack', label: 'Cyber Attack' },
    { words: ['cbrn', 'radiation', 'hazmat'], category: 'cbrn_hazard', label: 'CBRN Hazard' },
  ];

  const matchedCat = categoryMap.find((c) => c.words.some((w) => q.includes(w)));
  if (!matchedCat) return null;

  const distMatch = q.match(/(\d+)\s*(km|kilometer|kilometers|mi|mile|miles)/i);
  let radiusKm: number | undefined;
  if (distMatch) {
    const num = Number(distMatch[1]);
    radiusKm = distMatch[2].toLowerCase().startsWith('mi') ? Math.round(num * 1.609) : num;
  }

  const repeatMatch = q.match(/every\s+(\d+)\s*(m|min|mins|minute|minutes|h|hr|hour|hours)/i);
  const reminderMinutes = repeatMatch
    ? repeatMatch[2].toLowerCase().startsWith('h')
      ? Math.max(5, Number(repeatMatch[1]) * 60)
      : Math.max(5, Number(repeatMatch[1]))
    : undefined;

  const enabledChannels: string[] = [];
  const channelChecks: Array<{ keyword: string; channel: AlertChannelId; name: string }> = [
    { keyword: 'email', channel: 'email', name: 'Email' },
    { keyword: 'sms', channel: 'sms', name: 'SMS' },
    { keyword: 'text', channel: 'sms', name: 'SMS' },
    { keyword: 'discord', channel: 'discord', name: 'Discord' },
    { keyword: 'slack', channel: 'slack', name: 'Slack' },
    { keyword: 'telegram', channel: 'telegram', name: 'Telegram' },
    { keyword: 'push', channel: 'browser', name: 'Browser Push' },
    { keyword: 'ntfy', channel: 'ntfy', name: 'ntfy Push' },
  ];
  for (const ch of channelChecks) {
    if (q.includes(ch.keyword)) {
      alertDispatchEngine.updateChannel(ch.channel, { enabled: true });
      enabledChannels.push(ch.name);
    }
  }

  const sev: AlertSeverity = q.includes('critical') ? 'critical' : q.includes('medium') ? 'medium' : 'high';
  const prevPrefs = alertDispatchEngine.getPreferences();
  alertDispatchEngine.updatePreferences({
    enabled: true,
    ...(reminderMinutes ? { reminders: { ...prevPrefs.reminders, globalEnabled: true } } : {}),
  });
  alertDispatchEngine.updateRule(matchedCat.category, {
    enabled: true,
    minSeverity: sev,
    ...(radiusKm ? { radiusKm } : {}),
    ...(reminderMinutes
      ? {
          reminder: {
            enabled: true,
            intervalMinutes: reminderMinutes,
            maxRepeats: prevPrefs.rules[matchedCat.category]?.reminder?.maxRepeats ?? 3,
            stopOnAck: true,
          },
        }
      : {}),
  });

  const radiusDesc = radiusKm ? ` within **${radiusKm} km**` : '';
  const chDesc = enabledChannels.length > 0 ? ` via **${[...new Set(enabledChannels)].join(', ')}**` : '';
  const remDesc = reminderMinutes ? ` with recurring reminders every **${reminderMinutes} min**` : '';

  return {
    text: `Armed **${matchedCat.label}** alert rule${radiusDesc} (${sev.toUpperCase()}+)${chDesc}${remDesc}.`,
    spokenText: `Understood. I have armed ${matchedCat.label} alerts${radiusKm ? ` within ${radiusKm} kilometers` : ''}${enabledChannels.length ? ` via ${[...new Set(enabledChannels)].join(' and ')}` : ''}${reminderMinutes ? ` with recurring reminders every ${reminderMinutes} minutes` : ''}.`,
    actions: [{ type: 'OPEN_MODULE', payload: { module: 'alerts' } }],
    quickFollowups: ['Run test alert', 'Full sitrep'],
  };
}

async function handleWeatherForecastCommand(q: string, ctx: MayaContext): Promise<MayaResponse> {
  const sector = ctx.city || `${ctx.center.lat.toFixed(2)}°, ${ctx.center.lon.toFixed(2)}°`;
  try {
    const telemetry = await fetchUnifiedWeatherTelemetry(ctx.center.lat, ctx.center.lon, sector);
    const days = telemetry.hourlyByDay || [];
    const cur = telemetry.current;
    const summaryLines = days.slice(0, 5).map((d) => {
      const precipNotes: string[] = [];
      if (d.rainSumIn >= 0.02) precipNotes.push(`${d.rainSumIn.toFixed(2)}in rain`);
      if (d.snowSumIn >= 0.05) precipNotes.push(`${d.snowSumIn.toFixed(1)}in snow`);
      const precipText =
        precipNotes.length > 0
          ? ` • ${precipNotes.join(', ')}`
          : d.precipProbMax >= 20
            ? ` • ${d.precipProbMax}% precip`
            : '';
      return `- **${d.dayLabel} (${d.date}):** ${d.icon} ${d.conditionText}, High ${d.tempMaxF}°F / Low ${d.tempMinF}°F, Wind ${d.maxWindMph} mph (gusts ${d.maxGustMph} mph)${precipText}`;
    });
    const wetDays = days.filter((d) => d.rainSumIn >= 0.05 || d.snowSumIn >= 0.2 || d.precipProbMax >= 50);
    const windPeak = days.reduce(
      (best, d) => (d.maxGustMph > best.maxGustMph ? d : best),
      days[0] || { dayLabel: 'Today', maxGustMph: 0 }
    );

    const text = [
      `### 11-DAY HOURLY ATMOSPHERIC OUTLOOK — ${sector}`,
      `- **Now:** ${cur.conditionText}, ${cur.tempF}°F (feels like ${cur.feelsLikeF}°F), Wind ${cur.windSpeedMph} mph`,
      ...summaryLines,
      days.length > 5
        ? `- **Extended Window (Days +5 to +10):** ${
            wetDays.length > 0
              ? `${wetDays.length} precipitation day(s) projected; peak gusts ${windPeak.maxGustMph} mph (${windPeak.dayLabel}).`
              : `Dry pattern through Day +10; peak gusts ${windPeak.maxGustMph} mph (${windPeak.dayLabel}).`
          }`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const spokenText = `Atmospheric outlook for ${sector}. Currently ${cur.conditionText} at ${cur.tempF} degrees Fahrenheit with ${cur.windSpeedMph} mile per hour wind. ${
      wetDays.length > 0
        ? `Expect ${wetDays.length} precipitation days over the next 10 days, starting ${wetDays[0].dayLabel}.`
        : `Conditions look mostly dry over the next 10 days, with peak gusts up to ${windPeak.maxGustMph} miles per hour on ${windPeak.dayLabel}.`
    }`;

    return {
      text,
      spokenText,
      actions:
        q.includes('open') || q.includes('show')
          ? [{ type: 'OPEN_MODULE', payload: { module: 'weather' } }]
          : [],
      quickFollowups: ['Open weather panel', 'Optimal sun window', 'Emergency protocol'],
      sources: ['Open-Meteo 11-Day Hourly Weather Sentinel'],
    };
  } catch {
    return {
      text: `Live 11-day forecast telemetry is syncing. Opening the Weather & Wind HUD so you can inspect hourly projections directly.`,
      spokenText: `Opening weather telemetry panel now.`,
      actions: [{ type: 'OPEN_MODULE', payload: { module: 'weather' } }],
      quickFollowups: ['Full sitrep', 'Optimal sun window'],
    };
  }
}

function handleAutonomousProtocol(q: string, ctx: MayaContext): MayaResponse | null {
  const sector = ctx.city || `${ctx.center.lat.toFixed(2)}°, ${ctx.center.lon.toFixed(2)}°`;

  // Crisis / Emergency / Bug-Out Protocol
  if (/\b(emergency protocol|crisis protocol|bug.?out protocol|lockdown protocol|red alert|evac protocol|defcon)\b/.test(q)) {
    const threatSum = ctx.layerCounts.wildfires + ctx.layerCounts.earthquakes + ctx.layerCounts.disasters;
    return {
      text: [
        `### AUTONOMOUS CRISIS PROTOCOL ENGAGED — ${sector}`,
        `- Switched base terrain to **Satellite Reconnaissance**`,
        `- Activated **Wildfires**, **Seismic**, **Weather Radar**, **Disaster Feeds**, **Road Closures**, and **Shelter/Bunker** overlays`,
        `- Indexed **${threatSum}** regional hazard markers and **${ctx.layerCounts.aircraft}** tracked aircraft`,
        `- Perimeter & disaster rules remain armed across all enabled notification channels`,
      ].join('\n'),
      spokenText: `Crisis protocol engaged for ${sector}. Switching to satellite reconnaissance and activating wildfire, seismic, road closure, weather radar, and shelter layers. ${threatSum} active hazards indexed.`,
      actions: [
        { type: 'SET_BASEMAP', payload: { mode: 'satellite' } },
        {
          type: 'TOGGLE_LAYER',
          payload: {
            layers: {
              wildfires: true,
              earthquakes: true,
              weather_radar: true,
              road_closures: true,
              citizen_bunkers: true,
              disasters: true,
            },
          },
        },
      ],
      quickFollowups: ['10-day weather', 'Plot bug-out route', 'Open alerts'],
      sources: ['Autonomous Readiness Orchestrator'],
    };
  }

  // Airspace & RF Perimeter Watch Protocol
  if (/\b(airspace watch|sky watch|drone watch|perimeter watch|sweep sky|airspace protocol)\b/.test(q)) {
    alertDispatchEngine.updateRule('aircraft_proximity', { enabled: true, radiusKm: 25 });
    return {
      text: [
        `### AIRSPACE & RF WATCH ARMED — ${sector}`,
        `- Activated **Live Aircraft (ADS-B)**, **Cell Towers**, **ALPR Cameras**, and **Lightning** layers`,
        `- Armed **Aircraft / Drone Proximity** alert rule at **25 km** radius`,
        `- Tracking **${ctx.layerCounts.aircraft}** aircraft and **${ctx.layerCounts.cellTowers}** cellular nodes in view`,
      ].join('\n'),
      spokenText: `Airspace and RF watch armed for ${sector}. Aircraft, cell tower, and camera telemetry online, with a 25 kilometer proximity perimeter active. Currently tracking ${ctx.layerCounts.aircraft} aircraft.`,
      actions: [
        {
          type: 'TOGGLE_LAYER',
          payload: {
            layers: {
              aircraft: true,
              cell_towers: true,
              cameras: true,
              lightning: true,
            },
          },
        },
      ],
      quickFollowups: ['Full sitrep', 'Open alerts', 'Emergency protocol'],
      sources: ['ADS-B + RF Perimeter Sentinel'],
    };
  }

  // Solar & Bio-Optimization Protocol
  if (/\b(bio.?opt|solar protocol|circadian|uv protocol)\b/.test(q)) {
    const sun = alertDispatchEngine.getSunWindowSnapshot(ctx.center.lat, ctx.center.lon);
    const sunDesc = describeSunWindow(sun, alertDispatchEngine.isSunCompletedToday());
    alertDispatchEngine.updateRule('optimal_sun_window', { enabled: true });
    return {
      text: [
        `### SOLAR BIO-OPTIMIZATION PROTOCOL`,
        `- **Status:** ${sunDesc}`,
        `- **Window:** ${sun.windowRangeLabel} • **UVI:** ${sun.effectiveUVI.toFixed(1)} • **Recommended Exposure:** ${sun.recommendedMinutes} min`,
        `- **Solar Terminator** overlay activated and **Optimal Sun Window** recurring reminders enabled`,
      ].join('\n'),
      spokenText: `Solar bio-optimization active. ${sunDesc}. Recommended session is ${sun.recommendedMinutes} minutes with recurring reminders armed.`,
      actions: [
        { type: 'TOGGLE_LAYER', payload: { layers: { solar_terminator: true } } },
        { type: 'OPEN_MODULE', payload: { module: 'space_weather' } },
      ],
      quickFollowups: ['Log my sun exposure today', '10-day weather', 'Open alerts'],
      sources: ['Solar Horizon Ephemeris'],
    };
  }

  return null;
}

export async function processMayaCommand(
  rawInput: string,
  ctx: MayaContext,
  options?: { deepResearch?: boolean }
): Promise<MayaResponse> {
  const input = rawInput.trim();
  const q = input.toLowerCase();

  if (!input) {
    return buildSitrepSummary(ctx);
  }

  // 1. Identity / Greeting
  if (/^(hey |hi |hello |good (morning|afternoon|evening) )?maya[\s!?.]*$/i.test(q) || q.includes('are you online') || q.includes('status check')) {
    return {
      text: `Maya 3D Autonomous Co-Pilot online. All ${Object.values(ctx.activeLayers).filter(Boolean).length} active telemetry layers nominal. Ask for a SITREP, 10-day forecast, optimal sun window, crisis protocol, or any deep-intelligence research.`,
      spokenText: `Maya online and standing by. Sector telemetry is nominal. Give me a command whenever you are ready.`,
      actions: [],
      quickFollowups: ['Full sitrep', '10-day weather', 'Optimal sun window', 'Emergency protocol'],
    };
  }

  // 2. Live SITREP
  if (/\b(sitrep|status report|briefing|scan area|threat assessment|what'?s around|around me|situational)\b/.test(q)) {
    return buildSitrepSummary(ctx);
  }

  // 2b. Autonomous Multi-Step Protocols
  const protoResp = handleAutonomousProtocol(q, ctx);
  if (protoResp) return protoResp;

  // 2c. Spoken Live Weather Briefing Alert trigger
  if (/\b(weather briefing|weather update|read (the )?weather|speak (the )?weather|voice weather)\b/.test(q) && !/\b(turn off|disable|pause|stop)\b/.test(q)) {
    const anchor = resolveAlertAnchor(
      alertDispatchEngine.getPreferences().referenceMode,
      ctx.homeLocation,
      ctx.center
    );
    const rec = await alertDispatchEngine.evaluateLiveWeatherUpdates(anchor.lat, anchor.lon, ctx.city, {
      forceBriefing: true,
      suppressVoice: true,
    });
    if (rec) {
      return {
        text: `### 🌤️ ${rec.title}\n${rec.description}`,
        spokenText: `${rec.title}. ${rec.description}`,
        actions: [],
        quickFollowups: ['10-day weather', 'Optimal sun window', 'Open alerts'],
        sources: ['Open-Meteo Live Atmospheric Feed'],
      };
    }
  }

  // 2d. 11-Day Hourly Weather / Rain / Snow / Wind Forecast Synthesis
  if (
    /\b(10.?day|11.?day|forecast|weather|rain|snow|precip|storm|temperature|wind speed)\b/.test(q) &&
    !/\b(turn on|enable|show|hide|disable|turn off)\s+(weather radar|wind hud)\b/.test(q)
  ) {
    return handleWeatherForecastCommand(q, ctx);
  }

  // 3. Optimal Sun Window, Recurring Reminders & Voice Alert Configuration
  const sunCmd = handleSunWindowCommand(q, ctx);
  if (sunCmd) return sunCmd;

  if (/\bsnooze\b/.test(q) && /\b(alert|alerts|reminder|reminders|sun)\b/.test(q)) {
    const minsMatch = q.match(/(\d+)\s*(m|min|mins|minute|minutes|h|hr|hour|hours)/i);
    const mins = minsMatch
      ? minsMatch[2].toLowerCase().startsWith('h')
        ? Number(minsMatch[1]) * 60
        : Number(minsMatch[1])
      : 15;
    const count = alertDispatchEngine.snoozeAllActiveAlerts(mins);
    return {
      text: `Snoozed **${count}** active alert${count === 1 ? '' : 's'} and recurring reminders for **${mins} minutes**.`,
      spokenText: `Snoozed active alerts for ${mins} minutes.`,
      actions: [],
    };
  }

  if (/\b(recurring|repeat)\s+reminder/i.test(q)) {
    const wantsOff = /\b(off|disable|stop|pause)\b/i.test(q);
    const prefs = alertDispatchEngine.getPreferences();
    if (wantsOff) {
      alertDispatchEngine.updatePreferences({
        reminders: { ...prefs.reminders, globalEnabled: false },
      });
      return {
        text: `Paused global recurring alert reminders.`,
        spokenText: `Global recurring alert reminders are now paused.`,
        actions: [],
      };
    }
    const minsMatch = q.match(/(\d+)\s*(m|min|mins|minute|minutes|h|hr|hour|hours)/i);
    const mins = minsMatch
      ? minsMatch[2].toLowerCase().startsWith('h')
        ? Math.max(5, Number(minsMatch[1]) * 60)
        : Math.max(5, Number(minsMatch[1]))
      : prefs.reminders.defaultIntervalMinutes;
    alertDispatchEngine.applyReminderSettingsToAll(mins, true, prefs.reminders.defaultMaxRepeats, true);
    return {
      text: `Enabled global recurring reminders every **${mins} minutes** across all armed alert categories.`,
      spokenText: `Recurring reminders enabled every ${mins} minutes for all armed alerts.`,
      actions: [{ type: 'OPEN_MODULE', payload: { module: 'alerts' } }],
    };
  }

  if (/\b(test alert|alert drill|run drill|test notification)\b/.test(q)) {
    return {
      text: `Initiating multi-channel tactical alert drill across your armed delivery channels.`,
      spokenText: `Initiating multi-channel sentinel drill now.`,
      actions: [{ type: 'TEST_ALERT' }],
      quickFollowups: ['Open alerts', 'Acknowledge alerts'],
    };
  }

  if (/\b(acknowledge|clear|dismiss)\s+(all\s+)?alerts?\b/.test(q)) {
    alertDispatchEngine.acknowledgeAll();
    return {
      text: `All active alerts have been acknowledged and cleared from the HUD.`,
      spokenText: `All active alerts acknowledged and cleared.`,
      actions: [{ type: 'ACKNOWLEDGE_ALERTS' }],
    };
  }

  if (/alert me|notify me|ping me|remind me/.test(q)) {
    const ruleResp = handleVoiceAlertRuleCommand(q);
    if (ruleResp) return ruleResp;
  }

  if (/\b(open|show)\s+(alert|alerts|notification|notifications)\b/.test(q) || q === 'alerts') {
    return {
      text: `Opening the Multi-Channel Alert Command Center.`,
      spokenText: `Opening your Alert Command Center.`,
      actions: [{ type: 'OPEN_MODULE', payload: { module: 'alerts' } }],
    };
  }

  // 4. Presets / Stealth / Night Ops / Clear Layers
  if (/\b(stealth mode|ghost mode|evasion mode|night ops)\b/.test(q)) {
    return {
      text: `Engaging **Stealth Operations Mode**: switching to dark vector canvas, surfacing ALPR surveillance cameras, blind spots, and road closures.`,
      spokenText: `Stealth mode engaged. Highlighting surveillance corridors, blind spots, and evasion telemetry.`,
      actions: [
        { type: 'SET_BASEMAP', payload: { mode: 'dark' } },
        {
          type: 'TOGGLE_LAYER',
          payload: {
            layers: {
              cameras: true,
              blind_spots: true,
              road_closures: true,
              wind_hud: true,
            },
          },
        },
      ],
      quickFollowups: ['Plot bug-out route', 'Full sitrep'],
    };
  }

  if (/\b(clear layers|hide all layers|declutter|clean map)\b/.test(q)) {
    const cleared: Record<string, boolean> = {};
    Object.keys(ctx.activeLayers).forEach((k) => {
      cleared[k] = false;
    });
    cleared.labels = true;
    cleared.boundaries = true;
    return {
      text: `Decluttering tactical canvas: non-essential overlays disabled.`,
      spokenText: `Canvas decluttered. Non-essential overlays hidden.`,
      actions: [{ type: 'TOGGLE_LAYER', payload: { layers: cleared } }],
    };
  }

  if (q.includes('airspace preset') || q.includes('aviation mode')) {
    return {
      text: `Activating **Airspace & SIGINT** mission preset.`,
      spokenText: `Airspace and signals intelligence preset activated.`,
      actions: [{ type: 'APPLY_PRESET', payload: { presetId: 'airspace' } }],
    };
  }
  if (q.includes('maritime preset') || q.includes('naval mode')) {
    return {
      text: `Activating **Maritime & Subsea** mission preset.`,
      spokenText: `Maritime and subsea surveillance preset activated.`,
      actions: [{ type: 'APPLY_PRESET', payload: { presetId: 'maritime' } }],
    };
  }
  if (q.includes('wildfire preset') || q.includes('disaster mode') || q.includes('crisis mode')) {
    return {
      text: `Activating **Wildfire & Disaster Response** mission preset.`,
      spokenText: `Wildfire and disaster response preset activated.`,
      actions: [{ type: 'APPLY_PRESET', payload: { presetId: 'disaster' } }],
    };
  }

  // 5. Basemap Switching
  if (/\b(satellite|orbital imagery|hd satellite)\b/.test(q) && !q.includes('with ') && !q.includes('and ')) {
    return {
      text: `Switching basemap to high-resolution **True-Color Satellite** imagery.`,
      spokenText: `Switching to high-resolution satellite imagery.`,
      actions: [{ type: 'SET_BASEMAP', payload: { mode: 'satellite' } }],
    };
  }
  if (/\b(dark map|dark mode|tactical dark)\b/.test(q)) {
    return {
      text: `Switching basemap to **Tactical Dark** vector canvas.`,
      spokenText: `Switching to tactical dark canvas.`,
      actions: [{ type: 'SET_BASEMAP', payload: { mode: 'dark' } }],
    };
  }
  if (/\b(street map|street mode|light map)\b/.test(q)) {
    return {
      text: `Switching basemap to **Street** cartography.`,
      spokenText: `Switching to street cartography.`,
      actions: [{ type: 'SET_BASEMAP', payload: { mode: 'street' } }],
    };
  }

  // 6. Camera Controls & Home
  if (/\b(go home|return home|home base|center home)\b/.test(q)) {
    return {
      text: `Returning camera to your configured Home Base coordinates.`,
      spokenText: `Returning camera to home base.`,
      actions: [{ type: 'GO_HOME' }],
    };
  }
  if (/\bzoom in\b/.test(q)) {
    return {
      text: `Zooming in on active sector.`,
      spokenText: `Zooming in.`,
      actions: [{ type: 'CAMERA_CONTROL', payload: { zoomDelta: 2 } }],
    };
  }
  if (/\bzoom out\b/.test(q)) {
    return {
      text: `Expanding sector overview.`,
      spokenText: `Zooming out.`,
      actions: [{ type: 'CAMERA_CONTROL', payload: { zoomDelta: -2 } }],
    };
  }
  if (/\b(3d view|tilt|pitch up|horizon view)\b/.test(q)) {
    return {
      text: `Adjusting camera pitch to 55° 3D tactical perspective.`,
      spokenText: `Engaging 3D tactical camera angle.`,
      actions: [{ type: 'CAMERA_CONTROL', payload: { pitch: 55 } }],
    };
  }
  if (/\b(top down|2d view|flat view|reset north)\b/.test(q)) {
    return {
      text: `Resetting camera to top-down north-up orientation.`,
      spokenText: `Resetting camera to top-down north orientation.`,
      actions: [{ type: 'CAMERA_CONTROL', payload: { pitch: 0, bearing: 0 } }],
    };
  }

  // 7. Layer Toggles (including compound commands like "satellite + wildfires")
  const wantsHide = /\b(hide|disable|turn off|off|remove)\b/.test(q);
  const wantsShow = /\b(show|enable|turn on|display|activate|with|\+)\b/.test(q);
  if (wantsHide || wantsShow || q.includes('satellite')) {
    const layersToSet: Record<string, boolean> = {};
    const matchedLabels: string[] = [];
    const enableVal = !wantsHide;

    for (const entry of LAYER_SYNONYMS) {
      if (entry.patterns.some((p) => q.includes(p))) {
        entry.keys.forEach((k) => {
          layersToSet[k] = enableVal;
        });
        matchedLabels.push(entry.label);
      }
    }

    const actions: MayaHudAction[] = [];
    if (q.includes('satellite') && enableVal) {
      actions.push({ type: 'SET_BASEMAP', payload: { mode: 'satellite' } });
      matchedLabels.unshift('Satellite');
    }
    if (Object.keys(layersToSet).length > 0) {
      actions.push({ type: 'TOGGLE_LAYER', payload: { layers: layersToSet } });
    }

    if (actions.length > 0) {
      const verb = enableVal ? 'Activated' : 'Hidden';
      const listStr = [...new Set(matchedLabels)].join(', ');
      return {
        text: `${verb}: **${listStr}**.`,
        spokenText: `${verb} ${listStr}.`,
        actions,
      };
    }
  }

  // 8. Fly To / Locate Place
  const flyMatch = input.match(/^(?:fly\s+to|go\s+to|take\s+me\s+to|navigate\s+to|center\s+on|locate|jump\s+to)\s+(.+)$/i);
  if (flyMatch && flyMatch[1]) {
    const place = await resolvePlace(flyMatch[1]);
    if (place) {
      return {
        text: `Locking orbital camera onto **${place.label}** (\`${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}\`).`,
        spokenText: `Flying to ${place.label}.`,
        actions: [{ type: 'FLY_TO', payload: { lat: place.lat, lon: place.lon, zoom: place.zoom, label: place.label } }],
        quickFollowups: ['Full sitrep', '3D view', 'Show crime'],
      };
    }
  }

  // 9. Module Launchers
  const moduleRoutes: Array<{ patterns: string[]; module: Extract<MayaHudAction, { type: 'OPEN_MODULE' }>['payload']['module']; label: string }> = [
    { patterns: ['bug-out', 'bug out', 'directions', 'route', 'evacuate', 'routing'], module: 'directions', label: 'Tactical Navigation & Bug-Out Routing' },
    { patterns: ['weather panel', 'forecast', 'barometer'], module: 'weather', label: 'Weather & Wind Intelligence' },
    { patterns: ['crime panel', 'crime report', 'neighborhood safety'], module: 'crime', label: 'Urban Crime Intelligence' },
    { patterns: ['cbrn', 'fallout', 'plume', 'radiation'], module: 'cbrn', label: 'CBRN & Fallout Simulator' },
    { patterns: ['space weather', 'solar storm', 'emp', 'kp index'], module: 'space_weather', label: 'Space Weather & EMP Monitor' },
    { patterns: ['cyberchef', 'decrypt', 'decode', 'hash'], module: 'cyberchef', label: 'Tactical CyberChef' },
    { patterns: ['black\'s law', 'blacks law', 'legal dictionary'], module: 'blacks_law', label: "Black's Law Dictionary" },
    { patterns: ['constitution', 'rights', 'amendment'], module: 'constitution', label: 'Constitutional Defense Database' },
    { patterns: ['foraging', 'flora', 'medicinal'], module: 'flora', label: 'Botanical & Naturopathic Guide' },
    { patterns: ['outage', 'outages', 'downdetector'], module: 'outages', label: 'Infrastructure Outage Sentinel' },
    { patterns: ['geofence', 'perimeter editor'], module: 'geofence', label: 'Geofence Perimeter Sentinel' },
    { patterns: ['settings', 'preferences'], module: 'settings', label: 'System Settings' },
    { patterns: ['upgrade', 'pricing', 'subscription'], module: 'tier_upgrade', label: 'SPHINX Tier Entitlements' },
  ];

  for (const r of moduleRoutes) {
    if (r.patterns.some((p) => q.includes(p)) && !q.includes('what is') && !q.includes('explain')) {
      return {
        text: `Opening **${r.label}**.`,
        spokenText: `Opening ${r.label}.`,
        actions: [{ type: 'OPEN_MODULE', payload: { module: r.module } }],
      };
    }
  }

  // 10. Deep Intelligence Fallback via Sphinx AI Engine
  const mapCtx: MapContext = {
    center: ctx.center,
    zoom: ctx.zoom,
    city: ctx.city,
    layerCounts: {
      wildfires: ctx.layerCounts.wildfires,
      earthquakes: ctx.layerCounts.earthquakes,
      aircraft: ctx.layerCounts.aircraft,
      vessels: ctx.layerCounts.vessels,
      cables: ctx.layerCounts.cables,
    },
    weather: ctx.weather
      ? {
          windSpeedKnots: ctx.weather.windSpeedKnots,
          windDirectionDeg: ctx.weather.windDirectionDeg,
          tempC: ctx.weather.tempC,
          humidity: ctx.weather.humidity,
        }
      : undefined,
  };

  const useDeepResearch =
    Boolean(options?.deepResearch) ||
    q.includes('deep research') ||
    q.includes('analyze') ||
    q.includes('investigate') ||
    q.includes('threat matrix');
  const aiResp = await askSphinxAI(input, mapCtx, useDeepResearch);
  const convertedActions: MayaHudAction[] = (aiResp.actions || []).map((act: MapAction) => {
    if (act.type === 'FLY_TO') {
      return { type: 'FLY_TO', payload: act.payload };
    }
    return { type: act.type as any, payload: act.payload };
  });

  const cleanSpeechFull = stripMarkdownForSpeech(aiResp.text);
  const sentences = cleanSpeechFull.match(/[^.!?]+[.!?]+/g) || [cleanSpeechFull];
  const conciseSpeech = sentences.slice(0, 3).join(' ').slice(0, 320);

  return {
    text: aiResp.text,
    spokenText: conciseSpeech || 'Intelligence query complete.',
    actions: convertedActions,
    sources: aiResp.sources,
    isDeepIntel: true,
    quickFollowups: ['Full sitrep', '10-day weather', 'Open alerts'],
  };
}

const VOICE_STORAGE_KEY = 'sphinx_maya_voice_v1';

const NOVELTY_VOICE_RX =
  /\b(Zarvox|Trinoids|Bells|Boing|Bubbles|Cellos|Good News|Bad News|Bahh|Albert|Wobble|Whisper|Organ|Jester|Superstar|Junior|Kathy|Ralph|Deranged|Hysterical|Pipe Organ)\b/i;

const BROWSER_VOICE_PROFILES: Record<
  MayaVoiceId,
  { patterns: RegExp[]; rate: number; pitch: number; preferredGender: 'female' | 'male' | 'neutral' }
> = {
  maya: {
    patterns: [
      /Microsoft\s+Ava\s+Online/i,
      /Ava\s*\((?:Premium|Enhanced)\)/i,
      /\bAva\b/i,
      /Google\s+US\s+English/i,
      /Samantha\s*\((?:Premium|Enhanced)\)/i,
      /\bSamantha\b/i,
      /\bSiri\b/i,
      /Natural/i,
    ],
    rate: 0.98,
    pitch: 1.03,
    preferredGender: 'female',
  },
  elena: {
    patterns: [
      /Microsoft\s+(?:Jenny|Emma)\s+Online/i,
      /Zoe\s*\((?:Premium|Enhanced)\)/i,
      /\bZoe\b/i,
      /\bMoira\b/i,
      /\bTessa\b/i,
      /\bKaren\b/i,
      /Google\s+UK\s+English\s+Female/i,
      /\bAllison\b/i,
      /\bVictoria\b/i,
    ],
    rate: 1.05,
    pitch: 1.14,
    preferredGender: 'female',
  },
  aria: {
    patterns: [
      /Microsoft\s+(?:Aria|Sonia)\s+Online/i,
      /\bSerena\b/i,
      /\bKate\b/i,
      /\bFiona\b/i,
      /\bMartha\b/i,
      /Google\s+UK\s+English\s+Female/i,
      /\bKaren\b/i,
      /\bVictoria\b/i,
      /\bAria\b/i,
    ],
    rate: 1.02,
    pitch: 1.07,
    preferredGender: 'female',
  },
  sage: {
    patterns: [
      /Microsoft\s+Andrew\s+Online/i,
      /\bNicky\b/i,
      /\bAllison\b/i,
      /\bVictoria\b/i,
      /\bOliver\b/i,
      /\bAlex\b/i,
      /\bDaniel\b/i,
      /Microsoft\s+Guy\s+Online/i,
      /\bKaren\b/i,
    ],
    rate: 0.91,
    pitch: 0.87,
    preferredGender: 'neutral',
  },
  atlas: {
    patterns: [
      /Microsoft\s+(?:Ryan|Guy)\s+Online/i,
      /Daniel\s*\((?:Premium|Enhanced)\)/i,
      /\bDaniel\b/i,
      /\bAlex\b/i,
      /\bArthur\b/i,
      /\bOliver\b/i,
      /\bAaron\b/i,
      /\bEvan\b/i,
      /Google\s+UK\s+English\s+Male/i,
      /\bFred\b/i,
      /\bTom\b/i,
    ],
    rate: 0.92,
    pitch: 0.76,
    preferredGender: 'male',
  },
};

export function resolveDistinctBrowserVoiceAssignments(
  voices: Array<{ name: string; lang: string }>
): Record<MayaVoiceId, { voiceIndex: number | null; rate: number; pitch: number }> {
  const indexed = voices.map((v, idx) => ({
    idx,
    name: String(v?.name || ''),
    lang: String(v?.lang || ''),
  }));

  const englishAll = indexed.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const englishClean = englishAll.filter((v) => !NOVELTY_VOICE_RX.test(v.name));
  const candidatePool = englishClean.length > 0 ? englishClean : englishAll.length > 0 ? englishAll : indexed;

  const order: MayaVoiceId[] = ['maya', 'atlas', 'elena', 'aria', 'sage'];
  const usedIndices = new Set<number>();
  const assignments = {} as Record<MayaVoiceId, { voiceIndex: number | null; rate: number; pitch: number }>;

  for (const id of order) {
    const profile = BROWSER_VOICE_PROFILES[id];
    let pickedIdx: number | null = null;

    if (candidatePool.length > 0) {
      for (const rx of profile.patterns) {
        const hit = candidatePool.find((v) => !usedIndices.has(v.idx) && rx.test(v.name));
        if (hit) {
          pickedIdx = hit.idx;
          break;
        }
      }

      if (pickedIdx === null) {
        const unused = candidatePool.find((v) => !usedIndices.has(v.idx));
        if (unused) {
          pickedIdx = unused.idx;
        }
      }

      if (pickedIdx === null) {
        for (const rx of profile.patterns) {
          const hitAny = candidatePool.find((v) => rx.test(v.name));
          if (hitAny) {
            pickedIdx = hitAny.idx;
            break;
          }
        }
        if (pickedIdx === null) {
          pickedIdx = candidatePool[0].idx;
        }
      }

      usedIndices.add(pickedIdx);
    }

    assignments[id] = {
      voiceIndex: pickedIdx,
      rate: profile.rate,
      pitch: profile.pitch,
    };
  }

  return assignments;
}

class MayaVoiceController {
  private muted = false;
  private speaking = false;
  private voiceId: MayaVoiceId = 'maya';
  private activeProvider: 'neural' | 'browser' = 'neural';
  private neuralUnavailableUntil = 0;
  private lastResolvedBrowserVoiceName: string | null = null;
  private speakSessionId = 0;
  private activeAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserData: Uint8Array<ArrayBuffer> | null = null;
  private levelRafId: number | null = null;
  private fallbackPulseTimer: ReturnType<typeof setInterval> | null = null;
  private audioCache = new Map<string, string>();
  private audioLevelListeners = new Set<(level: number) => void>();
  private statusListeners = new Set<() => void>();
  private loaded = false;

  private ensureVoiceLoaded() {
    if (this.loaded || typeof window === 'undefined') return;
    this.loaded = true;
    try {
      const saved = window.localStorage.getItem(VOICE_STORAGE_KEY);
      const migrated = saved === 'jarvis' ? 'atlas' : (saved as MayaVoiceId | null);
      if (migrated && MAYA_VOICE_OPTIONS.some((v) => v.id === migrated)) {
        this.voiceId = migrated;
      }
    } catch {}
  }

  public getVoice(): MayaVoiceId {
    this.ensureVoiceLoaded();
    return this.voiceId;
  }

  public setVoice(id: MayaVoiceId) {
    this.ensureVoiceLoaded();
    if (this.speaking) {
      this.stop();
    }
    this.voiceId = id;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(VOICE_STORAGE_KEY, id);
      } catch {}
    }
    this.notifyStatus();
  }

  public getActiveProvider(): 'neural' | 'browser' {
    return this.activeProvider;
  }

  public getLastBrowserVoiceName(): string | null {
    return this.lastResolvedBrowserVoiceName;
  }

  public subscribeAudioLevel(cb: (level: number) => void): () => void {
    this.audioLevelListeners.add(cb);
    return () => {
      this.audioLevelListeners.delete(cb);
    };
  }

  public subscribeStatus(cb: () => void): () => void {
    this.ensureVoiceLoaded();
    this.statusListeners.add(cb);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private emitAudioLevel(level: number) {
    this.audioLevelListeners.forEach((cb) => {
      try {
        cb(level);
      } catch {}
    });
  }

  private notifyStatus() {
    this.statusListeners.forEach((cb) => {
      try {
        cb();
      } catch {}
    });
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) this.stop();
    this.notifyStatus();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  private stopAudioLoops() {
    if (this.levelRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.levelRafId);
      this.levelRafId = null;
    }
    if (this.fallbackPulseTimer) {
      clearInterval(this.fallbackPulseTimer);
      this.fallbackPulseTimer = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
        this.activeAudio.src = '';
      } catch {}
      this.activeAudio = null;
    }
    this.emitAudioLevel(0);
  }

  public stop() {
    this.speakSessionId += 1;
    this.speaking = false;
    this.stopAudioLoops();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    this.notifyStatus();
  }

  private async pickBrowserVoiceProfile(
    voiceId: MayaVoiceId
  ): Promise<{ voice: SpeechSynthesisVoice | null; rate: number; pitch: number }> {
    const profileDefaults = BROWSER_VOICE_PROFILES[voiceId] || BROWSER_VOICE_PROFILES.maya;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return { voice: null, rate: profileDefaults.rate, pitch: profileDefaults.pitch };
    }
    let voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) {
      voices = await new Promise<SpeechSynthesisVoice[]>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          try {
            window.speechSynthesis.removeEventListener('voiceschanged', finish);
          } catch {}
          resolve(window.speechSynthesis.getVoices() || []);
        };
        try {
          window.speechSynthesis.addEventListener('voiceschanged', finish);
        } catch {}
        setTimeout(finish, 400);
      });
    }
    if (!voices || voices.length === 0) {
      return { voice: null, rate: profileDefaults.rate, pitch: profileDefaults.pitch };
    }
    const assignments = resolveDistinctBrowserVoiceAssignments(
      voices.map((v) => ({ name: v.name, lang: v.lang }))
    );
    const assigned = assignments[voiceId] || assignments.maya;
    const pickedVoice =
      assigned.voiceIndex !== null && assigned.voiceIndex >= 0 && assigned.voiceIndex < voices.length
        ? voices[assigned.voiceIndex]
        : null;
    return {
      voice: pickedVoice,
      rate: assigned.rate,
      pitch: assigned.pitch,
    };
  }

  private startAnalyserLoop(audioEl: HTMLAudioElement, sessionId: number) {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        if (!this.audioCtx) {
          this.audioCtx = new AudioCtx();
        }
        if (this.audioCtx.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
        }
        const source = this.audioCtx.createMediaElementSource(audioEl);
        const analyser = this.audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.6;
        source.connect(analyser);
        analyser.connect(this.audioCtx.destination);
        this.analyser = analyser;
        this.analyserData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

        const pump = () => {
          if (this.speakSessionId !== sessionId || !this.speaking || !this.analyser || !this.analyserData) {
            this.emitAudioLevel(0);
            return;
          }
          this.analyser.getByteTimeDomainData(this.analyserData);
          let sumSq = 0;
          for (let i = 0; i < this.analyserData.length; i++) {
            const norm = (this.analyserData[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / this.analyserData.length);
          const scaled = Math.min(1, Math.max(0, rms * 4.2));
          this.emitAudioLevel(scaled);
          this.levelRafId = requestAnimationFrame(pump);
        };
        this.levelRafId = requestAnimationFrame(pump);
        return;
      }
    } catch {}

    // Fallback amplitude cadence if WebAudio analyser isn't permitted
    this.fallbackPulseTimer = setInterval(() => {
      if (this.speakSessionId !== sessionId || !this.speaking) {
        this.emitAudioLevel(0);
        return;
      }
      const t = performance.now() / 1000;
      const lvl = 0.25 + 0.55 * Math.abs(Math.sin(t * 9.5) * Math.cos(t * 3.7));
      this.emitAudioLevel(lvl);
    }, 50);
  }

  private async playAudioUrl(
    url: string,
    sessionId: number,
    opts?: { onStart?: () => void; onEnd?: () => void }
  ): Promise<boolean> {
    if (this.speakSessionId !== sessionId) return false;
    return await new Promise<boolean>((resolve) => {
      const audio = new Audio(url);
      audio.preload = 'auto';
      this.activeAudio = audio;

      let finished = false;
      const done = (ok: boolean) => {
        if (finished) return;
        finished = true;
        this.speaking = false;
        this.stopAudioLoops();
        this.notifyStatus();
        if (ok) opts?.onEnd?.();
        resolve(ok);
      };

      audio.onplaying = () => {
        if (this.speakSessionId !== sessionId) {
          audio.pause();
          done(false);
          return;
        }
        this.speaking = true;
        this.activeProvider = 'neural';
        this.notifyStatus();
        opts?.onStart?.();
        this.startAnalyserLoop(audio, sessionId);
      };

      audio.onended = () => done(true);
      audio.onerror = () => done(false);

      audio.play().catch(() => done(false));
    });
  }

  public async speak(
    text: string,
    opts?: { priority?: boolean; onStart?: () => void; onEnd?: () => void }
  ) {
    this.ensureVoiceLoaded();
    if (this.muted || typeof window === 'undefined') {
      opts?.onEnd?.();
      return;
    }
    const clean = stripMarkdownForSpeech(text);
    if (!clean) {
      opts?.onEnd?.();
      return;
    }

    const sessionId = ++this.speakSessionId;
    this.stopAudioLoops();
    if ('speechSynthesis' in window && opts?.priority !== false) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    // 1. Attempt server-side Neural Human Voice TTS (ElevenLabs / OpenAI gpt-4o-mini-tts)
    const cacheKey = `${this.voiceId}::${clean}`;
    let cachedUrl = this.audioCache.get(cacheKey);
    if (!cachedUrl && Date.now() >= this.neuralUnavailableUntil) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
      try {
        const res = await fetch(getMayaTtsUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ctrl?.signal,
          body: JSON.stringify({ text: clean, voice: this.voiceId, speed: 1.0 }),
        });
        if (this.speakSessionId !== sessionId) return;
        const ctype = res.headers.get('content-type') || '';
        if (res.ok && ctype.includes('audio')) {
          const blob = await res.blob();
          cachedUrl = URL.createObjectURL(blob);
          if (this.audioCache.size >= 24) {
            const oldestKey = this.audioCache.keys().next().value;
            if (oldestKey) {
              const oldUrl = this.audioCache.get(oldestKey);
              if (oldUrl) URL.revokeObjectURL(oldUrl);
              this.audioCache.delete(oldestKey);
            }
          }
          this.audioCache.set(cacheKey, cachedUrl);
        } else if (res.status >= 400) {
          this.neuralUnavailableUntil = Date.now() + 30_000;
        }
      } catch {
        this.neuralUnavailableUntil = Date.now() + 30_000;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    if (cachedUrl && this.speakSessionId === sessionId) {
      const played = await this.playAudioUrl(cachedUrl, sessionId, opts);
      if (played) return;
    }

    if (this.speakSessionId !== sessionId) return;

    // 2. Fallback to distinct browser Web Speech voice + per-persona cadence + synthetic syllable lip-sync
    if (!('speechSynthesis' in window)) {
      this.speaking = false;
      this.emitAudioLevel(0);
      opts?.onEnd?.();
      return;
    }

    try {
      this.activeProvider = 'browser';
      const utt = new SpeechSynthesisUtterance(clean);
      const profile = await this.pickBrowserVoiceProfile(this.voiceId);
      if (this.speakSessionId !== sessionId) return;
      if (profile.voice) utt.voice = profile.voice;
      this.lastResolvedBrowserVoiceName = profile.voice?.name || null;
      utt.rate = profile.rate;
      utt.pitch = profile.pitch;
      utt.volume = 0.92;
      this.notifyStatus();

      utt.onstart = () => {
        if (this.speakSessionId !== sessionId) return;
        this.speaking = true;
        this.notifyStatus();
        opts?.onStart?.();
        this.fallbackPulseTimer = setInterval(() => {
          if (this.speakSessionId !== sessionId || !this.speaking) {
            this.emitAudioLevel(0);
            return;
          }
          const t = performance.now() / 1000;
          const lvl = 0.25 + 0.55 * Math.abs(Math.sin(t * 10.5) * Math.cos(t * 4.2));
          this.emitAudioLevel(lvl);
        }, 45);
      };
      utt.onend = () => {
        this.speaking = false;
        this.stopAudioLoops();
        this.notifyStatus();
        opts?.onEnd?.();
      };
      utt.onerror = () => {
        this.speaking = false;
        this.stopAudioLoops();
        this.notifyStatus();
        opts?.onEnd?.();
      };
      window.speechSynthesis.speak(utt);
    } catch {
      this.speaking = false;
      this.stopAudioLoops();
      opts?.onEnd?.();
    }
  }
}

export const mayaVoiceController = new MayaVoiceController();
