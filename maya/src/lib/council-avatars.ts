/**
 * 4-Voice Council Shared Seat Config, Avatar Persistence & Multi-Voice Speech Parser (Maya Studio)
 * Synchronized 1:1 with sentAIent Widget FourVoiceCouncilStage.jsx
 */

import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from './avatar-presets';

export const COUNCIL_AVATARS_STORAGE_KEY = 'sentaient_maya_council_avatars_v1';

export interface CouncilSeatDef {
  id: 'visionary' | 'realist' | 'contrarian' | 'advocate';
  role: string;
  accent: string;
  defaultAvatarId: string;
}

export const COUNCIL_SEATS: CouncilSeatDef[] = [
  {
    id: 'visionary',
    role: 'Visionary',
    accent: '#38BDF8',
    defaultAvatarId: '/avatars/enterprise/business-male-ceo.glb',
  },
  {
    id: 'realist',
    role: 'Realist',
    accent: '#10B981',
    defaultAvatarId: '/avatars/enterprise/business-female-02.glb',
  },
  {
    id: 'contrarian',
    role: 'Contrarian',
    accent: '#F59E0B',
    defaultAvatarId: '/avatars/enterprise/business-male-02.glb',
  },
  {
    id: 'advocate',
    role: 'User Advocate',
    accent: '#C084FC',
    defaultAvatarId: '/avatars/enterprise/business-female-04.glb',
  },
];

const VALID_AVATAR_IDS = new Set<string>(AVATAR_PRESET_OPTIONS.map((av) => av.id));

export function normalizeCouncilAvatars(rawIds?: unknown): string[] {
  const arr = Array.isArray(rawIds) ? rawIds : [];
  return COUNCIL_SEATS.map((seat, idx) => {
    const raw = String(arr[idx] || '').trim();
    if (!raw) return seat.defaultAvatarId;
    if (VALID_AVATAR_IDS.has(raw)) return raw;
    const canonical = getAvatarPresetById(raw);
    return canonical && VALID_AVATAR_IDS.has(canonical.id) ? canonical.id : seat.defaultAvatarId;
  });
}

export function loadCouncilAvatars(): string[] {
  const defaults = COUNCIL_SEATS.map((s) => s.defaultAvatarId);
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(COUNCIL_AVATARS_STORAGE_KEY);
    if (!raw) return defaults;
    return normalizeCouncilAvatars(JSON.parse(raw));
  } catch {
    return defaults;
  }
}

export function saveCouncilAvatars(ids: string[]): string[] {
  const normalized = normalizeCouncilAvatars(ids);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(COUNCIL_AVATARS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage quota errors
    }
  }
  return normalized;
}

export function randomizeCouncilAvatars(): string[] {
  const pool = [...AVATAR_PRESET_OPTIONS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return COUNCIL_SEATS.map((_, idx) => pool[idx % pool.length].id);
}

export interface CouncilSpeechSegment {
  seatIdx: number;
  role: string;
  text: string;
}

/**
 * Splits a 4-Voice Council AI reply into ordered per-seat speech segments so each
 * avatar window speaks its own perspective with its own gender-matched voice.
 */
export function parseCouncilSpeechSegments(rawText: string): CouncilSpeechSegment[] {
  const input = String(rawText || '').trim();
  if (!input) return [];

  const headingRx =
    /(?:^|\n|\s{2,})(?:[-•*#>]|\d+\.)*\s*(?:[^\w\n]{0,6})?\**\s*(?:the\s+)?(visionary|realist|contrarian(?:\s*\([^)]*\))?|user\s+advocate)\b(?:\s*\([^)]*\))?\**\s*[:—-]\**\s*/gi;

  const matches: Array<{ seatIdx: number; role: string; index: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = headingRx.exec(input)) !== null) {
    const key = String(m[1] || '').toLowerCase().trim();
    let seatIdx = 0;
    let role = 'Visionary';
    if (key.startsWith('realist')) {
      seatIdx = 1;
      role = 'Realist';
    } else if (key.startsWith('contrarian')) {
      seatIdx = 2;
      role = 'Contrarian';
    } else if (key.startsWith('user')) {
      seatIdx = 3;
      role = 'User Advocate';
    }
    matches.push({
      seatIdx,
      role,
      index: m.index,
      end: m.index + m[0].length,
    });
  }

  if (matches.length < 2) return [];

  const distinctSeats = new Set(matches.map((item) => item.seatIdx));
  if (distinctSeats.size < 2) return [];

  const segments: CouncilSpeechSegment[] = [];
  for (let i = 0; i < matches.length; i += 1) {
    const curr = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].index : input.length;
    const rawBody = input.slice(curr.end, nextStart);
    const cleanBody = rawBody
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_`#>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanBody) {
      segments.push({
        seatIdx: curr.seatIdx,
        role: curr.role,
        text: cleanBody,
      });
    }
  }

  return segments;
}
