import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  ExternalLink,
  Maximize2,
  Minimize2,
  Minus,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ICEBREAKER_PERSONALITY_BURSTS,
  ICEBREAKER_ROULETTE_CATEGORIES,
  ICEBREAKER_TAUNTS,
  LIVE_VENUE_SWARMS,
  evaluateEmbedPersonality,
  generateIcebreakerEmbedSnippet,
  loadStoredPersonalityAnswers,
  playIcebreakerSFX,
  playWebRPS,
  rollStreetDice,
  saveStoredPersonalityAnswers,
  spinEmbedCategory,
} from '../../icebreaker/embedData';
import {
  EXCLUSIVE_WIDGET_OPEN_EVENT,
  WORLD_ENTERED_EVENT,
  emitExclusiveWidgetOpen,
  resolveWorldWidgetAction,
} from '../../services/worldWidgetCoordinator';
import { useWidgetTint } from '../../hooks/useWidgetTint';
import WidgetTintOverlay from '../ui/WidgetTintOverlay';
import { WidgetTintHeaderControl } from '../ui/WidgetTintControls';

export const ICEBREAKER_LAUNCHER_COLLAPSED_KEY = 'sentaient_icebreaker_launcher_collapsed_v1';

function readCollapsedPref() {
  if (typeof localStorage === 'undefined') return true;
  try {
    const saved = localStorage.getItem(ICEBREAKER_LAUNCHER_COLLAPSED_KEY);
    if (saved === null) return true;
    return saved !== '0';
  } catch {
    return true;
  }
}

function copyTextSafe(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).catch(() => false);
  }
  return Promise.resolve(false);
}

const TABS = [
  { id: 'roulette', label: 'Roulette' },
  { id: 'quiz', label: '45s Quiz' },
  { id: 'duel', label: 'Duel' },
  { id: 'swarms', label: 'Swarms' },
];

export function IcebreakerWidgetPanel({
  venueId = 'neon-underground',
  defaultTab = 'roulette',
  accentColor = '#00ffcc',
  embeddedStandalone = false,
  windowMode = 'compact',
  onChangeMode,
  onTrack,
  onBlueprintUpdate,
}) {
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === defaultTab) ? defaultTab : 'roulette'
  );
  const [muted, setMuted] = useState(false);
  const [showEmbedCode, setShowEmbedCode] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  // Roulette state
  const [selectedCategory, setSelectedCategory] = useState('DATING');
  const [spinning, setSpinning] = useState(false);
  const [rouletteResult, setRouletteResult] = useState(null);

  // Personality Burst Quiz state
  const [answers, setAnswers] = useState(() => loadStoredPersonalityAnswers());
  const [activeBurstId, setActiveBurstId] = useState(null);
  const [burstStep, setBurstStep] = useState(0);

  // Arcade Duel state (RPS + Street Dice)
  const [duelGame, setDuelGame] = useState('rps');
  const [streak, setStreak] = useState(0);
  const [banter, setBanter] = useState('Pick RPS or Shoot Dice to challenge the room!');
  const [rpsScore, setRpsScore] = useState({ you: 0, rival: 0 });
  const [dicePoint, setDicePoint] = useState(null);
  const [lastDice, setLastDice] = useState({ d1: 4, d2: 3, sum: 7 });
  const [burstTaunt, setBurstTaunt] = useState(null);

  // Swarms / VIP pass state
  const [joinedTableId, setJoinedTableId] = useState(null);
  const [vipClaimed, setVipClaimed] = useState(false);

  const personality = useMemo(() => evaluateEmbedPersonality(answers), [answers]);
  const activeBurst = ICEBREAKER_PERSONALITY_BURSTS.find((b) => b.id === activeBurstId) || null;
  const activeQuestion = activeBurst ? activeBurst.questions[burstStep] : null;
  const activeCatMeta =
    ICEBREAKER_ROULETTE_CATEGORIES.find((c) => c.id === selectedCategory) ||
    ICEBREAKER_ROULETTE_CATEGORIES[0];

  useEffect(() => {
    onBlueprintUpdate?.(personality);
  }, [personality, onBlueprintUpdate]);

  const triggerCopy = useCallback((key, text) => {
    copyTextSafe(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  }, []);

  const embedSnippet = useMemo(
    () => generateIcebreakerEmbedSnippet({ venueId, defaultTab: activeTab, accentColor }),
    [venueId, activeTab, accentColor]
  );

  const handleSpinRoulette = () => {
    if (spinning) return;
    setSpinning(true);
    playIcebreakerSFX('wheel_tick', muted);
    onTrack?.('icebreaker_roulette_spin', { category: selectedCategory, venueId });
    window.setTimeout(() => {
      const result = spinEmbedCategory(selectedCategory);
      setRouletteResult(result);
      setSpinning(false);
      playIcebreakerSFX('roulette_match', muted);
    }, 520);
  };

  const handleAnswerLikert = (val) => {
    if (!activeBurst || !activeQuestion) return;
    playIcebreakerSFX('card_deal', muted);
    const next = { ...answers, [activeQuestion.id]: val };
    setAnswers(next);
    saveStoredPersonalityAnswers(next);
    if (burstStep < activeBurst.questions.length - 1) {
      setBurstStep((s) => s + 1);
    } else {
      playIcebreakerSFX('victory_fanfare', muted);
      onTrack?.('icebreaker_quiz_burst_complete', { burstId: activeBurst.id, venueId });
      setActiveBurstId(null);
      setBurstStep(0);
    }
  };

  const handleRPS = (pick) => {
    const res = playWebRPS(pick);
    const ny = rpsScore.you + (res.outcome === 'WIN' ? 1 : 0);
    const nr = rpsScore.rival + (res.outcome === 'LOSS' ? 1 : 0);
    if (ny >= 2 || nr >= 2) {
      const wonMatch = ny > nr;
      setRpsScore({ you: 0, rival: 0 });
      setStreak((s) => (wonMatch ? s + 1 : 0));
      setBanter(wonMatch ? `🏆 RPS VICTORY (${ny}-${nr})! Challenge a friend!` : `😈 Rival edged you (${ny}-${nr}). Run it back!`);
      playIcebreakerSFX(wonMatch ? 'victory_fanfare' : 'defeat_horn', muted);
      onTrack?.('icebreaker_duel_complete', { game: 'rps', won: wonMatch, venueId });
    } else {
      setRpsScore({ you: ny, rival: nr });
      setBanter(`${res.playerChoice} vs ${res.rivalChoice} → ${res.outcome}`);
      if (res.outcome === 'WIN') playIcebreakerSFX('roulette_match', muted);
      else playIcebreakerSFX('card_deal', muted);
    }
  };

  const handleShootDice = () => {
    playIcebreakerSFX('dice_roll', muted);
    const res = rollStreetDice(dicePoint);
    setLastDice({ d1: res.d1, d2: res.d2, sum: res.sum });
    setDicePoint(res.nextPoint);
    setBanter(res.banner);
    if (res.outcome === 'WIN') {
      setStreak((s) => s + 1);
      playIcebreakerSFX('victory_fanfare', muted);
      onTrack?.('icebreaker_duel_complete', { game: 'dice', won: true, venueId });
    } else if (res.outcome === 'LOSS') {
      setStreak(0);
      playIcebreakerSFX('defeat_horn', muted);
      onTrack?.('icebreaker_duel_complete', { game: 'dice', won: false, venueId });
    }
  };

  const handleTaunt = (item) => {
    playIcebreakerSFX('taunt_pop', muted);
    setBurstTaunt(`${item.emoji} ${item.caption}`);
    setBanter(`${item.emoji} YOU TAUNTED THE ROOM: "${item.caption}"`);
    window.setTimeout(() => setBurstTaunt(null), 900);
  };

  const shareBase = 'https://sentaient.com/join';
  const compatUrl = `${shareBase}?type=COMPATIBILITY_CHECK&venue=${encodeURIComponent(venueId)}`;
  const duelUrl = `${shareBase}?type=ARCADE_DUEL&venue=${encodeURIComponent(venueId)}`;
  const vipUrl = `${shareBase}?type=VIP_GUEST_PASS&venue=${encodeURIComponent(venueId)}`;

  return (
    <div
      data-testid="icebreaker-widget-panel"
      className={`flex flex-col bg-[#070910] text-white overflow-hidden ${
        embeddedStandalone ? 'w-full h-screen' : 'w-full h-full'
      }`}
    >
      {/* Top Chrome Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-white/10 bg-black/70 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full overflow-hidden border border-[#00ffcc]/50 bg-slate-950/90 flex items-center justify-center p-0.5 shrink-0">
            <img
              src="/icebreaker_logo.png"
              alt="Icebreaker"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold tracking-wide text-white truncate">
              Icebreaker Live Hub
            </div>
            <div className="text-[10px] text-[#00ffcc] font-semibold truncate">
              {personality.answeredCount > 0
                ? `${personality.archetype} • ${personality.completionPct}%`
                : 'Roulette • 45s Quiz • Duels'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 transition"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#00ffcc]" />}
          </button>
          <button
            type="button"
            onClick={() => setShowEmbedCode((v) => !v)}
            aria-label="Toggle embed snippet"
            title="B2B Embed Snippet"
            className={`p-1.5 rounded-lg transition ${showEmbedCode ? 'bg-[#00ffcc] text-black' : 'bg-white/5 hover:bg-white/15 text-white/80'}`}
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>
          <a
            href="/icebreaker"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open full Icebreaker app"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <WidgetTintHeaderControl widgetId="icebreaker" />
          {!embeddedStandalone && onChangeMode && (
            <>
              <button
                type="button"
                onClick={() => onChangeMode(windowMode === 'fullscreen' ? 'compact' : 'fullscreen')}
                aria-label={windowMode === 'fullscreen' ? 'Exit fullscreen' : 'Expand fullscreen'}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 transition"
              >
                {windowMode === 'fullscreen' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('minimized')}
                aria-label="Minimize Icebreaker"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 transition"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('minimized')}
                aria-label="Close Icebreaker"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/30 text-white/80 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* B2B Venue Embed Code Drawer */}
      {showEmbedCode && (
        <div className="px-3 py-2.5 bg-slate-900/95 border-b border-[#00ffcc]/30 space-y-2 shrink-0">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#00ffcc]">
            <span>B2B Partner Venue Embed Code</span>
            <button
              type="button"
              onClick={() => triggerCopy('embed', embedSnippet)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00ffcc] text-black text-[10px] font-black"
            >
              {copiedKey === 'embed' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedKey === 'embed' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="text-[10px] text-white/80 bg-black/70 p-2 rounded-lg overflow-x-auto border border-white/10">
            {embedSnippet}
          </pre>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-white/10 bg-black/40 shrink-0">
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playIcebreakerSFX('card_deal', muted);
                setActiveTab(t.id);
              }}
              className={`py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                active
                  ? 'bg-[#00ffcc] text-black shadow-md'
                  : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* TAB 1: CATEGORY ROULETTE */}
        {activeTab === 'roulette' && (
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">
              Pick a Relationship Category Wheel (8 Modes)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ICEBREAKER_ROULETTE_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      playIcebreakerSFX('wheel_tick', muted);
                      setSelectedCategory(cat.id);
                      setRouletteResult(null);
                    }}
                    style={{
                      borderColor: cat.colorHex,
                      backgroundColor: active ? cat.colorHex : 'transparent',
                      color: active ? '#000' : '#fff',
                    }}
                    className="px-2.5 py-1 rounded-full border text-[11px] font-extrabold transition"
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col items-center py-3 rounded-2xl bg-white/[0.03] border border-white/10">
              <div
                style={{ borderColor: activeCatMeta.colorHex }}
                className={`w-28 h-28 rounded-full border-4 bg-black/70 flex flex-col items-center justify-center p-2 text-center transition-transform duration-500 ${
                  spinning ? 'rotate-[540deg] scale-95' : 'rotate-0 scale-100'
                }`}
              >
                <Sparkles className="w-6 h-6 mb-1" style={{ color: activeCatMeta.colorHex }} />
                <span className="text-[11px] font-black leading-tight" style={{ color: activeCatMeta.colorHex }}>
                  {activeCatMeta.fullLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSpinRoulette}
                disabled={spinning}
                style={{ backgroundColor: activeCatMeta.colorHex }}
                className="mt-3 px-5 py-2 rounded-xl text-black font-black text-xs hover:opacity-90 transition"
              >
                {spinning ? 'SPINNING...' : `SPIN ${activeCatMeta.label.toUpperCase()} ROULETTE`}
              </button>
            </div>

            {rouletteResult && (
              <div
                style={{ borderColor: rouletteResult.colorHex }}
                className="p-3 rounded-2xl bg-black/50 border space-y-1.5"
              >
                <div className="text-xs font-black" style={{ color: rouletteResult.colorHex }}>
                  🎯 Prompt: {rouletteResult.prompt}
                </div>
                <div className="text-[11px] text-white/80">⚡ Stakes: {rouletteResult.stakes}</div>
                <div className="text-[11px] text-[#00ffcc] font-bold">🥂 Perk: {rouletteResult.perk}</div>
                <button
                  type="button"
                  onClick={() => triggerCopy('roulette', compatUrl)}
                  className="mt-2 w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold transition"
                >
                  {copiedKey === 'roulette' ? '✅ Invite Link Copied!' : '📤 Copy Compatibility / Roulette Link'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: 45s PERSONALITY QUIZ BURSTS */}
        {activeTab === 'quiz' && (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-400/30 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white">🧠 {personality.archetype}</span>
                <span className="px-2 py-0.5 rounded-full bg-[#00ffcc] text-black text-[10px] font-black">
                  {personality.confidenceTier}
                </span>
              </div>
              <p className="text-[11px] text-white/75">{personality.archetypeTagline}</p>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#00ffcc] transition-all"
                  style={{ width: `${personality.completionPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-white/60 font-semibold">
                <span>
                  {personality.answeredCount}/{personality.totalQuestions} questions ({personality.completionPct}%)
                </span>
                <span>{personality.completedCategories.length}/6 categories</span>
              </div>
            </div>

            {activeBurst && activeQuestion ? (
              <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/15 space-y-3">
                <div className="flex justify-between items-center text-[11px]">
                  <button
                    type="button"
                    onClick={() => (burstStep > 0 ? setBurstStep((s) => s - 1) : setActiveBurstId(null))}
                    className="font-bold"
                    style={{ color: activeBurst.accentHex }}
                  >
                    {burstStep > 0 ? '← Back' : '← Categories'}
                  </button>
                  <span className="text-white/70 font-bold">
                    {activeBurst.title} • {burstStep + 1}/{activeBurst.questions.length}
                  </span>
                </div>
                <p className="text-sm font-bold text-white leading-snug">{activeQuestion.prompt}</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleAnswerLikert(num)}
                      className={`py-2.5 rounded-xl font-black text-xs transition ${
                        answers[activeQuestion.id] === num
                          ? 'bg-[#00ffcc] text-black'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-[9px] text-white/45 font-semibold px-0.5">
                  <span>Strongly Disagree</span>
                  <span>Strongly Agree</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {ICEBREAKER_PERSONALITY_BURSTS.map((cat) => {
                  const prog = personality.categoryProgress.find((p) => p.categoryId === cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        playIcebreakerSFX('card_deal', muted);
                        setActiveBurstId(cat.id);
                        setBurstStep(0);
                      }}
                      className="text-left p-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#00ffcc]/60 transition space-y-1.5"
                    >
                      <div className="flex justify-between items-center gap-1">
                        <span className="text-[11px] font-extrabold text-white truncate">{cat.title}</span>
                        <span
                          className="text-[9px] font-black"
                          style={{ color: prog?.completed ? '#00ffcc' : cat.accentHex }}
                        >
                          {prog?.completed ? 'Done ✓' : `${prog?.answered || 0}/5`}
                        </span>
                      </div>
                      <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full"
                          style={{ width: `${prog?.pct || 0}%`, backgroundColor: cat.accentHex }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => triggerCopy('compat', compatUrl)}
              className="w-full py-2 rounded-xl bg-[#00ffcc]/15 border border-[#00ffcc]/40 text-[#00ffcc] text-xs font-black hover:bg-[#00ffcc]/25 transition"
            >
              {copiedKey === 'compat' ? '✅ Compatibility Link Copied!' : '📤 Share Compatibility Link'}
            </button>
          </div>
        )}

        {/* TAB 3: QUICK ARCADE DUELS + TAUNTS */}
        {activeTab === 'duel' && (
          <div className="space-y-3 relative">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setDuelGame('rps')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-black ${
                    duelGame === 'rps' ? 'bg-amber-400 text-black' : 'bg-white/10 text-white'
                  }`}
                >
                  RPS (Bo3)
                </button>
                <button
                  type="button"
                  onClick={() => setDuelGame('dice')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-black ${
                    duelGame === 'dice' ? 'bg-amber-400 text-black' : 'bg-white/10 text-white'
                  }`}
                >
                  Street Dice
                </button>
              </div>
              <span className="text-[11px] font-black text-amber-300">🔥 Streak: {streak}</span>
            </div>

            <div className="relative p-2 rounded-xl bg-sky-500/15 border border-sky-400/25 text-center text-[11px] font-bold text-sky-100">
              {burstTaunt && (
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black shadow-lg animate-bounce">
                  {burstTaunt}
                </div>
              )}
              {banter}
            </div>

            {duelGame === 'rps' ? (
              <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                <div className="text-center text-sm font-black text-amber-300">
                  YOU {rpsScore.you} — {rpsScore.rival} RIVAL
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['ROCK', 'PAPER', 'SCISSORS'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleRPS(p)}
                      className="py-3 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-black font-black text-xs transition"
                    >
                      {p === 'ROCK' ? '🪨' : p === 'PAPER' ? '📄' : '✂️'}
                      <div className="mt-1 text-[10px]">{p}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3 text-center">
                <div className="text-[11px] text-white/60">
                  {dicePoint ? `Point: Roll ${dicePoint} before 7` : 'Come-Out Roll: 7 or 11 Wins!'}
                </div>
                <div className="flex justify-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-white text-black font-black text-2xl flex items-center justify-center shadow">
                    {lastDice.d1}
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white text-black font-black text-2xl flex items-center justify-center shadow">
                    {lastDice.d2}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleShootDice}
                  className="w-full py-2 rounded-xl bg-amber-400 text-black font-black text-xs"
                >
                  🎲 SHOOT DICE
                </button>
              </div>
            )}

            <div>
              <div className="text-[9px] font-black tracking-widest text-white/50 mb-1.5">
                RIVALRY TAUNTS &amp; SFX
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {ICEBREAKER_TAUNTS.map((item) => (
                  <button
                    key={item.emoji}
                    type="button"
                    onClick={() => handleTaunt(item)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/10 hover:bg-amber-400/30 border border-white/15 text-[11px] font-bold"
                  >
                    <span>{item.emoji}</span>
                    <span className="text-[10px] text-white/85">{item.caption}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => triggerCopy('duel', duelUrl)}
              className="w-full py-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-black flex items-center justify-center gap-1.5"
            >
              <Swords className="w-3.5 h-3.5" />
              {copiedKey === 'duel' ? 'Challenge Link Copied!' : 'Challenge a Friend via Text'}
            </button>
          </div>
        )}

        {/* TAB 4: LIVE SWARMS, LINE PULSE & VIP PASS */}
        {activeTab === 'swarms' && (
          <div className="space-y-2.5">
            {LIVE_VENUE_SWARMS.map((v) => {
              const pct = Math.min(100, Math.round((v.checkIns / v.target) * 100));
              const joined = joinedTableId === v.id;
              return (
                <div
                  key={v.id}
                  className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="text-xs font-black text-white">{v.name}</div>
                      <div className="text-[10px] text-white/55">
                        {v.neighborhood} • 🚦 {v.waitMins}m wait • Cover: {v.cover}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black shrink-0">
                      {v.checkIns}/{v.target}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[11px] text-[#00ffcc] font-bold">🎁 {v.perk}</div>
                  <div className="text-[10px] text-white/75">🪑 Open Table: {v.openTable}</div>
                  <button
                    type="button"
                    onClick={() => {
                      playIcebreakerSFX('roulette_match', muted);
                      setJoinedTableId(v.id);
                    }}
                    className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-[#00ffcc] hover:text-black text-[11px] font-extrabold transition"
                  >
                    {joined ? '✅ Seat Reserved in Preview!' : 'Join Open-Seat Table'}
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => {
                playIcebreakerSFX('victory_fanfare', muted);
                setVipClaimed(true);
                triggerCopy('vip', vipUrl);
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#00ffcc] to-amber-400 text-black text-xs font-black"
            >
              {vipClaimed ? '✅ Plus-One VIP Pass Link Copied!' : '🎟️ Claim & Share Plus-One VIP Guest Pass'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function IcebreakerEmbedWidget({
  defaultMode = 'minimized',
  venueId = 'neon-underground',
  defaultTab = 'roulette',
  position = 'bottom-right',
  bottomOffset = 220,
  onLocalFeature,
}) {
  const [windowMode, setWindowMode] = useState(defaultMode);
  const [pillCollapsed, setPillCollapsed] = useState(readCollapsedPref);
  const [blueprintPct, setBlueprintPct] = useState(
    () => evaluateEmbedPersonality(loadStoredPersonalityAnswers()).completionPct
  );
  const { effectiveButtonTint, effectiveWindowTint } = useWidgetTint('icebreaker');

  const transitionMode = useCallback(
    (nextMode) => {
      setWindowMode(nextMode);
      if (nextMode !== 'minimized') {
        emitExclusiveWidgetOpen('icebreaker');
        onLocalFeature?.('icebreaker', 'embed_opened', { mode: nextMode, venueId });
      }
    },
    [onLocalFeature, venueId]
  );

  const setCollapsedPersisted = useCallback((nextVal) => {
    setPillCollapsed(nextVal);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ICEBREAKER_LAUNCHER_COLLAPSED_KEY, nextVal ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onExclusive = (ev) => {
      const source = ev?.detail?.source;
      if (source && source !== 'icebreaker') {
        setWindowMode('minimized');
      }
    };
    const onWorld = (ev) => {
      const action = resolveWorldWidgetAction('icebreaker', ev?.detail?.worldId, false);
      if (action === 'expand') transitionMode('compact');
      else if (action === 'collapse') setWindowMode('minimized');
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && windowMode !== 'minimized') {
        setWindowMode('minimized');
      }
    };
    window.addEventListener(EXCLUSIVE_WIDGET_OPEN_EVENT, onExclusive);
    window.addEventListener(WORLD_ENTERED_EVENT, onWorld);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(EXCLUSIVE_WIDGET_OPEN_EVENT, onExclusive);
      window.removeEventListener(WORLD_ENTERED_EVENT, onWorld);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [transitionMode, windowMode]);

  const sideStyle = position === 'bottom-left' ? { left: '16px' } : { right: '16px' };

  return (
    <>
      {windowMode === 'minimized' && (
        <div
          data-testid="icebreaker-launcher-root"
          data-tint-exempt="icebreaker-embed"
          style={{
            position: 'fixed',
            bottom: `calc(${bottomOffset}px + env(safe-area-inset-bottom, 0px))`,
            ...sideStyle,
            zIndex: 9991,
          }}
          className="flex items-center pointer-events-auto"
        >
          {pillCollapsed ? (
            <div
              data-testid="icebreaker-launcher-collapsed-circle"
              className="flex items-center gap-1"
            >
              <button
                type="button"
                onClick={() => setCollapsedPersisted(false)}
                aria-label="Expand Icebreaker label"
                className="p-1 rounded-full bg-black/80 border border-[#00ffcc]/40 text-[#00ffcc] hover:bg-black transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => transitionMode('compact')}
                aria-label="Open Icebreaker Widget"
                className="relative w-11 h-11 rounded-full overflow-hidden bg-slate-950/95 flex items-center justify-center shadow-[0_0_20px_rgba(0,255,204,0.45)] border border-[#00ffcc]/55 hover:scale-105 transition"
              >
                <img
                  src="/icebreaker_logo.png"
                  alt="Icebreaker"
                  className="w-8 h-8 object-contain"
                  style={{ filter: 'drop-shadow(0 0 6px rgba(0, 255, 204, 0.45))' }}
                />
                <WidgetTintOverlay
                  effectiveTint={effectiveButtonTint}
                  roundedClass="rounded-full"
                  testId="icebreaker-button-tint-overlay"
                />
              </button>
            </div>
          ) : (
            <div
              data-testid="icebreaker-launcher-minimized"
              className="relative flex items-center rounded-full bg-black/85 backdrop-blur-xl border border-[#00ffcc]/45 shadow-[0_8px_32px_rgba(0,0,0,0.65)] overflow-hidden"
            >
              <WidgetTintOverlay
                effectiveTint={effectiveButtonTint}
                roundedClass="rounded-full"
                testId="icebreaker-button-tint-overlay"
              />
              <button
                type="button"
                onClick={() => transitionMode('compact')}
                aria-label="Open Icebreaker Widget"
                className="flex items-center gap-2.5 pl-3 pr-2.5 py-2 hover:bg-white/5 transition"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden border border-[#00ffcc]/60 bg-slate-950/90 flex items-center justify-center p-0.5 shrink-0">
                  <img
                    src="/icebreaker_logo.png"
                    alt="Icebreaker"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="text-left leading-tight">
                  <div className="text-xs font-extrabold text-white">Icebreaker</div>
                  <div className="text-[10px] text-[#00ffcc] font-semibold">
                    {blueprintPct > 0 ? `${blueprintPct}% Blueprint` : 'Social Connection'}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setCollapsedPersisted(true)}
                aria-label="Collapse Icebreaker label"
                className="pr-2 pl-1 py-2 text-white/50 hover:text-[#00ffcc] transition"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {windowMode !== 'minimized' && (
        <div
          data-testid="icebreaker-launcher-expanded"
          data-tint-exempt="icebreaker-embed"
          style={
            windowMode === 'fullscreen'
              ? { position: 'fixed', inset: '16px', zIndex: 9995 }
              : {
                  position: 'fixed',
                  bottom: `calc(${Math.min(bottomOffset, 180)}px + env(safe-area-inset-bottom, 0px))`,
                  ...sideStyle,
                  width: 'min(392px, calc(100vw - 24px))',
                  height: 'min(610px, calc(100vh - 96px))',
                  zIndex: 9995,
                }
          }
          className="rounded-2xl border border-[#00ffcc]/40 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden bg-[#070910]"
        >
          <IcebreakerWidgetPanel
            venueId={venueId}
            defaultTab={defaultTab}
            windowMode={windowMode}
            onChangeMode={transitionMode}
            onTrack={(feat, meta) => onLocalFeature?.('icebreaker', feat, meta)}
            onBlueprintUpdate={(p) => setBlueprintPct(p.completionPct)}
          />
          <WidgetTintOverlay
            effectiveTint={effectiveWindowTint}
            roundedClass={windowMode === 'fullscreen' ? '' : 'rounded-2xl'}
            testId="icebreaker-window-tint-overlay"
          />
        </div>
      )}
    </>
  );
}
