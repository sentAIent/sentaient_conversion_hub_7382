"use client";
import React, { useState, useEffect, useRef } from 'react';
import { 
  Cloud, 
  Wind, 
  Gauge, 
  Sun, 
  Eye, 
  Droplets, 
  Compass, 
  X, 
  CloudRain, 
  Snowflake,
  ArrowUp, 
  Radio, 
  Layers, 
  Maximize2, 
  Minimize2,
  Activity,
  MapPin,
  Navigation,
  Clock,
  Calendar,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { hpaToInHg } from '../lib/weatherPressureEngine';
import { RadarLoopController, RadarFrameInfo, RadarDatasetMode } from './RadarLoopController';
import {
  fetchUnifiedWeatherTelemetry,
  UnifiedWeatherTelemetry,
  DailyHourlyBucket,
} from '../lib/intelligence/weatherSentinelEngine';
import {
  fetchAirQualityTelemetry,
  getDailyAirQualityLog,
  recordDailyAirQualitySnapshot,
  classifyUsAqi,
  AirQualityTelemetry,
  DailyAirQualityLogEntry,
} from '../lib/intelligence/airQualityEngine';
import {
  fetchSolarRadiationTelemetry,
  fetchSolarClimatology,
  findNearestSolarObservatories,
  estimateSolarPvYield,
  getDailySrmLog,
  recordDailySrmSnapshot,
  classifyAod,
  assessContrailPersistence,
  OFFICIAL_SRM_PORTALS,
  SolarRadiationTelemetry,
  SolarClimatologySummary,
  DailySrmLogEntry,
} from '../lib/intelligence/solarRadiationEngine';
import {
  fetchNearestNwsWeatherStations,
  fetchNwsStationBarometricTrend,
  SurfaceWeatherStationObservation,
  StationBarometricTrend,
} from '../lib/intelligence/stationTelemetryEngine';
import {
  fetchGroundAirMonitors,
  GroundAirMonitorsResult,
} from '../lib/intelligence/environmentalTelemetryEngine';

export interface AppleWeatherMetrics {
  tempC: number;
  humidity: number;
  windSpeedKnots: number;
  windGustKnots: number;
  windDirectionDeg: number;
  pressureHpa: number;
  cloudCoverPct?: number;
  uvIndex?: number;
  visibilityMeters?: number;
  dewPointC?: number;
  precipitationMm?: number;
  conditionText?: string;
  locationName?: string;
  latitude?: number;
  longitude?: number;
}

interface AppleWeatherHudProps {
  metrics: AppleWeatherMetrics;
  currentCenter?: { lat: number; lon: number };
  onClose: () => void;
  onToggleLayer?: (layerId: string) => void;
  initialViewMode?: 'live' | 'hourly' | 'air_quality' | 'srm_radiation';
  activeLayers?: {
    weather_radar?: boolean;
    weather_clouds?: boolean;
    weather_pressure?: boolean;
    atmospheric_radar?: boolean;
  };
  onRadarFrameChange?: (frame: RadarFrameInfo, mode: RadarDatasetMode) => void;
}

export const AppleWeatherHud: React.FC<AppleWeatherHudProps> = ({
  metrics,
  currentCenter,
  onClose,
  onToggleLayer,
  initialViewMode = 'live',
  activeLayers = {},
  onRadarFrameChange
}) => {
  const [unitSystem, setUnitSystem] = useState<'imperial' | 'metric'>('imperial');
  const [isExpanded, setIsExpanded] = useState(true);
  const [showRadarLoop, setShowRadarLoop] = useState(false);
  const [viewMode, setViewMode] = useState<'live' | 'hourly' | 'air_quality' | 'srm_radiation'>(initialViewMode);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [forecastTelemetry, setForecastTelemetry] = useState<UnifiedWeatherTelemetry | null>(null);
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [airQuality, setAirQuality] = useState<AirQualityTelemetry | null>(null);
  const [loadingAq, setLoadingAq] = useState(false);
  const [dailyAqLog, setDailyAqLog] = useState<DailyAirQualityLogEntry[]>([]);
  const [srmData, setSrmData] = useState<SolarRadiationTelemetry | null>(null);
  const [climatology, setClimatology] = useState<SolarClimatologySummary | null>(null);
  const [pvArrayWatts, setPvArrayWatts] = useState<number>(400);
  const [loadingSrm, setLoadingSrm] = useState(false);
  const [dailySrmLog, setDailySrmLog] = useState<DailySrmLogEntry[]>([]);
  const [nearestStation, setNearestStation] = useState<SurfaceWeatherStationObservation | null>(null);
  const [stationBaroTrend, setStationBaroTrend] = useState<StationBarometricTrend | null>(null);
  const [stationNote, setStationNote] = useState<string | null>(null);
  const [loadingStation, setLoadingStation] = useState(false);
  const [groundAir, setGroundAir] = useState<GroundAirMonitorsResult | null>(null);
  const [loadingGroundAir, setLoadingGroundAir] = useState(false);
  const lastFetchedCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const lastAqCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const lastSrmCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const lastStationCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const lastGroundAirCoordsRef = useRef<{ lat: number; lon: number } | null>(null);

  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode]);

  useEffect(() => {
    setDailyAqLog(getDailyAirQualityLog());
    setDailySrmLog(getDailySrmLog());
  }, []);

  const targetLat = metrics.latitude ?? currentCenter?.lat ?? 33.6189;
  const targetLon = metrics.longitude ?? currentCenter?.lon ?? -117.9289;

  useEffect(() => {
    let active = true;
    const prev = lastFetchedCoordsRef.current;
    if (
      prev &&
      forecastTelemetry &&
      Math.abs(prev.lat - targetLat) < 0.05 &&
      Math.abs(prev.lon - targetLon) < 0.05
    ) {
      return;
    }
    setLoadingForecast(true);
    fetchUnifiedWeatherTelemetry(targetLat, targetLon, metrics.locationName || 'Local Viewport')
      .then((res) => {
        if (!active) return;
        lastFetchedCoordsRef.current = { lat: targetLat, lon: targetLon };
        setForecastTelemetry(res);
        setSelectedDayIdx(0);
      })
      .finally(() => {
        if (active) setLoadingForecast(false);
      });
    return () => {
      active = false;
    };
  }, [targetLat, targetLon, metrics.locationName]);

  const loadAirQuality = (force = false) => {
    setLoadingAq(true);
    fetchAirQualityTelemetry(targetLat, targetLon, metrics.locationName || 'Local Viewport', force)
      .then((res) => {
        if (!res) return;
        lastAqCoordsRef.current = { lat: targetLat, lon: targetLon };
        setAirQuality(res);
        setDailyAqLog(getDailyAirQualityLog());
      })
      .finally(() => setLoadingAq(false));
  };

  useEffect(() => {
    const prev = lastAqCoordsRef.current;
    if (
      prev &&
      airQuality &&
      Math.abs(prev.lat - targetLat) < 0.05 &&
      Math.abs(prev.lon - targetLon) < 0.05
    ) {
      return;
    }
    loadAirQuality(false);
  }, [targetLat, targetLon, metrics.locationName]);

  const loadSrmData = (force = false) => {
    setLoadingSrm(true);
    fetchSolarRadiationTelemetry(targetLat, targetLon, metrics.locationName || 'Local Viewport', force)
      .then((res) => {
        if (!res) return;
        lastSrmCoordsRef.current = { lat: targetLat, lon: targetLon };
        setSrmData(res);
        setDailySrmLog(getDailySrmLog());
        const todayKwh = res.dailyForecast[0]?.dailyInsolationKwhM2 ?? null;
        fetchSolarClimatology(targetLat, targetLon, todayKwh, force)
          .then((clim) => {
            if (clim) setClimatology(clim);
          })
          .catch(() => {});
      })
      .finally(() => setLoadingSrm(false));
  };

  useEffect(() => {
    if (viewMode !== 'srm_radiation') return;
    const prev = lastSrmCoordsRef.current;
    if (
      prev &&
      srmData &&
      Math.abs(prev.lat - targetLat) < 0.05 &&
      Math.abs(prev.lon - targetLon) < 0.05
    ) {
      return;
    }
    loadSrmData(false);
  }, [viewMode, targetLat, targetLon, metrics.locationName]);

  const loadNearestStation = (force = false) => {
    setLoadingStation(true);
    fetchNearestNwsWeatherStations(targetLat, targetLon, force)
      .then((res) => {
        lastStationCoordsRef.current = { lat: targetLat, lon: targetLon };
        const primary = res.stations[0] || null;
        setNearestStation(primary);
        setStationNote(res.note || null);
        if (primary) {
          fetchNwsStationBarometricTrend(primary.stationId, force)
            .then((trend) => setStationBaroTrend(trend))
            .catch(() => setStationBaroTrend(null));
        } else {
          setStationBaroTrend(null);
        }
      })
      .finally(() => setLoadingStation(false));
  };

  useEffect(() => {
    const prev = lastStationCoordsRef.current;
    if (
      prev &&
      nearestStation &&
      Math.abs(prev.lat - targetLat) < 0.05 &&
      Math.abs(prev.lon - targetLon) < 0.05
    ) {
      return;
    }
    loadNearestStation(false);
  }, [targetLat, targetLon]);

  const loadGroundAir = (force = false) => {
    setLoadingGroundAir(true);
    fetchGroundAirMonitors(targetLat, targetLon, 60, force)
      .then((res) => {
        lastGroundAirCoordsRef.current = { lat: targetLat, lon: targetLon };
        setGroundAir(res);
      })
      .finally(() => setLoadingGroundAir(false));
  };

  useEffect(() => {
    if (viewMode !== 'air_quality') return;
    const prev = lastGroundAirCoordsRef.current;
    if (
      prev &&
      groundAir &&
      Math.abs(prev.lat - targetLat) < 0.05 &&
      Math.abs(prev.lon - targetLon) < 0.05
    ) {
      return;
    }
    loadGroundAir(false);
  }, [viewMode, targetLat, targetLon]);

  // Conversions
  const tempF = Math.round(((metrics.tempC * 9) / 5 + 32) * 10) / 10;
  const tempDisplay = unitSystem === 'imperial' ? `${Math.round(tempF)}°` : `${Math.round(metrics.tempC)}°`;

  const dewPointC = metrics.dewPointC ?? (metrics.tempC - (100 - metrics.humidity) / 5);
  const dewPointF = Math.round(((dewPointC * 9) / 5 + 32) * 10) / 10;
  const dewPointDisplay = unitSystem === 'imperial' ? `${Math.round(dewPointF)}°` : `${Math.round(dewPointC)}°`;

  // Pressure
  const pressureHpa = Math.round(metrics.pressureHpa * 10) / 10;
  const pressureInHg = hpaToInHg(pressureHpa);
  const pressureTrend = pressureHpa > 1018 ? 'rising' : pressureHpa < 1008 ? 'falling' : 'steady';

  // Cloud cover
  const cloudCover = Math.min(100, Math.max(0, metrics.cloudCoverPct ?? 35));
  const cloudDesc = cloudCover < 15 ? 'Clear Sky' : cloudCover < 45 ? 'Partly Cloudy' : cloudCover < 75 ? 'Mostly Cloudy' : 'Overcast';

  // Wind
  const windKts = metrics.windSpeedKnots;
  const gustKts = metrics.windGustKnots || windKts * 1.35;
  const windSpeedDisplay = unitSystem === 'imperial' 
    ? `${(windKts * 1.15078).toFixed(1)} mph` 
    : `${(windKts * 1.852).toFixed(1)} km/h`;
  const gustDisplay = unitSystem === 'imperial'
    ? `${(gustKts * 1.15078).toFixed(1)} mph`
    : `${(gustKts * 1.852).toFixed(1)} km/h`;

  // UV Index
  const uv = Math.max(0, Math.min(12, metrics.uvIndex ?? 4));
  const uvCategory = uv <= 2 ? 'Low' : uv <= 5 ? 'Moderate' : uv <= 7 ? 'High' : uv <= 10 ? 'Very High' : 'Extreme';
  const uvColor = uv <= 2 ? 'text-emerald-400' : uv <= 5 ? 'text-yellow-400' : uv <= 7 ? 'text-orange-400' : 'text-purple-400';

  // Visibility
  const visM = metrics.visibilityMeters ?? 16000;
  const visMiles = Math.round((visM / 1609.34) * 10) / 10;
  const visKm = Math.round((visM / 1000) * 10) / 10;
  const visibilityDisplay = unitSystem === 'imperial' ? `${visMiles} mi` : `${visKm} km`;
  const visibilityDesc = visMiles >= 9 ? 'Perfect Clarity' : visMiles >= 5 ? 'Good Clarity' : 'Haze / Reduced';

  // Feels Like
  // Wind Chill for cold, Heat Index for warm
  let feelsLikeC = metrics.tempC;
  if (metrics.tempC <= 10 && windKts > 3) {
    feelsLikeC = 13.12 + 0.6215 * metrics.tempC - 11.37 * Math.pow(windKts * 1.852, 0.16) + 0.3965 * metrics.tempC * Math.pow(windKts * 1.852, 0.16);
  } else if (metrics.tempC >= 25 && metrics.humidity > 40) {
    feelsLikeC = metrics.tempC + 0.33 * (metrics.humidity / 100 * 6.105 * Math.exp(17.27 * metrics.tempC / (237.7 + metrics.tempC))) - 0.7 * (windKts * 0.514) - 4.0;
  }
  const feelsLikeF = Math.round(((feelsLikeC * 9) / 5 + 32) * 10) / 10;
  const feelsLikeDisplay = unitSystem === 'imperial' ? `${Math.round(feelsLikeF)}°` : `${Math.round(feelsLikeC)}°`;

  const cardinalDirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const dirIdx = Math.round(metrics.windDirectionDeg / 22.5) % 16;
  const windCardinal = cardinalDirs[dirIdx];

  return (
    <div 
      data-testid="apple-weather-hud"
      className="bg-[#040914]/94 border border-white/15 rounded-2xl p-3.5 sm:p-4 text-white font-sans backdrop-blur-2xl shadow-[0_14px_45px_rgba(0,0,0,0.85)] w-full max-w-[min(430px,calc(100vw-24px))] max-h-[calc(100vh-100px)] overflow-y-auto overflow-x-hidden flex flex-col gap-3 transition-all duration-300 pointer-events-auto"
    >
      {/* Header Bar */}
      <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="flex items-start gap-2 min-w-0">
          <div className="p-1.5 rounded-xl bg-gradient-to-br from-sky-500/20 to-blue-600/30 border border-sky-400/40 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.3)] shrink-0 mt-0.5">
            <Gauge size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold tracking-tight text-white flex items-center gap-1.5 flex-wrap leading-snug">
              <span className="flex items-center gap-1 text-sky-200 whitespace-normal break-words">
                <MapPin size={13} className="text-sky-400 shrink-0" />
                <span>{metrics.locationName || 'Live Weather & Barometer'}</span>
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-sky-950/80 border border-sky-500/50 text-sky-300 font-semibold uppercase shrink-0">
                {metrics.latitude !== undefined && metrics.longitude !== undefined ? `${metrics.latitude.toFixed(2)}°, ${metrics.longitude.toFixed(2)}°` : 'SYNCED'}
              </span>
            </h3>
            <p className="text-[10px] text-gray-400 font-mono mt-0.5">
              Station Telemetry &amp; Barometer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Unit Toggle Buttons (NO SLIDERS) */}
          <div className="flex items-center bg-white/10 rounded-lg p-0.5 border border-white/10 text-[10px] font-mono font-bold">
            <button
              type="button"
              onClick={() => setUnitSystem('imperial')}
              className={`px-1.5 py-0.5 rounded transition-all ${unitSystem === 'imperial' ? 'bg-sky-500 text-black font-extrabold shadow' : 'text-gray-300 hover:text-white'}`}
            >
              °F / inHg
            </button>
            <button
              type="button"
              onClick={() => setUnitSystem('metric')}
              className={`px-1.5 py-0.5 rounded transition-all ${unitSystem === 'metric' ? 'bg-sky-500 text-black font-extrabold shadow' : 'text-gray-300 hover:text-white'}`}
            >
              °C / hPa
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            title={isExpanded ? 'Collapse Telemetry' : 'Expand Telemetry'}
          >
            {isExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            title="Close Weather HUD"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Main Temperature Banner & Wrapped Overlay Buttons */}
      <div className="flex items-start justify-between gap-2 px-1">
        <div className="flex flex-col shrink-0">
          <div className="text-3xl sm:text-4xl font-extralight tracking-tight text-white leading-none">
            {tempDisplay}
          </div>
          <div className="text-xs text-sky-200 font-medium mt-1">
            {metrics.conditionText || cloudDesc}
          </div>
          <div className="text-[11px] text-gray-400 mt-0.5">
            Feels like <strong className="text-white font-semibold">{feelsLikeDisplay}</strong>
          </div>
        </div>

        {/* Quick Map Overlay Layer Toggles — neatly wraps onto 2 rows with zero horizontal scroll */}
        {onToggleLayer && (
          <div className="flex flex-wrap justify-end gap-1.5 max-w-[235px] font-mono text-[9px]">
            <button
              type="button"
              onClick={() => onToggleLayer('weather_clouds')}
              className={`px-2 py-1 rounded border transition-all flex items-center gap-1 font-bold whitespace-nowrap ${
                activeLayers.weather_clouds 
                  ? 'bg-sky-950 border-sky-400 text-sky-200 shadow-[0_0_8px_rgba(56,189,248,0.4)]' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
              }`}
              title="Toggle Live Cloud Satellite Overlay"
            >
              <Cloud size={10} />
              <span>CLOUDS</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLayer('weather_pressure')}
              className={`px-2 py-1 rounded border transition-all flex items-center gap-1 font-bold whitespace-nowrap ${
                activeLayers.weather_pressure 
                  ? 'bg-cyan-950 border-cyan-400 text-cyan-200 shadow-[0_0_8px_rgba(6,182,212,0.4)]' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
              }`}
              title="Toggle Surface Pressure & Isobars"
            >
              <Gauge size={10} />
              <span>ISOBARS</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLayer('weather_radar')}
              className={`px-2 py-1 rounded border transition-all flex items-center gap-1 font-bold whitespace-nowrap ${
                activeLayers.weather_radar 
                  ? 'bg-emerald-950 border-emerald-400 text-emerald-200 shadow-[0_0_8px_rgba(16,185,129,0.4)]' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
              }`}
              title="Toggle Live Precipitation Doppler Radar"
            >
              <CloudRain size={10} />
              <span>RADAR</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLayer('atmospheric_radar')}
              className={`px-2 py-1 rounded border transition-all flex items-center gap-1 font-bold whitespace-nowrap ${
                activeLayers.atmospheric_radar 
                  ? 'bg-pink-950 border-pink-400 text-pink-200 shadow-[0_0_8px_rgba(236,72,153,0.4)]' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
              }`}
              title="Toggle Atmospheric & Ionospheric Research Radars (HAARP, SuperDARN, NEXRAD)"
            >
              <Radio size={10} />
              <span>HAARP/RF</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRadarLoop(!showRadarLoop)}
              className={`px-2 py-1 rounded border transition-all flex items-center gap-1 font-bold whitespace-nowrap ${
                showRadarLoop
                  ? 'bg-amber-950 border-amber-400 text-amber-200 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
              }`}
              title="Open Multi-Frame Radar Loop Stepper Controller"
            >
              <Activity size={10} />
              <span>LOOP</span>
            </button>
          </div>
        )}
      </div>

      {/* Radar Loop Multi-Frame Stepper Controller */}
      {showRadarLoop && (
        <RadarLoopController 
          isOpen={showRadarLoop}
          onClose={() => setShowRadarLoop(false)}
          onFrameChange={onRadarFrameChange}
        />
      )}

      {/* Mode Switcher: Live Telemetry vs Today -> +10D Hourly Projections */}
      {isExpanded && (
        <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl p-1 font-mono text-[10px]">
          <button
            type="button"
            onClick={() => setViewMode('live')}
            className={`flex-1 py-1.5 rounded-lg font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              viewMode === 'live'
                ? 'bg-sky-500 text-black shadow'
                : 'text-gray-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Gauge size={11} />
            <span>LIVE</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('hourly')}
            className={`flex-1 py-1.5 rounded-lg font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              viewMode === 'hourly'
                ? 'bg-sky-500 text-black shadow'
                : 'text-gray-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Clock size={11} />
            <span>HOURLY +10D</span>
          </button>
          <button
            type="button"
            data-testid="tab-air-quality"
            onClick={() => setViewMode('air_quality')}
            className={`flex-1 py-1.5 rounded-lg font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              viewMode === 'air_quality'
                ? 'bg-emerald-400 text-black shadow'
                : 'text-gray-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Wind size={11} />
            <span>AIR</span>
          </button>
          <button
            type="button"
            data-testid="tab-srm-radiation"
            onClick={() => setViewMode('srm_radiation')}
            className={`flex-1 py-1.5 rounded-lg font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              viewMode === 'srm_radiation'
                ? 'bg-amber-400 text-black shadow'
                : 'text-gray-300 hover:text-white hover:bg-white/5'
            }`}
            title="Solar Radiation Budget, Aerosol Optical Depth & SRM Research Portals"
          >
            <Sun size={11} />
            <span>SRM</span>
          </button>
        </div>
      )}

      {/* Grid of Apple Weather Cards */}
      {isExpanded && viewMode === 'live' && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          {/* Card 1: Pressure & Barometer Gauge */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-[10px] font-medium uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1"><Gauge size={11} className="text-cyan-400" /> Barometer</span>
              <span className={`px-1 py-0.2 rounded font-mono text-[9px] font-bold ${
                pressureTrend === 'rising' ? 'bg-cyan-950 text-cyan-300' : pressureTrend === 'falling' ? 'bg-red-950 text-red-300' : 'bg-gray-800 text-gray-300'
              }`}>
                {pressureTrend === 'rising' ? '↗ RISING' : pressureTrend === 'falling' ? '↘ FALLING' : '➔ STEADY'}
              </span>
            </div>
            
            {/* Barometer Gauge Display */}
            <div className="my-1.5 flex flex-col items-center">
              <div className="relative w-24 h-12 overflow-hidden flex items-end justify-center">
                <div className="w-24 h-24 rounded-full border-4 border-gray-700/80 border-t-cyan-400 border-r-sky-500 border-b-transparent border-l-gray-700 absolute top-0 transform -rotate-45" />
                <div 
                  className="w-1 h-10 bg-cyan-300 rounded-full origin-bottom absolute bottom-0 transition-transform duration-500 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                  style={{
                    transform: `rotate(${Math.min(45, Math.max(-45, (pressureHpa - 1013) * 3))}deg)`
                  }}
                />
              </div>
              <div className="text-base font-bold font-mono text-white mt-1">
                {unitSystem === 'imperial' ? `${pressureInHg} inHg` : `${pressureHpa} hPa`}
              </div>
              <div className="text-[10px] text-gray-400 font-mono">
                {unitSystem === 'imperial' ? `${pressureHpa} hPa (MSL)` : `${pressureInHg} inHg (MSL)`}
              </div>
            </div>
            <div className="text-[10px] text-gray-400 mt-1 border-t border-white/5 pt-1">
              {pressureHpa >= 1018 ? 'High pressure cell dominating. Clear air mass.' : pressureHpa <= 1008 ? 'Low pressure trough. Front / precipitation risk.' : 'Standard barometric pressure.'}
            </div>
          </div>

          {/* Card 2: Cloud Coverage */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-[10px] font-medium uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1"><Cloud size={11} className="text-sky-400" /> Cloud Cover</span>
              <span className="text-sky-300 font-mono font-bold">{cloudCover}%</span>
            </div>

            <div className="my-2 flex flex-col items-center">
              <div className="text-xl font-bold text-white tracking-tight">{cloudDesc}</div>
              <div className="w-full bg-gray-800 rounded-full h-2 mt-2 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-sky-400 to-indigo-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${cloudCover}%` }}
                />
              </div>
            </div>

            <div className="text-[10px] text-gray-400 mt-1 border-t border-white/5 pt-1 flex justify-between">
              <span>Estimated Ceiling</span>
              <span className="text-white font-mono font-semibold">
                {cloudCover < 20 ? 'Unlimited' : `${Math.round(2500 * (100 - cloudCover) / 20 + 2000)} ft`}
              </span>
            </div>
          </div>

          {/* Card 3: Wind & Gusts Vector */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-[10px] font-medium uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1"><Wind size={11} className="text-emerald-400" /> Wind Vector</span>
              <span className="font-mono text-emerald-300 font-bold">{windCardinal} {metrics.windDirectionDeg}°</span>
            </div>

            <div className="flex items-center justify-around my-1">
              <div className="relative w-12 h-12 rounded-full border border-gray-700 flex items-center justify-center bg-black/40">
                <span className="absolute top-0.5 text-[8px] font-mono text-gray-400">N</span>
                <span className="absolute bottom-0.5 text-[8px] font-mono text-gray-400">S</span>
                <span className="absolute left-1 text-[8px] font-mono text-gray-400">W</span>
                <span className="absolute right-1 text-[8px] font-mono text-gray-400">E</span>
                <ArrowUp 
                  size={18} 
                  className="text-emerald-400 transition-transform duration-500"
                  style={{ transform: `rotate(${metrics.windDirectionDeg}deg)` }}
                />
              </div>
              <div className="text-left font-mono">
                <div className="text-base font-bold text-white">{windSpeedDisplay}</div>
                <div className="text-[10px] text-gray-400">Gusts: <strong className="text-emerald-300">{gustDisplay}</strong></div>
              </div>
            </div>

            <div className="text-[10px] text-gray-400 mt-1 border-t border-white/5 pt-1">
              Beaufort Scale Force: <strong className="text-white">{Math.min(12, Math.floor(windKts / 5))}</strong>
            </div>
          </div>

          {/* Card 4: UV Index */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-[10px] font-medium uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1"><Sun size={11} className="text-yellow-400" /> UV Index</span>
              <span className={`font-bold font-mono ${uvColor}`}>{uvCategory}</span>
            </div>

            <div className="my-1.5">
              <div className="text-2xl font-bold font-mono text-white">{uv}</div>
              <div className="w-full h-2 rounded-full mt-1.5 bg-gradient-to-r from-emerald-500 via-yellow-400 via-orange-500 to-purple-600 relative">
                <div 
                  className="w-2.5 h-2.5 rounded-full bg-white border border-black absolute -top-0.5 transform -translate-x-1/2 shadow"
                  style={{ left: `${Math.min(100, (uv / 11) * 100)}%` }}
                />
              </div>
            </div>

            <div className="text-[10px] text-gray-400 mt-1 border-t border-white/5 pt-1">
              {uv <= 2 ? 'Minimal sun protection needed.' : uv <= 5 ? 'Wear sunglasses & SPF 30+.' : 'High sun exposure. Seek shade.'}
            </div>
          </div>

          {/* Clickable Summary Card: Air Quality (US AQI) */}
          <button
            type="button"
            onClick={() => setViewMode('air_quality')}
            className="col-span-2 text-left bg-white/5 hover:bg-white/10 border border-white/10 hover:border-emerald-400/50 rounded-xl p-2.5 flex items-center justify-between gap-2 transition-all cursor-pointer"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-gray-400 text-[10px] font-medium uppercase tracking-wider">
                <Wind size={11} className="text-emerald-400" />
                <span>Daily Air Quality (US AQI)</span>
              </div>
              {airQuality ? (
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-lg font-bold font-mono text-white">{airQuality.current.usAqi}</span>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${classifyUsAqi(airQuality.current.usAqi).badgeClass}`}>
                    {airQuality.current.categoryLabel}
                  </span>
                  <span className="text-[10px] font-mono text-gray-300">
                    PM2.5 {airQuality.current.pm25.toFixed(1)} µg/m³
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-gray-400 mt-1">
                  {loadingAq ? 'Loading live Open-Meteo / CAMS readings...' : 'Tap to inspect live AQI, PM2.5, Ozone & 5-day forecast'}
                </div>
              )}
            </div>
            <span className="text-[10px] font-mono font-bold text-emerald-300 shrink-0">
              Details →
            </span>
          </button>

          {/* Official Surface Weather Station (NOAA NWS ASOS/AWOS METAR) */}
          <div className="col-span-2 bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col gap-1.5 font-mono">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] text-sky-300 uppercase tracking-wider font-bold min-w-0">
                <Radio size={11} className="shrink-0" />
                <span className="truncate">
                  {nearestStation
                    ? `NOAA Station ${nearestStation.stationId} (${nearestStation.distanceKm} km)`
                    : 'Official Weather Station (ASOS/METAR)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => loadNearestStation(true)}
                disabled={loadingStation}
                className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw size={9} className={loadingStation ? 'animate-spin' : ''} />
                <span>{loadingStation ? '...' : 'Refresh'}</span>
              </button>
            </div>
            {nearestStation ? (
              <>
                <div className="text-[10px] text-gray-300 truncate">{nearestStation.stationName}</div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-gray-200">
                  {nearestStation.tempC !== null && (
                    <span>
                      Temp <strong className="text-white">
                        {unitSystem === 'imperial'
                          ? `${Math.round((nearestStation.tempC * 9) / 5 + 32)}°F`
                          : `${nearestStation.tempC.toFixed(1)}°C`}
                      </strong>
                    </span>
                  )}
                  {nearestStation.dewpointC !== null && (
                    <span>
                      Dew <strong className="text-white">
                        {unitSystem === 'imperial'
                          ? `${Math.round((nearestStation.dewpointC * 9) / 5 + 32)}°F`
                          : `${nearestStation.dewpointC.toFixed(1)}°C`}
                      </strong>
                    </span>
                  )}
                  {nearestStation.windSpeedKt !== null && (
                    <span>
                      Wind <strong className="text-emerald-300">
                        {nearestStation.windDirectionDeg !== null ? `${nearestStation.windDirectionDeg}° ` : ''}
                        {nearestStation.windSpeedKt}kt
                        {nearestStation.windGustKt !== null ? ` G${nearestStation.windGustKt}` : ''}
                      </strong>
                    </span>
                  )}
                  {nearestStation.barometricPressureHpa !== null && (
                    <span>
                      Baro <strong className="text-sky-200">
                        {unitSystem === 'imperial'
                          ? `${hpaToInHg(nearestStation.barometricPressureHpa)} inHg`
                          : `${nearestStation.barometricPressureHpa} hPa`}
                      </strong>
                    </span>
                  )}
                  {nearestStation.visibilityKm !== null && (
                    <span>
                      Vis <strong className="text-white">
                        {unitSystem === 'imperial'
                          ? `${(nearestStation.visibilityKm * 0.621371).toFixed(1)} mi`
                          : `${nearestStation.visibilityKm} km`}
                      </strong>
                    </span>
                  )}
                </div>
                {nearestStation.rawMetar && (
                  <div className="text-[9px] text-gray-400 bg-black/40 border border-white/5 rounded px-2 py-1 break-all">
                    {nearestStation.rawMetar}
                  </div>
                )}
                {stationBaroTrend && (stationBaroTrend.delta3hHpa !== null || stationBaroTrend.delta24hHpa !== null) && (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] bg-black/30 border border-white/10 rounded px-2 py-1">
                    <span className="text-gray-300">
                      Baro Trend:{' '}
                      {stationBaroTrend.delta3hHpa !== null && (
                        <strong className={stationBaroTrend.delta3hHpa <= -1.5 ? 'text-red-300' : stationBaroTrend.delta3hHpa >= 1.5 ? 'text-cyan-300' : 'text-white'}>
                          3h {stationBaroTrend.delta3hHpa >= 0 ? '+' : ''}{stationBaroTrend.delta3hHpa} hPa
                        </strong>
                      )}
                      {stationBaroTrend.delta24hHpa !== null && (
                        <span className="text-gray-400">
                          {' '}· 24h {stationBaroTrend.delta24hHpa >= 0 ? '+' : ''}{stationBaroTrend.delta24hHpa} hPa
                        </span>
                      )}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded font-bold border ${
                      stationBaroTrend.trend3h === 'falling_rapidly'
                        ? 'bg-red-950/70 text-red-300 border-red-500/50'
                        : stationBaroTrend.trend3h === 'falling'
                        ? 'bg-amber-950/70 text-amber-200 border-amber-500/40'
                        : stationBaroTrend.trend3h === 'rising_rapidly' || stationBaroTrend.trend3h === 'rising'
                        ? 'bg-cyan-950/70 text-cyan-200 border-cyan-500/40'
                        : 'bg-slate-800/70 text-slate-300 border-slate-600/50'
                    }`}>
                      {stationBaroTrend.trendLabel}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="text-[10px] text-gray-400">
                {loadingStation ? 'Querying nearest NOAA NWS ASOS station...' : (stationNote || 'No live ASOS/METAR reading available.')}
              </div>
            )}
          </div>

          {/* Card 5: Humidity & Dew Point */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-[10px] font-medium uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1"><Droplets size={11} className="text-blue-400" /> Humidity</span>
              <span className="font-mono text-blue-300 font-bold">{metrics.humidity}%</span>
            </div>

            <div className="my-1">
              <div className="text-xl font-bold text-white font-mono">{metrics.humidity}%</div>
              <div className="text-[10px] text-gray-400 mt-0.5">
                The dew point is <strong className="text-white font-semibold">{dewPointDisplay}</strong> right now.
              </div>
            </div>

            <div className="text-[10px] text-gray-400 mt-1 border-t border-white/5 pt-1">
              {metrics.humidity < 35 ? 'Dry atmospheric air mass.' : metrics.humidity < 65 ? 'Comfortable moisture level.' : 'Humid, high vapor saturation.'}
            </div>
          </div>

          {/* Card 6: Visibility */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-400 text-[10px] font-medium uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1"><Eye size={11} className="text-teal-400" /> Visibility</span>
              <span className="font-mono text-teal-300 font-bold">{visibilityDisplay}</span>
            </div>

            <div className="my-1">
              <div className="text-xl font-bold text-white font-mono">{visibilityDisplay}</div>
              <div className="text-[10px] text-gray-400 mt-0.5">{visibilityDesc}</div>
            </div>

            <div className="text-[10px] text-gray-400 mt-1 border-t border-white/5 pt-1">
              Haze index: <strong className="text-white">{visMiles >= 10 ? 'None (Clear View)' : 'Mild Aerosols'}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Hourly Projections: Today Through 10 Days Out (11 Calendar Days) */}
      {isExpanded && viewMode === 'hourly' && (
        <div className="space-y-2.5 text-xs">
          {loadingForecast && !forecastTelemetry ? (
            <div className="p-6 text-center text-sky-300 font-mono flex items-center justify-center gap-2">
              <RefreshCw size={14} className="animate-spin" />
              <span>Loading 11-Day Hourly Projections...</span>
            </div>
          ) : (() => {
            const days: DailyHourlyBucket[] = forecastTelemetry?.hourlyByDay || [];
            const activeDay = days[Math.min(selectedDayIdx, Math.max(0, days.length - 1))];
            if (!activeDay) {
              return <div className="p-4 text-center text-gray-400">No hourly data available for sector.</div>;
            }
            const hi = unitSystem === 'imperial' ? `${Math.round(activeDay.tempMaxF)}°F` : `${Math.round(activeDay.tempMaxC)}°C`;
            const lo = unitSystem === 'imperial' ? `${Math.round(activeDay.tempMinF)}°F` : `${Math.round(activeDay.tempMinC)}°C`;
            const peakWind = unitSystem === 'imperial' ? `${Math.round(activeDay.maxWindMph)} mph` : `${Math.round(activeDay.maxWindMph * 1.60934)} km/h`;
            const peakGust = unitSystem === 'imperial' ? `${Math.round(activeDay.maxGustMph)} mph` : `${Math.round(activeDay.maxGustMph * 1.60934)} km/h`;
            const totalRain = unitSystem === 'imperial' ? `${activeDay.rainSumIn.toFixed(2)} in` : `${activeDay.rainSumMm.toFixed(1)} mm`;
            const totalSnow = unitSystem === 'imperial' ? `${activeDay.snowSumIn.toFixed(1)} in` : `${activeDay.snowSumCm.toFixed(1)} cm`;

            return (
              <>
                {/* 11-Day Selector Grid (wraps cleanly without overflowing outer HUD) */}
                <div className="grid grid-cols-4 gap-1">
                  {days.map((d, idx) => {
                    const isSelected = idx === selectedDayIdx;
                    const dayHi = unitSystem === 'imperial' ? `${Math.round(d.tempMaxF)}°` : `${Math.round(d.tempMaxC)}°`;
                    const dayLo = unitSystem === 'imperial' ? `${Math.round(d.tempMinF)}°` : `${Math.round(d.tempMinC)}°`;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        onClick={() => setSelectedDayIdx(idx)}
                        className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-sky-950/90 border-sky-400 text-white shadow-[0_0_10px_rgba(56,189,248,0.3)]'
                            : 'bg-white/5 border-white/10 text-gray-300 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span className={isSelected ? 'text-sky-300' : 'text-gray-200'}>{d.shortLabel}</span>
                          <span>{d.icon}</span>
                        </div>
                        <div className="text-[9px] text-gray-400 flex items-center justify-between mt-0.5 font-mono">
                          <span>{dayHi}/{dayLo}</span>
                          <span className={d.precipProbMax >= 40 ? 'text-sky-300 font-bold' : ''}>{d.precipProbMax}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Day Summary Banner */}
                <div className="p-2.5 rounded-xl bg-sky-950/35 border border-sky-500/35 space-y-1.5 font-mono text-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sky-200 flex items-center gap-1.5">
                      <Calendar size={12} className="text-sky-400" />
                      <span>{activeDay.dayLabel} ({activeDay.date})</span>
                    </span>
                    <span className="text-amber-300 font-bold">{hi} / {lo}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] text-gray-300 pt-1 border-t border-white/10">
                    <div>
                      Wind: <strong className="text-emerald-300">{peakWind}</strong>
                      <div className="text-[9px] text-gray-400">Gusts {peakGust}</div>
                    </div>
                    <div>
                      Rain: <strong className="text-blue-300">{totalRain}</strong>
                      <div className="text-[9px] text-gray-400">Prob {activeDay.precipProbMax}%</div>
                    </div>
                    <div>
                      Snow: <strong className="text-cyan-300">{totalSnow}</strong>
                      <div className="text-[9px] text-gray-400">{activeDay.conditionText}</div>
                    </div>
                  </div>
                </div>

                {/* 24-Hour Sequence for Selected Day */}
                <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                  {activeDay.hours.map((h, hIdx) => {
                    const hTemp = unitSystem === 'imperial' ? `${Math.round(h.tempF)}°` : `${Math.round(h.tempC)}°`;
                    const hFeels = unitSystem === 'imperial' ? `${Math.round(h.feelsLikeF)}°` : `${Math.round(h.feelsLikeC)}°`;
                    const hWind = unitSystem === 'imperial' ? `${Math.round(h.windSpeedMph)}mph` : `${Math.round(h.windSpeedMph * 1.60934)}km/h`;
                    const hGust = unitSystem === 'imperial' ? `${Math.round(h.windGustMph)}` : `${Math.round(h.windGustMph * 1.60934)}`;
                    const hRain = unitSystem === 'imperial' ? (h.rainIn > 0 ? `${h.rainIn.toFixed(2)}"` : '') : (h.rainMm > 0 ? `${h.rainMm}mm` : '');
                    const hSnow = unitSystem === 'imperial' ? (h.snowfallIn > 0 ? `${h.snowfallIn}"` : '') : (h.snowfallCm > 0 ? `${h.snowfallCm}cm` : '');

                    return (
                      <div
                        key={`${h.time}-${hIdx}`}
                        className={`p-2 rounded-lg border flex items-center justify-between gap-2 text-[11px] font-mono ${
                          h.rainIn > 0 || h.snowfallIn > 0
                            ? 'bg-sky-950/35 border-sky-700/50'
                            : 'bg-white/5 border-white/10'
                        }`}
                      >
                        <div className="min-w-[82px]">
                          <div className="font-bold text-white flex items-center gap-1">
                            <span className="text-sky-300">{h.hourLabel}</span>
                            <span>{h.icon}</span>
                          </div>
                          <div className="text-[9px] text-gray-400 leading-tight">{h.conditionText}</div>
                        </div>

                        <div className="text-center min-w-[46px]">
                          <div className="font-bold text-amber-200">{hTemp}</div>
                          <div className="text-[9px] text-gray-400">FL {hFeels}</div>
                        </div>

                        <div className="min-w-[78px]">
                          <div className="flex items-center gap-1 text-emerald-300 font-bold">
                            <span
                              className="inline-flex"
                              style={{ transform: `rotate(${h.windDirDeg}deg)` }}
                              title={`${h.windDirCardinal} (${h.windDirDeg}°)`}
                            >
                              <Navigation size={10} className="fill-emerald-400" />
                            </span>
                            <span>{hWind}</span>
                          </div>
                          <div className="text-[9px] text-gray-400">
                            {h.windDirCardinal} • G{hGust}
                          </div>
                        </div>

                        <div className="text-right min-w-[66px]">
                          <div className="text-sky-300 font-bold flex items-center justify-end gap-1">
                            {hSnow ? (
                              <span className="text-cyan-300 flex items-center gap-0.5"><Snowflake size={10} />{hSnow}</span>
                            ) : hRain ? (
                              <span className="text-blue-300">{hRain}</span>
                            ) : (
                              <span>{h.precipProb}%</span>
                            )}
                          </div>
                          <div className="text-[9px] text-gray-400">
                            Cld {h.cloudCoverPct}%
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* AIR QUALITY TAB (Verified Open-Meteo / Copernicus CAMS) */}
      {isExpanded && viewMode === 'air_quality' && (
        <div className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider">
              {airQuality?.sourceLabel || 'Open-Meteo / Copernicus CAMS'}
            </span>
            <button
              type="button"
              onClick={() => loadAirQuality(true)}
              disabled={loadingAq}
              className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/15 text-[10px] font-mono text-emerald-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={10} className={loadingAq ? 'animate-spin' : ''} />
              <span>{loadingAq ? 'Updating...' : 'Refresh'}</span>
            </button>
          </div>

          {!airQuality ? (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center text-gray-400 text-[11px]">
              {loadingAq ? 'Fetching live air quality telemetry...' : 'Air quality feed temporarily unavailable. Tap Refresh to retry.'}
            </div>
          ) : (
            <>
              {/* Summary Card */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono text-gray-400 uppercase">US EPA Air Quality Index</div>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-3xl font-bold font-mono text-white leading-none">{airQuality.current.usAqi}</span>
                      {airQuality.current.europeanAqi !== null && (
                        <span className="text-[10px] font-mono text-gray-400">
                          EU AQI {airQuality.current.europeanAqi}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className={`inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${classifyUsAqi(airQuality.current.usAqi).badgeClass}`}>
                      {airQuality.current.categoryLabel}
                    </span>
                    <div className="text-[10px] font-mono text-gray-300">
                      Dominant: <strong className="text-white">{airQuality.current.dominantPollutant}</strong>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-gray-200 leading-snug">{airQuality.current.healthAdvice}</p>
                <div className="text-[9px] font-mono text-gray-400">
                  Observed: {airQuality.current.observedAtIso.replace('T', ' ')}
                </div>
              </div>

              {/* Pollutants Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono">
                {[
                  { label: 'PM2.5', value: `${airQuality.current.pm25.toFixed(1)}`, unit: 'µg/m³' },
                  { label: 'PM10', value: `${airQuality.current.pm10.toFixed(1)}`, unit: 'µg/m³' },
                  { label: 'Ozone O₃', value: `${airQuality.current.ozone.toFixed(1)}`, unit: 'µg/m³' },
                  { label: 'NO₂', value: `${airQuality.current.nitrogenDioxide.toFixed(1)}`, unit: 'µg/m³' },
                  { label: 'SO₂', value: `${airQuality.current.sulphurDioxide.toFixed(1)}`, unit: 'µg/m³' },
                  { label: 'CO', value: `${airQuality.current.carbonMonoxide.toFixed(0)}`, unit: 'µg/m³' },
                  { label: 'Dust', value: `${airQuality.current.dust.toFixed(1)}`, unit: 'µg/m³' },
                  { label: 'AOD', value: airQuality.current.aerosolOpticalDepth !== null ? airQuality.current.aerosolOpticalDepth.toFixed(2) : '—', unit: 'optical' },
                ].map((m) => (
                  <div key={m.label} className="bg-black/40 border border-white/10 rounded-lg p-2">
                    <div className="text-[9px] text-gray-400 uppercase">{m.label}</div>
                    <div className="text-xs font-bold text-white mt-0.5">{m.value}</div>
                    <div className="text-[8px] text-gray-500">{m.unit}</div>
                  </div>
                ))}
              </div>

              {/* Pollen & Allergens */}
              {(() => {
                const p = airQuality.current.pollen;
                const active = [
                  { name: 'Grass', v: p.grass },
                  { name: 'Birch', v: p.birch },
                  { name: 'Ragweed', v: p.ragweed },
                  { name: 'Alder', v: p.alder },
                  { name: 'Mugwort', v: p.mugwort },
                  { name: 'Olive', v: p.olive },
                ].filter((item) => item.v !== null && item.v > 0);
                return (
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] font-mono text-gray-400 uppercase mb-1">Seasonal Pollen &amp; Allergens</div>
                    {active.length === 0 ? (
                      <div className="text-[11px] text-emerald-300 font-mono">Low / None Detected</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                        {active.map((a) => (
                          <span key={a.name} className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-200">
                            {a.name}: {a.v?.toFixed(1)} g/m³
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 5-Day Outlook */}
              {airQuality.dailyForecast.length > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-mono text-gray-400 uppercase">5-Day Air Quality Outlook</div>
                  <div className="space-y-1 font-mono text-[10px]">
                    {airQuality.dailyForecast.map((d) => (
                      <div key={d.date} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-200 font-bold min-w-[78px]">{d.dayLabel}</span>
                        <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${classifyUsAqi(d.peakUsAqi).badgeClass}`}>
                          Peak {d.peakUsAqi}
                        </span>
                        <span className="text-gray-400">Avg {d.avgUsAqi}</span>
                        <span className="text-gray-300 text-right">PM2.5 {d.peakPm25.toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Physical Ground PM Monitors (Sensor.Community) */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-gray-400 uppercase">
                    Physical Ground Monitors (Sensor.Community)
                  </span>
                  <button
                    type="button"
                    onClick={() => loadGroundAir(true)}
                    disabled={loadingGroundAir}
                    className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 cursor-pointer disabled:opacity-50"
                  >
                    {loadingGroundAir ? '...' : 'Refresh'}
                  </button>
                </div>
                {groundAir && groundAir.monitors.length > 0 ? (
                  <div className="space-y-1 max-h-[120px] overflow-y-auto font-mono text-[10px]">
                    {groundAir.monitors.slice(0, 6).map((m) => (
                      <div key={m.sensorId} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-200 font-bold">
                          #{m.sensorId} <span className="text-gray-400 font-normal">({m.distanceKm} km{m.indoor ? ', indoor' : ''})</span>
                        </span>
                        <span className="text-emerald-300">
                          PM2.5 {m.pm25UgM3 !== null ? `${m.pm25UgM3}` : '—'}
                        </span>
                        <span className="text-sky-200">
                          PM10 {m.pm10UgM3 !== null ? `${m.pm10UgM3}` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[10px] text-gray-400 font-mono">
                    {loadingGroundAir
                      ? 'Searching nearby physical particulate sensors...'
                      : (groundAir?.note || 'No nearby Sensor.Community monitors within 60 km.')}
                  </div>
                )}
              </div>

              {/* Daily Log */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-gray-400 uppercase">Daily Air Quality Log ({dailyAqLog.length}/30d)</span>
                  <button
                    type="button"
                    onClick={() => setDailyAqLog(recordDailyAirQualitySnapshot(airQuality))}
                    className="px-2 py-0.5 rounded bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-500/40 text-[9px] font-mono font-bold text-emerald-200 cursor-pointer"
                  >
                    Log Today Now
                  </button>
                </div>
                {dailyAqLog.length === 0 ? (
                  <div className="text-[10px] text-gray-500 font-mono">No daily entries logged yet.</div>
                ) : (
                  <div className="space-y-1 max-h-[120px] overflow-y-auto font-mono text-[10px]">
                    {dailyAqLog.map((entry) => (
                      <div key={entry.dateIso} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-300">{entry.dateIso}</span>
                        <span className={`font-bold ${classifyUsAqi(entry.usAqi).accentClass}`}>AQI {entry.usAqi}</span>
                        <span className="text-gray-300">PM2.5 {entry.pm25.toFixed(1)}</span>
                        <span className="text-gray-400 truncate max-w-[90px]">{entry.dominantPollutant}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* SOLAR RADIATION & SRM TELEMETRY TAB */}
      {isExpanded && viewMode === 'srm_radiation' && (
        <div className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono text-amber-300/90 uppercase tracking-wider">
              Radiation Budget &amp; SRM Research
            </span>
            <button
              type="button"
              onClick={() => loadSrmData(true)}
              disabled={loadingSrm}
              className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/15 text-[10px] font-mono text-amber-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={10} className={loadingSrm ? 'animate-spin' : ''} />
              <span>{loadingSrm ? 'Updating...' : 'Refresh'}</span>
            </button>
          </div>

          <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-2.5 text-[10px] text-amber-100/90 leading-snug">
            No live operational SRM deployment feed exists—outdoor solar geoengineering is not a deployed network. This panel tracks real, measured surface solar radiation, aerosol attenuation (AOD), high-altitude cloud layers, and upper-air contrail meteorology.
          </div>

          {!srmData ? (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center text-gray-400 text-[11px]">
              {loadingSrm ? 'Fetching live radiation & upper-air telemetry...' : 'Radiation telemetry unavailable. Tap Refresh to retry.'}
            </div>
          ) : (
            <>
              {/* Solar Flux & Clearness Summary */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono text-gray-400 uppercase">Surface Shortwave (GHI)</div>
                    <div className="flex items-baseline gap-1.5 mt-0.5 font-mono">
                      <span className="text-2xl font-bold text-white leading-none">{srmData.current.shortwaveWm2}</span>
                      <span className="text-[10px] text-gray-400">W/m²</span>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span className={`inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${classifyAod(srmData.current.aerosolOpticalDepth).badgeClass}`}>
                      {srmData.current.aodLabel}
                    </span>
                    <div className="text-[10px] font-mono text-gray-300">
                      TOA: <strong className="text-white">{srmData.current.terrestrialToaWm2} W/m²</strong>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">Direct / DNI</div>
                    <div className="font-bold text-white">{srmData.current.directWm2} / {srmData.current.dniWm2}</div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">Diffuse</div>
                    <div className="font-bold text-white">
                      {srmData.current.diffuseWm2} W/m²{srmData.current.diffuseFractionPct !== null ? ` (${srmData.current.diffuseFractionPct}%)` : ''}
                    </div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">Clearness Kt</div>
                    <div className="font-bold text-amber-200">
                      {srmData.current.clearnessIndexKt !== null ? srmData.current.clearnessIndexKt.toFixed(2) : 'Night'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Aerosols & Cloud Stratification */}
              <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1">
                  <div className="text-[9px] text-gray-400 uppercase">Aerosol Column (CAMS)</div>
                  <div className="text-sm font-bold text-white">
                    AOD {srmData.current.aerosolOpticalDepth !== null ? srmData.current.aerosolOpticalDepth.toFixed(2) : '—'}
                  </div>
                  <div className="text-gray-300">
                    Dust: {srmData.current.dustUgM3 !== null ? `${srmData.current.dustUgM3.toFixed(1)} µg/m³` : '—'}
                  </div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1">
                  <div className="text-[9px] text-gray-400 uppercase">Cloud Stratification</div>
                  <div className="flex justify-between text-gray-300"><span>High (&gt;8km)</span><strong className="text-sky-200">{srmData.current.cloudHighPct}%</strong></div>
                  <div className="flex justify-between text-gray-300"><span>Mid (3–8km)</span><strong className="text-white">{srmData.current.cloudMidPct}%</strong></div>
                  <div className="flex justify-between text-gray-300"><span>Low (&lt;3km)</span><strong className="text-white">{srmData.current.cloudLowPct}%</strong></div>
                </div>
              </div>

              {/* Upper-Air 250 hPa Contrail Persistence Meteorology */}
              {(() => {
                const cp = assessContrailPersistence(srmData.current.temp250hPaC, srmData.current.rh250hPaPct);
                return (
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-gray-400 uppercase">250 hPa (~34k ft) Contrail Meteorology</span>
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${cp.badgeClass}`}>
                        {cp.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-200 leading-snug">{cp.summary}</p>
                  </div>
                );
              })()}

              {/* Space -> Atmosphere -> Surface Radiation Ribbon */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5 font-mono text-[10px]">
                <div className="text-[9px] text-amber-300/90 uppercase tracking-wider font-bold">
                  Space → Atmosphere → Surface Parity
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">F10.7 Solar Flux</div>
                    <div className="font-bold text-amber-200">
                      {srmData.current.solarFlux107Sfu !== null ? `${srmData.current.solarFlux107Sfu} sfu` : '—'}
                    </div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">GOES X-Ray</div>
                    <div className="font-bold text-orange-200">
                      {srmData.current.goesXrayClass || '—'}
                    </div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">UV / Clear-Sky</div>
                    <div className="font-bold text-white">
                      {srmData.current.uvIndex !== null ? srmData.current.uvIndex.toFixed(1) : '—'} /{' '}
                      {srmData.current.uvClearSky !== null ? srmData.current.uvClearSky.toFixed(1) : '—'}
                    </div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5 col-span-2">
                    <div className="text-[8px] text-gray-400 uppercase">Est. Attenuation vs Clear-Sky (0.75×TOA)</div>
                    <div className="font-bold text-sky-200">
                      {srmData.current.attenuationPct !== null
                        ? `${srmData.current.attenuationWm2} W/m² (${srmData.current.attenuationPct}% reduced)`
                        : 'Nighttime'}
                    </div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">Today Energy</div>
                    <div className="font-bold text-emerald-300">
                      {srmData.dailyForecast[0]
                        ? `${srmData.dailyForecast[0].dailyInsolationKwhM2.toFixed(2)} kWh/m²`
                        : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Atmospheric Attenuation Breakdown (Cloud vs Aerosol + PWV) */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5 font-mono text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">
                    Attenuation Breakdown
                  </span>
                  {srmData.current.solarDimmingAlert && (
                    <span className="px-1.5 py-0.5 rounded bg-orange-950/80 border border-orange-500/60 text-orange-200 text-[8px] font-bold">
                      HIGH-AOD DIMMING
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">Cloud Share</div>
                    <div className="font-bold text-sky-200">
                      {srmData.current.cloudAttenuationPct !== null ? `${srmData.current.cloudAttenuationPct}%` : '—'}
                    </div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">Aerosol / AOD</div>
                    <div className="font-bold text-amber-200">
                      {srmData.current.aerosolAttenuationPct !== null ? `${srmData.current.aerosolAttenuationPct}%` : '—'}
                    </div>
                  </div>
                  <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                    <div className="text-[8px] text-gray-400 uppercase">Water Vapor</div>
                    <div className="font-bold text-cyan-200">
                      {srmData.current.precipitableWaterMm !== null ? `${srmData.current.precipitableWaterMm} mm` : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* 30-Year NASA POWER Climatology & Anomaly */}
              {climatology && (
                <div className="bg-white/5 border border-amber-500/25 rounded-xl p-2.5 space-y-1.5 font-mono text-[10px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] text-amber-300/90 uppercase tracking-wider font-bold">
                      {climatology.sourceLabel} ({climatology.currentMonthKey})
                    </span>
                    <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${
                      (climatology.todayAnomalyPct ?? 0) <= -30
                        ? 'bg-red-950/80 border-red-500/50 text-red-200'
                        : (climatology.todayAnomalyPct ?? 0) <= -12
                        ? 'bg-amber-950/80 border-amber-500/50 text-amber-200'
                        : 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                    }`}>
                      {climatology.todayAnomalyPct !== null
                        ? `${climatology.todayAnomalyPct >= 0 ? '+' : ''}${climatology.todayAnomalyPct}% vs 30-yr`
                        : climatology.anomalyLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                      <div className="text-[8px] text-gray-400 uppercase">30-Yr Normal</div>
                      <div className="font-bold text-white">
                        {climatology.normalDailyKwhM2 !== null ? `${climatology.normalDailyKwhM2.toFixed(2)} kWh/m²` : '—'}
                      </div>
                    </div>
                    <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                      <div className="text-[8px] text-gray-400 uppercase">Clear-Sky Norm</div>
                      <div className="font-bold text-amber-200">
                        {climatology.clearSkyNormalKwhM2 !== null ? `${climatology.clearSkyNormalKwhM2.toFixed(2)} kWh/m²` : '—'}
                      </div>
                    </div>
                    <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                      <div className="text-[8px] text-gray-400 uppercase">Annual Avg</div>
                      <div className="font-bold text-emerald-300">
                        {climatology.annualAvgKwhM2 !== null ? `${climatology.annualAvgKwhM2.toFixed(2)} kWh/m²` : '—'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Off-Grid Solar PV Yield Estimator (Zero Sliders) */}
              {(() => {
                const pv = estimateSolarPvYield({
                  arrayWatts: pvArrayWatts,
                  lat: targetLat,
                  dailyForecast: srmData.dailyForecast,
                });
                return (
                  <div className="bg-white/5 border border-emerald-500/25 rounded-xl p-2.5 space-y-1.5 font-mono text-[10px]">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[9px] text-emerald-300 uppercase tracking-wider font-bold">
                        Off-Grid PV Yield (Tilt {pv.optimalTiltDeg}°)
                      </span>
                      <div className="flex items-center gap-1">
                        {[100, 200, 400, 1000, 3000].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setPvArrayWatts(w)}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                              pvArrayWatts === w
                                ? 'bg-emerald-500 text-black border-emerald-400'
                                : 'bg-black/40 text-gray-300 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            {w >= 1000 ? `${w / 1000}kW` : `${w}W`}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                        <div className="text-[8px] text-gray-400 uppercase">Today Yield</div>
                        <div className="font-bold text-emerald-300">{pv.todayWh.toLocaleString()} Wh</div>
                      </div>
                      <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                        <div className="text-[8px] text-gray-400 uppercase">5-Day Avg</div>
                        <div className="font-bold text-white">{pv.fiveDayAvgWh.toLocaleString()} Wh/d</div>
                      </div>
                      <div className="bg-black/40 border border-white/10 rounded-lg p-1.5">
                        <div className="text-[8px] text-gray-400 uppercase">12V Charge</div>
                        <div className="font-bold text-sky-200">{pv.days[0]?.battery12vAh ?? 0} Ah</div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Nearest Ground-Truth Reference Pyranometers */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5 font-mono text-[10px]">
                <div className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">
                  Nearest Reference Pyranometers (SURFRAD / SOLRAD / BSRN)
                </div>
                <div className="space-y-1">
                  {findNearestSolarObservatories(targetLat, targetLon, 3).map((obs) => (
                    <a
                      key={obs.id}
                      href={obs.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 hover:bg-white/10 border border-white/5"
                    >
                      <span className="text-sky-200 font-bold truncate">
                        {obs.id} • {obs.name}
                      </span>
                      <span className="text-gray-400 shrink-0">
                        {obs.network} ({obs.distanceKm} km)
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Next 12 Hours Trend */}
              {srmData.next12Hours.length > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-mono text-gray-400 uppercase">Next 12h Irradiance &amp; High Cloud</div>
                  <div className="space-y-1 max-h-[120px] overflow-y-auto font-mono text-[10px]">
                    {srmData.next12Hours.map((h) => (
                      <div key={h.time} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-300 min-w-[38px]">{h.hourLabel}</span>
                        <span className="text-amber-200 font-bold">{h.shortwaveWm2} W/m²</span>
                        <span className="text-gray-400">Kt {h.clearnessIndexKt !== null ? h.clearnessIndexKt.toFixed(2) : '—'}</span>
                        <span className="text-sky-300">HiCld {h.cloudHighPct}%</span>
                        <span className="text-gray-300">AOD {h.aerosolOpticalDepth !== null ? h.aerosolOpticalDepth.toFixed(2) : '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5-Day Solar Radiation & Attenuation Outlook */}
              {srmData.dailyForecast.length > 0 && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-mono text-gray-400 uppercase">5-Day Radiation &amp; Attenuation Outlook</div>
                  <div className="space-y-1 font-mono text-[10px]">
                    {srmData.dailyForecast.map((d) => (
                      <div key={d.dateIso} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-200 font-bold min-w-[74px]">{d.dayLabel}</span>
                        <span className="text-amber-200">{d.dailyInsolationKwhM2.toFixed(2)} kWh/m²</span>
                        <span className="text-gray-300">Att {d.avgAttenuationPct !== null ? `${d.avgAttenuationPct}%` : '—'}</span>
                        <span className="text-sky-300">UV {d.peakUv !== null ? d.peakUv.toFixed(1) : '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Daily Radiation / SRM Log */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-gray-400 uppercase">Daily Radiation Log ({dailySrmLog.length}/30d)</span>
                  <button
                    type="button"
                    onClick={() => setDailySrmLog(recordDailySrmSnapshot(srmData))}
                    className="px-2 py-0.5 rounded bg-amber-950/70 hover:bg-amber-900 border border-amber-500/40 text-[9px] font-mono font-bold text-amber-200 cursor-pointer"
                  >
                    Log Today Now
                  </button>
                </div>
                {dailySrmLog.length === 0 ? (
                  <div className="text-[10px] text-gray-500 font-mono">No daily entries logged yet.</div>
                ) : (
                  <div className="space-y-1 max-h-[100px] overflow-y-auto font-mono text-[10px]">
                    {dailySrmLog.map((e) => (
                      <div key={e.dateIso} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-black/40 border border-white/5">
                        <span className="text-gray-300">{e.dateIso}</span>
                        <span className="text-amber-200 font-bold">Pk {e.peakShortwaveWm2} W/m²</span>
                        <span className="text-gray-300">AOD {e.avgAod !== null ? e.avgAod.toFixed(2) : '—'}</span>
                        <span className="text-sky-300">HiCld {e.maxCloudHighPct}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Official SRM & Radiation Budget Portals */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                <div className="text-[10px] font-mono text-gray-400 uppercase">Official SRM &amp; Radiation Portals</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {OFFICIAL_SRM_PORTALS.map((portal) => (
                    <a
                      key={portal.id}
                      href={portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/40 hover:bg-white/10 border border-white/10 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-sky-200 flex items-center gap-1.5">
                          <span>{portal.label}</span>
                          <span className="text-[9px] font-mono text-gray-400">{portal.org}</span>
                        </div>
                        <div className="text-[10px] text-gray-400 leading-snug">{portal.summary}</div>
                      </div>
                      <ExternalLink size={12} className="text-gray-400 shrink-0 mt-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
