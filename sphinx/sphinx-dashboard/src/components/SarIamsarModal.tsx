import React, { useState, useEffect } from 'react';
import {
  SarIamsarEngine,
  LostPersonCategory,
  TerrainVegetationType,
  SearchTrackSpacingMeters,
  SarState,
} from '../lib/mission/sarIamsarEngine';

interface SarIamsarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFocusSector?: (coords: [number, number]) => void;
}

export const SarIamsarModal: React.FC<SarIamsarModalProps> = ({
  isOpen,
  onClose,
  onFocusSector,
}) => {
  const [state, setState] = useState<SarState>(SarIamsarEngine.getState());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refreshState = () => {
    setState(SarIamsarEngine.getState());
  };

  useEffect(() => {
    if (isOpen) {
      refreshState();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleProfileSelect = (cat: LostPersonCategory) => {
    SarIamsarEngine.setCategory(cat);
    refreshState();
    setStatusMessage(`Profile active: ${SarIamsarEngine.getProfile().label}`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleTerrainSelect = (t: TerrainVegetationType) => {
    SarIamsarEngine.setTerrain(t);
    refreshState();
    setStatusMessage(`Terrain vegetation set to ${t.replace('_', ' ')}`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleTrackSpacing = (spacing: SearchTrackSpacingMeters) => {
    SarIamsarEngine.setTrackSpacing(spacing);
    refreshState();
    setStatusMessage(`Track spacing set to ${spacing} meters`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleToggleSector = (secId: string) => {
    SarIamsarEngine.toggleSectorStatus(secId);
    refreshState();
  };

  const profile = SarIamsarEngine.getProfile();

  return (
    <div
      data-testid="sar-iamsar-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-emerald-800/80 rounded-xl shadow-[0_0_35px_rgba(16,185,129,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-800/60 bg-gradient-to-r from-zinc-950 via-emerald-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">🧭</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-emerald-300">
                  WILDERNESS SAR // IAMSAR PROBABILITY PLANNER
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold">
                  IAMSAR VOL III
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Empirical lost person behavioral dispersion, sweep width modeling, & probability of success
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="sar-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div className="px-5 py-2 bg-emerald-950/60 border-b border-emerald-800/40 text-xs text-emerald-300">
            ℹ {statusMessage}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Lost Person Profile Selector Chips */}
          <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
            <span className="text-[11px] text-gray-400 uppercase">Lost Person Profile:</span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {(
                [
                  { id: 'LOST_HIKER', label: 'HIKER' },
                  { id: 'CHILD_UNDER_6', label: 'CHILD <6' },
                  { id: 'HUNTER', label: 'HUNTER' },
                  { id: 'ELDERLY_DEMENTIA', label: 'DEMENTIA' },
                  { id: 'DESPONDENT', label: 'DESPONDENT' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleProfileSelect(cat.id)}
                  className={`py-2 px-1 text-xs font-bold rounded border transition truncate ${
                    state.activeCategory === cat.id
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500 shadow-md shadow-emerald-950'
                      : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:border-zinc-700 hover:text-gray-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-gray-400 mt-1 italic">
              Behavior note: {profile.mobilityProfile}
            </p>
          </div>

          {/* Statistical Radii & IAMSAR Math HUD */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs">
            <div className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/50">
              <span className="text-[10px] text-gray-400 block uppercase">25% Radius</span>
              <span className="text-sm font-bold text-emerald-400">{profile.radius25PercentKm} km</span>
            </div>
            <div className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/50">
              <span className="text-[10px] text-gray-400 block uppercase">50% Median</span>
              <span className="text-sm font-bold text-yellow-400">{profile.radius50PercentKm} km</span>
            </div>
            <div className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/50">
              <span className="text-[10px] text-gray-400 block uppercase">95% Outer Ring</span>
              <span className="text-sm font-bold text-red-400">{profile.radius95PercentKm} km</span>
            </div>
            <div className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/50">
              <span className="text-[10px] text-gray-400 block uppercase">POA (Area)</span>
              <span className="text-sm font-bold text-cyan-300">{state.poaPercent}%</span>
            </div>
            <div className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/50">
              <span className="text-[10px] text-gray-400 block uppercase">POD (Detection)</span>
              <span className="text-sm font-bold text-cyan-300">{state.podPercent}%</span>
            </div>
            <div className="p-2.5 rounded-lg border border-emerald-800/80 bg-emerald-950/30">
              <span className="text-[10px] text-emerald-400 block uppercase font-bold">POS (Success)</span>
              <span className="text-base font-bold text-emerald-300">{state.posPercent}%</span>
            </div>
          </div>

          {/* Terrain & Track Spacing Selectors (Zero-Slider) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Terrain Vegetation */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Terrain Vegetation & Canopy:</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'OPEN_MEADOW', label: 'MEADOW' },
                    { id: 'DENSE_FOREST', label: 'FOREST' },
                    { id: 'TALUS_ROCK', label: 'TALUS' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTerrainSelect(t.id)}
                    className={`py-1.5 text-xs font-bold rounded border transition ${
                      state.terrain === t.id
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Track Spacing Stepper Chips */}
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Searcher Track Spacing:</span>
              <div className="grid grid-cols-4 gap-1.5">
                {([20, 50, 100, 200] as SearchTrackSpacingMeters[]).map((spacing) => (
                  <button
                    key={spacing}
                    type="button"
                    onClick={() => handleTrackSpacing(spacing)}
                    className={`py-1.5 text-xs font-bold rounded border transition ${
                      state.trackSpacingM === spacing
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                    }`}
                  >
                    {spacing}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Search Sector Grid Management */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="uppercase font-bold text-emerald-300">
                IAMSAR Search Sectors ({state.sectors.length} Partitions)
              </span>
              <span>Click Sector Button to Cycle Status</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {state.sectors.map((sec) => (
                <div
                  key={sec.id}
                  className={`p-3.5 rounded-lg border transition space-y-2 text-xs ${
                    sec.searchStatus === 'COMPLETED'
                      ? 'border-emerald-600 bg-emerald-950/20'
                      : sec.searchStatus === 'IN_PROGRESS'
                      ? 'border-yellow-600 bg-yellow-950/20'
                      : 'border-zinc-800 bg-zinc-900/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-gray-100">{sec.name}</span>
                      <span className="block text-[11px] text-gray-400">
                        Area: {sec.areaSqKm} km² • {sec.searchersAssigned} Searchers Active
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSector(sec.id)}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold border transition ${
                        sec.searchStatus === 'COMPLETED'
                          ? 'bg-emerald-900 text-emerald-200 border-emerald-500'
                          : sec.searchStatus === 'IN_PROGRESS'
                          ? 'bg-yellow-900 text-yellow-200 border-yellow-500'
                          : 'bg-zinc-800 text-gray-400 border-zinc-700'
                      }`}
                    >
                      {sec.searchStatus}
                    </button>
                  </div>

                  {onFocusSector && (
                    <div className="pt-2 border-t border-zinc-800/80 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onFocusSector(sec.coordinates[0])}
                        className="text-[11px] text-emerald-400 hover:text-emerald-300 font-bold hover:underline"
                      >
                        CENTER SECTOR ON MAP →
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>STANDARD: IAMSAR MANUAL / KOESTER LPB</span>
            <span>•</span>
            <span className="text-emerald-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="sar-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600 hover:bg-emerald-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
export default SarIamsarModal;
