'use client';

import React, { useState, useMemo } from 'react';
import { 
  Radio, 
  X, 
  ExternalLink, 
  Navigation, 
  Wind, 
  Layers, 
  Eye, 
  Zap, 
  AlertCircle,
  Activity,
  ChevronRight,
  ShieldAlert,
  Search
} from 'lucide-react';
import { 
  NEXRAD_RADAR_STATIONS, 
  GOES_SATELLITE_FEEDS, 
  JET_STREAM_SECTORS, 
  HIGH_POWER_RF_TOWERS,
  NexradRadarStation,
  GoesSatelliteFeed,
  JetStreamSector,
  HighPowerRfTower
} from '../lib/intelligence/atmosphericRadarCatalog';

interface AtmosphericRadarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToCoordinates?: (coords: [number, number], zoom?: number) => void;
}

export const AtmosphericRadarModal: React.FC<AtmosphericRadarModalProps> = ({
  isOpen,
  onClose,
  onFlyToCoordinates
}) => {
  const [activeTab, setActiveTab] = useState<'NEXRAD' | 'SATELLITE' | 'JET_STREAM' | 'RF_TOWERS'>('NEXRAD');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStationId, setSelectedStationId] = useState<string>('KATX');
  const [selectedSatelliteId, setSelectedSatelliteId] = useState<string>('goes-east-wv-ch8');
  const [selectedSectorId, setSelectedSectorId] = useState<string>('jet-pacific-northwest');

  // Filtered NEXRAD Stations
  const filteredStations = useMemo(() => {
    return NEXRAD_RADAR_STATIONS.filter(st => {
      const matchesRegion = regionFilter === 'ALL' || st.region === regionFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || 
        st.id.toLowerCase().includes(q) || 
        st.name.toLowerCase().includes(q) || 
        st.state.toLowerCase().includes(q);
      return matchesRegion && matchesSearch;
    });
  }, [regionFilter, searchQuery]);

  const selectedStation = useMemo(() => {
    return NEXRAD_RADAR_STATIONS.find(s => s.id === selectedStationId) || NEXRAD_RADAR_STATIONS[0];
  }, [selectedStationId]);

  const selectedSatellite = useMemo(() => {
    return GOES_SATELLITE_FEEDS.find(f => f.id === selectedSatelliteId) || GOES_SATELLITE_FEEDS[0];
  }, [selectedSatelliteId]);

  const selectedSector = useMemo(() => {
    return JET_STREAM_SECTORS.find(s => s.sectorId === selectedSectorId) || JET_STREAM_SECTORS[0];
  }, [selectedSectorId]);

  if (!isOpen) return null;

  return (
    <div 
      data-testid="atmospheric-radar-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md font-mono"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-neutral-950/85 backdrop-blur-xl border border-sky-600/80 rounded-2xl shadow-[0_0_50px_rgba(14,165,233,0.35)] overflow-hidden text-neutral-200">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-sky-950/90 via-neutral-900 to-black border-b border-sky-800/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-900/60 border border-sky-400 rounded-xl text-sky-300 shadow-[0_0_15px_rgba(14,165,233,0.5)]">
              <Radio size={20} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wider flex items-center gap-1.5">
                  ATMOSPHERIC, NEXRAD RADAR & SATELLITE SENTINEL
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-sky-900/80 text-sky-200 border border-sky-500">
                  NOAA WSR-88D & GOES
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-700">
                  ZERO SLIDERS
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Doppler Precipitation Arrays • Geostationary Water Vapor & IR • 250 hPa Jet Stream Dynamics • High-Power RF Masts
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-atmospheric-radar-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-neutral-900 hover:bg-sky-950 text-neutral-400 hover:text-white transition-colors border border-neutral-800 hover:border-sky-500"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation Ribbon */}
        <div className="px-5 py-2.5 bg-neutral-900/90 border-b border-neutral-800 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-thin text-xs">
          {[
            { id: 'NEXRAD', label: '📡 NEXRAD DOPPLER (160)', icon: Radio },
            { id: 'SATELLITE', label: '🛰️ GOES SATELLITE CHANNELS', icon: Layers },
            { id: 'JET_STREAM', label: '🌪️ 250 hPa JET STREAM CORE', icon: Wind },
            { id: 'RF_TOWERS', label: '🗼 HIGH-POWER RF TOWERS', icon: Zap }
          ].map(tab => {
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`tab-${tab.id.toLowerCase()}`}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                  isSel
                    ? 'bg-sky-950 border-sky-400 text-sky-200 shadow-[0_0_12px_rgba(14,165,233,0.4)]'
                    : 'bg-neutral-950/80 border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 scrollbar-thin">
          
          {/* TAB 1: NEXRAD RADAR STATIONS */}
          {activeTab === 'NEXRAD' && (
            <div className="flex flex-col gap-4">
              
              {/* Region Filter & Search Toolbar */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between bg-black/60 p-3 rounded-xl border border-neutral-800 text-xs">
                {/* Region Pills */}
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin pb-1 sm:pb-0">
                  <span className="text-[10px] text-neutral-400 font-bold uppercase shrink-0 mr-1">REGION:</span>
                  {[
                    { id: 'ALL', label: 'ALL CONUS/OCONUS' },
                    { id: 'WEST_COAST', label: 'WEST COAST' },
                    { id: 'ROCKIES', label: 'ROCKIES' },
                    { id: 'CENTRAL_PLAINS', label: 'CENTRAL PLAINS' },
                    { id: 'MIDWEST', label: 'MIDWEST' },
                    { id: 'NORTHEAST', label: 'NORTHEAST' },
                    { id: 'SOUTHEAST', label: 'SOUTHEAST' },
                    { id: 'ALASKA_PACIFIC', label: 'ALASKA / PACIFIC' }
                  ].map(reg => {
                    const count = reg.id === 'ALL'
                      ? NEXRAD_RADAR_STATIONS.length
                      : NEXRAD_RADAR_STATIONS.filter(s => s.region === reg.id).length;
                    const isSel = regionFilter === reg.id;
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setRegionFilter(reg.id)}
                        className={`px-2 py-1 rounded text-[10px] font-semibold whitespace-nowrap transition-all border ${
                          isSel
                            ? 'bg-sky-950 border-sky-400 text-sky-200'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {reg.label} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Search input */}
                <div className="relative shrink-0 w-full sm:w-48">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ICAO / City..."
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-7 pr-2.5 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </div>

              {/* Station Selection Grid & Detail Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                
                {/* Station Cards (Left 7 Cols) */}
                <div className="lg:col-span-7 flex flex-col gap-2 max-h-[55vh] overflow-y-auto scrollbar-thin pr-1">
                  {filteredStations.map(station => {
                    const isSel = station.id === selectedStationId;
                    return (
                      <div
                        key={station.id}
                        data-testid={`card-nexrad-${station.id}`}
                        onClick={() => setSelectedStationId(station.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                          isSel
                            ? 'bg-sky-950/70 border-sky-400 text-white shadow-[0_0_15px_rgba(14,165,233,0.3)]'
                            : 'bg-neutral-900/60 border-neutral-800 text-neutral-300 hover:border-neutral-700 hover:bg-neutral-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs border ${
                            isSel 
                              ? 'bg-sky-900 border-sky-300 text-white' 
                              : 'bg-black/60 border-neutral-800 text-sky-400'
                          }`}>
                            {station.id}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white">{station.name}</span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300 font-bold">
                                {station.state}
                              </span>
                            </div>
                            <div className="text-[11px] text-neutral-400 mt-0.5 flex items-center gap-3">
                              <span>Elevation: {station.elevationM}m MSL</span>
                              <span>•</span>
                              <span>{station.lat.toFixed(4)}°, {station.lon.toFixed(4)}°</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[9px] px-2 py-0.5 rounded-full font-bold bg-emerald-950 border border-emerald-600 text-emerald-300">
                            750 kW DUAL-POL
                          </span>
                          <ChevronRight size={14} className={isSel ? 'text-sky-400' : 'text-neutral-600'} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Station Technical Dossier & Live Plotting Launcher (Right 5 Cols) */}
                <div className="lg:col-span-5 bg-neutral-900/90 border border-sky-900/60 rounded-xl p-4 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-bold text-sky-300 font-mono">{selectedStation.id}</span>
                          <span className="text-xs text-neutral-400 font-bold">{selectedStation.name}</span>
                        </div>
                        <span className="text-[10px] text-neutral-500 uppercase tracking-wider">
                          NWS RADAR OPERATIONS CENTER // WSR-88D
                        </span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-950 border border-sky-500 text-sky-300 font-bold">
                        ACTIVE
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-neutral-850">
                        <span className="text-neutral-400">Operating Frequency:</span>
                        <span className="text-white font-mono font-bold">{selectedStation.frequencyBand}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-neutral-850">
                        <span className="text-neutral-400">Transmitter Peak Power:</span>
                        <span className="text-amber-300 font-mono font-bold">{selectedStation.peakPowerKw} kW (Klystron)</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-neutral-850">
                        <span className="text-neutral-400">Beam Width / Aperture:</span>
                        <span className="text-white font-mono">{selectedStation.beamWidthDeg}° (8.5m Parabolic Dish)</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-neutral-850">
                        <span className="text-neutral-400">Max Doppler Coverage:</span>
                        <span className="text-cyan-300 font-mono font-bold">{selectedStation.maxDopplerRangeKm} km (250 nmi)</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-neutral-850">
                        <span className="text-neutral-400">Elevation AMSL:</span>
                        <span className="text-white font-mono">{selectedStation.elevationM} meters ({Math.round(selectedStation.elevationM * 3.28084)} ft)</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-neutral-400">Coordinates:</span>
                        <span className="text-neutral-300 font-mono">{selectedStation.lat.toFixed(4)}°N, {selectedStation.lon.toFixed(4)}°W</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-2 pt-2 border-t border-neutral-800">
                    {onFlyToCoordinates && (
                      <button
                        type="button"
                        data-testid="btn-flyto-nexrad"
                        onClick={() => onFlyToCoordinates([selectedStation.lon, selectedStation.lat], 10)}
                        className="w-full py-2 px-3 rounded-lg bg-sky-950 hover:bg-sky-900 border border-sky-500 text-sky-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(14,165,233,0.3)]"
                      >
                        <Navigation size={13} />
                        <span>FLY TO RADAR COORDINATES ON MAP</span>
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={selectedStation.nwsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-semibold transition-all flex items-center justify-center gap-1 text-center"
                      >
                        <span>NOAA NWS Radar</span>
                        <ExternalLink size={11} className="text-sky-400" />
                      </a>
                      <a
                        href={selectedStation.iemUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-2.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-semibold transition-all flex items-center justify-center gap-1 text-center"
                      >
                        <span>IEM Plotter</span>
                        <ExternalLink size={11} className="text-amber-400" />
                      </a>
                    </div>
                  </div>

                </div>

              </div>
            </div>
          )}

          {/* TAB 2: GOES SATELLITE CHANNELS */}
          {activeTab === 'SATELLITE' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {GOES_SATELLITE_FEEDS.map(sat => {
                  const isSel = sat.id === selectedSatelliteId;
                  return (
                    <div
                      key={sat.id}
                      onClick={() => setSelectedSatelliteId(sat.id)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                        isSel
                          ? 'bg-sky-950/80 border-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.35)]'
                          : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-neutral-800 text-sky-300">
                            {sat.band}
                          </span>
                          <span className="text-[10px] text-neutral-500">{sat.orbit}</span>
                        </div>
                        <h4 className="font-bold text-sm text-white">{sat.name}</h4>
                        <p className="text-[11px] text-neutral-400 mt-1 line-clamp-3 leading-relaxed">
                          {sat.primaryMission}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[11px]">
                        <span className="text-neutral-500 font-mono">{sat.wavelength}</span>
                        <a
                          href={sat.viewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-bold"
                        >
                          <span>NOAA Loop</span>
                          <ExternalLink size={11} />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Selected Satellite High-Resolution View */}
              <div className="bg-black/70 border border-neutral-800 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Eye size={15} className="text-sky-400" />
                      <span>{selectedSatellite.name}</span>
                    </h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      {selectedSatellite.primaryMission}
                    </p>
                  </div>
                  <a
                    href={selectedSatellite.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-sky-950 hover:bg-sky-900 border border-sky-500 text-sky-200 text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    <span>OPEN 24-FRAME NOAA LOOP</span>
                    <ExternalLink size={12} />
                  </a>
                </div>

                <div className="relative w-full aspect-[16/9] max-h-[360px] bg-neutral-900 rounded-xl overflow-hidden border border-neutral-800 flex items-center justify-center">
                  <img
                    src={selectedSatellite.previewImageUrl}
                    alt={selectedSatellite.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute bottom-3 left-3 bg-black/85 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10 text-[10px] text-neutral-300 font-mono">
                    LIVE NOAA NESDIS ABI RECONNAISSANCE // REFRESHED EVERY 10 MIN
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: JET STREAM CORE (250 hPa) */}
          {activeTab === 'JET_STREAM' && (
            <div className="flex flex-col gap-4">
              <div className="p-3.5 bg-sky-950/40 border border-sky-800/60 rounded-xl text-xs leading-relaxed text-sky-200 flex items-start gap-2.5">
                <Wind size={18} className="text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white">UPPER-AIR TROPOSPHERIC JET STREAM (250 hPa / FL340 – FL390):</span>
                  <p className="text-neutral-300 mt-0.5">
                    The jet stream represents the ribbon of high-velocity winds flowing along the tropopause boundary between Arctic and Tropical air masses. Meanders (Rossby waves) steer major extratropical cyclones, atmospheric rivers, and severe weather outbreaks.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {JET_STREAM_SECTORS.map(sec => {
                  const isSel = sec.sectorId === selectedSectorId;
                  return (
                    <div
                      key={sec.sectorId}
                      onClick={() => setSelectedSectorId(sec.sectorId)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                        isSel
                          ? 'bg-sky-950/70 border-sky-400 shadow-[0_0_15px_rgba(14,165,233,0.3)]'
                          : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-sm text-white">{sec.sectorName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-amber-950 border border-amber-600 text-amber-300">
                            {sec.averageCoreKnots} KTS
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-neutral-400 mb-2">
                          <span>{sec.flightLevel}</span>
                          <span>•</span>
                          <span>{sec.altitudeMslFt.toLocaleString()} ft MSL</span>
                          <span>•</span>
                          <span className="text-sky-400 font-bold">{sec.flowPattern}</span>
                        </div>
                        <p className="text-xs text-neutral-300 leading-relaxed">
                          {sec.atmosphericImpact}
                        </p>
                      </div>

                      {onFlyToCoordinates && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFlyToCoordinates([sec.boundingLatLon[1], sec.boundingLatLon[0]], 6);
                          }}
                          className="w-full py-1.5 px-3 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-bold transition-all flex items-center justify-center gap-1.5"
                        >
                          <Navigation size={12} className="text-sky-400" />
                          <span>FLY TO SECTOR ON 3D MAP</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: HIGH-POWER RF & TRANSMITTER TOWERS */}
          {activeTab === 'RF_TOWERS' && (
            <div className="flex flex-col gap-4">
              <div className="p-3.5 bg-neutral-900/80 border border-amber-800/60 rounded-xl text-xs leading-relaxed text-neutral-300 flex items-start gap-2.5">
                <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white">FCC ANTENNA STRUCTURE REGISTRATION (ASR) & RF TELEMETRY:</span>
                  <p className="text-neutral-400 mt-0.5">
                    High-power television, radio, and ionospheric research masts broadcast electromagnetic waves across VHF, UHF, HF, and microwave bands. Structural heights exceed 200m–600m above ground level (AGL).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {HIGH_POWER_RF_TOWERS.map(tower => (
                  <div
                    key={tower.id}
                    className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-neutral-800 text-amber-300">
                          {tower.structureType}
                        </span>
                        {tower.fccAsrNumber && (
                          <span className="text-[10px] text-neutral-500 font-mono">
                            {tower.fccAsrNumber}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-white">{tower.callsignOrName}</h4>
                      <p className="text-[11px] text-neutral-400 mt-0.5">{tower.locationDescription}</p>

                      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-neutral-800 text-[11px]">
                        <div>
                          <span className="text-neutral-500 block text-[10px]">HEIGHT AGL:</span>
                          <span className="text-white font-mono font-bold">{tower.heightAglM}m ({Math.round(tower.heightAglM * 3.28084)} ft)</span>
                        </div>
                        <div>
                          <span className="text-neutral-500 block text-[10px]">EFFECTIVE RADIATED POWER:</span>
                          <span className="text-amber-300 font-mono font-bold">{tower.erpKw} kW ERP</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-neutral-500 block text-[10px]">FREQUENCY SPECTRUM:</span>
                          <span className="text-neutral-300 font-mono">{tower.frequencyRange}</span>
                        </div>
                      </div>
                    </div>

                    {onFlyToCoordinates && (
                      <button
                        type="button"
                        onClick={() => onFlyToCoordinates([tower.lon, tower.lat], 12)}
                        className="w-full py-1.5 px-3 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-bold transition-all flex items-center justify-center gap-1.5"
                      >
                        <Navigation size={12} className="text-amber-400" />
                        <span>LOCATE TOWER ON MAP</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default AtmosphericRadarModal;
