// Persistent Per-Zone Leaderboards & Best Ghost Run Storage (Node-safe localStorage)
// Categories: 'shred' (Top Shred Run), 'anarchy' (Anarchy KO Streak / Score), 'trick' (Biggest Single Trick)

const BOARDS_KEY = 'elevate_leaderboards_v1';
const GHOSTS_KEY = 'elevate_ghosts_v1';

export const CATEGORIES = ['shred', 'anarchy', 'trick'];
const ZONES = ['CHUGACH', 'HOKKAIDO', 'ASPEN_PARK'];

export const SEED_RECORDS = {
  CHUGACH: {
    shred: [
      { name: 'TRAVIS_X', score: 14200, detail: '6/6 GATES' },
      { name: 'KAI_AK', score: 11850, detail: '5/6 GATES' },
      { name: 'MAYA_PRO', score: 9400, detail: '5/6 GATES' },
    ],
    anarchy: [
      { name: 'KAI_AK', score: 6400, detail: '7 KO' },
      { name: 'JULES_X', score: 4850, detail: '5 KO' },
      { name: 'TORI_CO', score: 3100, detail: '3 KO' },
    ],
    trick: [
      { name: 'TRAVIS_X', score: 3850, detail: 'DOUBLE CORK 1080' },
      { name: 'MAYA_PRO', score: 2950, detail: 'METHOD 720' },
      { name: 'SORA_JP', score: 2400, detail: 'JAPAN AIR 540' },
    ],
  },
  HOKKAIDO: {
    shred: [
      { name: 'SORA_JP', score: 13600, detail: '6/6 GATES' },
      { name: 'TRAVIS_X', score: 11200, detail: '5/6 GATES' },
      { name: 'KENJI_PW', score: 8900, detail: '4/6 GATES' },
    ],
    anarchy: [
      { name: 'KENJI_PW', score: 5600, detail: '6 KO' },
      { name: 'SORA_JP', score: 4100, detail: '4 KO' },
      { name: 'MAYA_PRO', score: 2800, detail: '3 KO' },
    ],
    trick: [
      { name: 'SORA_JP', score: 3600, detail: 'PILLOW 900' },
      { name: 'KAI_AK', score: 2800, detail: 'TAIL GRAB 720' },
      { name: 'JULES_X', score: 2150, detail: 'STALEFISH 540' },
    ],
  },
  ASPEN_PARK: {
    shred: [
      { name: 'TORI_CO', score: 16800, detail: 'PIPE JAM' },
      { name: 'MAYA_PRO', score: 13900, detail: 'PIPE JAM' },
      { name: 'TRAVIS_X', score: 11500, detail: 'PIPE JAM' },
    ],
    anarchy: [
      { name: 'TORI_CO', score: 7200, detail: '8 KO' },
      { name: 'KAI_AK', score: 5300, detail: '6 KO' },
      { name: 'JULES_X', score: 3600, detail: '4 KO' },
    ],
    trick: [
      { name: 'TORI_CO', score: 4400, detail: 'SWITCH 1080' },
      { name: 'TRAVIS_X', score: 3700, detail: 'CAB 900' },
      { name: 'MAYA_PRO', score: 3100, detail: 'METHOD 720' },
    ],
  },
};

export function createDefaultLeaderboards() {
  const out = {};
  ZONES.forEach((z) => {
    out[z] = {};
    CATEGORIES.forEach((c) => {
      out[z][c] = (SEED_RECORDS[z]?.[c] || []).map((r) => ({ ...r }));
    });
  });
  return out;
}

export function loadLeaderboards() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(BOARDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.CHUGACH) {
          return parsed;
        }
      }
    }
  } catch {}
  return createDefaultLeaderboards();
}

export function saveLeaderboards(data) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(BOARDS_KEY, JSON.stringify(data));
    }
  } catch {}
}

export function submitScore(boards, { zone = 'CHUGACH', category = 'shred', name = 'YOU', score = 0, detail = '' } = {}) {
  const base = boards && typeof boards === 'object' ? boards : createDefaultLeaderboards();
  const z = ZONES.includes(zone) ? zone : 'CHUGACH';
  const c = CATEGORIES.includes(category) ? category : 'shred';
  const val = Math.max(0, Math.round(score || 0));
  if (val <= 0) return { boards: base, isNewRecord: false, rank: -1 };

  const existing = Array.isArray(base[z]?.[c]) ? base[z][c] : [];
  const prevTop = existing.length > 0 ? existing[0].score : 0;
  const entry = { name: String(name || 'YOU').slice(0, 12), score: val, detail: String(detail || '') };
  const merged = [...existing, entry].sort((a, b) => b.score - a.score).slice(0, 8);
  const rank = merged.indexOf(entry) + 1;
  const isNewRecord = val > prevTop;

  const nextBoards = {
    ...base,
    [z]: {
      ...(base[z] || {}),
      [c]: merged,
    },
  };
  return { boards: nextBoards, isNewRecord, rank: rank > 0 ? rank : -1 };
}

export function loadBestGhost(zoneId = 'CHUGACH') {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(GHOSTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed[zoneId] && Array.isArray(parsed[zoneId].frames)) {
          return parsed[zoneId];
        }
      }
    }
  } catch {}
  return { score: 0, frames: [] };
}

export function saveBestGhost(zoneId = 'CHUGACH', score = 0, frames = []) {
  if (!Array.isArray(frames) || frames.length < 2) return false;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(GHOSTS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const prev = parsed[zoneId]?.score || 0;
      if (score >= prev) {
        parsed[zoneId] = { score: Math.round(score), frames: frames.slice(0, 900) };
        localStorage.setItem(GHOSTS_KEY, JSON.stringify(parsed));
        return true;
      }
    }
  } catch {}
  return false;
}

export function mergeLeaderboards(localBoards, remoteBoards) {
  const baseA = localBoards && typeof localBoards === 'object' ? localBoards : createDefaultLeaderboards();
  const baseB = remoteBoards && typeof remoteBoards === 'object' ? remoteBoards : {};
  const merged = {};
  ZONES.forEach((z) => {
    merged[z] = {};
    CATEGORIES.forEach((c) => {
      const listA = Array.isArray(baseA[z]?.[c]) ? baseA[z][c] : [];
      const listB = Array.isArray(baseB[z]?.[c]) ? baseB[z][c] : [];
      const seen = new Set();
      const combined = [];
      for (const item of [...listA, ...listB]) {
        if (!item || typeof item.score !== 'number') continue;
        const name = String(item.name || 'RIDER').slice(0, 12);
        const detail = String(item.detail || '');
        const score = Math.max(0, Math.round(item.score));
        const key = `${name}|${score}|${detail}`;
        if (seen.has(key)) continue;
        seen.add(key);
        combined.push({ name, score, detail });
      }
      merged[z][c] = combined.sort((a, b) => b.score - a.score).slice(0, 8);
    });
  });
  return merged;
}

function toBase64(str) {
  if (typeof btoa === 'function') return btoa(unescape(encodeURIComponent(str)));
  if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64');
  return '';
}

function fromBase64(b64) {
  if (typeof atob === 'function') return decodeURIComponent(escape(atob(b64)));
  if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf8');
  return '';
}

export function encodeChallengeCode(boards, zone = 'CHUGACH') {
  const z = ZONES.includes(zone) ? zone : 'CHUGACH';
  const payload = {
    v: 1,
    z,
    d: {
      [z]: {
        shred: (boards?.[z]?.shred || []).slice(0, 3),
        anarchy: (boards?.[z]?.anarchy || []).slice(0, 3),
        trick: (boards?.[z]?.trick || []).slice(0, 3),
      },
    },
  };
  return `ELV-${toBase64(JSON.stringify(payload))}`;
}

export function decodeChallengeCode(code) {
  if (typeof code !== 'string') return null;
  const trimmed = code.trim();
  if (!trimmed.startsWith('ELV-')) return null;
  try {
    const raw = fromBase64(trimmed.slice(4));
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.v !== 1 || !parsed.d || typeof parsed.d !== 'object') return null;
    return parsed.d;
  } catch {
    return null;
  }
}

export async function syncLeaderboardsCloud(boards, endpointUrl = '') {
  const url = String(endpointUrl || '').trim();
  if (!url || typeof fetch !== 'function') {
    return { boards, synced: false, mode: 'LOCAL' };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app: 'elevate', boards }),
    });
    if (!res.ok) return { boards, synced: false, mode: 'LOCAL' };
    const data = await res.json();
    const merged = mergeLeaderboards(boards, data?.boards || data);
    saveLeaderboards(merged);
    return { boards: merged, synced: true, mode: 'CLOUD' };
  } catch {
    return { boards, synced: false, mode: 'LOCAL' };
  }
}
