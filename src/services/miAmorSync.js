/**
 * Mi Amor Cross-Device Room Sync Service
 * Merges shared room notes, keepsakes, Top/Bottom avatars, and romantic
 * backdrop preferences across devices via /api/mi-amor (optional Supabase
 * backing with graceful local-only fallback when offline).
 */

export const MI_AMOR_BACKDROP_STORAGE_KEY = 'sentaient_mi_amor_backdrop_v1';
export const DEFAULT_MI_AMOR_BACKDROP_ID = 'candlelit_velvet';

function byNewest(a, b) {
  const ta = new Date(a?.createdAt || a?.sentAt || a?.timestamp || 0).getTime();
  const tb = new Date(b?.createdAt || b?.sentAt || b?.timestamp || 0).getTime();
  return tb - ta;
}

function mergeById(localList = [], remoteList = [], limit = 100) {
  const map = new Map();
  const combined = [
    ...(Array.isArray(localList) ? localList : []),
    ...(Array.isArray(remoteList) ? remoteList : []),
  ];
  for (const item of combined) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item.id || `${item.senderName || ''}_${item.text || item.giftName || ''}_${item.createdAt || ''}`);
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, item);
    } else {
      const prev = map.get(key);
      const prevTs = new Date(prev?.createdAt || prev?.sentAt || 0).getTime();
      const nextTs = new Date(item?.createdAt || item?.sentAt || 0).getTime();
      if (nextTs >= prevTs) map.set(key, { ...prev, ...item });
    }
  }
  return Array.from(map.values()).sort(byNewest).slice(0, limit);
}

export function sanitizeRoomCode(rawCode) {
  const cleaned = String(rawCode || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
  return cleaned || '';
}

export function resolveRoomCodeFromState(relState) {
  const direct =
    relState?.couples?.partner?.inviteCode ||
    relState?.couples?.inviteCode ||
    relState?.couples?.roomCode ||
    '';
  return sanitizeRoomCode(direct) || 'MIAMOR-LOCAL';
}

export function mergeRoomSnapshots(localSnap = {}, remoteSnap = {}) {
  const localTs = new Date(localSnap?.updatedAt || 0).getTime();
  const remoteTs = new Date(remoteSnap?.updatedAt || 0).getTime();
  const preferRemote = remoteTs > localTs;

  return {
    userName: (preferRemote ? remoteSnap.userName : localSnap.userName) || localSnap.userName || remoteSnap.userName || 'You',
    userAvatarId:
      (preferRemote ? remoteSnap.userAvatarId : localSnap.userAvatarId) ||
      localSnap.userAvatarId ||
      remoteSnap.userAvatarId ||
      '',
    partnerName:
      (preferRemote ? remoteSnap.partnerName : localSnap.partnerName) ||
      localSnap.partnerName ||
      remoteSnap.partnerName ||
      'Alex',
    partnerAvatarId:
      (preferRemote ? remoteSnap.partnerAvatarId : localSnap.partnerAvatarId) ||
      localSnap.partnerAvatarId ||
      remoteSnap.partnerAvatarId ||
      '',
    backdropId:
      (preferRemote ? remoteSnap.backdropId : localSnap.backdropId) ||
      localSnap.backdropId ||
      remoteSnap.backdropId ||
      DEFAULT_MI_AMOR_BACKDROP_ID,
    dualView:
      typeof (preferRemote ? remoteSnap.dualView : localSnap.dualView) === 'boolean'
        ? (preferRemote ? remoteSnap.dualView : localSnap.dualView)
        : true,
    sharedMessages: mergeById(localSnap.sharedMessages, remoteSnap.sharedMessages, 100),
    keepsakes: mergeById(localSnap.keepsakes, remoteSnap.keepsakes, 80),
    checkIns: mergeById(localSnap.checkIns, remoteSnap.checkIns, 60),
    updatedAt: new Date(Math.max(localTs || 0, remoteTs || 0, Date.now())).toISOString(),
  };
}

export function loadSavedBackdropId() {
  if (typeof localStorage === 'undefined') return DEFAULT_MI_AMOR_BACKDROP_ID;
  try {
    const val = localStorage.getItem(MI_AMOR_BACKDROP_STORAGE_KEY);
    return val ? String(val).trim() : DEFAULT_MI_AMOR_BACKDROP_ID;
  } catch {
    return DEFAULT_MI_AMOR_BACKDROP_ID;
  }
}

export function saveBackdropId(backdropId) {
  const next = String(backdropId || DEFAULT_MI_AMOR_BACKDROP_ID).trim() || DEFAULT_MI_AMOR_BACKDROP_ID;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MI_AMOR_BACKDROP_STORAGE_KEY, next);
    } catch {}
  }
  return next;
}

export async function syncMiAmorRoom({
  roomCode,
  snapshot,
  fetchFn = typeof fetch === 'function' ? fetch : null,
  endpoint = '/api/mi-amor',
} = {}) {
  const cleanCode = sanitizeRoomCode(roomCode) || 'MIAMOR-LOCAL';
  const safeSnap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  if (typeof fetchFn !== 'function') {
    return { ok: false, offline: true, roomCode: cleanCode, room: safeSnap, storage: 'local' };
  }
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'room_sync',
        roomCode: cleanCode,
        snapshot: safeSnap,
      }),
    });
    if (!res || !res.ok) {
      return { ok: false, offline: true, roomCode: cleanCode, room: safeSnap, storage: 'local' };
    }
    const data = await res.json();
    if (!data?.ok || !data?.room) {
      return { ok: false, offline: true, roomCode: cleanCode, room: safeSnap, storage: 'local' };
    }
    return {
      ok: true,
      offline: false,
      roomCode: data.roomCode || cleanCode,
      storage: data.storage || 'memory',
      room: mergeRoomSnapshots(safeSnap, data.room),
      syncedAt: data.syncedAt || new Date().toISOString(),
    };
  } catch {
    return { ok: false, offline: true, roomCode: cleanCode, room: safeSnap, storage: 'local' };
  }
}

export async function fetchMiAmorRoom({
  roomCode,
  fetchFn = typeof fetch === 'function' ? fetch : null,
  endpoint = '/api/mi-amor',
} = {}) {
  const cleanCode = sanitizeRoomCode(roomCode);
  if (!cleanCode || typeof fetchFn !== 'function') {
    return { ok: false, offline: true, room: null };
  }
  try {
    const url = `${endpoint}?action=room_sync&roomCode=${encodeURIComponent(cleanCode)}`;
    const res = await fetchFn(url, { method: 'GET' });
    if (!res || !res.ok) {
      return { ok: false, offline: true, room: null };
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      offline: false,
      roomCode: data?.roomCode || cleanCode,
      storage: data?.storage || 'memory',
      room: data?.room || null,
      syncedAt: data?.syncedAt || new Date().toISOString(),
    };
  } catch {
    return { ok: false, offline: true, room: null };
  }
}
