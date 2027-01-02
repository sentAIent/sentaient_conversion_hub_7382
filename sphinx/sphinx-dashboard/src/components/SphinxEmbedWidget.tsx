"use client";
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Map, { Source, Layer, Marker, NavigationControl, AttributionControl } from 'react-map-gl/maplibre';
import {
  MapPin,
  Navigation,
  RefreshCw,
  ExternalLink,
  Bookmark,
  Check,
  ShieldAlert,
  Cloud,
  Sun,
  Radio,
  Globe,
  Maximize2,
  Minimize2,
  UnfoldVertical,
  ChevronsUp,
  ChevronsDown,
  RotateCcw,
  X,
  UserCheck,
  Link2,
} from 'lucide-react';
import { GeocodingSearch, GeocodingResult } from './GeocodingSearch';
import {
  guardTileRequestUrl,
  RAINVIEWER_RADAR_MAX_ZOOM,
} from '../lib/maps/tileZoomGuard';
import {
  useSettings,
  isHomeLocationConfigured,
  normalizeHomeLocations,
  upsertHomeLocationPreset,
  activateHomeLocationPreset,
} from '../lib/useSettings';
import { alertDispatchEngine } from '../lib/alerts/alertDispatchEngine';
import {
  parseSphinxEmbedParams,
  buildSphinxFullLaunchUrl,
  computeEmbedLayout,
  PRESET_DEFAULT_TAB,
  SphinxEmbedConfig,
  SphinxEmbedMode,
  SphinxEmbedPaneMode,
  SphinxEmbedTab,
  SphinxEmbedWindowMode,
} from '../lib/embed/sphinxEmbedConfig';
import { fetchAirQualityTelemetry, AirQualityTelemetry, classifyUsAqi } from '../lib/intelligence/airQualityEngine';
import {
  fetchSolarRadiationTelemetry,
  fetchSolarClimatology,
  estimateSolarPvYield,
  SolarRadiationTelemetry,
  SolarClimatologySummary,
} from '../lib/intelligence/solarRadiationEngine';
import { computeSpectralBandWindows } from '../lib/solar/sunExposureEngine';
import {
  fetchNearestNwsWeatherStations,
  fetchNwsStationBarometricTrend,
  fetchLiveIonosphericTelemetry,
  SurfaceWeatherStationObservation,
  StationBarometricTrend,
  IonosphericNetworkTelemetry,
} from '../lib/intelligence/stationTelemetryEngine';
import {
  fetchLiveSafecastRadiation,
  fetchGroundAirMonitors,
  fetchNearestUsgsStreamGauges,
  fetchNoaaAuroraOvation,
  fetchNoaaHmsSmokeGeoJson,
  SafecastRadiationTelemetry,
  GroundAirMonitorsResult,
  UsgsHydrologyResult,
  AuroraOvationTelemetry,
} from '../lib/intelligence/environmentalTelemetryEngine';
import {
  fetchLiveCisaKevAdvisories,
  fetchLiveGridOutageTelemetry,
  CisaKevTelemetry,
  GridOutageTelemetry,
} from '../lib/intelligence/cyberGridTelemetryEngine';
import {
  fetchGlobalSoilIntelligence,
  GLOBAL_HISTORICAL_SOIL_SITES,
  GlobalSoilIntelligence,
} from '../lib/intelligence/soilContaminationEngine';
import {
  fetchNearbyWeatherModification,
  WeatherModProximitySummary,
} from '../lib/intelligence/weatherModificationEngine';
import {
  fetchTapWaterIntelligence,
  TapWaterIntelligence,
} from '../lib/intelligence/tapWaterEngine';
import {
  fetchLiveFdaRecalls,
  fetchLivePollenForecast,
  FdaRecallsPayload,
  PollenForecastTelemetry,
} from '../lib/intelligence/recallsPollenEngine';
import {
  sphinxChatbotAnalytics,
  SphinxEmbedEventName,
} from '../lib/analytics/sphinxChatbotAnalytics';

interface ActiveLocation {
  lat: number;
  lon: number;
  label: string;
}

interface NwsAlertSummary {
  id: string;
  event: string;
  severity: string;
  headline: string;
}

interface EarthquakeSummary {
  id: string;
  mag: number;
  place: string;
  lat: number;
  lon: number;
}

interface EmbedLayerToggles {
  radar: boolean;
  hazards: boolean;
  airRad: boolean;
  soil: boolean;
  stations: boolean;
  weatherMod: boolean;
}

const CARTO_DARK_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

export function SphinxEmbedWidget() {
  const { settings, updateSettings } = useSettings();
  const [embedCfg, setEmbedCfg] = useState<SphinxEmbedConfig>(() =>
    parseSphinxEmbedParams(typeof window !== 'undefined' ? window.location.search : '')
  );
  const [mode, setMode] = useState<SphinxEmbedMode>(embedCfg.mode);
  const [paneMode, setPaneMode] = useState<SphinxEmbedPaneMode>(() =>
    embedCfg.mode === 'compact' ? 'data_full' : 'auto'
  );
  const [manualSplitRatio, setManualSplitRatio] = useState<number | null>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [activeTab, setActiveTab] = useState<SphinxEmbedTab>(PRESET_DEFAULT_TAB[embedCfg.preset]);
  const [hostWindowMode, setHostWindowMode] = useState<SphinxEmbedWindowMode>('compact');
  const hostChrome = useMemo(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('hostChrome') === '1',
    []
  );
  const [layoutMetrics, setLayoutMetrics] = useState<{
    mapHeight: number;
    bodyHeight: number;
    hasOverflow: boolean;
    effectivePaneMode: SphinxEmbedPaneMode;
  }>({
    mapHeight: 220,
    bodyHeight: 260,
    hasOverflow: false,
    effectivePaneMode: embedCfg.mode === 'compact' ? 'data_full' : 'auto',
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const searchBarRef = useRef<HTMLDivElement | null>(null);
  const profileDrawerRef = useRef<HTMLDivElement | null>(null);
  const splitterRef = useRef<HTMLDivElement | null>(null);
  const tabBarRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const tabBodyContentRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ startY: number; startMapHeight: number; available: number } | null>(null);
  const mapRef = useRef<any>(null);
  const lastPostedHeightRef = useRef<number>(0);

  const [location, setLocation] = useState<ActiveLocation | null>(() => {
    if (embedCfg.lat !== null && embedCfg.lon !== null) {
      return {
        lat: embedCfg.lat,
        lon: embedCfg.lon,
        label: embedCfg.label || `${embedCfg.lat.toFixed(3)}°, ${embedCfg.lon.toFixed(3)}°`,
      };
    }
    return null;
  });
  const [locationInitialized, setLocationInitialized] = useState(false);

  // Profile drawer / save feedback state
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [profileLabelInput, setProfileLabelInput] = useState('');
  const [pairingCodeInput, setPairingCodeInput] = useState('');
  const [saveMessage, setSaveMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [selectedPinInfo, setSelectedPinInfo] = useState<string | null>(null);

  // Map overlay toggles
  const [layers, setLayers] = useState<EmbedLayerToggles>({
    radar: true,
    hazards: true,
    airRad: false,
    soil: embedCfg.preset === 'homebuyer',
    stations: false,
    weatherMod: false,
  });
  const [rainTileUrl, setRainTileUrl] = useState<string | null>(null);
  const [hmsSmoke, setHmsSmoke] = useState<GeoJSON.FeatureCollection | null>(null);

  // Telemetry states
  const [loading, setLoading] = useState(false);
  const [nwsAlerts, setNwsAlerts] = useState<NwsAlertSummary[]>([]);
  const [earthquakes, setEarthquakes] = useState<EarthquakeSummary[]>([]);
  const [cisaKev, setCisaKev] = useState<CisaKevTelemetry | null>(null);
  const [gridOutages, setGridOutages] = useState<GridOutageTelemetry | null>(null);

  const [weatherNow, setWeatherNow] = useState<{ tempF: number; windMph: number; desc: string; humidity: number } | null>(null);
  const [airQuality, setAirQuality] = useState<AirQualityTelemetry | null>(null);
  const [groundAir, setGroundAir] = useState<GroundAirMonitorsResult | null>(null);
  const [asosStation, setAsosStation] = useState<SurfaceWeatherStationObservation | null>(null);
  const [baroTrend, setBaroTrend] = useState<StationBarometricTrend | null>(null);

  const [srmData, setSrmData] = useState<SolarRadiationTelemetry | null>(null);
  const [climatology, setClimatology] = useState<SolarClimatologySummary | null>(null);
  const [pvWatts, setPvWatts] = useState<number>(400);

  const [soilIntel, setSoilIntel] = useState<GlobalSoilIntelligence | null>(null);
  const [weatherModNearby, setWeatherModNearby] = useState<WeatherModProximitySummary | null>(null);
  const [pollenData, setPollenData] = useState<PollenForecastTelemetry | null>(null);
  const [recallsData, setRecallsData] = useState<FdaRecallsPayload | null>(null);
  const [tapWater, setTapWater] = useState<TapWaterIntelligence | null>(null);
  const [usgsHydro, setUsgsHydro] = useState<UsgsHydrologyResult | null>(null);

  const [radiation, setRadiation] = useState<SafecastRadiationTelemetry | null>(null);
  const [ionosphere, setIonosphere] = useState<IonosphericNetworkTelemetry | null>(null);
  const [aurora, setAurora] = useState<AuroraOvationTelemetry | null>(null);

  const isFramed = typeof window !== 'undefined' && window.parent && window.parent !== window;
  const hostOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com';
  const lastFetchedKeyRef = useRef<string>('');

  const postToParent = useCallback(
    (type: string, payload: Record<string, unknown> = {}) => {
      if (!isFramed || !embedCfg.parentOrigin || !embedCfg.channelToken) return;
      try {
        window.parent.postMessage(
          { type, channelToken: embedCfg.channelToken, ...payload },
          embedCfg.parentOrigin
        );
      } catch {}
    },
    [isFramed, embedCfg.parentOrigin, embedCfg.channelToken]
  );

  const trackEmbed = useCallback(
    (eventName: SphinxEmbedEventName, meta: Record<string, unknown> = {}) => {
      sphinxChatbotAnalytics.trackEmbedEvent(eventName, meta);
      const eventPayload = {
        eventName,
        timestamp: new Date().toISOString(),
        ...meta,
      };
      if (isFramed && embedCfg.parentOrigin && embedCfg.channelToken) {
        postToParent('sphinx:analytics-event', { event: eventPayload });
      } else if (typeof window !== 'undefined' && typeof fetch === 'function') {
        try {
          fetch(`${window.location.origin}/.netlify/functions/analytics-ingest`, {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'sphinx_embed_event',
              payload: {
                ...eventPayload,
                embedSource: 'standalone_embed',
                hostOrigin: window.location.origin,
                hostDomain: window.location.hostname.toLowerCase(),
                hostPath: window.location.pathname || '/sphinx/embed/',
                windowMode: 'compact',
              },
            }),
            keepalive: true,
          }).catch(() => {});
        } catch {}
      }
    },
    [isFramed, embedCfg.parentOrigin, embedCfg.channelToken, postToParent]
  );

  // Sync initial saved home location if embed URL did not specify coordinates
  useEffect(() => {
    if (locationInitialized) return;
    if (location) {
      setLocationInitialized(true);
      setProfileLabelInput(location.label);
      return;
    }
    if (isHomeLocationConfigured(settings) && settings.home_location) {
      const next: ActiveLocation = {
        lat: settings.home_location.lat,
        lon: settings.home_location.lon,
        label: settings.home_location_name || 'Saved Home',
      };
      setLocation(next);
      setProfileLabelInput(next.label);
    }
    setLocationInitialized(true);
  }, [settings.home_location_configured, settings.home_location?.lat, settings.home_location?.lon, location, locationInitialized]);

  // Announce ready + listen for host commands
  useEffect(() => {
    if (typeof window === 'undefined') return;
    sphinxChatbotAnalytics.init({ appId: 'sphinx_embed' });
    const cfg = parseSphinxEmbedParams(window.location.search);
    setEmbedCfg(cfg);
    setMode(cfg.mode);
    setActiveTab(PRESET_DEFAULT_TAB[cfg.preset]);
    postToParent('sphinx:ready', { preset: cfg.preset, mode: cfg.mode });
    trackEmbed('embed_ready', { preset: cfg.preset, mode: cfg.mode });

    const onMsg = (ev: MessageEvent) => {
      if (cfg.parentOrigin && ev.origin !== cfg.parentOrigin) return;
      const d = ev.data;
      if (!d || typeof d !== 'object' || (cfg.channelToken && d.channelToken !== cfg.channelToken)) return;
      if (d.type === 'sphinx:set-location' && Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lon))) {
        const nextLoc: ActiveLocation = {
          lat: Number(d.lat),
          lon: Number(d.lon),
          label: String(d.label || `${Number(d.lat).toFixed(3)}°, ${Number(d.lon).toFixed(3)}°`),
        };
        setLocation(nextLoc);
        setProfileLabelInput(nextLoc.label);
      } else if (d.type === 'sphinx:set-preset' && d.preset && PRESET_DEFAULT_TAB[d.preset as keyof typeof PRESET_DEFAULT_TAB]) {
        setActiveTab(PRESET_DEFAULT_TAB[d.preset as keyof typeof PRESET_DEFAULT_TAB]);
      } else if (d.type === 'sphinx:set-mode' && (d.mode === 'map' || d.mode === 'compact')) {
        setMode(d.mode);
        setPaneMode(d.mode === 'compact' ? 'data_full' : 'auto');
        if (d.mode === 'map') setManualSplitRatio(null);
      } else if (
        d.type === 'sphinx:window-mode' &&
        (d.windowMode === 'compact' || d.windowMode === 'tall' || d.windowMode === 'fullscreen')
      ) {
        setHostWindowMode(d.windowMode);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [postToParent]);

  // Dynamically measure chrome + tab content height so compact/tall modes fit without unnecessary scrolling
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;

    const recalc = () => {
      const rootEl = rootRef.current;
      if (!rootEl) return;
      const containerHeight = rootEl.clientHeight || window.innerHeight || 0;
      const fixedChromeHeight =
        (headerRef.current?.offsetHeight || 0) +
        (searchBarRef.current?.offsetHeight || 0) +
        (profileDrawerRef.current?.offsetHeight || 0) +
        (splitterRef.current?.offsetHeight || 0) +
        (tabBarRef.current?.offsetHeight || 0) +
        (footerRef.current?.offsetHeight || 0);
      const tabContentHeight = tabBodyContentRef.current?.offsetHeight || 0;

      const computed = computeEmbedLayout({
        containerHeight,
        fixedChromeHeight,
        tabContentHeight,
        hostWindowMode,
        paneMode,
        manualSplitRatio,
      });

      setLayoutMetrics((prev) => {
        if (
          Math.abs(prev.mapHeight - computed.mapHeight) < 2 &&
          Math.abs(prev.bodyHeight - computed.bodyHeight) < 2 &&
          prev.hasOverflow === computed.hasOverflow &&
          prev.effectivePaneMode === computed.effectivePaneMode
        ) {
          return prev;
        }
        return {
          mapHeight: computed.mapHeight,
          bodyHeight: computed.bodyHeight,
          hasOverflow: computed.hasOverflow,
          effectivePaneMode: computed.effectivePaneMode,
        };
      });

      // Only ask the outer compact host window to resize in balanced 'auto' mode
      // so dragging the internal splitter or toggling Full Map / Full Data never jumps the outer frame.
      if (paneMode === 'auto' && Math.abs(lastPostedHeightRef.current - computed.preferredWindowHeight) >= 6) {
        lastPostedHeightRef.current = computed.preferredWindowHeight;
        postToParent('sphinx:content-height', {
          preferredHeight: computed.preferredWindowHeight,
          contentHeight: tabContentHeight,
          hasOverflow: computed.hasOverflow,
        });
      }
    };

    const scheduleRecalc = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(recalc);
    };

    scheduleRecalc();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleRecalc) : null;
    if (ro) {
      const nodes = [
        rootRef.current,
        headerRef.current,
        searchBarRef.current,
        profileDrawerRef.current,
        splitterRef.current,
        tabBarRef.current,
        footerRef.current,
        tabBodyContentRef.current,
      ];
      for (const el of nodes) {
        if (el) ro.observe(el);
      }
    }
    window.addEventListener('resize', scheduleRecalc);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleRecalc);
    };
  }, [
    hostWindowMode,
    paneMode,
    manualSplitRatio,
    activeTab,
    mode,
    showProfileDrawer,
    location,
    loading,
    saveMessage,
    nwsAlerts.length,
    earthquakes.length,
    postToParent,
  ]);

  // Keep MapLibre canvas synced whenever dynamic map height changes (> 0 only)
  useEffect(() => {
    if (typeof window === 'undefined' || layoutMetrics.mapHeight <= 0) return;
    const raf = requestAnimationFrame(() => {
      try {
        mapRef.current?.resize?.();
      } catch {}
    });
    return () => cancelAnimationFrame(raf);
  }, [layoutMetrics.mapHeight, hostWindowMode, paneMode, mode]);

  const handleSplitterPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      e.preventDefault();
      const rootEl = rootRef.current;
      const containerHeight = rootEl?.clientHeight || window.innerHeight || 0;
      const fixedChromeHeight =
        (headerRef.current?.offsetHeight || 0) +
        (searchBarRef.current?.offsetHeight || 0) +
        (profileDrawerRef.current?.offsetHeight || 0) +
        (splitterRef.current?.offsetHeight || 0) +
        (tabBarRef.current?.offsetHeight || 0) +
        (footerRef.current?.offsetHeight || 0);
      const available = Math.max(0, containerHeight - fixedChromeHeight);
      dragStartRef.current = {
        startY: e.clientY,
        startMapHeight: layoutMetrics.mapHeight,
        available,
      };
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {}
      setIsDraggingSplit(true);
    },
    [layoutMetrics.mapHeight]
  );

  const handleSplitterPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || start.available <= 0) return;
    const nextMapHeight = start.startMapHeight + (e.clientY - start.startY);
    if (nextMapHeight <= 44) {
      setPaneMode('data_full');
      setManualSplitRatio(0);
    } else if (nextMapHeight >= start.available - 44) {
      setPaneMode('map_full');
      setManualSplitRatio(1);
    } else {
      setPaneMode('custom');
      setManualSplitRatio(Math.max(0.08, Math.min(0.92, nextMapHeight / start.available)));
    }
  }, []);

  const handleSplitterPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {}
    dragStartRef.current = null;
    setIsDraggingSplit(false);
  }, []);

  const handleSplitterKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Home') {
        e.preventDefault();
        setPaneMode('data_full');
        setManualSplitRatio(0);
        return;
      }
      if (e.key === 'End') {
        e.preventDefault();
        setPaneMode('map_full');
        setManualSplitRatio(1);
        return;
      }
      if (e.key === 'Enter' || e.key === '0') {
        e.preventDefault();
        setPaneMode('auto');
        setManualSplitRatio(null);
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const total = Math.max(1, layoutMetrics.mapHeight + layoutMetrics.bodyHeight);
        const currentRatio =
          paneMode === 'map_full'
            ? 1
            : paneMode === 'data_full'
              ? 0
              : manualSplitRatio !== null
                ? manualSplitRatio
                : layoutMetrics.mapHeight / total;
        const delta = e.key === 'ArrowUp' ? -0.1 : 0.1;
        const nextRatio = Math.max(0, Math.min(1, currentRatio + delta));
        if (nextRatio < 0.12) {
          setPaneMode('data_full');
          setManualSplitRatio(0);
        } else if (nextRatio > 0.88) {
          setPaneMode('map_full');
          setManualSplitRatio(1);
        } else {
          setPaneMode('custom');
          setManualSplitRatio(nextRatio);
        }
      }
    },
    [layoutMetrics.mapHeight, layoutMetrics.bodyHeight, paneMode, manualSplitRatio]
  );

  const loadAllForLocation = useCallback(async (loc: ActiveLocation, force = false) => {
    const key = `${loc.lat.toFixed(3)}_${loc.lon.toFixed(3)}`;
    if (!force && lastFetchedKeyRef.current === key) return;
    lastFetchedKeyRef.current = key;
    setLoading(true);

    const isInUS = loc.lat >= 18 && loc.lat <= 72 && loc.lon >= -180 && loc.lon <= -65;
    try {
      const [
        wxRes,
        nwsRes,
        eqRes,
        aq,
        pm,
        asos,
        srm,
        soil,
        wxMod,
        water,
        pollenRes,
        recallsRes,
        usgs,
        rad,
        iono,
        aur,
        kev,
        grid,
        rvRes,
      ] = await Promise.all([
        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat.toFixed(4)}&longitude=${loc.lon.toFixed(4)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`,
          { signal: AbortSignal.timeout(8000) }
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        isInUS
          ? fetch(`https://api.weather.gov/alerts/active?point=${loc.lat.toFixed(4)},${loc.lon.toFixed(4)}`, {
              headers: { Accept: 'application/geo+json' },
              signal: AbortSignal.timeout(7000),
            }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson', {
          signal: AbortSignal.timeout(7000),
        }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetchAirQualityTelemetry(loc.lat, loc.lon, loc.label, force).catch(() => null),
        fetchGroundAirMonitors(loc.lat, loc.lon, 60, force).catch(() => null),
        fetchNearestNwsWeatherStations(loc.lat, loc.lon, force).catch(() => null),
        fetchSolarRadiationTelemetry(loc.lat, loc.lon, loc.label, force).catch(() => null),
        fetchGlobalSoilIntelligence(loc.lat, loc.lon, force).catch(() => null),
        fetchNearbyWeatherModification(loc.lat, loc.lon, 200).catch(() => null),
        fetchTapWaterIntelligence(loc.lat, loc.lon, { radiusKm: 40 }).catch(() => null),
        fetchLivePollenForecast(loc.lat, loc.lon, force).catch(() => null),
        fetchLiveFdaRecalls({ limit: 10 }).catch(() => null),
        fetchNearestUsgsStreamGauges(loc.lat, loc.lon, 0.75, force).catch(() => null),
        fetchLiveSafecastRadiation(loc.lat, loc.lon, 250, force).catch(() => null),
        fetchLiveIonosphericTelemetry(loc.lat, loc.lon, force).catch(() => null),
        fetchNoaaAuroraOvation(loc.lat, loc.lon, force).catch(() => null),
        fetchLiveCisaKevAdvisories(force).catch(() => null),
        fetchLiveGridOutageTelemetry(loc.lat, loc.lon, force).catch(() => null),
        fetch('https://api.rainviewer.com/public/weather-maps.json', { signal: AbortSignal.timeout(6000) })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      if (wxRes?.current) {
        setWeatherNow({
          tempF: Math.round(Number(wxRes.current.temperature_2m ?? 0)),
          windMph: Math.round(Number(wxRes.current.wind_speed_10m ?? 0)),
          humidity: Math.round(Number(wxRes.current.relative_humidity_2m ?? 0)),
          desc: `WMO ${wxRes.current.weather_code ?? 0}`,
        });
      }
      if (Array.isArray(nwsRes?.features)) {
        setNwsAlerts(
          nwsRes.features.slice(0, 6).map((f: any) => ({
            id: String(f.id || Math.random()),
            event: String(f.properties?.event || 'NWS Alert'),
            severity: String(f.properties?.severity || 'Moderate'),
            headline: String(f.properties?.headline || f.properties?.description || '').slice(0, 180),
          }))
        );
      } else {
        setNwsAlerts([]);
      }
      if (Array.isArray(eqRes?.features)) {
        const nearby = eqRes.features
          .map((f: any) => {
            const c = f?.geometry?.coordinates || [];
            const eqLon = Number(c[0]);
            const eqLat = Number(c[1]);
            if (!Number.isFinite(eqLat) || !Number.isFinite(eqLon)) return null;
            const dLat = Math.abs(eqLat - loc.lat);
            const dLon = Math.abs(eqLon - loc.lon);
            if (dLat > 4 || dLon > 4) return null;
            return {
              id: String(f.id || Math.random()),
              mag: Number(f.properties?.mag || 0),
              place: String(f.properties?.place || 'Earthquake'),
              lat: eqLat,
              lon: eqLon,
            };
          })
          .filter(Boolean)
          .slice(0, 8) as EarthquakeSummary[];
        setEarthquakes(nearby);
      }
      if (aq) setAirQuality(aq);
      if (pm) setGroundAir(pm);
      if (asos?.stations?.[0]) {
        setAsosStation(asos.stations[0]);
        fetchNwsStationBarometricTrend(asos.stations[0].stationId, force)
          .then((tr) => setBaroTrend(tr))
          .catch(() => setBaroTrend(null));
      } else {
        setAsosStation(null);
        setBaroTrend(null);
      }
      if (srm) {
        setSrmData(srm);
        fetchSolarClimatology(loc.lat, loc.lon, srm.dailyForecast[0]?.dailyInsolationKwhM2 ?? null, force)
          .then((cl) => setClimatology(cl))
          .catch(() => setClimatology(null));
      }
      if (soil) setSoilIntel(soil);
      setWeatherModNearby(wxMod || null);
      setTapWater(water || null);
      setPollenData(pollenRes || null);
      setRecallsData(recallsRes || null);
      if (usgs) setUsgsHydro(usgs);
      if (rad) setRadiation(rad);
      if (iono) setIonosphere(iono);
      if (aur) setAurora(aur);
      if (kev) setCisaKev(kev);
      if (grid) setGridOutages(grid);
      const latestRadarPath = rvRes?.radar?.past?.[rvRes.radar.past.length - 1]?.path;
      if (latestRadarPath) {
        const rvHost = rvRes?.host || 'https://tilecache.rainviewer.com';
        setRainTileUrl(`${rvHost}${latestRadarPath}/512/{z}/{x}/{y}/2/1_1.png`);
      }
      if (layers.radar) {
        fetchNoaaHmsSmokeGeoJson().then((fc) => { if (fc) setHmsSmoke(fc); }).catch(() => {});
      }
    } finally {
      setLoading(false);
    }
  }, [layers.radar]);

  useEffect(() => {
    if (!location) return;
    postToParent('sphinx:location-changed', { lat: location.lat, lon: location.lon, label: location.label });
    loadAllForLocation(location, false);
  }, [location, loadAllForLocation, postToParent]);

  const savedHomeMatchesActive = useMemo(() => {
    if (!location || !isHomeLocationConfigured(settings) || !settings.home_location) return false;
    return (
      Math.abs(settings.home_location.lat - location.lat) < 0.005 &&
      Math.abs(settings.home_location.lon - location.lon) < 0.005
    );
  }, [location, settings]);

  const savedHomePresets = useMemo(
    () => normalizeHomeLocations(settings).home_locations,
    [settings]
  );

  const handleSearchSelect = (res: GeocodingResult) => {
    const next: ActiveLocation = {
      lat: res.lat,
      lon: res.lon,
      label: res.name || `${res.lat.toFixed(3)}°, ${res.lon.toFixed(3)}°`,
    };
    setLocation(next);
    setProfileLabelInput(next.label);
    setSaveMessage(null);
    trackEmbed('embed_location_set', { source: 'search', label: next.label });
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setSaveMessage({ kind: 'err', text: 'GPS unavailable in this browser. Search your city/ZIP above.' });
      return;
    }
    setGpsLoading(true);
    setSaveMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next: ActiveLocation = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lon: Number(pos.coords.longitude.toFixed(5)),
          label: 'Current GPS Location',
        };
        setLocation(next);
        setProfileLabelInput(next.label);
        setGpsLoading(false);
        trackEmbed('embed_location_set', { source: 'gps' });
      },
      () => {
        setGpsLoading(false);
        setSaveMessage({ kind: 'err', text: 'Could not lock GPS signal right now. Search your city/ZIP above.' });
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  };

  const handleSaveLocationToProfile = async (targetLoc = location, customName?: string) => {
    if (!targetLoc) return;
    setSavingProfile(true);
    setSaveMessage(null);
    const label = (customName ?? profileLabelInput).trim() || targetLoc.label || 'Primary Home';
    try {
      const updates = upsertHomeLocationPreset(
        settings,
        { name: label, lat: targetLoc.lat, lon: targetLoc.lon, zoom: 11 },
        true
      );
      updateSettings(updates);
      alertDispatchEngine.setHomeLocationContext({ lat: targetLoc.lat, lon: targetLoc.lon, zoom: 11 });

      const syncState = alertDispatchEngine.getCloudSyncState();
      if (syncState.cloudSyncEnabled) {
        const syncRes = await alertDispatchEngine.pushCloudSync({
          lat: targetLoc.lat,
          lon: targetLoc.lon,
          zoom: 11,
        });
        if (syncRes.ok) {
          setSaveMessage({ kind: 'ok', text: `Saved "${label}" & synced to 24/7 Cloud Watch alerts.` });
        } else {
          setSaveMessage({ kind: 'ok', text: `Saved "${label}" locally (cloud sync retry needed: ${syncRes.error || 'offline'}).` });
        }
      } else {
        setSaveMessage({ kind: 'ok', text: `Saved "${label}" to your profile. Tap "Setup 24/7 Alerts ↗" to enable push/SMS/email.` });
      }
      postToParent('sphinx:profile-saved', { lat: targetLoc.lat, lon: targetLoc.lon, label });
      trackEmbed('embed_profile_saved', { label, cloudSynced: syncState.cloudSyncEnabled });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleActivateSavedPreset = async (id: string) => {
    const res = activateHomeLocationPreset(settings, id);
    if (!res) return;
    updateSettings(res.updates);
    const next: ActiveLocation = { lat: res.preset.lat, lon: res.preset.lon, label: res.preset.name };
    setLocation(next);
    setProfileLabelInput(next.label);
    alertDispatchEngine.setHomeLocationContext({ lat: next.lat, lon: next.lon, zoom: res.preset.zoom });
    if (alertDispatchEngine.getCloudSyncState().cloudSyncEnabled) {
      await alertDispatchEngine.pushCloudSync({ lat: next.lat, lon: next.lon, zoom: res.preset.zoom });
      setSaveMessage({ kind: 'ok', text: `Switched alerts & view to "${next.label}" (synced).` });
    } else {
      setSaveMessage({ kind: 'ok', text: `Switched active profile location to "${next.label}".` });
    }
  };

  const handleApplyPairingCode = async () => {
    const code = pairingCodeInput.trim();
    if (!code) return;
    setSavingProfile(true);
    try {
      const res = await alertDispatchEngine.applyPairingCode(code);
      if (res.ok) {
        setPairingCodeInput('');
        setSaveMessage({ kind: 'ok', text: 'Cloud Watch profile linked! Saving locations now updates your 24/7 alerts.' });
        trackEmbed('embed_pairing_synced', { ok: true });
      } else {
        setSaveMessage({ kind: 'err', text: res.error || 'Could not link pairing code.' });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const mapPinsGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    const features: GeoJSON.Feature[] = [];
    if (layers.hazards) {
      earthquakes.forEach((eq) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [eq.lon, eq.lat] },
          properties: { color: '#ef4444', info: `M${eq.mag.toFixed(1)} Earthquake — ${eq.place}` },
        });
      });
    }
    if (layers.airRad && radiation?.readings) {
      radiation.readings.slice(0, 12).forEach((r) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
          properties: { color: '#facc15', info: `Safecast: ${r.microSvPerHr.toFixed(3)} µSv/h (${r.distanceKm} km)` },
        });
      });
    }
    if (layers.airRad && groundAir?.monitors) {
      groundAir.monitors.slice(0, 10).forEach((m) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
          properties: { color: '#34d399', info: `PM2.5: ${m.pm25UgM3 ?? '—'} µg/m³ • Sensor #${m.sensorId}` },
        });
      });
    }
    if (layers.soil) {
      GLOBAL_HISTORICAL_SOIL_SITES.forEach((s) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
          properties: { color: '#f97316', info: `${s.name} (${s.country}) — ${s.primaryContaminants.slice(0, 2).join(', ')}` },
        });
      });
      soilIntel?.epaFacilities?.slice(0, 15).forEach((f) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [f.lon, f.lat] },
          properties: { color: '#dc2626', info: `EPA ${f.program}: ${f.name}` },
        });
      });
    }
    if (layers.stations && asosStation) {
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [asosStation.lon, asosStation.lat] },
        properties: { color: '#38bdf8', info: `ASOS ${asosStation.stationId}: ${asosStation.stationName}` },
      });
    }
    if (layers.stations && usgsHydro?.gauges) {
      usgsHydro.gauges.slice(0, 10).forEach((g) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [g.lon, g.lat] },
          properties: { color: '#22d3ee', info: `USGS ${g.siteName}: ${g.gageHeightFt ?? '—'} ft` },
        });
      });
    }
    if (layers.weatherMod && weatherModNearby?.nearbyRecords) {
      weatherModNearby.nearbyRecords.slice(0, 18).forEach((r) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
          properties: {
            color: r.isActiveNow ? '#10b981' : '#818cf8',
            info: `NOAA ${r.noaaNumber}: ${r.title}${r.isActiveNow ? ' (ACTIVE)' : ''}`,
          },
        });
      });
    }
    return { type: 'FeatureCollection', features };
  }, [layers, earthquakes, radiation, groundAir, soilIntel, asosStation, usgsHydro, weatherModNearby]);

  const spectralBands = useMemo(() => {
    if (!location) return null;
    try {
      return computeSpectralBandWindows({ lat: location.lat, lon: location.lon, now: new Date() });
    } catch {
      return null;
    }
  }, [location]);

  const accent = embedCfg.accentColor;
  const fullLaunchUrl = buildSphinxFullLaunchUrl(
    { lat: location?.lat, lon: location?.lon, label: location?.label },
    hostOrigin
  );
  const setupAlertsUrl = buildSphinxFullLaunchUrl(
    { lat: location?.lat, lon: location?.lon, label: location?.label, saveHome: true, openAlerts: true },
    hostOrigin
  );

  return (
    <div
      ref={rootRef}
      data-testid="sphinx-embed-widget"
      className="h-dvh w-screen overflow-hidden bg-[#040914] text-slate-100 font-mono flex flex-col"
    >
      {/* Header */}
      <div
        ref={headerRef}
        className="flex items-center justify-between gap-2 px-3 py-2 bg-black/70 border-b shrink-0"
        style={{ borderColor: `${accent}44` }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full shrink-0 animate-pulse" style={{ background: accent }} />
          <span className="text-xs font-bold tracking-wider truncate text-white">{embedCfg.siteName}</span>
          {location && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-gray-300 truncate max-w-[140px]">
              {location.label}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              const nextPane: SphinxEmbedPaneMode =
                paneMode === 'data_full' || paneMode === 'map_full' ? 'auto' : 'data_full';
              setPaneMode(nextPane);
              setManualSplitRatio(null);
              setMode(nextPane === 'data_full' ? 'compact' : 'map');
              trackEmbed('embed_mode_toggle', { mode: nextPane === 'data_full' ? 'compact' : 'map' });
            }}
            className="px-1.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[9px] text-gray-300 cursor-pointer"
            title="Toggle full data panel or balanced split"
          >
            {paneMode === 'data_full' || paneMode === 'map_full' ? 'SPLIT' : 'DATA FULL'}
          </button>
          <button
            type="button"
            onClick={() => setShowProfileDrawer((v) => !v)}
            data-testid="embed-btn-profile"
            className="p-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-cyan-300 cursor-pointer"
            title="Manage saved alert locations & Cloud Watch profile"
          >
            <UserCheck size={13} />
          </button>
          {location && (
            <button
              type="button"
              onClick={() => loadAllForLocation(location, true)}
              disabled={loading}
              className="p-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 cursor-pointer disabled:opacity-50"
              title="Refresh live telemetry"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            </button>
          )}
          {isFramed && !hostChrome && (
            <>
              <div className="flex items-center gap-0.5 bg-white/5 border border-white/10 rounded p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setHostWindowMode('compact');
                    postToParent('sphinx:set-window-mode', { windowMode: 'compact' });
                  }}
                  className={`p-0.5 rounded cursor-pointer ${
                    hostWindowMode === 'compact' ? 'bg-cyan-500/25 text-cyan-200' : 'text-gray-400 hover:text-white'
                  }`}
                  title="Compact (auto-fit)"
                >
                  <Minimize2 size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHostWindowMode('tall');
                    postToParent('sphinx:set-window-mode', { windowMode: 'tall' });
                  }}
                  className={`p-0.5 rounded cursor-pointer ${
                    hostWindowMode === 'tall' ? 'bg-cyan-500/25 text-cyan-200' : 'text-gray-400 hover:text-white'
                  }`}
                  title="Full height drawer"
                >
                  <UnfoldVertical size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHostWindowMode('fullscreen');
                    postToParent('sphinx:set-window-mode', { windowMode: 'fullscreen' });
                  }}
                  className={`p-0.5 rounded cursor-pointer ${
                    hostWindowMode === 'fullscreen' ? 'bg-cyan-500/25 text-cyan-200' : 'text-gray-400 hover:text-white'
                  }`}
                  title="Fullscreen"
                >
                  <Maximize2 size={11} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => postToParent('sphinx:close')}
                className="p-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 cursor-pointer"
                title="Close embed"
              >
                <X size={12} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Location Search + Save to Profile Bar */}
      {embedCfg.showSearch && (
        <div ref={searchBarRef} className="px-2.5 py-2 bg-[#071022]/90 border-b border-white/10 flex flex-col gap-1.5 shrink-0 z-20">
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <GeocodingSearch
                onLocationSelected={handleSearchSelect}
                placeholder="Search city, ZIP, or address..."
                biasLat={location?.lat}
                biasLon={location?.lon}
              />
            </div>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={gpsLoading}
              className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[10px] font-bold text-sky-300 flex items-center gap-1 shrink-0 cursor-pointer"
              title="Use my GPS location"
            >
              <Navigation size={11} />
              <span>{gpsLoading ? '...' : 'GPS'}</span>
            </button>
            {location && (
              <button
                type="button"
                data-testid="embed-save-profile-location"
                onClick={() => handleSaveLocationToProfile()}
                disabled={savingProfile}
                className="px-2 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer border transition-colors"
                style={{
                  background: savedHomeMatchesActive ? 'rgba(16,185,129,0.2)' : `${accent}26`,
                  borderColor: savedHomeMatchesActive ? '#10b981' : accent,
                  color: savedHomeMatchesActive ? '#6ee7b7' : '#ffffff',
                }}
              >
                {savedHomeMatchesActive ? <Check size={11} /> : <Bookmark size={11} />}
                <span>{savedHomeMatchesActive ? 'Saved' : 'Save'}</span>
              </button>
            )}
          </div>
          {saveMessage && (
            <div
              className={`text-[10px] px-2 py-1 rounded border ${
                saveMessage.kind === 'ok'
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : 'bg-red-950/60 border-red-500/40 text-red-200'
              }`}
            >
              {saveMessage.text}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Alert Profile & Saved Locations Drawer */}
      {showProfileDrawer && (
        <div ref={profileDrawerRef} className="px-3 py-2.5 bg-[#0a1326] border-b border-cyan-500/40 space-y-2 text-[10px] shrink-0 max-h-[210px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="font-bold text-cyan-300 uppercase">My Alert Profile &amp; Saved Locations</span>
            <button type="button" onClick={() => setShowProfileDrawer(false)} className="text-gray-400 hover:text-white cursor-pointer">
              <X size={12} />
            </button>
          </div>
          {location && (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={profileLabelInput}
                onChange={(e) => setProfileLabelInput(e.target.value)}
                placeholder="Label (e.g. Home, Cabin, Office)"
                className="flex-1 px-2 py-1 rounded bg-black/50 border border-white/15 text-white text-[10px]"
              />
              <button
                type="button"
                onClick={() => handleSaveLocationToProfile(location, profileLabelInput)}
                disabled={savingProfile}
                className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-black font-bold cursor-pointer"
              >
                Save Here
              </button>
            </div>
          )}
          {savedHomePresets.length > 0 && (
            <div className="space-y-1">
              <div className="text-gray-400">Saved Locations (tap to switch alerts):</div>
              <div className="flex flex-wrap gap-1">
                {savedHomePresets.map((p) => {
                  const isAct = p.id === settings.active_home_location_id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleActivateSavedPreset(p.id)}
                      className={`px-2 py-0.5 rounded border cursor-pointer ${
                        isAct
                          ? 'bg-emerald-950 border-emerald-400 text-emerald-200 font-bold'
                          : 'bg-black/40 border-white/15 text-gray-300 hover:text-white'
                      }`}
                    >
                      {isAct ? '● ' : ''}{p.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex items-center gap-1.5 pt-1 border-t border-white/10">
            <Link2 size={11} className="text-cyan-400 shrink-0" />
            <input
              type="text"
              value={pairingCodeInput}
              onChange={(e) => setPairingCodeInput(e.target.value)}
              placeholder="Paste sphinx-sync:... code to link cloud alerts"
              className="flex-1 px-2 py-1 rounded bg-black/50 border border-white/15 text-white text-[10px]"
            />
            <button
              type="button"
              onClick={handleApplyPairingCode}
              disabled={savingProfile || !pairingCodeInput.trim()}
              className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer disabled:opacity-40"
            >
              Link
            </button>
          </div>
          <a
            href={setupAlertsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-bold"
          >
            <span>Open Full Alert Command Center (Push / SMS / Email)</span>
            <ExternalLink size={10} />
          </a>
        </div>
      )}

      {/* Unset Location Prompt (Never defaults to Kansas!) */}
      {!location ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
          <div className="p-3 rounded-2xl bg-cyan-950/50 border border-cyan-500/40 text-cyan-300">
            <MapPin size={26} />
          </div>
          <h2 className="text-sm font-bold text-white">Set Your Location for Live Local Intel</h2>
          <p className="text-[11px] text-gray-400 max-w-xs leading-relaxed">
            Search your city, ZIP, or address above (or tap GPS) to load real-time weather, hazards, sun windows, soil contamination, and radiation data — then save it to your profile for relevant alerts.
          </p>
          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsLoading}
            className="px-4 py-2 rounded-xl font-bold text-xs text-black cursor-pointer flex items-center gap-1.5"
            style={{ background: accent }}
          >
            <Navigation size={13} />
            <span>{gpsLoading ? 'Locking GPS...' : 'Use My Current Location'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Resizable Interactive Map (stays mounted in data_full for instant restore) */}
          <div
            ref={mapContainerRef}
            style={{ height: `${layoutMetrics.mapHeight}px` }}
            className={`relative w-full shrink-0 overflow-hidden ${layoutMetrics.mapHeight > 0 ? 'border-b border-white/10' : ''} ${isDraggingSplit ? '' : 'transition-[height] duration-150'}`}
          >
            <Map
              ref={mapRef}
              key={`${location.lat.toFixed(2)}_${location.lon.toFixed(2)}`}
              initialViewState={{
                latitude: location.lat,
                longitude: location.lon,
                zoom: 8.5,
              }}
              minZoom={1}
              maxZoom={18}
              attributionControl={false}
              mapStyle={CARTO_DARK_STYLE}
              transformRequest={(url) => ({ url: guardTileRequestUrl(url) })}
              style={{ width: '100%', height: '100%' }}
              interactiveLayerIds={['embed-pins-layer']}
              onClick={(e) => {
                const info = e.features?.[0]?.properties?.info;
                setSelectedPinInfo(info ? String(info) : null);
              }}
            >
              <AttributionControl compact={true} position="bottom-left" />
              <NavigationControl position="bottom-right" showCompass={false} />
                <Marker longitude={location.lon} latitude={location.lat}>
                  <div
                    className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-lg"
                    style={{ background: accent }}
                  />
                </Marker>
                {layers.radar && rainTileUrl && (
                  <Source id="embed-rain-source" type="raster" tiles={[rainTileUrl]} tileSize={512} minzoom={0} maxzoom={RAINVIEWER_RADAR_MAX_ZOOM}>
                    <Layer id="embed-rain-layer" type="raster" paint={{ 'raster-opacity': 0.55, 'raster-resampling': 'linear' }} />
                  </Source>
                )}
                {layers.radar && hmsSmoke && hmsSmoke.features.length > 0 && (
                  <Source id="embed-smoke-source" type="geojson" data={hmsSmoke}>
                    <Layer id="embed-smoke-fill" type="fill" paint={{ 'fill-color': '#94a3b8', 'fill-opacity': 0.16 }} />
                  </Source>
                )}
                {mapPinsGeoJson.features.length > 0 && (
                  <Source id="embed-pins-source" type="geojson" data={mapPinsGeoJson}>
                    <Layer
                      id="embed-pins-layer"
                      type="circle"
                      paint={{
                        'circle-radius': 6,
                        'circle-color': ['coalesce', ['get', 'color'], accent],
                        'circle-stroke-width': 1.5,
                        'circle-stroke-color': '#020617',
                      }}
                    />
                  </Source>
                )}
              </Map>

              {/* Layer Toggle Chips */}
              <div className="absolute top-2 left-2 right-2 flex flex-wrap gap-1 pointer-events-none">
                {([
                  { key: 'radar', label: 'Radar' },
                  { key: 'hazards', label: 'Hazards' },
                  { key: 'airRad', label: 'Air & Rad' },
                  { key: 'soil', label: 'Soil' },
                  { key: 'stations', label: 'Stations' },
                  {
                    key: 'weatherMod',
                    label:
                      weatherModNearby && weatherModNearby.activeNearbyCount > 0
                        ? `Wx Mod · ${weatherModNearby.activeNearbyCount}`
                        : 'Wx Mod',
                  },
                ] as const).map((chip) => {
                  const on = layers[chip.key];
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setLayers((prev) => ({ ...prev, [chip.key]: !prev[chip.key] }))}
                      className={`pointer-events-auto px-2 py-0.5 rounded-full text-[9px] font-bold border backdrop-blur-md cursor-pointer ${
                        on
                          ? 'bg-black/80 text-white border-cyan-400'
                          : 'bg-black/55 text-gray-400 border-white/15'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              {selectedPinInfo && (
                <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-lg bg-black/85 border border-white/20 text-[10px] text-white flex items-center justify-between gap-2 backdrop-blur-md">
                  <span className="truncate">{selectedPinInfo}</span>
                  <button type="button" onClick={() => setSelectedPinInfo(null)} className="text-gray-400 hover:text-white cursor-pointer">
                    <X size={11} />
                  </button>
                </div>
              )}
            </div>

          {/* Draggable Splitter Bar + One-Click Full Data / Full Map Toggles */}
          <div
            ref={splitterRef}
            role="separator"
            tabIndex={0}
            aria-orientation="horizontal"
            aria-label="Drag to resize map and data panels"
            data-testid="embed-split-handle"
            data-pane-mode={paneMode}
            title="Drag up/down to resize • Double-click to reset"
            onPointerDown={handleSplitterPointerDown}
            onPointerMove={handleSplitterPointerMove}
            onPointerUp={handleSplitterPointerUp}
            onPointerCancel={handleSplitterPointerUp}
            onKeyDown={handleSplitterKeyDown}
            onDoubleClick={() => {
              setPaneMode('auto');
              setManualSplitRatio(null);
            }}
            className="h-7 px-2 bg-[#071225] hover:bg-[#0b1b36] border-b border-cyan-500/25 flex items-center justify-between gap-2 shrink-0 cursor-row-resize touch-none select-none focus:outline-none focus:ring-1 focus:ring-cyan-400/60"
          >
            <button
              type="button"
              data-testid="embed-pane-data-full"
              onClick={() => {
                setPaneMode((prev) => {
                  const next: SphinxEmbedPaneMode = prev === 'data_full' ? 'auto' : 'data_full';
                  setManualSplitRatio(null);
                  setMode(next === 'data_full' ? 'compact' : 'map');
                  return next;
                });
              }}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5 border cursor-pointer transition-colors ${
                paneMode === 'data_full'
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                  : 'bg-white/5 text-gray-300 border-white/10 hover:text-white'
              }`}
              title={paneMode === 'data_full' ? 'Restore balanced split' : 'Expand data to full window'}
            >
              <ChevronsUp size={10} />
              <span>Full Data</span>
            </button>

            <div className="flex items-center gap-1.5 pointer-events-none">
              <div className="w-10 h-1 rounded-full bg-cyan-400/60" />
              {paneMode !== 'auto' && (
                <button
                  type="button"
                  data-testid="embed-pane-auto"
                  onClick={() => {
                    setPaneMode('auto');
                    setManualSplitRatio(null);
                    setMode('map');
                  }}
                  className="pointer-events-auto p-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-cyan-200 cursor-pointer"
                  title="Reset balanced split"
                >
                  <RotateCcw size={9} />
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="embed-pane-map-full"
              onClick={() => {
                setPaneMode((prev) => {
                  const next: SphinxEmbedPaneMode = prev === 'map_full' ? 'auto' : 'map_full';
                  setManualSplitRatio(null);
                  setMode('map');
                  return next;
                });
              }}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5 border cursor-pointer transition-colors ${
                paneMode === 'map_full'
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
                  : 'bg-white/5 text-gray-300 border-white/10 hover:text-white'
              }`}
              title={paneMode === 'map_full' ? 'Restore balanced split' : 'Expand map to full window'}
            >
              <span>Full Map</span>
              <ChevronsDown size={10} />
            </button>
          </div>

          {/* 5-Tab Live Sector Brief */}
          <div ref={tabBarRef} className="flex items-center gap-1 px-2 py-1.5 bg-black/60 border-b border-white/10 overflow-x-auto shrink-0 text-[10px]">
            {([
              { id: 'alerts', label: 'Alerts', icon: ShieldAlert },
              { id: 'weather', label: 'Weather', icon: Cloud },
              { id: 'solar', label: 'Solar', icon: Sun },
              { id: 'soil', label: 'Soil', icon: Globe },
              { id: 'rad_space', label: 'Rad/Space', icon: Radio },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`embed-tab-${tab.id}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (paneMode === 'map_full') {
                      setPaneMode('auto');
                      setManualSplitRatio(null);
                    }
                    trackEmbed('embed_tab_change', { tab: tab.id });
                  }}
                  className={`flex-1 min-w-[66px] px-2 py-1 rounded-lg font-bold flex items-center justify-center gap-1 border cursor-pointer whitespace-nowrap ${
                    isAct ? 'text-black border-transparent' : 'bg-white/5 text-gray-300 border-white/10 hover:text-white'
                  }`}
                  style={isAct ? { background: accent } : undefined}
                >
                  <Icon size={10} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Body */}
          <div
            data-testid="embed-tab-body"
            data-has-overflow={layoutMetrics.hasOverflow ? 'true' : 'false'}
            className={
              paneMode === 'map_full'
                ? 'h-0 overflow-hidden p-0 text-[11px]'
                : `flex-1 p-3 text-[11px] ${layoutMetrics.hasOverflow ? 'overflow-y-auto' : 'overflow-y-hidden'}`
            }
          >
            <div ref={tabBodyContentRef} className="space-y-2">
            {activeTab === 'alerts' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">NWS ACTIVE ALERTS</div>
                    <div className="text-lg font-bold text-white">{nwsAlerts.length}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">QUAKES (24H NEARBY)</div>
                    <div className="text-lg font-bold text-amber-300">{earthquakes.length}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">CISA KEV (&lt;72H)</div>
                    <div className="text-lg font-bold text-cyan-300">{cisaKev?.recent72hCount ?? '—'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">GRID / NET OUTAGES</div>
                    <div className="text-lg font-bold text-orange-300">{gridOutages?.outages.length ?? '—'}</div>
                  </div>
                </div>
                {nwsAlerts.map((a) => (
                  <div key={a.id} className="p-2 rounded-lg bg-red-950/35 border border-red-500/40">
                    <div className="font-bold text-red-200">{a.event} ({a.severity})</div>
                    <div className="text-[10px] text-gray-300 mt-0.5">{a.headline}</div>
                  </div>
                ))}
                {nwsAlerts.length === 0 && (
                  <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-emerald-200 text-[10px]">
                    No active NWS warnings reported for this coordinate right now.
                  </div>
                )}
                {earthquakes.slice(0, 3).map((q) => (
                  <div key={q.id} className="p-2 rounded-lg bg-white/5 border border-white/10 flex justify-between gap-2 text-[10px]">
                    <span className="text-amber-300 font-bold">M{q.mag.toFixed(1)}</span>
                    <span className="text-gray-300 truncate flex-1">{q.place}</span>
                  </div>
                ))}
                {weatherModNearby && (
                  <div
                    data-testid="embed-weather-mod-card"
                    className="p-2.5 rounded-lg bg-cyan-950/30 border border-cyan-500/35 space-y-1.5 text-[10px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-cyan-200">NOAA Weather Modification Near You</span>
                      <span className={`px-1.5 py-0.5 rounded font-mono text-[9px] border ${
                        weatherModNearby.activeNearbyCount > 0
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                          : 'bg-slate-900 text-gray-300 border-gray-700'
                      }`}>
                        {weatherModNearby.activeNearbyCount > 0
                          ? `${weatherModNearby.activeNearbyCount} ACTIVE`
                          : `${weatherModNearby.totalNearby} HIST`}
                      </span>
                    </div>
                    <div className="text-gray-300">
                      {weatherModNearby.activeNearbyCount > 0
                        ? `${weatherModNearby.activeNearbyCount} active NOAA-filed cloud seeding program(s) within ${Math.round(weatherModNearby.radiusKm * 0.621)} mi${weatherModNearby.stateCode ? ` (${weatherModNearby.activeInStateCount} active in ${weatherModNearby.stateCode})` : ''}.`
                        : weatherModNearby.stateLegislation?.status === 'ban_enacted'
                          ? `${weatherModNearby.stateLegislation.name}: state ban enacted (${weatherModNearby.stateLegislation.bills?.[0] || 'see registry'}).`
                          : `0 active filings within ${Math.round(weatherModNearby.radiusKm * 0.621)} mi (${weatherModNearby.totalNearby} historical NOAA records nearby).`}
                    </div>
                    {weatherModNearby.nearbyRecords.slice(0, 2).map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-2 bg-black/30 rounded px-2 py-1 border border-white/5">
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-white truncate">
                            {r.title} {r.isActiveNow ? <span className="text-emerald-300 text-[9px]">• ACTIVE</span> : null}
                          </div>
                          <div className="text-[9px] text-gray-400 truncate">
                            {r.noaaNumber} • {r.contractor !== 'Not recorded' ? r.contractor : r.rawDateRange}
                            {r.agents.length > 0 ? ` • ${r.agents[0]}` : ''}
                            {r.distanceKm !== undefined ? ` • ${Math.round(r.distanceKm)} km` : ''}
                          </div>
                        </div>
                        {r.noaaUrl && (
                          <a href={r.noaaUrl} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:underline shrink-0 text-[9px]">
                            PDF ↗
                          </a>
                        )}
                      </div>
                    ))}
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setLayers((prev) => ({ ...prev, weatherMod: !prev.weatherMod }))}
                        className="px-2 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-600/60 text-cyan-200 font-bold text-[9px] cursor-pointer"
                      >
                        {layers.weatherMod ? 'Hide Map Pins' : 'Show on Map'}
                      </button>
                      <a
                        href={buildSphinxFullLaunchUrl(
                          {
                            lat: location?.lat,
                            lon: location?.lon,
                            label: location?.label,
                            openWeatherMod: true,
                            weatherModState: weatherModNearby.stateCode || undefined,
                          },
                          hostOrigin
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-300 hover:underline text-[9px] font-semibold"
                      >
                        Full Registry ↗
                      </a>
                    </div>
                  </div>
                )}
                <a
                  href={setupAlertsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center py-2 rounded-lg bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-200 font-bold text-[10px]"
                >
                  Enable 24/7 Push / SMS / Email Alerts for This Location ↗
                </a>
              </>
            )}

            {activeTab === 'weather' && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">TEMP</div>
                    <div className="text-lg font-bold text-white">{weatherNow ? `${weatherNow.tempF}°F` : '—'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">WIND</div>
                    <div className="text-lg font-bold text-emerald-300">{weatherNow ? `${weatherNow.windMph} mph` : '—'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">US AQI</div>
                    <div className="text-lg font-bold text-sky-300">{airQuality ? airQuality.current.usAqi : '—'}</div>
                  </div>
                </div>
                {airQuality && (
                  <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 space-y-1 text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{airQuality.current.categoryLabel}</span>
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${classifyUsAqi(airQuality.current.usAqi).badgeClass}`}>
                        Dom: {airQuality.current.dominantPollutant}
                      </span>
                    </div>
                    <div className="text-gray-300">
                      PM2.5 {airQuality.current.pm25.toFixed(1)} • PM10 {airQuality.current.pm10.toFixed(1)} • O₃ {airQuality.current.ozone.toFixed(1)} µg/m³
                    </div>
                  </div>
                )}
                {asosStation && (
                  <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 space-y-1 text-[10px]">
                    <div className="font-bold text-sky-300">NOAA ASOS {asosStation.stationId} ({asosStation.distanceKm} km)</div>
                    <div className="text-gray-300">
                      Baro {asosStation.barometricPressureHpa ?? '—'} hPa • RH {asosStation.relativeHumidityPct ?? '—'}%
                      {baroTrend?.delta3hHpa !== null && baroTrend?.delta3hHpa !== undefined && (
                        <span> • 3h {baroTrend.delta3hHpa >= 0 ? '+' : ''}{baroTrend.delta3hHpa} hPa</span>
                      )}
                    </div>
                    {baroTrend && <div className="text-amber-200">{baroTrend.trendLabel}</div>}
                  </div>
                )}
                {groundAir && groundAir.monitors.length > 0 && (
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-[10px] space-y-1">
                    <div className="text-gray-400 uppercase text-[9px]">Nearest Sensor.Community PM Monitors</div>
                    {groundAir.monitors.slice(0, 3).map((m) => (
                      <div key={m.sensorId} className="flex justify-between">
                        <span>#{m.sensorId} ({m.distanceKm} km)</span>
                        <span className="text-emerald-300">PM2.5 {m.pm25UgM3 ?? '—'}</span>
                      </div>
                    ))}
                  </div>
                )}
                {weatherModNearby && (
                  <div className="p-2 rounded-lg bg-cyan-950/30 border border-cyan-500/35 flex items-center justify-between gap-2 text-[10px]">
                    <div className="min-w-0">
                      <div className="font-bold text-cyan-200">
                        Cloud Seeding (NOAA):{' '}
                        <span className={weatherModNearby.activeNearbyCount > 0 ? 'text-emerald-300' : 'text-gray-300'}>
                          {weatherModNearby.activeNearbyCount > 0
                            ? `${weatherModNearby.activeNearbyCount} active nearby`
                            : `${weatherModNearby.totalNearby} historical nearby`}
                        </span>
                      </div>
                      {weatherModNearby.nearestActive && (
                        <div className="text-[9px] text-gray-300 truncate">
                          {weatherModNearby.nearestActive.title} ({weatherModNearby.nearestActive.noaaNumber})
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setLayers((prev) => ({ ...prev, weatherMod: !prev.weatherMod }))}
                      className="shrink-0 px-2 py-1 rounded bg-cyan-950 border border-cyan-600/60 text-cyan-200 text-[9px] font-bold cursor-pointer"
                    >
                      {layers.weatherMod ? 'Hide' : 'Map'}
                    </button>
                  </div>
                )}
                {(pollenData || recallsData) && (
                  <div className="p-2 rounded-lg bg-emerald-950/25 border border-emerald-500/30 flex items-center justify-between gap-2 text-[10px]">
                    <div className="min-w-0">
                      <div className="font-bold text-emerald-200">
                        Pollen:{' '}
                        <span className="text-white uppercase">
                          {pollenData?.isLive ? `${pollenData.dominantSpecies} · ${pollenData.overallPeak} gr/m³` : 'Off-season / N/A'}
                        </span>
                      </div>
                      <div className="text-[9px] text-gray-300 truncate">
                        FDA Ongoing Recalls:{' '}
                        <span className={recallsData && recallsData.classICount > 0 ? 'text-rose-300 font-bold' : 'text-gray-200'}>
                          {recallsData?.isLive
                            ? `${recallsData.classICount} Class I · ${recallsData.totalCount} total`
                            : 'Unavailable'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'solar' && (
              <>
                {srmData && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-[9px] text-gray-400">GHI NOW</div>
                      <div className="text-base font-bold text-amber-300">{srmData.current.shortwaveWm2} W/m²</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-[9px] text-gray-400">AOD / Kt</div>
                      <div className="text-base font-bold text-white">
                        {srmData.current.aerosolOpticalDepth?.toFixed(2) ?? '—'} / {srmData.current.clearnessIndexKt?.toFixed(2) ?? '—'}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-[9px] text-gray-400">30-YR ANOM</div>
                      <div className="text-base font-bold text-sky-300">
                        {climatology?.todayAnomalyPct !== null && climatology?.todayAnomalyPct !== undefined
                          ? `${climatology.todayAnomalyPct >= 0 ? '+' : ''}${climatology.todayAnomalyPct}%`
                          : '—'}
                      </div>
                    </div>
                  </div>
                )}
                {spectralBands && (
                  <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 space-y-1 text-[10px]">
                    <div className="text-[9px] text-gray-400 uppercase font-bold">Circadian &amp; Spectral Band Windows</div>
                    {(['nir', 'blue', 'uva', 'uvb'] as const).map((bKey) => {
                      const b = spectralBands[bKey];
                      return (
                        <div key={bKey} className="flex items-center justify-between gap-2">
                          <span className="font-bold text-amber-200 uppercase">{bKey}</span>
                          <span className="text-gray-300 truncate">{b.rangeLabel || 'Unavailable'}</span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${b.status === 'open' ? 'bg-emerald-950 text-emerald-300' : 'bg-white/5 text-gray-400'}`}>
                            {b.status.toUpperCase()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {srmData && (() => {
                  const pv = estimateSolarPvYield({
                    arrayWatts: pvWatts,
                    lat: location.lat,
                    dailyForecast: srmData.dailyForecast,
                  });
                  return (
                    <div className="p-2.5 rounded-lg bg-white/5 border border-emerald-500/30 space-y-1.5 text-[10px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-emerald-300 font-bold">PV Yield (Tilt {pv.optimalTiltDeg}°)</span>
                        <div className="flex gap-1">
                          {[200, 400, 1000].map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => setPvWatts(w)}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                pvWatts === w ? 'bg-emerald-500 text-black border-emerald-400' : 'bg-black/40 text-gray-300 border-white/10'
                              }`}
                            >
                              {w >= 1000 ? `${w / 1000}kW` : `${w}W`}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="text-gray-200">
                        Today: <strong className="text-emerald-300">{pv.todayWh.toLocaleString()} Wh</strong> • 5d Avg: <strong>{pv.fiveDayAvgWh.toLocaleString()} Wh/d</strong>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {activeTab === 'soil' && (
              <>
                {soilIntel && (
                  <>
                    <div className="p-2.5 rounded-lg bg-white/5 border border-amber-500/30 space-y-1 text-[10px]">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-amber-300">{soilIntel.mobility.soilTextureClass}</span>
                        {soilIntel.mobility.activeRunoffMobilization && (
                          <span className="px-1.5 py-0.5 rounded bg-red-950 text-red-200 font-bold text-[9px]">RUNOFF RISK</span>
                        )}
                      </div>
                      <div className="text-gray-300">
                        Metal Mobility: <strong className="uppercase text-white">{soilIntel.mobility.heavyMetalMobility}</strong> • PFAS Leaching: <strong className="uppercase text-white">{soilIntel.mobility.pfasSolventLeachingRisk}</strong>
                      </div>
                      <div className="text-gray-400">{soilIntel.mobility.geochemicalSummary}</div>
                    </div>
                    {soilIntel.chemistry?.[0] && (
                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        <div className="p-2 rounded bg-white/5 border border-white/10">
                          <div className="text-[9px] text-gray-400">pH (0-5cm)</div>
                          <strong className="text-amber-200">{soilIntel.chemistry[0].phH2O ?? '—'}</strong>
                        </div>
                        <div className="p-2 rounded bg-white/5 border border-white/10">
                          <div className="text-[9px] text-gray-400">SOC</div>
                          <strong className="text-emerald-300">{soilIntel.chemistry[0].socGkg ?? '—'} g/kg</strong>
                        </div>
                        <div className="p-2 rounded bg-white/5 border border-white/10">
                          <div className="text-[9px] text-gray-400">MOIST 0-1cm</div>
                          <strong className="text-cyan-300">{soilIntel.physics?.moisture0to1cm?.toFixed(2) ?? '—'}</strong>
                        </div>
                      </div>
                    )}
                    {soilIntel.nearestHistoricalSites.slice(0, 3).map((s) => (
                      <div key={s.id} className="p-2 rounded-lg bg-white/5 border border-white/10 text-[10px]">
                        <div className="font-bold text-white">{s.name} ({s.distanceKm} km)</div>
                        <div className="text-amber-200">{s.primaryContaminants.slice(0, 3).join(', ')}</div>
                      </div>
                    ))}
                  </>
                )}
                {tapWater?.assessment && (
                  <div
                    data-testid="embed-tap-water-card"
                    className="p-2.5 rounded-lg bg-sky-950/35 border border-sky-500/40 space-y-1 text-[10px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sky-200">Tap Water &amp; PFAS (EPA SDWIS / UCMR 5)</span>
                      <span className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold border ${
                        tapWater.assessment.grade === 'N/A'
                          ? 'bg-slate-900 text-gray-300 border-gray-700'
                          : tapWater.assessment.healthViolationCount > 0 || tapWater.assessment.pfasExceedanceCount > 0
                            ? 'bg-red-950 text-red-300 border-red-500/60'
                            : 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                      }`}>
                        Grade {tapWater.assessment.grade}
                      </span>
                    </div>
                    <div className="text-gray-200">{tapWater.assessment.summary}</div>
                    <div className="text-[9px] text-gray-400">
                      {tapWater.systems.length} utility system(s) • {tapWater.pfasDetections.length} UCMR detection(s) • {tapWater.superfundSites.length} PFAS Superfund nearby
                    </div>
                  </div>
                )}
                {usgsHydro?.gauges?.[0] && (
                  <div className="p-2 rounded-lg bg-cyan-950/35 border border-cyan-500/30 text-[10px]">
                    <div className="font-bold text-cyan-200">Nearest USGS Gauge: {usgsHydro.gauges[0].siteName}</div>
                    <div className="text-gray-300">
                      Stage {usgsHydro.gauges[0].gageHeightFt ?? '—'} ft • Flow {usgsHydro.gauges[0].dischargeCfs ?? '—'} cfs
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'rad_space' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">SAFECAST GAMMA</div>
                    <div className="text-base font-bold text-amber-300">
                      {radiation?.maxUSvHr !== null && radiation?.maxUSvHr !== undefined
                        ? `${radiation.maxUSvHr.toFixed(3)} µSv/h`
                        : '—'}
                    </div>
                    <div className="text-[9px] text-gray-400 uppercase">{radiation?.statusLevel || 'waiting'}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-[9px] text-gray-400">OVATION AURORA</div>
                    <div className="text-base font-bold text-emerald-300">
                      {aurora?.localAuroraProbPct !== null && aurora?.localAuroraProbPct !== undefined
                        ? `${aurora.localAuroraProbPct}%`
                        : '—'}
                    </div>
                    <div className="text-[9px] text-gray-400">GOES {ionosphere?.goesXrayClass || '—'}</div>
                  </div>
                </div>
                {ionosphere?.noaaScales && (
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 flex justify-between text-[10px]">
                    <span>R{ionosphere.noaaScales.rScale} Radio</span>
                    <span>S{ionosphere.noaaScales.sScale} Solar</span>
                    <span>G{ionosphere.noaaScales.gScale} Geomag</span>
                  </div>
                )}
                {ionosphere?.sounders?.[0] && (
                  <div className="p-2 rounded-lg bg-white/5 border border-purple-500/30 text-[10px]">
                    <div className="font-bold text-purple-200">
                      Nearest Ionosonde: {ionosphere.sounders[0].stationCode} ({ionosphere.sounders[0].distanceKm} km)
                    </div>
                    <div className="text-gray-300">
                      foF2 {ionosphere.sounders[0].foF2Mhz ?? '—'} MHz • MUF {ionosphere.sounders[0].mufdMhz ?? '—'} MHz • hmF2 {ionosphere.sounders[0].hmF2Km ?? '—'} km
                    </div>
                  </div>
                )}
              </>
            )}
            </div>
          </div>
        </>
      )}

      {/* Footer Deep-Link CTA */}
      {embedCfg.showLaunchCta && (
        <div ref={footerRef} className="px-3 py-2 bg-black/80 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[9px] text-gray-400 truncate">Powered by SPHINX Tactical OS</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={buildSphinxFullLaunchUrl(
                { lat: location?.lat, lon: location?.lon, label: location?.label, openReportCard: true },
                hostOrigin
              )}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="embed-open-report-card"
              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-200 flex items-center gap-1 shrink-0"
            >
              <span>A–F Report Card</span>
              <ExternalLink size={9} />
            </a>
            <a
              href={fullLaunchUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="embed-open-full-sphinx"
              onClick={() => trackEmbed('embed_full_launch', { preset: embedCfg.preset, hasLocation: Boolean(location) })}
              className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-black flex items-center gap-1 shrink-0"
              style={{ background: accent }}
            >
              <span>Open Full 3D SPHINX</span>
              <ExternalLink size={10} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default SphinxEmbedWidget;
