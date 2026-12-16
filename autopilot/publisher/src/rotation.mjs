import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  MAYA_AVATAR_ROSTER,
  MAYA_CONTENT_FORMATS,
  resolveCouncilRoster,
  selectMayaAvatarForBrand,
  selectMayaFormat,
} from './maya-avatars.mjs';
import { pickOptimizedChoice } from './optimizer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG_PATH = path.resolve(__dirname, '..', 'config', 'brands.json');

export function loadBrandCatalog(configPath = DEFAULT_CONFIG_PATH) {
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

/**
 * Expands weighted brands into a deterministic cycle array where higher-weight
 * flagship brands (e.g. sentaient, icebreaker) are interleaved cleanly rather
 * than clustered back-to-back.
 */
export function buildWeightedCycle(brands) {
  const remaining = brands.map((b) => ({ brand: b, left: Math.max(1, Number(b.weight || 1)) }));
  const cycle = [];
  let lastId = null;

  while (remaining.some((entry) => entry.left > 0)) {
    const candidates = remaining
      .filter((entry) => entry.left > 0 && entry.brand.id !== lastId)
      .sort((a, b) => b.left - a.left);

    const pick = candidates[0] || remaining.find((entry) => entry.left > 0);
    if (!pick) break;

    cycle.push(pick.brand);
    pick.left -= 1;
    lastId = pick.brand.id;
  }

  return cycle;
}

/**
 * Selects the brand, creative angle, Maya AI avatar, and Maya content format
 * for a given 4-hour UTC slot or explicit CLI overrides.
 */
export function selectBrandAndAngle(
  catalog,
  {
    brandId = 'auto',
    angleId = 'auto',
    formatId = 'auto',
    avatarId = 'auto',
    optimizationHints = null,
    now = new Date(),
  } = {}
) {
  const cycle = buildWeightedCycle(catalog.brands);
  const epochHours = Math.floor(now.getTime() / (1000 * 60 * 60));
  const epochDays = Math.floor(epochHours / 24);
  const slotIndex = Math.floor(epochHours / 4);

  let selectedBrand;
  if (brandId && brandId !== 'auto') {
    selectedBrand = catalog.brands.find((b) => b.id.toLowerCase() === brandId.toLowerCase());
    if (!selectedBrand) {
      const validIds = catalog.brands.map((b) => b.id).join(', ');
      throw new Error(`Unknown brand '${brandId}'. Expected one of: ${validIds}`);
    }
  } else {
    selectedBrand = cycle[slotIndex % cycle.length];
  }

  const angles = catalog.angles || [];
  let selectedAngle;
  if (angleId && angleId !== 'auto') {
    selectedAngle = angles.find((a) => a.id.toLowerCase() === angleId.toLowerCase());
    if (!selectedAngle) {
      throw new Error(`Unknown angle '${angleId}'. Expected one of: ${angles.map((a) => a.id).join(', ')}`);
    }
  } else if (optimizationHints?.angles) {
    selectedAngle = pickOptimizedChoice(angles, optimizationHints.angles, slotIndex, 'id') || angles[slotIndex % angles.length];
  } else {
    selectedAngle = angles[slotIndex % angles.length];
  }

  // Rotate hero artwork cleanly across cycles
  const heroAssets = selectedBrand.heroAssets || [];
  const heroAsset = heroAssets[slotIndex % Math.max(1, heroAssets.length)] || null;

  const format =
    formatId === 'auto' && optimizationHints?.formats
      ? pickOptimizedChoice(MAYA_CONTENT_FORMATS, optimizationHints.formats, slotIndex + epochDays, 'id')
      : selectMayaFormat({ formatOverride: formatId, slotIndex: slotIndex + epochDays });

  let avatar;
  if (avatarId === 'auto' && optimizationHints?.avatars) {
    const matching = MAYA_AVATAR_ROSTER.filter((a) => a.brandIds.includes(selectedBrand.id));
    const pool = matching.length > 0 ? matching : MAYA_AVATAR_ROSTER;
    avatar = pickOptimizedChoice(pool, optimizationHints.avatars, slotIndex, 'id');
  } else {
    avatar = selectMayaAvatarForBrand(selectedBrand.id, {
      avatarOverride: avatarId,
      slotIndex,
    });
  }
  const councilRoster = resolveCouncilRoster();

  return {
    brand: selectedBrand,
    angle: selectedAngle,
    heroAsset,
    slotIndex,
    format,
    avatar,
    councilRoster,
  };
}
