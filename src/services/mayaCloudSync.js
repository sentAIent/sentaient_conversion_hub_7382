/**
 * Cross-Origin Maya Cloud Sync & Passport Session Helper
 * Bridges localStorage (instant offline store) with authenticated /api/maya-cloud-sync
 * so history, memories, Clip Vault clips, Autopilot queue, and pronunciations stay consistent
 * across all 14 sentAIent apps and subdomains.
 */

import { isFirstPartySentaientOrigin } from './sentaientAppPresets';

const SYNC_KEY_MAP = {
  conversations: 'sentaient_maya_widget_conversations_v1',
  memories: 'sentaient_maya_memories_v1',
  personality: 'sentaient_personality_evaluation_v1',
  pronunciations: 'sentaient_maya_pronunciations_v1',
  clipVault: 'sentaient_avatar_clips_v1',
  autopilotQueue: 'sentaient_autopilot_campaign_queue_v1',
  smartPlaylists: 'sentaient_smart_playlists_v1',
  worlds: 'sentaient_maya_worlds_v1',
};

export function collectLocalSyncState() {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  const state = {};
  for (const [field, storageKey] of Object.entries(SYNC_KEY_MAP)) {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) state[field] = JSON.parse(raw);
    } catch {}
  }
  return state;
}

export function applyMergedCloudState(remoteState) {
  if (typeof window === 'undefined' || !window.localStorage || !remoteState || typeof remoteState !== 'object') {
    return {};
  }
  const applied = {};
  for (const [field, storageKey] of Object.entries(SYNC_KEY_MAP)) {
    const remoteVal = remoteState[field];
    if (remoteVal === undefined || remoteVal === null) continue;
    try {
      const existingRaw = window.localStorage.getItem(storageKey);
      const existingVal = existingRaw ? JSON.parse(existingRaw) : null;
      if (Array.isArray(remoteVal) && Array.isArray(existingVal)) {
        const seen = new Set(existingVal.map((item) => item?.id || JSON.stringify(item)));
        const merged = [...existingVal];
        for (const item of remoteVal) {
          const key = item?.id || JSON.stringify(item);
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(item);
          }
        }
        window.localStorage.setItem(storageKey, JSON.stringify(merged));
        applied[field] = merged;
      } else if (!existingVal) {
        window.localStorage.setItem(storageKey, JSON.stringify(remoteVal));
        applied[field] = remoteVal;
      }
    } catch {}
  }
  return applied;
}

export async function pullCloudState(bearerToken) {
  if (!bearerToken || typeof fetch !== 'function') {
    return { ok: false, synced: false, state: {} };
  }
  try {
    const res = await fetch('/api/maya-cloud-sync', {
      method: 'GET',
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    if (!res.ok) return { ok: false, synced: false, state: {} };
    const data = await res.json();
    if (data?.synced && data?.state) {
      applyMergedCloudState(data.state);
    }
    return data;
  } catch {
    return { ok: false, synced: false, state: {} };
  }
}

export async function pushCloudState(bearerToken, partialState = null) {
  if (!bearerToken || typeof fetch !== 'function') {
    return { ok: false, synced: false };
  }
  const payload = partialState || collectLocalSyncState();
  try {
    const res = await fetch('/api/maya-cloud-sync', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ state: payload }),
    });
    if (!res.ok) return { ok: false, synced: false };
    return await res.json();
  } catch {
    return { ok: false, synced: false };
  }
}

export function verifyPassportPostMessage(event, currentOrigin) {
  if (!event || !event.origin || !isFirstPartySentaientOrigin(event.origin)) {
    return null;
  }
  if (currentOrigin && event.origin.toLowerCase() !== String(currentOrigin).toLowerCase()) {
    return null;
  }
  const payload = event.data;
  if (!payload || payload.type !== 'maya:passport-sync' || !payload.session?.email) {
    return null;
  }
  return {
    email: String(payload.session.email).trim().slice(0, 160),
    name: String(payload.session.name || '').trim().slice(0, 100),
    token: payload.session.token ? String(payload.session.token).slice(0, 2048) : null,
  };
}
