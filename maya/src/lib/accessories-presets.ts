export type AccessoryCategory =
  | 'hats'
  | 'masks'
  | 'eyewear'
  | 'facial_hair'
  | 'earrings'
  | 'necklaces'
  | 'rings'
  | 'auras';

export type AccessoryItem = {
  id: string;
  label: string;
  icon: string;
  category: AccessoryCategory;
  desc: string;
};

export const ACCESSORY_CATEGORIES: { id: AccessoryCategory | 'all'; label: string; icon: string }[] = [
  { id: 'all', label: 'All Items', icon: '✨' },
  { id: 'hats', label: 'Hats & Headwear', icon: '🎩' },
  { id: 'masks', label: 'Masks & Wraps', icon: '🛡️' },
  { id: 'eyewear', label: 'Glasses & Visors', icon: '🕶️' },
  { id: 'facial_hair', label: 'Facial Hair (Men)', icon: '🧔' },
  { id: 'earrings', label: 'Earrings & Piercings', icon: '💎' },
  { id: 'necklaces', label: 'Necklaces & Chains', icon: '📿' },
  { id: 'rings', label: 'Rings & Jewelry', icon: '💍' },
  { id: 'auras', label: 'Auras & Crown', icon: '✨' },
];

export const ACCESSORY_ITEMS: AccessoryItem[] = [
  // Hats & Headwear
  { id: 'top_hat', label: 'Executive Top Hat', icon: '🎩', category: 'hats', desc: 'Victorian silk brim & crimson ribbon' },
  { id: 'fedora_hat', label: 'Classic Noir Fedora', icon: '🕵️', category: 'hats', desc: 'Pinched crown felt hat with band' },
  { id: 'beanie_hat', label: 'Slouch Knit Beanie', icon: '🧢', category: 'hats', desc: 'Urban ribbed knit slouch cap' },
  { id: 'baseball_cap', label: 'Street Snapback Cap', icon: '🧢', category: 'hats', desc: 'Forward visor bill & cyan patch' },
  { id: 'beret_hat', label: 'Military Beret', icon: '🎖️', category: 'hats', desc: 'Tilted wool disc with leather trim' },
  { id: 'cowboy_hat', label: 'Outlaw Stetson Hat', icon: '🤠', category: 'hats', desc: 'Curved side brims & leather buckle' },
  { id: 'royal_crown', label: 'Sovereign Gold Crown', icon: '👑', category: 'hats', desc: 'Imperial points & glowing ruby gems' },
  { id: 'tiara', label: 'Starlight Tiara', icon: '👸', category: 'hats', desc: 'Arched silver band with crystal gems' },
  { id: 'wizard_hat', label: 'Arcane Wizard Cone', icon: '🧙', category: 'hats', desc: 'Pointed cone hat with mystic runes' },

  // Masks & Face Coverings
  { id: 'oni_mask', label: 'Samurai Armored Mask', icon: '🛡️', category: 'masks', desc: 'Carbon fiber jaw guard & red tactical LEDs' },
  { id: 'stealth_mask', label: 'Tactical Stealth Mask', icon: '🥷', category: 'masks', desc: 'Matte neoprene ergonomic face wrap' },
  { id: 'gas_mask', label: 'Dual-Filter Gas Mask', icon: '☣️', category: 'masks', desc: 'Twin side canisters & intake valve' },
  { id: 'masquerade_mask', label: 'Phantom Masquerade', icon: '🎭', category: 'masks', desc: 'Venetian filigree with gold trim' },
  { id: 'cyber_respirator', label: 'Techwear Respirator', icon: '🤖', category: 'masks', desc: 'Angled sci-fi breath core & blue LEDs' },
  { id: 'ninja_veil', label: 'Shinobi Shadow Veil', icon: '🧣', category: 'masks', desc: 'Dark cloth cowl draped over mouth' },

  // Glasses, Visors & Goggles
  { id: 'glasses', label: 'Titanium Wire Specs', icon: '👓', category: 'eyewear', desc: 'Classic thin round spectacles' },
  { id: 'cyber_visor', label: 'Cyberpunk HUD Visor', icon: '🥽', category: 'eyewear', desc: 'Neon cyan optic scanning shield' },
  { id: 'steampunk_goggles', label: 'Brass Steampunk Goggles', icon: '⚙️', category: 'eyewear', desc: 'Dual brass oculars & emerald lenses' },
  { id: 'aviator_shades', label: 'Gold Aviator Shades', icon: '🕶️', category: 'eyewear', desc: 'Teardrop dark mirror polarized lenses' },
  { id: 'matrix_sunglasses', label: 'Obsidian Micro-Shades', icon: '🕶️', category: 'eyewear', desc: 'Ultra-narrow rimless black shades' },
  { id: 'retro_round_shades', label: 'Bohemian Round Shades', icon: '🟡', category: 'eyewear', desc: 'Circular amber tinted wire sunglasses' },
  { id: 'vr_headset', label: 'Neural VR Headset', icon: '🥽', category: 'eyewear', desc: 'Spatial compute visor & camera nodes' },
  { id: 'monocle', label: 'Aristocrat Monocle', icon: '🧐', category: 'eyewear', desc: 'Right eye golden rim & draped chain' },

  // Facial Hair (Men Avatars)
  { id: 'facial_stubble', label: 'Heavy Designer Stubble', icon: '🧔', category: 'facial_hair', desc: 'Contoured shadow stubble along jaw' },
  { id: 'facial_full_beard', label: 'Executive Full Beard', icon: '🧔‍♂️', category: 'facial_hair', desc: 'Volumetric sculpted 3D groomed beard' },
  { id: 'facial_goatee', label: 'Van Dyke Goatee', icon: '🧔', category: 'facial_hair', desc: 'Sculpted chin tuft & trimmed mustache' },
  { id: 'facial_mustache', label: 'Handlebar Mustache', icon: '👨', category: 'facial_hair', desc: 'Gentleman curling upward mustache' },
  { id: 'facial_chinstrap', label: 'Sharp Chinstrap', icon: '🧔', category: 'facial_hair', desc: 'Clean geometric lower jawline beard' },

  // Earrings & Piercings
  { id: 'silver_hoops', label: 'Sterling Silver Hoops', icon: '💍', category: 'earrings', desc: 'Polished silver circular ear hoops' },
  { id: 'gold_hoops', label: '18K Gold Huggies', icon: '✨', category: 'earrings', desc: 'Thick luxury warm golden ear hoops' },
  { id: 'diamond_studs', label: 'Solitaire Diamond Studs', icon: '💎', category: 'earrings', desc: 'Brilliant round diamond ear studs' },
  { id: 'cyber_studs', label: 'Neon Pulse Studs', icon: '💡', category: 'earrings', desc: 'Hexagonal glowing LED earlobe studs' },
  { id: 'crystal_dangle', label: 'Emerald Chandelier', icon: '💎', category: 'earrings', desc: 'Cascading diamond & emerald pendant' },
  { id: 'elf_ears', label: 'Pointed High-Elf Ears', icon: '🧝', category: 'earrings', desc: 'Gracefully elongated elven ear tips' },

  // Necklaces & Chains
  { id: 'christian_cross_necklace', label: 'Christian Gold Cross', icon: '✝️', category: 'necklaces', desc: 'Solid 18K gold chain with a Latin Christian cross pendant' },
  { id: 'gold_cuban_chain', label: '14K Gold Cuban Chain', icon: '⛓️', category: 'necklaces', desc: 'Heavy interconnected gold curb chain' },
  { id: 'silver_rope_chain', label: 'Silver Rope & Tag', icon: '📿', category: 'necklaces', desc: 'Diamond-cut rope chain with tag' },
  { id: 'pearl_necklace', label: 'Iridescent Pearl Choker', icon: '🦪', category: 'necklaces', desc: 'Classic string of luminous white pearls' },
  { id: 'cyber_choker', label: 'Data Collar Choker', icon: '🔌', category: 'necklaces', desc: 'Dark tech choker with glowing node' },
  { id: 'amulet_talisman', label: 'Arcane Runed Amulet', icon: '🧿', category: 'necklaces', desc: 'Braided cord with glowing blue relic' },

  // Rings & Jewelry (Left Hand / Ring Finger)
  { id: 'diamond_engagement_ring', label: 'Diamond Engagement Ring', icon: '💍', category: 'rings', desc: 'Platinum band with a solitaire brilliant-cut diamond' },
  { id: 'wedding_band_platinum', label: 'Platinum Wedding Band', icon: '💍', category: 'rings', desc: 'Classic comfort-fit polished platinum wedding ring' },
  { id: 'wedding_band_gold', label: 'Gold Wedding Band', icon: '💛', category: 'rings', desc: 'Traditional 18K yellow gold polished wedding ring' },

  // Auras & Head Adornments
  { id: 'angelic_halo', label: 'Celestial Angelic Halo', icon: '😇', category: 'auras', desc: 'Floating glowing golden aura ring' },
  { id: 'laurel_wreath', label: 'Golden Laurel Wreath', icon: '🌿', category: 'auras', desc: 'Classical golden laurel leaf crown of victory' },
  { id: 'studio_headphones', label: 'Studio Audio Monitor', icon: '🎧', category: 'auras', desc: 'Over-ear pro headphones & metal band' },
  { id: 'cat_ears', label: 'Cyber Sensory Antennas', icon: '📡', category: 'auras', desc: 'Pulsing dual LED antennas / cat ears' },
];

export const HAIR_COLOR_PRESETS: { label: string; color: string }[] = [
  { label: 'Blonde', color: '#f5d77f' },
  { label: 'Platinum', color: '#f1f5f9' },
  { label: 'Jet Black', color: '#0f172a' },
  { label: 'Espresso', color: '#451a03' },
  { label: 'Crimson', color: '#991b1b' },
  { label: 'Neon Cyan', color: '#06b6d4' },
  { label: 'Anime Lilac', color: '#a855f7' },
  { label: 'Rose Pink', color: '#f43f5e' },
];

export const EYE_COLOR_PRESETS: { label: string; color: string }[] = [
  { label: 'Ocean Blue', color: '#0284c7' },
  { label: 'Emerald Green', color: '#16a34a' },
  { label: 'Chestnut Brown', color: '#5c3d28' },
  { label: 'Amber Gold', color: '#d97706' },
  { label: 'Amethyst Violet', color: '#9333ea' },
  { label: 'Crimson Ruby', color: '#dc2626' },
  { label: 'Silver Mist', color: '#94a3b8' },
  { label: 'Obsidian Dark', color: '#090d16' },
];

export type WardrobeOutfit = {
  id: string;
  name: string;
  desc: string;
  icon: string;
  tag: string;
  accessories: string[];
  clothingColor?: string;
  hairColor?: string;
  eyeColor?: string;
};

export const WARDROBE_OUTFITS: WardrobeOutfit[] = [
  {
    id: 'executive_formal',
    name: 'Executive Formal',
    desc: 'Bespoke charcoal suit, top hat, wire spectacles & luxury Cuban chain',
    icon: '🎩',
    tag: 'Formal / VIP',
    accessories: ['top_hat', 'glasses', 'gold_cuban_chain', 'wedding_band_platinum'],
    clothingColor: '#1e293b',
    eyeColor: '#0284c7',
  },
  {
    id: 'wedding_gala',
    name: 'Wedding Gala',
    desc: 'Luminous starlight tiara, pearl choker, diamond studs & solitaire ring',
    icon: '👰',
    tag: 'Ceremony / Gala',
    accessories: ['tiara', 'pearl_necklace', 'diamond_studs', 'diamond_engagement_ring', 'wedding_band_platinum'],
    clothingColor: '#f8fafc',
    hairColor: '#f5d77f',
    eyeColor: '#0284c7',
  },
  {
    id: 'tactical_stealth',
    name: 'Tactical Stealth',
    desc: 'Samurai armored jaw mask, micro shades & techwear collar',
    icon: '🥷',
    tag: 'Spec Ops / Cyber',
    accessories: ['oni_mask', 'matrix_sunglasses', 'cyber_choker'],
    clothingColor: '#0f172a',
    eyeColor: '#06b6d4',
  },
  {
    id: 'classic_scholar',
    name: 'Classic Scholar',
    desc: 'Noir fedora, thin round spectacles & Christian gold cross necklace',
    icon: '✝️',
    tag: 'Academic / Faith',
    accessories: ['fedora_hat', 'glasses', 'christian_cross_necklace', 'wedding_band_gold'],
    clothingColor: '#451a03',
    eyeColor: '#5c3d28',
  },
  {
    id: 'royal_sovereign',
    name: 'Royal Sovereign',
    desc: 'Imperial sovereign crown, victory laurel wreath & 18K wedding band',
    icon: '👑',
    tag: 'Dynasty / Regal',
    accessories: ['royal_crown', 'laurel_wreath', 'gold_cuban_chain', 'wedding_band_gold'],
    clothingColor: '#581c87',
    eyeColor: '#d97706',
  },
  {
    id: 'urban_streetwear',
    name: 'Urban Streetwear',
    desc: 'Snapback cap, gold aviators, curb chain & sterling silver hoops',
    icon: '🧢',
    tag: 'Street / Modern',
    accessories: ['baseball_cap', 'aviator_shades', 'gold_cuban_chain', 'silver_hoops'],
    clothingColor: '#e11d48',
    eyeColor: '#0f172a',
  },
  {
    id: 'zen_tranquility',
    name: 'Zen Tranquility',
    desc: 'Angelic golden halo, arcane amulet talisman & diamond studs',
    icon: '😇',
    tag: 'Peace / Spiritual',
    accessories: ['angelic_halo', 'amulet_talisman', 'diamond_studs'],
    clothingColor: '#0284c7',
    eyeColor: '#16a34a',
  },
];
