"use client";

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';

const GET_VIRAL_INVITE = gql`
  query GetViralInviteByCode($code: String!) {
    getViralInviteByCode(code: $code) {
      id
      code
      creatorName
      linkType
      venueId
      venueName
      title
      metadataJson
      maxUses
      usesCount
      expiresAt
    }
  }
`;

const CLAIM_VIRAL_INVITE = gql`
  mutation ClaimViralInviteLink($code: String!, $guestName: String, $responseJson: String) {
    claimViralInviteLink(code: $code, guestName: $guestName, responseJson: $responseJson) {
      success
      code
      linkType
      rewardSummary
      usesCount
      maxUses
    }
  }
`;

const QUICK_QUIZ_ITEMS = [
  'I gain energy from hopping between lively conversations with new people.',
  'My favorite nights start with zero itinerary and spontaneous pivots.',
  'When I commit to a goal or project, people can bet on my follow-through.',
  'Playful banter, hot takes, and competitive games are how I connect fastest.',
  'Aligned core values and candor matter more to me than surface small talk.',
];

function JoinFlowContent() {
  const params = useSearchParams();
  const code = params.get('code') || 'VIP-LAUNCH';
  const paramType = (params.get('type') || 'VIP_GUEST_PASS').toUpperCase();
  const paramHost = params.get('host') || 'Your Friend';
  const paramVenue = params.get('venue') || 'Neon Underground';

  const { data } = useQuery<any>(GET_VIRAL_INVITE, {
    variables: { code },
    skip: !params.get('code'),
  });
  const [claimInvite] = useMutation<any>(CLAIM_VIRAL_INVITE);

  const invite = data?.getViralInviteByCode || {
    code,
    creatorName: paramHost,
    linkType: paramType,
    venueName: paramVenue,
    title:
      paramType === 'COMPATIBILITY_CHECK'
        ? 'Compare Business, Friendship & Dating Compatibility'
        : paramType === 'ARCADE_DUEL'
          ? 'Best-of-3 Rock-Paper-Scissors Arena Duel'
          : paramType === 'NIGHT_ROUTE_RSVP'
            ? "Lock Your Spot on Tonight's VIP Evening Route"
            : paramType === 'FILM_DROP_UNLOCK'
              ? 'Unblur Last Night’s Disposable Film Roll'
              : 'Plus-One VIP Line-Skip Guest Pass',
    maxUses: 5,
    usesCount: 1,
  };

  const linkType = invite.linkType;
  const [guestName, setGuestName] = useState('');
  const [claimedMsg, setClaimedMsg] = useState<string | null>(null);

  // Interactive Quiz State (COMPATIBILITY_CHECK)
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);

  // Interactive RPS State (ARCADE_DUEL)
  const [rpsYou, setRpsYou] = useState(0);
  const [rpsRival, setRpsRival] = useState(0);
  const [rpsStatus, setRpsStatus] = useState('Pick Rock, Paper, or Scissors to settle the bet!');

  // Interactive Film Unblur State (FILM_DROP_UNLOCK)
  const [filmUnblurred, setFilmUnblurred] = useState(false);

  const compatResult = useMemo(() => {
    if (quizAnswers.length < QUICK_QUIZ_ITEMS.length) return null;
    const avg = quizAnswers.reduce((s, n) => s + n, 0) / quizAnswers.length;
    const base = Math.round(72 + (avg / 5) * 20);
    return {
      business: Math.min(98, base + 4),
      friendship: Math.min(99, base + 7),
      dating: Math.min(96, base),
      relationship: Math.min(97, base + 2),
    };
  }, [quizAnswers]);

  const handleClaim = async (extraPayload?: any) => {
    try {
      const res = await claimInvite({
        variables: {
          code: invite.code,
          guestName: guestName.trim() || 'Guest',
          responseJson: extraPayload ? JSON.stringify(extraPayload) : undefined,
        },
      });
      if (res?.data?.claimViralInviteLink?.rewardSummary) {
        setClaimedMsg(res.data.claimViralInviteLink.rewardSummary);
        if (linkType === 'FILM_DROP_UNLOCK') setFilmUnblurred(true);
        return;
      }
    } catch {
      // Preview fallback
    }
    if (linkType === 'FILM_DROP_UNLOCK') setFilmUnblurred(true);
    setClaimedMsg(`Claimed ${invite.code}! Download or open Icebreaker to redeem at ${invite.venueName || 'partner venues'}.`);
  };

  const handlePlayWebRPS = (pick: 'ROCK' | 'PAPER' | 'SCISSORS') => {
    const choices: ('ROCK' | 'PAPER' | 'SCISSORS')[] = ['ROCK', 'PAPER', 'SCISSORS'];
    const rival = choices[Math.floor(Math.random() * 3)];
    if (pick === rival) {
      setRpsStatus(`Draw! Both threw ${pick}. Shoot again!`);
      return;
    }
    const win =
      (pick === 'ROCK' && rival === 'SCISSORS') ||
      (pick === 'PAPER' && rival === 'ROCK') ||
      (pick === 'SCISSORS' && rival === 'PAPER');
    const ny = rpsYou + (win ? 1 : 0);
    const nr = rpsRival + (win ? 0 : 1);
    setRpsYou(ny);
    setRpsRival(nr);
    if (ny >= 2 || nr >= 2) {
      setRpsStatus(ny > nr ? `YOU WON (${ny}-${nr})! Claim your venue reward below!` : `${invite.creatorName} edged you (${ny}-${nr}). Claim rematch!`);
      handleClaim({ rpsScore: `${ny}-${nr}`, won: ny > nr });
    } else {
      setRpsStatus(win ? `Point to you (${pick} beats ${rival})!` : `${invite.creatorName} took the round (${rival} beats ${pick}).`);
    }
  };

  return (
    <main className="min-h-screen bg-[#07080d] text-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-white/[0.04] p-7 md:p-9 shadow-2xl space-y-6">
        <div className="flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-[#00ffcc]/15 text-[#00ffcc] border border-[#00ffcc]/30 text-xs font-bold tracking-wider uppercase">
            {linkType.replace(/_/g, ' ')}
          </span>
          <span className="text-xs text-white/50 font-mono">Code: {invite.code}</span>
        </div>

        <div>
          <p className="text-sm text-purple-300 font-semibold">
            {invite.creatorName} invited you • {invite.venueName || 'Icebreaker Partner Venue'}
          </p>
          <h1 className="text-2xl md:text-3xl font-extrabold mt-1">{invite.title}</h1>
        </div>

        {/* FLOW 1: COMPATIBILITY CHECK */}
        {linkType === 'COMPATIBILITY_CHECK' && (
          <div className="rounded-2xl border border-cyan-500/30 bg-black/40 p-5 space-y-4">
            {!compatResult ? (
              <>
                <div className="flex justify-between text-xs text-white/60">
                  <span>45-Second Synergy Check ({quizStep + 1}/{QUICK_QUIZ_ITEMS.length})</span>
                  <span>No signup required</span>
                </div>
                <p className="text-base font-bold text-white">{QUICK_QUIZ_ITEMS[quizStep]}</p>
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      onClick={() => {
                        const next = [...quizAnswers, num];
                        setQuizAnswers(next);
                        if (quizStep < QUICK_QUIZ_ITEMS.length - 1) {
                          setQuizStep(quizStep + 1);
                        } else {
                          handleClaim({ answers: next });
                        }
                      }}
                      className="py-2.5 rounded-xl bg-white/10 hover:bg-[#00ffcc] hover:text-black font-bold text-sm transition"
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="text-sm font-bold text-[#00ffcc]">Your Synergy Card with {invite.creatorName}</div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">💼 Business: <strong className="text-[#00ffcc]">{compatResult.business}%</strong></div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">🤝 Friendship: <strong className="text-amber-400">{compatResult.friendship}%</strong></div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">💘 Dating: <strong className="text-sky-400">{compatResult.dating}%</strong></div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">💎 Relationship: <strong className="text-pink-400">{compatResult.relationship}%</strong></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FLOW 2: ARCADE DUEL */}
        {linkType === 'ARCADE_DUEL' && (
          <div className="rounded-2xl border border-amber-500/30 bg-black/40 p-5 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-amber-300">Best-of-3 Arena Duel</span>
              <span className="text-sm font-mono font-bold">YOU {rpsYou} — {rpsRival} {invite.creatorName}</span>
            </div>
            <p className="text-sm text-white/80">{rpsStatus}</p>
            <div className="grid grid-cols-3 gap-3">
              {(['ROCK', 'PAPER', 'SCISSORS'] as const).map((pick) => (
                <button
                  key={pick}
                  onClick={() => handlePlayWebRPS(pick)}
                  className="py-3 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-black font-bold text-sm transition"
                >
                  {pick === 'ROCK' ? '🪨 Rock' : pick === 'PAPER' ? '📄 Paper' : '✂️ Scissors'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FLOW 3: MORNING-AFTER FILM DROP */}
        {linkType === 'FILM_DROP_UNLOCK' && (
          <div className="rounded-2xl border border-yellow-500/30 bg-black/40 p-5 space-y-3 text-center">
            <div className={`h-36 rounded-xl bg-gradient-to-tr from-purple-700/60 via-amber-500/40 to-cyan-500/60 flex items-center justify-center ${filmUnblurred ? '' : 'blur-md'} transition-all`}>
              <span className="text-lg font-black tracking-wide">
                {filmUnblurred ? '📸 3 AM Booth Moments Unlocked!' : '12 Disposable Film Photos Ready'}
              </span>
            </div>
            <p className="text-xs text-white/60">Tap below to unblur &amp; claim tonight&apos;s disposable camera memories.</p>
          </div>
        )}

        {/* CLAIM / RSVP FORM */}
        <div className="space-y-3">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Your Name (to unlock perk / RSVP)"
            aria-label="Your Name"
            className="w-full rounded-xl bg-black/60 border border-white/15 px-4 py-3 text-sm text-white placeholder-white/40"
          />
          <button
            onClick={() => handleClaim()}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#00ffcc] to-sky-400 text-black font-extrabold text-sm hover:opacity-95 transition"
          >
            {linkType === 'NIGHT_ROUTE_RSVP'
              ? 'Lock My Spot on Tonight’s Route'
              : linkType === 'FILM_DROP_UNLOCK'
                ? 'Unblur & Save Film Roll'
                : 'Accept Invite & Unlock App Perks'}
          </button>
        </div>

        {claimedMsg && (
          <div role="status" aria-live="polite" className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-sm text-emerald-200 font-semibold">
            ✅ {claimedMsg}
          </div>
        )}
      </div>
    </main>
  );
}

export default function JoinViralPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07080d] text-white flex items-center justify-center">Loading Invite...</div>}>
      <JoinFlowContent />
    </Suspense>
  );
}
