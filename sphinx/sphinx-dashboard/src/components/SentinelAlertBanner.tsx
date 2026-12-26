"use client";
import React, { useEffect, useState } from 'react';
import { tacticalSentinel, SentinelAlert } from '../lib/sentinel/TacticalSentinelService';
import { alertDispatchEngine } from '../lib/alerts/alertDispatchEngine';
import { Volume2, VolumeX, X, Eye, Bell, Sparkles, Clock, Check, ChevronLeft, ChevronRight, Sun } from 'lucide-react';

interface SentinelAlertBannerProps {
  onJumpTo?: (lat: number, lon: number, zoom?: number) => void;
  onInspectAlert?: (alert: SentinelAlert) => void;
  onOpenAlertsCenter?: () => void;
  onAskMaya?: (alert: SentinelAlert) => void;
}

function getCategoryMeta(type: SentinelAlert['type']): { icon: string; label: string } {
  switch (type) {
    case 'optimal_sun_window':
      return { icon: '☀️', label: 'Solar Exposure' };
    case 'circadian_sunrise_sunset':
      return { icon: '🌅', label: 'Circadian Anchor' };
    case 'uv_burn_risk':
      return { icon: '🕶️', label: 'UV Risk' };
    case 'space_weather':
      return { icon: '🛰️', label: 'Space Weather' };
    case 'wildfire_vector':
      return { icon: '🔥', label: 'Wildfire Vector' };
    case 'fire_spread_risk':
      return { icon: '🌬️', label: 'Fire Spread' };
    case 'earthquake_seismic':
      return { icon: '🌋', label: 'Seismic Event' };
    case 'natural_disaster':
      return { icon: '🌪️', label: 'Natural Disaster' };
    case 'lightning_strike':
      return { icon: '⚡', label: 'Lightning' };
    case 'weather_update':
      return { icon: '🌤️', label: 'Weather Update' };
    case 'air_quality':
      return { icon: '🌬️', label: 'Air Quality' };
    case 'severe_weather':
      return { icon: '🌩️', label: 'Severe Weather' };
    case 'flood_dam_risk':
      return { icon: '🌊', label: 'Flood & Dam' };
    case 'cbrn_hazard':
      return { icon: '☢️', label: 'CBRN Hazard' };
    case 'toxic_chemical_site':
      return { icon: '🧪', label: 'Toxic Hazard' };
    case 'aircraft_proximity':
      return { icon: '✈️', label: 'Airspace' };
    case 'aircraft_loiter':
      return { icon: '🛸', label: 'ISR Loiter' };
    case 'drone_proximity':
      return { icon: '🚁', label: 'Drone Activity' };
    case 'drone_dock_activity':
      return { icon: '📡', label: 'Drone Dock' };
    case 'aviation_facility':
      return { icon: '🛫', label: 'Airfield' };
    case 'maritime_ais':
      return { icon: '🚢', label: 'Maritime AIS' };
    case 'crime_hotspot':
      return { icon: '🚨', label: 'Security Alert' };
    case 'alpr_camera':
      return { icon: '📸', label: 'Surveillance' };
    case 'geofence_breach':
      return { icon: '🛡️', label: 'Geofence' };
    case 'acoustic_event':
      return { icon: '🔊', label: 'Acoustic Event' };
    case 'cyber_attack':
      return { icon: '☣️', label: 'Cyber Alert' };
    case 'road_closure':
      return { icon: '🚧', label: 'Road Closure' };
    case 'community_report':
      return { icon: '📣', label: 'Field Report' };
    case 'grid_outage':
      return { icon: '🔌', label: 'Grid Outage' };
    case 'power_infrastructure':
      return { icon: '🏭', label: 'Power Grid' };
    case 'cell_tower_signal':
      return { icon: '📶', label: 'RF Signal' };
    case 'subsea_datacenter':
      return { icon: '🌐', label: 'Infrastructure' };
    case 'military_defense_asset':
      return { icon: '🎖️', label: 'Defense Asset' };
    case 'emergency_medical':
      return { icon: '🏥', label: 'Emergency Aid' };
    case 'water_spring_foraging':
      return { icon: '💧', label: 'Water Source' };
    case 'outdoor_recreation':
      return { icon: '🏕️', label: 'Terrain Waypoint' };
    case 'atlas_obscura':
      return { icon: '🧭', label: 'Field Waypoint' };
    default:
      return { icon: '⚠️', label: 'Tactical Advisory' };
  }
}

function getCardTheme(alert: SentinelAlert) {
  if (alert.type === 'optimal_sun_window') {
    return {
      card: 'bg-[#070b14]/95 border-amber-400/60 shadow-[0_14px_40px_rgba(245,158,11,0.28)]',
      iconBox: 'bg-amber-500/15 border-amber-400/40',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
      categoryText: 'text-amber-300',
    };
  }
  if (alert.type === 'weather_update') {
    return {
      card: 'bg-[#050c17]/95 border-sky-400/60 shadow-[0_14px_40px_rgba(56,189,248,0.26)]',
      iconBox: 'bg-sky-500/15 border-sky-400/40',
      badge: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
      categoryText: 'text-sky-300',
    };
  }
  switch (alert.severity) {
    case 'critical':
      return {
        card: 'bg-[#0c0609]/95 border-red-500/75 shadow-[0_14px_42px_rgba(239,68,68,0.4)]',
        iconBox: 'bg-red-500/15 border-red-500/45',
        badge: 'bg-red-500/25 text-red-200 border-red-400/60',
        categoryText: 'text-red-300',
      };
    case 'high':
      return {
        card: 'bg-[#090910]/95 border-amber-500/65 shadow-[0_14px_38px_rgba(245,158,11,0.3)]',
        iconBox: 'bg-amber-500/15 border-amber-500/40',
        badge: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
        categoryText: 'text-amber-300',
      };
    case 'medium':
      return {
        card: 'bg-[#040914]/95 border-cyan-500/60 shadow-[0_14px_38px_rgba(6,182,212,0.28)]',
        iconBox: 'bg-cyan-500/15 border-cyan-400/40',
        badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
        categoryText: 'text-cyan-300',
      };
    default:
      return {
        card: 'bg-[#040914]/95 border-white/20 shadow-[0_14px_36px_rgba(0,0,0,0.65)]',
        iconBox: 'bg-white/5 border-white/15',
        badge: 'bg-slate-800 text-slate-200 border-slate-600',
        categoryText: 'text-slate-300',
      };
  }
}

export const SentinelAlertBanner: React.FC<SentinelAlertBannerProps> = ({
  onJumpTo,
  onInspectAlert,
  onOpenAlertsCenter,
  onAskMaya,
}) => {
  const [alerts, setAlerts] = useState<SentinelAlert[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(tacticalSentinel.getMuted());

  useEffect(() => {
    const unsubscribe = tacticalSentinel.subscribe((newAlerts) => {
      setAlerts(newAlerts);
      setActiveIndex((prev) => (newAlerts.length === 0 ? 0 : Math.min(prev, newAlerts.length - 1)));
    });
    return unsubscribe;
  }, []);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    tacticalSentinel.setMuted(nextMuted);
  };

  if (alerts.length === 0) return null;

  const currentAlert = alerts[activeIndex] || alerts[0];
  const meta = getCategoryMeta(currentAlert.type);
  const theme = getCardTheme(currentAlert);
  const hasDistance = Number.isFinite(currentAlert.distanceMeters) && currentAlert.distanceMeters > 0;
  const rangeLabel =
    currentAlert.distanceMeters >= 1000
      ? `${(currentAlert.distanceMeters / 1000).toFixed(1)} km`
      : `${Math.round(currentAlert.distanceMeters)} m`;
  const timeLabel = new Date(currentAlert.timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div
      data-testid="sentinel-alert-banner"
      className="fixed top-20 sm:top-5 left-1/2 -translate-x-1/2 z-50 w-[min(560px,calc(100vw-24px))] pointer-events-auto transition-all animate-in fade-in slide-in-from-top-4 duration-200 font-sans"
    >
      <div className={`rounded-2xl border backdrop-blur-2xl p-3.5 sm:p-4 flex flex-col gap-2.5 ${theme.card}`}>
        {/* Top Metadata Header Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
            <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 text-base ${theme.iconBox}`}>
              <span>{meta.icon}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`font-mono text-[11px] font-bold uppercase tracking-wider ${theme.categoryText}`}>
                {meta.label}
              </span>
              <span className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${theme.badge}`}>
                {currentAlert.severity}
              </span>
              {hasDistance && (
                <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-200">
                  {rangeLabel}
                </span>
              )}
              <span className="font-mono text-[10px] text-slate-400">
                {timeLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {alerts.length > 1 && (
              <div className="flex items-center rounded-lg bg-white/5 border border-white/10 overflow-hidden">
                <button
                  type="button"
                  data-testid="btn-sentinel-prev"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + alerts.length) % alerts.length)}
                  className="p-1.5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Previous active alert"
                  aria-label="Previous active alert"
                >
                  <ChevronLeft size={12} />
                </button>
                <span className="px-1.5 py-1 border-x border-white/10 text-[10px] font-mono font-bold text-slate-200 tabular-nums select-none">
                  {activeIndex + 1}/{alerts.length}
                </span>
                <button
                  type="button"
                  data-testid="btn-sentinel-next"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % alerts.length)}
                  className="p-1.5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Next active alert"
                  aria-label="Next active alert"
                >
                  <ChevronRight size={12} />
                </button>
              </div>
            )}
            <button
              type="button"
              data-testid="btn-sentinel-mute"
              onClick={toggleMute}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                isMuted
                  ? 'bg-red-950/60 border-red-500/50 text-red-300'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title={isMuted ? 'Unmute Audio Sentinel' : 'Mute Audio Sentinel'}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              data-testid="btn-sentinel-dismiss"
              onClick={() => alertDispatchEngine.acknowledgeAlert(currentAlert.id)}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Acknowledge and dismiss alert"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Full Readable Body (Zero Truncation) */}
        <div className="space-y-1 pl-0.5">
          <h4 className="text-sm font-bold text-white leading-snug whitespace-normal break-words">
            {currentAlert.title}
          </h4>
          <p className="text-xs text-slate-200/90 leading-relaxed whitespace-normal break-words">
            {currentAlert.description}
          </p>
          {currentAlert.actionText && (
            <p className="text-[11px] font-mono text-cyan-300/90 leading-snug pt-0.5">
              Next step: {currentAlert.actionText}
            </p>
          )}
        </div>

        {/* Clean Wrapping Action Footer */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-white/10 font-mono">
          {currentAlert.type === 'optimal_sun_window' && (
            <button
              type="button"
              onClick={() => alertDispatchEngine.markSunExposureCompleteToday()}
              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-[11px] font-bold border border-amber-300 transition-all flex items-center gap-1 cursor-pointer"
              title="Mark today's sun exposure complete and stop reminders"
            >
              <Check size={12} />
              <span>Got My Sun Today</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => alertDispatchEngine.snoozeAlert(currentAlert.id, 15)}
            className="px-2.5 py-1.5 bg-indigo-950/75 hover:bg-indigo-900/85 text-indigo-200 rounded-lg text-[11px] font-semibold border border-indigo-500/40 transition-all flex items-center gap-1 cursor-pointer"
            title="Snooze alert and recurring reminders for 15 minutes"
          >
            <Clock size={12} />
            <span>Snooze 15m</span>
          </button>

          {(() => {
            const isSolar =
              currentAlert.type === 'optimal_sun_window' ||
              currentAlert.type === 'circadian_sunrise_sunset' ||
              currentAlert.type === 'uv_burn_risk';
            const isAq = currentAlert.type === 'air_quality';
            const isWx = currentAlert.type === 'severe_weather' || currentAlert.type === 'weather_update' || isAq;
            const canInspect = Boolean((currentAlert.targetCoords || isSolar || isWx) && (onInspectAlert || onJumpTo));
            if (!canInspect) return null;
            return (
              <button
                type="button"
                data-testid="btn-sentinel-evade"
                onClick={() => {
                  if (onInspectAlert) {
                    onInspectAlert(currentAlert);
                  } else if (currentAlert.targetCoords && onJumpTo) {
                    onJumpTo(currentAlert.targetCoords.lat, currentAlert.targetCoords.lng, 15);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
                  isSolar
                    ? 'bg-amber-950/75 hover:bg-amber-900 text-amber-200 border-amber-500/50'
                    : 'bg-white/5 hover:bg-white/15 text-white border-white/15'
                }`}
                title={isSolar ? 'Open Solar & Vitamin D Photobiology HUD' : isAq ? 'Open Live Air Quality HUD' : isWx ? 'Open Weather HUD & Location' : 'Center map on alert location'}
              >
                {isSolar ? <Sun size={12} /> : <Eye size={12} />}
                <span>{isSolar ? 'Solar HUD' : isAq ? 'Air Quality' : isWx ? 'Weather' : 'View Map'}</span>
              </button>
            );
          })()}

          {onAskMaya && (
            <button
              type="button"
              onClick={() => onAskMaya(currentAlert)}
              className="px-2.5 py-1.5 bg-cyan-950/80 hover:bg-cyan-900 text-cyan-200 rounded-lg text-[11px] font-semibold border border-cyan-500/45 transition-all flex items-center gap-1 cursor-pointer"
              title="Have Maya analyze this alert"
            >
              <Sparkles size={12} />
              <span>Ask Maya</span>
            </button>
          )}

          {onOpenAlertsCenter && (
            <button
              type="button"
              onClick={onOpenAlertsCenter}
              className="ml-auto px-2.5 py-1.5 bg-white/5 hover:bg-white/15 text-slate-200 rounded-lg text-[11px] font-semibold border border-white/15 transition-all flex items-center gap-1 cursor-pointer"
              title="Open Multi-Channel Alert Command Center"
            >
              <Bell size={12} />
              <span>All Alerts</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
