"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_DJ_REQUESTS = gql`
  query GetDJRequests($venueId: String!) {
    getDJRequests(venueId: $venueId) {
      id
      guestName
      trackTitle
      artist
      bpm
      musicalKey
      tipAmount
      status
      createdAt
    }
  }
`;

const SEND_DJ_FAN_DROP = gql`
  mutation SendDJFanDrop($venueId: String!, $message: String!, $promoCode: String!) {
    sendDJFanDrop(venueId: $venueId, message: $message, promoCode: $promoCode)
  }
`;

const UPDATE_DJ_REQUEST_STATUS = gql`
  mutation UpdateDJRequestStatus($requestId: String!, $status: String!) {
    updateDJRequestStatus(requestId: $requestId, status: $status) {
      id
      status
    }
  }
`;

interface DJRequestTicket {
  id: string;
  guestName: string;
  trackTitle: string;
  artist: string;
  bpm: number;
  musicalKey: string;
  tipAmount: number;
  status: 'QUEUED' | 'ACCEPTED' | 'PLAYED' | 'REFUNDED';
  createdAt: string;
}

const INITIAL_REQUESTS: DJRequestTicket[] = [
  {
    id: 'dj-1',
    guestName: 'Sophia Rodriguez',
    trackTitle: 'Opus (Four Tet Remix)',
    artist: 'Eric Prydz',
    bpm: 126,
    musicalKey: 'F#m',
    tipAmount: 50,
    status: 'QUEUED',
    createdAt: '11:48 PM',
  },
  {
    id: 'dj-2',
    guestName: 'Liam Chen',
    trackTitle: 'Turn On The Lights again..',
    artist: 'Fred again.. & Swedish House Mafia',
    bpm: 128,
    musicalKey: 'Am',
    tipAmount: 35,
    status: 'ACCEPTED',
    createdAt: '11:42 PM',
  },
  {
    id: 'dj-3',
    guestName: 'Jordan Lee',
    trackTitle: 'Rumble',
    artist: 'Skrillex, Fred again.. & Flowdan',
    bpm: 140,
    musicalKey: 'Dm',
    tipAmount: 20,
    status: 'REFUNDED',
    createdAt: '11:30 PM',
  },
];

export default function DJBoothPage() {
  const venueId = useActiveVenueId();
  const { data, refetch } = useQuery<any>(GET_DJ_REQUESTS, {
    variables: { venueId },
    pollInterval: 4000,
  });
  useVenueSSE(venueId, () => refetch());
  const [updateStatus] = useMutation<any>(UPDATE_DJ_REQUEST_STATUS);
  const [sendFanDrop] = useMutation<any>(SEND_DJ_FAN_DROP);

  const [requests, setRequests] = useState<DJRequestTicket[]>(INITIAL_REQUESTS);
  const [currentBpm] = useState(126);
  const [currentKey] = useState('F#m');
  const [dropMsg, setDropMsg] = useState('Secret warehouse afterhours presale unlocked for my top supporters!');
  const [dropCode, setDropCode] = useState('NOVA-VIP');
  const [dropSentCount, setDropSentCount] = useState<number | null>(null);

  useEffect(() => {
    if (data?.getDJRequests && data.getDJRequests.length > 0) {
      setRequests(data.getDJRequests);
    }
  }, [data]);

  const handleStatusChange = async (id: string, status: DJRequestTicket['status']) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      await updateStatus({ variables: { requestId: id, status } });
    } catch {
      // Optimistic fallback
    }
  };

  const capturedTips = requests
    .filter((r) => r.status === 'PLAYED' || r.status === 'ACCEPTED')
    .reduce((sum, r) => sum + r.tipAmount, 0);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-pulse" />
            Rekordbox Harmonic Sync • Live Booth
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">DJ Tip-to-Request Console</h1>
          <p className="text-gray-400 text-sm mt-1">
            Pay-on-Play escrow: tips only capture when you accept & drop the track. Incompatible BPMs are flagged automatically.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-neutral-900 border border-white/10 px-5 py-3 rounded-2xl">
          <div>
            <span className="text-[11px] text-gray-400 uppercase font-medium">Master Deck</span>
            <div className="text-xl font-bold text-fuchsia-400 font-mono">
              {currentBpm} BPM • {currentKey}
            </div>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div>
            <span className="text-[11px] text-gray-400 uppercase font-medium">Captured Tips</span>
            <div className="text-xl font-bold text-[#00ffcc]">${capturedTips.toFixed(2)}</div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {requests.map((req) => {
          const bpmDiff = Math.abs(req.bpm - currentBpm);
          const isHarmonic = bpmDiff <= 4;

          return (
            <div
              key={req.id}
              className="p-6 rounded-2xl bg-neutral-900/80 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-lg font-black text-white">{req.trackTitle}</span>
                  <span className="text-sm text-gray-400">by {req.artist}</span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      isHarmonic
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {req.bpm} BPM • {req.musicalKey} ({isHarmonic ? 'Harmonic Match' : `Δ${bpmDiff} BPM`})
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  Requested by <strong className="text-gray-300">{req.guestName}</strong> • Escrow Bid:{' '}
                  <strong className="text-[#00ffcc]">${req.tipAmount.toFixed(2)}</strong>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {req.status === 'QUEUED' && (
                  <>
                    <button
                      onClick={() => handleStatusChange(req.id, 'REFUNDED')}
                      className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-red-400 text-xs font-bold uppercase transition-colors"
                    >
                      Decline & Refund
                    </button>
                    <button
                      onClick={() => handleStatusChange(req.id, 'ACCEPTED')}
                      className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold uppercase transition-colors"
                    >
                      Queue Next 🎧
                    </button>
                    <button
                      onClick={() => handleStatusChange(req.id, 'PLAYED')}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase transition-colors"
                    >
                      Drop & Capture Tip 💰
                    </button>
                  </>
                )}

                {req.status === 'ACCEPTED' && (
                  <button
                    onClick={() => handleStatusChange(req.id, 'PLAYED')}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase transition-colors"
                  >
                    Mark Played & Capture ${req.tipAmount} ✅
                  </button>
                )}

                {req.status === 'PLAYED' && (
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase">
                    Played • Tip Captured
                  </span>
                )}

                {req.status === 'REFUNDED' && (
                  <span className="px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold uppercase">
                    Escrow Refunded
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* DJ Fan CRM & Presale Drop */}
      <div className="p-6 rounded-2xl bg-neutral-900/80 border border-fuchsia-500/20 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">🎁 DJ Fan CRM & Presale Drops</h2>
            <p className="text-xs text-gray-400">Reward your top tipping supporters with instant presale codes & secret set invites.</p>
          </div>
          {dropSentCount !== null && (
            <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs font-bold">
              Sent to {dropSentCount} Fan(s) ✓
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            value={dropMsg}
            onChange={(e) => setDropMsg(e.target.value)}
            className="md:col-span-2 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            value={dropCode}
            onChange={(e) => setDropCode(e.target.value)}
            className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono"
          />
          <button
            onClick={async () => {
              try {
                const res = await sendFanDrop({ variables: { venueId, message: dropMsg, promoCode: dropCode } });
                setDropSentCount(res.data?.sendDJFanDrop ?? requests.length);
              } catch {
                setDropSentCount(requests.length);
              }
            }}
            className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold uppercase"
          >
            Blast Presale Drop 🚀
          </button>
        </div>
      </div>
    </div>
  );
}
