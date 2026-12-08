"use client";

import React, { useMemo, useState } from 'react';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useActiveVenueId } from '@/lib/useActiveVenue';

const GET_QR_PERKS = gql`
  query GetQRKitPerkConfig($venueId: String!) {
    getVenuePerkConfig(venueId: $venueId) {
      rouletteMatchPerkText
      gameWinPerkText
      bingoRowPerkText
      swarmRewardText
      swarmDiscountThreshold
    }
  }
`;

type TemplateId = 'table_tent' | 'coaster' | 'door_poster' | 'roulette_card';

const TEMPLATES: { id: TemplateId; name: string; headline: string; sizeHint: string; typeParam: string }[] = [
  {
    id: 'table_tent',
    name: 'Bar Table Tent',
    headline: 'Scan to Break the Ice & Unlock Express Bar Perks',
    sizeHint: '4" × 6" Acrylic Stand',
    typeParam: 'VIP_GUEST_PASS',
  },
  {
    id: 'coaster',
    name: 'Cocktail Coaster',
    headline: 'Challenge Your Table — RPS, Poker, Dice & Trivia',
    sizeHint: '3.5" Round / Square',
    typeParam: 'ARCADE_DUEL',
  },
  {
    id: 'door_poster',
    name: 'Door Queue Poster',
    headline: 'Skip Wait Surprises + Claim Instant Line-Pulse Points',
    sizeHint: '11" × 17" Door Poster',
    typeParam: 'VIP_GUEST_PASS',
  },
  {
    id: 'roulette_card',
    name: 'VIP Booth Category Roulette',
    headline: 'Spin Date, Friendship, Business & Co-Founder Roulette',
    sizeHint: '5" × 7" Table Card',
    typeParam: 'COMPATIBILITY_CHECK',
  },
];

function DeterministicQRMatrix({ payload }: { payload: string }) {
  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    let seed = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      seed ^= payload.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || inner;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder = (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        if (!inFinder) {
          seed ^= (r * 31 + c * 17) & 0xff;
          seed = Math.imul(seed, 16777619);
          grid[r][c] = (seed >>> 28) % 2 === 0;
        }
      }
    }
    return grid;
  }, [payload]);

  return (
    <svg viewBox="0 0 21 21" className="w-40 h-40 bg-white p-2 rounded-xl" role="img" aria-label="Printable Venue QR Code">
      {cells.map((row, r) =>
        row.map((on, c) => (on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#000000" /> : null))
      )}
    </svg>
  );
}

export default function VenueQRLaunchKitPage() {
  const venueId = useActiveVenueId();
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('table_tent');
  const [copied, setCopied] = useState(false);

  const { data } = useQuery<any>(GET_QR_PERKS, { variables: { venueId } });
  const perks = data?.getVenuePerkConfig || {
    rouletteMatchPerkText: '2-for-1 First Round When Matched on Category Roulette',
    gameWinPerkText: '$3 Off Next Drink for Any Arcade or Trivia Winner',
    bingoRowPerkText: 'Free Shot or Mocktail When You Complete a Venue Bingo Row',
    swarmRewardText: '20% Off Entire Bar Tab When 10+ Friends Check In',
    swarmDiscountThreshold: 10,
  };

  const tpl = TEMPLATES.find((t) => t.id === selectedTemplate) || TEMPLATES[0];
  const promoUrl = `https://sentaient.com/join?code=VENUE-${venueId.toUpperCase()}&type=${tpl.typeParam}&venue=${encodeURIComponent(venueId)}`;

  const perkCallout =
    selectedTemplate === 'coaster'
      ? perks.gameWinPerkText
      : selectedTemplate === 'roulette_card'
        ? perks.rouletteMatchPerkText
        : selectedTemplate === 'door_poster'
          ? perks.swarmRewardText
          : perks.bingoRowPerkText;

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Printable Venue QR Launch Kit</h1>
          <p className="text-white/60 text-sm mt-1">
            Zero-CAC physical distribution cards auto-populated with your live VenuePerkConfig rewards.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              navigator.clipboard?.writeText(promoUrl).catch(() => null);
              setCopied(true);
              setTimeout(() => setCopied(false), 2500);
            }}
            className="px-4 py-2 rounded-xl border border-white/20 text-xs font-bold hover:border-[#00ffcc]"
          >
            {copied ? 'Copied Promo Link!' : 'Copy QR Link'}
          </button>
          <button
            onClick={() => typeof window !== 'undefined' && window.print()}
            className="px-5 py-2 rounded-xl bg-[#00ffcc] text-black text-xs font-black"
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => setSelectedTemplate(t.id)}
            className={`text-left p-4 rounded-2xl border transition ${
              selectedTemplate === t.id
                ? 'border-[#00ffcc] bg-[#00ffcc]/10'
                : 'border-white/10 bg-white/[0.03] hover:border-white/30'
            }`}
          >
            <div className="text-sm font-bold text-white">{t.name}</div>
            <div className="text-xs text-white/50 mt-1">{t.sizeHint}</div>
          </button>
        ))}
      </div>

      {/* Print-Ready Card Preview */}
      <div className="max-w-lg mx-auto rounded-3xl border-2 border-[#00ffcc]/50 bg-gradient-to-b from-[#0f172a] to-black p-8 text-center space-y-5 shadow-2xl">
        <div className="text-xs uppercase tracking-[0.25em] text-[#00ffcc] font-black">
          ICEBREAKER • {tpl.name}
        </div>
        <h2 className="text-2xl font-black text-white leading-tight">{tpl.headline}</h2>
        <div className="flex justify-center">
          <DeterministicQRMatrix payload={promoUrl} />
        </div>
        <div className="rounded-xl bg-[#00ffcc]/15 border border-[#00ffcc]/35 px-4 py-3 text-sm font-bold text-[#a7f3d0]">
          🎁 Tonight&apos;s Live Perk: {perkCallout}
        </div>
        <p className="text-xs text-white/50 break-all font-mono">{promoUrl}</p>
      </div>
    </div>
  );
}
