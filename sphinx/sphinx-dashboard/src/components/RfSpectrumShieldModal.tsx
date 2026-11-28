import React, { useState, useEffect } from 'react';
import {
  RfSpectrumShieldEngine,
  EmconLevel,
  GnssConstellationStatus,
  RfBandTelemetry,
} from '../lib/comms/rfSpectrumShieldEngine';

interface RfSpectrumShieldModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToThreatZone?: () => void;
}

export const RfSpectrumShieldModal: React.FC<RfSpectrumShieldModalProps> = ({
  isOpen,
  onClose,
  onFlyToThreatZone,
}) => {
  const [emcon, setEmcon] = useState<EmconLevel>(RfSpectrumShieldEngine.getEmconLevel());
  const [gnssList, setGnssList] = useState<GnssConstellationStatus[]>(RfSpectrumShieldEngine.getGnssStatus());
  const [bands, setBands] = useState<RfBandTelemetry[]>(RfSpectrumShieldEngine.getRfBands());
  const [activeTab, setActiveTab] = useState<'SHIELD' | 'GNSS' | 'DRILLS'>('SHIELD');
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setEmcon(RfSpectrumShieldEngine.getEmconLevel());
      setGnssList(RfSpectrumShieldEngine.getGnssStatus());
      setBands(RfSpectrumShieldEngine.getRfBands());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleEmconChange = (level: EmconLevel) => {
    RfSpectrumShieldEngine.setEmconLevel(level);
    setEmcon(level);
  };

  const handleDrill = (type: 'GPS_SPOOF' | 'UAV_JAM' | 'CLEAR') => {
    RfSpectrumShieldEngine.triggerDrill(type);
    setGnssList(RfSpectrumShieldEngine.getGnssStatus());
    setBands(RfSpectrumShieldEngine.getRfBands());
  };

  const handleCopyReport = () => {
    const text = `RF SPECTRUM SHIELD REPORT [EMCON: ${emcon}] GNSS Integrity: ${
      gnssList.every(g => g.integrityStatus === 'NOMINAL') ? 'NOMINAL' : 'DEGRADED/SPOOFED'
    } | Bands Tracked: ${bands.length} | Interference Alerts: ${
      bands.filter(b => b.interferenceStatus !== 'QUIET').length
    }`;
    navigator.clipboard.writeText(text);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2200);
  };

  const state = RfSpectrumShieldEngine.getState();

  return (
    <div
      data-testid="rf-spectrum-shield-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-cyan-800/80 rounded-xl shadow-[0_0_35px_rgba(6,182,212,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-800/60 bg-gradient-to-r from-zinc-950 via-cyan-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">🛡️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-cyan-300">
                  RF SPECTRUM SHIELD // ELECTRONIC COUNTERMEASURES
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 font-bold">
                  EMCON DEFENSE
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Multi-GNSS integrity watchdog, wideband RF noise-floor analysis, & EMCON 1-4 protocol
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="rf-shield-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar: EMCON Selector Chips (100% Zero-Slider Rule) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* EMCON Posture Chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-gray-400 uppercase text-[11px]">EMCON Posture:</span>
            {(
              [
                ['EMCON_4', 'EMCON 4 UNRESTRICTED'],
                ['EMCON_3', 'EMCON 3 RESTRICTED'],
                ['EMCON_2', 'EMCON 2 PASSIVE'],
                ['EMCON_1', 'EMCON 1 SILENT DARK'],
              ] as [EmconLevel, string][]
            ).map(([lvl, label]) => (
              <button
                key={lvl}
                type="button"
                data-testid={`emcon-level-${lvl.toLowerCase()}`}
                onClick={() => handleEmconChange(lvl)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  emcon === lvl
                    ? lvl === 'EMCON_1'
                      ? 'bg-red-950 text-red-300 border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                      : 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800 hover:text-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              data-testid="rf-shield-tab-shield"
              onClick={() => setActiveTab('SHIELD')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'SHIELD'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              RF BANDS
            </button>
            <button
              type="button"
              data-testid="rf-shield-tab-gnss"
              onClick={() => setActiveTab('GNSS')}
              className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'GNSS'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              GNSS INTEGRITY
            </button>
            <button
              type="button"
              data-testid="rf-shield-tab-drills"
              onClick={() => setActiveTab('DRILLS')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'DRILLS'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              EW DRILLS
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {/* Active Threat Callout Banner if Critical or Elevated */}
          {state.overallThreatTier !== 'LOW' && (
            <div className="p-3.5 rounded-lg border border-red-600 bg-red-950/40 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              <div className="flex items-center gap-2.5">
                <span className="text-xl animate-pulse">⚠️</span>
                <div>
                  <div className="font-bold text-red-300 flex items-center gap-2">
                    <span>RF INTERFERENCE OR GNSS DEGRADATION DETECTED</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-900 text-white font-bold">ALERT</span>
                  </div>
                  <div className="text-[11px] text-gray-300 mt-0.5">
                    Elevated wideband noise or abnormal clock drift detected. Recommend escalating to EMCON 2 or EMCON 1.
                  </div>
                </div>
              </div>
              {onFlyToThreatZone && (
                <button
                  type="button"
                  data-testid="rf-shield-btn-flyto"
                  onClick={onFlyToThreatZone}
                  className="px-3 py-1 rounded bg-red-900 text-white font-bold hover:bg-red-800 transition text-[11px] shrink-0"
                >
                  PLOT THREAT ZONE
                </button>
              )}
            </div>
          )}

          {activeTab === 'SHIELD' && (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 flex items-center justify-between">
                <span>MONITORED TACTICAL RF SPECTRUM BANDS</span>
                <span className="text-cyan-400 text-[11px]">REAL-TIME NOISE FLOOR TELEMETRY</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {bands.map((band) => (
                  <div
                    key={band.bandId}
                    className={`p-3.5 rounded-lg border transition space-y-2 ${
                      band.interferenceStatus === 'INTERFERENCE_ALERT'
                        ? 'bg-red-950/40 border-red-600/80 shadow-[0_0_12px_rgba(239,68,68,0.3)]'
                        : band.interferenceStatus === 'ELEVATED'
                        ? 'bg-amber-950/40 border-amber-600/80'
                        : 'bg-zinc-900/50 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-200">{band.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                        band.interferenceStatus === 'INTERFERENCE_ALERT'
                          ? 'bg-red-900 text-red-200 animate-pulse'
                          : band.interferenceStatus === 'ELEVATED'
                          ? 'bg-amber-900 text-amber-200'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                      }`}>
                        {band.interferenceStatus}
                      </span>
                    </div>

                    <div className="text-[11px] text-gray-400 space-y-1">
                      <div>Range: <strong className="text-gray-200">{band.frequencyRangeMhz} MHz</strong></div>
                      <div>Noise Floor: <strong className={band.noiseFloorDbm > -70 ? 'text-red-400' : 'text-emerald-300'}>{band.noiseFloorDbm} dBm</strong></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'GNSS' && (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 mb-1">
                MULTI-CONSTELLATION GNSS SIGNAL INTEGRITY & CLOCK RESIDUALS
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {gnssList.map((gnss) => (
                  <div
                    key={gnss.system}
                    className={`p-3.5 rounded-lg border transition space-y-2 ${
                      gnss.integrityStatus === 'SPOOFING_ALERT'
                        ? 'bg-red-950/40 border-red-600/80 shadow-[0_0_12px_rgba(239,68,68,0.3)]'
                        : 'bg-zinc-900/50 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-200">{gnss.system} Constellation</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                        gnss.integrityStatus === 'SPOOFING_ALERT'
                          ? 'bg-red-900 text-red-200 animate-pulse'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                      }`}>
                        {gnss.integrityStatus}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-400">
                      <div>SVs Tracked: <strong className="text-gray-200">{gnss.satellitesTracked}</strong></div>
                      <div>Avg C/N0: <strong className="text-cyan-300">{gnss.averageCn0DbHz} dB-Hz</strong></div>
                      <div>Clock Drift: <strong className={gnss.clockDriftNsPerSec > 50 ? 'text-red-400' : 'text-gray-200'}>{gnss.clockDriftNsPerSec} ns/s</strong></div>
                      <div>Carrier Lock: <strong className="text-emerald-400">100%</strong></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'DRILLS' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-cyan-800/70 bg-cyan-950/20 text-xs space-y-2">
                <div className="font-bold text-cyan-300 uppercase flex items-center gap-1.5">
                  <span>⚡</span> Electronic Warfare Simulation Drills
                </div>
                <p className="text-gray-300">
                  Simulate adversary GPS spoofing attacks, drone control link jamming, and test automated EMCON escalation without hardware equipment.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  data-testid="rf-shield-drill-gps"
                  onClick={() => handleDrill('GPS_SPOOF')}
                  className="p-3 rounded-lg border border-red-700/60 bg-zinc-900 hover:bg-red-950/40 text-left transition space-y-1"
                >
                  <div className="font-bold text-red-300 flex items-center justify-between">
                    <span>🛰️ GNSS Spoofing Ingress</span>
                    <span className="text-[10px] text-red-400">DRILL</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Inject abnormal +56 dB-Hz power spike and 142 ns/s clock drift into GPS L1.
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="rf-shield-drill-uav"
                  onClick={() => handleDrill('UAV_JAM')}
                  className="p-3 rounded-lg border border-amber-700/60 bg-zinc-900 hover:bg-amber-950/40 text-left transition space-y-1"
                >
                  <div className="font-bold text-amber-300 flex items-center justify-between">
                    <span>📡 2.4/5.8 GHz UAV Jamming</span>
                    <span className="text-[10px] text-amber-400">DRILL</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Elevate noise floor to -54 dBm, simulating hostile barrage jamming against drone C2.
                  </p>
                </button>
              </div>

              <div className="pt-2 flex justify-between items-center">
                <button
                  type="button"
                  data-testid="rf-shield-btn-copy-report"
                  onClick={handleCopyReport}
                  className="px-3 py-1.5 rounded bg-zinc-900 text-gray-300 border border-zinc-700 hover:bg-zinc-800 text-xs font-bold transition"
                >
                  {copiedReport ? 'COPIED TO CLIPBOARD!' : 'COPY EMCON REPORT'}
                </button>
                <button
                  type="button"
                  data-testid="rf-shield-drill-clear"
                  onClick={() => handleDrill('CLEAR')}
                  className="px-3 py-1.5 rounded bg-zinc-900 text-gray-400 border border-zinc-800 hover:bg-zinc-800 hover:text-white text-xs transition"
                >
                  Restore Normal RF Baseline
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>ECM ENGINE: SPHINX-SHIELD-V1</span>
            <span>•</span>
            <span className="text-cyan-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="rf-shield-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-600 hover:bg-cyan-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
