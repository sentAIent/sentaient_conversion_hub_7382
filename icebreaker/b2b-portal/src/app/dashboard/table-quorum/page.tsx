"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_TABLE_QUORUM_RESERVATIONS = gql`
  query GetTableQuorumReservations($venueId: String!) {
    getTableQuorumReservations(venueId: $venueId) {
      id
      tableName
      zone
      organizer
      totalCost
      totalShares
      sharesPaid
      expiresInSeconds
      status
      members {
        name
        shareAmount
        status
        paidAt
      }
    }
  }
`;

const UPDATE_TABLE_QUORUM_STATUS = gql`
  mutation UpdateTableQuorumStatus($quorumId: String!, $status: String!) {
    updateTableQuorumStatus(quorumId: $quorumId, status: $status) {
      id
      status
    }
  }
`;

interface QuorumMember {
  name: string;
  shareAmount: number;
  status: 'PAID' | 'PENDING';
  paidAt?: string;
  avatarColor: string;
}

interface TableReservation {
  id: string;
  tableName: string;
  zone: string;
  organizer: string;
  totalCost: number;
  totalShares: number;
  sharesPaid: number;
  expiresInSeconds: number;
  status: 'HELD_PENDING_QUORUM' | 'CONFIRMED' | 'RELEASED_REFUNDED';
  members: QuorumMember[];
}

const INITIAL_RESERVATIONS: TableReservation[] = [
  {
    id: 'tab-01',
    tableName: 'VIP Booth #3',
    zone: 'Neon Mezzanine (Prime Stage View)',
    organizer: 'Elena Rostova',
    totalCost: 1800,
    totalShares: 6,
    sharesPaid: 4,
    expiresInSeconds: 432, // ~7 minutes
    status: 'HELD_PENDING_QUORUM',
    members: [
      { name: 'Elena Rostova (Lead)', shareAmount: 300, status: 'PAID', paidAt: '11:22 PM', avatarColor: 'bg-purple-600' },
      { name: 'Justin Wu', shareAmount: 300, status: 'PAID', paidAt: '11:24 PM', avatarColor: 'bg-blue-600' },
      { name: 'Samantha Clark', shareAmount: 300, status: 'PAID', paidAt: '11:28 PM', avatarColor: 'bg-emerald-600' },
      { name: 'Dave Vance', shareAmount: 300, status: 'PAID', paidAt: '11:31 PM', avatarColor: 'bg-amber-600' },
      { name: 'Maya Lin', shareAmount: 300, status: 'PENDING', avatarColor: 'bg-neutral-600' },
      { name: 'Chris Evans', shareAmount: 300, status: 'PENDING', avatarColor: 'bg-neutral-600' }
    ]
  },
  {
    id: 'tab-02',
    tableName: 'Center Stage Banquette #1',
    zone: 'Main Dance Floor Stage Left',
    organizer: 'Marcus Vance',
    totalCost: 2400,
    totalShares: 8,
    sharesPaid: 8,
    expiresInSeconds: 0,
    status: 'CONFIRMED',
    members: [
      { name: 'Marcus Vance (Lead)', shareAmount: 300, status: 'PAID', paidAt: '10:50 PM', avatarColor: 'bg-indigo-600' },
      { name: 'All 7 Friends Paid', shareAmount: 2100, status: 'PAID', paidAt: '11:05 PM', avatarColor: 'bg-emerald-600' }
    ]
  },
  {
    id: 'tab-03',
    tableName: 'Cabana B',
    zone: 'Open Air Garden Patio',
    organizer: 'Tyler Scott',
    totalCost: 1200,
    totalShares: 4,
    sharesPaid: 1,
    expiresInSeconds: 145, // ~2.5 mins
    status: 'HELD_PENDING_QUORUM',
    members: [
      { name: 'Tyler Scott (Lead)', shareAmount: 300, status: 'PAID', paidAt: '11:42 PM', avatarColor: 'bg-rose-600' },
      { name: 'Friend #2', shareAmount: 300, status: 'PENDING', avatarColor: 'bg-neutral-600' },
      { name: 'Friend #3', shareAmount: 300, status: 'PENDING', avatarColor: 'bg-neutral-600' },
      { name: 'Friend #4', shareAmount: 300, status: 'PENDING', avatarColor: 'bg-neutral-600' }
    ]
  }
];

export default function TableQuorumPage() {
  const DEFAULT_VENUE_ID = useActiveVenueId();
  const { data, refetch } = useQuery<any>(GET_TABLE_QUORUM_RESERVATIONS, {
    variables: { venueId: DEFAULT_VENUE_ID },
    pollInterval: 5000,
  });
  useVenueSSE(DEFAULT_VENUE_ID, () => refetch());
  const [updateQuorumStatus] = useMutation<any>(UPDATE_TABLE_QUORUM_STATUS);

  const [reservations, setReservations] = useState<TableReservation[]>(INITIAL_RESERVATIONS);
  const [selectedTableId, setSelectedTableId] = useState<string>('tab-01');

  useEffect(() => {
    if (data?.getTableQuorumReservations && data.getTableQuorumReservations.length > 0) {
      const normalized = data.getTableQuorumReservations.map((r: any) => ({
        ...r,
        members: (r.members || []).map((m: any, idx: number) => ({
          ...m,
          avatarColor: m.avatarColor || ['bg-purple-600', 'bg-blue-600', 'bg-emerald-600', 'bg-amber-600'][idx % 4],
        })),
      }));
      setReservations(normalized);
      setSelectedTableId((prev) => (normalized.some((r: any) => r.id === prev) ? prev : normalized[0].id));
    }
  }, [data]);

  const selectedTable = reservations.find((r) => r.id === selectedTableId) || reservations[0];

  const handleForceConfirm = async (id: string) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'CONFIRMED', sharesPaid: r.totalShares } : r))
    );
    try {
      await updateQuorumStatus({ variables: { quorumId: id, status: 'CONFIRMED' } });
    } catch {
      // Optimistic state preserved if offline
    }
  };

  const handleReleaseRefund = async (id: string) => {
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'RELEASED_REFUNDED' } : r))
    );
    try {
      await updateQuorumStatus({ variables: { quorumId: id, status: 'RELEASED_REFUNDED' } });
    } catch {
      // Optimistic state preserved if offline
    }
  };

  const formatCountdown = (seconds: number) => {
    if (seconds <= 0) return 'Quorum Met';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const totalEscrowLocked = reservations.reduce((sum, r) => {
    if (r.status !== 'RELEASED_REFUNDED') {
      return sum + (r.sharesPaid * (r.totalCost / r.totalShares));
    }
    return sum;
  }, 0);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
            VIP Host Table Concierge
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Table Quorum Monitor</h1>
          <p className="text-gray-400 text-sm mt-1">
            Zero no-show table reservations. Escrow unlocks bottle service only when all squad shares lock in.
          </p>
        </div>

        {/* Global Metric Summary */}
        <div className="flex items-center gap-4 bg-neutral-900 border border-white/10 px-5 py-3 rounded-2xl">
          <div>
            <span className="text-[11px] text-gray-400 uppercase font-medium">Escrow in Hold</span>
            <div className="text-xl font-bold text-[#00ffcc]">${totalEscrowLocked.toLocaleString()}</div>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div>
            <span className="text-[11px] text-gray-400 uppercase font-medium">Active Booth Holds</span>
            <div className="text-xl font-bold text-white">
              {reservations.filter((r) => r.status === 'HELD_PENDING_QUORUM').length} Tables
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Tables List & Detailed Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Tables List */}
        <div className="space-y-4 lg:col-span-1">
          <h2 className="text-sm font-semibold uppercase text-gray-400 tracking-wider">
            Active Reservations ({reservations.length})
          </h2>

          <div className="space-y-3">
            {reservations.map((table) => {
              const isSelected = table.id === selectedTableId;
              const percentPaid = Math.round((table.sharesPaid / table.totalShares) * 100);

              return (
                <div
                  key={table.id}
                  onClick={() => setSelectedTableId(table.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-purple-950/40 border-purple-500 shadow-md shadow-purple-500/10'
                      : 'bg-neutral-900/60 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-base">{table.tableName}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        table.status === 'CONFIRMED'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : table.status === 'RELEASED_REFUNDED'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {table.status === 'CONFIRMED'
                        ? 'Confirmed'
                        : table.status === 'RELEASED_REFUNDED'
                        ? 'Released'
                        : `Hold: ${formatCountdown(table.expiresInSeconds)}`}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 mt-1">{table.zone}</p>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-400">
                        {table.sharesPaid}/{table.totalShares} Shares
                      </span>
                      <span className="text-purple-300 font-bold">{percentPaid}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          percentPaid === 100 ? 'bg-emerald-400' : 'bg-purple-500'
                        }`}
                        style={{ width: `${percentPaid}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
                    <span>Host: {table.organizer}</span>
                    <span className="text-white font-mono font-bold">${table.totalCost}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Table View */}
        <div className="lg:col-span-2 bg-neutral-900/80 border border-white/10 p-6 rounded-3xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-black text-white">{selectedTable.tableName}</h2>
                <span className="text-xs px-2.5 py-1 rounded-lg bg-neutral-800 text-gray-300 border border-white/10 font-mono">
                  Min Spend: ${selectedTable.totalCost}
                </span>
              </div>
              <p className="text-sm text-gray-400 mt-1">{selectedTable.zone}</p>
            </div>

            {selectedTable.status === 'HELD_PENDING_QUORUM' && (
              <div className="text-right">
                <span className="text-xs text-gray-400 uppercase font-semibold">Hold Expiration</span>
                <div className="text-2xl font-mono font-bold text-amber-400 animate-pulse">
                  ⏱️ {formatCountdown(selectedTable.expiresInSeconds)}
                </div>
              </div>
            )}
          </div>

          {/* Member Split Progress */}
          <div>
            <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider mb-3">
              Party Quorum Breakdown ({selectedTable.sharesPaid} of {selectedTable.totalShares} Paid)
            </h3>

            <div className="space-y-3">
              {selectedTable.members.map((member, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${member.avatarColor}`}
                    >
                      {member.name.charAt(0)}
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-white">{member.name}</span>
                      <p className="text-xs text-gray-500">
                        {member.status === 'PAID' ? `Locked via Apple Pay • ${member.paidAt}` : 'Awaiting payment link confirmation'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-white">${member.shareAmount}</span>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-lg font-bold uppercase ${
                        member.status === 'PAID'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-neutral-800 text-gray-500 border border-white/5'
                      }`}
                    >
                      {member.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Table Policies & Escrow Notice */}
          <div className="p-4 rounded-2xl bg-purple-950/20 border border-purple-500/20 text-xs text-purple-200/80 leading-relaxed">
            💡 <strong>VIP Quorum Rules:</strong> When all {selectedTable.totalShares} shares are collected, the booth unlocks automatically and the server assigned to {selectedTable.tableName} is notified. If the timer hits 0:00, funds are automatically returned to guests' Apple Pay / cards and the booth returns to the public floor auction pool.
          </div>

          {/* Host Operations Controls */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap gap-3 justify-end">
            {selectedTable.status === 'HELD_PENDING_QUORUM' && (
              <>
                <button
                  onClick={() => handleReleaseRefund(selectedTable.id)}
                  className="px-5 py-2.5 rounded-xl bg-red-950/40 border border-red-500/40 hover:bg-red-900/50 text-red-300 font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Release Hold & Refund Escrow
                </button>
                <button
                  onClick={() => handleForceConfirm(selectedTable.id)}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white font-bold text-xs uppercase tracking-wider transition-opacity shadow-lg shadow-purple-600/30"
                >
                  Manager Override: Confirm Table ✅
                </button>
              </>
            )}

            {selectedTable.status === 'CONFIRMED' && (
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                <span>🍾 Table Locked & Confirmed. Server Assigned.</span>
              </div>
            )}

            {selectedTable.status === 'RELEASED_REFUNDED' && (
              <div className="flex items-center gap-2 text-red-400 text-sm font-bold">
                <span>Hold Expired / Released. All Escrow Funds Refunded.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
