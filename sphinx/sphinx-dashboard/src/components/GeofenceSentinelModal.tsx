// src/components/GeofenceSentinelModal.tsx
// SPHINX Tactical OS // Autonomous Geofence Sentinel & Multi-Vector Alerts Modal
// 100% ZERO-SLIDER RULE ENFORCED: Discrete radius chips, domain toggles, and audio test triggers.

"use client";
import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Shield, ShieldCheck, X, Bell, BellOff, Volume2,
  Compass, Radio, Flame, Zap, CloudLightning, Activity, AlertTriangle,
  CheckCircle2, MapPin, Eye, Play
} from 'lucide-react';
import {
  AutonomousGeofenceEngine,
  TacticalGeofence,
  GeofenceAlert,
  ThreatDomain,
  DISCRETE_RADIUS_OPTIONS,
  AlertSeverity
} from '../lib/geofence/autonomousGeofenceEngine';

interface GeofenceSentinelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyTo?: (lon: number, lat: number, zoom?: number) => void;
}

const DOMAIN_ICONS: Record<ThreatDomain, React.ReactNode> = {
  METEOROLOGICAL: <CloudLightning size={12} className="text-blue-400" />,
  CYBER: <Activity size={12} className="text-purple-400" />,
  GRID_OUTAGE: <Zap size={12} className="text-yellow-400" />,
  WILDFIRE: <Flame size={12} className="text-red-400" />,
  SPACE_WEATHER: <Radio size={12} className="text-cyan-400" />
};

export function GeofenceSentinelModal({
  isOpen,
  onClose,
  onFlyTo
}: GeofenceSentinelModalProps) {
  const [geofences, setGeofences] = useState<TacticalGeofence[]>([]);
  const [alerts, setAlerts] = useState<GeofenceAlert[]>([]);
  const [activeTab, setActiveTab] = useState<'perimeters' | 'alerts'>('perimeters');
  const [audioTesting, setAudioTesting] = useState(false);

  const refreshState = () => {
    setGeofences(AutonomousGeofenceEngine.getGeofences());
    setAlerts(AutonomousGeofenceEngine.getAlerts());
  };

  useEffect(() => {
    if (isOpen) {
      refreshState();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleArm = (id: string) => {
    AutonomousGeofenceEngine.toggleArmGeofence(id);
    refreshState();
  };

  const handleSetRadius = (id: string, radius: number) => {
    AutonomousGeofenceEngine.setRadius(id, radius);
    refreshState();
  };

  const handleToggleDomain = (id: string, domain: ThreatDomain) => {
    AutonomousGeofenceEngine.toggleDomain(id, domain);
    refreshState();
  };

  const handleToggleSound = (id: string) => {
    AutonomousGeofenceEngine.toggleSound(id);
    refreshState();
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    AutonomousGeofenceEngine.acknowledgeAlert(alertId);
    refreshState();
  };

  const handleTestChime = (severity: AlertSeverity = 'WARNING') => {
    setAudioTesting(true);
    AutonomousGeofenceEngine.testChime(severity);
    setTimeout(() => setAudioTesting(false), 600);
  };

  const unacknowledgedCount = alerts.filter(a => !a.acknowledged).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-black/95 border border-cyan-500/40 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.25)] flex flex-col overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-cyan-500/30 bg-neutral-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <ShieldAlert size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide">
                  Autonomous Geofence Sentinel
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/50 font-mono">
                  ACTIVE WATCHDOG
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                Perimeter threat monitoring across storms, blackouts, cyber intrusions, and wildfire fronts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Audio Test Button */}
            <button
              type="button"
              data-testid="btn-test-chime"
              onClick={() => handleTestChime('CRITICAL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition-all ${
                audioTesting
                  ? 'bg-amber-500 text-black border-amber-400 scale-95 shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                  : 'bg-black/60 text-gray-300 border-white/10 hover:border-amber-400/50 hover:text-white'
              }`}
              title="Test Tactical Web Audio Alert Synthesizer"
            >
              <Volume2 size={13} className={audioTesting ? 'animate-bounce text-black' : 'text-amber-400'} />
              <span>TEST CHIME</span>
            </button>

            <button
              type="button"
              data-testid="btn-close-geofence-modal"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="px-5 py-2.5 bg-neutral-900/80 border-b border-white/5 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="tab-perimeters"
              onClick={() => setActiveTab('perimeters')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 border ${
                activeTab === 'perimeters'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                  : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
              }`}
            >
              <Shield size={13} />
              <span>Tactical Perimeters ({geofences.length})</span>
            </button>

            <button
              type="button"
              data-testid="tab-alerts"
              onClick={() => setActiveTab('alerts')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 border ${
                activeTab === 'alerts'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                  : 'bg-black/40 text-gray-400 border-white/5 hover:text-white'
              }`}
            >
              <Bell size={13} />
              <span>Perimeter Breaches</span>
              {unacknowledgedCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-red-600 text-white font-mono animate-pulse">
                  {unacknowledgedCount}
                </span>
              )}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-xs text-gray-400 font-mono">
            <span>ARMED: <strong className="text-emerald-400">{geofences.filter(g => g.isArmed).length}</strong></span>
            <span>DISARMED: <strong className="text-gray-500">{geofences.filter(g => !g.isArmed).length}</strong></span>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'perimeters' ? (
            <div className="space-y-4">
              {geofences.map(geo => (
                <div
                  key={geo.id}
                  className={`p-4 rounded-xl border transition-all ${
                    geo.isArmed
                      ? 'bg-black/70 border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.1)]'
                      : 'bg-black/40 border-white/10 opacity-70'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-white">{geo.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 text-gray-300 border border-white/10 uppercase font-mono">
                          {geo.type.replace('_', ' ')}
                        </span>
                        {geo.activeAlertsCount > 0 && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-600/50 font-mono flex items-center gap-1">
                            <AlertTriangle size={10} />
                            {geo.activeAlertsCount} ACTIVE BREACHES
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 mt-1 font-mono flex items-center gap-2">
                        <span>Coordinates: [{geo.centerCoordinates[0].toFixed(4)}, {geo.centerCoordinates[1].toFixed(4)}]</span>
                        <span>•</span>
                        <span>Radius: <strong className="text-cyan-300">{geo.radiusMiles} mi</strong></span>
                      </div>
                    </div>

                    {/* Actions: Arm/Disarm & Sound & FlyTo */}
                    <div className="flex items-center gap-2">
                      {onFlyTo && (
                        <button
                          type="button"
                          onClick={() => onFlyTo(geo.centerCoordinates[0], geo.centerCoordinates[1], 11)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-400 hover:text-cyan-300 border border-cyan-500/20 text-xs"
                          title="Fly map to perimeter center"
                        >
                          <Compass size={14} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleSound(geo.id)}
                        className={`p-2 rounded-lg border text-xs transition-colors ${
                          geo.soundAlertsEnabled
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50'
                            : 'bg-neutral-900 text-gray-500 border-white/5'
                        }`}
                        title={geo.soundAlertsEnabled ? 'Audio chimes enabled' : 'Audio chimes muted'}
                      >
                        {geo.soundAlertsEnabled ? <Volume2 size={14} /> : <BellOff size={14} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleArm(geo.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          geo.isArmed
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                            : 'bg-neutral-900 hover:bg-neutral-800 text-gray-400 border-white/10'
                        }`}
                      >
                        {geo.isArmed ? 'ARMED' : 'DISARMED'}
                      </button>
                    </div>
                  </div>

                  {/* Discrete Radius Stepper Chips (100% Zero-Slider Rule) */}
                  <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-gray-400 font-mono">PERIMETER RADIUS:</span>
                      <div className="flex gap-1.5">
                        {DISCRETE_RADIUS_OPTIONS.map(rad => (
                          <button
                            key={rad}
                            type="button"
                            onClick={() => handleSetRadius(geo.id, rad)}
                            className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition-all ${
                              geo.radiusMiles === rad
                                ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                                : 'bg-black/60 text-gray-400 border-white/10 hover:text-white'
                            }`}
                          >
                            {rad} mi
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Monitored Threat Domains */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-gray-400 font-mono">VECTORS:</span>
                      {(['METEOROLOGICAL', 'CYBER', 'GRID_OUTAGE', 'WILDFIRE', 'SPACE_WEATHER'] as ThreatDomain[]).map(domain => {
                        const isMonitored = geo.monitoredDomains.includes(domain);
                        return (
                          <button
                            key={domain}
                            type="button"
                            onClick={() => handleToggleDomain(geo.id, domain)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono border flex items-center gap-1 transition-colors ${
                              isMonitored
                                ? 'bg-black/80 text-white border-cyan-500/50'
                                : 'bg-black/20 text-gray-600 border-white/5 line-through'
                            }`}
                          >
                            {DOMAIN_ICONS[domain]}
                            <span>{domain.substring(0, 4)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Alerts Feed Tab */
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="text-center py-12 text-gray-500 text-xs">
                  No active perimeter breaches detected across armed geofences.
                </div>
              ) : (
                alerts.map(alert => (
                  <div
                    key={alert.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      alert.severity === 'CRITICAL'
                        ? 'bg-red-950/20 border-red-500/50'
                        : 'bg-amber-950/20 border-amber-500/40'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border ${
                            alert.severity === 'CRITICAL'
                              ? 'bg-red-950 text-red-300 border-red-600'
                              : 'bg-amber-950 text-amber-300 border-amber-600'
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] text-gray-300 font-mono">
                          {DOMAIN_ICONS[alert.domain]}
                          <span>{alert.domain}</span>
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono">
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {onFlyTo && (
                          <button
                            type="button"
                            onClick={() => onFlyTo(alert.threatCoordinates[0], alert.threatCoordinates[1], 12)}
                            className="text-[10px] px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 flex items-center gap-1"
                          >
                            <MapPin size={10} />
                            <span>Fly to Threat</span>
                          </button>
                        )}
                        {!alert.acknowledged ? (
                          <button
                            type="button"
                            onClick={() => handleAcknowledgeAlert(alert.id)}
                            className="text-[10px] px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
                          >
                            <CheckCircle2 size={11} />
                            <span>Acknowledge</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                            <CheckCircle2 size={11} /> Acknowledged
                          </span>
                        )}
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-white mt-2">
                      {alert.headline}
                    </h4>
                    <p className="text-xs text-gray-300 mt-0.5 leading-relaxed">
                      {alert.description}
                    </p>
                    <div className="text-[10px] text-gray-400 font-mono mt-1.5 flex items-center gap-2">
                      <span>Distance: <strong className="text-amber-300">{alert.distanceMiles} miles</strong> from perimeter epicenter</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-black/90 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-mono">Sentinel Watchdog Loop: ACTIVE (15s interval)</span>
          </div>
          <span className="font-mono text-cyan-400">100% Client-Side Web Audio Synthesizer</span>
        </div>
      </div>
    </div>
  );
}
