/**
 * Mi Amor Dual-Currency Wallet, Inventory, Keepsake Shelf & Admin Catalog Store.
 *
 * Strictly immutable state updates persisted to localStorage, with optional
 * server sync hooks for /api/mi-amor. Zero digital-asset / blockchain code.
 */

import {
  MI_AMOR_CURRENCY,
  MI_AMOR_EXPRESSIONS,
  MI_AMOR_GESTURES,
  buildUnifiedMiAmorCatalog,
} from './miAmorCatalog.js';

export const MI_AMOR_STORAGE_KEY = 'sentaient_mi_amor_store_v1';

function nowIso() {
  return new Date().toISOString();
}

function todayKey(dateObj = new Date()) {
  return dateObj.toISOString().slice(0, 10);
}

function makeTxId(prefix = 'tx') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function roundCash(val) {
  return Math.round(Number(val) * 100) / 100;
}

export function createInitialMiAmorState() {
  const freeExpressions = MI_AMOR_EXPRESSIONS.filter((e) => e.goldPrice === 0 && e.cashPrice === 0).map(
    (e) => `expr_${e.id}`
  );
  const freeGestures = MI_AMOR_GESTURES.filter((g) => g.goldPrice === 0 && g.cashPrice === 0).map(
    (g) => `gesture_${g.id}`
  );

  return {
    version: 1,
    wallet: {
      gold: MI_AMOR_CURRENCY.STARTING_GOLD,
      cash: MI_AMOR_CURRENCY.STARTING_CASH,
      lastDailyClaimDate: '',
      dailyStreak: 0,
      lifetimeGoldEarned: MI_AMOR_CURRENCY.STARTING_GOLD,
      lifetimeCashSpent: 0,
    },
    inventory: {
      ownedItemIds: [...new Set([...freeExpressions, ...freeGestures])],
      giftQuantities: {
        gift_single_rose: 2,
        gift_mini_heart: 2,
      },
      avatarSlotsTotal: MI_AMOR_CURRENCY.STARTING_AVATAR_SLOTS,
      customAvatars: [],
    },
    keepsakes: {
      sentGifts: [],
      receivedGifts: [
        {
          id: 'ks_welcome_rose',
          giftId: 'gift_single_rose',
          giftName: 'Single Red Rose',
          emoji: '🌹',
          vfx: 'roses',
          fromName: 'Mi Amor Concierge',
          toName: 'You',
          note: 'Welcome to Mi Amor — your romantic 3D playground for connection.',
          createdAt: nowIso(),
        },
      ],
    },
    transactions: [
      {
        id: 'tx_welcome_bonus',
        type: 'reward',
        currency: 'gold',
        amount: MI_AMOR_CURRENCY.STARTING_GOLD,
        label: 'Welcome Gold Bonus',
        createdAt: nowIso(),
      },
    ],
    adminOverrides: {
      edits: {},
      customItems: [],
      deletedIds: [],
    },
  };
}

export function loadMiAmorState() {
  const fallback = createInitialMiAmorState();
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MI_AMOR_STORAGE_KEY) : null;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      wallet: { ...fallback.wallet, ...(parsed.wallet || {}) },
      inventory: {
        ...fallback.inventory,
        ...(parsed.inventory || {}),
        ownedItemIds: Array.isArray(parsed.inventory?.ownedItemIds)
          ? [...new Set([...fallback.inventory.ownedItemIds, ...parsed.inventory.ownedItemIds])]
          : fallback.inventory.ownedItemIds,
        giftQuantities: {
          ...fallback.inventory.giftQuantities,
          ...(parsed.inventory?.giftQuantities || {}),
        },
        customAvatars: Array.isArray(parsed.inventory?.customAvatars)
          ? parsed.inventory.customAvatars
          : [],
      },
      keepsakes: {
        sentGifts: Array.isArray(parsed.keepsakes?.sentGifts) ? parsed.keepsakes.sentGifts : [],
        receivedGifts: Array.isArray(parsed.keepsakes?.receivedGifts)
          ? parsed.keepsakes.receivedGifts
          : fallback.keepsakes.receivedGifts,
      },
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : fallback.transactions,
      adminOverrides: {
        edits: parsed.adminOverrides?.edits && typeof parsed.adminOverrides.edits === 'object' ? parsed.adminOverrides.edits : {},
        customItems: Array.isArray(parsed.adminOverrides?.customItems) ? parsed.adminOverrides.customItems : [],
        deletedIds: Array.isArray(parsed.adminOverrides?.deletedIds) ? parsed.adminOverrides.deletedIds : [],
      },
    };
  } catch {
    return fallback;
  }
}

export function saveMiAmorState(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MI_AMOR_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors in restricted embeds
  }
  return state;
}

export function getMiAmorCatalog(state) {
  return buildUnifiedMiAmorCatalog(state?.adminOverrides);
}

export function isItemOwned(state, itemId) {
  const id = String(itemId || '');
  if (!id) return false;
  if (id.startsWith('gift_')) {
    return (state?.inventory?.giftQuantities?.[id] || 0) > 0;
  }
  return Array.isArray(state?.inventory?.ownedItemIds) && state.inventory.ownedItemIds.includes(id);
}

export function claimDailyGoldReward(state, dateObj = new Date()) {
  const today = todayKey(dateObj);
  if (state.wallet.lastDailyClaimDate === today) {
    return {
      ok: false,
      reason: 'already_claimed',
      rewardGold: 0,
      state,
    };
  }

  const yesterday = new Date(dateObj.getTime() - 86400000);
  const continuedStreak = state.wallet.lastDailyClaimDate === todayKey(yesterday);
  const nextStreak = continuedStreak ? state.wallet.dailyStreak + 1 : 1;
  const bonus = Math.min(
    MI_AMOR_CURRENCY.DAILY_STREAK_CAP_BONUS,
    Math.max(0, nextStreak - 1) * MI_AMOR_CURRENCY.DAILY_STREAK_BONUS_GOLD
  );
  const rewardGold = MI_AMOR_CURRENCY.DAILY_LOGIN_BASE_GOLD + bonus;

  const nextState = {
    ...state,
    wallet: {
      ...state.wallet,
      gold: state.wallet.gold + rewardGold,
      lifetimeGoldEarned: state.wallet.lifetimeGoldEarned + rewardGold,
      lastDailyClaimDate: today,
      dailyStreak: nextStreak,
    },
    transactions: [
      {
        id: makeTxId('daily'),
        type: 'daily_reward',
        currency: 'gold',
        amount: rewardGold,
        label: `Daily Reward (Day ${nextStreak} streak)`,
        createdAt: nowIso(),
      },
      ...state.transactions,
    ].slice(0, 120),
  };

  return {
    ok: true,
    rewardGold,
    streak: nextStreak,
    state: saveMiAmorState(nextState),
  };
}

export function grantEngagementGold(state, amount, label, idempotencyKey = '') {
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));
  if (safeAmount <= 0) return { ok: false, state };
  if (idempotencyKey && state.transactions.some((tx) => tx.idempotencyKey === idempotencyKey)) {
    return { ok: false, reason: 'duplicate', state };
  }
  const nextState = {
    ...state,
    wallet: {
      ...state.wallet,
      gold: state.wallet.gold + safeAmount,
      lifetimeGoldEarned: state.wallet.lifetimeGoldEarned + safeAmount,
    },
    transactions: [
      {
        id: makeTxId('earn'),
        idempotencyKey: idempotencyKey || undefined,
        type: 'reward',
        currency: 'gold',
        amount: safeAmount,
        label: String(label || 'Engagement Reward'),
        createdAt: nowIso(),
      },
      ...state.transactions,
    ].slice(0, 120),
  };
  return { ok: true, rewardGold: safeAmount, state: saveMiAmorState(nextState) };
}

export function creditVirtualCashPack(state, cashAmount, bonusGold = 0, label = 'Virtual Cash Top-Up') {
  const cash = roundCash(Math.max(0, Number(cashAmount) || 0));
  const gold = Math.max(0, Math.round(Number(bonusGold) || 0));
  if (cash <= 0 && gold <= 0) return { ok: false, state };

  const newTxs = [];
  if (cash > 0) {
    newTxs.push({
      id: makeTxId('cash'),
      type: 'top_up',
      currency: 'cash',
      amount: cash,
      label,
      createdAt: nowIso(),
    });
  }
  if (gold > 0) {
    newTxs.push({
      id: makeTxId('bonus'),
      type: 'reward',
      currency: 'gold',
      amount: gold,
      label: `${label} Bonus Gold`,
      createdAt: nowIso(),
    });
  }

  const nextState = {
    ...state,
    wallet: {
      ...state.wallet,
      cash: roundCash(state.wallet.cash + cash),
      gold: state.wallet.gold + gold,
      lifetimeGoldEarned: state.wallet.lifetimeGoldEarned + gold,
    },
    transactions: [...newTxs, ...state.transactions].slice(0, 120),
  };

  return { ok: true, state: saveMiAmorState(nextState) };
}

export function exchangeCashForGold(state, cashToConvert) {
  const cash = roundCash(Number(cashToConvert) || 0);
  if (cash <= 0 || cash > state.wallet.cash) {
    return { ok: false, reason: 'insufficient_cash', state };
  }
  const goldGained = Math.round(cash * MI_AMOR_CURRENCY.CASH_TO_GOLD_RATE);
  const nextState = {
    ...state,
    wallet: {
      ...state.wallet,
      cash: roundCash(state.wallet.cash - cash),
      gold: state.wallet.gold + goldGained,
      lifetimeGoldEarned: state.wallet.lifetimeGoldEarned + goldGained,
    },
    transactions: [
      {
        id: makeTxId('exch'),
        type: 'exchange',
        currency: 'cash',
        amount: -cash,
        label: `Exchanged $${cash.toFixed(2)} Cash → ${goldGained} Gold`,
        createdAt: nowIso(),
      },
      ...state.transactions,
    ].slice(0, 120),
  };
  return { ok: true, goldGained, state: saveMiAmorState(nextState) };
}

export function purchaseCatalogItem(state, itemId, currencyPreference = 'auto') {
  const catalog = getMiAmorCatalog(state);
  const item = catalog.all.find((entry) => entry.id === itemId);
  if (!item) return { ok: false, reason: 'not_found', state };

  if (item.kind === 'avatar' && state.inventory.avatarSlotsTotal >= MI_AMOR_CURRENCY.MAX_AVATAR_SLOTS) {
    return { ok: false, reason: 'max_slots_reached', state };
  }

  if (item.kind !== 'gift' && item.kind !== 'avatar' && state.inventory.ownedItemIds.includes(item.id)) {
    return { ok: false, reason: 'already_owned', state };
  }

  const canPayGold = item.goldPrice > 0 || item.availability === 'free';
  const canPayCash = item.cashPrice > 0;

  let chosenCurrency = null;
  if (currencyPreference === 'gold' && canPayGold) chosenCurrency = 'gold';
  else if (currencyPreference === 'cash' && canPayCash) chosenCurrency = 'cash';
  else if (currencyPreference === 'auto') {
    chosenCurrency = canPayGold ? 'gold' : canPayCash ? 'cash' : 'gold';
  }

  if (!chosenCurrency) {
    return { ok: false, reason: 'currency_not_accepted', state };
  }

  let nextGold = state.wallet.gold;
  let nextCash = state.wallet.cash;
  let nextCashSpent = state.wallet.lifetimeCashSpent;
  let txAmount = 0;

  if (chosenCurrency === 'gold') {
    const cost = Math.max(0, Math.round(Number(item.goldPrice) || 0));
    if (nextGold < cost) return { ok: false, reason: 'insufficient_gold', state };
    nextGold -= cost;
    txAmount = -cost;
  } else {
    const cost = roundCash(Math.max(0, Number(item.cashPrice) || 0));
    if (nextCash < cost) return { ok: false, reason: 'insufficient_cash', state };
    nextCash = roundCash(nextCash - cost);
    nextCashSpent = roundCash(nextCashSpent + cost);
    txAmount = -cost;
  }

  const nextOwned =
    item.kind === 'gift' || item.kind === 'avatar'
      ? state.inventory.ownedItemIds
      : [...new Set([...state.inventory.ownedItemIds, item.id])];

  const nextGiftQty =
    item.kind === 'gift'
      ? {
          ...state.inventory.giftQuantities,
          [item.id]: (state.inventory.giftQuantities[item.id] || 0) + 1,
        }
      : state.inventory.giftQuantities;

  const nextSlots =
    item.kind === 'avatar'
      ? Math.min(MI_AMOR_CURRENCY.MAX_AVATAR_SLOTS, state.inventory.avatarSlotsTotal + 1)
      : state.inventory.avatarSlotsTotal;

  const nextState = {
    ...state,
    wallet: {
      ...state.wallet,
      gold: nextGold,
      cash: nextCash,
      lifetimeCashSpent: nextCashSpent,
    },
    inventory: {
      ...state.inventory,
      ownedItemIds: nextOwned,
      giftQuantities: nextGiftQty,
      avatarSlotsTotal: nextSlots,
    },
    transactions: [
      {
        id: makeTxId('buy'),
        type: 'purchase',
        currency: chosenCurrency,
        amount: txAmount,
        itemId: item.id,
        label: `Purchased ${item.name}`,
        createdAt: nowIso(),
      },
      ...state.transactions,
    ].slice(0, 120),
  };

  return { ok: true, currency: chosenCurrency, item, state: saveMiAmorState(nextState) };
}

export function sendGiftFromInventory(state, giftId, { toName = 'Partner', fromName = 'You', note = '' } = {}) {
  const catalog = getMiAmorCatalog(state);
  const gift = catalog.gifts.find((g) => g.id === giftId);
  if (!gift) return { ok: false, reason: 'gift_not_found', state };

  let currentState = state;
  let qty = currentState.inventory.giftQuantities[giftId] || 0;
  if (qty <= 0) {
    const autoBuy = purchaseCatalogItem(currentState, giftId, 'auto');
    if (!autoBuy.ok) return { ok: false, reason: autoBuy.reason, state };
    currentState = autoBuy.state;
    qty = currentState.inventory.giftQuantities[giftId] || 0;
  }

  const keepsakeEntry = {
    id: makeTxId('ks'),
    giftId: gift.id,
    giftName: gift.name,
    emoji: gift.emoji,
    vfx: gift.vfx || 'hearts',
    fromName,
    toName,
    note: String(note || '').slice(0, 220),
    createdAt: nowIso(),
  };

  const nextState = {
    ...currentState,
    inventory: {
      ...currentState.inventory,
      giftQuantities: {
        ...currentState.inventory.giftQuantities,
        [giftId]: Math.max(0, qty - 1),
      },
    },
    keepsakes: {
      ...currentState.keepsakes,
      sentGifts: [keepsakeEntry, ...currentState.keepsakes.sentGifts].slice(0, 100),
    },
  };

  return { ok: true, gift, keepsake: keepsakeEntry, state: saveMiAmorState(nextState) };
}

export function recordReceivedGift(state, giftId, { fromName = 'Partner', toName = 'You', note = '' } = {}) {
  const catalog = getMiAmorCatalog(state);
  const gift = catalog.gifts.find((g) => g.id === giftId) || catalog.gifts[0];
  const entry = {
    id: makeTxId('ksr'),
    giftId: gift.id,
    giftName: gift.name,
    emoji: gift.emoji,
    vfx: gift.vfx || 'hearts',
    fromName,
    toName,
    note: String(note || '').slice(0, 220),
    createdAt: nowIso(),
  };
  const nextState = {
    ...state,
    keepsakes: {
      ...state.keepsakes,
      receivedGifts: [entry, ...state.keepsakes.receivedGifts].slice(0, 100),
    },
  };
  return { ok: true, keepsake: entry, state: saveMiAmorState(nextState) };
}

export function saveCustomAvatarToSlot(state, avatarProfile) {
  if (!avatarProfile || !avatarProfile.id) return { ok: false, reason: 'invalid_profile', state };
  const existingIdx = state.inventory.customAvatars.findIndex((a) => a.id === avatarProfile.id);
  if (existingIdx < 0 && state.inventory.customAvatars.length >= state.inventory.avatarSlotsTotal) {
    return { ok: false, reason: 'no_free_slots', state };
  }
  const nextAvatars =
    existingIdx >= 0
      ? state.inventory.customAvatars.map((a, i) => (i === existingIdx ? { ...a, ...avatarProfile } : a))
      : [avatarProfile, ...state.inventory.customAvatars];
  const nextState = {
    ...state,
    inventory: {
      ...state.inventory,
      customAvatars: nextAvatars,
    },
  };
  return { ok: true, avatar: avatarProfile, state: saveMiAmorState(nextState) };
}

export function adminUpsertCatalogItem(state, rawItem) {
  if (!rawItem || !String(rawItem.name || '').trim()) {
    return { ok: false, reason: 'name_required', state };
  }
  const kind = ['expression', 'gesture', 'gift', 'avatar'].includes(rawItem.kind)
    ? rawItem.kind
    : 'gift';
  const id = String(rawItem.id || `custom_${kind}_${Date.now()}`).trim();
  const normalized = {
    id,
    assetId: rawItem.assetId || id,
    kind,
    name: String(rawItem.name).trim().slice(0, 80),
    emoji: String(rawItem.emoji || '🎁').slice(0, 8),
    category: String(rawItem.category || 'custom').slice(0, 40),
    rarity: ['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(rawItem.rarity)
      ? rawItem.rarity
      : 'rare',
    vfx: String(rawItem.vfx || 'hearts'),
    tier: rawItem.availability === 'free' ? 'standard' : 'premium',
    goldPrice: Math.max(0, Math.round(Number(rawItem.goldPrice) || 0)),
    cashPrice: roundCash(Math.max(0, Number(rawItem.cashPrice) || 0)),
    availability: ['free', 'premium', 'lifetime'].includes(rawItem.availability)
      ? rawItem.availability
      : 'premium',
    description: String(rawItem.description || '').slice(0, 220),
    mediaUrl: String(rawItem.mediaUrl || '').slice(0, 200000),
  };

  const catalog = getMiAmorCatalog(state);
  const existsInBuiltIn = catalog.all.some((i) => i.id === id && !i.isCustom);
  const nextDeleted = state.adminOverrides.deletedIds.filter((d) => d !== id);

  let nextEdits = { ...state.adminOverrides.edits };
  let nextCustom = [...state.adminOverrides.customItems];

  if (existsInBuiltIn) {
    nextEdits[id] = normalized;
  } else {
    const idx = nextCustom.findIndex((c) => c.id === id);
    if (idx >= 0) nextCustom[idx] = normalized;
    else nextCustom.unshift(normalized);
  }

  const nextState = {
    ...state,
    adminOverrides: {
      edits: nextEdits,
      customItems: nextCustom,
      deletedIds: nextDeleted,
    },
  };
  return { ok: true, item: normalized, state: saveMiAmorState(nextState) };
}

export function adminDeleteCatalogItem(state, itemId) {
  const id = String(itemId || '').trim();
  if (!id) return { ok: false, reason: 'id_required', state };
  const nextCustom = state.adminOverrides.customItems.filter((c) => c.id !== id);
  const nextDeleted = [...new Set([...state.adminOverrides.deletedIds, id])];
  const nextEdits = { ...state.adminOverrides.edits };
  delete nextEdits[id];
  const nextState = {
    ...state,
    adminOverrides: {
      edits: nextEdits,
      customItems: nextCustom,
      deletedIds: nextDeleted,
    },
  };
  return { ok: true, state: saveMiAmorState(nextState) };
}
