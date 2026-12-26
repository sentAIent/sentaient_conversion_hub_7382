/**
 * Mi Amor Catalog — Expressions (30), Gestures (24), Collectible Animated Gifts (50),
 * Avatar Slots & Virtual Cash Top-Up Packs.
 *
 * Dual currency economy:
 * - Virtual Gold (common): earned via daily rewards, check-ins, quizzes, love notes (1 Gold ≈ $0.01)
 * - Virtual Cash (premium): purchased via Stripe Checkout / native in-app billing (1 Cash ≈ $1.00)
 */

import { MI_AMOR_EXPRESSIONS, MI_AMOR_GESTURES } from './mayaAvatarControls.js';

export { MI_AMOR_EXPRESSIONS, MI_AMOR_GESTURES };

export const MI_AMOR_CURRENCY = {
  GOLD_TO_USD_ESTIMATE: 0.01,
  CASH_TO_USD: 1.0,
  CASH_TO_GOLD_RATE: 120,
  STARTING_GOLD: 500,
  STARTING_CASH: 0,
  STARTING_AVATAR_SLOTS: 2,
  MAX_AVATAR_SLOTS: 12,
  NEW_AVATAR_SLOT_CASH_PRICE: 3.99,
  DAILY_LOGIN_BASE_GOLD: 50,
  DAILY_STREAK_BONUS_GOLD: 15,
  DAILY_STREAK_CAP_BONUS: 150,
  COUPLE_CHECKIN_GOLD: 50,
  COUPLE_QUIZ_GOLD: 40,
  LOVE_NOTE_GOLD: 25,
  SUPER_SPARK_GOLD_COST: 50,
};

export const MI_AMOR_GIFT_VFX_TYPES = [
  'roses',
  'hearts',
  'fireworks',
  'sparkles',
  'champagne',
  'lanterns',
  'confetti',
  'diamond',
];

export const MI_AMOR_GIFTS = [
  // 25 Basic / Common & Uncommon Gifts (Gold: 50–150)
  { id: 'gift_single_rose', name: 'Single Red Rose', emoji: '🌹', category: 'floral', rarity: 'common', vfx: 'roses', tier: 'standard', goldPrice: 50, cashPrice: 0, availability: 'free', description: 'A timeless crimson rose with falling petals.' },
  { id: 'gift_pink_tulip', name: 'Pink Tulip', emoji: '🌷', category: 'floral', rarity: 'common', vfx: 'roses', tier: 'standard', goldPrice: 50, cashPrice: 0, availability: 'free', description: 'Soft spring bloom for a sweet opening note.' },
  { id: 'gift_daisy_charm', name: 'Sunny Daisy', emoji: '🌼', category: 'floral', rarity: 'common', vfx: 'sparkles', tier: 'standard', goldPrice: 50, cashPrice: 0, availability: 'free', description: 'Bright cheerful gesture to spark a smile.' },
  { id: 'gift_mini_heart', name: 'Warm Heart', emoji: '❤️', category: 'romance', rarity: 'common', vfx: 'hearts', tier: 'standard', goldPrice: 50, cashPrice: 0, availability: 'free', description: 'Floating ruby hearts across the date room.' },
  { id: 'gift_pink_heart', name: 'Blush Heart', emoji: '💗', category: 'romance', rarity: 'common', vfx: 'hearts', tier: 'standard', goldPrice: 50, cashPrice: 0, availability: 'free', description: 'Pulsing blush heart glow for instant warmth.' },
  { id: 'gift_morning_coffee', name: 'Morning Latte', emoji: '☕', category: 'cozy', rarity: 'common', vfx: 'sparkles', tier: 'standard', goldPrice: 50, cashPrice: 0, availability: 'free', description: 'Send a cozy virtual coffee date invite.' },
  { id: 'gift_croissant', name: 'Paris Croissant', emoji: '🥐', category: 'cozy', rarity: 'common', vfx: 'sparkles', tier: 'standard', goldPrice: 60, cashPrice: 0, availability: 'free', description: 'A buttery bakery treat for slow Sunday mornings.' },
  { id: 'gift_strawberry', name: 'Sweet Berry', emoji: '🍓', category: 'cozy', rarity: 'common', vfx: 'hearts', tier: 'standard', goldPrice: 60, cashPrice: 0, availability: 'free', description: 'Fresh ripe strawberry for playful sweetness.' },
  { id: 'gift_chocolate_bar', name: 'Dark Chocolate', emoji: '🍫', category: 'cozy', rarity: 'common', vfx: 'sparkles', tier: 'standard', goldPrice: 65, cashPrice: 0, availability: 'free', description: 'Artisan cocoa square wrapped in gold foil.' },
  { id: 'gift_cupcake', name: 'Velvet Cupcake', emoji: '🧁', category: 'celebration', rarity: 'common', vfx: 'confetti', tier: 'standard', goldPrice: 70, cashPrice: 0, availability: 'free', description: 'Celebration bite with sparkling confetti.' },
  { id: 'gift_love_letter', name: 'Sealed Love Note', emoji: '💌', category: 'romance', rarity: 'uncommon', vfx: 'hearts', tier: 'standard', goldPrice: 75, cashPrice: 0, availability: 'free', description: 'Wax-sealed envelope floating softly across screen.' },
  { id: 'gift_teddy_bear', name: 'Plush Teddy', emoji: '🧸', category: 'cozy', rarity: 'uncommon', vfx: 'hearts', tier: 'standard', goldPrice: 80, cashPrice: 0, availability: 'free', description: 'Huggable keepsake for your partner shelf.' },
  { id: 'gift_sunflower', name: 'Golden Sunflower', emoji: '🌻', category: 'floral', rarity: 'uncommon', vfx: 'sparkles', tier: 'standard', goldPrice: 80, cashPrice: 0, availability: 'free', description: 'Radiant sunflower bringing bright energy.' },
  { id: 'gift_bubble_tea', name: 'Boba Date', emoji: '🧋', category: 'cozy', rarity: 'uncommon', vfx: 'champagne', tier: 'standard', goldPrice: 85, cashPrice: 0, availability: 'free', description: 'Playful evening boba run in 3D.' },
  { id: 'gift_hibiscus', name: 'Island Hibiscus', emoji: '🌺', category: 'floral', rarity: 'uncommon', vfx: 'roses', tier: 'standard', goldPrice: 85, cashPrice: 0, availability: 'free', description: 'Tropical bloom evoking beach sunset walks.' },
  { id: 'gift_cherry_blossom', name: 'Sakura Branch', emoji: '🌸', category: 'floral', rarity: 'uncommon', vfx: 'roses', tier: 'standard', goldPrice: 90, cashPrice: 0, availability: 'free', description: 'Drifting blush petals straight from Kyoto.' },
  { id: 'gift_macarons', name: 'Rose Macarons', emoji: '🍬', category: 'cozy', rarity: 'uncommon', vfx: 'confetti', tier: 'standard', goldPrice: 95, cashPrice: 0, availability: 'free', description: 'Pastel box of sweet Parisian macarons.' },
  { id: 'gift_ice_cream', name: 'Gelato Cone', emoji: '🍦', category: 'cozy', rarity: 'uncommon', vfx: 'sparkles', tier: 'standard', goldPrice: 95, cashPrice: 0, availability: 'free', description: 'Classic late-night gelato walk companion.' },
  { id: 'gift_star_balloon', name: 'Heart Balloon', emoji: '🎈', category: 'celebration', rarity: 'uncommon', vfx: 'hearts', tier: 'standard', goldPrice: 100, cashPrice: 0, availability: 'free', description: 'Buoyant crimson balloon brightening the room.' },
  { id: 'gift_candle', name: 'Scented Candle', emoji: '🕯️', category: 'cozy', rarity: 'uncommon', vfx: 'lanterns', tier: 'standard', goldPrice: 100, cashPrice: 0, availability: 'free', description: 'Warm amber candlelight for deep talks.' },
  { id: 'gift_vinyl', name: 'Slow Jam Vinyl', emoji: '🎵', category: 'romance', rarity: 'uncommon', vfx: 'sparkles', tier: 'standard', goldPrice: 110, cashPrice: 0, availability: 'free', description: 'Spin a golden evening soundtrack together.' },
  { id: 'gift_pizza_night', name: 'Late Pizza Night', emoji: '🍕', category: 'cozy', rarity: 'uncommon', vfx: 'confetti', tier: 'standard', goldPrice: 115, cashPrice: 0, availability: 'free', description: 'Cozy slice for spontaneous Friday nights in.' },
  { id: 'gift_movie_ticket', name: 'Cinema Pass', emoji: '🎟️', category: 'date', rarity: 'uncommon', vfx: 'confetti', tier: 'standard', goldPrice: 120, cashPrice: 0, availability: 'free', description: 'Front-row invite to a movie marathon date.' },
  { id: 'gift_picnic', name: 'Sunset Picnic', emoji: '🧺', category: 'date', rarity: 'uncommon', vfx: 'roses', tier: 'standard', goldPrice: 135, cashPrice: 0, availability: 'free', description: 'Blanket, berries, and golden-hour skies.' },
  { id: 'gift_sparkler', name: 'Golden Sparkler', emoji: '✨', category: 'celebration', rarity: 'uncommon', vfx: 'sparkles', tier: 'standard', goldPrice: 150, cashPrice: 0, availability: 'free', description: 'Shower the room in shimmering gold sparks.' },

  // 25 Premium / Rare, Epic & Legendary Gifts (Cash: $0.99–$2.99)
  { id: 'gift_rose_bouquet', name: 'Dozen Roses', emoji: '💐', category: 'floral', rarity: 'rare', vfx: 'roses', tier: 'premium', goldPrice: 0, cashPrice: 0.99, availability: 'premium', description: 'Cascading bouquet of velvet roses and petals.' },
  { id: 'gift_champagne_glass', name: 'Rose Champagne', emoji: '🥂', category: 'celebration', rarity: 'rare', vfx: 'champagne', tier: 'premium', goldPrice: 0, cashPrice: 0.99, availability: 'premium', description: 'Effervescent toast with rising golden bubbles.' },
  { id: 'gift_chocolate_box', name: 'Velvet Truffle Box', emoji: '🎁', category: 'romance', rarity: 'rare', vfx: 'sparkles', tier: 'premium', goldPrice: 0, cashPrice: 0.99, availability: 'premium', description: 'Silk-ribboned gift box bursting with sparkle.' },
  { id: 'gift_floating_lantern', name: 'Sky Lantern', emoji: '🏮', category: 'date', rarity: 'rare', vfx: 'lanterns', tier: 'premium', goldPrice: 0, cashPrice: 0.99, availability: 'premium', description: 'Glowing wish lantern rising into the night sky.' },
  { id: 'gift_kiss_mark', name: 'Midnight Kiss', emoji: '💋', category: 'romance', rarity: 'rare', vfx: 'hearts', tier: 'premium', goldPrice: 0, cashPrice: 0.99, availability: 'premium', description: 'Fluttering scarlet kisses across the stage.' },
  { id: 'gift_sparkling_hearts', name: 'Triple Heart Aura', emoji: '💖', category: 'romance', rarity: 'rare', vfx: 'hearts', tier: 'premium', goldPrice: 0, cashPrice: 1.29, availability: 'premium', description: 'Luminous heart cascade wrapping both avatars.' },
  { id: 'gift_violin_serenade', name: 'Violin Serenade', emoji: '🎻', category: 'romance', rarity: 'rare', vfx: 'sparkles', tier: 'premium', goldPrice: 0, cashPrice: 1.29, availability: 'premium', description: 'Enchanting golden shimmer inspired by live strings.' },
  { id: 'gift_polaroid', name: 'Memory Polaroid', emoji: '📸', category: 'date', rarity: 'rare', vfx: 'confetti', tier: 'premium', goldPrice: 0, cashPrice: 1.29, availability: 'premium', description: 'Freeze a favorite room moment in keepsake glory.' },
  { id: 'gift_cupid_arrow', name: 'Cupid Arrow', emoji: '💘', category: 'romance', rarity: 'rare', vfx: 'hearts', tier: 'premium', goldPrice: 0, cashPrice: 1.49, availability: 'premium', description: 'Classic golden arrow lighting up a match.' },
  { id: 'gift_cocktail', name: 'Rooftop Sunset Drink', emoji: '🍸', category: 'date', rarity: 'rare', vfx: 'champagne', tier: 'premium', goldPrice: 0, cashPrice: 1.49, availability: 'premium', description: 'Chilled martini toast overlooking the skyline.' },
  { id: 'gift_silk_scarf', name: 'Cashmere Ribbon', emoji: '🎀', category: 'luxury', rarity: 'rare', vfx: 'roses', tier: 'premium', goldPrice: 0, cashPrice: 1.49, availability: 'premium', description: 'Boutique-wrapped gesture of quiet luxury.' },
  { id: 'gift_butterfly_swarm', name: 'Butterfly Flurry', emoji: '🦋', category: 'romance', rarity: 'epic', vfx: 'sparkles', tier: 'premium', goldPrice: 0, cashPrice: 1.99, availability: 'premium', description: 'Shimmering butterflies swirling around the scene.' },
  { id: 'gift_fireworks_gold', name: 'Gold Fireworks', emoji: '🎆', category: 'celebration', rarity: 'epic', vfx: 'fireworks', tier: 'premium', goldPrice: 0, cashPrice: 1.99, availability: 'premium', description: 'Dazzling aerial bursts filling the 3D stage.' },
  { id: 'gift_sparkler_burst', name: 'Midnight Finale', emoji: '🎇', category: 'celebration', rarity: 'epic', vfx: 'fireworks', tier: 'premium', goldPrice: 0, cashPrice: 1.99, availability: 'premium', description: 'Layered starlight fireworks for big milestones.' },
  { id: 'gift_champagne_bottle', name: 'Vintage Magnum', emoji: '🍾', category: 'celebration', rarity: 'epic', vfx: 'champagne', tier: 'premium', goldPrice: 0, cashPrice: 1.99, availability: 'premium', description: 'Pop the cork with overflowing golden bubbles.' },
  { id: 'gift_pearl_necklace', name: 'Pearl Strand', emoji: '📿', category: 'luxury', rarity: 'epic', vfx: 'diamond', tier: 'premium', goldPrice: 0, cashPrice: 1.99, availability: 'premium', description: 'Lustrous heirloom pearls with radiant glow.' },
  { id: 'gift_paris_flight', name: 'Weekend in Paris', emoji: '🗼', category: 'date', rarity: 'epic', vfx: 'lanterns', tier: 'premium', goldPrice: 0, cashPrice: 1.99, availability: 'premium', description: 'City-of-Lights lanterns twinkling over the room.' },
  { id: 'gift_crescent_moon', name: 'Moonlit Promise', emoji: '🌙', category: 'romance', rarity: 'epic', vfx: 'lanterns', tier: 'premium', goldPrice: 0, cashPrice: 1.99, availability: 'premium', description: 'Dreamy crescent glow for late-night check-ins.' },
  { id: 'gift_confetti_cannon', name: 'Gala Confetti', emoji: '🎉', category: 'celebration', rarity: 'epic', vfx: 'confetti', tier: 'premium', goldPrice: 0, cashPrice: 2.29, availability: 'premium', description: 'Full-screen gala confetti celebrating your bond.' },
  { id: 'gift_diamond_earrings', name: 'Starlight Drops', emoji: '✨', category: 'luxury', rarity: 'epic', vfx: 'diamond', tier: 'premium', goldPrice: 0, cashPrice: 2.49, availability: 'premium', description: 'Prismatic diamond light dancing across the frame.' },
  { id: 'gift_royal_crown', name: 'Devotion Crown', emoji: '👑', category: 'luxury', rarity: 'legendary', vfx: 'diamond', tier: 'premium', goldPrice: 0, cashPrice: 2.49, availability: 'premium', description: 'Golden crown reserved for your #1 person.' },
  { id: 'gift_yacht_sunset', name: 'Private Sunset Sail', emoji: '⛵', category: 'date', rarity: 'legendary', vfx: 'champagne', tier: 'premium', goldPrice: 0, cashPrice: 2.99, availability: 'premium', description: 'Golden horizon sparkle & champagne sea breeze.' },
  { id: 'gift_aurora_dome', name: 'Northern Lights', emoji: '🌌', category: 'date', rarity: 'legendary', vfx: 'sparkles', tier: 'premium', goldPrice: 0, cashPrice: 2.99, availability: 'premium', description: 'Luminous aurora veil sweeping across the sky.' },
  { id: 'gift_eternal_ring', name: 'Promise Ring', emoji: '💍', category: 'luxury', rarity: 'legendary', vfx: 'diamond', tier: 'premium', goldPrice: 0, cashPrice: 2.99, availability: 'lifetime', description: 'Radiant solitaire halo for unforgettable moments.' },
  { id: 'gift_diamond_galaxy', name: 'Diamond Fireworks', emoji: '💎', category: 'luxury', rarity: 'legendary', vfx: 'fireworks', tier: 'premium', goldPrice: 0, cashPrice: 2.99, availability: 'lifetime', description: 'Our grandest finale: diamond bursts & rose rain.' },
];

export const MI_AMOR_CASH_PACKS = [
  {
    id: 'mi_amor_cash_2',
    name: 'Spark Starter',
    cashAmount: 2,
    bonusGold: 50,
    priceUsd: 1.99,
    stripeProductId: 'mi_amor_cash_2',
    badge: 'Starter',
  },
  {
    id: 'mi_amor_cash_5',
    name: 'Date Night Pack',
    cashAmount: 5,
    bonusGold: 150,
    priceUsd: 4.99,
    stripeProductId: 'mi_amor_cash_5',
    badge: 'Popular',
  },
  {
    id: 'mi_amor_cash_10',
    name: 'Grand Romance',
    cashAmount: 10,
    bonusGold: 400,
    priceUsd: 9.99,
    stripeProductId: 'mi_amor_cash_10',
    badge: 'Best Value',
  },
  {
    id: 'mi_amor_cash_25',
    name: 'Forever Collection',
    cashAmount: 25,
    bonusGold: 1200,
    priceUsd: 24.99,
    stripeProductId: 'mi_amor_cash_25',
    badge: 'VIP',
  },
];

export function buildUnifiedMiAmorCatalog(adminOverrides = {}) {
  const customItems = Array.isArray(adminOverrides.customItems) ? adminOverrides.customItems : [];
  const edits = adminOverrides.edits && typeof adminOverrides.edits === 'object' ? adminOverrides.edits : {};
  const deletedIds = new Set(Array.isArray(adminOverrides.deletedIds) ? adminOverrides.deletedIds : []);

  const applyEdit = (item) => {
    const patch = edits[item.id];
    return patch ? { ...item, ...patch, id: item.id, kind: item.kind } : item;
  };

  const expressionItems = MI_AMOR_EXPRESSIONS.map((e) =>
    applyEdit({
      id: `expr_${e.id}`,
      assetId: e.id,
      kind: 'expression',
      name: e.label,
      emoji: e.emoji,
      tier: e.tier,
      goldPrice: e.goldPrice,
      cashPrice: e.cashPrice,
      availability: e.tier === 'premium' ? 'premium' : 'free',
      description: e.tier === 'premium' ? 'Premium expressive morph recipe.' : 'Standard expressive facial preset.',
      mediaUrl: '',
    })
  ).filter((item) => !deletedIds.has(item.id));

  const gestureItems = MI_AMOR_GESTURES.map((g) =>
    applyEdit({
      id: `gesture_${g.id}`,
      assetId: g.id,
      kind: 'gesture',
      name: g.label,
      emoji: g.icon,
      tier: g.tier,
      goldPrice: g.goldPrice,
      cashPrice: g.cashPrice,
      availability: g.tier === 'premium' ? 'premium' : 'free',
      description: g.description,
      mediaUrl: '',
    })
  ).filter((item) => !deletedIds.has(item.id));

  const giftItems = MI_AMOR_GIFTS.map((g) =>
    applyEdit({
      ...g,
      assetId: g.id,
      kind: 'gift',
      mediaUrl: '',
    })
  ).filter((item) => !deletedIds.has(item.id));

  const slotItem = applyEdit({
    id: 'slot_extra_avatar',
    assetId: 'extra_avatar_slot',
    kind: 'avatar',
    name: 'New Avatar Slot',
    emoji: '👤',
    tier: 'premium',
    goldPrice: 0,
    cashPrice: MI_AMOR_CURRENCY.NEW_AVATAR_SLOT_CASH_PRICE,
    availability: 'premium',
    description: 'Unlock an extra custom likeness slot for your Mi Amor roster.',
    mediaUrl: '',
  });

  const normalizedCustom = customItems
    .filter((item) => item && item.id && !deletedIds.has(item.id))
    .map((item) => applyEdit({ ...item, isCustom: true }));

  const all = [
    ...expressionItems,
    ...gestureItems,
    ...giftItems,
    ...(deletedIds.has(slotItem.id) ? [] : [slotItem]),
    ...normalizedCustom,
  ];

  return {
    expressions: all.filter((i) => i.kind === 'expression'),
    gestures: all.filter((i) => i.kind === 'gesture'),
    gifts: all.filter((i) => i.kind === 'gift'),
    avatars: all.filter((i) => i.kind === 'avatar'),
    all,
    cashPacks: MI_AMOR_CASH_PACKS,
  };
}
