'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Lock,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import {
  CONTENT_RATING_META,
  TIER_RANK,
  type ContentRatingTier,
  type ParentalCapTier,
} from '@/lib/compliance/contentRatingEngine';
import { useParentalControls } from '@/hooks/useParentalControls';

export function ContentRatingTriggerButton({
  onClick,
  compact = false,
}: {
  onClick: () => void;
  compact?: boolean;
}) {
  const { state, lockerRoomActive } = useParentalControls();
  const meta = CONTENT_RATING_META[state.ratingTier];

  return (
    <button
      type="button"
      data-testid="open-parental-controls-btn"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg border font-mono text-[11px] font-bold transition-all cursor-pointer ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
      } ${meta.accentClass} hover:brightness-110`}
      title="Open Parental Controls & 18+ Locker Room Mode settings"
    >
      {state.parentalLockEnabled ? (
        <Lock className="w-3.5 h-3.5 shrink-0" />
      ) : lockerRoomActive ? (
        <Flame className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>
        {compact ? meta.shortLabel : `${meta.shortLabel} (${meta.ageBadge})`}
      </span>
    </button>
  );
}

export function ParentalControlsPanel({
  onClose,
}: {
  onClose?: () => void;
}) {
  const {
    state,
    lockerRoomActive,
    verifyAdultDob,
    toggleLockerRoomMode,
    setRatingTier,
    lockWithPin,
    unlockWithPin,
    resetToFamilySafe,
  } = useParentalControls();

  const [dob, setDob] = useState('');
  const [attested, setAttested] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [pinCap, setPinCap] = useState<ParentalCapTier>('ALL_AGES');
  const [unlockPin, setUnlockPin] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleVerifyAdult = () => {
    const res = verifyAdultDob(dob, attested);
    setFeedback({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? 'Age verified (18+). You may now toggle Locker Room Mode.'
        : res.error || 'Age verification failed.',
    });
  };

  const handleToggleLockerRoom = () => {
    const res = toggleLockerRoomMode(!lockerRoomActive);
    setFeedback({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? !lockerRoomActive
          ? '18+ Locker Room Mode ENABLED — unfiltered slang and segments unlocked.'
          : 'Locker Room Mode DISABLED — switched back to age-appropriate mode.'
        : res.error || 'Unable to update Locker Room Mode.',
    });
  };

  const handleTierSelect = (tier: ContentRatingTier) => {
    const res = setRatingTier(tier);
    setFeedback({
      kind: res.ok ? 'ok' : 'err',
      text: res.ok
        ? `Content rating set to ${CONTENT_RATING_META[tier].label}.`
        : res.error || 'Unable to change rating tier.',
    });
  };

  const handleEnablePinLock = async () => {
    setBusy(true);
    try {
      const res = await lockWithPin(newPin, pinCap);
      if (res.ok) {
        setNewPin('');
        setFeedback({
          kind: 'ok',
          text: `Parental PIN Lock enabled. Content capped at ${CONTENT_RATING_META[pinCap].label} and Locker Room Mode forced OFF.`,
        });
      } else {
        setFeedback({ kind: 'err', text: res.error || 'Invalid PIN.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockPin = async () => {
    setBusy(true);
    try {
      const res = await unlockWithPin(unlockPin);
      if (res.ok) {
        setUnlockPin('');
        setFeedback({
          kind: 'ok',
          text: 'Parental PIN Lock removed. Locker Room Mode remains OFF until enabled by an adult.',
        });
      } else {
        setFeedback({ kind: 'err', text: res.error || 'Incorrect PIN.' });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="parental-controls-panel"
      className="space-y-5 text-slate-100"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-extrabold text-white">
              Parental Controls &amp; Locker Room Mode
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Family Safe is enabled by default. Only verified adults (18+) can turn on Locker Room Mode for unfiltered slang (like &quot;slanging pissmissiles&quot;) and mature banter.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Close parental controls"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {feedback && (
        <div
          data-testid="parental-feedback-banner"
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.kind === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Content Rating Selector */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
            1. Content Rating Tier
          </span>
          <span
            data-testid="active-rating-badge"
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${CONTENT_RATING_META[state.ratingTier].accentClass}`}
          >
            {CONTENT_RATING_META[state.ratingTier].label}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {(['ALL_AGES', 'TEEN_13', 'ADULT_18_LOCKER_ROOM'] as ContentRatingTier[]).map((tier) => {
            const meta = CONTENT_RATING_META[tier];
            const isSelected = state.ratingTier === tier;
            const blockedByLock =
              state.parentalLockEnabled && TIER_RANK[tier] > TIER_RANK[state.maxAllowedTier];
            const needsAge = tier === 'ADULT_18_LOCKER_ROOM' && !state.ageVerifiedAdult;
            return (
              <button
                key={tier}
                type="button"
                data-testid={`rating-tier-${tier}`}
                disabled={blockedByLock || needsAge}
                onClick={() => handleTierSelect(tier)}
                className={`rounded-xl border p-3 text-left transition-all space-y-1 ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-500/15 text-white'
                    : blockedByLock || needsAge
                    ? 'border-slate-800 bg-slate-950/50 text-slate-500 opacity-65 cursor-not-allowed'
                    : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-600 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{meta.shortLabel}</span>
                  <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">
                    {meta.ageBadge}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-slate-400">{meta.description}</p>
                {blockedByLock && (
                  <div className="font-mono text-[9px] text-rose-300 pt-1">
                    Blocked by Parental PIN Lock
                  </div>
                )}
                {!blockedByLock && needsAge && (
                  <div className="font-mono text-[9px] text-amber-300 pt-1">
                    Verify 18+ DOB below to unlock
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Adult 18+ Verification & Locker Room Toggle */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Flame className={`w-4 h-4 ${lockerRoomActive ? 'text-orange-400' : 'text-slate-500'}`} />
              <span className="text-sm font-bold text-white">Locker Room Mode (18+ Adults Only)</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Unlocks unedited locker-room slang (e.g., &quot;slanging pissmissiles&quot;) in Maya Sports Network scripts and Week 17 broadcast playback.
            </p>
          </div>
          <button
            type="button"
            data-testid="locker-room-mode-toggle"
            disabled={state.parentalLockEnabled || (!lockerRoomActive && !state.ageVerifiedAdult)}
            onClick={handleToggleLockerRoom}
            className={`rounded-xl px-4 py-2 font-mono text-xs font-bold border transition-all ${
              lockerRoomActive
                ? 'border-orange-400 bg-orange-500 text-slate-950 hover:bg-orange-400 cursor-pointer'
                : state.parentalLockEnabled || !state.ageVerifiedAdult
                ? 'border-slate-700 bg-slate-900 text-slate-500 cursor-not-allowed'
                : 'border-orange-500/50 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25 cursor-pointer'
            }`}
          >
            {lockerRoomActive ? 'ON (18+ ACTIVE)' : 'OFF (SAFE)'}
          </button>
        </div>

        {state.ageVerifiedAdult ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Adult age (18+) verified on this device.
              {state.parentalLockEnabled ? ' Parental PIN Lock currently overrides Locker Room Mode.' : ''}
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end border-t border-slate-800 pt-3">
            <div className="sm:col-span-5 space-y-1">
              <label
                htmlFor="fq-adult-dob"
                className="block font-mono text-[10px] font-bold uppercase text-slate-400"
              >
                Date of Birth (18+ Required)
              </label>
              <input
                id="fq-adult-dob"
                type="date"
                data-testid="adult-dob-input"
                value={dob}
                disabled={state.parentalLockEnabled}
                onChange={(e) => setDob(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
            </div>
            <label className="sm:col-span-4 flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer pb-1">
              <input
                type="checkbox"
                data-testid="adult-attestation-checkbox"
                checked={attested}
                disabled={state.parentalLockEnabled}
                onChange={(e) => setAttested(e.target.checked)}
                className="mt-0.5 accent-orange-500"
              />
              <span>I confirm I am 18+ years old and opt in to mature sports slang.</span>
            </label>
            <button
              type="button"
              data-testid="verify-adult-btn"
              disabled={state.parentalLockEnabled}
              onClick={handleVerifyAdult}
              className="sm:col-span-3 rounded-lg bg-orange-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 cursor-pointer disabled:cursor-not-allowed"
            >
              Verify 18+
            </button>
          </div>
        )}
      </div>

      {/* Guardian PIN Parental Lock */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {state.parentalLockEnabled ? (
              <Lock className="w-4 h-4 text-emerald-400" />
            ) : (
              <Unlock className="w-4 h-4 text-slate-400" />
            )}
            <span className="text-sm font-bold text-white">Guardian PIN Parental Lock</span>
          </div>
          <span
            data-testid="parental-lock-status"
            className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              state.parentalLockEnabled
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {state.parentalLockEnabled
              ? `LOCKED · MAX ${CONTENT_RATING_META[state.maxAllowedTier].shortLabel.toUpperCase()}`
              : 'UNLOCKED'}
          </span>
        </div>

        {state.parentalLockEnabled ? (
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
            <div className="flex-1 space-y-1">
              <label
                htmlFor="fq-unlock-pin"
                className="block font-mono text-[10px] font-bold uppercase text-slate-400"
              >
                Enter Guardian PIN to Unlock Controls
              </label>
              <input
                id="fq-unlock-pin"
                type="password"
                inputMode="numeric"
                maxLength={8}
                data-testid="unlock-pin-input"
                value={unlockPin}
                onChange={(e) => setUnlockPin(e.target.value.replace(/\D/g, ''))}
                placeholder="4–8 digit PIN"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              data-testid="unlock-parental-lock-btn"
              disabled={busy}
              onClick={() => void handleUnlockPin()}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
            >
              Unlock PIN
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4 space-y-1">
              <label
                htmlFor="fq-new-pin"
                className="block font-mono text-[10px] font-bold uppercase text-slate-400"
              >
                Set 4–8 Digit PIN
              </label>
              <input
                id="fq-new-pin"
                type="password"
                inputMode="numeric"
                maxLength={8}
                data-testid="parental-pin-input"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 2468"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-5 space-y-1">
              <label
                htmlFor="fq-pin-cap"
                className="block font-mono text-[10px] font-bold uppercase text-slate-400"
              >
                Maximum Allowed Rating
              </label>
              <select
                id="fq-pin-cap"
                data-testid="parental-cap-select"
                value={pinCap}
                onChange={(e) => setPinCap(e.target.value as ParentalCapTier)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="ALL_AGES">All Ages (Family Safe)</option>
                <option value="TEEN_13">Teen 13+ (Broadcast Standard)</option>
              </select>
            </div>
            <button
              type="button"
              data-testid="enable-parental-lock-btn"
              disabled={busy}
              onClick={() => void handleEnablePinLock()}
              className="sm:col-span-3 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 cursor-pointer"
            >
              Lock Settings
            </button>
          </div>
        )}
      </div>

      {!state.parentalLockEnabled && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] font-mono text-slate-500">
            PINs are stored locally as salted SHA-256 hashes — never plaintext.
          </span>
          <button
            type="button"
            onClick={() => {
              resetToFamilySafe();
              setFeedback({ kind: 'ok', text: 'Reset to Family Safe (All Ages) defaults.' });
            }}
            className="text-xs font-mono text-slate-400 hover:text-white underline cursor-pointer"
          >
            Reset to Family Safe
          </button>
        </div>
      )}
    </div>
  );
}

export function ParentalControlsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Parental Controls & Locker Room Mode"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <ParentalControlsPanel onClose={onClose} />
      </div>
    </div>
  );
}
