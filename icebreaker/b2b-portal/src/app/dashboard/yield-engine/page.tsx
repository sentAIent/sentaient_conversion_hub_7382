"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_YIELD_AND_SECURITY = gql`
  query GetYieldAndSecurity($venueId: String!) {
    getVenueYieldState(venueId: $venueId) {
      baseCover
      currentCover
      surgeMultiplier
      flashPromoActive
      flashPromoText
    }
    getNetworkSecurityAlerts {
      id
      reportedByVenueId
      subjectName
      passId
      reason
      severity
      createdAt
    }
    getVIPTableUpsells(venueId: $venueId) {
      id
      boothName
      items
      totalAmount
      status
      createdAt
    }
  }
`;

const UPDATE_YIELD_RULE = gql`
  mutation UpdateVenueYieldRule($venueId: String!, $baseCover: Float!, $surgeMultiplier: Float!, $flashPromoActive: Boolean!, $flashPromoText: String) {
    updateVenueYieldRule(venueId: $venueId, baseCover: $baseCover, surgeMultiplier: $surgeMultiplier, flashPromoActive: $flashPromoActive, flashPromoText: $flashPromoText) {
      currentCover
      surgeMultiplier
      flashPromoActive
    }
  }
`;

const FLAG_NETWORK_BAN = gql`
  mutation FlagNetworkBan($venueId: String!, $subjectName: String!, $passId: String, $reason: String!, $severity: String!) {
    flagNetworkBan(venueId: $venueId, subjectName: $subjectName, passId: $passId, reason: $reason, severity: $severity) {
      id
      subjectName
      reason
      severity
      createdAt
    }
  }
`;

const UPDATE_VIP_UPSELL_STATUS = gql`
  mutation UpdateVIPTableUpsellStatus($orderId: String!, $status: String!) {
    updateVIPTableUpsellStatus(orderId: $orderId, status: $status) {
      id
      status
    }
  }
`;

export default function YieldAndSecurityPage() {
  const DEFAULT_VENUE_ID = useActiveVenueId();
  const { data, refetch } = useQuery<any>(GET_YIELD_AND_SECURITY, {
    variables: { venueId: DEFAULT_VENUE_ID },
    pollInterval: 5000,
  });
  useVenueSSE(DEFAULT_VENUE_ID, () => refetch());
  const [updateYield] = useMutation<any>(UPDATE_YIELD_RULE);
  const [flagBan] = useMutation<any>(FLAG_NETWORK_BAN);
  const [updateUpsellStatus] = useMutation<any>(UPDATE_VIP_UPSELL_STATUS);

  const [baseCover, setBaseCover] = useState(25);
  const [surgeMultiplier, setSurgeMultiplier] = useState(1.2);
  const [flashPromoActive, setFlashPromoActive] = useState(false);
  const [flashPromoText, setFlashPromoText] = useState('Free Entry + Welcome Spritz Before 11 PM');

  const [alerts, setAlerts] = useState<any[]>([
    {
      id: 'sec-1',
      reportedByVenueId: 'The Electric Rooftop',
      subjectName: 'Devon Mercer',
      passId: 'VIP-4491-Z',
      reason: 'Aggressive altercation with security staff',
      severity: 'BANNED',
      createdAt: '11:18 PM',
    },
  ]);
  const [banName, setBanName] = useState('');
  const [banReason, setBanReason] = useState('');

  const [upsells, setUpsells] = useState<any[]>([
    {
      id: 'up-1',
      boothName: 'VIP Booth #3',
      items: ['4x Red Bull Sugarfree', 'Fresh Lime & Ice Bucket', '2x Sparkler Presentation'],
      totalAmount: 58,
      status: 'PENDING',
    },
  ]);

  useEffect(() => {
    if (data?.getVenueYieldState) {
      setBaseCover(data.getVenueYieldState.baseCover);
      setSurgeMultiplier(data.getVenueYieldState.surgeMultiplier);
      setFlashPromoActive(data.getVenueYieldState.flashPromoActive);
      if (data.getVenueYieldState.flashPromoText) setFlashPromoText(data.getVenueYieldState.flashPromoText);
    }
    if (data?.getNetworkSecurityAlerts?.length) setAlerts(data.getNetworkSecurityAlerts);
    if (data?.getVIPTableUpsells?.length) setUpsells(data.getVIPTableUpsells);
  }, [data]);

  const handleSaveYield = async () => {
    try {
      await updateYield({
        variables: { venueId: DEFAULT_VENUE_ID, baseCover, surgeMultiplier, flashPromoActive, flashPromoText },
      });
    } catch {
      // Optimistic fallback
    }
  };

  const handleFlagBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banName.trim() || !banReason.trim()) return;
    const optimistic = {
      id: `sec-${Date.now()}`,
      reportedByVenueId: DEFAULT_VENUE_ID,
      subjectName: banName.trim(),
      reason: banReason.trim(),
      severity: 'BANNED',
      createdAt: 'Just Now',
    };
    setAlerts((prev) => [optimistic, ...prev]);
    try {
      await flagBan({
        variables: { venueId: DEFAULT_VENUE_ID, subjectName: banName.trim(), reason: banReason.trim(), severity: 'BANNED' },
      });
    } catch {
      // Optimistic fallback
    }
    setBanName('');
    setBanReason('');
  };

  const handleAdvanceUpsell = async (id: string, nextStatus: string) => {
    setUpsells((prev) => prev.map((u) => (u.id === id ? { ...u, status: nextStatus } : u)));
    try {
      await updateUpsellStatus({ variables: { orderId: id, status: nextStatus } });
    } catch {
      // Optimistic fallback
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          Revenue Yield • Security Mesh • VIP Runners
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Yield Engine & Security Mesh</h1>
        <p className="text-gray-400 text-sm mt-1">
          Dynamic cover pricing, district-wide bouncer ban alerts, and in-seat VIP bottle/mixer upsell dispatch.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dynamic Yield Engine */}
        <div className="p-6 rounded-2xl bg-neutral-900/80 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">📈 Dynamic Surge Cover</h2>
            <span className="text-2xl font-black text-[#00ffcc]">${(baseCover * surgeMultiplier).toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Base Cover ($)</label>
              <input
                type="number"
                value={baseCover}
                onChange={(e) => setBaseCover(Number(e.target.value))}
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Surge Multiplier ({surgeMultiplier}x)</label>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                value={surgeMultiplier}
                onChange={(e) => setSurgeMultiplier(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
          </div>
          <div className="flex items-center justify-between bg-black/40 p-3 rounded-xl border border-white/5">
            <span className="text-xs text-white font-semibold">Flash Geo-Push Promo (&lt;40% Cap)</span>
            <button
              onClick={() => setFlashPromoActive(!flashPromoActive)}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                flashPromoActive ? 'bg-emerald-500 text-black' : 'bg-neutral-800 text-gray-400'
              }`}
            >
              {flashPromoActive ? 'ACTIVE' : 'OFF'}
            </button>
          </div>
          <input
            type="text"
            value={flashPromoText}
            onChange={(e) => setFlashPromoText(e.target.value)}
            className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
          />
          <button
            onClick={handleSaveYield}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase"
          >
            Publish Dynamic Pricing & Promo
          </button>
        </div>

        {/* In-Seat VIP Bottle & Mixer Upsell Runner */}
        <div className="p-6 rounded-2xl bg-neutral-900/80 border border-white/10 space-y-4">
          <h2 className="text-lg font-bold text-white">🍸 In-Seat VIP Table Upsell Queue</h2>
          <div className="space-y-3">
            {upsells.map((u) => (
              <div key={u.id} className="p-4 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-white">{u.boothName} • ${u.totalAmount}</div>
                  <div className="text-xs text-gray-400 mt-1">{(u.items || []).join(', ')}</div>
                </div>
                {u.status === 'PENDING' ? (
                  <button
                    onClick={() => handleAdvanceUpsell(u.id, 'DELIVERED')}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase"
                  >
                    Dispatch Runner
                  </button>
                ) : (
                  <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                    {u.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cross-Venue Security Mesh */}
      <div className="p-6 rounded-2xl bg-neutral-900/80 border border-red-500/20 space-y-4">
        <h2 className="text-lg font-bold text-white">🪪 Cross-Venue Network Ban Mesh</h2>
        <form onSubmit={handleFlagBan} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Guest Name / Pass ID"
            value={banName}
            onChange={(e) => setBanName(e.target.value)}
            className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            required
          />
          <input
            type="text"
            placeholder="Incident Reason (Manager Verified)"
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
            className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            required
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase">
            Broadcast District Security Alert
          </button>
        </form>
        <div className="space-y-2">
          {alerts.map((a) => (
            <div key={a.id} className="p-3 rounded-xl bg-red-950/20 border border-red-500/30 flex items-center justify-between text-xs">
              <div>
                <strong className="text-red-300">{a.subjectName}</strong> — <span className="text-gray-300">{a.reason}</span>
              </div>
              <span className="text-gray-400">Flagged by {a.reportedByVenueId}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
