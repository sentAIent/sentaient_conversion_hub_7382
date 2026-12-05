import { ACCESSORY_ITEMS, WARDROBE_OUTFITS, WardrobeOutfit, AccessoryItem } from './accessories-presets';
import { AgentWorkflowMode, ResponseStyleMode } from './types';
import type { AvatarGesture } from '@/components/vrm-maya';

export type ParsedCommand =
  | { type: 'outfit'; outfit: WardrobeOutfit; responseText: string }
  | { type: 'equip_accessory'; accessory: AccessoryItem; responseText: string }
  | { type: 'unequip_accessory'; accessory: AccessoryItem; responseText: string }
  | { type: 'clear_accessories'; responseText: string }
  | { type: 'gesture'; gesture: AvatarGesture; responseText: string }
  | { type: 'workflow_mode'; mode: AgentWorkflowMode; modeName: string; responseText: string }
  | { type: 'response_style'; style: ResponseStyleMode; styleName: string; responseText: string }
  | null;

const GESTURE_TRIGGERS: { gesture: AvatarGesture; pattern: RegExp; response: string }[] = [
  {
    gesture: 'wave',
    pattern: /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:wave(?:\s+(?:at\s+me|hello|hi|goodbye|to\s+me))?|say\s+hi|give\s+me\s+a\s+wave)[\s!.]*$/i,
    response: "Waving hello to you! It's fantastic to connect with you.",
  },
  {
    gesture: 'thinking',
    pattern: /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:think(?:\s+about\s+it)?|ponder|strike\s+a\s+thinking\s+pose|thinking\s+pose)[\s!.]*$/i,
    response: "Let me reflect on that deeply with you.",
  },
  {
    gesture: 'nod',
    pattern: /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:nod(?:\s+your\s+head)?|agree\s+with\s+me|give\s+a\s+nod)[\s!.]*$/i,
    response: "I wholeheartedly agree with you.",
  },
  {
    gesture: 'hands_on_hips',
    pattern: /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:hands\s+on\s+hips|stand\s+confident|strike\s+a\s+pose|power\s+pose)[\s!.]*$/i,
    response: "Standing confident and fully focused on our goals.",
  },
  {
    gesture: 'adjust_glasses',
    pattern: /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:adjust\s+(?:your\s+)?glasses|fix\s+(?:your\s+)?glasses|push\s+up\s+(?:your\s+)?glasses)[\s!.]*$/i,
    response: "Adjusting my specs. Ready to analyze the details.",
  },
  {
    gesture: 'namaste_bow',
    pattern: /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:bow(?:\s+down)?|namaste|greeting\s+bow|give\s+a\s+bow|humble\s+bow)[\s!.]*$/i,
    response: "Namaste. Wishing you serenity, clarity, and peace.",
  },
];

const ACCESSORY_ALIASES: Record<string, string> = {
  'gold cross': 'christian_cross_necklace',
  'cross necklace': 'christian_cross_necklace',
  'christian cross': 'christian_cross_necklace',
  'christian gold cross': 'christian_cross_necklace',
  'gold cross necklace': 'christian_cross_necklace',
  'diamond ring': 'diamond_engagement_ring',
  'engagement ring': 'diamond_engagement_ring',
  'diamond engagement ring': 'diamond_engagement_ring',
  'wedding ring': 'wedding_band_platinum',
  'wedding band': 'wedding_band_platinum',
  'platinum wedding band': 'wedding_band_platinum',
  'gold wedding ring': 'wedding_band_gold',
  'gold wedding band': 'wedding_band_gold',
  'fedora': 'fedora_hat',
  'fedora hat': 'fedora_hat',
  'top hat': 'top_hat',
  'tiara': 'tiara',
  'crown': 'royal_crown',
  'gold crown': 'royal_crown',
  'halo': 'angelic_halo',
  'angel halo': 'angelic_halo',
  'laurel wreath': 'laurel_wreath',
  'gold laurel': 'laurel_wreath',
  'glasses': 'glasses',
  'spectacles': 'glasses',
  'sunglasses': 'matrix_sunglasses',
  'aviators': 'aviator_shades',
  'aviator shades': 'aviator_shades',
  'steampunk goggles': 'steampunk_goggles',
  'goggles': 'steampunk_goggles',
  'headphones': 'studio_headphones',
  'pearl necklace': 'pearl_necklace',
  'pearls': 'pearl_necklace',
  'cuban chain': 'gold_cuban_chain',
  'gold chain': 'gold_cuban_chain',
  'silver chain': 'silver_rope_chain',
  'samurai mask': 'oni_mask',
  'gas mask': 'gas_mask',
  'stealth mask': 'stealth_mask',
  'diamond studs': 'diamond_studs',
  'diamond earrings': 'diamond_studs',
  'gold hoops': 'gold_hoops',
  'silver hoops': 'silver_hoops',
  'beard': 'facial_full_beard',
  'full beard': 'facial_full_beard',
  'mustache': 'facial_mustache',
  'goatee': 'facial_goatee',
  'stubble': 'facial_stubble',
};

function matchAccessory(query: string): AccessoryItem | undefined {
  const q = query.trim().toLowerCase();
  if (ACCESSORY_ALIASES[q]) {
    const id = ACCESSORY_ALIASES[q];
    return ACCESSORY_ITEMS.find((a) => a.id === id);
  }
  return (
    ACCESSORY_ITEMS.find((a) => a.label.toLowerCase() === q || a.id.toLowerCase() === q) ||
    ACCESSORY_ITEMS.find((a) => a.label.toLowerCase().includes(q)) ||
    ACCESSORY_ITEMS.find((a) => q.includes(a.label.toLowerCase()))
  );
}

export function parseNaturalCommand(text: string): ParsedCommand {
  const clean = text.trim().toLowerCase();
  if (!clean || clean.length > 200) return null;

  // 1. Check Gestures & Poses
  for (const { gesture, pattern, response } of GESTURE_TRIGGERS) {
    if (pattern.test(clean)) {
      return { type: 'gesture', gesture, responseText: response };
    }
  }

  // 2. Clear All Accessories
  if (
    /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:clear(?:\s+all)?|remove\s+all|strip(?:\s+all)?|take\s+off\s+all)\s+(?:3d\s+)?accessories[\s!.]*$/i.test(
      clean
    )
  ) {
    return {
      type: 'clear_accessories',
      responseText: "I've cleared all 3D accessories from your avatar.",
    };
  }

  // 3. Wardrobe Outfits & Bundles
  for (const outfit of WARDROBE_OUTFITS) {
    const outfitName = outfit.name.toLowerCase();
    const outfitId = outfit.id.replace(/_/g, ' ');
    const words = outfitName.split(' ');
    const isOutfitMatch =
      clean.includes(outfitName) ||
      clean.includes(outfitId) ||
      (words.length >= 2 && words.every((w) => clean.includes(w)));

    if (isOutfitMatch) {
      if (
        clean.includes('equip') ||
        clean.includes('wear') ||
        clean.includes('put on') ||
        clean.includes('switch to') ||
        clean.includes('change to') ||
        clean.includes('outfit') ||
        clean.includes('style') ||
        clean.includes('look')
      ) {
        return {
          type: 'outfit',
          outfit,
          responseText: `I've styled your avatar in the ${outfit.name} outfit with coordinated accessories and colors.`,
        };
      }
    }
  }

  // 4. Unequip Individual Accessory
  const unequipMatch = clean.match(
    /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:unequip|remove|take\s+off)\s+(?:the\s+)?(.+?)[\s!.]*$/i
  );
  if (unequipMatch && unequipMatch[1]) {
    const acc = matchAccessory(unequipMatch[1]);
    if (acc) {
      return {
        type: 'unequip_accessory',
        accessory: acc,
        responseText: `I've removed the ${acc.label} from your avatar.`,
      };
    }
  }

  // 5. Equip Individual Accessory
  const equipMatch = clean.match(
    /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:equip|wear|put\s+on|add)\s+(?:the\s+)?(.+?)[\s!.]*$/i
  );
  if (equipMatch && equipMatch[1]) {
    const acc = matchAccessory(equipMatch[1]);
    if (acc) {
      return {
        type: 'equip_accessory',
        accessory: acc,
        responseText: `I've equipped the ${acc.label} on your avatar.`,
      };
    }
  }

  // 6. Workflow Mode Switches
  const modeMatch = clean.match(
    /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:switch\s+to|change\s+to|activate|start)\s+(?:the\s+)?(.+?)(?:\s+mode|\s+workflow)?[\s!.]*$/i
  );
  if (modeMatch && modeMatch[1]) {
    const m = modeMatch[1].trim();
    if (m.includes('goal') || m.includes('planner')) {
      return {
        type: 'workflow_mode',
        mode: 'planner',
        modeName: 'Goal Planner',
        responseText: "Goal Planner mode activated. Let's break down your strategic objectives and milestones.",
      };
    }
    if (m.includes('coach') || m.includes('executive') || m.includes('socratic') || m.includes('research')) {
      return {
        type: 'workflow_mode',
        mode: 'socratic',
        modeName: 'Socratic Coach',
        responseText: "Socratic Coach mode activated. Ready for high-impact guidance and deep analytical clarity.",
      };
    }
    if (m.includes('creative') || m.includes('visionary') || m.includes('brainstorm')) {
      return {
        type: 'workflow_mode',
        mode: 'brainstorm',
        modeName: 'Creative Brainstorming',
        responseText: "Creative Brainstorming mode activated. Let's explore fresh perspectives and bold innovations.",
      };
    }
    if (m.includes('zen') || m.includes('grounding') || m.includes('mindfulness')) {
      return {
        type: 'workflow_mode',
        mode: 'zen_grounding',
        modeName: 'Zen Grounding',
        responseText: "Zen Grounding mode activated. Take a slow, centering breath with me.",
      };
    }
    if (m.includes('standard') || m.includes('default') || m.includes('chat')) {
      return {
        type: 'workflow_mode',
        mode: 'standard',
        modeName: 'Standard',
        responseText: "Standard conversation mode activated. How can I help you today?",
      };
    }
  }

  // 7. Upfront Response Style Switches
  const styleMatch = clean.match(
    /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:switch\s+to|change\s+to|set\s+response\s+style\s+to|set\s+style\s+to|use|show|display)\s+(?:the\s+)?(.+?)(?:\s+response\s+style|\s+style|\s+options)?[\s!.]*$/i
  );
  if (styleMatch && styleMatch[1]) {
    const s = styleMatch[1].trim().toLowerCase();
    if (s.includes('prof') || s.includes('direct') || s.includes('business')) {
      return {
        type: 'response_style',
        style: 'professional',
        styleName: 'Professional & Direct',
        responseText: "Response style updated to Professional & Direct. Ready to draft polished, authoritative replies.",
      };
    }
    if (s.includes('warm') || s.includes('collab') || s.includes('empath') || s.includes('diplomatic')) {
      return {
        type: 'response_style',
        style: 'warm',
        styleName: 'Warm & Collaborative',
        responseText: "Response style updated to Warm & Collaborative. Ready to draft empathetic, bridge-building replies.",
      };
    }
    if (s.includes('concise') || s.includes('minimal') || s.includes('short') || s.includes('quick')) {
      return {
        type: 'response_style',
        style: 'concise',
        styleName: 'Concise & Minimal',
        responseText: "Response style updated to Concise & Minimal. Ready to deliver razor-sharp, zero-fluff answers.",
      };
    }
    if (s.includes('all') || s.includes('trio') || s.includes('three') || s.includes('compare')) {
      return {
        type: 'response_style',
        style: 'all',
        styleName: 'All 3 Options',
        responseText: "Response style updated to All 3 Options. I'll provide Professional, Warm, and Concise variations side-by-side.",
      };
    }
  }

  return null;
}
