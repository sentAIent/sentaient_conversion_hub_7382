import React, { useState, useEffect } from 'react';
import {
  MaritimeNavEngine,
  VesselDraftPreset,
  DepthThresholdPreset,
  MaritimeState,
} from '../lib/geo/maritimeNavEngine';

interface MaritimeNavModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToMaritimeChannel?: () => void;
}

export const MaritimeNavModal: React.FC<MaritimeNavModalProps> = ({
  isOpen,
  onClose,
  onFlyToMaritimeChannel,
}) => {
  const [maritimeState, setMaritimeState] = useState<MaritimeState>(MaritimeNavEngine.getState());
  const [activeTab, setActiveTab] = useState<'NAV' | 'TIDES' | 'VESSEL'>('NAV');

  useEffect(() => {
    if (isOpen) {
      setMaritimeState(MaritimeNavEngine.getState());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleVesselChange = (preset: VesselDraftPreset) => {
    MaritimeNavEngine.setVessel(preset);
    setMaritimeState(MaritimeNavEngine.getState());
  };

  const handleThresholdChange = (th: DepthThresholdPreset) => {
    MaritimeNavEngine.setDepthThreshold(th);
    setMaritimeState(MaritimeNavEngine.getState());
  };

  const handleStepDepth = (delta: number) => {
    MaritimeNavEngine.stepDepth(delta);
    setMaritimeState(MaritimeNavEngine.getState());
  };

  const handleStepSpeed = (delta: number) => {
    MaritimeNavEngine.stepSpeed(delta);
    setMaritimeState(MaritimeNavEngine.getState());
  };

  const n = maritimeState.nautical;
  const t = maritimeState.tide;
  const v = maritimeState.vessel;

  return (
    <div
      data-testid="maritime-nav-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-cyan-800/80 rounded-xl shadow-[0_0_35px_rgba(6,182,212,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-800/60 bg-gradient-to-r from-zinc-950 via-cyan-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">⚓</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-cyan-300">
                  MARITIME & COASTAL NAVIGATION (NMEA 0183)
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 font-bold">
                  BATHYMETRY & TIDES
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Under-keel draft clearance, harmonic tidal prediction, & tactical riverine navigation
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="maritime-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar: Vessel Presets & Navigation (100% Zero-Slider Rule) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Vessel Profile Chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-gray-400 uppercase text-[11px]">Vessel Profile:</span>
            {(
              [
                ['KAYAK_ZODIAC', 'ZODIAC 0.35m'],
                ['PATROL_RIB', 'PATROL RIB 0.85m'],
                ['EXPEDITION_CUTTER', 'CUTTER 2.20m'],
              ] as [VesselDraftPreset, string][]
            ).map(([vKey, label]) => (
              <button
                key={vKey}
                type="button"
                data-testid={`maritime-vessel-${vKey.toLowerCase()}`}
                onClick={() => handleVesselChange(vKey)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  MaritimeNavEngine.getVessel().id === vKey
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.4)]'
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
              data-testid="maritime-tab-nav"
              onClick={() => setActiveTab('NAV')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'NAV'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              SOUNDER & UKC
            </button>
            <button
              type="button"
              data-testid="maritime-tab-tides"
              onClick={() => setActiveTab('TIDES')}
              className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'TIDES'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              TIDAL CURVE
            </button>
            <button
              type="button"
              data-testid="maritime-tab-vessel"
              onClick={() => setActiveTab('VESSEL')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'VESSEL'
                  ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              VESSEL DATA
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {activeTab === 'NAV' && (
            <div className="space-y-4">
              {/* Telemetry Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-lg border border-cyan-700/80 bg-cyan-950/30 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Water Depth</span>
                  <div className="text-3xl font-bold text-cyan-300 my-1">
                    {n.waterDepthMeters} <span className="text-xs font-normal">meters</span>
                  </div>
                  <div className="text-[11px] text-gray-300">
                    NMEA $SDDBT
                  </div>
                </div>

                <div className={`p-3.5 rounded-lg border flex flex-col justify-between ${
                  n.clearanceStatus === 'GROUNDING_DANGER'
                    ? 'border-red-600 bg-red-950/40 text-red-200'
                    : n.clearanceStatus === 'SHOALING_WARNING'
                    ? 'border-amber-600 bg-amber-950/40 text-amber-200'
                    : 'border-zinc-800 bg-zinc-900/50'
                }`}>
                  <span className="text-gray-400 uppercase text-[10px]">Under-Keel Clearance (UKC)</span>
                  <div className="text-3xl font-bold my-1">
                    {n.underKeelClearanceMeters} <span className="text-xs font-normal">m</span>
                  </div>
                  <div className="text-[11px] font-bold">
                    {n.clearanceStatus}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Speed Over Water</span>
                  <div className="text-2xl font-bold text-emerald-300 my-1">
                    {n.vesselSpeedKnots} <span className="text-xs font-normal">knots</span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    Heading: {n.headingDeg}° AZ
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Tide Level</span>
                  <div className="text-2xl font-bold text-blue-300 my-1">
                    +{t.currentHeightMeters}m
                  </div>
                  <div className="text-[11px] text-gray-400">
                    Phase: {t.phase}
                  </div>
                </div>
              </div>

              {/* Depth Steppers (100% Zero-Slider Rule) */}
              <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="text-gray-300 font-bold uppercase">Simulate Depth Sounder Telemetry:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="maritime-depth-minus5"
                    onClick={() => handleStepDepth(-5)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    -5m
                  </button>
                  <button
                    type="button"
                    data-testid="maritime-depth-minus1"
                    onClick={() => handleStepDepth(-1)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    -1m
                  </button>
                  <button
                    type="button"
                    data-testid="maritime-depth-plus1"
                    onClick={() => handleStepDepth(1)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    +1m
                  </button>
                  <button
                    type="button"
                    data-testid="maritime-depth-plus5"
                    onClick={() => handleStepDepth(5)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    +5m
                  </button>
                </div>
              </div>

              {/* Speed Steppers */}
              <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="text-gray-300 font-bold uppercase">Throttle Speed Steppers:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="maritime-speed-minus2"
                    onClick={() => handleStepSpeed(-2)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    -2 kts
                  </button>
                  <button
                    type="button"
                    data-testid="maritime-speed-plus2"
                    onClick={() => handleStepSpeed(2)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    +2 kts
                  </button>
                </div>
              </div>

              {/* Action Button */}
              {onFlyToMaritimeChannel && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    data-testid="maritime-btn-flyto"
                    onClick={onFlyToMaritimeChannel}
                    className="px-4 py-1.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-600 hover:bg-cyan-900 font-bold text-xs transition"
                  >
                    PLOT DEEPWATER CHANNEL ON MAP
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'TIDES' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-cyan-800/70 bg-cyan-950/20 text-xs space-y-2">
                <div className="font-bold text-cyan-300 uppercase flex items-center gap-1.5">
                  <span>🌊</span> Harmonic Tidal Window Predictor
                </div>
                <p className="text-gray-300">
                  Real-time tidal height prediction referenced to Mean Lower Low Water (MLLW). Essential for computing shoal clearances and amphibious extraction timing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/50 space-y-2">
                  <span className="font-bold text-cyan-300 uppercase">Next High Water</span>
                  <div className="text-2xl font-bold text-gray-200">
                    +{t.nextHighHeightM}m MLLW
                  </div>
                  <div className="text-[11px] text-gray-400">
                    Expected Peak at: <strong>{t.nextHighTimestamp}</strong>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/50 space-y-2">
                  <span className="font-bold text-amber-300 uppercase">Next Low Water</span>
                  <div className="text-2xl font-bold text-gray-200">
                    +{t.nextLowHeightM}m MLLW
                  </div>
                  <div className="text-[11px] text-gray-400">
                    Expected Ebb at: <strong>{t.nextLowTimestamp}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'VESSEL' && (
            <div className="space-y-3">
              <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/50 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-200">{v.label}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-900 text-cyan-200 font-bold">
                    ACTIVE VESSEL
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-gray-400">
                  <div>Static Draft: <strong className="text-cyan-300">{v.draftMeters}m</strong></div>
                  <div>Beam Width: <strong className="text-gray-200">{v.beamMeters}m</strong></div>
                  <div>Max Speed: <strong className="text-emerald-300">{v.maxSpeedKnots} kts</strong></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>NMEA PROTOCOL: 0183 / 4800 BAUD</span>
            <span>•</span>
            <span className="text-cyan-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="maritime-modal-done-btn"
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
