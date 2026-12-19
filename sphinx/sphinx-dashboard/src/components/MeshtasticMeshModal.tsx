// src/components/MeshtasticMeshModal.tsx
"use client";
import React, { useState, useEffect } from 'react';
import {
  Radio, Wifi, Bluetooth, Send, AlertTriangle, ShieldCheck,
  Battery, Signal, MapPin, X, Check, RefreshCw, Zap,
  Copy, Target, Compass, Users
} from 'lucide-react';
import {
  MeshtasticBleBridge, MeshNode, MeshMessage, LORA_PRESETS, LoRaFrequencyPreset
} from '../lib/mesh/meshtasticBleBridge';
import {
  CotMeshRelayEngine, TacticalSquadNode, TacticalCotMarker, CotType
} from '../lib/mesh/cotMeshRelayEngine';
import { isDefaultUnsetHomeLocation } from '../lib/alerts/alertDispatchEngine';

interface MeshtasticMeshModalProps {
  isOpen: boolean;
  onClose: () => void;
  mapCenter?: { lat: number; lon: number };
}

export function MeshtasticMeshModal({ isOpen, onClose, mapCenter }: MeshtasticMeshModalProps) {
  const [status, setStatus] = useState(MeshtasticBleBridge.getStatus());
  const [nodes, setNodes] = useState<MeshNode[]>(MeshtasticBleBridge.getNodes());
  const [messages, setMessages] = useState<MeshMessage[]>(MeshtasticBleBridge.getMessages());
  const [inputText, setInputText] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [activeView, setActiveView] = useState<'chat' | 'cot'>('chat');
  const [squadNodes, setSquadNodes] = useState<TacticalSquadNode[]>([]);
  const [cotMarkers, setCotMarkers] = useState<TacticalCotMarker[]>([]);
  const [copiedCot, setCopiedCot] = useState(false);
  const [coordWarning, setCoordWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStatus(MeshtasticBleBridge.getStatus());
    setNodes(MeshtasticBleBridge.getNodes());
    setMessages(MeshtasticBleBridge.getMessages());
    setSquadNodes(CotMeshRelayEngine.getSquadNodes());
    setCotMarkers(CotMeshRelayEngine.getMarkers());
  }, [isOpen]);

  useEffect(() => {
    if (mapCenter && !isDefaultUnsetHomeLocation(mapCenter)) {
      setCoordWarning(null);
    }
  }, [mapCenter?.lat, mapCenter?.lon]);

  const refreshCot = () => {
    setSquadNodes(CotMeshRelayEngine.getSquadNodes());
    setCotMarkers(CotMeshRelayEngine.getMarkers());
  };

  const handleCopyCotXml = () => {
    const xml = CotMeshRelayEngine.generateMissionPackageXml();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(xml);
      setCopiedCot(true);
      setTimeout(() => setCopiedCot(false), 2000);
    }
  };

  const handleDropMarker = (type: CotType, label: string, notes: string) => {
    if (!mapCenter || isDefaultUnsetHomeLocation(mapCenter)) {
      setCoordWarning('Set your Home Location or pan the map to a real coordinate before broadcasting SOS or dropping a CoT marker.');
      return;
    }
    setCoordWarning(null);
    CotMeshRelayEngine.addMarker({
      callsign: label.toUpperCase().replace(/\s+/g, '-'),
      type,
      label,
      coordinates: [mapCenter.lon, mapCenter.lat],
      createdBy: 'OPERATOR',
      notes
    });
    refreshCot();
  };

  if (!isOpen) return null;

  const handleConnect = async () => {
    setIsConnecting(true);
    await MeshtasticBleBridge.connectBle();
    setStatus(MeshtasticBleBridge.getStatus());
    setIsConnecting(false);
  };

  const handleDisconnect = () => {
    MeshtasticBleBridge.disconnect();
    setStatus(MeshtasticBleBridge.getStatus());
  };

  const handlePresetChange = (preset: LoRaFrequencyPreset) => {
    MeshtasticBleBridge.setFrequencyPreset(preset);
    setStatus(MeshtasticBleBridge.getStatus());
  };

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    MeshtasticBleBridge.sendMessage(inputText);
    setMessages(MeshtasticBleBridge.getMessages());
    setInputText('');
  };

  const handleBroadcastSos = () => {
    if (!mapCenter || isDefaultUnsetHomeLocation(mapCenter)) {
      setCoordWarning('Set your Home Location or pan the map to a real coordinate before broadcasting SOS or dropping a CoT marker.');
      return;
    }
    setCoordWarning(null);
    MeshtasticBleBridge.broadcastSosBeacon(mapCenter.lat, mapCenter.lon);
    setMessages(MeshtasticBleBridge.getMessages());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-neutral-950 border border-emerald-500/30 rounded-xl shadow-[0_0_50px_rgba(16,185,129,0.2)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-500/20 bg-neutral-900/80 shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
              <Radio className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  Meshtastic LoRa Hardware Mesh
                </h2>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                  status.isConnected 
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/50' 
                    : 'bg-neutral-800 text-gray-400 border border-gray-700'
                }`}>
                  {status.isConnected ? 'ONLINE • BLE LINKED' : 'DISCONNECTED'}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                Off-Grid Tactical RF Network • Zero Cell/Satellite Dependency
              </p>
            </div>
          </div>
          <button 
            type="button"
            data-testid="btn-close-meshtastic-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tactical Frequency Preset Chips (100% Zero-Slider Rule) */}
        <div className="px-5 py-2.5 bg-neutral-900/40 border-b border-white/5 flex items-center gap-2 overflow-x-auto shrink-0 text-xs font-mono">
          <span className="text-gray-500 text-[10px] uppercase font-bold pr-1">Band:</span>
          {(Object.keys(LORA_PRESETS) as LoRaFrequencyPreset[]).map(p => (
            <button
              key={p}
              type="button"
              onClick={() => handlePresetChange(p)}
              className={`px-2.5 py-1 rounded border transition-colors ${
                status.currentPreset === p
                  ? 'bg-emerald-950 border-emerald-400 text-emerald-300 font-bold shadow-sm'
                  : 'bg-black/30 border-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {LORA_PRESETS[p].channelName} ({LORA_PRESETS[p].frequencyMhz} MHz)
            </button>
          ))}
        </div>

        {/* View Mode Bar */}
        <div className="px-5 py-2 bg-neutral-900/80 border-b border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="tab-lora-chat"
              onClick={() => setActiveView('chat')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition-all ${
                activeView === 'chat'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                  : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
              }`}
            >
              <Radio size={12} />
              <span>RF Mesh Messages</span>
            </button>
            <button
              type="button"
              data-testid="tab-atak-cot"
              onClick={() => setActiveView('cot')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition-all ${
                activeView === 'cot'
                  ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                  : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
              }`}
            >
              <Target size={12} />
              <span>ATAK / Cursor-on-Target (CoT) Relay</span>
            </button>
          </div>
          <span className="text-[10px] text-gray-400 font-mono hidden sm:inline">
            MIL-STD-2525D / CoT XML v2.0
          </span>
        </div>

        {coordWarning && (
          <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-lg bg-amber-950/60 border border-amber-500/60 text-amber-200 text-xs font-mono">
            {coordWarning}
          </div>
        )}

        {/* Content Body */}
        {activeView === 'cot' ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Squad Tactical Roster */}
            <div className="bg-neutral-900/50 border border-cyan-500/30 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-cyan-400" />
                  <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                    Friendly Squad Telemetry ({squadNodes.length} Operators)
                  </h4>
                </div>
                <button
                  type="button"
                  data-testid="btn-copy-cot-xml"
                  onClick={handleCopyCotXml}
                  className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono font-bold text-[11px] flex items-center gap-1.5 transition-all shadow-sm"
                >
                  {copiedCot ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}
                  <span>{copiedCot ? 'COPIED TO CLIPBOARD' : 'EXPORT ATAK MISSION PACKAGE (XML)'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                {squadNodes.map(node => (
                  <div
                    key={node.uid}
                    className="p-2.5 rounded-lg bg-black/60 border border-white/10 font-mono space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-emerald-300">{node.callsign}</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-neutral-800 text-cyan-300 border border-cyan-800">
                        {node.role}
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-400 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Battery size={11} className="text-emerald-400" /> {node.batteryPct}%
                      </span>
                      <span className="flex items-center gap-1">
                        <Signal size={11} className="text-cyan-400" /> {node.snrDb} dB
                      </span>
                    </div>
                    <div className="text-[9px] text-gray-500 truncate">
                      [{node.coordinates[0].toFixed(3)}, {node.coordinates[1].toFixed(3)}] ({node.altitudeMeters}m)
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Tactical Marker Drop Buttons (100% Zero-Slider Rule) */}
            <div className="bg-neutral-900/40 border border-white/10 rounded-xl p-3.5 space-y-2.5">
              <span className="text-[11px] font-mono text-gray-400 uppercase font-bold tracking-wider block">
                BROADCAST TACTICAL COT MARKER TO SQUAD:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="btn-drop-rally"
                  onClick={() => handleDropMarker('b-m-p-w', 'Rally Alpha', 'Squad rendezvous waypoint with cover')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-600/50 text-xs font-mono font-bold flex items-center gap-1.5"
                >
                  <MapPin size={12} />
                  <span>+ Drop Rally Point</span>
                </button>
                <button
                  type="button"
                  data-testid="btn-drop-medevac"
                  onClick={() => handleDropMarker('b-d-n', 'Medevac LZ', 'Flat 100m touchdown zone, clear approaches')}
                  className="px-3 py-1.5 rounded-lg bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-600/50 text-xs font-mono font-bold flex items-center gap-1.5"
                >
                  <AlertTriangle size={12} />
                  <span>+ Drop Medevac LZ</span>
                </button>
                <button
                  type="button"
                  data-testid="btn-drop-cache"
                  onClick={() => handleDropMarker('b-m-p-c', 'Supply Cache', 'Secondary fuel, water, and battery depot')}
                  className="px-3 py-1.5 rounded-lg bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-600/50 text-xs font-mono font-bold flex items-center gap-1.5"
                >
                  <Zap size={12} />
                  <span>+ Drop Supply Cache</span>
                </button>
              </div>

              {/* Active Placed Markers List */}
              <div className="pt-2 divide-y divide-white/5 space-y-1.5">
                {cotMarkers.map(marker => (
                  <div key={marker.id} className="pt-1.5 flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-400 font-bold">{marker.callsign}</span>
                      <span className="text-gray-400">({marker.label})</span>
                      <span className="text-[10px] text-gray-500">[{marker.coordinates[0].toFixed(3)}, {marker.coordinates[1].toFixed(3)}]</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        CotMeshRelayEngine.removeMarker(marker.id);
                        refreshCot();
                      }}
                      className="text-[10px] text-red-400 hover:text-red-300 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Live ATAK XML Payload Preview */}
            <div className="bg-black/80 border border-white/10 rounded-xl p-3 space-y-1.5">
              <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider block">
                LIVE MIL-STD-2525 COT XML STREAM (OVER-THE-AIR LORA PAYLOAD):
              </span>
              <pre className="text-[10px] font-mono text-emerald-400/90 bg-black p-2.5 rounded border border-white/5 overflow-x-auto max-h-36">
                {CotMeshRelayEngine.generateMissionPackageXml().slice(0, 750)}...
              </pre>
            </div>
          </div>
        ) : (
        /* Content Body: Split View for Nodes & Messages */
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          
          {/* Left: Active Nodes List */}
          <div className="md:col-span-5 border-r border-white/10 flex flex-col h-full overflow-hidden bg-neutral-950/40">
            <div className="p-3 bg-neutral-900/40 border-b border-white/5 flex items-center justify-between text-[11px] font-mono text-gray-400 shrink-0">
              <span>Roster ({nodes.length} Nodes Discovered)</span>
              {status.isConnected ? (
                <button 
                  type="button" 
                  onClick={handleDisconnect}
                  className="text-red-400 hover:underline text-[10px]"
                >
                  Disconnect BLE
                </button>
              ) : (
                <button 
                  type="button" 
                  onClick={handleConnect}
                  disabled={isConnecting}
                  className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-[10px] flex items-center gap-1"
                >
                  <Bluetooth className="w-3 h-3" />
                  <span>{isConnecting ? 'Linking...' : 'Connect Hardware'}</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/5 custom-scrollbar p-2 space-y-2">
              {nodes.map(node => (
                <div key={node.num} className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1.5 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300">{node.user.longName}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-gray-300">
                      [{node.user.shortName}]
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <Battery className="w-3 h-3 text-emerald-400" />
                      {node.deviceMetrics?.batteryLevel}% ({node.deviceMetrics?.voltage}V)
                    </span>
                    <span className="flex items-center gap-1">
                      <Signal className="w-3 h-3 text-cyan-400" />
                      {node.rssi} dBm (SNR {node.snr})
                    </span>
                  </div>
                  {node.position && (
                    <div className="text-[10px] text-gray-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-400" />
                      {node.position.latitude.toFixed(4)}°N, {node.position.longitude.toFixed(4)}°W ({node.position.altitude}m)
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Tactical Mesh Chat & Emergency SOS */}
          <div className="md:col-span-7 flex flex-col h-full overflow-hidden bg-neutral-900/20">
            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {messages.map(m => (
                <div 
                  key={m.id} 
                  className={`p-3 rounded-xl border text-xs font-mono space-y-1 ${
                    m.isEmergency
                      ? 'bg-red-950/80 border-red-500/80 text-red-200 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse'
                      : m.fromShort === 'ME'
                        ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-100 ml-6'
                        : 'bg-black/50 border-white/10 text-gray-200 mr-6'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-gray-400">
                    <span className="font-bold text-emerald-400">{m.fromShort} ({m.from})</span>
                    <span>{m.timestamp}</span>
                  </div>
                  <div className="text-sm leading-relaxed">{m.text}</div>
                </div>
              ))}
            </div>

            {/* Input & SOS Bar */}
            <div className="p-3 border-t border-white/10 bg-black/60 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Transmit encrypted LoRa message over mesh..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="flex-1 px-3 py-2 bg-neutral-900 border border-white/15 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-400 font-mono"
                />
                <button
                  type="button"
                  onClick={handleSendMessage}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>

              {/* Emergency SOS Broadcast Button */}
              <button
                type="button"
                onClick={handleBroadcastSos}
                className="w-full py-1.5 rounded-lg bg-red-900/60 hover:bg-red-900 border border-red-500/60 text-red-200 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                <span>Broadcast Emergency Mesh SOS Beacon</span>
              </button>
            </div>

          </div>

        </div>
        )}

      </div>
    </div>
  );
}
