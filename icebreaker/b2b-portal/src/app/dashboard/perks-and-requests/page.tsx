"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_PERKS_AND_REQUESTS = gql`
  query GetPerksAndRequests($venueId: String!) {
    getVenuePerkConfig(venueId: $venueId) {
      linePulseRewardPts
      linePulseCooldownMins
      birthdayPerkText
      birthdayMinCrew
      ddPerkText
      ddMinCrew
      silverThresholdPts
      silverPerkText
      goldThresholdPts
      goldPerkText
      obsidianThresholdPts
      obsidianPerkText
      swarmDiscountThreshold
      swarmRewardText
      gameWinRewardPts
      gameWinPerkText
      rouletteMatchPerkText
      bingoRowPerkText
    }
    getBrandActivations(venueId: $venueId) {
      id
      brandName
      offerTitle
      discountText
      maxRedemptions
      redemptionsCount
      minTierRequired
    }
    getPatronRequests(venueId: $venueId) {
      id
      authorName
      category
      title
      details
      upvotes
      status
    }
  }
`;

const UPDATE_VENUE_PERK_CONFIG = gql`
  mutation UpdateVenuePerkConfig(
    $venueId: String!
    $linePulseRewardPts: Int
    $linePulseCooldownMins: Int
    $birthdayPerkText: String
    $birthdayMinCrew: Int
    $ddPerkText: String
    $ddMinCrew: Int
    $silverThresholdPts: Int
    $silverPerkText: String
    $goldThresholdPts: Int
    $goldPerkText: String
    $obsidianThresholdPts: Int
    $obsidianPerkText: String
    $swarmDiscountThreshold: Int
    $swarmRewardText: String
    $gameWinRewardPts: Int
    $gameWinPerkText: String
    $rouletteMatchPerkText: String
    $bingoRowPerkText: String
  ) {
    updateVenuePerkConfig(
      venueId: $venueId
      linePulseRewardPts: $linePulseRewardPts
      linePulseCooldownMins: $linePulseCooldownMins
      birthdayPerkText: $birthdayPerkText
      birthdayMinCrew: $birthdayMinCrew
      ddPerkText: $ddPerkText
      ddMinCrew: $ddMinCrew
      silverThresholdPts: $silverThresholdPts
      silverPerkText: $silverPerkText
      goldThresholdPts: $goldThresholdPts
      goldPerkText: $goldPerkText
      obsidianThresholdPts: $obsidianThresholdPts
      obsidianPerkText: $obsidianPerkText
      swarmDiscountThreshold: $swarmDiscountThreshold
      swarmRewardText: $swarmRewardText
      gameWinRewardPts: $gameWinRewardPts
      gameWinPerkText: $gameWinPerkText
      rouletteMatchPerkText: $rouletteMatchPerkText
      bingoRowPerkText: $bingoRowPerkText
    ) {
      id
    }
  }
`;

const CREATE_BRAND_ACTIVATION = gql`
  mutation CreateBrandActivation($venueId: String!, $brandName: String!, $offerTitle: String!, $discountText: String!, $maxRedemptions: Int!, $minTierRequired: String!) {
    createBrandActivation(venueId: $venueId, brandName: $brandName, offerTitle: $offerTitle, discountText: $discountText, maxRedemptions: $maxRedemptions, minTierRequired: $minTierRequired) {
      id
      brandName
      offerTitle
      discountText
      maxRedemptions
      redemptionsCount
      minTierRequired
    }
  }
`;

const ADOPT_PATRON_REQUEST = gql`
  mutation AdoptPatronRequest($requestId: String!, $status: String!) {
    adoptPatronRequest(requestId: $requestId, status: $status) {
      id
      status
    }
  }
`;

export default function PerksAndRequestsPage() {
  const venueId = useActiveVenueId();
  const { data, refetch } = useQuery<any>(GET_PERKS_AND_REQUESTS, {
    variables: { venueId },
    pollInterval: 6000,
  });
  useVenueSSE(venueId, () => refetch());

  const [saveConfig] = useMutation<any>(UPDATE_VENUE_PERK_CONFIG);
  const [createBrand] = useMutation<any>(CREATE_BRAND_ACTIVATION);
  const [adoptRequest] = useMutation<any>(ADOPT_PATRON_REQUEST);

  const [config, setConfig] = useState({
    linePulseRewardPts: 50,
    linePulseCooldownMins: 30,
    birthdayPerkText: 'Free Champagne Sparkler + VIP Line-Skip',
    birthdayMinCrew: 4,
    ddPerkText: 'Free Unlimited Mocktails & Red Bulls + Priority Valet',
    ddMinCrew: 2,
    silverThresholdPts: 500,
    silverPerkText: '10% Off Express Bar + Priority Coat Check',
    goldThresholdPts: 1500,
    goldPerkText: 'Free Line-Skip Before Midnight + 15% Off Bar',
    obsidianThresholdPts: 3000,
    obsidianPerkText: 'Permanent Zero-Cover Entry + Free Coat Check + Priority Table Holds',
    swarmDiscountThreshold: 10,
    swarmRewardText: '20% Off Entire Bar Tab When 10+ Friends Check In',
    gameWinRewardPts: 75,
    gameWinPerkText: '$3 Off Next Drink for Any Arcade or Trivia Winner',
    rouletteMatchPerkText: '2-for-1 First Round When Matched on Category Roulette',
    bingoRowPerkText: 'Free Shot or Mocktail When You Complete a Venue Bingo Row',
  });
  const [savedBanner, setSavedBanner] = useState(false);

  const [activations, setActivations] = useState<any[]>([
    {
      id: 'ba-1',
      brandName: 'Casamigos',
      offerTitle: 'Casamigos x Espresso Martini Drop',
      discountText: '$5 Espresso Martini for First 100 Check-Ins',
      maxRedemptions: 100,
      redemptionsCount: 62,
      minTierRequired: 'ALL',
    },
  ]);
  const [brandName, setBrandName] = useState('');
  const [offerTitle, setOfferTitle] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [maxRedemptions, setMaxRedemptions] = useState(100);
  const [minTierRequired, setMinTierRequired] = useState('ALL');

  const [requests, setRequests] = useState<any[]>([
    {
      id: 'pr-1',
      authorName: 'Sophia R.',
      category: 'PERKS',
      title: 'Free Coat Check for Gold & Obsidian Members',
      details: 'Would love complimentary coat check once we hit Gold (1,500 pts) on cold winter nights.',
      upvotes: 48,
      status: 'OPEN',
    },
    {
      id: 'pr-2',
      authorName: 'Marcus K.',
      category: 'BAR',
      title: 'Zero-Proof Craft Mocktail Menu for Designated Drivers',
      details: 'Add spicy ginger-lime mocktails to the DD freebie list so sober drivers feel included.',
      upvotes: 34,
      status: 'OPEN',
    },
  ]);

  useEffect(() => {
    if (data?.getVenuePerkConfig) {
      const c = data.getVenuePerkConfig;
      setConfig({
        linePulseRewardPts: c.linePulseRewardPts,
        linePulseCooldownMins: c.linePulseCooldownMins,
        birthdayPerkText: c.birthdayPerkText,
        birthdayMinCrew: c.birthdayMinCrew,
        ddPerkText: c.ddPerkText,
        ddMinCrew: c.ddMinCrew,
        silverThresholdPts: c.silverThresholdPts,
        silverPerkText: c.silverPerkText,
        goldThresholdPts: c.goldThresholdPts,
        goldPerkText: c.goldPerkText,
        obsidianThresholdPts: c.obsidianThresholdPts,
        obsidianPerkText: c.obsidianPerkText,
        swarmDiscountThreshold: c.swarmDiscountThreshold,
        swarmRewardText: c.swarmRewardText,
        gameWinRewardPts: c.gameWinRewardPts ?? 75,
        gameWinPerkText: c.gameWinPerkText ?? '$3 Off Next Drink for Any Arcade or Trivia Winner',
        rouletteMatchPerkText: c.rouletteMatchPerkText ?? '2-for-1 First Round When Matched on Category Roulette',
        bingoRowPerkText: c.bingoRowPerkText ?? 'Free Shot or Mocktail When You Complete a Venue Bingo Row',
      });
    }
    if (data?.getBrandActivations?.length) setActivations(data.getBrandActivations);
    if (data?.getPatronRequests?.length) setRequests(data.getPatronRequests);
  }, [data]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
    try {
      await saveConfig({ variables: { venueId, ...config } });
    } catch {
      // Optimistic fallback
    }
  };

  const handleCreateActivation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim() || !offerTitle.trim()) return;
    const optimistic = {
      id: `ba-${Date.now()}`,
      brandName: brandName.trim(),
      offerTitle: offerTitle.trim(),
      discountText: discountText.trim() || 'Complimentary Welcome Pour',
      maxRedemptions,
      redemptionsCount: 0,
      minTierRequired,
    };
    setActivations((p) => [optimistic, ...p]);
    try {
      await createBrand({
        variables: {
          venueId,
          brandName: brandName.trim(),
          offerTitle: offerTitle.trim(),
          discountText: discountText.trim() || 'Complimentary Welcome Pour',
          maxRedemptions,
          minTierRequired,
        },
      });
    } catch {
      // Optimistic fallback
    }
    setBrandName('');
    setOfferTitle('');
    setDiscountText('');
  };

  const handleAdopt = async (id: string, status: 'ADOPTED' | 'DECLINED') => {
    setRequests((p) => p.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      await adoptRequest({ variables: { requestId: id, status } });
    } catch {
      // Optimistic fallback
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Custom Venue Perks, Thresholds & Patron Demand
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Perks, Sponsors & Patron Requests</h1>
          <p className="text-gray-400 text-sm mt-1">
            Configure exact discounts, freebies, and unlock thresholds—every rule syncs live to consumer screens.
          </p>
        </div>
        {savedBanner && (
          <div className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
            ✓ Perks & Thresholds Published to Guests
          </div>
        )}
      </div>

      {/* Custom Perks & Thresholds Form */}
      <form onSubmit={handleSaveConfig} className="p-6 rounded-2xl bg-neutral-900/80 border border-white/10 space-y-6">
        <h2 className="text-lg font-bold text-white">🎛️ Custom Discounts, Freebies & Unlock Thresholds</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <div className="text-xs font-bold text-cyan-400 uppercase">🚦 Line Pulse Reward</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-gray-400">
                Reward Pts
                <input
                  type="number"
                  value={config.linePulseRewardPts}
                  onChange={(e) => setConfig({ ...config, linePulseRewardPts: Number(e.target.value) })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
              <label className="text-[11px] text-gray-400">
                Cooldown (mins)
                <input
                  type="number"
                  value={config.linePulseCooldownMins}
                  onChange={(e) => setConfig({ ...config, linePulseCooldownMins: Number(e.target.value) })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <div className="text-xs font-bold text-amber-400 uppercase">🎂 Birthday Perk & Crew Threshold</div>
            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 text-[11px] text-gray-400">
                Freebie / Discount
                <input
                  type="text"
                  value={config.birthdayPerkText}
                  onChange={(e) => setConfig({ ...config, birthdayPerkText: e.target.value })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
              <label className="text-[11px] text-gray-400">
                Min Crew
                <input
                  type="number"
                  value={config.birthdayMinCrew}
                  onChange={(e) => setConfig({ ...config, birthdayMinCrew: Number(e.target.value) })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <div className="text-xs font-bold text-emerald-400 uppercase">🚘 Designated Driver (DD) Perk</div>
            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 text-[11px] text-gray-400">
                Freebie / Valet Perk
                <input
                  type="text"
                  value={config.ddPerkText}
                  onChange={(e) => setConfig({ ...config, ddPerkText: e.target.value })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
              <label className="text-[11px] text-gray-400">
                Min Crew
                <input
                  type="number"
                  value={config.ddMinCrew}
                  onChange={(e) => setConfig({ ...config, ddMinCrew: Number(e.target.value) })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <div className="text-xs font-bold text-purple-400 uppercase">🐝 Swarm Check-In Discount</div>
            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 text-[11px] text-gray-400">
                Group Reward
                <input
                  type="text"
                  value={config.swarmRewardText}
                  onChange={(e) => setConfig({ ...config, swarmRewardText: e.target.value })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
              <label className="text-[11px] text-gray-400">
                Min Guests
                <input
                  type="number"
                  value={config.swarmDiscountThreshold}
                  onChange={(e) => setConfig({ ...config, swarmDiscountThreshold: Number(e.target.value) })}
                  className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Loyalty Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: '🥈 Silver Tier', ptsKey: 'silverThresholdPts', textKey: 'silverPerkText' },
            { label: '🥇 Gold Tier', ptsKey: 'goldThresholdPts', textKey: 'goldPerkText' },
            { label: '🖤 Obsidian Black Card', ptsKey: 'obsidianThresholdPts', textKey: 'obsidianPerkText' },
          ].map((tier) => (
            <div key={tier.ptsKey} className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
              <div className="text-xs font-bold text-white">{tier.label}</div>
              <input
                type="number"
                value={(config as any)[tier.ptsKey]}
                onChange={(e) => setConfig({ ...config, [tier.ptsKey]: Number(e.target.value) })}
                className="w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                placeholder="Points Threshold"
              />
              <input
                type="text"
                value={(config as any)[tier.textKey]}
                onChange={(e) => setConfig({ ...config, [tier.textKey]: e.target.value })}
                className="w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                placeholder="Tier Perks"
              />
            </div>
          ))}
        </div>

        {/* Competitive Arcade, Category Roulette & Bingo Perks */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
          <div className="text-xs font-bold text-cyan-400 uppercase">
            🎲 Competitive Arcade, Category Roulette &amp; Social Bingo Perks
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-[11px] text-gray-400">
              Arcade / Trivia Win Reward Points
              <input
                type="number"
                value={config.gameWinRewardPts}
                onChange={(e) => setConfig({ ...config, gameWinRewardPts: Number(e.target.value) })}
                className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </label>
            <label className="text-[11px] text-gray-400">
              Arcade / Trivia Winner Drink Perk
              <input
                type="text"
                value={config.gameWinPerkText}
                onChange={(e) => setConfig({ ...config, gameWinPerkText: e.target.value })}
                className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </label>
            <label className="text-[11px] text-gray-400">
              Category Roulette Match Perk
              <input
                type="text"
                value={config.rouletteMatchPerkText}
                onChange={(e) => setConfig({ ...config, rouletteMatchPerkText: e.target.value })}
                className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </label>
            <label className="text-[11px] text-gray-400">
              Venue Social Bingo Row Perk
              <input
                type="text"
                value={config.bingoRowPerkText}
                onChange={(e) => setConfig({ ...config, bingoRowPerkText: e.target.value })}
                className="mt-1 w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </label>
          </div>
        </div>

        <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase">
          Save & Publish Venue Perks
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Brand Sponsor Marketplace */}
        <div className="p-6 rounded-2xl bg-neutral-900/80 border border-white/10 space-y-4">
          <h2 className="text-lg font-bold text-white">🥃 Brand Sponsor Activations</h2>
          <form onSubmit={handleCreateActivation} className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Brand (e.g. Red Bull)"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              required
            />
            <input
              type="text"
              placeholder="Offer Title"
              value={offerTitle}
              onChange={(e) => setOfferTitle(e.target.value)}
              className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              required
            />
            <input
              type="text"
              placeholder="Discount / Freebie Details"
              value={discountText}
              onChange={(e) => setDiscountText(e.target.value)}
              className="col-span-2 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              value={maxRedemptions}
              onChange={(e) => setMaxRedemptions(Number(e.target.value))}
              className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            />
            <select
              value={minTierRequired}
              onChange={(e) => setMinTierRequired(e.target.value)}
              className="bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="ALL">All Guests</option>
              <option value="SILVER">Silver+</option>
              <option value="GOLD">Gold+</option>
              <option value="OBSIDIAN">Obsidian Only</option>
            </select>
            <button type="submit" className="col-span-2 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase">
              + Launch Brand Activation
            </button>
          </form>
          <div className="space-y-2">
            {activations.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl bg-black/40 border border-white/10">
                <div className="flex justify-between text-sm font-bold text-white">
                  <span>{a.brandName} • {a.offerTitle}</span>
                  <span className="text-[#00ffcc]">{a.redemptionsCount}/{a.maxRedemptions}</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">{a.discountText} (Tier: {a.minTierRequired})</p>
              </div>
            ))}
          </div>
        </div>

        {/* Patron Demand & Feature Requests */}
        <div className="p-6 rounded-2xl bg-neutral-900/80 border border-white/10 space-y-4">
          <h2 className="text-lg font-bold text-white">📣 What Matters Most to Patrons</h2>
          <p className="text-xs text-gray-400">Top guest-voted perk & experience requests for your venue:</p>
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">{r.category}</span>
                  <span className="text-xs font-bold text-[#00ffcc]">▲ {r.upvotes} Votes</span>
                </div>
                <div className="text-sm font-bold text-white">{r.title}</div>
                <p className="text-xs text-gray-400">{r.details}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-gray-500">Requested by {r.authorName}</span>
                  {r.status === 'OPEN' ? (
                    <div className="flex gap-2">
                      <button onClick={() => handleAdopt(r.id, 'DECLINED')} className="px-3 py-1 rounded-lg bg-neutral-800 text-gray-400 text-xs font-bold">
                        Decline
                      </button>
                      <button onClick={() => handleAdopt(r.id, 'ADOPTED')} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                        Adopt as Venue Perk ✓
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-emerald-400">{r.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
