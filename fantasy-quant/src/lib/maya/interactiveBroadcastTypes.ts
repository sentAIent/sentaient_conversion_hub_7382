export interface BroadcastJumpMention {
  seekSec: number;
  chapterIdx: number;
  chapterPill: string;
  chapterTitle: string;
  turnIdx: number;
  speakerId: string;
  speakerName: string;
  snippet: string;
}

export interface BroadcastAvatar {
  id: string;
  name: string;
  shortName: string;
  badge: string;
  credentials: string;
  accent: string;
  webPortrait: string;
  voice: string;
}

export interface BroadcastChapterHotspot {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

export interface BroadcastChapter {
  id: number;
  pill: string;
  title: string;
  startSec: number;
  endSec: number;
  hotspot?: BroadcastChapterHotspot;
}

export interface BroadcastTurn {
  turnIdx: number;
  chapterIdx: number;
  speakerId: string;
  speakerName: string;
  badge: string;
  accent: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  text: string;
  cleanText?: string;
  lockerRoomOnly?: boolean;
  provider: string;
  voice: string;
}

export interface BroadcastPlayerJump {
  id: string;
  name: string;
  team: string;
  position: string;
  tags: string[];
  mentions: BroadcastJumpMention[];
}

export interface BroadcastMatchupJump {
  gameId: string;
  label: string;
  awayTeam: string;
  homeTeam: string;
  slot: string;
  spread: string;
  total: string;
  weatherSummary: string;
  signal: string;
  mentions: BroadcastJumpMention[];
}

export interface BroadcastTeamJump {
  abbr: string;
  name: string;
  matchupLabel: string;
  gameId: string;
  mentions: BroadcastJumpMention[];
}

export interface InteractiveBroadcastIndex {
  version: string;
  generatedAtIso: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  durationSec: number;
  disclaimerSec?: number;
  disclaimer?: {
    title: string;
    lines: string[];
    shortBanner: string;
  };
  fps: number;
  width: number;
  height: number;
  avatars: BroadcastAvatar[];
  chapters: BroadcastChapter[];
  turns: BroadcastTurn[];
  players: BroadcastPlayerJump[];
  matchups: BroadcastMatchupJump[];
  teams: BroadcastTeamJump[];
}

export function formatTimestamp(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function findActiveChapter(
  chapters: BroadcastChapter[],
  currentTimeSec: number
): BroadcastChapter | null {
  if (!chapters.length) return null;
  for (let i = chapters.length - 1; i >= 0; i -= 1) {
    if (currentTimeSec >= chapters[i].startSec - 0.15) return chapters[i];
  }
  return chapters[0];
}

export function findActiveTurn(
  turns: BroadcastTurn[],
  currentTimeSec: number
): BroadcastTurn | null {
  if (!turns.length) return null;
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    if (currentTimeSec >= turns[i].startSec - 0.15) return turns[i];
  }
  return turns[0];
}

export function filterJumpItems<T>(
  items: T[],
  query: string,
  toSearchText: (item: T) => string
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => toSearchText(item).toLowerCase().includes(q));
}
