// src/components/P2PTacticalSyncModal.tsx
// SPHINX Tactical OS // Peer-to-Peer Tactical Data Sync (Local P2P via WebRTC / CRDTs)
// 100% ZERO-SLIDER RULE ENFORCED: Discrete category chips, sync buttons, and peer cards.

"use client";
import React, { useState, useEffect } from 'react';
import {
  Share2, Users, Wifi, Shield, RefreshCw, Copy, Check,
  X, Radio, MapPin, Navigation, AlertTriangle, Layers
} from 'lucide-react';
import {
  P2PTacticalSyncEngine,
  TacticalPeerNode,
  SyncedTacticalItem
} from '../lib/mesh/p2pTacticalSyncEngine';

interface P2PTacticalSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToItem?: (lon: number, lat: number) => void;
}

type SyncCategoryFilter = 'ALL' | 'MARKER' | 'GEOFENCE' | 'EGRESS_CORRIDOR';

export function P2PTacticalSyncModal({
  isOpen,
  onClose,
  onFlyToItem
}: P2PTacticalSyncModalProps) {
  const [peers, setPeers] = useState<TacticalPeerNode[]>(P2PTacticalSyncEngine.getPeers());
  const [items, setItems] = useState<SyncedTacticalItem[]>(P2PTacticalSyncEngine.getSyncedItems());
  const [category, setCategory] = useState<SyncCategoryFilter>('ALL');
  const [copiedCode, setCopiedCode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPeers(P2PTacticalSyncEngine.getPeers());
      setItems(P2PTacticalSyncEngine.getSyncedItems());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSyncPulse = () => {
    setIsSyncing(true);
    setTimeout(() => {
      P2PTacticalSyncEngine.triggerSyncPulse();
      setPeers(P2PTacticalSyncEngine.getPeers());
      setIsSyncing(false);
    }, 400);
  };

  const handleCopyCode = () => {
    const code = P2PTacticalSyncEngine.getPairingCode();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const filteredItems = category === 'ALL'
    ? items
    : items.filter(item => item.type === category);

  return (
    <div
      data-testid="p2p-tactical-sync-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-950 border border-purple-500/40 rounded-xl shadow-[0_0_50px_rgba(168,85,247,0.2)] flex flex-col overflow-hidden text-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-purple-500/30 bg-neutral-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.25)]">
              <Share2 size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  Peer-to-Peer Tactical Data Sync
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-purple-950 text-purple-300 border border-purple-500/60">
                  WEBRTC / CRDT MESH
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/60">
                  ZERO-SERVER P2P
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                Decentralized State Sync • Tactical Waypoint Replication • Conflict-Free CRDTs
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-p2p-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tactical Control Bar: Pairing Code & Sync Pulse (100% Zero-Slider Rule) */}
        <div className="p-4 bg-neutral-900/60 border-b border-white/5 flex items-center justify-between flex-wrap gap-3 shrink-0 font-mono">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">
              LOCAL HOST: <strong className="text-white">{P2PTacticalSyncEngine.getLocalCallsign()}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-gray-400 font-bold">PAIRING CODE:</span>
              <span className="px-2 py-0.5 rounded bg-black/80 text-purple-300 border border-purple-500/50 font-bold text-xs tracking-wider">
                {P2PTacticalSyncEngine.getPairingCode()}
              </span>
              <button
                type="button"
                data-testid="btn-p2p-copy-code"
                onClick={handleCopyCode}
                className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 border border-white/10 transition-colors"
              >
                {copiedCode ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-p2p-sync-pulse"
            onClick={handleSyncPulse}
            disabled={isSyncing}
            className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_0_12px_rgba(168,85,247,0.35)] transition-all"
          >
            <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
            <span>{isSyncing ? 'BROADCASTING PULSE...' : 'BROADCAST SYNC PULSE'}</span>
          </button>
        </div>

        {/* Content Body: Connected Peers + Synced Items Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono">
          {/* Active Connected Peer Nodes */}
          <div className="bg-neutral-900/40 border border-white/10 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-purple-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Connected Peer Roster ({peers.length} Nodes in Swarm)
                </h4>
              </div>
              <span className="text-[10px] text-gray-400">AIR-GAPPED LOCAL AD-HOC SUBNET</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {peers.map(peer => (
                <div
                  key={peer.id}
                  className="p-2.5 rounded-lg bg-black/60 border border-purple-500/30 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-purple-300">{peer.callsign}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                      {peer.status}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 flex items-center justify-between">
                    <span>ROLE: {peer.role}</span>
                    <span className="text-emerald-400">{peer.latencyMs} ms</span>
                  </div>
                  <div className="text-[9px] text-gray-500 flex items-center justify-between pt-1">
                    <span>PACKETS: {peer.packetsReceived}</span>
                    <span>SYNC: {peer.lastSyncTimestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Synced Tactical Items Feed with Category Filter Chips */}
          <div className="bg-neutral-900/40 border border-white/10 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-purple-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Replicated Tactical State ({filteredItems.length} Entities)
                </h4>
              </div>

              {/* Category Filter Chips (100% Zero-Slider Rule) */}
              <div className="flex items-center gap-1.5">
                {(['ALL', 'MARKER', 'GEOFENCE', 'EGRESS_CORRIDOR'] as SyncCategoryFilter[]).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    data-testid={`p2p-filter-${cat.toLowerCase()}`}
                    onClick={() => setCategory(cat)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-all ${
                      category === cat
                        ? 'bg-purple-950 text-purple-300 border-purple-500'
                        : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 divide-y divide-white/5">
              {filteredItems.map(item => (
                <div key={item.id} className="pt-1.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-neutral-800 text-purple-300 border border-purple-900">
                      {item.type}
                    </span>
                    <span className="font-bold text-white">{item.label}</span>
                    <span className="text-[10px] text-gray-400">by {item.authorCallsign}</span>
                    <span className="text-[9px] text-gray-500">[{item.coordinates[0].toFixed(3)}, {item.coordinates[1].toFixed(3)}]</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-gray-500">CLOCK #{item.lamportClock}</span>
                    {onFlyToItem && (
                      <button
                        type="button"
                        onClick={() => onFlyToItem(item.coordinates[0], item.coordinates[1])}
                        className="text-[10px] text-purple-400 hover:text-purple-300 hover:underline"
                      >
                        Fly Here
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
