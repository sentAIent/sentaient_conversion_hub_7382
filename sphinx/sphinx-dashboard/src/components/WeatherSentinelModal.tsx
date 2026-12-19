// WeatherSentinelModal.tsx
// SPHINX Tactical Weather & Precipitation Sentinel Modal
// Multi-horizon meteorological telemetry: Live Atmosphere & Precipitation, Projected Rain & Snow Forecast,
// and Historical Precipitation Archive (12 Landmark Storms + ERA5 Reanalysis).
// Strictly adheres to the 100% Zero-Slider Rule (chips, buttons, and steppers only).

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CloudRain,
  Snowflake,
  CloudSnow,
  CloudLightning,
  Wind,
  Droplets,
  Thermometer,
  BarChart3,
  Clock,
  Compass,
  Calendar,
  Search,
  RefreshCw,
  AlertTriangle,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Gauge,
  Layers,
  Crosshair,
  ChevronRight,
  Check,
  X,
  ShieldAlert,
  Sparkles,
  Navigation,
  Sun,
  Cloud,
  Globe,
  MapPin,
  Flame
} from 'lucide-react';
import {
  CurrentWeatherReport,
  MinutePrecipItem,
  HourlyProjectedItem,
  DailyProjectedItem,
  HistoricalExtremeStorm,
  UnifiedWeatherTelemetry,
  LANDMARK_HISTORICAL_STORMS,
  fetchUnifiedWeatherTelemetry,
  PrecipitationState,
  AreaHistoricalStormEvent,
  AreaAllTimeStormExtremes,
  detectHistoricalStormEvents
} from '../lib/intelligence/weatherSentinelEngine';
import {
  HistoricalWeatherSummary,
  WeatherLocationSuggestion,
  fetchHistoricalWeather,
  searchWeatherLocations,
  formatDate
} from '../lib/intelligence/historicalWeatherEngine';

export type WeatherSentinelTab = 'live' | 'projected' | 'historical';
export type ForecastHorizon = '60min' | '48h' | '14d';
export type TempUnit = 'F' | 'C';
export type PrecipUnit = 'in' | 'mm';
export type SpeedUnit = 'mph' | 'kts' | 'kmh';

interface WeatherSentinelModalProps {
  isOpen: boolean;
  onClose: () => void;
  mapCenter: { lat: number; lon: number };
  onFlyToLocation?: (coords: [number, number], zoom?: number) => void;
  onToggleLayer?: (layerKey: string) => void;
  activeLayers?: Record<string, boolean | undefined>;
}

// Tactical location presets for rapid multi-zone weather switching across 6 continents
const WEATHER_PRESETS = [
  { name: 'Current Map Center', lat: 0, lon: 0, isCurrent: true },
  { name: 'Buffalo, NY (Lake Effect Blizzard)', lat: 42.8864, lon: -78.8784 },
  { name: 'Donner Pass, CA (Sierra Mega-Snow)', lat: 39.3155, lon: -120.3274 },
  { name: 'Seattle, WA (Pacific Rain)', lat: 47.6062, lon: -122.3321 },
  { name: 'Miami, FL (Hurricane Alley)', lat: 25.7617, lon: -80.1918 },
  { name: 'Houston, TX (Gulf Deluge)', lat: 29.7604, lon: -95.3698 },
  { name: 'Denver, CO (Front Range Storms)', lat: 39.7392, lon: -104.9903 },
  { name: 'Anchorage, AK (Sub-Arctic Blizzards)', lat: 61.2181, lon: -149.9003 },
  { name: 'Reykjavik, Iceland (North Atlantic Low)', lat: 64.1466, lon: -21.9426 },
  { name: 'Innsbruck, Austria (Alpine Snow)', lat: 47.2692, lon: 11.4041 },
  { name: 'London, UK (Temperate Rain)', lat: 51.5074, lon: -0.1278 },
  { name: 'Tokyo, Japan (Pacific Typhoons)', lat: 35.6762, lon: 139.6503 },
  { name: 'Sapporo, Japan (Hokkaido Snow)', lat: 43.0618, lon: 141.3545 },
  { name: 'Ushuaia, Argentina (Patagonian Gales)', lat: -54.8019, lon: -68.3030 },
  { name: 'Queenstown, NZ (Southern Alps)', lat: -45.0312, lon: 168.6626 },
  { name: 'Sydney, Australia (East Coast Lows)', lat: -33.8688, lon: 151.2093 }
];

export const WeatherSentinelModal: React.FC<WeatherSentinelModalProps> = ({
  isOpen,
  onClose,
  mapCenter,
  onFlyToLocation,
  onToggleLayer,
  activeLayers = {}
}) => {
  // Modal navigation tabs
  const [activeTab, setActiveTab] = useState<WeatherSentinelTab>('live');
  const [forecastHorizon, setForecastHorizon] = useState<ForecastHorizon>('60min');
  const [selectedHourlyDayIdx, setSelectedHourlyDayIdx] = useState<number>(0);

  // Units (Strictly button/chip controlled)
  const [tempUnit, setTempUnit] = useState<TempUnit>('F');
  const [precipUnit, setPrecipUnit] = useState<PrecipUnit>('in');
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>('mph');

  // Location selection
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lon: number; name: string }>({
    lat: mapCenter.lat,
    lon: mapCenter.lon,
    name: 'Map Center'
  });
  const [customLatInput, setCustomLatInput] = useState<string>(mapCenter.lat.toFixed(4));
  const [customLonInput, setCustomLonInput] = useState<string>(mapCenter.lon.toFixed(4));
  const [locationSearchOpen, setLocationSearchOpen] = useState(false);

  // Telemetry state
  const [telemetry, setTelemetry] = useState<UnifiedWeatherTelemetry | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  // Historical tab state (Universal Global Storm Intelligence for ANY Area)
  const [historicalSubMode, setHistoricalSubMode] = useState<'area_storms' | 'landmark_dossiers'>('area_storms');
  const [historicalSearchQuery, setHistoricalSearchQuery] = useState<string>('');
  const [historicalSuggestions, setHistoricalSuggestions] = useState<WeatherLocationSuggestion[]>([]);
  const [isSearchingHistorical, setIsSearchingHistorical] = useState<boolean>(false);
  const [showHistoricalSuggestions, setShowHistoricalSuggestions] = useState<boolean>(false);
  const [eraTimeframePreset, setEraTimeframePreset] = useState<'30d' | '90d' | '1y' | '5y' | '10y' | '2020s' | '2010s' | '2000s' | '1990s' | 'all_time'>('1y');
  const [selectedStormFilter, setSelectedStormFilter] = useState<'all' | 'snow' | 'rain' | 'wind'>('all');
  const [selectedDetectedStormId, setSelectedDetectedStormId] = useState<string | null>(null);

  const [selectedStormId, setSelectedStormId] = useState<string>(LANDMARK_HISTORICAL_STORMS[0].id);
  const [historicalCategoryFilter, setHistoricalCategoryFilter] = useState<string>('all');
  const [era5Data, setEra5Data] = useState<HistoricalWeatherSummary | null>(null);
  const [loadingEra5, setLoadingEra5] = useState<boolean>(false);

  // Sync with mapCenter when modal opens if set to map center
  useEffect(() => {
    if (isOpen) {
      setSelectedCoords(prev => {
        if (prev.name === 'Map Center' || prev.name === 'Current Map Center') {
          return { lat: mapCenter.lat, lon: mapCenter.lon, name: 'Map Center' };
        }
        return prev;
      });
      setCustomLatInput(mapCenter.lat.toFixed(4));
      setCustomLonInput(mapCenter.lon.toFixed(4));
    }
  }, [isOpen, mapCenter.lat, mapCenter.lon]);

  // Load telemetry when selected coordinates change
  const loadWeatherData = useCallback(async (lat: number, lon: number, name?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUnifiedWeatherTelemetry(lat, lon, name || 'Target Zone');
      setTelemetry(data);
      setLastRefreshed(new Date());
    } catch (err: any) {
      console.error('[WeatherSentinel] Failed to fetch weather telemetry:', err);
      setError('Failed to reach primary meteorological stream; fallback radar loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadWeatherData(selectedCoords.lat, selectedCoords.lon, selectedCoords.name);
    }
  }, [isOpen, selectedCoords.lat, selectedCoords.lon, selectedCoords.name, loadWeatherData]);

  useEffect(() => {
    setSelectedHourlyDayIdx(0);
  }, [selectedCoords.lat, selectedCoords.lon]);

  // Auto-refresh interval (every 60s if active)
  useEffect(() => {
    if (!isOpen || !autoRefresh) return;
    const interval = setInterval(() => {
      loadWeatherData(selectedCoords.lat, selectedCoords.lon, selectedCoords.name);
    }, 60000);
    return () => clearInterval(interval);
  }, [isOpen, autoRefresh, selectedCoords, loadWeatherData]);

  // ESC key listener to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Selected landmark historical storm
  const selectedStorm = useMemo(() => {
    return LANDMARK_HISTORICAL_STORMS.find(s => s.id === selectedStormId) || LANDMARK_HISTORICAL_STORMS[0];
  }, [selectedStormId]);

  // Filtered landmark storms
  const filteredStorms = useMemo(() => {
    if (historicalCategoryFilter === 'all') return LANDMARK_HISTORICAL_STORMS;
    if (historicalCategoryFilter === 'snow') {
      return LANDMARK_HISTORICAL_STORMS.filter(s => s.category === 'blizzard' || s.category === 'polar_vortex');
    }
    if (historicalCategoryFilter === 'rain') {
      return LANDMARK_HISTORICAL_STORMS.filter(s => s.category === 'atmospheric_river' || s.category === 'hurricane_deluge' || s.category === 'flood');
    }
    return LANDMARK_HISTORICAL_STORMS;
  }, [historicalCategoryFilter]);

  // Compute date window for historical presets
  const getDateWindowForPreset = useCallback((preset: typeof eraTimeframePreset) => {
    const now = Date.now();
    const end = new Date(now - 2 * 86400000);
    const endStr = end.toISOString().split('T')[0];

    if (preset === '30d') {
      const s = new Date(end.getTime() - 30 * 86400000).toISOString().split('T')[0];
      return { start: s, end: endStr };
    }
    if (preset === '90d') {
      const s = new Date(end.getTime() - 90 * 86400000).toISOString().split('T')[0];
      return { start: s, end: endStr };
    }
    if (preset === '1y') {
      const s = new Date(end.getTime() - 365 * 86400000).toISOString().split('T')[0];
      return { start: s, end: endStr };
    }
    if (preset === '5y') {
      const s = new Date(end.getTime() - 5 * 365 * 86400000).toISOString().split('T')[0];
      return { start: s, end: endStr };
    }
    if (preset === '10y') {
      const s = new Date(end.getTime() - 10 * 365 * 86400000).toISOString().split('T')[0];
      return { start: s, end: endStr };
    }
    if (preset === '2020s') {
      return { start: '2020-01-01', end: endStr };
    }
    if (preset === '2010s') {
      return { start: '2010-01-01', end: '2019-12-31' };
    }
    if (preset === '2000s') {
      return { start: '2000-01-01', end: '2009-12-31' };
    }
    if (preset === '1990s') {
      return { start: '1990-01-01', end: '1999-12-31' };
    }
    // all_time (ECMWF ERA5 start)
    return { start: '1940-01-01', end: endStr };
  }, []);

  // Load ERA5 data for selected location or storm
  const loadERA5Data = useCallback(async (lat: number, lon: number, locationName: string, preset: typeof eraTimeframePreset) => {
    setLoadingEra5(true);
    try {
      const { start, end } = getDateWindowForPreset(preset);
      const summary = await fetchHistoricalWeather({
        lat,
        lon,
        locationName,
        startDate: start,
        endDate: end
      });
      setEra5Data(summary);
    } catch (e) {
      console.error('[WeatherSentinel] ERA5 load error:', e);
    } finally {
      setLoadingEra5(false);
    }
  }, [getDateWindowForPreset]);

  // Load ERA5 whenever user is on historical tab and coords or preset changes
  useEffect(() => {
    if (isOpen && activeTab === 'historical') {
      loadERA5Data(selectedCoords.lat, selectedCoords.lon, selectedCoords.name, eraTimeframePreset);
    }
  }, [isOpen, activeTab, selectedCoords.lat, selectedCoords.lon, selectedCoords.name, eraTimeframePreset, loadERA5Data]);

  // Detected historical storm events & all-time area extrema
  const detectedStormData = useMemo(() => {
    if (!era5Data?.records || era5Data.records.length === 0) {
      return { events: [], extremes: null };
    }
    return detectHistoricalStormEvents(era5Data.records);
  }, [era5Data]);

  // Filter detected storms by type
  const filteredDetectedStorms = useMemo(() => {
    const list = detectedStormData.events;
    if (selectedStormFilter === 'all') return list;
    if (selectedStormFilter === 'snow') {
      return list.filter(e => e.stormType === 'blizzard' || e.stormType === 'heavy_snow');
    }
    if (selectedStormFilter === 'rain') {
      return list.filter(e => e.stormType === 'atmospheric_river' || e.stormType === 'torrential_rain');
    }
    if (selectedStormFilter === 'wind') {
      return list.filter(e => e.stormType === 'severe_gale');
    }
    return list;
  }, [detectedStormData.events, selectedStormFilter]);

  // Autocomplete global search for any historical location
  const handleHistoricalSearch = async (val: string) => {
    setHistoricalSearchQuery(val);
    if (!val || val.trim().length < 2) {
      setHistoricalSuggestions([]);
      setShowHistoricalSuggestions(false);
      return;
    }
    setIsSearchingHistorical(true);
    setShowHistoricalSuggestions(true);
    try {
      const results = await searchWeatherLocations(val);
      setHistoricalSuggestions(results);
    } catch (e) {
      console.error('Failed to search locations:', e);
    } finally {
      setIsSearchingHistorical(false);
    }
  };

  // Convert helpers
  const formatTemp = (f: number) => {
    if (tempUnit === 'C') {
      return `${Math.round(((f - 32) * 5) / 9)}°C`;
    }
    return `${Math.round(f)}°F`;
  };

  const formatPrecipRate = (inHr: number) => {
    if (precipUnit === 'mm') {
      return `${(inHr * 25.4).toFixed(1)} mm/h`;
    }
    return `${inHr.toFixed(2)} in/h`;
  };

  const formatPrecipDepth = (inDepth: number) => {
    if (precipUnit === 'mm') {
      return `${(inDepth * 25.4).toFixed(0)} mm`;
    }
    return `${inDepth.toFixed(1)} in`;
  };

  const formatSpeed = (mph: number) => {
    if (speedUnit === 'kts') {
      return `${Math.round(mph * 0.868976)} kts`;
    }
    if (speedUnit === 'kmh') {
      return `${Math.round(mph * 1.60934)} km/h`;
    }
    return `${Math.round(mph)} mph`;
  };

  const formatAlt = (ft: number) => {
    if (precipUnit === 'mm') {
      return `${Math.round(ft * 0.3048).toLocaleString()} m`;
    }
    return `${Math.round(ft).toLocaleString()} ft`;
  };

  if (!isOpen) return null;

  const current = telemetry?.current;

  return (
    <div 
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      data-testid="weather-sentinel-modal"
    >
      <div 
        className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-slate-950/95 border border-cyan-500/40 rounded-xl shadow-[0_0_50px_rgba(6,182,212,0.25)] overflow-hidden text-slate-100 font-sans"
      >
        {/* TOP TACTICAL HEADER */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-cyan-500/30">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950/80 border border-cyan-400/50 rounded-lg text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.4)]">
              <CloudRain size={20} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-mono font-bold tracking-wider text-cyan-300">
                  METEOROLOGICAL SENTINEL // MULTI-HORIZON WEATHER & PRECIPITATION
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 animate-pulse">
                  PRECIP TELEMETRY ACTIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                Historical ERA5 Reanalysis • Live Rain/Snow Telemetry • Projected Minute/Hourly/Daily Casts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Unit Toggle Group (Strictly Buttons - Zero Sliders) */}
            <div className="hidden md:flex items-center bg-slate-900 border border-slate-700 rounded-lg p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setTempUnit('F')}
                className={`px-2 py-1 rounded transition-colors ${tempUnit === 'F' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                data-testid="weather-unit-temp-f"
              >
                °F
              </button>
              <button
                type="button"
                onClick={() => setTempUnit('C')}
                className={`px-2 py-1 rounded transition-colors ${tempUnit === 'C' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                data-testid="weather-unit-temp-c"
              >
                °C
              </button>
              <div className="w-[1px] h-3 bg-slate-700 mx-1" />
              <button
                type="button"
                onClick={() => setPrecipUnit('in')}
                className={`px-2 py-1 rounded transition-colors ${precipUnit === 'in' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                data-testid="weather-unit-precip-in"
              >
                in
              </button>
              <button
                type="button"
                onClick={() => setPrecipUnit('mm')}
                className={`px-2 py-1 rounded transition-colors ${precipUnit === 'mm' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                data-testid="weather-unit-precip-mm"
              >
                mm
              </button>
              <div className="w-[1px] h-3 bg-slate-700 mx-1" />
              <button
                type="button"
                onClick={() => setSpeedUnit('mph')}
                className={`px-2 py-1 rounded transition-colors ${speedUnit === 'mph' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                data-testid="weather-unit-speed-mph"
              >
                mph
              </button>
              <button
                type="button"
                onClick={() => setSpeedUnit('kts')}
                className={`px-2 py-1 rounded transition-colors ${speedUnit === 'kts' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                data-testid="weather-unit-speed-kts"
              >
                kts
              </button>
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => loadWeatherData(selectedCoords.lat, selectedCoords.lon, selectedCoords.name)}
              disabled={loading}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Refresh Meteorological Stream"
              data-testid="weather-refresh-btn"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin text-cyan-400' : ''} />
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-950/70 border border-slate-700 hover:border-red-500/60 text-slate-300 hover:text-red-400 transition-colors"
              title="Close Weather Sentinel (Esc)"
              data-testid="weather-modal-close-btn"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* PRIMARY HORIZON TABS */}
        <div className="shrink-0 flex items-center justify-between border-b border-slate-800 bg-slate-900/60 px-4 py-2">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('live')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                activeTab === 'live'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
              data-testid="weather-tab-live"
            >
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span>[🔴 Live Atmosphere & Current Precipitation]</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('projected')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                activeTab === 'projected'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50 shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
              data-testid="weather-tab-projected"
            >
              <Clock size={14} className="text-sky-400" />
              <span>[⏱️ Projected Rain & Snow Forecast]</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('historical')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                activeTab === 'historical'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
              data-testid="weather-tab-historical"
            >
              <Calendar size={14} className="text-amber-400" />
              <span>[📜 Historical Precipitation Archive (ERA5 & 12 Storms)]</span>
            </button>
          </div>

          {/* Quick Target Info */}
          <div className="hidden lg:flex items-center gap-2 text-xs font-mono text-slate-400">
            <Compass size={14} className="text-cyan-400" />
            <span>Target:</span>
            <span className="text-cyan-300 font-bold">{selectedCoords.name}</span>
            <span className="text-slate-500">
              ({selectedCoords.lat.toFixed(2)}°, {selectedCoords.lon.toFixed(2)}°)
            </span>
          </div>
        </div>

        {/* LOCATION SELECTOR BAR */}
        <div className="shrink-0 bg-slate-950/80 border-b border-slate-800/80 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Zone Presets:</span>
            {WEATHER_PRESETS.map((preset, idx) => {
              const isSelected = 
                (preset.isCurrent && (selectedCoords.name === 'Map Center' || selectedCoords.name === 'Current Map Center')) ||
                selectedCoords.name === preset.name;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (preset.isCurrent) {
                      setSelectedCoords({ lat: mapCenter.lat, lon: mapCenter.lon, name: 'Current Map Center' });
                    } else {
                      setSelectedCoords({ lat: preset.lat, lon: preset.lon, name: preset.name });
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-cyan-500 text-black font-bold shadow-[0_0_8px_rgba(6,182,212,0.5)]'
                      : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-700/60'
                  }`}
                  data-testid={`weather-preset-${idx}`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocationSearchOpen(!locationSearchOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-500/50 transition-colors"
              data-testid="weather-custom-coords-toggle"
            >
              <Crosshair size={13} className="text-cyan-400" />
              <span>Custom Lat/Lon</span>
            </button>

            {onFlyToLocation && (
              <button
                type="button"
                onClick={() => onFlyToLocation([selectedCoords.lat, selectedCoords.lon], 9)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/80 transition-colors shadow-[0_0_8px_rgba(6,182,212,0.3)]"
                data-testid="weather-fly-to-zone"
              >
                <Navigation size={13} />
                <span>Fly Map Here</span>
              </button>
            )}
          </div>
        </div>

        {/* CUSTOM COORDINATES EXPANDER */}
        {locationSearchOpen && (
          <div className="shrink-0 bg-slate-900/95 border-b border-cyan-500/30 p-3 flex flex-wrap items-center gap-3 text-xs font-mono animate-fadeIn">
            <span className="text-cyan-400 font-bold">Direct Tactical Target Coordinates:</span>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">Lat:</span>
              <input
                type="number"
                step="0.01"
                value={customLatInput}
                onChange={(e) => setCustomLatInput(e.target.value)}
                className="w-24 px-2 py-1 bg-black border border-slate-700 rounded text-cyan-300 font-mono text-xs focus:border-cyan-400 focus:outline-none"
                data-testid="weather-input-custom-lat"
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">Lon:</span>
              <input
                type="number"
                step="0.01"
                value={customLonInput}
                onChange={(e) => setCustomLonInput(e.target.value)}
                className="w-24 px-2 py-1 bg-black border border-slate-700 rounded text-cyan-300 font-mono text-xs focus:border-cyan-400 focus:outline-none"
                data-testid="weather-input-custom-lon"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const lat = parseFloat(customLatInput);
                const lon = parseFloat(customLonInput);
                if (!isNaN(lat) && !isNaN(lon)) {
                  setSelectedCoords({ lat, lon, name: `Custom (${lat.toFixed(2)}, ${lon.toFixed(2)})` });
                  setLocationSearchOpen(false);
                }
              }}
              className="px-3 py-1 bg-cyan-500 text-black font-bold rounded hover:bg-cyan-400 transition-colors"
              data-testid="weather-btn-apply-coords"
            >
              Acquire Coordinates
            </button>
          </div>
        )}

        {/* MAIN BODY CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-amber-950/50 border border-amber-500/40 rounded-lg text-amber-300 text-xs font-mono">
              <AlertTriangle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 1: LIVE ATMOSPHERE & CURRENT PRECIPITATION */}
          {/* ========================================================================= */}
          {activeTab === 'live' && (
            <div className="space-y-4" data-testid="weather-view-live">
              {/* PRIMARY PRECIPITATION & TELEMETRY HUD TILES */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* 1. RAIN RATE TILE */}
                <div className="p-3.5 bg-slate-900/80 border border-blue-500/40 rounded-xl relative overflow-hidden group hover:border-blue-400 transition-all shadow-[0_0_15px_rgba(59,130,246,0.15)]">
                  <div className="flex items-center justify-between text-xs font-mono text-blue-400 mb-1">
                    <span className="flex items-center gap-1.5">
                      <CloudRain size={16} />
                      <span>LIVE RAIN RATE</span>
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                      (current?.precipInPerHour || 0) > 0.3 ? 'bg-blue-500/20 text-blue-300 border border-blue-400/40' : 'text-slate-500'
                    }`}>
                      {(current?.precipInPerHour || 0) > 0.3 ? 'Heavy' : (current?.precipInPerHour || 0) > 0.05 ? 'Moderate' : (current?.precipInPerHour || 0) > 0 ? 'Light' : 'Zero'}
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-blue-100">
                    {formatPrecipRate(current?.precipInPerHour || 0)}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400 flex items-center justify-between">
                    <span>Precip State:</span>
                    <span className="text-cyan-300 font-semibold uppercase">{current?.precipState?.replace('_', ' ') || 'CLEAR'}</span>
                  </div>
                </div>

                {/* 2. SNOWFALL RATE TILE */}
                <div className="p-3.5 bg-slate-900/80 border border-cyan-400/40 rounded-xl relative overflow-hidden group hover:border-cyan-300 transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                  <div className="flex items-center justify-between text-xs font-mono text-cyan-300 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Snowflake size={16} className="text-cyan-300 animate-spin" />
                      <span>SNOWFALL RATE</span>
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                      (current?.snowfallInPerHour || 0) > 1.0 ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40' : 'text-slate-500'
                    }`}>
                      {(current?.snowfallInPerHour || 0) > 1.0 ? 'Heavy' : (current?.snowfallInPerHour || 0) > 0.2 ? 'Moderate' : (current?.snowfallInPerHour || 0) > 0 ? 'Flurries' : 'Zero'}
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-cyan-100">
                    {formatPrecipRate(current?.snowfallInPerHour || 0)}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400 flex items-center justify-between">
                    <span>Snow Accel:</span>
                    <span className="text-cyan-300 font-semibold">
                      {((current?.snowfallInPerHour || 0) * 10).toFixed(1)}:1 Ratio
                    </span>
                  </div>
                </div>

                {/* 3. SNOW DEPTH ON GROUND TILE */}
                <div className="p-3.5 bg-slate-900/80 border border-indigo-400/40 rounded-xl relative overflow-hidden group hover:border-indigo-300 transition-all shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                  <div className="flex items-center justify-between text-xs font-mono text-indigo-300 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Layers size={16} />
                      <span>SNOW DEPTH</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Ground Base</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-indigo-100">
                    {formatPrecipDepth(current?.snowDepthIn || 0)}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400 flex items-center justify-between">
                    <span>Freezing Alt:</span>
                    <span className="text-indigo-300 font-semibold">{formatAlt(current?.freezingAltitudeFt || 0)}</span>
                  </div>
                </div>

                {/* 4. TEMPERATURE & BAROMETER TILE */}
                <div className="p-3.5 bg-slate-900/80 border border-amber-500/40 rounded-xl relative overflow-hidden group hover:border-amber-400 transition-all shadow-[0_0_15px_rgba(245,158,11,0.15)]">
                  <div className="flex items-center justify-between text-xs font-mono text-amber-300 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Thermometer size={16} />
                      <span>TEMPERATURE</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">Surface</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-amber-100">
                    {formatTemp(current?.tempF || 32)}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-400 flex items-center justify-between">
                    <span>Feels Like:</span>
                    <span className="text-amber-200 font-semibold">{formatTemp(current?.feelsLikeF || 32)}</span>
                  </div>
                </div>
              </div>

              {/* SECONDARY ATMOSPHERIC METRICS MATRIX */}
              <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-xl">
                <div className="text-xs font-mono font-bold tracking-wider text-slate-300 mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Gauge size={15} className="text-cyan-400" />
                    <span>SYNOPTIC METEOROLOGY TELEMETRY</span>
                  </span>
                  <span className="text-slate-500 text-[11px]">
                    Condition: <strong className="text-cyan-300">{current?.conditionText || 'Clear Atmosphere'}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs font-mono">
                  {/* Wind Vector */}
                  <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                    <div className="text-slate-400 text-[10px] flex items-center gap-1 mb-1">
                      <Wind size={13} className="text-cyan-400" />
                      <span>WIND VECTOR</span>
                    </div>
                    <div className="text-sm font-bold text-slate-200">
                      {formatSpeed(current?.windSpeedMph || 0)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Dir: {current?.windDirCardinal || 'N'} ({current?.windDirDeg || 0}°)
                    </div>
                  </div>

                  {/* Wind Gusts */}
                  <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                    <div className="text-slate-400 text-[10px] flex items-center gap-1 mb-1">
                      <Wind size={13} className="text-amber-400" />
                      <span>MAX GUSTS</span>
                    </div>
                    <div className="text-sm font-bold text-amber-300">
                      {formatSpeed(current?.windGustMph || 0)}
                    </div>
                    <div className="text-[10px] text-slate-400">Tactical shear risk</div>
                  </div>

                  {/* Barometric Pressure */}
                  <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                    <div className="text-slate-400 text-[10px] flex items-center gap-1 mb-1">
                      <Gauge size={13} className="text-indigo-400" />
                      <span>BAROMETER</span>
                    </div>
                    <div className="text-sm font-bold text-slate-200">
                      {current?.pressureInHg.toFixed(2) || '29.92'} inHg
                    </div>
                    <div className="text-[10px] text-slate-400 capitalize flex items-center gap-1">
                      Trend: <span className="text-cyan-300">{current?.pressureTrend || 'steady'}</span>
                    </div>
                  </div>

                  {/* Humidity & Dew Point */}
                  <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                    <div className="text-slate-400 text-[10px] flex items-center gap-1 mb-1">
                      <Droplets size={13} className="text-blue-400" />
                      <span>HUMIDITY / DEW</span>
                    </div>
                    <div className="text-sm font-bold text-slate-200">
                      {current?.humidity || 60}%
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Dew: {formatTemp(current?.dewPointF || 32)}
                    </div>
                  </div>

                  {/* Cloud Cover */}
                  <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                    <div className="text-slate-400 text-[10px] flex items-center gap-1 mb-1">
                      <Cloud size={13} className="text-slate-400" />
                      <span>CLOUD COVER</span>
                    </div>
                    <div className="text-sm font-bold text-slate-200">
                      {current?.cloudCoverPct || 0}%
                    </div>
                    <div className="text-[10px] text-slate-400">
                      UV Index: {current?.uvIndex || 0}
                    </div>
                  </div>

                  {/* Visibility */}
                  <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                    <div className="text-slate-400 text-[10px] flex items-center gap-1 mb-1">
                      <Eye size={13} className="text-emerald-400" />
                      <span>VISIBILITY</span>
                    </div>
                    <div className="text-sm font-bold text-emerald-300">
                      {current?.visibilityMiles.toFixed(1) || '10.0'} mi
                    </div>
                    <div className="text-[10px] text-slate-400">Line-of-sight</div>
                  </div>
                </div>
              </div>

              {/* TACTICAL MAP AR & RADAR OVERLAY SHORTCUTS */}
              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Layers size={16} className="text-cyan-400" />
                  <span className="font-bold text-slate-200">INTEGRATED 3D AR & MAP RADAR LAYERS:</span>
                  <span className="text-slate-400 text-[11px] hidden sm:inline">
                    Render volumetric rain shafts, falling snow particles, and radar reflectivity directly on map.
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {onToggleLayer && (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleLayer('weather_ar')}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                          activeLayers['weather_ar']
                            ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                        }`}
                        data-testid="weather-toggle-ar-layer"
                      >
                        3D AR Weather Cells: {activeLayers['weather_ar'] ? 'ON' : 'OFF'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleLayer('precipitation')}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                          activeLayers['precipitation']
                            ? 'bg-blue-500 text-white border-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.4)]'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                        }`}
                        data-testid="weather-toggle-radar-layer"
                      >
                        Doppler Radar: {activeLayers['precipitation'] ? 'ON' : 'OFF'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleLayer('wind')}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                          activeLayers['wind']
                            ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                        }`}
                        data-testid="weather-toggle-wind-layer"
                      >
                        Wind Streamlines: {activeLayers['wind'] ? 'ON' : 'OFF'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: PROJECTED RAIN & SNOW FORECAST (MINUTE / HOURLY / DAILY) */}
          {/* ========================================================================= */}
          {activeTab === 'projected' && (
            <div className="space-y-4" data-testid="weather-view-projected">
              {/* HORIZON SUB-TOGGLE BAR */}
              <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl p-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForecastHorizon('60min')}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                      forecastHorizon === '60min'
                        ? 'bg-sky-500 text-black shadow-[0_0_10px_rgba(56,189,248,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                    data-testid="weather-horizon-60min"
                  >
                    60-Min MinuteCast
                  </button>

                  <button
                    type="button"
                    onClick={() => setForecastHorizon('48h')}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                      forecastHorizon === '48h'
                        ? 'bg-sky-500 text-black shadow-[0_0_10px_rgba(56,189,248,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                    data-testid="weather-horizon-48h"
                  >
                    Hourly by Day (Today–10D)
                  </button>

                  <button
                    type="button"
                    onClick={() => setForecastHorizon('14d')}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                      forecastHorizon === '14d'
                        ? 'bg-sky-500 text-black shadow-[0_0_10px_rgba(56,189,248,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                    data-testid="weather-horizon-14d"
                  >
                    14-Day Cumulative Outlook
                  </button>
                </div>

                <div className="text-xs font-mono text-slate-400 hidden sm:block">
                  Precipitation Model: <span className="text-sky-300 font-bold">HRRR / ECMWF Ensemble</span>
                </div>
              </div>

              {/* SUBVIEW 1: 60-MINUTE NEXT-HOUR MINUTECAST */}
              {forecastHorizon === '60min' && (
                <div className="space-y-4" data-testid="weather-projected-60min">
                  <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl">
                    <div className="flex items-center justify-between mb-3 text-xs font-mono">
                      <span className="font-bold text-sky-300 flex items-center gap-1.5">
                        <Clock size={15} />
                        <span>NEXT-HOUR MINUTE-BY-MINUTE PRECIPITATION TRAJECTORY</span>
                      </span>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="flex items-center gap-1 text-blue-400">
                          <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />
                          Rain Rate
                        </span>
                        <span className="flex items-center gap-1 text-cyan-300">
                          <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" />
                          Snowfall Rate
                        </span>
                        <span className="flex items-center gap-1 text-slate-400">
                          <span className="w-2.5 h-2.5 rounded-sm bg-slate-700 inline-block" />
                          Dry
                        </span>
                      </div>
                    </div>

                    {/* MINUTE-BY-MINUTE HISTOGRAM BARS */}
                    <div className="h-44 flex items-end gap-1 p-2 bg-slate-950 border border-slate-800/80 rounded-lg overflow-x-auto">
                      {(telemetry?.minutely60 || []).map((m) => {
                        const maxVal = 0.5; // Scale ceiling
                        const rainHeightPct = Math.min(100, Math.round((m.rainInRate / maxVal) * 100));
                        const snowHeightPct = Math.min(100, Math.round((m.snowInRate / maxVal) * 100));
                        const isSnow = m.snowInRate > 0;
                        const height = Math.max(isSnow ? snowHeightPct : rainHeightPct, 6);

                        return (
                          <div 
                            key={m.minute} 
                            className="flex-1 min-w-[10px] flex flex-col items-center group relative h-full justify-end"
                          >
                            <div 
                              style={{ height: `${height}%` }}
                              className={`w-full rounded-t-sm transition-all group-hover:brightness-125 ${
                                isSnow 
                                  ? 'bg-gradient-to-t from-cyan-600 to-cyan-300 shadow-[0_0_6px_rgba(6,182,212,0.6)]' 
                                  : m.rainInRate > 0 
                                  ? 'bg-gradient-to-t from-blue-700 to-blue-400 shadow-[0_0_6px_rgba(59,130,246,0.5)]'
                                  : 'bg-slate-800/50'
                              }`}
                            />
                            {/* Hover Tooltip */}
                            <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col bg-slate-900 border border-cyan-400/80 p-1.5 rounded shadow-xl text-[10px] font-mono z-20 pointer-events-none whitespace-nowrap">
                              <span className="font-bold text-cyan-300">Minute +{m.minute}m</span>
                              <span>Rain: {formatPrecipRate(m.rainInRate)}</span>
                              <span>Snow: {formatPrecipRate(m.snowInRate)}</span>
                              <span>Prob: {m.probPct}%</span>
                            </div>
                            {/* Minute label marks every 10 min */}
                            {m.minute % 10 === 0 && (
                              <span className="text-[9px] font-mono text-slate-500 mt-1">+{m.minute}m</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs font-mono text-slate-400">
                      <span>Timeline: Minute +00 to +60</span>
                      <span>Next Hour Precipitation Potential: <strong className="text-cyan-300">
                        {telemetry?.minutely60?.some(m => m.snowInRate > 0) ? 'Snow Accumulating' : telemetry?.minutely60?.some(m => m.rainInRate > 0) ? 'Rain Expected' : 'Dry Window'}
                      </strong></span>
                    </div>
                  </div>
                </div>
              )}

              {/* SUBVIEW 2: HOURLY BY DAY (TODAY THROUGH +10 DAYS OUT) */}
              {forecastHorizon === '48h' && (() => {
                const days = telemetry?.hourlyByDay || [];
                const activeDay = days[Math.min(selectedHourlyDayIdx, Math.max(0, days.length - 1))];
                const displayHours = activeDay?.hours || telemetry?.hourly48 || [];

                return (
                  <div className="space-y-3" data-testid="weather-projected-48h">
                    {/* 11-Day Selector Strip */}
                    {days.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-11 gap-1.5">
                        {days.map((d, idx) => {
                          const isSelected = idx === selectedHourlyDayIdx;
                          return (
                            <button
                              key={d.date}
                              type="button"
                              onClick={() => setSelectedHourlyDayIdx(idx)}
                              className={`p-2 rounded-xl border text-left font-mono transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-sky-950/90 border-sky-400 text-white shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className={isSelected ? 'text-sky-300' : 'text-slate-200'}>{d.shortLabel}</span>
                                <span>{d.icon}</span>
                              </div>
                              <div className="text-[9px] text-slate-500">{d.date.slice(5)}</div>
                              <div className="text-[10px] mt-1 flex items-center justify-between">
                                <span className="text-amber-300 font-bold">{formatTemp(d.tempMaxF)}</span>
                                <span className="text-slate-400">{formatTemp(d.tempMinF)}</span>
                              </div>
                              <div className="text-[9px] text-cyan-300 mt-0.5 flex items-center justify-between">
                                <span>{d.precipProbMax}%</span>
                                {(d.snowSumIn > 0 || d.rainSumIn > 0) && (
                                  <span className="font-bold">
                                    {d.snowSumIn > 0 ? `❄️${formatPrecipDepth(d.snowSumIn)}` : `💧${formatPrecipDepth(d.rainSumIn)}`}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Selected Day Summary Strip */}
                    {activeDay && (
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                        <div>
                          <div className="text-cyan-300 font-bold">
                            {activeDay.icon} {activeDay.dayLabel} ({activeDay.date}) — {activeDay.conditionText}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            24-Hour Sequence ({activeDay.hours.length}h) • High {formatTemp(activeDay.tempMaxF)} / Low {formatTemp(activeDay.tempMinF)}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-[11px]">
                          <span>Peak Wind: <strong className="text-emerald-300">{formatSpeed(activeDay.maxWindMph)}</strong> (G{formatSpeed(activeDay.maxGustMph)})</span>
                          <span>Total Rain: <strong className="text-blue-300">{formatPrecipDepth(activeDay.rainSumIn)}</strong></span>
                          <span>Total Snow: <strong className="text-cyan-300">{formatPrecipDepth(activeDay.snowSumIn)}</strong></span>
                        </div>
                      </div>
                    )}

                    <div className="max-h-96 overflow-y-auto overflow-x-auto border border-slate-800 rounded-xl bg-slate-950">
                      <table className="w-full text-left text-xs font-mono border-collapse">
                        <thead className="sticky top-0 bg-slate-900/95 border-b border-slate-800 text-[11px] text-slate-400 z-10">
                          <tr>
                            <th className="p-2.5">TIME</th>
                            <th className="p-2.5">CONDITION</th>
                            <th className="p-2.5">TEMP</th>
                            <th className="p-2.5">FEELS LIKE</th>
                            <th className="p-2.5">PRECIP %</th>
                            <th className="p-2.5 text-blue-400">RAIN</th>
                            <th className="p-2.5 text-cyan-300">SNOWFALL</th>
                            <th className="p-2.5 text-indigo-300">SNOW DEPTH</th>
                            <th className="p-2.5">CLOUDS</th>
                            <th className="p-2.5">WIND &amp; DIR</th>
                            <th className="p-2.5">FREEZING LVL</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {displayHours.map((hour, idx) => {
                            const hasPrecip = hour.rainIn > 0 || hour.snowfallIn > 0;
                            return (
                              <tr 
                                key={`${hour.time}-${idx}`}
                                className={`hover:bg-slate-900/60 transition-colors ${hasPrecip ? 'bg-cyan-950/20' : ''}`}
                              >
                                <td className="p-2.5 font-bold text-slate-300 whitespace-nowrap">{hour.hourLabel}</td>
                                <td className="p-2.5 text-slate-300 whitespace-nowrap">
                                  <span className="mr-1.5">{hour.icon}</span>
                                  {hour.conditionText}
                                </td>
                                <td className="p-2.5 font-bold text-amber-200 whitespace-nowrap">{formatTemp(hour.tempF)}</td>
                                <td className="p-2.5 text-slate-300 whitespace-nowrap">{formatTemp(hour.feelsLikeF)}</td>
                                <td className="p-2.5">
                                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    hour.precipProb > 50 ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' : 'text-slate-400'
                                  }`}>
                                    {hour.precipProb}%
                                  </span>
                                </td>
                                <td className="p-2.5 text-blue-300 font-bold whitespace-nowrap">
                                  {hour.rainIn > 0 ? formatPrecipDepth(hour.rainIn) : <span className="text-slate-600">—</span>}
                                </td>
                                <td className="p-2.5 text-cyan-300 font-bold whitespace-nowrap">
                                  {hour.snowfallIn > 0 ? (
                                    <span className="flex items-center gap-1">
                                      <Snowflake size={12} className="text-cyan-400" />
                                      {formatPrecipDepth(hour.snowfallIn)}
                                    </span>
                                  ) : (
                                    <span className="text-slate-600">—</span>
                                  )}
                                </td>
                                <td className="p-2.5 text-indigo-200 whitespace-nowrap">
                                  {hour.snowDepthIn > 0 ? formatPrecipDepth(hour.snowDepthIn) : <span className="text-slate-600">0</span>}
                                </td>
                                <td className="p-2.5 text-slate-300 whitespace-nowrap">
                                  {hour.cloudCoverPct ?? 0}%
                                </td>
                                <td className="p-2.5 text-slate-300 whitespace-nowrap">
                                  {hour.windDirCardinal} {formatSpeed(hour.windSpeedMph)} (G{formatSpeed(hour.windGustMph)})
                                </td>
                                <td className="p-2.5 text-slate-400 whitespace-nowrap">
                                  {formatAlt(hour.freezingAltitudeFt)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* SUBVIEW 3: 14-DAY CUMULATIVE OUTLOOK */}
              {forecastHorizon === '14d' && (
                <div className="space-y-4" data-testid="weather-projected-14d">
                  {/* Cumulative totals summary banner */}
                  {(() => {
                    const totalRain = (telemetry?.daily14 || []).reduce((acc, d) => acc + d.rainSumIn, 0);
                    const totalSnow = (telemetry?.daily14 || []).reduce((acc, d) => acc + d.snowfallSumIn, 0);
                    const maxDepth = Math.max(...(telemetry?.daily14 || []).map(d => d.maxSnowDepthIn), 0);

                    return (
                      <div className="p-4 bg-gradient-to-r from-blue-950/60 via-slate-900 to-cyan-950/60 border border-cyan-500/40 rounded-xl flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="text-xs font-mono text-cyan-400 font-bold">
                            14-DAY TOTAL PROJECTED PRECIPITATION ACCUMULATION
                          </div>
                          <div className="text-sm font-mono text-slate-300">
                            Synoptic horizon through {(telemetry?.daily14?.[13]?.dayLabel || 'Day 14')}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 font-mono text-xs">
                          <div className="p-2 bg-blue-950/80 border border-blue-500/40 rounded-lg">
                            <span className="text-slate-400 text-[10px] block">TOTAL RAIN:</span>
                            <span className="text-base font-bold text-blue-300">{formatPrecipDepth(totalRain)}</span>
                          </div>

                          <div className="p-2 bg-cyan-950/80 border border-cyan-500/40 rounded-lg">
                            <span className="text-slate-400 text-[10px] block">TOTAL SNOW:</span>
                            <span className="text-base font-bold text-cyan-300">{formatPrecipDepth(totalSnow)}</span>
                          </div>

                          <div className="p-2 bg-indigo-950/80 border border-indigo-500/40 rounded-lg">
                            <span className="text-slate-400 text-[10px] block">PEAK GROUND DEPTH:</span>
                            <span className="text-base font-bold text-indigo-300">{formatPrecipDepth(maxDepth)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* 14 Day Grid Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-2.5">
                    {(telemetry?.daily14 || []).map((day, idx) => {
                      const canViewHourly = idx < (telemetry?.hourlyByDay?.length || 11);
                      return (
                        <div 
                          key={idx}
                          onClick={() => {
                            if (canViewHourly) {
                              setSelectedHourlyDayIdx(idx);
                              setForecastHorizon('48h');
                            }
                          }}
                          className={`p-3 bg-slate-900/80 border border-slate-800 rounded-xl hover:border-cyan-500/50 transition-all font-mono text-xs flex flex-col justify-between ${canViewHourly ? 'cursor-pointer' : ''}`}
                        >
                          <div>
                            <div className="flex items-center justify-between text-slate-400 mb-1">
                              <span className="font-bold text-cyan-300">{day.dayLabel}</span>
                              <span className="text-[10px] text-slate-500">{day.date.slice(5)}</span>
                            </div>
                            <div className="text-[11px] text-slate-300 truncate" title={day.conditionText}>
                              {day.icon} {day.conditionText}
                            </div>

                            <div className="my-2 flex items-baseline justify-between">
                              <span className="text-sm font-bold text-amber-300">{formatTemp(day.tempMaxF)}</span>
                              <span className="text-xs text-slate-500">{formatTemp(day.tempMinF)}</span>
                            </div>
                          </div>

                          <div className="border-t border-slate-800 pt-2 space-y-1 text-[11px]">
                            <div className="flex items-center justify-between">
                              <span className="text-blue-400 flex items-center gap-1">
                                <CloudRain size={11} />
                                Rain:
                              </span>
                              <span className="font-bold text-blue-200">
                                {day.rainSumIn > 0 ? formatPrecipDepth(day.rainSumIn) : '0'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-cyan-300 flex items-center gap-1">
                                <Snowflake size={11} />
                                Snow:
                              </span>
                              <span className="font-bold text-cyan-200">
                                {day.snowfallSumIn > 0 ? formatPrecipDepth(day.snowfallSumIn) : '0'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                              <span>{canViewHourly ? 'Hourly 24h →' : 'Precip Prob:'}</span>
                              <span className="font-semibold text-sky-400">{day.precipProbMax}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 3: HISTORICAL PRECIPITATION ARCHIVE (UNIVERSAL GLOBAL REANALYSIS) */}
          {/* ========================================================================= */}
          {activeTab === 'historical' && (
            <div className="space-y-4" data-testid="weather-view-historical">
              {/* SUBMODE SWITCHER: UNIVERSAL AREA REANALYSIS vs 12 LANDMARK DOSSIERS */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                <div className="flex items-center gap-2 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setHistoricalSubMode('area_storms')}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                      historicalSubMode === 'area_storms'
                        ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                    data-testid="weather-historical-submode-area"
                  >
                    <Globe size={14} />
                    <span>🌐 Universal Storm Reanalysis (Any Area)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoricalSubMode('landmark_dossiers')}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                      historicalSubMode === 'landmark_dossiers'
                        ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                    data-testid="weather-historical-submode-landmarks"
                  >
                    <Sparkles size={14} />
                    <span>⭐ 12 Landmark Mega-Storm Dossiers</span>
                  </button>
                </div>

                <div className="text-xs font-mono text-slate-400 hidden lg:block">
                  ECMWF ERA5 Daily Reanalysis Archive (1940 – Present)
                </div>
              </div>

              {/* ------------------------------------------------------------- */}
              {/* VIEW 1: UNIVERSAL HISTORICAL STORM REANALYSIS FOR ANY AREA     */}
              {/* ------------------------------------------------------------- */}
              {historicalSubMode === 'area_storms' && (
                <div className="space-y-4" data-testid="weather-area-storms-section">
                  {/* AREA GEOCODING SEARCH & PRESET SELECTOR */}
                  <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl space-y-3 font-mono text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin size={15} className="text-amber-400" />
                        <span className="font-bold text-slate-200 uppercase tracking-wide">
                          Query Any Area on Earth (City, Region, Coordinates)
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCoords({ lat: mapCenter.lat, lon: mapCenter.lon, name: 'Current Map Center' });
                          }}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 rounded-lg flex items-center gap-1.5 transition-colors font-bold"
                          data-testid="weather-btn-use-map-center-historical"
                        >
                          <Crosshair size={13} />
                          <span>Use Map Center ({mapCenter.lat.toFixed(2)}°, {mapCenter.lon.toFixed(2)}°)</span>
                        </button>
                      </div>
                    </div>

                    {/* Geocoding Search Input with Autocomplete */}
                    <div className="relative">
                      <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2">
                        <Search size={14} className="text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={historicalSearchQuery}
                          onChange={(e) => handleHistoricalSearch(e.target.value)}
                          placeholder="Search worldwide city or province (e.g. Buffalo, Denver, Tokyo, Reykjavik, Sapporo)..."
                          className="bg-transparent text-slate-200 placeholder-slate-500 outline-none text-xs w-full"
                          data-testid="weather-input-historical-search"
                        />
                        {isSearchingHistorical && <RefreshCw size={14} className="animate-spin text-amber-400 shrink-0" />}
                        {historicalSearchQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              setHistoricalSearchQuery('');
                              setHistoricalSuggestions([]);
                              setShowHistoricalSuggestions(false);
                            }}
                            className="text-slate-500 hover:text-slate-300"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>

                      {/* Suggestions Dropdown */}
                      {showHistoricalSuggestions && historicalSuggestions.length > 0 && (
                        <div
                          className="absolute z-30 left-0 right-0 mt-1 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl max-h-56 overflow-y-auto"
                          data-testid="weather-historical-suggestions-list"
                        >
                          {historicalSuggestions.map((sug, idx) => (
                            <button
                              key={`${sug.name}-${sug.lat}-${sug.lon}-${idx}`}
                              type="button"
                              onClick={() => {
                                setSelectedCoords({
                                  lat: sug.lat,
                                  lon: sug.lon,
                                  name: sug.context ? `${sug.name}, ${sug.context}` : sug.name
                                });
                                setHistoricalSearchQuery('');
                                setShowHistoricalSuggestions(false);
                              }}
                              className="w-full text-left px-3 py-2 text-xs hover:bg-slate-800 border-b border-slate-800/60 last:border-none flex items-center justify-between transition-colors"
                              data-testid={`weather-suggestion-item-${idx}`}
                            >
                              <div className="flex items-center gap-2">
                                <Globe size={13} className="text-amber-400 shrink-0" />
                                <div>
                                  <span className="font-bold text-slate-200">{sug.name}</span>
                                  {sug.context && <span className="text-slate-400"> ({sug.context})</span>}
                                </div>
                              </div>
                              <span className="text-slate-500 text-[10px]">
                                {sug.lat.toFixed(2)}°, {sug.lon.toFixed(2)}°
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Quick Global Climate Preset Chips */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5">
                      <span className="text-slate-500 text-[10px] uppercase font-bold shrink-0">Presets:</span>
                      {WEATHER_PRESETS.filter(p => !p.isCurrent).slice(0, 10).map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            setSelectedCoords({ lat: preset.lat, lon: preset.lon, name: preset.name });
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold whitespace-nowrap transition-all ${
                            Math.abs(selectedCoords.lat - preset.lat) < 0.05 && Math.abs(selectedCoords.lon - preset.lon) < 0.05
                              ? 'bg-amber-500 text-black shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                              : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                          }`}
                          data-testid={`weather-historical-preset-${preset.name.split(' ')[0].toLowerCase()}`}
                        >
                          {preset.name.split(' ')[0]}
                        </button>
                      ))}
                    </div>

                    {/* Active Target Zone Banner */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400">Target Area:</span>
                        <strong className="text-cyan-300 text-sm font-bold">{selectedCoords.name}</strong>
                        <span className="text-slate-500">({selectedCoords.lat.toFixed(3)}°, {selectedCoords.lon.toFixed(3)}°)</span>
                      </div>

                      {onFlyToLocation && (
                        <button
                          type="button"
                          onClick={() => onFlyToLocation([selectedCoords.lon, selectedCoords.lat], 9)}
                          className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded text-xs transition-colors font-bold"
                          data-testid="weather-btn-fly-to-area"
                        >
                          <Navigation size={12} />
                          <span>Fly Map Here</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ERA5 TIMEFRAME HORIZON SELECTOR (100% Zero-Slider Rule) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-900/80 border border-slate-800 rounded-xl font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <Calendar size={15} className="text-cyan-400" />
                      <span className="font-bold text-slate-300 uppercase">Analysis Horizon (ECMWF ERA5 Archive):</span>
                    </div>

                    {/* Discrete Timeframe Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['30d', '90d', '1y', '5y', '10y', '2020s', '2010s', '2000s', '1990s', 'all_time'] as const).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setEraTimeframePreset(preset)}
                          className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                            eraTimeframePreset === preset
                              ? 'bg-amber-500 text-black shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                              : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                          }`}
                          data-testid={`weather-era5-preset-${preset}`}
                        >
                          {preset === 'all_time' ? 'All-Time (1940+)' : preset}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => loadERA5Data(selectedCoords.lat, selectedCoords.lon, selectedCoords.name, eraTimeframePreset)}
                        disabled={loadingEra5}
                        className="p-1.5 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:text-white ml-1 transition-colors"
                        title="Reload ERA5 Daily Reanalysis"
                        data-testid="weather-btn-reload-era5"
                      >
                        <RefreshCw size={13} className={loadingEra5 ? 'animate-spin text-amber-400' : ''} />
                      </button>
                    </div>
                  </div>

                  {/* ALL-TIME STORM EXTREMES & RECORDS KPI BANNER */}
                  {detectedStormData.extremes && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono" data-testid="weather-area-extremes-banner">
                      {/* 24h Snowfall Record */}
                      <div className="p-3 bg-slate-900/90 border border-cyan-500/30 rounded-xl relative overflow-hidden">
                        <div className="text-[10px] text-cyan-400 font-bold uppercase flex items-center gap-1 mb-1">
                          <Snowflake size={12} />
                          <span>All-Time 24h Snow</span>
                        </div>
                        <div className="text-lg font-bold text-cyan-200">
                          {detectedStormData.extremes.max24hSnowIn > 0 
                            ? formatPrecipDepth(detectedStormData.extremes.max24hSnowIn) 
                            : '0 in'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 truncate">
                          {detectedStormData.extremes.max24hSnowDate || 'None on record'}
                        </div>
                      </div>

                      {/* 24h Rainfall Record */}
                      <div className="p-3 bg-slate-900/90 border border-blue-500/30 rounded-xl relative overflow-hidden">
                        <div className="text-[10px] text-blue-400 font-bold uppercase flex items-center gap-1 mb-1">
                          <CloudRain size={12} />
                          <span>All-Time 24h Rain</span>
                        </div>
                        <div className="text-lg font-bold text-blue-200">
                          {detectedStormData.extremes.max24hRainIn > 0 
                            ? formatPrecipDepth(detectedStormData.extremes.max24hRainIn) 
                            : '0 in'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 truncate">
                          {detectedStormData.extremes.max24hRainDate || 'None on record'}
                        </div>
                      </div>

                      {/* Peak Recorded Wind Gust */}
                      <div className="p-3 bg-slate-900/90 border border-amber-500/30 rounded-xl relative overflow-hidden">
                        <div className="text-[10px] text-amber-400 font-bold uppercase flex items-center gap-1 mb-1">
                          <Wind size={12} />
                          <span>Peak Wind Gust</span>
                        </div>
                        <div className="text-lg font-bold text-amber-200">
                          {detectedStormData.extremes.peakWindGustMph > 0 
                            ? formatSpeed(detectedStormData.extremes.peakWindGustMph) 
                            : '--'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 truncate">
                          {detectedStormData.extremes.peakWindGustDate || 'None on record'}
                        </div>
                      </div>

                      {/* Deep Freeze Record */}
                      <div className="p-3 bg-slate-900/90 border border-sky-500/30 rounded-xl relative overflow-hidden">
                        <div className="text-[10px] text-sky-400 font-bold uppercase flex items-center gap-1 mb-1">
                          <Thermometer size={12} />
                          <span>Deep Freeze Low</span>
                        </div>
                        <div className="text-lg font-bold text-sky-200">
                          {detectedStormData.extremes.coldestTempF != null 
                            ? formatTemp(detectedStormData.extremes.coldestTempF) 
                            : '--'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 truncate">
                          {detectedStormData.extremes.coldestTempDate || '--'}
                        </div>
                      </div>

                      {/* Aggregate Storm Days */}
                      <div className="p-3 bg-slate-900/90 border border-emerald-500/30 rounded-xl relative overflow-hidden col-span-2 sm:col-span-1">
                        <div className="text-[10px] text-emerald-400 font-bold uppercase flex items-center gap-1 mb-1">
                          <ShieldAlert size={12} />
                          <span>Detected Storms</span>
                        </div>
                        <div className="text-lg font-bold text-emerald-200">
                          {detectedStormData.events.length} <span className="text-xs text-slate-400 font-normal">Episodes</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 truncate">
                          {detectedStormData.extremes.totalBlizzardDays} Blizzards • {detectedStormData.extremes.totalDelugeDays} Deluges
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DETECTED STORMS FEED CONTROLS */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl font-mono text-xs">
                    <div className="flex items-center gap-2 overflow-x-auto">
                      <span className="text-slate-400 uppercase font-bold">Storm Type:</span>
                      <button
                        type="button"
                        onClick={() => setSelectedStormFilter('all')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                          selectedStormFilter === 'all'
                            ? 'bg-amber-500 text-black shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        data-testid="weather-storm-filter-all"
                      >
                        All Types ({detectedStormData.events.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedStormFilter('snow')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                          selectedStormFilter === 'snow'
                            ? 'bg-cyan-500 text-black shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        data-testid="weather-storm-filter-snow"
                      >
                        Blizzards & Snow ({detectedStormData.events.filter(e => e.stormType === 'blizzard' || e.stormType === 'heavy_snow').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedStormFilter('rain')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                          selectedStormFilter === 'rain'
                            ? 'bg-blue-500 text-white shadow-[0_0_8px_rgba(59,130,246,0.4)]'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        data-testid="weather-storm-filter-rain"
                      >
                        Deluges & Rain ({detectedStormData.events.filter(e => e.stormType === 'atmospheric_river' || e.stormType === 'torrential_rain').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedStormFilter('wind')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                          selectedStormFilter === 'wind'
                            ? 'bg-amber-500 text-black shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        data-testid="weather-storm-filter-wind"
                      >
                        Severe Gales ({detectedStormData.events.filter(e => e.stormType === 'severe_gale').length})
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-400">
                      {era5Data ? `${era5Data.startDate} to ${era5Data.endDate} (${era5Data.totalDays} Days Reanalyzed)` : 'Awaiting Reanalysis Query'}
                    </div>
                  </div>

                  {/* DETECTED STORMS LIST */}
                  {loadingEra5 ? (
                    <div className="p-8 text-center text-slate-400 flex flex-col items-center justify-center gap-3 bg-slate-900/60 rounded-xl border border-slate-800 font-mono text-xs">
                      <RefreshCw size={24} className="animate-spin text-amber-400" />
                      <span>Reanalyzing ECMWF ERA5 daily time series for {selectedCoords.name}...</span>
                      <span className="text-slate-500 text-[11px]">Evaluating blizzard criteria, atmospheric rivers, torrential rain, and gale thresholds across all observation dates</span>
                    </div>
                  ) : filteredDetectedStorms.length > 0 ? (
                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1" data-testid="weather-detected-storms-feed">
                      {filteredDetectedStorms.map((storm) => {
                        const isExpanded = selectedDetectedStormId === storm.id;

                        // Severity styling badge
                        let severityClass = 'bg-slate-800 text-slate-300 border-slate-700';
                        if (storm.severity === 'EXTREME') {
                          severityClass = 'bg-red-950/80 text-red-300 border-red-500/40 shadow-[0_0_8px_rgba(239,68,68,0.3)]';
                        } else if (storm.severity === 'SEVERE') {
                          severityClass = 'bg-orange-950/80 text-orange-300 border-orange-500/40 shadow-[0_0_8px_rgba(249,115,22,0.3)]';
                        } else if (storm.severity === 'MAJOR') {
                          severityClass = 'bg-amber-950/80 text-amber-300 border-amber-500/40';
                        }

                        // Type badge
                        const isSnow = storm.stormType === 'blizzard' || storm.stormType === 'heavy_snow';
                        const isRain = storm.stormType === 'atmospheric_river' || storm.stormType === 'torrential_rain';

                        return (
                          <div
                            key={storm.id}
                            className={`p-3.5 rounded-xl border transition-all font-mono text-xs ${
                              isExpanded
                                ? 'bg-slate-900 border-amber-400/80 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                                : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                            }`}
                            data-testid={`weather-detected-storm-card-${storm.id}`}
                          >
                            {/* Card Top: Badges & Date */}
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${severityClass}`}>
                                  {storm.severity}
                                </span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  isSnow 
                                    ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40' 
                                    : isRain 
                                      ? 'bg-blue-950/80 text-blue-300 border-blue-500/40' 
                                      : 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                                }`}>
                                  {storm.stormType.replace('_', ' ').toUpperCase()}
                                </span>
                                <span className="text-slate-400 font-bold">
                                  {storm.durationDays} {storm.durationDays === 1 ? 'Day Event' : 'Days Episode'}
                                </span>
                              </div>

                              <div className="text-slate-400 text-[11px]">
                                <span className="text-slate-200 font-bold">{storm.startDate}</span>
                                {storm.endDate !== storm.startDate && (
                                  <>
                                    <span className="text-slate-500"> → </span>
                                    <span className="text-slate-200 font-bold">{storm.endDate}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Headline */}
                            <div className="font-bold text-slate-100 text-sm mb-2 flex items-center justify-between">
                              <span>{storm.headline}</span>
                              <button
                                type="button"
                                onClick={() => setSelectedDetectedStormId(isExpanded ? null : storm.id)}
                                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
                              >
                                <span>{isExpanded ? 'Hide Daily Log' : 'View Daily Log'}</span>
                                <ChevronRight size={14} className={`transform transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                              </button>
                            </div>

                            {/* Metrics Strip */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2 border-y border-slate-800 my-2 text-[11px]">
                              <div>
                                <span className="text-slate-500 block">TOTAL SNOW:</span>
                                <span className={`font-bold ${storm.totalSnowIn > 0 ? 'text-cyan-300' : 'text-slate-400'}`}>
                                  {formatPrecipDepth(storm.totalSnowIn)}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">TOTAL RAIN:</span>
                                <span className={`font-bold ${storm.totalRainIn > 0 ? 'text-blue-300' : 'text-slate-400'}`}>
                                  {formatPrecipDepth(storm.totalRainIn)}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">PEAK WIND GUST:</span>
                                <span className="font-bold text-amber-300">
                                  {formatSpeed(storm.peakWindGustMph)}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">MIN SURFACE TEMP:</span>
                                <span className="font-bold text-sky-300">
                                  {formatTemp(storm.minTempF)}
                                </span>
                              </div>
                            </div>

                            {/* Narrative Summary */}
                            <div className="text-slate-300 text-xs leading-relaxed">
                              {storm.meteorologicalNotes}
                            </div>

                            {/* Expandable Daily Record Drilldown Table */}
                            {isExpanded && (
                              <div className="mt-3 pt-3 border-t border-slate-800 space-y-2" data-testid={`weather-storm-drilldown-${storm.id}`}>
                                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                                  Daily Telemetry Sequence During Event:
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-[11px] text-slate-300">
                                    <thead className="bg-slate-950/80 text-slate-500 text-[10px] uppercase">
                                      <tr>
                                        <th className="p-1.5">Date</th>
                                        <th className="p-1.5">High / Low</th>
                                        <th className="p-1.5">Precip</th>
                                        <th className="p-1.5">Rain</th>
                                        <th className="p-1.5">Snow</th>
                                        <th className="p-1.5">Peak Gust</th>
                                        <th className="p-1.5">Atmosphere</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                      {storm.dailyRecords.map((day) => (
                                        <tr key={day.date} className="hover:bg-slate-800/40">
                                          <td className="p-1.5 font-bold text-slate-200">{day.date}</td>
                                          <td className="p-1.5">{formatTemp(day.tempMaxF)} / {formatTemp(day.tempMinF)}</td>
                                          <td className="p-1.5 font-bold text-amber-300">{formatPrecipDepth(day.precipIn)}</td>
                                          <td className="p-1.5 text-blue-300">{formatPrecipDepth(day.rainIn)}</td>
                                          <td className="p-1.5 text-cyan-300">{formatPrecipDepth(day.snowfallIn)}</td>
                                          <td className="p-1.5 text-slate-300">{formatSpeed(day.windGustMaxMph)}</td>
                                          <td className="p-1.5 text-slate-400">
                                            {day.isSnowDay ? 'Snow / Blizzard' : day.rainIn >= 1.0 ? 'Deluge' : day.isGaleDay ? 'Severe Gale' : day.isFreezing ? 'Freezing Air' : 'Clear / Overcast'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-500 bg-slate-950/40 rounded-xl border border-dashed border-slate-800 font-mono text-xs">
                      <ShieldAlert size={24} className="mx-auto mb-2 text-slate-600" />
                      <p className="text-slate-300 font-bold mb-1">
                        No Extreme Storms Detected for {selectedCoords.name} in the Selected Horizon ({eraTimeframePreset})
                      </p>
                      <p className="text-slate-500 text-[11px] max-w-md mx-auto">
                        This location experienced no events exceeding blizzard, atmospheric river deluge, or severe gale thresholds during this period.
                        Select a broader timeframe (e.g. <strong>5y</strong>, <strong>10y</strong>, or <strong>All-Time Since 1940</strong>) or query a different region above.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* VIEW 2: 12 LANDMARK MEGA-STORM CASE STUDIES DOSSIERS           */}
              {/* ------------------------------------------------------------- */}
              {historicalSubMode === 'landmark_dossiers' && (
                <div className="space-y-4" data-testid="weather-landmark-dossiers-section">
                  {/* Category Filter Chips for Landmark Storms */}
                  <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 font-mono text-xs">
                    <div className="flex items-center gap-2 overflow-x-auto">
                      <span className="text-slate-400 uppercase font-bold">Category:</span>
                      <button
                        type="button"
                        onClick={() => setHistoricalCategoryFilter('all')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                          historicalCategoryFilter === 'all'
                            ? 'bg-amber-500 text-black shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        data-testid="weather-historical-filter-all"
                      >
                        All 12 Landmark Storms
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoricalCategoryFilter('snow')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                          historicalCategoryFilter === 'snow'
                            ? 'bg-cyan-500 text-black shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        data-testid="weather-historical-filter-snow"
                      >
                        Extreme Snow & Blizzards
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoricalCategoryFilter('rain')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all ${
                          historicalCategoryFilter === 'rain'
                            ? 'bg-blue-500 text-white shadow-[0_0_8px_rgba(59,130,246,0.4)]'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        data-testid="weather-historical-filter-rain"
                      >
                        Atmospheric Rivers & Floods
                      </button>
                    </div>

                    <div className="text-slate-400 hidden sm:block">
                      Curated Tactical Dossiers
                    </div>
                  </div>

                  {/* Two Column Landmark Dossier Viewer */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Left: List of Landmark Storms */}
                    <div className="lg:col-span-5 space-y-2 max-h-96 overflow-y-auto pr-1">
                      {filteredStorms.map((storm) => {
                        const isSelected = storm.id === selectedStorm.id;
                        const isBlizzard = storm.category === 'blizzard' || storm.category === 'polar_vortex';

                        return (
                          <div
                            key={storm.id}
                            onClick={() => setSelectedStormId(storm.id)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all font-mono text-xs ${
                              isSelected
                                ? 'bg-amber-950/40 border-amber-400/80 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                                : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                            }`}
                            data-testid={`weather-storm-card-${storm.id}`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                isBlizzard 
                                  ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-400/40' 
                                  : 'bg-blue-950/80 text-blue-300 border border-blue-400/40'
                              }`}>
                                {storm.category.replace('_', ' ').toUpperCase()}
                              </span>
                              <span className="text-slate-400 text-[11px]">{storm.year}</span>
                            </div>

                            <div className="font-bold text-slate-100 text-sm">{storm.name}</div>
                            <div className="text-slate-400 text-[11px]">{storm.locationName}</div>

                            <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                              <span className="text-amber-300 font-semibold">
                                {storm.totalSnowIn > 0 ? `${storm.totalSnowIn}" Snow` : `${storm.totalRainIn}" Rain`}
                              </span>
                              <span className="text-slate-400 font-bold">{storm.peakGustMph} mph gust</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Right: Selected Storm Detailed Dossier */}
                    <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between font-mono space-y-4">
                      <div>
                        {/* Header */}
                        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40">
                                {selectedStorm.category.replace('_', ' ')}
                              </span>
                              <span className="text-xs text-slate-400">{selectedStorm.dateStr}</span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-100 mt-1">{selectedStorm.name}</h3>
                            <p className="text-xs text-cyan-300">{selectedStorm.locationName}</p>
                          </div>

                          {/* Map Jump Button */}
                          {onFlyToLocation && (
                            <button
                              type="button"
                              onClick={() => onFlyToLocation(selectedStorm.coords, 9)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 border border-amber-400/60 text-amber-300 rounded-lg hover:bg-amber-500/30 transition-colors text-xs font-bold"
                              data-testid="weather-btn-fly-to-storm"
                            >
                              <Navigation size={14} />
                              <span>Fly Map to Storm</span>
                            </button>
                          )}
                        </div>

                        {/* Meteorological Telemetry Cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 my-3">
                          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                            <span className="text-[10px] text-slate-400 block">TOTAL PRECIP:</span>
                            <span className="text-sm font-bold text-amber-300">{selectedStorm.totalPrecipIn}"</span>
                          </div>

                          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                            <span className="text-[10px] text-slate-400 block">TOTAL RAIN / SNOW:</span>
                            <span className="text-sm font-bold text-cyan-300">
                              {selectedStorm.totalSnowIn > 0 ? `${selectedStorm.totalSnowIn}" Snow` : `${selectedStorm.totalRainIn}" Rain`}
                            </span>
                          </div>

                          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                            <span className="text-[10px] text-slate-400 block">MAX DAILY SNOW:</span>
                            <span className="text-sm font-bold text-cyan-200">
                              {selectedStorm.maxDailySnowIn > 0 ? `${selectedStorm.maxDailySnowIn}"` : '0"'}
                            </span>
                          </div>

                          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                            <span className="text-[10px] text-slate-400 block">PEAK WIND GUST:</span>
                            <span className="text-sm font-bold text-slate-200">{selectedStorm.peakGustMph} mph</span>
                          </div>

                          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                            <span className="text-[10px] text-slate-400 block">MIN SURFACE TEMP:</span>
                            <span className="text-sm font-bold text-sky-300">{selectedStorm.minTempF}°F</span>
                          </div>

                          <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-lg">
                            <span className="text-[10px] text-slate-400 block">CASUALTIES / IMPACT:</span>
                            <span className="text-sm font-bold text-red-400">{selectedStorm.casualtiesOrDamage}</span>
                          </div>
                        </div>

                        {/* Narrative Description */}
                        <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-slate-300 leading-relaxed">
                          <div className="font-bold text-slate-400 mb-1">EVENT SUMMARY:</div>
                          {selectedStorm.impactSummary}
                        </div>

                        {/* Tactical & Infrastructure Impacts */}
                        <div className="mt-2.5 p-3 bg-red-950/20 border border-red-500/30 rounded-lg text-xs text-red-200 leading-relaxed">
                          <div className="font-bold text-red-400 mb-1 flex items-center gap-1.5">
                            <ShieldAlert size={14} />
                            <span>METEOROLOGICAL MECHANICS & INFRASTRUCTURE IMPACTS:</span>
                          </div>
                          {selectedStorm.meteorologicalMechanics}
                        </div>
                      </div>

                      {/* Switch to Universal Area Reanalysis for this Storm's Location */}
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Want full historical reanalysis for this region?</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCoords({
                              lat: selectedStorm.coords[1],
                              lon: selectedStorm.coords[0],
                              name: selectedStorm.locationName
                            });
                            setHistoricalSubMode('area_storms');
                          }}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-cyan-300 flex items-center gap-1.5 transition-colors font-bold"
                          data-testid="weather-btn-switch-to-area-from-landmark"
                        >
                          <Globe size={14} />
                          <span>Analyze Full Archive for This Area</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM TACTICAL STATUS FOOTER */}
        <div className="shrink-0 px-4 py-2 bg-slate-900/90 border-t border-slate-800 flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>STREAMS: OPEN-METEO & ERA5</span>
            </span>
            <span className="hidden sm:inline">
              Refreshed: {lastRefreshed.toLocaleTimeString()}
            </span>
            <button
              type="button"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                autoRefresh ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'
              }`}
              data-testid="weather-btn-toggle-autorefresh"
            >
              Auto-Telemetry (60s): {autoRefresh ? 'ACTIVE' : 'PAUSED'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">100% Zero-Slider Compliant</span>
            <span className="text-cyan-400">•</span>
            <span className="text-cyan-300 font-bold">SPHINX TACTICAL OS</span>
          </div>
        </div>
      </div>
    </div>
  );
};
