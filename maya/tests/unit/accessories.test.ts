import { describe, it, expect } from 'vitest';
import {
  ACCESSORY_CATEGORIES,
  ACCESSORY_ITEMS,
  HAIR_COLOR_PRESETS,
  EYE_COLOR_PRESETS,
} from '@/lib/accessories-presets';

describe('3D Accessories & Styling Presets', () => {
  it('should define all major accessory categories', () => {
    const catIds = ACCESSORY_CATEGORIES.map((c) => c.id);
    expect(catIds).toContain('all');
    expect(catIds).toContain('hats');
    expect(catIds).toContain('masks');
    expect(catIds).toContain('eyewear');
    expect(catIds).toContain('facial_hair');
    expect(catIds).toContain('earrings');
    expect(catIds).toContain('necklaces');
    expect(catIds).toContain('rings');
    expect(catIds).toContain('auras');
  });

  it('should provide a rich catalog of over 40 distinct 3D accessories', () => {
    expect(ACCESSORY_ITEMS.length).toBeGreaterThanOrEqual(40);
  });

  it('should never contain demonic items', () => {
    const allIds = ACCESSORY_ITEMS.map((i) => i.id);
    expect(allIds).not.toContain('demon_horns');
    ACCESSORY_ITEMS.forEach((item) => {
      expect(item.label.toLowerCase()).not.toContain('demon');
      expect(item.desc.toLowerCase()).not.toContain('demon');
    });
  });

  it('should contain multiple distinct hat styles', () => {
    const hats = ACCESSORY_ITEMS.filter((i) => i.category === 'hats').map((i) => i.id);
    expect(hats).toContain('top_hat');
    expect(hats).toContain('fedora_hat');
    expect(hats).toContain('beanie_hat');
    expect(hats).toContain('baseball_cap');
    expect(hats).toContain('beret_hat');
    expect(hats).toContain('cowboy_hat');
    expect(hats).toContain('royal_crown');
    expect(hats).toContain('tiara');
    expect(hats).toContain('wizard_hat');
  });

  it('should contain multiple distinct mask and face wrap styles', () => {
    const masks = ACCESSORY_ITEMS.filter((i) => i.category === 'masks').map((i) => i.id);
    expect(masks).toContain('oni_mask');
    expect(masks).toContain('stealth_mask');
    expect(masks).toContain('gas_mask');
    expect(masks).toContain('masquerade_mask');
    expect(masks).toContain('cyber_respirator');
    expect(masks).toContain('ninja_veil');
  });

  it('should contain multiple distinct eyewear styles', () => {
    const eyewear = ACCESSORY_ITEMS.filter((i) => i.category === 'eyewear').map((i) => i.id);
    expect(eyewear).toContain('glasses');
    expect(eyewear).toContain('cyber_visor');
    expect(eyewear).toContain('steampunk_goggles');
    expect(eyewear).toContain('aviator_shades');
    expect(eyewear).toContain('matrix_sunglasses');
    expect(eyewear).toContain('retro_round_shades');
    expect(eyewear).toContain('vr_headset');
    expect(eyewear).toContain('monocle');
  });

  it('should contain multiple facial hair styles for male avatars', () => {
    const facial = ACCESSORY_ITEMS.filter((i) => i.category === 'facial_hair').map((i) => i.id);
    expect(facial).toContain('facial_stubble');
    expect(facial).toContain('facial_full_beard');
    expect(facial).toContain('facial_goatee');
    expect(facial).toContain('facial_mustache');
    expect(facial).toContain('facial_chinstrap');
  });

  it('should contain multiple earring and piercing styles without cross earrings', () => {
    const earrings = ACCESSORY_ITEMS.filter((i) => i.category === 'earrings').map((i) => i.id);
    expect(earrings).toContain('silver_hoops');
    expect(earrings).toContain('gold_hoops');
    expect(earrings).toContain('diamond_studs');
    expect(earrings).toContain('cyber_studs');
    expect(earrings).toContain('crystal_dangle');
    expect(earrings).toContain('elf_ears');
    expect(earrings).not.toContain('cross_earring');
  });

  it('should contain Christian gold cross necklace and diverse chain styles', () => {
    const necklaces = ACCESSORY_ITEMS.filter((i) => i.category === 'necklaces').map((i) => i.id);
    expect(necklaces).toContain('christian_cross_necklace');
    expect(necklaces).toContain('gold_cuban_chain');
    expect(necklaces).toContain('silver_rope_chain');
    expect(necklaces).toContain('pearl_necklace');
    expect(necklaces).toContain('cyber_choker');
    expect(necklaces).toContain('amulet_talisman');
  });

  it('should contain diamond engagement and wedding ring accessories', () => {
    const rings = ACCESSORY_ITEMS.filter((i) => i.category === 'rings').map((i) => i.id);
    expect(rings).toContain('diamond_engagement_ring');
    expect(rings).toContain('wedding_band_platinum');
    expect(rings).toContain('wedding_band_gold');
  });

  it('should provide valid hair and eye color hex palette presets', () => {
    expect(HAIR_COLOR_PRESETS.length).toBeGreaterThanOrEqual(6);
    HAIR_COLOR_PRESETS.forEach((p) => {
      expect(p.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    });

    expect(EYE_COLOR_PRESETS.length).toBeGreaterThanOrEqual(6);
    EYE_COLOR_PRESETS.forEach((p) => {
      expect(p.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    });
  });
});
