/**
 * Universal Avatar Body, Face, Hair, Skin & Material Customization Engine (Maya Studio)
 * Applies non-cumulative anatomical proportions, facial sculpting, complexion/hair/eye tinting,
 * and persistence across ALL avatar rigs (VRM, VALID, Rocketbox, Wolf3D/Mixamo, Robot).
 */
import * as THREE from 'three';

export type AvatarHairStyleId =
  | 'default'
  | 'short_crop'
  | 'buzz_cut'
  | 'undercut'
  | 'side_part'
  | 'wavy_bob'
  | 'long_waves'
  | 'high_ponytail'
  | 'top_bun'
  | 'afro'
  | 'dreadlocks'
  | 'mohawk'
  | 'braids';

export type AvatarTopGarmentId =
  | 'none'
  | 'puffer_parka'
  | 'hoodie'
  | 'sports_jersey'
  | 'football_pads'
  | 'leather_moto'
  | 'denim_jacket'
  | 'trench_coat'
  | 'wetsuit_rashguard'
  | 'athletic_tank'
  | 'utility_vest'
  | 'chef_coat_apron'
  | 'lab_coat'
  | 'varsity_jacket'
  | 'tuxedo_jacket'
  | 'space_suit'
  | 'medieval_cloak'
  | 'flannel_shirt'
  | 'resort_shirt'
  | 'safety_vest';

export type AvatarBottomGarmentId =
  | 'none'
  | 'snow_pants'
  | 'athletic_shorts'
  | 'skate_cargo'
  | 'denim_jeans'
  | 'wetsuit_legs'
  | 'formal_trousers'
  | 'hiking_boots_gaiters'
  | 'soccer_shinguards'
  | 'western_chaps';

export type AvatarFacialHairId =
  | 'none'
  | 'stubble'
  | 'full_beard'
  | 'rugged_beard'
  | 'goatee'
  | 'mustache'
  | 'chinstrap';

export interface AvatarCustomizationProfile {
  // Body proportions (1.0 = rig neutral rest)
  height: number;
  build: number;
  shoulderWidth: number;
  chestDepth: number;
  waistWidth: number;
  hipWidth: number;
  armThickness: number;
  legThickness: number;
  neckLength: number;

  // Face & head sculpting
  headScale: number;
  faceWidth: number;
  faceLength: number;
  jawWidth: number;
  cheekFullness: number;
  browIntensity: number;
  eyeSize: number;
  noseScale: number;
  lipFullness: number;

  // Complexion, hair, eyes & facial hair
  skinTone?: string;
  hairStyle: AvatarHairStyleId;
  hairColor?: string;
  eyeColor?: string;
  lipColor?: string;
  facialHairStyle: AvatarFacialHairId;
  facialHairColor?: string;

  // Wardrobe & gear
  topGarment: AvatarTopGarmentId;
  bottomGarment: AvatarBottomGarmentId;
  clothingColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  accessories: string[];
  outfitId?: string;
  bodyPresetId?: string;
  facePresetId?: string;
}

export const DEFAULT_AVATAR_CUSTOMIZATION: AvatarCustomizationProfile = {
  height: 1.0,
  build: 1.0,
  shoulderWidth: 1.0,
  chestDepth: 1.0,
  waistWidth: 1.0,
  hipWidth: 1.0,
  armThickness: 1.0,
  legThickness: 1.0,
  neckLength: 1.0,

  headScale: 1.0,
  faceWidth: 1.0,
  faceLength: 1.0,
  jawWidth: 1.0,
  cheekFullness: 0.0,
  browIntensity: 0.0,
  eyeSize: 1.0,
  noseScale: 1.0,
  lipFullness: 0.0,

  skinTone: undefined,
  hairStyle: 'default',
  hairColor: undefined,
  eyeColor: undefined,
  lipColor: undefined,
  facialHairStyle: 'none',
  facialHairColor: undefined,

  topGarment: 'none',
  bottomGarment: 'none',
  clothingColor: undefined,
  secondaryColor: '#f8fafc',
  accentColor: '#06b6d4',
  accessories: [],
  outfitId: undefined,
  bodyPresetId: 'classic',
  facePresetId: 'balanced',
};

export interface BodyTypePreset {
  id: string;
  label: string;
  icon: string;
  desc: string;
  patch: Partial<AvatarCustomizationProfile>;
}

export const BODY_TYPE_PRESETS: BodyTypePreset[] = [
  {
    id: 'classic',
    label: 'Balanced',
    icon: '🧍',
    desc: 'Natural balanced human frame',
    patch: {
      height: 1.0,
      build: 1.0,
      shoulderWidth: 1.0,
      chestDepth: 1.0,
      waistWidth: 1.0,
      hipWidth: 1.0,
      armThickness: 1.0,
      legThickness: 1.0,
      neckLength: 1.0,
    },
  },
  {
    id: 'slim',
    label: 'Lean & Slim',
    icon: '🪶',
    desc: 'Narrow waist, lighter shoulders & limbs',
    patch: {
      height: 1.02,
      build: 0.9,
      shoulderWidth: 0.92,
      chestDepth: 0.9,
      waistWidth: 0.86,
      hipWidth: 0.91,
      armThickness: 0.88,
      legThickness: 0.9,
      neckLength: 1.04,
    },
  },
  {
    id: 'athletic',
    label: 'Athletic',
    icon: '🏃',
    desc: 'Toned V-taper shoulders and strong stride',
    patch: {
      height: 1.03,
      build: 1.04,
      shoulderWidth: 1.12,
      chestDepth: 1.08,
      waistWidth: 0.92,
      hipWidth: 0.98,
      armThickness: 1.08,
      legThickness: 1.08,
      neckLength: 1.02,
    },
  },
  {
    id: 'muscular',
    label: 'Power / Pro Athlete',
    icon: '💪',
    desc: 'Broad upper frame, thick arms & powerful legs',
    patch: {
      height: 1.06,
      build: 1.15,
      shoulderWidth: 1.22,
      chestDepth: 1.18,
      waistWidth: 1.02,
      hipWidth: 1.06,
      armThickness: 1.22,
      legThickness: 1.2,
      neckLength: 0.96,
    },
  },
  {
    id: 'broad',
    label: 'Sturdy / Broad',
    icon: '🐻',
    desc: 'Solid full torso, wide stance and grounded presence',
    patch: {
      height: 1.0,
      build: 1.18,
      shoulderWidth: 1.16,
      chestDepth: 1.2,
      waistWidth: 1.18,
      hipWidth: 1.16,
      armThickness: 1.16,
      legThickness: 1.16,
      neckLength: 0.94,
    },
  },
  {
    id: 'petite',
    label: 'Petite',
    icon: '✨',
    desc: 'Compact stature with delicate frame',
    patch: {
      height: 0.9,
      build: 0.91,
      shoulderWidth: 0.92,
      chestDepth: 0.92,
      waistWidth: 0.88,
      hipWidth: 0.95,
      armThickness: 0.9,
      legThickness: 0.92,
      neckLength: 1.0,
    },
  },
  {
    id: 'tall',
    label: 'Tall / Runway',
    icon: '📏',
    desc: 'Elongated silhouette and upright posture',
    patch: {
      height: 1.11,
      build: 0.94,
      shoulderWidth: 1.03,
      chestDepth: 0.95,
      waistWidth: 0.89,
      hipWidth: 0.95,
      armThickness: 0.94,
      legThickness: 0.98,
      neckLength: 1.08,
    },
  },
  {
    id: 'curvy',
    label: 'Curvy / Hourglass',
    icon: '⌛',
    desc: 'Defined waist with fuller hips and contoured bust',
    patch: {
      height: 0.99,
      build: 1.04,
      shoulderWidth: 0.96,
      chestDepth: 1.12,
      waistWidth: 0.86,
      hipWidth: 1.18,
      armThickness: 0.98,
      legThickness: 1.1,
      neckLength: 1.03,
    },
  },
];

export interface FaceShapePreset {
  id: string;
  label: string;
  icon: string;
  patch: Partial<AvatarCustomizationProfile>;
}

export const FACE_SHAPE_PRESETS: FaceShapePreset[] = [
  {
    id: 'balanced',
    label: 'Balanced Oval',
    icon: '🙂',
    patch: {
      headScale: 1.0,
      faceWidth: 1.0,
      faceLength: 1.0,
      jawWidth: 1.0,
      cheekFullness: 0.0,
      browIntensity: 0.0,
      eyeSize: 1.0,
      noseScale: 1.0,
      lipFullness: 0.0,
    },
  },
  {
    id: 'oval',
    label: 'Refined Editorial',
    icon: '🌟',
    patch: {
      headScale: 0.99,
      faceWidth: 0.88,
      faceLength: 1.1,
      jawWidth: 0.86,
      cheekFullness: -0.28,
      browIntensity: 0.14,
      eyeSize: 1.08,
      noseScale: 0.92,
      lipFullness: 0.25,
    },
  },
  {
    id: 'round',
    label: 'Soft Warm',
    icon: '☀️',
    patch: {
      headScale: 1.03,
      faceWidth: 1.15,
      faceLength: 0.9,
      jawWidth: 1.08,
      cheekFullness: 0.58,
      browIntensity: -0.24,
      eyeSize: 1.15,
      noseScale: 0.94,
      lipFullness: 0.35,
    },
  },
  {
    id: 'square',
    label: 'Strong Square',
    icon: '🗿',
    patch: {
      headScale: 1.02,
      faceWidth: 1.13,
      faceLength: 0.96,
      jawWidth: 1.24,
      cheekFullness: -0.18,
      browIntensity: 0.48,
      eyeSize: 0.91,
      noseScale: 1.1,
      lipFullness: 0.0,
    },
  },
  {
    id: 'heart',
    label: 'Expressive Heart',
    icon: '💫',
    patch: {
      headScale: 0.99,
      faceWidth: 1.04,
      faceLength: 0.94,
      jawWidth: 0.8,
      cheekFullness: 0.3,
      browIntensity: -0.28,
      eyeSize: 1.2,
      noseScale: 0.88,
      lipFullness: 0.45,
    },
  },
  {
    id: 'sculpted_jaw',
    label: 'Chiseled Pro',
    icon: '⚡',
    patch: {
      headScale: 1.0,
      faceWidth: 0.9,
      faceLength: 1.12,
      jawWidth: 1.2,
      cheekFullness: -0.4,
      browIntensity: 0.4,
      eyeSize: 0.96,
      noseScale: 1.08,
      lipFullness: 0.12,
    },
  },
];

export const SKIN_TONE_PRESETS: { id: string; label: string; color: string }[] = [
  { id: 'porcelain', label: 'Porcelain', color: '#fde4d8' },
  { id: 'ivory', label: 'Ivory', color: '#f7d5c2' },
  { id: 'fair_warm', label: 'Fair Warm', color: '#f2c8ae' },
  { id: 'light_peach', label: 'Light Peach', color: '#eab89a' },
  { id: 'soft_olive', label: 'Soft Olive', color: '#dfb18d' },
  { id: 'golden_tan', label: 'Golden Tan', color: '#d59e72' },
  { id: 'honey_bronze', label: 'Honey Bronze', color: '#c48657' },
  { id: 'warm_caramel', label: 'Warm Caramel', color: '#ae6e44' },
  { id: 'terracotta', label: 'Terracotta', color: '#975a36' },
  { id: 'rich_chestnut', label: 'Rich Chestnut', color: '#7b4528' },
  { id: 'deep_mahogany', label: 'Deep Mahogany', color: '#5f331c' },
  { id: 'rich_espresso', label: 'Rich Espresso', color: '#452314' },
];

export const LIP_COLOR_PRESETS: { id: string; label: string; color: string | undefined }[] = [
  { id: 'natural', label: 'Natural', color: undefined },
  { id: 'soft_rose', label: 'Soft Rose', color: '#c96f7b' },
  { id: 'warm_nude', label: 'Warm Nude', color: '#b57463' },
  { id: 'coral', label: 'Coral Pop', color: '#df5c53' },
  { id: 'berry', label: 'Rich Berry', color: '#8b2f52' },
  { id: 'classic_red', label: 'Classic Red', color: '#b91c1c' },
];

export interface HairStyleOption {
  id: AvatarHairStyleId;
  label: string;
  icon: string;
  desc: string;
}

export const HAIRSTYLE_OPTIONS: HairStyleOption[] = [
  { id: 'default', label: 'Model Default', icon: '🧑', desc: 'Native hairstyle built into the avatar mesh' },
  { id: 'short_crop', label: 'Short Crop', icon: '✂️', desc: 'Clean modern textured crop' },
  { id: 'buzz_cut', label: 'Athletic Buzz', icon: '⚡', desc: 'Close-cropped athletic cut' },
  { id: 'undercut', label: 'Textured Undercut', icon: '🔥', desc: 'Swept volume crown with tapered sides' },
  { id: 'side_part', label: 'Side-Part Flow', icon: '💇‍♂️', desc: 'Casual layered side-swept hair' },
  { id: 'wavy_bob', label: 'Wavy Shoulder Bob', icon: '👩', desc: 'Textured chin-to-collarbone waves' },
  { id: 'long_waves', label: 'Long Flowing Waves', icon: '🌊', desc: 'Cascading shoulder-length waves' },
  { id: 'high_ponytail', label: 'Sporty High Pony', icon: '🏃‍♀️', desc: 'Pulled-back active ponytail' },
  { id: 'top_bun', label: 'Wellness Top Bun', icon: '🧘', desc: 'Clean elevated top knot bun' },
  { id: 'afro', label: 'Sculpted Afro', icon: '🌟', desc: 'Full rounded textured volume crown' },
  { id: 'dreadlocks', label: 'Layered Locs', icon: '🎸', desc: 'Flowing mid-length dreadlocks' },
  { id: 'mohawk', label: 'Street Mohawk', icon: '🤘', desc: 'Bold sculpted ridge crest' },
  { id: 'braids', label: 'Twin Athletic Braids', icon: '🏂', desc: 'Secure active side braids' },
];

function clampRange(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function normalizeAvatarCustomization(
  raw?: Partial<AvatarCustomizationProfile> | null
): AvatarCustomizationProfile {
  const r = raw || {};
  return {
    height: clampRange(r.height, 0.84, 1.16, DEFAULT_AVATAR_CUSTOMIZATION.height),
    build: clampRange(r.build, 0.82, 1.28, DEFAULT_AVATAR_CUSTOMIZATION.build),
    shoulderWidth: clampRange(r.shoulderWidth, 0.84, 1.28, DEFAULT_AVATAR_CUSTOMIZATION.shoulderWidth),
    chestDepth: clampRange(r.chestDepth, 0.84, 1.26, DEFAULT_AVATAR_CUSTOMIZATION.chestDepth),
    waistWidth: clampRange(r.waistWidth, 0.80, 1.26, DEFAULT_AVATAR_CUSTOMIZATION.waistWidth),
    hipWidth: clampRange(r.hipWidth, 0.82, 1.28, DEFAULT_AVATAR_CUSTOMIZATION.hipWidth),
    armThickness: clampRange(r.armThickness, 0.82, 1.28, DEFAULT_AVATAR_CUSTOMIZATION.armThickness),
    legThickness: clampRange(r.legThickness, 0.82, 1.28, DEFAULT_AVATAR_CUSTOMIZATION.legThickness),
    neckLength: clampRange(r.neckLength, 0.88, 1.14, DEFAULT_AVATAR_CUSTOMIZATION.neckLength),

    headScale: clampRange(r.headScale, 0.84, 1.18, DEFAULT_AVATAR_CUSTOMIZATION.headScale),
    faceWidth: clampRange(r.faceWidth, 0.8, 1.22, DEFAULT_AVATAR_CUSTOMIZATION.faceWidth),
    faceLength: clampRange(r.faceLength, 0.84, 1.18, DEFAULT_AVATAR_CUSTOMIZATION.faceLength),
    jawWidth: clampRange(r.jawWidth, 0.78, 1.28, DEFAULT_AVATAR_CUSTOMIZATION.jawWidth),
    cheekFullness: clampRange(r.cheekFullness, -0.6, 0.85, DEFAULT_AVATAR_CUSTOMIZATION.cheekFullness),
    browIntensity: clampRange(r.browIntensity, -0.6, 0.7, DEFAULT_AVATAR_CUSTOMIZATION.browIntensity),
    eyeSize: clampRange(r.eyeSize, 0.82, 1.24, DEFAULT_AVATAR_CUSTOMIZATION.eyeSize),
    noseScale: clampRange(r.noseScale, 0.82, 1.22, DEFAULT_AVATAR_CUSTOMIZATION.noseScale),
    lipFullness: clampRange(r.lipFullness, -0.4, 0.8, DEFAULT_AVATAR_CUSTOMIZATION.lipFullness),

    skinTone: typeof r.skinTone === 'string' && r.skinTone.trim() ? r.skinTone.trim() : undefined,
    hairStyle: (r.hairStyle || 'default') as AvatarHairStyleId,
    hairColor: typeof r.hairColor === 'string' && r.hairColor.trim() ? r.hairColor.trim() : undefined,
    eyeColor: typeof r.eyeColor === 'string' && r.eyeColor.trim() ? r.eyeColor.trim() : undefined,
    lipColor: typeof r.lipColor === 'string' && r.lipColor.trim() ? r.lipColor.trim() : undefined,
    facialHairStyle: (r.facialHairStyle || 'none') as AvatarFacialHairId,
    facialHairColor:
      typeof r.facialHairColor === 'string' && r.facialHairColor.trim()
        ? r.facialHairColor.trim()
        : undefined,

    topGarment: (r.topGarment || 'none') as AvatarTopGarmentId,
    bottomGarment: (r.bottomGarment || 'none') as AvatarBottomGarmentId,
    clothingColor:
      typeof r.clothingColor === 'string' && r.clothingColor.trim() ? r.clothingColor.trim() : undefined,
    secondaryColor:
      typeof r.secondaryColor === 'string' && r.secondaryColor.trim()
        ? r.secondaryColor.trim()
        : DEFAULT_AVATAR_CUSTOMIZATION.secondaryColor,
    accentColor:
      typeof r.accentColor === 'string' && r.accentColor.trim()
        ? r.accentColor.trim()
        : DEFAULT_AVATAR_CUSTOMIZATION.accentColor,
    accessories: Array.isArray(r.accessories) ? Array.from(new Set(r.accessories.filter(Boolean))) : [],
    outfitId: typeof r.outfitId === 'string' && r.outfitId.trim() ? r.outfitId : undefined,
    bodyPresetId: typeof r.bodyPresetId === 'string' && r.bodyPresetId.trim() ? r.bodyPresetId : undefined,
    facePresetId: typeof r.facePresetId === 'string' && r.facePresetId.trim() ? r.facePresetId : undefined,
  };
}

export function mergeAvatarCustomization(
  ...layers: Array<Partial<AvatarCustomizationProfile> | null | undefined>
): AvatarCustomizationProfile {
  const merged: Record<string, any> = { ...DEFAULT_AVATAR_CUSTOMIZATION };
  for (const layer of layers) {
    if (!layer || typeof layer !== 'object') continue;
    for (const [key, val] of Object.entries(layer)) {
      if (val !== undefined) {
        merged[key] = Array.isArray(val) ? [...val] : val;
      }
    }
  }
  return normalizeAvatarCustomization(merged as Partial<AvatarCustomizationProfile>);
}

function normalizeBoneKey(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/[\s_:-]/g, '');
}

function findBone(root: any, candidates: string[], vrm?: any, vrmBoneName?: string): any {
  if (vrm?.humanoid && vrmBoneName) {
    // Use RAW bones for scaling because @pixiv/three-vrm's vrm.update() ignores scale on normalized bones
    const vb = vrm.humanoid.getRawBoneNode?.(vrmBoneName) || vrm.humanoid.getNormalizedBoneNode?.(vrmBoneName);
    if (vb) return vb;
  }
  if (!root) return null;
  for (const c of candidates) {
    const exact = root.getObjectByName?.(c);
    if (exact) return exact;
  }
  const wanted = new Set(candidates.map(normalizeBoneKey));
  let hit: any = null;
  root.traverse?.((obj: any) => {
    if (hit) return;
    if (wanted.has(normalizeBoneKey(obj.name))) hit = obj;
  });
  return hit;
}

function mapWorldScaleToLocal(worldFactor: THREE.Vector3, restWorldQuat?: THREE.Quaternion | null): THREE.Vector3 {
  if (!restWorldQuat) return worldFactor.clone();
  // Map world-space (X=width, Y=length, Z=depth) onto the bone's local axes via |R^T| * w
  const m = new THREE.Matrix4().makeRotationFromQuaternion(restWorldQuat);
  const e = m.elements;
  // Columns of M are bone local X, Y, Z expressed in world space:
  // Local axis i in world: (e[4*i], e[4*i+1], e[4*i+2])
  const lx =
    Math.abs(e[0]) * worldFactor.x + Math.abs(e[1]) * worldFactor.y + Math.abs(e[2]) * worldFactor.z;
  const ly =
    Math.abs(e[4]) * worldFactor.x + Math.abs(e[5]) * worldFactor.y + Math.abs(e[6]) * worldFactor.z;
  const lz =
    Math.abs(e[8]) * worldFactor.x + Math.abs(e[9]) * worldFactor.y + Math.abs(e[10]) * worldFactor.z;
  const sumX = Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) || 1;
  const sumY = Math.abs(e[4]) + Math.abs(e[5]) + Math.abs(e[6]) || 1;
  const sumZ = Math.abs(e[8]) + Math.abs(e[9]) + Math.abs(e[10]) || 1;
  return new THREE.Vector3(lx / sumX, ly / sumY, lz / sumZ);
}

const RIG_BONE_SPECS: Array<{ key: string; vrm: string; candidates: string[] }> = [
  { key: 'hips', vrm: 'hips', candidates: ['Bip01 Pelvis', 'Bip01_Pelvis', 'Hips', 'mixamorig:Hips', 'mixamorigHips'] },
  { key: 'spine', vrm: 'spine', candidates: ['Bip01 Spine', 'Bip01_Spine', 'Spine', 'mixamorig:Spine', 'mixamorigSpine'] },
  { key: 'spine1', vrm: 'chest', candidates: ['Bip01 Spine1', 'Bip01_Spine1', 'Spine1', 'mixamorig:Spine1', 'mixamorigSpine1'] },
  { key: 'spine2', vrm: 'upperChest', candidates: ['Bip01 Spine2', 'Bip01_Spine2', 'Spine2', 'mixamorig:Spine2', 'mixamorigSpine2'] },
  { key: 'neck', vrm: 'neck', candidates: ['Bip01 Neck', 'Bip01_Neck', 'Neck', 'mixamorig:Neck', 'mixamorigNeck'] },
  { key: 'head', vrm: 'head', candidates: ['Bip01 Head', 'Bip01_Head', 'Head', 'mixamorig:Head', 'mixamorigHead'] },
  { key: 'leftEye', vrm: 'leftEye', candidates: ['LeftEye', 'Bip01 LEye', 'Bip01_LEye', 'Eye_L'] },
  { key: 'rightEye', vrm: 'rightEye', candidates: ['RightEye', 'Bip01 REye', 'Bip01_REye', 'Eye_R'] },
  { key: 'nose', vrm: '', candidates: ['Bip01 MNose', 'Bip01_MNose', 'Nose'] },
  { key: 'jaw', vrm: '', candidates: ['Bip01 MJaw', 'Bip01_MJaw', 'Jaw'] },
  { key: 'leftCheek', vrm: '', candidates: ['Bip01 LCheek', 'Bip01_LCheek'] },
  { key: 'rightCheek', vrm: '', candidates: ['Bip01 RCheek', 'Bip01_RCheek'] },
  { key: 'leftShoulder', vrm: 'leftShoulder', candidates: ['Bip01 L Clavicle', 'Bip01_L_Clavicle', 'LeftShoulder', 'mixamorig:LeftShoulder'] },
  { key: 'rightShoulder', vrm: 'rightShoulder', candidates: ['Bip01 R Clavicle', 'Bip01_R_Clavicle', 'RightShoulder', 'mixamorig:RightShoulder'] },
  { key: 'leftUpperArm', vrm: 'leftUpperArm', candidates: ['Bip01 L UpperArm', 'Bip01_L_UpperArm', 'LeftArm', 'mixamorig:LeftArm'] },
  { key: 'rightUpperArm', vrm: 'rightUpperArm', candidates: ['Bip01 R UpperArm', 'Bip01_R_UpperArm', 'RightArm', 'mixamorig:RightArm'] },
  { key: 'leftForeArm', vrm: 'leftLowerArm', candidates: ['Bip01 L Forearm', 'Bip01_L_Forearm', 'LeftForeArm', 'mixamorig:LeftForeArm'] },
  { key: 'rightForeArm', vrm: 'rightLowerArm', candidates: ['Bip01 R Forearm', 'Bip01_R_Forearm', 'RightForeArm', 'mixamorig:RightForeArm'] },
  { key: 'leftHand', vrm: 'leftHand', candidates: ['Bip01 L Hand', 'Bip01_L_Hand', 'LeftHand', 'mixamorig:LeftHand'] },
  { key: 'rightHand', vrm: 'rightHand', candidates: ['Bip01 R Hand', 'Bip01_R_Hand', 'RightHand', 'mixamorig:RightHand'] },
  { key: 'leftUpLeg', vrm: 'leftUpperLeg', candidates: ['Bip01 L Thigh', 'Bip01_L_Thigh', 'LeftUpLeg', 'mixamorig:LeftUpLeg'] },
  { key: 'rightUpLeg', vrm: 'rightUpperLeg', candidates: ['Bip01 R Thigh', 'Bip01_R_Thigh', 'RightUpLeg', 'mixamorig:RightUpLeg'] },
  { key: 'leftLeg', vrm: 'leftLowerLeg', candidates: ['Bip01 L Calf', 'Bip01_L_Calf', 'LeftLeg', 'mixamorig:LeftLeg'] },
  { key: 'rightLeg', vrm: 'rightLowerLeg', candidates: ['Bip01 R Calf', 'Bip01_R_Calf', 'RightLeg', 'mixamorig:RightLeg'] },
  { key: 'leftFoot', vrm: 'leftFoot', candidates: ['Bip01 L Foot', 'Bip01_L_Foot', 'LeftFoot', 'mixamorig:LeftFoot'] },
  { key: 'rightFoot', vrm: 'rightFoot', candidates: ['Bip01 R Foot', 'Bip01_R_Foot', 'RightFoot', 'mixamorig:RightFoot'] },
];

export function captureAvatarRigRestState(root: any, vrm?: any): Record<string, any> {
  if (!root) return {};
  if (!root.userData) root.userData = {};
  root.updateMatrixWorld?.(true);

  if (!root.userData.__restBaseScale && root.scale) {
    root.userData.__restBaseScale = root.scale.clone();
  }
  if (root.userData.__restGroundY === undefined) {
    const box = new THREE.Box3().setFromObject(root);
    root.userData.__restRootY = root.position?.y ?? 0;
    root.userData.__restBoxMinY = box.isEmpty() ? 0 : box.min.y;
    root.userData.__restGroundY = root.userData.__restBoxMinY;
  }

  const rigMap: Record<string, any> = root.userData.__customizationBones || {};
  for (const spec of RIG_BONE_SPECS) {
    const bone = rigMap[spec.key] || findBone(root, spec.candidates, vrm, spec.vrm || undefined);
    if (bone) {
      rigMap[spec.key] = bone;
      if (!bone.userData) bone.userData = {};
      if (!bone.userData.__restScale && bone.scale) {
        bone.userData.__restScale = bone.scale.clone();
      }
      if (!bone.userData.__restPos && bone.position) {
        bone.userData.__restPos = bone.position.clone();
      }
      if (!bone.userData.__restWorldQuat && bone.getWorldQuaternion) {
        const wq = new THREE.Quaternion();
        bone.getWorldQuaternion(wq);
        bone.userData.__restWorldQuat = wq;
      }
    }
  }
  root.userData.__customizationBones = rigMap;
  return rigMap;
}

function setBoneWorldFactor(bone: any, factorX: number, factorY: number, factorZ: number) {
  if (!bone || !bone.scale || !bone.userData?.__restScale) return;
  const localFactor = mapWorldScaleToLocal(
    new THREE.Vector3(factorX, factorY, factorZ),
    bone.userData.__restWorldQuat
  );
  bone.scale.set(
    bone.userData.__restScale.x * localFactor.x,
    bone.userData.__restScale.y * localFactor.y,
    bone.userData.__restScale.z * localFactor.z
  );
}

export function applyAvatarBodyAndFaceCustomization(
  root: any,
  rawProfile?: Partial<AvatarCustomizationProfile> | null,
  vrm?: any
): void {
  if (!root) return;
  const p = normalizeAvatarCustomization(rawProfile);
  const bones = captureAvatarRigRestState(root, vrm);

  // 1. Overall Height scaling on root while keeping vertical grounded offset anchored
  if (root.userData?.__restBaseScale && root.scale) {
    const baseScale: THREE.Vector3 = root.userData.__restBaseScale;
    const hFactor = p.height;
    const wBalance = THREE.MathUtils.clamp(1 + (p.build - 1) * 0.22, 0.9, 1.12);
    root.scale.set(baseScale.x * wBalance, baseScale.y * hFactor, baseScale.z * wBalance);
    if (root.userData.__restRootY !== undefined && root.position) {
      const boxMinY = root.userData.__restBoxMinY ?? 0;
      const rootY = root.userData.__restRootY ?? 0;
      // Preserve floor contact when root.scale.y changes around origin, plus any active seated offset
      const groundedY = boxMinY + (rootY - boxMinY) * hFactor;
      root.userData.__groundedRootY = groundedY;
      root.position.y = groundedY + (root.userData.__sitOffsetY || 0);
    }
  }

  // 2. Torso & Limb anatomical scaling (compensated carefully down the hierarchy)
  const pelvisW = THREE.MathUtils.clamp(p.hipWidth * (0.65 + p.build * 0.35), 0.78, 1.38);
  const pelvisD = THREE.MathUtils.clamp(0.7 + p.build * 0.3, 0.82, 1.28);
  setBoneWorldFactor(bones.hips, pelvisW, 1.0, pelvisD);

  const spineW = THREE.MathUtils.clamp(p.waistWidth * (0.65 + p.build * 0.35), 0.76, 1.34);
  const spineD = THREE.MathUtils.clamp((p.waistWidth * 0.4 + p.build * 0.6), 0.8, 1.28);
  setBoneWorldFactor(bones.spine, spineW / pelvisW, 1.0, spineD / pelvisD);

  const chestW = THREE.MathUtils.clamp(p.shoulderWidth * 0.6 + p.build * 0.4, 0.8, 1.34);
  const chestD = THREE.MathUtils.clamp(p.chestDepth * 0.65 + p.build * 0.35, 0.8, 1.34);
  const parentChestW = spineW;
  const parentChestD = spineD;
  if (bones.spine2) {
    setBoneWorldFactor(bones.spine1, (chestW * 0.5 + spineW * 0.5) / parentChestW, 1.0, (chestD * 0.5 + spineD * 0.5) / parentChestD);
    setBoneWorldFactor(
      bones.spine2,
      chestW / (chestW * 0.5 + spineW * 0.5),
      1.0,
      chestD / (chestD * 0.5 + spineD * 0.5)
    );
  } else {
    setBoneWorldFactor(bones.spine1, chestW / parentChestW, 1.0, chestD / parentChestD);
  }

  const effectiveChestW = bones.spine1 || bones.spine2 ? chestW : spineW;
  const effectiveChestD = bones.spine1 || bones.spine2 ? chestD : spineD;

  // Compensate Neck & Head so torso build/shoulder width never distorts the head
  setBoneWorldFactor(bones.neck, 1 / effectiveChestW, p.neckLength, 1 / effectiveChestD);

  const jawHeadX = bones.jaw ? 1 + (p.jawWidth - 1) * 0.22 : 1 + (p.jawWidth - 1) * 0.52;
  const jawHeadY = 1 - (p.jawWidth - 1) * 0.14;
  const cheekHeadX = bones.leftCheek ? 1 + p.cheekFullness * 0.08 : 1 + p.cheekFullness * 0.18;
  const headWidth = THREE.MathUtils.clamp(p.headScale * p.faceWidth * jawHeadX * cheekHeadX, 0.76, 1.34);
  const headHeight = THREE.MathUtils.clamp(p.headScale * p.faceLength * jawHeadY, 0.8, 1.28);
  const headDepth = THREE.MathUtils.clamp(
    p.headScale * (1 + p.cheekFullness * 0.18 + (p.noseScale - 1) * 0.12),
    0.8,
    1.28
  );
  setBoneWorldFactor(bones.head, headWidth, headHeight / p.neckLength, headDepth);

  // Arms: compensate chest parent scale, then apply armThickness & slight shoulder span
  const armThick = THREE.MathUtils.clamp(p.armThickness * (0.7 + p.build * 0.3), 0.78, 1.36);
  const shoulderSpanFactor = THREE.MathUtils.clamp(p.shoulderWidth / Math.max(0.7, effectiveChestW), 0.88, 1.16);
  setBoneWorldFactor(bones.leftShoulder, shoulderSpanFactor, 1.0, 1.0);
  setBoneWorldFactor(bones.rightShoulder, shoulderSpanFactor, 1.0, 1.0);

  const armCompW = (armThick / Math.max(0.7, effectiveChestW * shoulderSpanFactor));
  const armCompD = (armThick / Math.max(0.7, effectiveChestD));
  setBoneWorldFactor(bones.leftUpperArm, 1.0, armCompW, armCompD);
  setBoneWorldFactor(bones.rightUpperArm, 1.0, armCompW, armCompD);
  setBoneWorldFactor(bones.leftForeArm, 1.0, 0.98, 0.98);
  setBoneWorldFactor(bones.rightForeArm, 1.0, 0.98, 0.98);

  // Legs: compensate pelvis scale then apply legThickness
  const legThick = THREE.MathUtils.clamp(p.legThickness * (0.7 + p.build * 0.3), 0.78, 1.36);
  setBoneWorldFactor(bones.leftUpLeg, legThick / pelvisW, 1.0, legThick / pelvisD);
  setBoneWorldFactor(bones.rightUpLeg, legThick / pelvisW, 1.0, legThick / pelvisD);

  // Facial sculpting via facial bones (Rocketbox) or subtle baseline morph offsets (VALID / Wolf3D / VRM)
  if (bones.jaw) {
    setBoneWorldFactor(
      bones.jaw,
      THREE.MathUtils.clamp(1 + (p.jawWidth - 1) * 1.35, 0.72, 1.42),
      1.0,
      THREE.MathUtils.clamp(1 + (p.jawWidth - 1) * 0.4, 0.85, 1.2)
    );
  }
  if (bones.nose) {
    setBoneWorldFactor(
      bones.nose,
      p.noseScale,
      p.noseScale,
      THREE.MathUtils.clamp(1 + (p.noseScale - 1) * 1.4, 0.75, 1.35)
    );
  }
  if (bones.leftCheek) {
    const cf = THREE.MathUtils.clamp(1 + p.cheekFullness * 0.35, 0.78, 1.35);
    setBoneWorldFactor(bones.leftCheek, cf, cf, cf);
    setBoneWorldFactor(bones.rightCheek, cf, cf, cf);
  }
  if (bones.leftEye) {
    setBoneWorldFactor(bones.leftEye, p.eyeSize, p.eyeSize, 1.0);
    setBoneWorldFactor(bones.rightEye, p.eyeSize, p.eyeSize, 1.0);
  }

  if (!root.userData) root.userData = {};
  root.userData.__vrmSculptBaseline = {
    browIntensity: p.browIntensity,
    eyeSize: p.eyeSize,
    cheekFullness: p.cheekFullness,
    lipFullness: p.lipFullness,
  };

  // Apply non-intrusive static facial sculpting morph targets where available (persisted across frames by expressions engine)
  root.traverse?.((obj: any) => {
    if (!obj.isMesh || !obj.morphTargetDictionary || !Array.isArray(obj.morphTargetInfluences)) return;
    const dict = obj.morphTargetDictionary;
    const inf = obj.morphTargetInfluences;
    if (!obj.userData) obj.userData = {};
    obj.userData.__sculptBaseKeys = {};

    const applyMorphDelta = (keys: string[], amount: number, cap = 0.7) => {
      const clamped = THREE.MathUtils.clamp(amount, 0, cap);
      for (const k of keys) {
        if (dict[k] !== undefined) {
          inf[dict[k]] = clamped;
          obj.userData.__sculptBaseKeys[k] = clamped;
        }
      }
    };

    const cheekAmt = p.cheekFullness > 0 ? p.cheekFullness * 0.45 : 0;
    const cheekWarm = p.cheekFullness > 0.25 ? (p.cheekFullness - 0.25) * 0.32 : 0;
    const puffAmt = p.lipFullness > 0 ? p.lipFullness * 0.42 : 0;
    const browUp = p.browIntensity < 0 ? Math.abs(p.browIntensity) * 0.55 : 0;
    const browDown = p.browIntensity > 0 ? p.browIntensity * 0.55 : 0;
    const eyeWideAmt = p.eyeSize > 1.02 ? (p.eyeSize - 1) * 1.65 : 0;
    const eyeSquintAmt = p.eyeSize < 0.98 ? (1 - p.eyeSize) * 1.5 : 0;
    const jawFwdAmt = p.jawWidth > 1.05 ? (p.jawWidth - 1.05) * 1.6 : 0;
    const jawCompAmt = p.jawWidth < 0.95 ? (0.95 - p.jawWidth) * 1.6 : 0;

    applyMorphDelta(['AK_06_CheekPuff', 'cheekPuff', 'CheekPuff'], cheekAmt);
    applyMorphDelta(['AK_07_CheekSquintLeft', 'AK_08_CheekSquintRight', 'cheekSquintLeft', 'cheekSquintRight'], cheekWarm, 0.4);
    applyMorphDelta(['AK_38_MouthPucker', 'h_expressions.Kiss_h', 'mouthPucker'], puffAmt, 0.38);
    applyMorphDelta(['AK_03_BrowInnerUp', 'AK_04_BrowOuterUpLeft', 'AK_05_BrowOuterUpRight', 'h_expressions.LbrowUp_h', 'h_expressions.RbrowUp_h', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight'], browUp);
    applyMorphDelta(['AK_01_BrowDownLeft', 'AK_02_BrowDownRight', 'h_expressions.LbrowDown_h', 'h_expressions.RbrowDown_h', 'browDownLeft', 'browDownRight'], browDown);
    applyMorphDelta(['AK_21_EyeWideLeft', 'AK_22_EyeWideRight', 'h_expressions.LeyeOpen_h', 'h_expressions.ReyeOpen_h', 'eyeWideLeft', 'eyeWideRight'], eyeWideAmt);
    applyMorphDelta(['Face_Blendshape.Fcl_EYE_Surprised', 'Fcl_EYE_Surprised'], eyeWideAmt, 0.48);
    applyMorphDelta(['AK_19_EyeSquintLeft', 'AK_20_EyeSquintRight', 'h_expressions.Lsquint_h', 'h_expressions.Rsquint_h', 'eyeSquintLeft', 'eyeSquintRight'], eyeSquintAmt);
    applyMorphDelta(['AK_23_JawForward', 'h_expressions.JawFront_h'], jawFwdAmt, 0.45);
    applyMorphDelta(['h_expressions.JawCompress_h'], jawCompAmt, 0.45);
  });

  root.updateMatrixWorld?.(true);
}

export interface MaterialCustomizationContext {
  baseVrmUrl?: string;
  isRocketboxModel?: boolean;
  isValidModel?: boolean;
  isPlatinumBust?: boolean;
}

export function applyAvatarAppearanceMaterials(
  root: any,
  rawProfile?: Partial<AvatarCustomizationProfile> | null,
  ctx: MaterialCustomizationContext = {}
): void {
  if (!root) return;
  const p = normalizeAvatarCustomization(rawProfile);
  const baseUrl = String(ctx.baseVrmUrl || '');
  const isRocketboxModel = Boolean(
    ctx.isRocketboxModel ||
      root.userData?.isRocketbox ||
      baseUrl.includes('/avatars/enterprise/') ||
      baseUrl.includes('/avatars/everyday/')
  );
  const isValidModel = Boolean(
    ctx.isValidModel ||
      root.getObjectByName?.('H_DDS_HighRes') ||
      root.getObjectByName?.('h_wig')
  );
  const customHairReplacesWig = p.hairStyle && p.hairStyle !== 'default';

  // Toggle native VALID wig mesh cleanly when a custom 3D hairstyle is selected
  const wigObj = root.getObjectByName?.('h_wig');
  if (wigObj) {
    wigObj.visible = !customHairReplacesWig;
  }

  root.traverse?.((child: any) => {
    if (!child.isMesh || !child.material) return;
    // Skip procedural wardrobe attachment meshes — they already use exact requested colors
    let cur = child;
    while (cur) {
      if (cur.userData?.__isWardrobeAttachment) return;
      cur = cur.parent;
    }

    const meshName = (child.name || '').toLowerCase();
    const mats = Array.isArray(child.material) ? child.material : [child.material];

    if (baseUrl.includes('sculpt-bust')) {
      mats.forEach((mat: any) => {
        if (!mat || !mat.color) return;
        if (ctx.isPlatinumBust) {
          mat.color.set('#d8e1ec');
          if ('metalness' in mat) mat.metalness = 0.78;
          if ('roughness' in mat) mat.roughness = 0.22;
          if (mat.emissive) mat.emissive.set('#0f172a');
        } else {
          mat.color.set('#d6b25e');
          if ('metalness' in mat) mat.metalness = 0.62;
          if ('roughness' in mat) mat.roughness = 0.28;
          if (mat.emissive) mat.emissive.set('#1e293b');
        }
      });
      return;
    }

    if (
      isRocketboxModel &&
      !isValidModel &&
      !p.clothingColor &&
      !p.hairColor &&
      !p.eyeColor &&
      !p.skinTone &&
      !p.lipColor
    ) {
      // Still ensure we restore original colors if previously tinted
      mats.forEach((mat: any) => {
        if (mat?.userData?.__origColor && mat.color) mat.color.copy(mat.userData.__origColor);
        if (mat?.userData?.__origLit && mat.uniforms?.litFactor?.value) {
          mat.uniforms.litFactor.value.copy(mat.userData.__origLit);
        }
      });
      return;
    }

    mats.forEach((mat: any) => {
      if (!mat) return;
      const matName = (mat.name || '').toLowerCase();
      const label = `${matName} ${meshName}`;
      if (!mat.userData) mat.userData = {};
      if (mat.color && !mat.userData.__origColor) {
        mat.userData.__origColor = mat.color.clone();
      }
      if (mat.uniforms?.litFactor?.value && !mat.userData.__origLit) {
        mat.userData.__origLit = mat.uniforms.litFactor.value.clone();
      }

      const setTint = (hex: string, blendStrength = 1.0) => {
        const targetColor = new THREE.Color(hex);
        if (blendStrength < 0.99 && mat.userData.__origColor) {
          targetColor.copy(mat.userData.__origColor).lerp(new THREE.Color(hex), blendStrength);
        }
        if (mat.color && typeof mat.color.copy === 'function') mat.color.copy(targetColor);
        if (mat.uniforms?.litFactor?.value && typeof mat.uniforms.litFactor.value.copy === 'function') {
          mat.uniforms.litFactor.value.copy(targetColor);
        }
      };

      const restoreOrig = () => {
        if (mat.userData.__origColor && mat.color) mat.color.copy(mat.userData.__origColor);
        if (mat.userData.__origLit && mat.uniforms?.litFactor?.value) {
          mat.uniforms.litFactor.value.copy(mat.userData.__origLit);
        }
      };

      const isValidSharedBody = isValidModel && (matName === '_body' || meshName === 'h_dds_highres');
      const isEyeWhiteOrHighlight = /(eyewhite|sclera|highlight|eyeline|gland|lash)/.test(label);
      const isLip = /(mouth|lip)/.test(label) && !/(teeth|tongue|cloth|outfit|shirt)/.test(label);
      const isEye =
        !isEyeWhiteOrHighlight &&
        !isValidSharedBody &&
        /(iris|pupil|eye)/.test(label) &&
        !/(brow|lash|eyeline|gland)/.test(label);
      const isHair = /(hair|kami|fur|bangs|ponytail|brow|beard|mustache|wig|opacity)/.test(label);
      const isSkinOrFace =
        !isHair &&
        !isEye &&
        !isEyeWhiteOrHighlight &&
        !isLip &&
        !/(cloth|outfit|shirt|suit|coat|pants|dress|skirt|shoe|boot|onepiece|top|bottom|wear|huku|jacket|hoodie|vest|uniform|armor)/.test(
          label
        ) &&
        (/(skin|face|head|flesh)/.test(label) || isValidSharedBody);
      const isClothing =
        !isValidSharedBody &&
        !isSkinOrFace &&
        !isHair &&
        !isEye &&
        !isEyeWhiteOrHighlight &&
        !isLip &&
        /(wear|huku|cloth|outfit|top|bottom|onepiece|jacket|shirt|suit|coat|pants|dress|skirt|shoe|boot|hoodie|sleeve|torso|vest|uniform|armor|body)/.test(
          label
        );

      if (isClothing) {
        if (p.clothingColor) setTint(p.clothingColor, 0.92);
        else restoreOrig();
      } else if (isHair) {
        if (p.hairColor) setTint(p.hairColor, 1.0);
        else restoreOrig();
      } else if (isEye) {
        if (p.eyeColor) setTint(p.eyeColor, 1.0);
        else restoreOrig();
      } else if (isLip) {
        if (p.lipColor) setTint(p.lipColor, 0.82);
        else restoreOrig();
      } else if (isSkinOrFace) {
        if (p.skinTone) setTint(p.skinTone, isValidSharedBody ? 0.58 : 0.72);
        else restoreOrig();
      }
    });
  });
}

// Per-Avatar Customization Storage (safe client-side persistence across sessions)
export const AVATAR_CUSTOMIZATION_STORAGE_KEY = 'sentaient_avatar_customization_v1';

export function loadAvatarCustomizationMap(): Record<string, AvatarCustomizationProfile> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(AVATAR_CUSTOMIZATION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, AvatarCustomizationProfile> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object') {
        out[k] = normalizeAvatarCustomization(v as Partial<AvatarCustomizationProfile>);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function loadAvatarCustomizationForId(
  avatarId: string,
  presetDefaults?: Partial<AvatarCustomizationProfile> | null
): AvatarCustomizationProfile {
  const map = loadAvatarCustomizationMap();
  const saved = map[avatarId];
  return saved ? mergeAvatarCustomization(presetDefaults, saved) : mergeAvatarCustomization(presetDefaults);
}

export function saveAvatarCustomizationForId(
  avatarId: string,
  profile: Partial<AvatarCustomizationProfile>
): AvatarCustomizationProfile {
  const normalized = normalizeAvatarCustomization(profile);
  if (typeof window !== 'undefined' && window.localStorage && avatarId) {
    try {
      const map = loadAvatarCustomizationMap();
      map[avatarId] = normalized;
      window.localStorage.setItem(AVATAR_CUSTOMIZATION_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore storage quota errors
    }
  }
  return normalized;
}
