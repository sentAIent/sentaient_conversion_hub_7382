// Game Mode & Telemetry Manager for Snowboarder's Paradise
// Handles Race Mode (Speed / Time Splits) vs Freestyle Mode (Tricks / Skier Smackdowns / Snow Burials / Gear Looting)

export const GAME_MODES = {
  RACE: 'RACE',
  FREESTYLE: 'FREESTYLE',
};

// Global telemetry state
if (typeof window !== 'undefined') {
  if (!window.gameModeState) {
    window.gameModeState = {
      mode: GAME_MODES.FREESTYLE, // Default to rich freestyle action
      trickScore: 0,
      skiersKO: 0,
      skiersBuried: 0,
      gearLooted: 0,
      gearPoints: 0,
      chainsLooted: 0,
      goldChainsLooted: 0,
      silverChainsLooted: 0,
      raceElapsedSecs: 0,
      lastSplitDelta: null,
      lastFreestyleDelta: null,
    };
  }
}

export function getGameMode() {
  if (typeof window !== 'undefined' && window.gameModeState) {
    return window.gameModeState.mode;
  }
  return GAME_MODES.FREESTYLE;
}

export function setGameMode(mode) {
  if (typeof window !== 'undefined' && window.gameModeState) {
    window.gameModeState.mode = mode;
    window.currentGameMode = mode;
  }
}

export function toggleGameMode() {
  const current = getGameMode();
  const next = current === GAME_MODES.RACE ? GAME_MODES.FREESTYLE : GAME_MODES.RACE;
  setGameMode(next);
  return next;
}

export function recordSkierKO(pts = 350) {
  if (typeof window === 'undefined') return;
  window.skiersKO = (window.skiersKO || 0) + 1;
  window.gameModeState.skiersKO = window.skiersKO;
  window.totalScore = (window.totalScore || 0) + pts;
  window.gameModeState.trickScore = (window.gameModeState.trickScore || 0) + pts;
}

export function recordSkierBurial(pts = 500) {
  if (typeof window === 'undefined') return;
  window.skiersBuried = (window.skiersBuried || 0) + 1;
  window.gameModeState.skiersBuried = window.skiersBuried;
  window.totalScore = (window.totalScore || 0) + pts;
  window.gameModeState.trickScore = (window.gameModeState.trickScore || 0) + pts;
}

export function recordGearLooted(itemType = 'skis', pts = 250) {
  if (typeof window === 'undefined') return;
  window.gearLooted = (window.gearLooted || 0) + 1;
  window.gearPoints = (window.gearPoints || 0) + pts;
  window.gameModeState.gearLooted = window.gearLooted;
  window.gameModeState.gearPoints = window.gearPoints;
  window.totalScore = (window.totalScore || 0) + pts;
}

export function recordChainLooted(chainType = 'silver_chain', pts = 500) {
  if (typeof window === 'undefined') return;
  window.chainsLooted = (window.chainsLooted || 0) + 1;
  window.gameModeState.chainsLooted = window.chainsLooted;
  if (chainType === 'gold_chain') {
    window.goldChainsLooted = (window.goldChainsLooted || 0) + 1;
    window.gameModeState.goldChainsLooted = window.goldChainsLooted;
  } else {
    window.silverChainsLooted = (window.silverChainsLooted || 0) + 1;
    window.gameModeState.silverChainsLooted = window.silverChainsLooted;
  }
  recordGearLooted(chainType, pts);
}

export function getFreestyleScoreBreakdown() {
  if (typeof window === 'undefined') {
    return { tricks: 0, skierKOs: 0, skierBurials: 0, gearLooted: 0, total: 0 };
  }
  const trickPts = window.totalScore || 0;
  const koCount = window.skiersKO || 0;
  const burialCount = window.skiersBuried || 0;
  const gearCount = window.gearLooted || 0;
  const gearPts = window.gearPoints || 0;
  return {
    tricks: trickPts,
    skierKOs: koCount,
    skierBurials: burialCount,
    gearLooted: gearCount,
    gearPoints: gearPts,
    total: trickPts + (koCount * 350) + (burialCount * 500) + gearPts,
  };
}
