import { describe, it, expect } from 'vitest';
import { WARDROBE_OUTFITS, ACCESSORY_ITEMS } from '@/lib/accessories-presets';
import { parseNaturalCommand } from '@/lib/voice-commands';

describe('Curated Wardrobe Outfits & Bundles', () => {
  it('should define all 7 core curated outfits', () => {
    expect(WARDROBE_OUTFITS.length).toBeGreaterThanOrEqual(7);
    const ids = WARDROBE_OUTFITS.map((o) => o.id);
    expect(ids).toContain('executive_formal');
    expect(ids).toContain('wedding_gala');
    expect(ids).toContain('tactical_stealth');
    expect(ids).toContain('classic_scholar');
    expect(ids).toContain('royal_sovereign');
    expect(ids).toContain('urban_streetwear');
    expect(ids).toContain('zen_tranquility');
  });

  it('should ensure all outfit accessories exist in the accessory items catalog', () => {
    const catalogIds = new Set(ACCESSORY_ITEMS.map((i) => i.id));
    for (const outfit of WARDROBE_OUTFITS) {
      for (const accId of outfit.accessories) {
        expect(catalogIds.has(accId)).toBe(true);
      }
    }
  });

  it('should never contain demonic items or descriptions in outfits', () => {
    for (const outfit of WARDROBE_OUTFITS) {
      expect(outfit.name.toLowerCase()).not.toContain('demon');
      expect(outfit.desc.toLowerCase()).not.toContain('demon');
      expect(outfit.accessories).not.toContain('demon_horns');
      expect(outfit.accessories).not.toContain('cross_earring');
    }
  });

  it('should include the Christian gold cross in classic scholar outfit', () => {
    const scholar = WARDROBE_OUTFITS.find((o) => o.id === 'classic_scholar');
    expect(scholar).toBeDefined();
    expect(scholar?.accessories).toContain('christian_cross_necklace');
  });

  it('should include diamond engagement and platinum wedding ring in wedding gala outfit', () => {
    const wedding = WARDROBE_OUTFITS.find((o) => o.id === 'wedding_gala');
    expect(wedding).toBeDefined();
    expect(wedding?.accessories).toContain('diamond_engagement_ring');
    expect(wedding?.accessories).toContain('wedding_band_platinum');
  });
});

describe('Natural Voice & Chat Command Parser', () => {
  it('should parse 3D avatar gesture requests', () => {
    const waveCmd = parseNaturalCommand('can you wave at me');
    expect(waveCmd).toEqual({
      type: 'gesture',
      gesture: 'wave',
      responseText: expect.stringContaining('Waving hello'),
    });

    const thinkCmd = parseNaturalCommand('please think about it');
    expect(thinkCmd).toEqual({
      type: 'gesture',
      gesture: 'thinking',
      responseText: expect.stringContaining('reflect'),
    });

    const nodCmd = parseNaturalCommand('nod your head');
    expect(nodCmd).toEqual({
      type: 'gesture',
      gesture: 'nod',
      responseText: expect.stringContaining('agree'),
    });

    const hipsCmd = parseNaturalCommand('hands on hips');
    expect(hipsCmd).toEqual({
      type: 'gesture',
      gesture: 'hands_on_hips',
      responseText: expect.stringContaining('confident'),
    });

    const glassesCmd = parseNaturalCommand('adjust your glasses');
    expect(glassesCmd).toEqual({
      type: 'gesture',
      gesture: 'adjust_glasses',
      responseText: expect.stringContaining('Adjusting'),
    });

    const bowCmd = parseNaturalCommand('namaste');
    expect(bowCmd).toEqual({
      type: 'gesture',
      gesture: 'namaste_bow',
      responseText: expect.stringContaining('Namaste'),
    });
  });

  it('should parse curated wardrobe outfit equip commands', () => {
    const formal = parseNaturalCommand('equip the executive formal outfit');
    expect(formal?.type).toBe('outfit');
    if (formal?.type === 'outfit') {
      expect(formal.outfit.id).toBe('executive_formal');
      expect(formal.outfit.accessories).toContain('top_hat');
    }

    const wedding = parseNaturalCommand('wear wedding gala outfit');
    expect(wedding?.type).toBe('outfit');
    if (wedding?.type === 'outfit') {
      expect(wedding.outfit.id).toBe('wedding_gala');
      expect(wedding.outfit.accessories).toContain('diamond_engagement_ring');
    }

    const stealth = parseNaturalCommand('put on tactical stealth look');
    expect(stealth?.type).toBe('outfit');
    if (stealth?.type === 'outfit') {
      expect(stealth.outfit.id).toBe('tactical_stealth');
    }
  });

  it('should parse individual accessory equip and unequip commands', () => {
    const equipCross = parseNaturalCommand('equip the gold cross');
    expect(equipCross?.type).toBe('equip_accessory');
    if (equipCross?.type === 'equip_accessory') {
      expect(equipCross.accessory.id).toBe('christian_cross_necklace');
    }

    const equipRing = parseNaturalCommand('wear diamond ring');
    expect(equipRing?.type).toBe('equip_accessory');
    if (equipRing?.type === 'equip_accessory') {
      expect(equipRing.accessory.id).toBe('diamond_engagement_ring');
    }

    const unequipFedora = parseNaturalCommand('take off the fedora');
    expect(unequipFedora?.type).toBe('unequip_accessory');
    if (unequipFedora?.type === 'unequip_accessory') {
      expect(unequipFedora.accessory.id).toBe('fedora_hat');
    }
  });

  it('should parse clear all accessories command', () => {
    const clearCmd = parseNaturalCommand('please clear all accessories');
    expect(clearCmd?.type).toBe('clear_accessories');
    expect(clearCmd?.responseText).toContain('cleared all');
  });

  it('should parse agent workflow mode switches', () => {
    const goalCmd = parseNaturalCommand('switch to goal planner mode');
    expect(goalCmd).toEqual({
      type: 'workflow_mode',
      mode: 'planner',
      modeName: 'Goal Planner',
      responseText: expect.stringContaining('Goal Planner'),
    });

    const zenCmd = parseNaturalCommand('activate zen grounding mode');
    expect(zenCmd).toEqual({
      type: 'workflow_mode',
      mode: 'zen_grounding',
      modeName: 'Zen Grounding',
      responseText: expect.stringContaining('Zen Grounding'),
    });

    const socraticCmd = parseNaturalCommand('switch to socratic coach');
    expect(socraticCmd).toEqual({
      type: 'workflow_mode',
      mode: 'socratic',
      modeName: 'Socratic Coach',
      responseText: expect.stringContaining('Socratic Coach'),
    });
  });

  it('should return null for normal conversational queries', () => {
    expect(parseNaturalCommand('What is the capital of France?')).toBeNull();
    expect(parseNaturalCommand('Can you help me write a Python script?')).toBeNull();
    expect(parseNaturalCommand('Tell me a story about a futuristic city.')).toBeNull();
  });
});
