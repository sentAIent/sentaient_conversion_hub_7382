'use client';

import React, { useState, useMemo, useEffect } from 'react';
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
  Search,
  RefreshCw,
  Thermometer,
  Globe,
  Waves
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
import { ATMOSPHERIC_RADAR_STATIONS } from '../lib/atmosphericRadarEngine';
import {
  fetchNearestNwsWeatherStations,
  fetchNwsStationBarometricTrend,
  fetchLiveNexradTelemetry,
  fetchLiveIonosphericTelemetry,
  findNearestNexradStationId,
  SurfaceWeatherStationObservation,
  StationBarometricTrend,
  NexradLiveTelemetry,
  IonosphericNetworkTelemetry,
} from '../lib/intelligence/stationTelemetryEngine';
import {
  fetchLiveSafecastRadiation,
  fetchVerticalAtmosphericProfile,
  fetchLiveJetStreamSectors,
  fetchNoaaAuroraOvation,
  fetchNearestUsgsStreamGauges,
  EPA_RADNET_PORTALS,
  NOAA_SWPC_LIVE_IMAGERY,
  SafecastRadiationTelemetry,
  VerticalAtmosphericProfile,
  LiveJetStreamSectorReading,
  AuroraOvationTelemetry,
  UsgsHydrologyResult,
} from '../lib/intelligence/environmentalTelemetryEngine';
import {
  fetchGlobalSoilIntelligence,
  OFFICIAL_SOIL_PORTALS,
  GlobalSoilIntelligence,
  SoilRegion,
  SoilContaminantCategory,
} from '../lib/intelligence/soilContaminationEngine';

interface AtmosphericRadarModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCenter?: { lat: number; lon: number };
  onFlyToCoordinates?: (coords: [number, number], zoom?: number) => void;
}

export const AtmosphericRadarModal: React.FC<AtmosphericRadarModalProps> = ({
  isOpen,
  onClose,
  currentCenter,
  onFlyToCoordinates
}) => {
  const [activeTab, setActiveTab] = useState<'WEATHER_STATIONS' | 'NEXRAD' | 'IONOSPHERE' | 'SATELLITE' | 'JET_STREAM' | 'RADIATION' | 'HYDROLOGY' | 'SOIL' | 'RF_TOWERS'>('NEXRAD');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStationId, setSelectedStationId] = useState<string>('KATX');
  const [selectedSatelliteId, setSelectedSatelliteId] = useState<string>('goes-east-wv-ch8');
  const [selectedSectorId, setSelectedSectorId] = useState<string>('jet-pacific-northwest');

  const [liveNexrad, setLiveNexrad] = useState<NexradLiveTelemetry | null>(null);
  const [loadingNexrad, setLoadingNexrad] = useState(false);

  const [surfaceStations, setSurfaceStations] = useState<SurfaceWeatherStationObservation[]>([]);
  const [primaryBaroTrend, setPrimaryBaroTrend] = useState<StationBarometricTrend | null>(null);
  const [surfaceNote, setSurfaceNote] = useState<string | null>(null);
  const [surfaceRadarHint, setSurfaceRadarHint] = useState<string | null>(null);
  const [loadingSurface, setLoadingSurface] = useState(false);

  const [ionoTelemetry, setIonoTelemetry] = useState<IonosphericNetworkTelemetry | null>(null);
  const [auroraOvation, setAuroraOvation] = useState<AuroraOvationTelemetry | null>(null);
  const [loadingIono, setLoadingIono] = useState(false);

  const [liveJetSectors, setLiveJetSectors] = useState<LiveJetStreamSectorReading[]>([]);
  const [verticalProfile, setVerticalProfile] = useState<VerticalAtmosphericProfile | null>(null);
  const [loadingJet, setLoadingJet] = useState(false);

  const [radiationData, setRadiationData] = useState<SafecastRadiationTelemetry | null>(null);
  const [loadingRadiation, setLoadingRadiation] = useState(false);

  const [hydrologyData, setHydrologyData] = useState<UsgsHydrologyResult | null>(null);
  const [loadingHydrology, setLoadingHydrology] = useState(false);

  const [soilIntel, setSoilIntel] = useState<GlobalSoilIntelligence | null>(null);
  const [loadingSoil, setLoadingSoil] = useState(false);
  const [soilRegionFilter, setSoilRegionFilter] = useState<'ALL' | SoilRegion>('ALL');
  const [soilCategoryFilter, setSoilCategoryFilter] = useState<'ALL' | SoilContaminantCategory>('ALL');

  const refLat = currentCenter?.lat ?? 36.1699;
  const refLon = currentCenter?.lon ?? -115.1398;

  // Auto-select nearest NEXRAD station when modal opens
  useEffect(() => {
    if (!isOpen || !currentCenter) return;
    const nearest = findNearestNexradStationId(currentCenter.lat, currentCenter.lon, NEXRAD_RADAR_STATIONS);
    if (nearest) setSelectedStationId(nearest);
  }, [isOpen, currentCenter?.lat, currentCenter?.lon]);

  // Load live NEXRAD status when selected station changes
  const refreshNexrad = (stationId: string, force = false) => {
    setLoadingNexrad(true);
    fetchLiveNexradTelemetry(stationId, force)
      .then((res) => setLiveNexrad(res))
      .finally(() => setLoadingNexrad(false));
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'NEXRAD') return;
    refreshNexrad(selectedStationId, false);
  }, [isOpen, activeTab, selectedStationId]);

  const refreshSurfaceStations = (force = false) => {
    setLoadingSurface(true);
    fetchNearestNwsWeatherStations(refLat, refLon, force)
      .then((res) => {
        setSurfaceStations(res.stations);
        setSurfaceNote(res.note || null);
        setSurfaceRadarHint(res.nearestRadarId);
        if (res.stations[0]) {
          fetchNwsStationBarometricTrend(res.stations[0].stationId, force)
            .then((trend) => setPrimaryBaroTrend(trend))
            .catch(() => setPrimaryBaroTrend(null));
        } else {
          setPrimaryBaroTrend(null);
        }
      })
      .finally(() => setLoadingSurface(false));
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'WEATHER_STATIONS') return;
    refreshSurfaceStations(false);
  }, [isOpen, activeTab, refLat, refLon]);

  const refreshIonosphere = (force = false) => {
    setLoadingIono(true);
    Promise.all([
      fetchLiveIonosphericTelemetry(refLat, refLon, force),
      fetchNoaaAuroraOvation(refLat, refLon, force),
    ])
      .then(([iono, aurora]) => {
        setIonoTelemetry(iono);
        setAuroraOvation(aurora);
      })
      .finally(() => setLoadingIono(false));
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'IONOSPHERE') return;
    refreshIonosphere(false);
  }, [isOpen, activeTab, refLat, refLon]);

  const refreshJetAndSounding = (force = false) => {
    setLoadingJet(true);
    Promise.all([
      fetchLiveJetStreamSectors(JET_STREAM_SECTORS, force),
      fetchVerticalAtmosphericProfile(refLat, refLon, force),
    ])
      .then(([sectors, profile]) => {
        setLiveJetSectors(sectors);
        setVerticalProfile(profile);
      })
      .finally(() => setLoadingJet(false));
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'JET_STREAM') return;
    refreshJetAndSounding(false);
  }, [isOpen, activeTab, refLat, refLon]);

  const refreshRadiation = (force = false) => {
    setLoadingRadiation(true);
    fetchLiveSafecastRadiation(refLat, refLon, 250, force)
      .then((res) => setRadiationData(res))
      .finally(() => setLoadingRadiation(false));
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'RADIATION') return;
    refreshRadiation(false);
  }, [isOpen, activeTab, refLat, refLon]);

  const refreshHydrology = (force = false) => {
    setLoadingHydrology(true);
    fetchNearestUsgsStreamGauges(refLat, refLon, 0.75, force)
      .then((res) => setHydrologyData(res))
      .finally(() => setLoadingHydrology(false));
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'HYDROLOGY') return;
    refreshHydrology(false);
  }, [isOpen, activeTab, refLat, refLon]);

  const refreshSoilIntel = (force = false) => {
    setLoadingSoil(true);
    fetchGlobalSoilIntelligence(refLat, refLon, force)
      .then((res) => setSoilIntel(res))
      .finally(() => setLoadingSoil(false));
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'SOIL') return;
    refreshSoilIntel(false);
  }, [isOpen, activeTab, refLat, refLon]);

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
            { id: 'WEATHER_STATIONS', label: '🌡️ SURFACE STATIONS (ASOS)', icon: Thermometer },
            { id: 'NEXRAD', label: '📡 NEXRAD DOPPLER (160)', icon: Radio },
            { id: 'IONOSPHERE', label: '🌐 IONOSPHERIC ARRAYS & SOUNDERS', icon: Globe },
            { id: 'SATELLITE', label: '🛰️ GOES SATELLITE CHANNELS', icon: Layers },
            { id: 'JET_STREAM', label: '🌪️ 250 hPa & SOUNDING', icon: Wind },
            { id: 'RADIATION', label: '☢️ RADIATION (SAFECAST)', icon: ShieldAlert },
            { id: 'HYDROLOGY', label: '🌊 USGS GAUGES', icon: Waves },
            { id: 'SOIL', label: '🌍 SOIL CONTAMINATION', icon: ShieldAlert },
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
          
          {/* TAB 0: LIVE SURFACE WEATHER STATIONS (NOAA NWS ASOS/AWOS METAR) */}
          {activeTab === 'WEATHER_STATIONS' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-black/60 p-3 rounded-xl border border-neutral-800 text-xs">
                <div>
                  <span className="font-bold text-white">Nearest Official Surface Weather Stations (NOAA NWS ASOS / AWOS)</span>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Passive ground instruments reporting measured temperature, dewpoint, wind, barometric pressure, visibility, clouds &amp; raw METAR around {refLat.toFixed(2)}°, {refLon.toFixed(2)}°
                    {surfaceRadarHint ? ` • Assigned NEXRAD: ${surfaceRadarHint}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refreshSurfaceStations(true)}
                  disabled={loadingSurface}
                  className="px-3 py-1.5 rounded-lg bg-sky-950 hover:bg-sky-900 border border-sky-500 text-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={12} className={loadingSurface ? 'animate-spin' : ''} />
                  <span>{loadingSurface ? 'Fetching...' : 'Refresh Stations'}</span>
                </button>
              </div>

              {surfaceStations.length === 0 ? (
                <div className="p-6 rounded-xl bg-neutral-900/70 border border-neutral-800 text-center text-xs text-neutral-400">
                  {loadingSurface ? 'Querying live NOAA NWS observation stations...' : (surfaceNote || 'No live station observations returned for this location.')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {surfaceStations.map((st, idx) => (
                    <div key={st.stationId} className="p-4 rounded-xl bg-neutral-900/80 border border-sky-900/50 flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2 border-b border-neutral-800 pb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-sky-300">{st.stationId}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300">{st.distanceKm} km</span>
                            {st.elevationM !== null && (
                              <span className="text-[10px] text-neutral-400">{st.elevationM}m MSL</span>
                            )}
                          </div>
                          <div className="text-xs text-white font-semibold mt-0.5">{st.stationName}</div>
                          <div className="text-[10px] text-neutral-400">{st.textDescription} • {st.observedAtIso ? new Date(st.observedAtIso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Live'}</div>
                        </div>
                        {onFlyToCoordinates && (
                          <button
                            type="button"
                            onClick={() => onFlyToCoordinates([st.lon, st.lat], 11)}
                            className="p-1.5 rounded-lg bg-sky-950 hover:bg-sky-900 border border-sky-600/60 text-sky-200 cursor-pointer"
                            title="Fly to weather station"
                          >
                            <Navigation size={13} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                        <div className="flex justify-between"><span className="text-neutral-400">Temperature:</span><span className="text-white font-bold">{st.tempC !== null ? `${Math.round((st.tempC * 9) / 5 + 32)}°F (${st.tempC}°C)` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Dewpoint:</span><span className="text-white">{st.dewpointC !== null ? `${Math.round((st.dewpointC * 9) / 5 + 32)}°F` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Rel. Humidity:</span><span className="text-sky-200">{st.relativeHumidityPct !== null ? `${st.relativeHumidityPct}%` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Wind:</span><span className="text-emerald-300 font-bold">{st.windSpeedKt !== null ? `${st.windDirectionDeg ?? '—'}° ${st.windSpeedKt} kt${st.windGustKt !== null ? ` G${st.windGustKt}` : ''}` : 'Calm/—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Baro Pressure:</span><span className="text-white">{st.barometricPressureHpa !== null ? `${st.barometricPressureHpa} hPa` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Sea-Level Pres:</span><span className="text-white">{st.seaLevelPressureHpa !== null ? `${st.seaLevelPressureHpa} hPa` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Visibility:</span><span className="text-white">{st.visibilityKm !== null ? `${(st.visibilityKm * 0.621371).toFixed(1)} mi (${st.visibilityKm} km)` : '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Cloud Layers:</span><span className="text-neutral-200">{st.cloudLayers.length > 0 ? st.cloudLayers.map((c) => c.amount).join('/') : 'CLR'}</span></div>
                      </div>

                      {idx === 0 && primaryBaroTrend && (primaryBaroTrend.delta3hHpa !== null || primaryBaroTrend.delta24hHpa !== null) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] bg-black/40 border border-neutral-800 rounded-lg px-2.5 py-1.5">
                          <span className="text-neutral-300">
                            24h Barometric Trend:{' '}
                            {primaryBaroTrend.delta3hHpa !== null && (
                              <strong className={primaryBaroTrend.delta3hHpa <= -1.5 ? 'text-red-300' : primaryBaroTrend.delta3hHpa >= 1.5 ? 'text-cyan-300' : 'text-white'}>
                                3h {primaryBaroTrend.delta3hHpa >= 0 ? '+' : ''}{primaryBaroTrend.delta3hHpa} hPa
                              </strong>
                            )}
                            {primaryBaroTrend.delta24hHpa !== null && (
                              <span className="text-neutral-400">
                                {' '}• 24h {primaryBaroTrend.delta24hHpa >= 0 ? '+' : ''}{primaryBaroTrend.delta24hHpa} hPa
                              </span>
                            )}
                          </span>
                          <span className={`px-2 py-0.5 rounded font-bold border ${
                            primaryBaroTrend.trend3h === 'falling_rapidly'
                              ? 'bg-red-950/80 text-red-300 border-red-500/60'
                              : primaryBaroTrend.trend3h === 'falling'
                              ? 'bg-amber-950/80 text-amber-200 border-amber-500/50'
                              : primaryBaroTrend.trend3h === 'rising_rapidly' || primaryBaroTrend.trend3h === 'rising'
                              ? 'bg-cyan-950/80 text-cyan-200 border-cyan-500/50'
                              : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                          }`}>
                            {primaryBaroTrend.trendLabel}
                          </span>
                        </div>
                      )}

                      {st.rawMetar && (
                        <div className="text-[10px] text-neutral-300 bg-black/50 border border-neutral-800 rounded-lg px-2.5 py-1.5 break-all">
                          {st.rawMetar}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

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
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => refreshNexrad(selectedStation.id, true)}
                          disabled={loadingNexrad}
                          className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 cursor-pointer disabled:opacity-50"
                          title="Refresh live NWS WSR-88D status"
                        >
                          <RefreshCw size={12} className={loadingNexrad ? 'animate-spin' : ''} />
                        </button>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                          liveNexrad?.rdaStatus?.toUpperCase() === 'OPERATE'
                            ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                            : 'bg-sky-950 border-sky-500 text-sky-300'
                        }`}>
                          {loadingNexrad ? 'LOADING...' : (liveNexrad?.rdaStatus || 'CATALOG ONLY')}
                        </span>
                      </div>
                    </div>

                    {liveNexrad && (
                      <div className="mb-3 p-2.5 rounded-lg bg-black/50 border border-emerald-800/50 text-[11px] space-y-1">
                        <div className="text-[9px] font-bold text-emerald-300 uppercase tracking-wider">Live NWS WSR-88D Telemetry</div>
                        <div className="flex justify-between"><span className="text-neutral-400">Operating Mode:</span><span className="text-white font-bold">{liveNexrad.mode}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Volume Coverage (VCP):</span><span className="text-sky-300 font-bold">{liveNexrad.vcp || '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Operability:</span><span className="text-emerald-200">{liveNexrad.operabilityStatus}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Super-Resolution:</span><span className="text-neutral-200">{liveNexrad.superResolution || '—'}</span></div>
                        <div className="flex justify-between"><span className="text-neutral-400">Feed Latency:</span><span className="text-amber-300">{liveNexrad.latencySec !== null ? `${liveNexrad.latencySec}s` : '—'}</span></div>
                        {liveNexrad.lastReceivedIso && (
                          <div className="flex justify-between"><span className="text-neutral-400">Last Scan:</span><span className="text-neutral-300">{new Date(liveNexrad.lastReceivedIso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span></div>
                        )}
                      </div>
                    )}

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

          {/* TAB: IONOSPHERIC RESEARCH ARRAYS & LIVE GLOBAL IONOSONDES */}
          {activeTab === 'IONOSPHERE' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-black/60 p-3 rounded-xl border border-neutral-800 text-xs">
                <div>
                  <span className="font-bold text-white">Live Ionospheric Sounders (GIRO / KC2G) &amp; Research Arrays</span>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Ionospheric transmitters (HAARP, SuperDARN, ionosondes) emit HF radio waves into the upper atmosphere (~100–400 km) to measure plasma density and radio propagation—well above tropospheric weather.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refreshIonosphere(true)}
                  disabled={loadingIono}
                  className="px-3 py-1.5 rounded-lg bg-pink-950 hover:bg-pink-900 border border-pink-500 text-pink-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={12} className={loadingIono ? 'animate-spin' : ''} />
                  <span>{loadingIono ? 'Updating...' : 'Refresh Telemetry'}</span>
                </button>
              </div>

              {/* Live NOAA SWPC Ionospheric Context */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800">
                  <div className="text-[10px] text-neutral-400 uppercase">NOAA Radio (R)</div>
                  <div className="text-lg font-bold text-white mt-0.5">R{ionoTelemetry?.noaaScales?.rScale ?? '—'}</div>
                  <div className="text-[10px] text-neutral-400">{ionoTelemetry?.noaaScales?.rText || 'Loading'}</div>
                </div>
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800">
                  <div className="text-[10px] text-neutral-400 uppercase">Solar Rad (S)</div>
                  <div className="text-lg font-bold text-white mt-0.5">S{ionoTelemetry?.noaaScales?.sScale ?? '—'}</div>
                  <div className="text-[10px] text-neutral-400">{ionoTelemetry?.noaaScales?.sText || 'Loading'}</div>
                </div>
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800">
                  <div className="text-[10px] text-neutral-400 uppercase">Geomagnetic (G)</div>
                  <div className="text-lg font-bold text-white mt-0.5">G{ionoTelemetry?.noaaScales?.gScale ?? '—'}</div>
                  <div className="text-[10px] text-neutral-400">{ionoTelemetry?.noaaScales?.gText || 'Loading'}</div>
                </div>
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800">
                  <div className="text-[10px] text-neutral-400 uppercase">GOES X-Ray</div>
                  <div className="text-lg font-bold text-amber-300 mt-0.5">{ionoTelemetry?.goesXrayClass || '—'}</div>
                  <div className="text-[10px] text-neutral-400">
                    {ionoTelemetry ? `${ionoTelemetry.sounders.length} sounders live` : 'Loading'}
                  </div>
                </div>
              </div>

              {/* Live NOAA SWPC OVATION Aurora Oval & D-RAP HF Absorption */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-emerald-900/50 flex flex-col justify-between gap-2 text-xs">
                  <div>
                    <div className="text-[10px] text-emerald-300 uppercase font-bold">OVATION Aurora Forecast</div>
                    <div className="text-2xl font-bold text-white mt-1">
                      {auroraOvation?.localAuroraProbPct !== null && auroraOvation?.localAuroraProbPct !== undefined
                        ? `${auroraOvation.localAuroraProbPct}%`
                        : '—'}
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      Local probability near {refLat.toFixed(1)}°, {refLon.toFixed(1)}°
                    </div>
                  </div>
                  <div className="text-[10px] text-neutral-300 border-t border-neutral-800 pt-2 space-y-0.5">
                    <div>Global Peak: <strong className="text-emerald-300">{auroraOvation ? `${auroraOvation.maxGlobalProbPct}%` : '—'}</strong></div>
                    <div>Southward Edge (≥20%): <strong className="text-white">{auroraOvation?.northPeakLat !== null && auroraOvation?.northPeakLat !== undefined ? `${auroraOvation.northPeakLat}°N` : 'High Lat'}</strong></div>
                    {auroraOvation?.forecastTimeIso && (
                      <div className="text-[9px] text-neutral-500">Valid: {auroraOvation.forecastTimeIso.slice(0, 16).replace('T', ' ')}Z</div>
                    )}
                  </div>
                </div>

                <a
                  href={NOAA_SWPC_LIVE_IMAGERY.swpcAuroraDashboardUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-neutral-900/80 border border-neutral-800 hover:border-emerald-500/60 transition-colors flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-emerald-200">OVATION North Oval</span>
                    <ExternalLink size={10} className="text-neutral-400" />
                  </div>
                  <div className="w-full h-32 rounded-lg bg-black/70 overflow-hidden border border-neutral-800 flex items-center justify-center">
                    <img
                      src={NOAA_SWPC_LIVE_IMAGERY.ovationNorthUrl}
                      alt="NOAA SWPC OVATION North Aurora Oval"
                      className="w-full h-full object-contain"
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                    />
                  </div>
                </a>

                <a
                  href={NOAA_SWPC_LIVE_IMAGERY.swpcDrapDashboardUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-neutral-900/80 border border-neutral-800 hover:border-amber-500/60 transition-colors flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-amber-200">D-RAP HF Absorption</span>
                    <ExternalLink size={10} className="text-neutral-400" />
                  </div>
                  <div className="w-full h-32 rounded-lg bg-black/70 overflow-hidden border border-neutral-800 flex items-center justify-center">
                    <img
                      src={NOAA_SWPC_LIVE_IMAGERY.drapGlobalUrl}
                      alt="NOAA SWPC D-RAP Global HF Absorption"
                      className="w-full h-full object-contain"
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                    />
                  </div>
                </a>
              </div>

              {/* Official Research Portals */}
              <div className="flex flex-wrap gap-2 text-[11px]">
                {[
                  { label: 'HAARP Research Portal', url: 'https://haarp.gi.alaska.edu/' },
                  { label: 'SuperDARN Network', url: 'https://superdarn.thayer.dartmouth.edu/' },
                  { label: 'GIRO Global Ionosondes', url: 'https://giro.uml.edu/' },
                  { label: 'NOAA SWPC Live Scales', url: 'https://www.swpc.noaa.gov/noaa-scales-explanation' },
                ].map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-sky-200 flex items-center gap-1"
                  >
                    <span>{link.label}</span>
                    <ExternalLink size={10} />
                  </a>
                ))}
              </div>

              {/* Live Global Ionosonde Readings */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">Live Ionosonde Measurements (Nearest First)</h4>
                {!ionoTelemetry || ionoTelemetry.sounders.length === 0 ? (
                  <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 text-xs text-neutral-400 text-center">
                    {loadingIono ? 'Fetching live GIRO / KC2G ionosonde stations...' : 'No live ionosonde readings returned. Tap Refresh Telemetry.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1 scrollbar-thin">
                    {ionoTelemetry.sounders.slice(0, 18).map((s) => (
                      <div key={s.stationCode} className="p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 flex flex-col gap-1.5 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-white">{s.stationCode}</span>{' '}
                            <span className="text-neutral-300">{s.name}</span>
                            <span className="text-[10px] text-neutral-500 ml-1.5">{s.distanceKm} km</span>
                          </div>
                          {onFlyToCoordinates && (
                            <button
                              type="button"
                              onClick={() => onFlyToCoordinates([s.lon, s.lat], 8)}
                              className="p-1 rounded bg-neutral-800 hover:bg-sky-900 text-sky-300 cursor-pointer"
                              title="Fly to ionosonde"
                            >
                              <Navigation size={11} />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-1 text-[10px]">
                          <div><span className="text-neutral-500 block">foF2</span><strong className="text-cyan-300">{s.foF2Mhz !== null ? `${s.foF2Mhz} MHz` : '—'}</strong></div>
                          <div><span className="text-neutral-500 block">MUF(D)</span><strong className="text-amber-300">{s.mufdMhz !== null ? `${s.mufdMhz} MHz` : '—'}</strong></div>
                          <div><span className="text-neutral-500 block">hmF2</span><strong className="text-white">{s.hmF2Km !== null ? `${s.hmF2Km} km` : '—'}</strong></div>
                          <div><span className="text-neutral-500 block">Conf</span><strong className="text-emerald-300">{s.confidence !== null ? `${s.confidence}%` : '—'}</strong></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cataloged Ionospheric Research Arrays */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-pink-300 uppercase tracking-wider">Mapped Ionospheric &amp; Auroral Research Arrays (Catalog)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {ATMOSPHERIC_RADAR_STATIONS.filter((a) => a.type !== 'nexrad_doppler').map((arr) => (
                    <div key={arr.id} className="p-3 rounded-xl bg-neutral-900/60 border border-pink-900/40 flex flex-col gap-1.5 text-[11px]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">{arr.name}</div>
                          <div className="text-[10px] text-neutral-400">{arr.agency} • {arr.primaryFrequency}</div>
                        </div>
                        {onFlyToCoordinates && (
                          <button
                            type="button"
                            onClick={() => onFlyToCoordinates([arr.lon, arr.lat], 8)}
                            className="p-1 rounded bg-pink-950 hover:bg-pink-900 border border-pink-600/60 text-pink-200 cursor-pointer shrink-0"
                            title="Fly to array"
                          >
                            <Navigation size={11} />
                          </button>
                        )}
                      </div>
                      <div className="text-[10px] text-neutral-300">
                        Peak Power: <strong className="text-amber-300">{arr.peakPowerMw} MW</strong> • PRF: {arr.pulseRepFreqHz} Hz • Coverage: {arr.coverageRadiusKm} km
                      </div>
                      <p className="text-[10px] text-neutral-400 leading-snug">{arr.description}</p>
                    </div>
                  ))}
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

          {/* TAB 3: JET STREAM CORE (250 hPa) & 7-LEVEL VERTICAL SOUNDING */}
          {activeTab === 'JET_STREAM' && (
            <div className="flex flex-col gap-4">
              <div className="p-3.5 bg-sky-950/40 border border-sky-800/60 rounded-xl text-xs leading-relaxed text-sky-200 flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <Wind size={18} className="text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white">LIVE 250 hPa JET STREAM &amp; VERTICAL ATMOSPHERIC SOUNDING (1000 → 100 hPa):</span>
                    <p className="text-neutral-300 mt-0.5">
                      Real-time Open-Meteo pressure-level winds at FL340 (~34,000 ft) across major U.S. jet corridors plus a live vertical profile above {refLat.toFixed(2)}°, {refLon.toFixed(2)}° including freezing level, CAPE, Lifted Index, and thermal inversions.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => refreshJetAndSounding(true)}
                  disabled={loadingJet}
                  className="px-3 py-1.5 rounded-lg bg-sky-950 hover:bg-sky-900 border border-sky-500 text-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <RefreshCw size={12} className={loadingJet ? 'animate-spin' : ''} />
                  <span>{loadingJet ? 'Updating...' : 'Refresh Profile'}</span>
                </button>
              </div>

              {/* Vertical Atmospheric Sounding Summary & Table */}
              <div className="bg-neutral-900/80 border border-sky-900/50 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-sky-300 uppercase tracking-wider">
                    Live Vertical Sounding ({refLat.toFixed(2)}°, {refLon.toFixed(2)}°)
                  </h4>
                  {verticalProfile && (
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-black/50 border border-neutral-700 text-cyan-200">
                        Freezing Lvl: <strong>{verticalProfile.freezingLevelM !== null ? `${Math.round(verticalProfile.freezingLevelM * 3.28084).toLocaleString()} ft (${verticalProfile.freezingLevelM}m)` : '—'}</strong>
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/50 border border-neutral-700 text-amber-200">
                        CAPE: <strong>{verticalProfile.capeJkg !== null ? `${verticalProfile.capeJkg} J/kg` : '—'}</strong>
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/50 border border-neutral-700 text-neutral-200">
                        LI: <strong>{verticalProfile.liftedIndex !== null ? verticalProfile.liftedIndex : '—'}</strong>
                      </span>
                      {verticalProfile.hasLowLevelInversion && (
                        <span className="px-2 py-0.5 rounded bg-red-950/80 border border-red-500/60 text-red-200 font-bold">
                          ⚠ Low-Level Inversion
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!verticalProfile ? (
                  <div className="p-4 text-center text-xs text-neutral-400">
                    {loadingJet ? 'Fetching 7-level pressure profile (1000–100 hPa)...' : 'Vertical sounding unavailable. Tap Refresh Profile.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] font-mono border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-800 text-neutral-400 text-[10px] uppercase">
                          <th className="py-1.5 pr-3">Level</th>
                          <th className="py-1.5 pr-3">Approx Alt</th>
                          <th className="py-1.5 pr-3">Temp</th>
                          <th className="py-1.5 pr-3">RH</th>
                          <th className="py-1.5 pr-3">Wind</th>
                          <th className="py-1.5">Geopotential</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...verticalProfile.levels].reverse().map((lvl) => (
                          <tr
                            key={lvl.pressureHpa}
                            className={`border-b border-neutral-800/60 ${
                              lvl.pressureHpa === 250 ? 'bg-sky-950/40 text-sky-100 font-bold' : lvl.isInversion ? 'bg-amber-950/30' : ''
                            }`}
                          >
                            <td className="py-1.5 pr-3">{lvl.pressureHpa} hPa {lvl.isInversion ? '⚠' : ''}</td>
                            <td className="py-1.5 pr-3 text-neutral-300">~{lvl.approxAltFt.toLocaleString()} ft</td>
                            <td className="py-1.5 pr-3">{lvl.tempC !== null ? `${lvl.tempC}°C` : '—'}</td>
                            <td className="py-1.5 pr-3 text-sky-200">{lvl.rhPct !== null ? `${lvl.rhPct}%` : '—'}</td>
                            <td className="py-1.5 pr-3 text-emerald-300">
                              {lvl.windSpeedKt !== null ? `${lvl.windSpeedKt} kt @ ${lvl.windDirDeg ?? '—'}°` : '—'}
                            </td>
                            <td className="py-1.5 text-neutral-400">
                              {lvl.geopotentialHeightM !== null ? `${lvl.geopotentialHeightM.toLocaleString()} m` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {JET_STREAM_SECTORS.map(sec => {
                  const isSel = sec.sectorId === selectedSectorId;
                  const live = liveJetSectors.find((s) => s.sectorId === sec.sectorId);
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
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-bold text-sm text-white">{sec.sectorName}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold border shrink-0 ${
                            live?.isLive
                              ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                              : 'bg-amber-950 border-amber-600 text-amber-300'
                          }`}>
                            {live?.isLive ? `${live.liveWind250Kt} KTS LIVE` : `AVG ${sec.averageCoreKnots} KTS`}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-400 mb-2">
                          <span>{sec.flightLevel}</span>
                          {live?.isLive && (
                            <>
                              <span>•</span>
                              <span className="text-sky-300">Dir {live.liveWindDirDeg ?? '—'}°</span>
                              <span>•</span>
                              <span>{live.liveTemp250C ?? '—'}°C / {live.liveRh250Pct ?? '—'}% RH</span>
                            </>
                          )}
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

          {/* TAB: RADIATION MONITORING (SAFECAST + EPA RADNET) */}
          {activeTab === 'RADIATION' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-black/60 p-3 rounded-xl border border-neutral-800 text-xs">
                <div>
                  <span className="font-bold text-white">Ambient Gamma Radiation (Safecast CC0 API &amp; EPA RadNet Portals)</span>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Live Geiger-Müller measurements within 250 km of {refLat.toFixed(2)}°, {refLon.toFixed(2)}°. Typical natural background is ~0.05–0.20 µSv/h (~17–67 CPM).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refreshRadiation(true)}
                  disabled={loadingRadiation}
                  className="px-3 py-1.5 rounded-lg bg-amber-950 hover:bg-amber-900 border border-amber-500 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={12} className={loadingRadiation ? 'animate-spin' : ''} />
                  <span>{loadingRadiation ? 'Scanning...' : 'Refresh Sensors'}</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800">
                  <div className="text-[10px] text-neutral-400 uppercase">Status</div>
                  <div className={`text-lg font-bold uppercase mt-0.5 ${
                    radiationData?.statusLevel === 'critical' ? 'text-red-400'
                      : radiationData?.statusLevel === 'high' ? 'text-orange-400'
                      : radiationData?.statusLevel === 'elevated' ? 'text-amber-300'
                      : 'text-emerald-300'
                  }`}>
                    {radiationData?.isLive ? radiationData.statusLevel : 'Waiting'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800">
                  <div className="text-[10px] text-neutral-400 uppercase">Max Reading</div>
                  <div className="text-lg font-bold text-white mt-0.5">
                    {radiationData?.maxUSvHr !== null && radiationData?.maxUSvHr !== undefined ? `${radiationData.maxUSvHr.toFixed(3)} µSv/h` : '—'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800">
                  <div className="text-[10px] text-neutral-400 uppercase">Average ({radiationData?.readings.length ?? 0} pts)</div>
                  <div className="text-lg font-bold text-sky-200 mt-0.5">
                    {radiationData?.avgUSvHr !== null && radiationData?.avgUSvHr !== undefined ? `${radiationData.avgUSvHr.toFixed(3)} µSv/h` : '—'}
                  </div>
                </div>
              </div>

              {!radiationData || radiationData.readings.length === 0 ? (
                <div className="p-5 rounded-xl bg-neutral-900/60 border border-neutral-800 text-center text-xs text-neutral-400">
                  {loadingRadiation ? 'Querying Safecast measurement network...' : (radiationData?.note || 'No recent Safecast measurements found within 250 km.')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[280px] overflow-y-auto pr-1 scrollbar-thin">
                  {radiationData.readings.slice(0, 20).map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-neutral-900/75 border border-neutral-800 flex items-center justify-between gap-2 text-[11px]">
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{r.microSvPerHr.toFixed(3)} µSv/h</span>
                          <span className="text-[10px] text-neutral-400 font-normal">({r.rawValue} {r.rawUnit})</span>
                        </div>
                        <div className="text-[10px] text-neutral-400">
                          {r.distanceKm} km away • {r.deviceId ? `Device ${r.deviceId} • ` : ''}{r.capturedAtIso ? r.capturedAtIso.slice(0, 16).replace('T', ' ') : 'Recent'}
                        </div>
                      </div>
                      {onFlyToCoordinates && (
                        <button
                          type="button"
                          onClick={() => onFlyToCoordinates([r.lon, r.lat], 11)}
                          className="p-1.5 rounded bg-neutral-800 hover:bg-amber-900/60 text-amber-300 cursor-pointer"
                          title="Fly to radiation sensor"
                        >
                          <Navigation size={11} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-3 space-y-2">
                <div className="text-[10px] text-neutral-400 uppercase font-bold">Official Federal Radiation &amp; Environmental Portals</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EPA_RADNET_PORTALS.map((portal) => (
                    <a
                      key={portal.id}
                      href={portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-lg bg-black/40 hover:bg-neutral-800 border border-neutral-800 flex items-start justify-between gap-2 text-[11px]"
                    >
                      <div>
                        <div className="font-bold text-sky-200">{portal.label} <span className="text-[9px] text-neutral-400 font-normal">({portal.org})</span></div>
                        <div className="text-[10px] text-neutral-400 leading-snug">{portal.summary}</div>
                      </div>
                      <ExternalLink size={11} className="text-neutral-400 shrink-0 mt-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: HYDROLOGY & USGS STREAM GAUGES */}
          {activeTab === 'HYDROLOGY' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-black/60 p-3 rounded-xl border border-neutral-800 text-xs">
                <div>
                  <span className="font-bold text-white">Live USGS River &amp; Stream Gauges (NWIS Instantaneous Values)</span>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Real-time federal gage height (ft), streamflow discharge (cfs), and water temperature (°C) within ~80 km of {refLat.toFixed(2)}°, {refLon.toFixed(2)}°.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refreshHydrology(true)}
                  disabled={loadingHydrology}
                  className="px-3 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-500 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={12} className={loadingHydrology ? 'animate-spin' : ''} />
                  <span>{loadingHydrology ? 'Fetching...' : 'Refresh Gauges'}</span>
                </button>
              </div>

              {!hydrologyData || hydrologyData.gauges.length === 0 ? (
                <div className="p-6 rounded-xl bg-neutral-900/60 border border-neutral-800 text-center text-xs text-neutral-400">
                  {loadingHydrology ? 'Querying live USGS Water Services gauges...' : (hydrologyData?.note || 'No active USGS river/stream gauges found near this location.')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {hydrologyData.gauges.map((g) => (
                    <div key={g.siteCode} className="p-3.5 rounded-xl bg-neutral-900/80 border border-cyan-900/50 flex flex-col gap-2 text-[11px]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{g.siteName}</div>
                          <div className="text-[10px] text-neutral-400">
                            USGS {g.siteCode} • {g.distanceKm} km away
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {onFlyToCoordinates && (
                            <button
                              type="button"
                              onClick={() => onFlyToCoordinates([g.lon, g.lat], 11)}
                              className="p-1.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-600/60 text-cyan-200 cursor-pointer"
                              title="Fly to gauge"
                            >
                              <Navigation size={11} />
                            </button>
                          )}
                          <a
                            href={g.usgsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-sky-300"
                            title="Open USGS site page"
                          >
                            <ExternalLink size={11} />
                          </a>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-neutral-800 text-[10px]">
                        <div>
                          <span className="text-neutral-500 block">Gage Height</span>
                          <strong className="text-cyan-300">{g.gageHeightFt !== null ? `${g.gageHeightFt} ft` : '—'}</strong>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Discharge</span>
                          <strong className="text-white">{g.dischargeCfs !== null ? `${g.dischargeCfs.toLocaleString()} cfs` : '—'}</strong>
                        </div>
                        <div>
                          <span className="text-neutral-500 block">Water Temp</span>
                          <strong className="text-amber-200">{g.waterTempC !== null ? `${g.waterTempC}°C` : '—'}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: GLOBAL HISTORICAL & REAL-TIME SOIL CONTAMINATION */}
          {activeTab === 'SOIL' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-black/60 p-3 rounded-xl border border-neutral-800 text-xs">
                <div>
                  <span className="font-bold text-white">Global Historical &amp; Live Soil Contamination Intelligence</span>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    ISRIC SoilGrids v2.0 chemistry • Open-Meteo 4-depth live &amp; 30-day soil physics • EPA FRS (SEMS/TRIS/RCRA/ACRES) • USGS/EPA lab soil &amp; sediment samples • Global historical registry around {refLat.toFixed(2)}°, {refLon.toFixed(2)}°.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refreshSoilIntel(true)}
                  disabled={loadingSoil}
                  className="px-3 py-1.5 rounded-lg bg-amber-950 hover:bg-amber-900 border border-amber-500 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={12} className={loadingSoil ? 'animate-spin' : ''} />
                  <span>{loadingSoil ? 'Scanning...' : 'Refresh Soil'}</span>
                </button>
              </div>

              {soilIntel?.note && (
                <div className="p-2.5 rounded-lg bg-amber-950/35 border border-amber-600/40 text-[11px] text-amber-200">
                  {soilIntel.note}
                </div>
              )}

              {/* Contaminant Mobility & Active Runoff Banner */}
              {soilIntel && (
                <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-amber-900/50 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-amber-300 uppercase tracking-wider">Contaminant Mobility &amp; Runoff Assessment</span>
                    {soilIntel.mobility.activeRunoffMobilization && (
                      <span className="px-2 py-0.5 rounded bg-red-950/80 border border-red-500 text-red-200 text-[10px] font-bold">
                        ⚠ ACTIVE RUNOFF MOBILIZATION
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="p-2 rounded bg-black/40 border border-neutral-800">
                      <span className="text-neutral-400 block text-[10px]">Soil Texture</span>
                      <strong className="text-white">{soilIntel.mobility.soilTextureClass}</strong>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-neutral-800">
                      <span className="text-neutral-400 block text-[10px]">Heavy Metal Mobility</span>
                      <strong className={`uppercase ${
                        soilIntel.mobility.heavyMetalMobility === 'severe' ? 'text-red-400'
                          : soilIntel.mobility.heavyMetalMobility === 'high' ? 'text-orange-300'
                          : soilIntel.mobility.heavyMetalMobility === 'moderate' ? 'text-amber-200'
                          : 'text-emerald-300'
                      }`}>{soilIntel.mobility.heavyMetalMobility}</strong>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-neutral-800">
                      <span className="text-neutral-400 block text-[10px]">PFAS / Solvent Leaching</span>
                      <strong className={`uppercase ${
                        soilIntel.mobility.pfasSolventLeachingRisk === 'severe' ? 'text-red-400'
                          : soilIntel.mobility.pfasSolventLeachingRisk === 'high' ? 'text-orange-300'
                          : soilIntel.mobility.pfasSolventLeachingRisk === 'moderate' ? 'text-amber-200'
                          : 'text-emerald-300'
                      }`}>{soilIntel.mobility.pfasSolventLeachingRisk}</strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-neutral-300">{soilIntel.mobility.geochemicalSummary}</p>
                </div>
              )}

              {/* ISRIC SoilGrids v2.0 Chemistry Table */}
              <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-2">
                <div className="text-xs font-bold text-sky-300 uppercase tracking-wider">Global Baseline Soil Chemistry (ISRIC SoilGrids v2.0)</div>
                {!soilIntel?.chemistry ? (
                  <div className="text-[11px] text-neutral-400">
                    {loadingSoil ? 'Querying SoilGrids 250m chemistry profile...' : 'SoilGrids chemistry unavailable for this point (ocean/urban mask or proxy offline).'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] font-mono border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-800 text-neutral-400 text-[10px] uppercase">
                          <th className="py-1.5 pr-3">Depth</th>
                          <th className="py-1.5 pr-3">pH (H₂O)</th>
                          <th className="py-1.5 pr-3">Clay / Sand / Silt</th>
                          <th className="py-1.5 pr-3">SOC</th>
                          <th className="py-1.5 pr-3">CEC</th>
                          <th className="py-1.5 pr-3">Bulk Dens.</th>
                          <th className="py-1.5">Nitrogen</th>
                        </tr>
                      </thead>
                      <tbody>
                        {soilIntel.chemistry.map((row) => (
                          <tr key={row.depth} className="border-b border-neutral-800/60">
                            <td className="py-1.5 pr-3 font-bold text-white">{row.depth}</td>
                            <td className="py-1.5 pr-3 text-amber-200">{row.phH2O ?? '—'}</td>
                            <td className="py-1.5 pr-3 text-neutral-200">
                              {row.clayPct ?? '—'}% / {row.sandPct ?? '—'}% / {row.siltPct ?? '—'}%
                            </td>
                            <td className="py-1.5 pr-3 text-emerald-300">{row.socGkg !== null ? `${row.socGkg} g/kg` : '—'}</td>
                            <td className="py-1.5 pr-3 text-sky-200">{row.cecCmolKg !== null ? `${row.cecCmolKg} cmol/kg` : '—'}</td>
                            <td className="py-1.5 pr-3 text-neutral-300">{row.bulkDensityGcm3 !== null ? `${row.bulkDensityGcm3} g/cm³` : '—'}</td>
                            <td className="py-1.5 text-neutral-300">{row.nitrogenGkg !== null ? `${row.nitrogenGkg} g/kg` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Live 4-Depth Soil Physics + 30-Day ERA5 Trend */}
              {soilIntel?.physics && (
                <div className="p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider">Real-Time Soil Physics &amp; 30-Day ERA5 History</span>
                    <span className="text-[10px] text-neutral-400">24h Rain: <strong className="text-sky-300">{soilIntel.physics.precip24hMm} mm</strong></span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2 rounded bg-black/40 border border-neutral-800">
                      <div className="text-[9px] text-neutral-400 uppercase">0–1 cm Moisture</div>
                      <strong className="text-cyan-300">{soilIntel.physics.moisture0to1cm !== null ? `${soilIntel.physics.moisture0to1cm.toFixed(3)} m³/m³` : '—'}</strong>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-neutral-800">
                      <div className="text-[9px] text-neutral-400 uppercase">9–27 cm Moisture</div>
                      <strong className="text-cyan-200">{soilIntel.physics.moisture9to27cm !== null ? `${soilIntel.physics.moisture9to27cm.toFixed(3)} m³/m³` : '—'}</strong>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-neutral-800">
                      <div className="text-[9px] text-neutral-400 uppercase">Temp 0 cm / 18 cm</div>
                      <strong className="text-white">{soilIntel.physics.temp0cmC ?? '—'}°C / {soilIntel.physics.temp18cmC ?? '—'}°C</strong>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-neutral-800">
                      <div className="text-[9px] text-neutral-400 uppercase">30d Avg Moisture</div>
                      <strong className="text-emerald-300">{soilIntel.physics.archive30d?.avgMoisture0to7cm ?? '—'}</strong>
                    </div>
                  </div>
                  {soilIntel.physics.archive30d && (
                    <div className="text-[10px] text-neutral-400">
                      30-day ERA5 range ({soilIntel.physics.archive30d.days}d): {soilIntel.physics.archive30d.minMoisture0to7cm}–{soilIntel.physics.archive30d.maxMoisture0to7cm} m³/m³ • Avg Temp {soilIntel.physics.archive30d.avgTemp0to7cmC ?? '—'}°C • Total Precip {soilIntel.physics.archive30d.totalPrecipMm} mm
                    </div>
                  )}
                </div>
              )}

              {/* Live EPA FRS Facilities & WQP Lab Samples */}
              {(soilIntel?.epaFacilities.length || 0) > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-red-300 uppercase tracking-wider">
                    Live U.S. EPA Regulated Facilities Within 15 mi ({soilIntel?.epaFacilities.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
                    {soilIntel?.epaFacilities.slice(0, 20).map((f) => (
                      <div key={f.id} className="p-2.5 rounded-lg bg-neutral-900/75 border border-red-900/40 flex items-center justify-between gap-2 text-[11px]">
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">{f.name}</div>
                          <div className="text-[10px] text-neutral-400">
                            <span className="text-amber-300 font-bold">{f.program}</span> • {f.city}, {f.state} • {f.distanceKm} km
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onFlyToCoordinates && (
                            <button
                              type="button"
                              onClick={() => onFlyToCoordinates([f.lon, f.lat], 12)}
                              className="p-1 rounded bg-neutral-800 hover:bg-red-900/60 text-red-300 cursor-pointer"
                            >
                              <Navigation size={11} />
                            </button>
                          )}
                          <a href={f.epaUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-neutral-800 text-sky-300">
                            <ExternalLink size={11} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(soilIntel?.wqpSamples.length || 0) > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                    Live USGS / EPA Lab Soil &amp; Sediment Samples ({soilIntel?.wqpSamples.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1 scrollbar-thin">
                    {soilIntel?.wqpSamples.slice(0, 16).map((s) => (
                      <div key={s.id} className="p-2 rounded-lg bg-black/40 border border-purple-900/40 text-[10px] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-purple-200 truncate">{s.characteristic}: {s.value} {s.unit}</div>
                          <div className="text-neutral-400 truncate">{s.media} • {s.date || 'Archived'} • {s.organization}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Global Historical Soil Contamination Registry */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                    Global Historical Soil Contamination Registry
                  </h4>
                  <div className="flex flex-wrap gap-1 text-[9px]">
                    {(['ALL', 'NORTH_AMERICA', 'EUROPE', 'ASIA', 'AFRICA', 'SOUTH_AMERICA', 'OCEANIA', 'ARCTIC_EURASIA'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setSoilRegionFilter(r)}
                        className={`px-2 py-0.5 rounded border cursor-pointer ${
                          soilRegionFilter === r
                            ? 'bg-amber-950 border-amber-400 text-amber-200 font-bold'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {r.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 text-[9px]">
                  {(['ALL', 'HEAVY_METALS', 'PFAS', 'RADIOLOGICAL', 'DIOXINS_PCBS', 'MINING_TAILINGS', 'SOLVENTS_PESTICIDES', 'PETROLEUM_PAH'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSoilCategoryFilter(cat)}
                      className={`px-2 py-0.5 rounded border cursor-pointer ${
                        soilCategoryFilter === cat
                          ? 'bg-red-950 border-red-400 text-red-200 font-bold'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      {cat.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1 scrollbar-thin">
                  {(soilIntel?.nearestHistoricalSites || [])
                    .filter((s) => soilRegionFilter === 'ALL' || s.region === soilRegionFilter)
                    .filter((s) => soilCategoryFilter === 'ALL' || s.category === soilCategoryFilter)
                    .slice(0, 24)
                    .map((site) => (
                      <div key={site.id} className="p-3 rounded-xl bg-neutral-900/75 border border-neutral-800 space-y-1 text-[11px]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{site.name}</div>
                            <div className="text-[10px] text-neutral-400">
                              {site.country} • {site.category.replace('_', ' ')} • {site.distanceKm !== undefined ? `${site.distanceKm.toLocaleString()} km` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {onFlyToCoordinates && (
                              <button
                                type="button"
                                onClick={() => onFlyToCoordinates([site.lon, site.lat], 10)}
                                className="p-1 rounded bg-neutral-800 hover:bg-amber-900/60 text-amber-300 cursor-pointer"
                              >
                                <Navigation size={11} />
                              </button>
                            )}
                            <a href={site.referenceUrl} target="_blank" rel="noopener noreferrer" className="p-1 rounded bg-neutral-800 text-sky-300">
                              <ExternalLink size={11} />
                            </a>
                          </div>
                        </div>
                        <div className="text-[10px] text-amber-200">{site.primaryContaminants.join(', ')}</div>
                        <p className="text-[10px] text-neutral-400 line-clamp-2">{site.summary}</p>
                      </div>
                    ))}
                </div>
              </div>

              {/* Official Global Soil Portals */}
              <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-3 space-y-2">
                <div className="text-[10px] text-neutral-400 uppercase font-bold">Official Global Soil &amp; Contamination Registries</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {OFFICIAL_SOIL_PORTALS.map((portal) => (
                    <a
                      key={portal.id}
                      href={portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-black/40 hover:bg-neutral-800 border border-neutral-800 flex items-start justify-between gap-2 text-[10px]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sky-200 truncate">{portal.label}</div>
                        <div className="text-[9px] text-neutral-400">{portal.org}</div>
                      </div>
                      <ExternalLink size={10} className="text-neutral-400 shrink-0 mt-0.5" />
                    </a>
                  ))}
                </div>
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
