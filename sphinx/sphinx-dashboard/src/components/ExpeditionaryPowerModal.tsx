import React, { useState, useEffect } from 'react';
import {
  ExpeditionaryPowerEngine,
  BatteryCapacityPreset,
  SolarPanelRating,
  PowerBudgetState,
} from '../lib/survival/expeditionaryPowerEngine';

interface ExpeditionaryPowerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToPowerHub?: () => void;
}

export const ExpeditionaryPowerModal: React.FC<ExpeditionaryPowerModalProps> = ({
  isOpen,
  onClose,
  onFlyToPowerHub,
}) => {
  const [powerState, setPowerState] = useState<PowerBudgetState>(ExpeditionaryPowerEngine.getState());
  const [activeTab, setActiveTab] = useState<'BUDGET' | 'LOADS' | 'SOLAR'>('BUDGET');

  useEffect(() => {
    if (isOpen) {
      setPowerState(ExpeditionaryPowerEngine.getState());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCapacityChange = (preset: BatteryCapacityPreset) => {
    ExpeditionaryPowerEngine.setCapacityPreset(preset);
    setPowerState(ExpeditionaryPowerEngine.getState());
  };

  const handleStepSoc = (delta: number) => {
    ExpeditionaryPowerEngine.stepSoc(delta);
    setPowerState(ExpeditionaryPowerEngine.getState());
  };

  const handlePanelChange = (rating: SolarPanelRating) => {
    ExpeditionaryPowerEngine.setPanelRating(rating);
    setPowerState(ExpeditionaryPowerEngine.getState());
  };

  const handleStepSun = (delta: number) => {
    ExpeditionaryPowerEngine.stepSunElevation(delta);
    setPowerState(ExpeditionaryPowerEngine.getState());
  };

  const handleToggleLoad = (loadId: string) => {
    ExpeditionaryPowerEngine.toggleLoad(loadId);
    setPowerState(ExpeditionaryPowerEngine.getState());
  };

  const bms = powerState.bms;
  const solar = powerState.solar;

  return (
    <div
      data-testid="expeditionary-power-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-yellow-700/80 rounded-xl shadow-[0_0_35px_rgba(234,179,8,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-yellow-700/60 bg-gradient-to-r from-zinc-950 via-yellow-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">⚡</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-yellow-300">
                  EXPEDITIONARY MICROGRID & ENERGY BUDGET
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-yellow-950 text-yellow-300 border border-yellow-700 font-bold">
                  BMS & SOLAR
                </span>
              </div>
              <p className="text-xs text-gray-400">
                LiFePO4 battery management, solar yield modeling, & squad power budget runtime
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="power-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar: Capacity Chips & Navigation (100% Zero-Slider Rule) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Battery Pack Presets */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-gray-400 uppercase text-[11px]">Battery Preset:</span>
            {(
              [
                ['PACK_250WH', '250 Wh MANPACK'],
                ['STATION_500WH', '500 Wh STATION'],
                ['REDOUBT_1000WH', '1000 Wh REDOUBT'],
              ] as [BatteryCapacityPreset, string][]
            ).map(([presetKey, label]) => (
              <button
                key={presetKey}
                type="button"
                data-testid={`power-cap-${presetKey.toLowerCase()}`}
                onClick={() => handleCapacityChange(presetKey)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  ExpeditionaryPowerEngine.getCapacityPreset() === presetKey
                    ? 'bg-yellow-950 text-yellow-300 border-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.4)]'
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
              data-testid="power-tab-budget"
              onClick={() => setActiveTab('BUDGET')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'BUDGET'
                  ? 'bg-yellow-950 text-yellow-300 border border-yellow-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              POWER DASHBOARD
            </button>
            <button
              type="button"
              data-testid="power-tab-loads"
              onClick={() => setActiveTab('LOADS')}
              className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'LOADS'
                  ? 'bg-yellow-950 text-yellow-300 border border-yellow-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              LOADS ({powerState.loads.filter(l => l.isEnabled).length})
            </button>
            <button
              type="button"
              data-testid="power-tab-solar"
              onClick={() => setActiveTab('SOLAR')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'SOLAR'
                  ? 'bg-yellow-950 text-yellow-300 border border-yellow-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              SOLAR HARVEST
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {activeTab === 'BUDGET' && (
            <div className="space-y-4">
              {/* Primary Power Balance Gauges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-lg border border-yellow-600/80 bg-yellow-950/30 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">State of Charge (SoC)</span>
                  <div className="text-3xl font-bold text-yellow-300 my-1">
                    {bms.socPercent}%
                  </div>
                  <div className="text-[11px] text-gray-300">
                    {bms.remainingWh} / {bms.capacityWh} Wh
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Net Power Flow</span>
                  <div className={`text-2xl font-bold my-1 ${powerState.netWatts >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {powerState.netWatts >= 0 ? `+${powerState.netWatts}W` : `${powerState.netWatts}W`}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {powerState.netWatts >= 0 ? 'NET CHARGING' : 'NET DISCHARGING'}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Estimated Runtime</span>
                  <div className="text-2xl font-bold text-cyan-300 my-1">
                    {powerState.isDischarging ? `${powerState.runtimeHours}h ${powerState.runtimeMinutes}m` : '∞ SUSTAINED'}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    Until 10% Reserve Floor
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/50 flex flex-col justify-between">
                  <span className="text-gray-400 uppercase text-[10px]">Solar Generation</span>
                  <div className="text-2xl font-bold text-amber-300 my-1">
                    {solar.currentOutputWatts}W
                  </div>
                  <div className="text-[11px] text-gray-400">
                    ~{solar.projectedDailyWh} Wh / Day
                  </div>
                </div>
              </div>

              {/* State of Charge Steppers (100% Zero-Slider Rule) */}
              <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/40 flex items-center justify-between text-xs flex-wrap gap-2">
                <span className="text-gray-300 font-bold uppercase">Battery State of Charge Adjustment:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="power-soc-minus10"
                    onClick={() => handleStepSoc(-10)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    -10%
                  </button>
                  <button
                    type="button"
                    data-testid="power-soc-minus5"
                    onClick={() => handleStepSoc(-5)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    -5%
                  </button>
                  <button
                    type="button"
                    data-testid="power-soc-plus5"
                    onClick={() => handleStepSoc(5)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    +5%
                  </button>
                  <button
                    type="button"
                    data-testid="power-soc-plus10"
                    onClick={() => handleStepSoc(10)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold"
                  >
                    +10%
                  </button>
                </div>
              </div>

              {/* BMS Cell Health Metrics */}
              <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/40 space-y-2 text-xs">
                <div className="text-gray-300 font-bold uppercase flex justify-between">
                  <span>LiFePO4 BMS Battery Health Diagnostics</span>
                  <span className="text-emerald-400">● 4S PACK HEALTHY</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-gray-400">
                  <div>Pack Voltage: <strong className="text-gray-200">{bms.voltageV}V</strong></div>
                  <div>Cell Balance Δ: <strong className="text-emerald-300">{bms.cellDeltaMv} mV</strong></div>
                  <div>Battery Temp: <strong className="text-gray-200">{bms.tempCelsius}°C</strong></div>
                  <div>Cycles Completed: <strong className="text-gray-200">{bms.cycleCount}</strong></div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'LOADS' && (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 flex justify-between items-center">
                <span>TACTICAL LOAD INVENTORY & LOAD SHEDDING TOGGLES</span>
                <span className="text-yellow-400">
                  TOTAL DRAW: {powerState.loads.filter(l => l.isEnabled).reduce((s, l) => s + l.watts, 0)}W
                </span>
              </div>

              <div className="space-y-2.5">
                {powerState.loads.map((load) => (
                  <div
                    key={load.id}
                    className={`p-3.5 rounded-lg border transition flex items-center justify-between text-xs ${
                      load.isEnabled
                        ? 'bg-zinc-900/60 border-zinc-700'
                        : 'bg-zinc-950/40 border-zinc-900 opacity-60'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                          load.priority === 'CRITICAL'
                            ? 'bg-red-950 text-red-300 border border-red-700'
                            : 'bg-zinc-800 text-gray-300'
                        }`}>
                          {load.priority}
                        </span>
                        <span className="font-bold text-gray-200">{load.name}</span>
                      </div>
                      <div className="text-[11px] text-gray-400">
                        Power Draw: <strong className="text-yellow-300">{load.watts} Watts</strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`power-load-toggle-${load.id}`}
                      onClick={() => handleToggleLoad(load.id)}
                      className={`px-3 py-1 rounded font-bold border transition text-xs ${
                        load.isEnabled
                          ? 'bg-yellow-950 text-yellow-300 border-yellow-600 hover:bg-yellow-900'
                          : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                      }`}
                    >
                      {load.isEnabled ? 'ON (ACTIVE)' : 'OFF (SHED)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'SOLAR' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-yellow-800/70 bg-yellow-950/20 text-xs space-y-2">
                <div className="font-bold text-yellow-300 uppercase flex items-center gap-1.5">
                  <span>☀️</span> Solar Irradiance Harvest Yield Predictor
                </div>
                <p className="text-gray-300">
                  Calculates predicted energy harvest based on solar panel wattage rating, SunCalc solar angle, and Weather Sentinel cloud cover percentage.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/50 space-y-3 text-xs">
                {/* Panel Rating Chips */}
                <div className="space-y-1.5">
                  <span className="text-gray-400 uppercase text-[11px]">Solar Panel Array Rating:</span>
                  <div className="flex items-center gap-2">
                    {([50, 100, 200] as SolarPanelRating[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        data-testid={`power-panel-${r}w`}
                        onClick={() => handlePanelChange(r)}
                        className={`px-3 py-1.5 rounded font-bold border transition ${
                          solar.panelWatts === r
                            ? 'bg-yellow-950 text-yellow-300 border-yellow-500'
                            : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
                        }`}
                      >
                        {r}W ARRAY
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sun Elevation Steppers */}
                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-gray-400">Solar Elevation Angle: <strong className="text-yellow-300">{solar.sunElevationDeg}°</strong></span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="power-btn-sun-minus10"
                      onClick={() => handleStepSun(-10)}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-[11px]"
                    >
                      -10°
                    </button>
                    <button
                      type="button"
                      data-testid="power-btn-sun-plus10"
                      onClick={() => handleStepSun(10)}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 font-bold text-[11px]"
                    >
                      +10°
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>BMS PROTOCOL: SMBUS V1.1</span>
            <span>•</span>
            <span className="text-yellow-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="power-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-yellow-950 text-yellow-300 border border-yellow-600 hover:bg-yellow-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
