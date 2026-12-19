"use client";
import React, { useState, useEffect, useRef } from 'react';
import { 
  Sun, 
  Moon, 
  Radio, 
  Activity, 
  Clock, 
  Zap, 
  ShieldAlert, 
  Info, 
  X, 
  Compass,
  Sparkles,
  Layers,
  Sliders,
  GripVertical,
  Bell,
  Repeat,
  Check
} from 'lucide-react';
import {
  calculateSolarPosition as engineSolarPos,
  computeDailySolarSchedule as engineDailySchedule,
  computeOptimalSunWindow,
  computeSpectralBandWindows,
  FITZPATRICK_PROFILES,
  FitzpatrickType,
  getFitzpatrickProfile,
  SPECTRAL_BAND_ORDER,
  SpectralBandId,
} from '../lib/solar/sunExposureEngine';
import {
  alertDispatchEngine,
  AlertPreferences,
  createDefaultSpectralBandAlerts,
  isDefaultUnsetHomeLocation,
} from '../lib/alerts/alertDispatchEngine';
import { SpaceWeatherEngine, SpaceWeatherTelemetry } from '../lib/space/spaceWeatherEngine';

interface SolarPanelProps {
  currentCenter?: { lat: number; lng: number };
  homeLocationConfigured?: boolean;
  onOpenSetupGuide?: () => void;
  onClose: () => void;
}

const FITZPATRICK_TYPES = FITZPATRICK_PROFILES.map((p) => ({
  type: p.numericType,
  letter: p.type,
  name: p.name,
  desc: p.desc,
  baseMinutes: p.baseMinutes,
}));

export function SolarPanel({ currentCenter, homeLocationConfigured, onOpenSetupGuide, onClose }: SolarPanelProps) {
  const needsHomeSetup =
    !currentCenter || (homeLocationConfigured === false && isDefaultUnsetHomeLocation(currentCenter));
  const lat = currentCenter ? currentCenter.lat : 0;
  const lon = currentCenter ? currentCenter.lng : 0;

  const [activeTab, setActiveTab] = useState<'photobiology' | 'space_weather' | 'schedule'>('photobiology');
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(() => alertDispatchEngine.getPreferences());
  const selectedSkinType = getFitzpatrickProfile(alertPrefs.solar.skinType).numericType;
  const setSelectedSkinType = (num: number) => {
    const profile = getFitzpatrickProfile(num);
    alertDispatchEngine.updatePreferences({
      solar: { ...alertDispatchEngine.getPreferences().solar, skinType: profile.type },
    });
  };
  const [currentTime, setCurrentTime] = useState(new Date());
  const [liveSpaceWeather, setLiveSpaceWeather] = useState<SpaceWeatherTelemetry | null>(null);
  const [spaceWeatherBusy, setSpaceWeatherBusy] = useState(false);

  const loadLiveSpaceWeather = async (forceRefresh = false) => {
    setSpaceWeatherBusy(true);
    try {
      const data = await SpaceWeatherEngine.fetchLiveTelemetry(forceRefresh);
      setLiveSpaceWeather(data);
    } finally {
      setSpaceWeatherBusy(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'space_weather' && !liveSpaceWeather) {
      loadLiveSpaceWeather(false);
    }
  }, [activeTab]);

  useEffect(() => {
    setAlertPrefs(alertDispatchEngine.getPreferences());
    return alertDispatchEngine.subscribePreferences((next) => setAlertPrefs({ ...next }));
  }, []);

  // Window sizing & position state
  const [size, setSize] = useState({ width: 440, height: 580 });
  const [position, setPosition] = useState({ x: 100, y: 70 });
  const [isDragging, setIsDragging] = useState(false);
  const [activeResizeDir, setActiveResizeDir] = useState<string | null>(null);

  const sizeRef = useRef(size);
  sizeRef.current = size;
  const posRef = useRef(position);
  posRef.current = position;

  // Initialize responsive size & position based on window, and clamp on window resize
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Responsive initial size
    const initialW = Math.min(480, Math.max(340, Math.floor(vw * 0.36)));
    const initialH = Math.min(680, Math.max(420, Math.floor(vh * 0.72)));

    // Position nicely on screen (avoiding pushing off edge on smaller displays)
    const initialX = Math.max(16, Math.min(vw - initialW - 20, Math.floor(vw * 0.48)));
    const initialY = Math.max(64, Math.min(vh - initialH - 20, 75));

    setSize({ width: initialW, height: initialH });
    setPosition({ x: initialX, y: initialY });

    const handleWindowResize = () => {
      const curVw = window.innerWidth;
      const curVh = window.innerHeight;

      setSize(prev => {
        const w = Math.min(prev.width, Math.max(320, curVw - 24));
        const h = Math.min(prev.height, Math.max(260, curVh - 32));
        return { width: w, height: h };
      });

      setPosition(prev => {
        const curW = Math.min(sizeRef.current.width, curVw - 24);
        const curH = Math.min(sizeRef.current.height, curVh - 32);
        const maxX = Math.max(10, curVw - curW - 10);
        const maxY = Math.max(10, curVh - curH - 10);
        return {
          x: Math.max(10, Math.min(prev.x, maxX)),
          y: Math.max(10, Math.min(prev.y, maxY))
        };
      });
    };

    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  // Header drag handler
  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('select')) {
      return;
    }
    e.preventDefault();
    setIsDragging(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const startPosX = posRef.current.x;
    const startPosY = posRef.current.y;

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const currentW = sizeRef.current.width;
      const maxX = Math.max(0, vw - currentW);
      const maxY = Math.max(0, vh - 45);

      const nextX = Math.max(0, Math.min(maxX, startPosX + dx));
      const nextY = Math.max(0, Math.min(maxY, startPosY + dy));

      setPosition({ x: nextX, y: nextY });
    };

    const onPointerUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // 8-way resize handler
  const handleResizeStart = (dir: string, e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveResizeDir(dir);

    const startX = e.clientX;
    const startY = e.clientY;
    const startW = sizeRef.current.width;
    const startH = sizeRef.current.height;
    const startPosX = posRef.current.x;
    const startPosY = posRef.current.y;

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const minW = 320;
      const maxW = Math.max(minW, vw - 16);
      const minH = 260;
      const maxH = Math.max(minH, vh - 16);

      let newW = startW;
      let newH = startH;
      let newX = startPosX;
      let newY = startPosY;

      if (dir.includes('e')) {
        newW = Math.min(maxW, Math.max(minW, startW + dx));
        if (newX + newW > vw) {
          newW = Math.max(minW, vw - newX);
        }
      } else if (dir.includes('w')) {
        const proposedW = startW - dx;
        newW = Math.min(maxW, Math.max(minW, proposedW));
        newX = startPosX + (startW - newW);
        if (newX < 0) {
          newW = Math.min(maxW, Math.max(minW, newW + newX));
          newX = 0;
        }
      }

      if (dir.includes('s')) {
        newH = Math.min(maxH, Math.max(minH, startH + dy));
        if (newY + newH > vh) {
          newH = Math.max(minH, vh - newY);
        }
      } else if (dir.includes('n')) {
        const proposedH = startH - dy;
        newH = Math.min(maxH, Math.max(minH, proposedH));
        newY = startPosY + (startH - newH);
        if (newY < 0) {
          newH = Math.min(maxH, Math.max(minH, newH + newY));
          newY = 0;
        }
      }

      setSize({ width: Math.round(newW), height: Math.round(newH) });
      setPosition({ x: Math.round(newX), y: Math.round(newY) });
    };

    const onPointerUp = () => {
      setActiveResizeDir(null);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };


  // Update clock every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Compute solar position and optical parameters via shared sunExposureEngine
  const calculateSolarPosition = (latitude: number, longitude: number, date: Date) => {
    const r = engineSolarPos(latitude, longitude, date, 0);
    return {
      elevation: r.elevation,
      zenith: r.zenith,
      airMass: r.airMass,
      estimatedUVI: r.clearSkyUVI,
    };
  };

  // Compute full diurnal schedule of window crossing times
  const computeDailySchedule = (latitude: number, longitude: number, date: Date) => {
    return engineDailySchedule(latitude, longitude, date);
  };

  const pos = calculateSolarPosition(lat, lon, currentTime);
  const schedule = computeDailySchedule(lat, lon, currentTime);
  const sunWindow = computeOptimalSunWindow({
    lat,
    lon,
    skinType: alertPrefs.solar.skinType as FitzpatrickType,
    preWindowLeadMinutes: alertPrefs.solar.preWindowLeadMinutes,
    closingWarningMinutes: alertPrefs.solar.closingWarningMinutes,
    now: currentTime,
  });
  const sunRule = alertPrefs.rules.optimal_sun_window;
  const sunCompletedToday = alertDispatchEngine.isSunCompletedToday();
  const bandWindows = computeSpectralBandWindows({
    lat,
    lon,
    preWindowLeadMinutes: alertPrefs.solar.preWindowLeadMinutes,
    closingWarningMinutes: alertPrefs.solar.closingWarningMinutes,
    now: currentTime,
  });
  const defaultBandCfgs = createDefaultSpectralBandAlerts();
  const bandConfigs = alertPrefs.solar.spectralBands || defaultBandCfgs;
  const armedBandCount = SPECTRAL_BAND_ORDER.filter((b) => bandConfigs[b]?.enabled).length;
  const allBandsArmed = armedBandCount === SPECTRAL_BAND_ORDER.length;
  const sharedRepeatInterval = SPECTRAL_BAND_ORDER.every(
    (b) =>
      bandConfigs[b]?.enabled &&
      (bandConfigs[b]?.reminderEnabled ? bandConfigs[b]?.intervalMinutes : 0) ===
        (bandConfigs.nir?.reminderEnabled ? bandConfigs.nir?.intervalMinutes : 0)
  )
    ? bandConfigs.nir?.reminderEnabled
      ? bandConfigs.nir?.intervalMinutes
      : 0
    : null;

  const formatTime = (d: Date | null) => {
    if (!d) return 'None (Seasonal)';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Determine current active phase
  let currentPhaseTitle = 'Nocturnal Restoration';
  let currentPhaseDesc = 'Pineal gland actively synthesizing melatonin. Zero blue light recommended.';
  let currentBadgeColor = 'text-purple-400 bg-purple-950/60 border-purple-500/40';

  if (pos.elevation >= 35) {
    currentPhaseTitle = 'Active UVB Synthesis Window';
    currentPhaseDesc = 'Atmospheric ozone penetration allows 290-315nm UVB photons to trigger vitamin D3 production.';
    currentBadgeColor = 'text-amber-400 bg-amber-950/60 border-amber-500/40';
  } else if (pos.elevation >= 15) {
    currentPhaseTitle = 'UVA & Nitric Oxide Mobilization';
    currentPhaseDesc = '315-400nm UVA releases endothelial nitric oxide stores into circulation, lowering blood pressure.';
    currentBadgeColor = 'text-yellow-400 bg-yellow-950/60 border-yellow-500/40';
  } else if (pos.elevation >= 10) {
    currentPhaseTitle = 'Circadian Blue Entrainment';
    currentPhaseDesc = '460-490nm photons activate ipRGC melanopsin receptors to stimulate cortisol and lock circadian rhythm.';
    currentBadgeColor = 'text-cyan-400 bg-cyan-950/60 border-cyan-500/40';
  } else if (pos.elevation >= 0) {
    currentPhaseTitle = 'NIR Mitochondrial Melatonin Priming';
    currentPhaseDesc = '700-1400nm Near-Infrared penetrates deeply into mitochondria to prime Cytochrome c Oxidase.';
    currentBadgeColor = 'text-rose-400 bg-rose-950/60 border-rose-500/40';
  }

  // Calculate safe exposure minutes for selected skin type
  const activeSkin = FITZPATRICK_TYPES.find(s => s.type === selectedSkinType) || FITZPATRICK_TYPES[2];
  const adjustedExposureMins = pos.estimatedUVI > 0.5
    ? Math.max(5, Math.round((activeSkin.baseMinutes * 6) / Math.max(1, pos.estimatedUVI)))
    : activeSkin.baseMinutes * 2;

  return (
    <div 
      style={{
        width: `${size.width}px`,
        height: `${size.height}px`,
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        userSelect: isDragging || activeResizeDir ? 'none' : 'auto'
      }}
      className="fixed top-0 left-0 bg-[#040914]/95 backdrop-blur-2xl border border-amber-500/45 rounded-2xl shadow-[0_14px_45px_rgba(245,158,11,0.28)] text-white font-mono text-xs overflow-hidden flex flex-col z-40 group"
    >
      {/* 8-Way Resize Handles */}
      <div 
        onPointerDown={(e) => handleResizeStart('n', e)} 
        className="absolute top-0 left-3 right-3 h-2 -translate-y-1 cursor-ns-resize z-50 hover:bg-amber-500/20 transition-colors" 
        title="Resize height"
      />
      <div 
        onPointerDown={(e) => handleResizeStart('s', e)} 
        className="absolute bottom-0 left-3 right-3 h-2 translate-y-1 cursor-ns-resize z-50 hover:bg-amber-500/20 transition-colors" 
        title="Resize height"
      />
      <div 
        onPointerDown={(e) => handleResizeStart('w', e)} 
        className="absolute left-0 top-3 bottom-3 w-2 -translate-x-1 cursor-ew-resize z-50 hover:bg-amber-500/20 transition-colors" 
        title="Resize width"
      />
      <div 
        onPointerDown={(e) => handleResizeStart('e', e)} 
        className="absolute right-0 top-3 bottom-3 w-2 translate-x-1 cursor-ew-resize z-50 hover:bg-amber-500/20 transition-colors" 
        title="Resize width"
      />
      <div 
        onPointerDown={(e) => handleResizeStart('nw', e)} 
        className="absolute top-0 left-0 w-3.5 h-3.5 -translate-x-1 -translate-y-1 cursor-nwse-resize z-50 hover:bg-amber-500/40 rounded-tl transition-colors" 
        title="Resize top-left"
      />
      <div 
        onPointerDown={(e) => handleResizeStart('ne', e)} 
        className="absolute top-0 right-0 w-3.5 h-3.5 translate-x-1 -translate-y-1 cursor-nesw-resize z-50 hover:bg-amber-500/40 rounded-tr transition-colors" 
        title="Resize top-right"
      />
      <div 
        onPointerDown={(e) => handleResizeStart('sw', e)} 
        className="absolute bottom-0 left-0 w-3.5 h-3.5 -translate-x-1 translate-y-1 cursor-nesw-resize z-50 hover:bg-amber-500/40 rounded-bl transition-colors" 
        title="Resize bottom-left"
      />
      <div 
        onPointerDown={(e) => handleResizeStart('se', e)} 
        className="absolute bottom-0 right-0 w-4 h-4 translate-x-1 translate-y-1 cursor-nwse-resize z-50 hover:bg-amber-500/40 rounded-br transition-colors" 
        title="Resize bottom-right"
      />

      {/* Header - Draggable */}
      <div 
        onPointerDown={handleDragStart}
        className="bg-amber-950/60 px-3.5 py-2.5 border-b border-amber-600/50 flex justify-between items-center cursor-grab active:cursor-grabbing select-none transition-colors hover:bg-amber-950/80"
      >
        <div className="flex items-center gap-2 text-amber-400 font-bold tracking-wider text-xs sm:text-sm min-w-0">
          <GripVertical size={15} className="text-amber-500/60 shrink-0" />
          <Sun size={17} className="text-amber-400 animate-spin-slow shrink-0" />
          <span className="leading-tight">SOLAR &amp; SPACE WEATHER</span>
        </div>
        <button 
          onClick={onClose} 
          className="text-gray-400 hover:text-white transition-colors ml-2 p-0.5 rounded hover:bg-white/10 shrink-0"
          title="Close Solar Panel"
        >
          <X size={15} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-amber-900/50 bg-black/50 text-[11px]">
        <button
          onClick={() => setActiveTab('photobiology')}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 transition-colors ${activeTab === 'photobiology' ? 'bg-amber-950/40 text-amber-300 border-b-2 border-amber-400 font-bold' : 'text-gray-400 hover:text-gray-200'}`}
        >
          <Sparkles size={12} /> SPECTRAL BANDS
        </button>
        <button
          onClick={() => setActiveTab('schedule')}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 transition-colors ${activeTab === 'schedule' ? 'bg-amber-950/40 text-amber-300 border-b-2 border-amber-400 font-bold' : 'text-gray-400 hover:text-gray-200'}`}
        >
          <Clock size={12} /> DIURNAL TIMES
        </button>
        <button
          onClick={() => setActiveTab('space_weather')}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 transition-colors ${activeTab === 'space_weather' ? 'bg-amber-950/40 text-amber-300 border-b-2 border-amber-400 font-bold' : 'text-gray-400 hover:text-gray-200'}`}
        >
          <Radio size={12} /> SOLAR RF & NOAA
        </button>
      </div>

      {/* Body */}
      <div className="p-3.5 space-y-3.5 flex-1 min-h-0 overflow-y-auto">
        {needsHomeSetup && (
          <div className="p-3 rounded-lg bg-amber-950/50 border border-amber-500/60 flex items-center justify-between gap-2 text-[11px]">
            <div className="text-amber-200 leading-snug">
              Home Location is not set yet. Set your location so solar angles and Sun Windows reflect where you actually live.
            </div>
            {onOpenSetupGuide && (
              <button
                type="button"
                onClick={onOpenSetupGuide}
                className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold shrink-0 transition-colors"
              >
                Set Home
              </button>
            )}
          </div>
        )}
        {/* Real-time Solar Gauge Overview */}
        <div className="p-3 bg-gradient-to-br from-amber-950/30 to-black border border-amber-800/40 rounded-lg space-y-2">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-gray-400 flex items-center gap-1">
              <Compass size={11} className="text-amber-400" /> COORDINATES:
            </span>
            <span className="text-amber-300 font-bold">
              {lat.toFixed(4)}°, {lon.toFixed(4)}°
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-amber-900/30 text-center">
            <div className="p-1.5 bg-black/60 rounded border border-amber-900/40">
              <div className="text-[10px] text-gray-400">ELEVATION</div>
              <div className="text-sm font-bold text-amber-300">{pos.elevation.toFixed(1)}°</div>
            </div>
            <div className="p-1.5 bg-black/60 rounded border border-amber-900/40">
              <div className="text-[10px] text-gray-400">EST. UV INDEX</div>
              <div className="text-sm font-bold text-yellow-400">{pos.estimatedUVI.toFixed(1)}</div>
            </div>
            <div className="p-1.5 bg-black/60 rounded border border-amber-900/40">
              <div className="text-[10px] text-gray-400">AIR MASS (AM)</div>
              <div className="text-sm font-bold text-cyan-300">{pos.airMass > 0 ? pos.airMass : 'N/A'}</div>
            </div>
          </div>

          {/* Current Biological Phase Badge */}
          <div className={`mt-2 p-2 rounded border ${currentBadgeColor} space-y-1`}>
            <div className="flex justify-between items-center">
              <span className="font-bold text-[11px] uppercase">{currentPhaseTitle}</span>
              <span className="text-[10px] opacity-80">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <p className="text-[10px] text-gray-300 leading-relaxed">{currentPhaseDesc}</p>
          </div>
        </div>

        {/* TAB 1: SPECTRAL PHOTOBIOLOGY BANDS */}
        {activeTab === 'photobiology' && (
          <div className="space-y-2">
            {/* Sun Window Alerts & Recurring Reminders */}
            <div className="p-2.5 bg-amber-950/25 border border-amber-700/60 rounded-lg space-y-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-amber-300 font-bold flex items-center gap-1.5">
                  <Bell size={12} /> OPTIMAL SUN WINDOW ALERTS
                </span>
                <button
                  type="button"
                  onClick={() => alertDispatchEngine.updateRule('optimal_sun_window', { enabled: !sunRule?.enabled })}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                    sunRule?.enabled
                      ? 'bg-amber-500 text-black border-amber-300'
                      : 'bg-slate-900 border-slate-700 text-gray-400'
                  }`}
                >
                  {sunRule?.enabled ? 'ARMED' : 'MUTED'}
                </button>
              </div>
              <div className="flex justify-between items-center text-[10px] text-gray-300">
                <span>Window: <strong className="text-white">{sunWindow.windowRangeLabel}</strong></span>
                <span className="text-amber-300 font-bold">~{sunWindow.recommendedMinutes}m rec</span>
              </div>
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="text-gray-400 flex items-center gap-1">
                  <Repeat size={11} className="text-amber-400" /> Remind:
                </span>
                <div className="flex gap-1">
                  {[0, 10, 15, 30, 60].map((m) => {
                    const active = m === 0 ? !sunRule?.reminder?.enabled : Boolean(sunRule?.reminder?.enabled && sunRule?.reminder?.intervalMinutes === m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          alertDispatchEngine.updateRuleReminder(
                            'optimal_sun_window',
                            m === 0 ? { enabled: false } : { enabled: true, intervalMinutes: m }
                          )
                        }
                        className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer ${
                          active ? 'bg-amber-950 border-amber-400 text-amber-200' : 'bg-black/60 border-gray-800 text-gray-400'
                        }`}
                      >
                        {m === 0 ? 'Off' : `${m}m`}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  sunCompletedToday
                    ? alertDispatchEngine.clearSunExposureCompleteToday()
                    : alertDispatchEngine.markSunExposureCompleteToday()
                }
                className={`w-full py-1.5 rounded text-[10px] font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  sunCompletedToday
                    ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                    : 'bg-amber-500 hover:bg-amber-400 border-amber-300 text-black'
                }`}
              >
                <Check size={12} />
                <span>{sunCompletedToday ? 'Sun Exposure Completed Today (Reset)' : 'Got My Sun Today'}</span>
              </button>
            </div>

            {/* All-Bands Master Header & Quick Recurring Bar */}
            <div className="pt-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                  <Layers size={12} />
                  <span>ACTIVE SOLAR FREQUENCY BANDS</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-600/50 text-amber-200 text-[9px]">
                    {armedBandCount}/4 ARMED
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="btn-toggle-all-spectral-bands"
                  onClick={() =>
                    alertDispatchEngine.setAllSpectralBandAlerts({ enabled: !allBandsArmed })
                  }
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer transition-colors ${
                    allBandsArmed
                      ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                      : 'bg-amber-950/60 hover:bg-amber-900/70 border-amber-500/70 text-amber-200'
                  }`}
                >
                  {allBandsArmed ? 'Mute All Bands' : 'Alert All Bands'}
                </button>
              </div>

              <div className="px-2 py-1.5 rounded-lg bg-black/50 border border-amber-900/40 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                <span className="text-gray-400 flex items-center gap-1">
                  <Repeat size={11} className="text-amber-400" /> All Bands Repeat:
                </span>
                <div className="flex items-center gap-1">
                  {[
                    { label: 'Once', value: 0 },
                    { label: '15m', value: 15 },
                    { label: '30m', value: 30 },
                    { label: '60m', value: 60 },
                  ].map((opt) => {
                    const active = sharedRepeatInterval === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        data-testid={`btn-all-bands-repeat-${opt.value}`}
                        onClick={() =>
                          alertDispatchEngine.setAllSpectralBandAlerts(
                            opt.value === 0
                              ? { enabled: true, reminderEnabled: false, intervalMinutes: 0 }
                              : { enabled: true, reminderEnabled: true, intervalMinutes: opt.value }
                          )
                        }
                        className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer ${
                          active
                            ? 'bg-amber-500 text-black border-amber-300'
                            : 'bg-slate-900 border-slate-700 text-gray-300 hover:border-amber-500/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {SPECTRAL_BAND_ORDER.map((bandId: SpectralBandId) => {
              const win = bandWindows[bandId];
              const cfg = bandConfigs[bandId] || defaultBandCfgs[bandId];
              const isOpenNow = win.status === 'open' || win.status === 'closing_soon';
              const bandDoneToday = alertDispatchEngine.isSpectralBandCompletedToday(bandId);

              const themeMap: Record<
                SpectralBandId,
                {
                  activeCard: string;
                  dot: string;
                  title: string;
                  activeBadge: string;
                  activeRepeat: string;
                }
              > = {
                nir: {
                  activeCard: 'bg-rose-950/30 border-rose-600/60',
                  dot: 'bg-rose-500',
                  title: 'text-rose-300',
                  activeBadge: 'bg-rose-900/70 text-rose-200 border border-rose-500/50',
                  activeRepeat: 'bg-rose-950 border-rose-400 text-rose-200',
                },
                blue: {
                  activeCard: 'bg-cyan-950/30 border-cyan-600/60',
                  dot: 'bg-cyan-400',
                  title: 'text-cyan-300',
                  activeBadge: 'bg-cyan-900/70 text-cyan-200 border border-cyan-500/50',
                  activeRepeat: 'bg-cyan-950 border-cyan-400 text-cyan-200',
                },
                uva: {
                  activeCard: 'bg-yellow-950/30 border-yellow-600/60',
                  dot: 'bg-yellow-400',
                  title: 'text-yellow-300',
                  activeBadge: 'bg-yellow-900/70 text-yellow-200 border border-yellow-500/50',
                  activeRepeat: 'bg-yellow-950 border-yellow-400 text-yellow-200',
                },
                uvb: {
                  activeCard: 'bg-amber-950/40 border-amber-500/80 shadow-[0_0_10px_rgba(245,158,11,0.2)]',
                  dot: isOpenNow ? 'bg-amber-400 animate-ping' : 'bg-amber-400',
                  title: 'text-amber-300',
                  activeBadge: 'bg-amber-500 text-black font-extrabold border border-amber-300',
                  activeRepeat: 'bg-amber-950 border-amber-400 text-amber-200',
                },
              };
              const th = themeMap[bandId];

              const statusText =
                win.status === 'closing_soon'
                  ? `CLOSING (${win.minutesUntilClose}m)`
                  : win.status === 'open'
                    ? 'ACTIVE'
                    : win.status === 'pre_window'
                      ? `SOON (${win.minutesUntilOpen}m)`
                      : win.status === 'before_window'
                        ? 'UPCOMING'
                        : win.status === 'passed'
                          ? 'ENDED'
                          : 'SEASONAL';

              const timingHint =
                isOpenNow && win.minutesUntilClose !== null
                  ? `${win.minutesUntilClose >= 60 ? `${Math.floor(win.minutesUntilClose / 60)}h ${win.minutesUntilClose % 60}m` : `${win.minutesUntilClose}m`} left`
                  : (win.status === 'before_window' || win.status === 'pre_window') && win.minutesUntilOpen !== null
                    ? `Starts in ${win.minutesUntilOpen >= 60 ? `${Math.floor(win.minutesUntilOpen / 60)}h ${win.minutesUntilOpen % 60}m` : `${win.minutesUntilOpen}m`}`
                    : win.durationMinutes > 0
                      ? `${Math.floor(win.durationMinutes / 60)}h ${win.durationMinutes % 60}m window`
                      : null;

              const currentRepeatVal = cfg.reminderEnabled ? cfg.intervalMinutes : 0;

              return (
                <div
                  key={bandId}
                  data-testid={`spectral-band-card-${bandId}`}
                  className={`p-2.5 rounded-lg border space-y-1.5 transition-all ${
                    isOpenNow ? th.activeCard : 'bg-black/50 border-gray-800'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`w-2 h-2 rounded-full inline-block shrink-0 ${th.dot}`} />
                        <span className={`font-bold text-[11px] ${th.title}`}>{win.name}</span>
                      </div>
                      <div className="text-[10px] text-gray-400">{win.benefit}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                        isOpenNow ? th.activeBadge : 'bg-gray-800/90 text-gray-400 border border-gray-700'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>

                  {/* Time Period Window Row */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded bg-black/50 border border-white/5 text-[10px]">
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <Clock size={11} className="text-amber-400 shrink-0" />
                      <span>Period: <strong className="text-white">{win.rangeLabel}</strong></span>
                    </span>
                    {timingHint && <span className="text-gray-400">{timingHint}</span>}
                  </div>

                  {/* Individual Band Alert & Recurring Interval Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5 text-[10px]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid={`band-alert-toggle-${bandId}`}
                        onClick={() =>
                          alertDispatchEngine.updateSpectralBandAlert(bandId, { enabled: !cfg.enabled })
                        }
                        className={`px-2 py-0.5 rounded border font-bold flex items-center gap-1 cursor-pointer ${
                          cfg.enabled
                            ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-gray-400 hover:text-white'
                        }`}
                      >
                        <Bell size={10} />
                        <span>{cfg.enabled ? 'Alert ON' : 'Alert OFF'}</span>
                      </button>
                      {cfg.enabled && (
                        <button
                          type="button"
                          onClick={() =>
                            bandDoneToday
                              ? alertDispatchEngine.clearSpectralBandCompletedToday(bandId)
                              : alertDispatchEngine.markSpectralBandCompletedToday(bandId)
                          }
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer ${
                            bandDoneToday
                              ? 'bg-emerald-900/60 border-emerald-400 text-emerald-200'
                              : 'bg-slate-900 border-slate-700 text-gray-300 hover:border-emerald-500'
                          }`}
                          title="Pause alerts for this band for the rest of today"
                        >
                          {bandDoneToday ? '✓ Done Today' : '✓ Done'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Repeat:</span>
                      {[
                        { label: 'Once', value: 0 },
                        { label: '15m', value: 15 },
                        { label: '30m', value: 30 },
                        { label: '60m', value: 60 },
                      ].map((opt) => {
                        const active = cfg.enabled && currentRepeatVal === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            data-testid={`band-repeat-${bandId}-${opt.value}`}
                            onClick={() =>
                              alertDispatchEngine.updateSpectralBandAlert(
                                bandId,
                                opt.value === 0
                                  ? { enabled: true, reminderEnabled: false, intervalMinutes: 0 }
                                  : { enabled: true, reminderEnabled: true, intervalMinutes: opt.value }
                              )
                            }
                            className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer ${
                              active
                                ? th.activeRepeat
                                : 'bg-black/60 border-gray-800 text-gray-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Fitzpatrick Exposure Calibration */}
            <div className="mt-3 p-2.5 bg-black/70 border border-amber-900/50 rounded-lg space-y-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-gray-300 font-bold flex items-center gap-1">
                  <Sliders size={12} className="text-amber-400" /> SKIN TYPE CALIBRATION:
                </span>
                <select
                  value={selectedSkinType}
                  onChange={(e) => setSelectedSkinType(Number(e.target.value))}
                  className="bg-slate-900 border border-amber-800 rounded px-2 py-0.5 text-amber-300 text-[10px] focus:outline-none"
                >
                  {FITZPATRICK_TYPES.map(ft => (
                    <option key={ft.type} value={ft.type}>{ft.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-between items-center text-[10px] pt-1 border-t border-gray-800">
                <span className="text-gray-400">{activeSkin.desc}</span>
                <span className="text-amber-300 font-bold">Optimal Dose: ~{adjustedExposureMins} min</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DIURNAL TIME WINDOWS */}
        {activeTab === 'schedule' && (
          <div className="space-y-2">
            <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1 mb-1">
              <Clock size={12} /> TODAY&apos;S SOLAR CROSSING WINDOWS
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center p-2 bg-black/60 border border-gray-800 rounded">
                <span className="text-rose-400 font-semibold">Sunrise (NIR Dawn Priming)</span>
                <span className="text-gray-300 font-bold">{formatTime(schedule.sunrise)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-black/60 border border-gray-800 rounded">
                <span className="text-cyan-400 font-semibold">Circadian Blue Start (&gt;10°)</span>
                <span className="text-gray-300 font-bold">{formatTime(schedule.blueStart)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-black/60 border border-gray-800 rounded">
                <span className="text-yellow-400 font-semibold">UVA Window Start (&gt;15°)</span>
                <span className="text-gray-300 font-bold">{formatTime(schedule.uvaStart)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-amber-950/30 border border-amber-800/60 rounded">
                <span className="text-amber-300 font-bold">UVB Window Start (&gt;35°)</span>
                <span className="text-amber-400 font-bold">{formatTime(schedule.uvbStart)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-gradient-to-r from-amber-950/50 to-orange-950/50 border border-amber-500 rounded">
                <span className="text-amber-300 font-extrabold">Solar Zenith (Peak Sun)</span>
                <span className="text-white font-extrabold">{formatTime(schedule.solarZenith)} ({schedule.peakElevation.toFixed(1)}°)</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-amber-950/30 border border-amber-800/60 rounded">
                <span className="text-amber-300 font-bold">UVB Window End (&lt;35°)</span>
                <span className="text-amber-400 font-bold">{formatTime(schedule.uvbEnd)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-black/60 border border-gray-800 rounded">
                <span className="text-yellow-400 font-semibold">UVA Window End (&lt;15°)</span>
                <span className="text-gray-300 font-bold">{formatTime(schedule.uvaEnd)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-black/60 border border-gray-800 rounded">
                <span className="text-cyan-400 font-semibold">Circadian Blue End (&lt;10°)</span>
                <span className="text-gray-300 font-bold">{formatTime(schedule.blueEnd)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-black/60 border border-gray-800 rounded">
                <span className="text-rose-400 font-semibold">Sunset (NIR Dusk Priming)</span>
                <span className="text-gray-300 font-bold">{formatTime(schedule.sunset)}</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SOLAR RF & NOAA SPACE WEATHER (LIVE SWPC) */}
        {activeTab === 'space_weather' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
                <Radio size={12} /> SOLAR RF FLUX &amp; SPACE WEATHER
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                    liveSpaceWeather?.source === 'noaa_swpc_live'
                      ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-gray-400'
                  }`}
                >
                  {liveSpaceWeather?.source === 'noaa_swpc_live' ? 'LIVE NOAA SWPC' : spaceWeatherBusy ? 'SYNCING...' : 'OFFLINE CACHE'}
                </span>
                <button
                  type="button"
                  disabled={spaceWeatherBusy}
                  onClick={() => loadLiveSpaceWeather(true)}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[9px] font-bold text-cyan-300 cursor-pointer disabled:opacity-50"
                >
                  {spaceWeatherBusy ? '...' : 'Refresh'}
                </button>
              </div>
            </div>

            {(() => {
              const sw = liveSpaceWeather || SpaceWeatherEngine.getCurrentTelemetry();
              const kpColor =
                sw.kpIndex >= 7
                  ? 'text-red-400'
                  : sw.kpIndex >= 5
                    ? 'text-amber-400'
                    : 'text-emerald-400';
              const scaleBadgeColor = (val: number) =>
                val >= 4
                  ? 'text-red-400'
                  : val >= 2
                    ? 'text-amber-400'
                    : val === 1
                      ? 'text-cyan-300'
                      : 'text-emerald-400';
              return (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 bg-black/70 border border-amber-900/50 rounded-lg">
                      <div className="text-[10px] text-gray-400">10.7cm SOLAR FLUX (2800 MHz)</div>
                      <div className="text-lg font-bold text-amber-300 mt-1">
                        {sw.solarFlux107Sfu !== null ? `${sw.solarFlux107Sfu} sfu` : '— sfu'}
                      </div>
                      <div className="text-[9px] text-gray-500 mt-0.5">
                        Solar Wind: {sw.solarWindSpeedKmS} km/s
                      </div>
                    </div>
                    <div className="p-2.5 bg-black/70 border border-amber-900/50 rounded-lg">
                      <div className="text-[10px] text-gray-400">PLANETARY K-INDEX (Kp)</div>
                      <div className={`text-lg font-bold mt-1 ${kpColor}`}>
                        {sw.kpIndex.toFixed(1)} ({sw.gScale >= 1 ? `G${sw.gScale} Storm` : 'Quiet'})
                      </div>
                      <div className="text-[9px] text-gray-500 mt-0.5">
                        {sw.stormTitle}
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 bg-black/70 border border-cyan-900/50 rounded-lg space-y-2">
                    <div className="text-[11px] text-cyan-300 font-bold flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1">
                        <Activity size={12} /> NOAA SPACE WEATHER SCALES
                      </span>
                      <span className="text-[9px] text-gray-500">
                        Aurora &gt;{sw.auroraVisibilityLatMin}°N
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                      <div className="p-1 bg-slate-900/90 rounded border border-gray-800">
                        <div className="text-gray-400">RADIO (R)</div>
                        <div className={`font-bold ${scaleBadgeColor(sw.rScale)}`}>{sw.rText}</div>
                      </div>
                      <div className="p-1 bg-slate-900/90 rounded border border-gray-800">
                        <div className="text-gray-400">RADIATION (S)</div>
                        <div className={`font-bold ${scaleBadgeColor(sw.sScale)}`}>{sw.sText}</div>
                      </div>
                      <div className="p-1 bg-slate-900/90 rounded border border-gray-800">
                        <div className="text-gray-400">GEOMAGNETIC (G)</div>
                        <div className={`font-bold ${scaleBadgeColor(sw.gScale)}`}>{sw.gText}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 bg-amber-950/20 border border-amber-800/40 rounded-lg space-y-1">
                    <div className="text-[10px] text-amber-300 font-bold flex items-center gap-1">
                      <Zap size={11} /> HF PROPAGATION (3 - 30 MHz):
                    </div>
                    <p className="text-[10px] text-gray-300 leading-relaxed">{sw.hfSummary}</p>
                    <p className="text-[9px] text-gray-500">
                      GNSS Drift Estimate: ±{sw.gnssDriftMeters.toFixed(1)}m • Updated {new Date(sw.observedAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="bg-black/80 px-3.5 py-2 border-t border-amber-950/60 flex justify-between items-center text-[10px] text-gray-500 select-none">
        <span>MindWave &amp; Sphinx Solar Engine</span>
        <div className="flex items-center gap-2">
          <span>Photobiology &amp; RF Telemetry</span>
          <div 
            onPointerDown={(e) => handleResizeStart('se', e)}
            className="cursor-nwse-resize text-amber-500/40 hover:text-amber-400 p-0.5"
            title="Resize"
          >
            <svg width="8" height="8" viewBox="0 0 8 8" className="fill-current">
              <circle cx="7" cy="7" r="1" />
              <circle cx="7" cy="3.5" r="1" />
              <circle cx="3.5" cy="7" r="1" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
