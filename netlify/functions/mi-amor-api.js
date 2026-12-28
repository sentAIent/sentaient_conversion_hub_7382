/**
 * Mi Amor Serverless API
 * Handles catalog sync, wallet rewards/purchases, admin catalog CRUD,
 * trust & safety reports, and optional photorealistic avatar provider hooks.
 *
 * Security: uses shared _security.js middleware (CORS, OWASP headers,
 * rate limiting, payload size caps, identifier validation).
 */

const {
  assertSafeIdentifier,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
} = require('./_security');

// Bounded ephemeral in-memory store (mirrors cleanly to client persistence and
// optional Supabase backing table when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set).
const stateByUser = new Map();
const roomsByCode = new Map();
const safetyReports = [];
const customCatalogOverrides = {
  edits: {},
  customItems: [],
  deletedIds: [],
};

const MAX_USERS = 1500;
const MAX_ROOMS = 1000;
const MAX_REPORTS = 500;

function getSupabaseRestConfig() {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { enabled: Boolean(url && key), url, key };
}

function mergeRoomList(localList, remoteList, maxLen = 100) {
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
      const pTs = new Date(prev?.createdAt || prev?.sentAt || 0).getTime();
      const nTs = new Date(item?.createdAt || item?.sentAt || 0).getTime();
      if (nTs >= pTs) map.set(key, { ...prev, ...item });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b?.createdAt || b?.sentAt || 0).getTime() - new Date(a?.createdAt || a?.sentAt || 0).getTime())
    .slice(0, maxLen);
}

function sanitizeRoomSnapshot(raw, fallback = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fb = fallback && typeof fallback === 'object' ? fallback : {};
  return {
    userName: String(src.userName || fb.userName || 'You').slice(0, 60),
    userAvatarId: String(src.userAvatarId || fb.userAvatarId || '').slice(0, 240),
    partnerName: String(src.partnerName || fb.partnerName || 'Alex').slice(0, 60),
    partnerAvatarId: String(src.partnerAvatarId || fb.partnerAvatarId || '').slice(0, 240),
    backdropId: String(src.backdropId || fb.backdropId || 'candlelit_velvet').slice(0, 60),
    dualView: typeof src.dualView === 'boolean' ? src.dualView : (typeof fb.dualView === 'boolean' ? fb.dualView : true),
    sharedMessages: mergeRoomList(fb.sharedMessages, src.sharedMessages, 100),
    keepsakes: mergeRoomList(fb.keepsakes, src.keepsakes, 80),
    checkIns: mergeRoomList(fb.checkIns, src.checkIns, 60),
    updatedAt: new Date().toISOString(),
  };
}

async function readRoomFromSupabase(roomCode) {
  const cfg = getSupabaseRestConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return null;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/mi_amor_rooms?room_code=eq.${encodeURIComponent(roomCode)}&select=room_code,payload,updated_at&limit=1`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    if (Array.isArray(rows) && rows[0]?.payload) return rows[0].payload;
  } catch {}
  return null;
}

async function writeRoomToSupabase(roomCode, payload) {
  const cfg = getSupabaseRestConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return false;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/mi_amor_rooms?on_conflict=room_code`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        room_code: roomCode,
        payload,
        updated_at: payload.updatedAt,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function getSafeRoomCode(body, event) {
  const raw = body?.roomCode || event?.queryStringParameters?.roomCode || 'MIAMOR-LOCAL';
  const check = assertSafeIdentifier(String(raw).trim(), 'roomCode');
  return check.valid ? check.value : 'MIAMOR-LOCAL';
}

const CASH_PACKS = [
  { id: 'mi_amor_cash_2', name: 'Spark Starter', cashAmount: 2, bonusGold: 50, priceUsd: 1.99 },
  { id: 'mi_amor_cash_5', name: 'Date Night Pack', cashAmount: 5, bonusGold: 150, priceUsd: 4.99 },
  { id: 'mi_amor_cash_10', name: 'Grand Romance', cashAmount: 10, bonusGold: 400, priceUsd: 9.99 },
  { id: 'mi_amor_cash_25', name: 'Forever Collection', cashAmount: 25, bonusGold: 1200, priceUsd: 24.99 },
];

function getOrInitWallet(userKey) {
  if (stateByUser.size >= MAX_USERS && !stateByUser.has(userKey)) {
    const firstKey = stateByUser.keys().next().value;
    if (firstKey) stateByUser.delete(firstKey);
  }
  if (!stateByUser.has(userKey)) {
    stateByUser.set(userKey, {
      gold: 500,
      cash: 0,
      dailyStreak: 0,
      lastDailyClaimDate: '',
      ownedItemIds: [],
      giftQuantities: { gift_single_rose: 2, gift_mini_heart: 2 },
      avatarSlotsTotal: 2,
      updatedAt: new Date().toISOString(),
    });
  }
  return stateByUser.get(userKey);
}

function getSafeUserKey(body, event) {
  const raw = body?.userId || event?.queryStringParameters?.userId || 'guest';
  const check = assertSafeIdentifier(raw, 'userId');
  return check.valid ? check.value : 'guest';
}

function jsonResponse(headers, statusCode, payload) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(payload),
  };
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });
  const method = String(event?.httpMethod || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const clientIp = getClientIp(event);
  const rl = checkRateLimit(`mi-amor:${clientIp}`, 60, 60_000);
  if (!rl.allowed) {
    return jsonResponse(headers, 429, {
      ok: false,
      error: 'Too many requests. Please slow down.',
      retryAfterSec: rl.retryAfterSec,
    });
  }

  if (method === 'GET') {
    const action = String(event?.queryStringParameters?.action || 'catalog').toLowerCase();
    if (action === 'catalog') {
      return jsonResponse(headers, 200, {
        ok: true,
        cashPacks: CASH_PACKS,
        adminOverrides: customCatalogOverrides,
        billingProviders: ['stripe_checkout', 'revenuecat_iap'],
      });
    }
    if (action === 'wallet_sync') {
      const userKey = getSafeUserKey(null, event);
      return jsonResponse(headers, 200, {
        ok: true,
        userId: userKey,
        wallet: getOrInitWallet(userKey),
      });
    }
    if (action === 'safety_reports') {
      return jsonResponse(headers, 200, {
        ok: true,
        count: safetyReports.length,
        reports: safetyReports.slice(0, 50),
      });
    }
    if (action === 'room_sync') {
      const roomCode = getSafeRoomCode(null, event);
      const remoteRoom = await readRoomFromSupabase(roomCode);
      const memRoom = roomsByCode.get(roomCode) || null;
      const room = remoteRoom || memRoom;
      return jsonResponse(headers, 200, {
        ok: true,
        roomCode,
        storage: remoteRoom ? 'supabase' : 'memory',
        room,
        syncedAt: new Date().toISOString(),
      });
    }
    return jsonResponse(headers, 400, { ok: false, error: 'Unsupported GET action.' });
  }

  if (method !== 'POST') {
    return jsonResponse(headers, 405, { ok: false, error: 'Method not allowed.' });
  }

  const parsed = parseJsonBody(event, 256_000);
  if (!parsed.ok) {
    return jsonResponse(headers, parsed.statusCode, { ok: false, error: parsed.error });
  }

  const body = parsed.data;
  const action = String(body.action || '').trim().toLowerCase();
  const userKey = getSafeUserKey(body, event);

  switch (action) {
    case 'catalog':
      return jsonResponse(headers, 200, {
        ok: true,
        cashPacks: CASH_PACKS,
        adminOverrides: customCatalogOverrides,
      });

    case 'wallet_sync': {
      const wallet = getOrInitWallet(userKey);
      if (body.snapshot && typeof body.snapshot === 'object') {
        wallet.gold = Math.max(0, Math.round(Number(body.snapshot.gold) || wallet.gold));
        wallet.cash = Math.max(0, Math.round((Number(body.snapshot.cash) || wallet.cash) * 100) / 100);
        wallet.dailyStreak = Math.max(0, Math.round(Number(body.snapshot.dailyStreak) || wallet.dailyStreak));
        wallet.updatedAt = new Date().toISOString();
      }
      return jsonResponse(headers, 200, { ok: true, userId: userKey, wallet });
    }

    case 'claim_daily': {
      const wallet = getOrInitWallet(userKey);
      const today = new Date().toISOString().slice(0, 10);
      if (wallet.lastDailyClaimDate === today) {
        return jsonResponse(headers, 200, { ok: false, reason: 'already_claimed', wallet });
      }
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      wallet.dailyStreak = wallet.lastDailyClaimDate === yesterday ? wallet.dailyStreak + 1 : 1;
      const rewardGold = 50 + Math.min(150, Math.max(0, wallet.dailyStreak - 1) * 15);
      wallet.gold += rewardGold;
      wallet.lastDailyClaimDate = today;
      wallet.updatedAt = new Date().toISOString();
      return jsonResponse(headers, 200, { ok: true, rewardGold, streak: wallet.dailyStreak, wallet });
    }

    case 'purchase_item': {
      const itemCheck = assertSafeIdentifier(body.itemId, 'itemId');
      if (!itemCheck.valid) {
        return jsonResponse(headers, 400, { ok: false, error: itemCheck.reason });
      }
      const currency = body.currency === 'cash' ? 'cash' : 'gold';
      const cost = Math.max(0, Number(body.cost) || 0);
      const wallet = getOrInitWallet(userKey);

      if (currency === 'gold') {
        const gCost = Math.round(cost);
        if (wallet.gold < gCost) {
          return jsonResponse(headers, 409, { ok: false, reason: 'insufficient_gold', wallet });
        }
        wallet.gold -= gCost;
      } else {
        const cCost = Math.round(cost * 100) / 100;
        if (wallet.cash < cCost) {
          return jsonResponse(headers, 409, { ok: false, reason: 'insufficient_cash', wallet });
        }
        wallet.cash = Math.round((wallet.cash - cCost) * 100) / 100;
      }

      if (itemCheck.value.startsWith('gift_')) {
        wallet.giftQuantities[itemCheck.value] = (wallet.giftQuantities[itemCheck.value] || 0) + 1;
      } else if (itemCheck.value === 'slot_extra_avatar') {
        wallet.avatarSlotsTotal = Math.min(12, wallet.avatarSlotsTotal + 1);
      } else if (!wallet.ownedItemIds.includes(itemCheck.value)) {
        wallet.ownedItemIds.push(itemCheck.value);
      }
      wallet.updatedAt = new Date().toISOString();
      return jsonResponse(headers, 200, { ok: true, itemId: itemCheck.value, currency, wallet });
    }

    case 'admin_upsert_item': {
      const item = body.item;
      if (!item || typeof item !== 'object' || !String(item.name || '').trim()) {
        return jsonResponse(headers, 400, { ok: false, error: 'Valid item with name is required.' });
      }
      const idCheck = assertSafeIdentifier(item.id || `custom_${Date.now()}`, 'id');
      if (!idCheck.valid) {
        return jsonResponse(headers, 400, { ok: false, error: idCheck.reason });
      }
      const normalized = {
        id: idCheck.value,
        kind: ['expression', 'gesture', 'gift', 'avatar'].includes(item.kind) ? item.kind : 'gift',
        name: String(item.name).trim().slice(0, 80),
        emoji: String(item.emoji || '🎁').slice(0, 8),
        goldPrice: Math.max(0, Math.round(Number(item.goldPrice) || 0)),
        cashPrice: Math.round(Math.max(0, Number(item.cashPrice) || 0) * 100) / 100,
        availability: ['free', 'premium', 'lifetime'].includes(item.availability)
          ? item.availability
          : 'premium',
        description: String(item.description || '').slice(0, 220),
        mediaUrl: String(item.mediaUrl || '').slice(0, 200000),
      };
      customCatalogOverrides.deletedIds = customCatalogOverrides.deletedIds.filter((d) => d !== normalized.id);
      const existingIdx = customCatalogOverrides.customItems.findIndex((i) => i.id === normalized.id);
      if (existingIdx >= 0) customCatalogOverrides.customItems[existingIdx] = normalized;
      else customCatalogOverrides.customItems.unshift(normalized);
      return jsonResponse(headers, 200, { ok: true, item: normalized, adminOverrides: customCatalogOverrides });
    }

    case 'admin_delete_item': {
      const idCheck = assertSafeIdentifier(body.itemId, 'itemId');
      if (!idCheck.valid) {
        return jsonResponse(headers, 400, { ok: false, error: idCheck.reason });
      }
      customCatalogOverrides.customItems = customCatalogOverrides.customItems.filter(
        (i) => i.id !== idCheck.value
      );
      if (!customCatalogOverrides.deletedIds.includes(idCheck.value)) {
        customCatalogOverrides.deletedIds.push(idCheck.value);
      }
      delete customCatalogOverrides.edits[idCheck.value];
      return jsonResponse(headers, 200, { ok: true, deletedId: idCheck.value, adminOverrides: customCatalogOverrides });
    }

    case 'safety_report': {
      const targetCheck = assertSafeIdentifier(body.targetId, 'targetId');
      if (!targetCheck.valid) {
        return jsonResponse(headers, 400, { ok: false, error: targetCheck.reason });
      }
      const report = {
        id: `rpt_${Date.now()}`,
        reporterId: userKey,
        targetId: targetCheck.value,
        reason: String(body.reason || 'inappropriate_behavior').slice(0, 80),
        details: String(body.details || '').slice(0, 400),
        createdAt: new Date().toISOString(),
      };
      safetyReports.unshift(report);
      if (safetyReports.length > MAX_REPORTS) safetyReports.pop();
      return jsonResponse(headers, 200, { ok: true, report });
    }

    case 'room_sync': {
      const roomCode = getSafeRoomCode(body, event);
      const remoteExisting = await readRoomFromSupabase(roomCode);
      const existing = remoteExisting || roomsByCode.get(roomCode) || {};
      const merged = sanitizeRoomSnapshot(body.snapshot, existing);
      if (roomsByCode.size >= MAX_ROOMS && !roomsByCode.has(roomCode)) {
        const firstRoomKey = roomsByCode.keys().next().value;
        if (firstRoomKey) roomsByCode.delete(firstRoomKey);
      }
      roomsByCode.set(roomCode, merged);
      const savedRemote = await writeRoomToSupabase(roomCode, merged);
      return jsonResponse(headers, 200, {
        ok: true,
        roomCode,
        storage: savedRemote ? 'supabase' : 'memory',
        room: merged,
        syncedAt: merged.updatedAt,
      });
    }

    case 'photo_avatar_session': {
      const providerKeys = {
        avaturn: Boolean(process.env.AVATURN_API_KEY),
        simli: Boolean(process.env.SIMLI_API_KEY),
        heygen: Boolean(process.env.HEYGEN_API_KEY),
        tavus: Boolean(process.env.TAVUS_API_KEY),
      };
      const configuredProvider = Object.entries(providerKeys).find(([, v]) => v)?.[0] || null;
      return jsonResponse(headers, 200, {
        ok: true,
        mode: configuredProvider ? 'external_provider' : 'client_canvas_likeness',
        provider: configuredProvider,
        providersConfigured: providerKeys,
        message: configuredProvider
          ? `Connected to ${configuredProvider} for photorealistic avatar generation.`
          : 'No external 3D rig API key configured; using local client-side Canvas likeness sampling.',
      });
    }

    default:
      return jsonResponse(headers, 400, { ok: false, error: `Unknown action: ${action || 'none'}` });
  }
};
