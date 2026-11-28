import React, { useState, useEffect } from 'react';
import {
  AprsSatelliteEngine,
  AprsFrequencyPreset,
  GatewayMode,
  AprsPacket,
  UgsSensorNode,
  SatelliteBeacon,
} from '../lib/satellite/aprsSatelliteEngine';

interface AprsSatelliteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToItem?: (lon: number, lat: number) => void;
}

export const AprsSatelliteModal: React.FC<AprsSatelliteModalProps> = ({
  isOpen,
  onClose,
  onFlyToItem,
}) => {
  const [frequency, setFrequency] = useState<AprsFrequencyPreset>(AprsSatelliteEngine.getFrequency());
  const [gatewayMode, setGatewayMode] = useState<GatewayMode>(AprsSatelliteEngine.getMode());
  const [isConnected, setIsConnected] = useState<boolean>(AprsSatelliteEngine.isGatewayConnected());
  const [stations, setStations] = useState<AprsPacket[]>(AprsSatelliteEngine.getStations());
  const [ugsNodes, setUgsNodes] = useState<UgsSensorNode[]>(AprsSatelliteEngine.getUgsNodes());
  const [satBeacon, setSatBeacon] = useState<SatelliteBeacon>(AprsSatelliteEngine.getSatelliteBeacon());
  const [activeTab, setActiveTab] = useState<'APRS' | 'UGS' | 'SATELLITE'>('APRS');
  const [copiedSos, setCopiedSos] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setStations(AprsSatelliteEngine.getStations());
      setUgsNodes(AprsSatelliteEngine.getUgsNodes());
      setSatBeacon(AprsSatelliteEngine.getSatelliteBeacon());
      setIsConnected(AprsSatelliteEngine.isGatewayConnected());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFrequencyChange = (freq: AprsFrequencyPreset) => {
    AprsSatelliteEngine.setFrequency(freq);
    setFrequency(freq);
  };

  const handleModeChange = (mode: GatewayMode) => {
    AprsSatelliteEngine.setMode(mode);
    setGatewayMode(mode);
  };

  const handleToggleConnection = () => {
    const state = AprsSatelliteEngine.toggleConnection();
    setIsConnected(state);
  };

  const handleInjectPacket = () => {
    AprsSatelliteEngine.injectTestAprsBeacon();
    setStations(AprsSatelliteEngine.getStations());
  };

  const handleToggleUgs = (id: string) => {
    AprsSatelliteEngine.toggleUgsTrip(id);
    setUgsNodes(AprsSatelliteEngine.getUgsNodes());
  };

  const handleCopySatSos = () => {
    const text = `IRIDIUM SBD SOS BEACON [${satBeacon.callsign}] IMEI: ${satBeacon.imei} | Lat: ${satBeacon.latitude}, Lon: ${satBeacon.longitude} | MSG: ${satBeacon.emergencyMessage}`;
    navigator.clipboard.writeText(text);
    setCopiedSos(true);
    setTimeout(() => setCopiedSos(false), 2200);
  };

  return (
    <div
      data-testid="aprs-satellite-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-purple-800/80 rounded-xl shadow-[0_0_35px_rgba(168,85,247,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-purple-800/60 bg-gradient-to-r from-zinc-950 via-purple-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">🛰️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-purple-300">
                  GLOBAL SATELLITE & APRS TRACKING GATEWAY
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-700 font-bold">
                  NON-CELLULAR
                </span>
              </div>
              <p className="text-xs text-gray-400">
                144.390 MHz AX.25 demodulation, Iridium SBD beacons, & Unattended Ground Sensors
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="aprs-satellite-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Top Control Bar (100% Zero-Slider Rule: Discrete Chips & Buttons Only) */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Frequency Chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-gray-400 uppercase text-[11px]">Frequency:</span>
            {(
              [
                ['144.390_US', '144.390 US'],
                ['144.800_EU', '144.800 EU'],
                ['430.512_UHF', '430.512 UHF'],
              ] as [AprsFrequencyPreset, string][]
            ).map(([fKey, label]) => (
              <button
                key={fKey}
                type="button"
                data-testid={`aprs-freq-${fKey.toLowerCase()}`}
                onClick={() => handleFrequencyChange(fKey)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                  frequency === fKey
                    ? 'bg-purple-950 text-purple-300 border-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.4)]'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800 hover:text-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Connection Master Toggle */}
          <button
            type="button"
            data-testid="aprs-btn-toggle-conn"
            onClick={handleToggleConnection}
            className={`px-3 py-1 rounded text-xs font-bold border transition flex items-center gap-1.5 ${
              isConnected
                ? 'bg-emerald-950 text-emerald-300 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-ping' : 'bg-gray-500'}`} />
            {isConnected ? 'GATEWAY ONLINE' : 'DISCONNECTED'}
          </button>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              data-testid="aprs-tab-stations"
              onClick={() => setActiveTab('APRS')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'APRS'
                  ? 'bg-purple-950 text-purple-300 border border-purple-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              APRS ({stations.length})
            </button>
            <button
              type="button"
              data-testid="aprs-tab-ugs"
              onClick={() => setActiveTab('UGS')}
              className={`px-3 py-1 rounded text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'UGS'
                  ? 'bg-purple-950 text-purple-300 border border-purple-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              UGS GRID ({ugsNodes.length})
            </button>
            <button
              type="button"
              data-testid="aprs-tab-satellite"
              onClick={() => setActiveTab('SATELLITE')}
              className={`px-3 py-1 rounded text-xs font-bold transition ${
                activeTab === 'SATELLITE'
                  ? 'bg-purple-950 text-purple-300 border border-purple-700'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              IRIDIUM SOS
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {/* Active Emergency SOS Banner if triggered */}
          {satBeacon.isSosActive && (
            <div className="p-3.5 rounded-lg border border-red-600 bg-red-950/40 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              <div className="flex items-center gap-2.5">
                <span className="text-xl animate-bounce">🚨</span>
                <div>
                  <div className="font-bold text-red-300 flex items-center gap-2">
                    <span>IRIDIUM SBD SATELLITE DISTRESS BEACON ACTIVE</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-900 text-white font-bold">EMERGENCY</span>
                  </div>
                  <div className="text-[11px] text-gray-300 mt-0.5">
                    {satBeacon.emergencyMessage} (Coords: {satBeacon.latitude.toFixed(4)}, {satBeacon.longitude.toFixed(4)})
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="aprs-btn-sat-flyto"
                  onClick={() => {
                    if (onFlyToItem) onFlyToItem(satBeacon.longitude, satBeacon.latitude);
                  }}
                  className="px-2.5 py-1 rounded bg-red-900 text-white font-bold hover:bg-red-800 transition text-[11px]"
                >
                  MAP
                </button>
                <button
                  type="button"
                  data-testid="aprs-btn-copy-sat"
                  onClick={handleCopySatSos}
                  className="px-2.5 py-1 rounded bg-zinc-800 text-gray-200 border border-zinc-700 hover:bg-zinc-700 transition text-[11px]"
                >
                  {copiedSos ? 'COPIED!' : 'COPY SOS'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'APRS' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>DEMODULATED AX.25 PACKET STREAM</span>
                <button
                  type="button"
                  data-testid="aprs-btn-inject-pkt"
                  onClick={handleInjectPacket}
                  className="px-2.5 py-1 rounded bg-purple-950 text-purple-300 border border-purple-700 hover:bg-purple-900 font-bold transition text-[11px]"
                >
                  + INJECT SAR BEACON
                </button>
              </div>

              <div className="space-y-2.5">
                {stations.map((stn) => (
                  <div
                    key={stn.id}
                    className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                          stn.sourceType === 'SAR_BEACON'
                            ? 'bg-red-950 text-red-300 border border-red-700'
                            : stn.sourceType === 'MOBILE'
                            ? 'bg-purple-950 text-purple-300 border border-purple-700'
                            : 'bg-zinc-800 text-gray-300'
                        }`}>
                          {stn.sourceType}
                        </span>
                        <span className="font-bold text-gray-200">{stn.callsign}</span>
                        <span className="text-[11px] text-gray-400">({stn.comment})</span>
                      </div>
                      <div className="font-mono text-[10px] text-gray-500 bg-black/40 px-2 py-0.5 rounded border border-zinc-900">
                        {stn.rawPacket}
                      </div>
                      <div className="text-[11px] text-gray-400 flex gap-4">
                        <span>Speed: <strong>{stn.speedKmh} km/h</strong></span>
                        <span>Heading: <strong>{stn.courseDeg}°</strong></span>
                        <span>Altitude: <strong>{stn.altitudeMeters}m</strong></span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`aprs-btn-flyto-${stn.id}`}
                      onClick={() => {
                        if (onFlyToItem) onFlyToItem(stn.longitude, stn.latitude);
                      }}
                      className="px-3 py-1 rounded bg-purple-950 text-purple-300 border border-purple-700 hover:bg-purple-900 font-bold transition text-xs shrink-0"
                    >
                      MAP
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'UGS' && (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 mb-1">
                REMOTE UNATTENDED GROUND SENSOR (UGS) PERIMETER ARRAY
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {ugsNodes.map((node) => (
                  <div
                    key={node.id}
                    className={`p-3.5 rounded-lg border transition space-y-2 ${
                      node.status === 'TRIPPED_ALERT'
                        ? 'bg-amber-950/40 border-amber-600/80 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                        : 'bg-zinc-900/50 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-200">{node.callsign}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 text-gray-300 font-bold">
                          {node.sensorType}
                        </span>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                        node.status === 'TRIPPED_ALERT'
                          ? 'bg-amber-900 text-amber-200 border border-amber-500 animate-pulse'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                      }`}>
                        {node.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-gray-400 space-y-0.5">
                      <div>Battery: <strong className="text-gray-200">{node.batteryPercent}%</strong> | Signal: <strong>{node.signalDbm} dBm</strong></div>
                      <div>Last Trigger: <strong>{node.lastTripTimestamp ? '15s ago' : 'No Trip In 24h'}</strong></div>
                    </div>

                    <div className="flex items-center gap-2 pt-1 border-t border-zinc-800">
                      <button
                        type="button"
                        data-testid={`aprs-btn-trip-${node.id}`}
                        onClick={() => handleToggleUgs(node.id)}
                        className={`flex-1 py-1 rounded font-bold border transition text-[11px] ${
                          node.status === 'TRIPPED_ALERT'
                            ? 'bg-zinc-800 text-gray-300 border-zinc-700'
                            : 'bg-amber-950 text-amber-300 border-amber-700 hover:bg-amber-900'
                        }`}
                      >
                        {node.status === 'TRIPPED_ALERT' ? 'RESET SENSOR' : 'TRIGGER TRIP DRILL'}
                      </button>
                      <button
                        type="button"
                        data-testid={`aprs-btn-ugs-flyto-${node.id}`}
                        onClick={() => {
                          if (onFlyToItem) onFlyToItem(node.coordinates[0], node.coordinates[1]);
                        }}
                        className="px-2.5 py-1 rounded bg-purple-950 text-purple-300 border border-purple-700 hover:bg-purple-900 font-bold transition text-[11px]"
                      >
                        MAP
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'SATELLITE' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-purple-800/70 bg-purple-950/20 text-xs space-y-2">
                <div className="font-bold text-purple-300 uppercase flex items-center gap-1.5">
                  <span>🛰️</span> Iridium SBD Direct Satellite Uplink
                </div>
                <p className="text-gray-300">
                  Direct short-burst data transceiver interface for Garmin inReach, SPOT Gen4, and RockSTAR Iridium satellite communicators. Operates globally even when RF line-of-sight and repeaters are compromised.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/50 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-200">DEVICE: {satBeacon.callsign}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-900 text-purple-200 font-bold">
                    {satBeacon.deviceType}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-400">
                  <div>IMEI: <strong className="text-gray-200">{satBeacon.imei}</strong></div>
                  <div>Battery: <strong className="text-emerald-300">{satBeacon.batteryPercent}%</strong></div>
                  <div>Latitude: <strong className="text-gray-200">{satBeacon.latitude.toFixed(4)}°N</strong></div>
                  <div>Longitude: <strong className="text-gray-200">{satBeacon.longitude.toFixed(4)}°W</strong></div>
                </div>
                <div className="p-2.5 rounded bg-black/50 border border-zinc-900 font-mono text-[11px] text-red-300">
                  {satBeacon.emergencyMessage}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>GATEWAY: SPHINX-APRS-IS</span>
            <span>•</span>
            <span className="text-purple-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="aprs-satellite-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-purple-950 text-purple-300 border border-purple-600 hover:bg-purple-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
