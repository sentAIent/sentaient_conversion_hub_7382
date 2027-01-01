// Drip & Quiver Shop Catalog + Immutable State Manager (Node-safe localStorage persistence)
// Spend Shred + Anarchy points on longline baggy kits, iridium goggles, pro decks & snowbike liveries.

export const SHOP_ITEMS = {
  kits: [
    { id: 'BONE_OG', name: 'Bone / Obsidian OG', price: 0, jacket: 0xede9df, accent: 0x111827, trim: 0x38bdf8, pants: 0x18181b, helmet: 0x0f172a, swatch: '#ede9df' },
    { id: 'STEALTH_BLACKOUT', name: 'Stealth Blackout', price: 500, jacket: 0x18181b, accent: 0x3f3f46, trim: 0x22d3ee, pants: 0x09090b, helmet: 0x09090b, swatch: '#18181b' },
    { id: 'ARCTIC_TECH', name: 'Arctic Tech / Glacier', price: 750, jacket: 0xe2e8f0, accent: 0x0f172a, trim: 0x06b6d4, pants: 0x1e293b, helmet: 0xf8fafc, swatch: '#06b6d4' },
    { id: 'CHUGACH_SAGE', name: 'Chugach Sage / Bone', price: 900, jacket: 0x5f6f52, accent: 0xf1ece1, trim: 0xf59e0b, pants: 0x1c1917, helmet: 0x1f2937, swatch: '#5f6f52' },
    { id: 'CRIMSON_PRO', name: 'Natural Selection Rust', price: 1400, jacket: 0x991b1b, accent: 0xf8fafc, trim: 0xfbbf24, pants: 0x111827, helmet: 0x0f172a, swatch: '#991b1b' },
    { id: 'CYBER_CARBON', name: 'Cyber Carbon / Volt', price: 1800, jacket: 0x111827, accent: 0x1f2937, trim: 0xa3e635, pants: 0x09090b, helmet: 0x111827, swatch: '#a3e635' },
    { id: 'GOLD_LEGEND', name: 'Gold Legend 24K', price: 2500, jacket: 0xb45309, accent: 0x111827, trim: 0xfef08a, pants: 0x09090b, helmet: 0xfacc15, swatch: '#f59e0b' },
  ],
  goggles: [
    { id: 'FIRE_GOLD', name: 'Fire Gold Iridium', price: 0, color: 0xf59e0b, swatch: '#f59e0b' },
    { id: 'GLACIER_CYAN', name: 'Glacier Cyan Chrome', price: 300, color: 0x38bdf8, swatch: '#38bdf8' },
    { id: 'PHANTOM_CHROME', name: 'Phantom Silver Mirror', price: 600, color: 0xe2e8f0, swatch: '#e2e8f0' },
    { id: 'INFRARED_ROSE', name: 'Infrared Rose', price: 900, color: 0xf43f5e, swatch: '#f43f5e' },
  ],
  decks: [
    { id: 'ORCA_CARBON', name: 'Orca Carbon', price: 0, swatch: '#38bdf8' },
    { id: 'ALASKA_GOLD', name: 'Alaska Gold', price: 400, swatch: '#f59e0b' },
    { id: 'TIMBER_CRIMSON', name: 'Timber Crimson', price: 700, swatch: '#ef4444' },
    { id: 'AURORA_PRISM', name: 'Aurora Prism', price: 1500, swatch: '#a855f7' },
  ],
  bikes: [
    { id: 'GLACIER_CYAN', name: 'Glacier Cyan 450', price: 0, color: 0x38bdf8, swatch: '#38bdf8' },
    { id: 'FACTORY_ORANGE', name: 'Factory Orange', price: 600, color: 0xf97316, swatch: '#f97316' },
    { id: 'EXTREME_STEALTH', name: 'Extreme Stealth', price: 1200, color: 0x1d4ed8, swatch: '#1d4ed8' },
    { id: 'GOLD_EDITION', name: '24K Apex Edition', price: 2000, color: 0xfacc15, swatch: '#facc15' },
  ],
};

const STORAGE_KEY = 'elevate_shop_state_v1';

export function createShopState(starterBank = 1000) {
  return {
    bank: Math.max(0, Math.round(starterBank)),
    owned: {
      kits: ['BONE_OG'],
      goggles: ['FIRE_GOLD'],
      decks: ['ORCA_CARBON'],
      bikes: ['GLACIER_CYAN'],
    },
    equipped: {
      kits: 'BONE_OG',
      goggles: 'FIRE_GOLD',
      decks: 'ORCA_CARBON',
      bikes: 'GLACIER_CYAN',
    },
  };
}

export function loadShopState() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.bank === 'number' && parsed.owned && parsed.equipped) {
          return parsed;
        }
      }
    }
  } catch {}
  return createShopState(1000);
}

export function saveShopState(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {}
}

export function addBankPoints(state, delta) {
  const amt = Math.max(0, Math.round(delta || 0));
  if (amt === 0) return state;
  return { ...state, bank: (state.bank || 0) + amt };
}

export function buyOrEquipItem(state, category, itemId) {
  const list = SHOP_ITEMS[category];
  if (!Array.isArray(list)) return { state, ok: false, reason: 'UNKNOWN_CATEGORY' };
  const item = list.find((it) => it.id === itemId);
  if (!item) return { state, ok: false, reason: 'UNKNOWN_ITEM' };

  const ownedList = state.owned?.[category] || [];
  const alreadyOwned = ownedList.includes(item.id) || item.price === 0;

  if (alreadyOwned) {
    return {
      ok: true,
      action: 'EQUIPPED',
      item,
      state: {
        ...state,
        owned: {
          ...state.owned,
          [category]: ownedList.includes(item.id) ? ownedList : [...ownedList, item.id],
        },
        equipped: { ...state.equipped, [category]: item.id },
      },
    };
  }

  if ((state.bank || 0) < item.price) {
    return { state, ok: false, reason: 'INSUFFICIENT_FUNDS', item };
  }

  return {
    ok: true,
    action: 'BOUGHT',
    item,
    state: {
      ...state,
      bank: state.bank - item.price,
      owned: { ...state.owned, [category]: [...ownedList, item.id] },
      equipped: { ...state.equipped, [category]: item.id },
    },
  };
}

export function getEquippedLoadout(state) {
  return {
    kit: SHOP_ITEMS.kits.find((i) => i.id === state.equipped?.kits) || SHOP_ITEMS.kits[0],
    goggle: SHOP_ITEMS.goggles.find((i) => i.id === state.equipped?.goggles) || SHOP_ITEMS.goggles[0],
    deck: SHOP_ITEMS.decks.find((i) => i.id === state.equipped?.decks) || SHOP_ITEMS.decks[0],
    bike: SHOP_ITEMS.bikes.find((i) => i.id === state.equipped?.bikes) || SHOP_ITEMS.bikes[0],
  };
}
