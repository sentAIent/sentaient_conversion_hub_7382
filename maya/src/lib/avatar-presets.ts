export type AvatarStyleCategory =
  | 'realistic'
  | 'robot'
  | 'cyber'
  | 'hologram-orb'
  | 'sculpture'
  | 'anime';

export interface AvatarPresetOption {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  styleCategory: AvatarStyleCategory;
  gender: 'male' | 'female' | 'neutral';
  defaultVoice: string;
  defaultHairColor?: string;
  description: string;
  vrmPath: string;
  backdropId?: 'hologram' | 'zen' | 'cyberpunk' | 'library';
  accentClass: string;
  swatchHex: string;
}

export const AVATAR_PRESET_OPTIONS: AvatarPresetOption[] = [
  {
    id: '/avatars/vrm1-sample.vrm',
    name: 'Angle (VRM 1.0)',
    subtitle: 'Expressive 3D Companion',
    badge: 'VRM 1.0',
    styleCategory: 'anime',
    gender: 'female',
    defaultVoice: 'Algenib',
    defaultHairColor: '#2b1d14',
    description: 'Expressive VRM 1.0 female companion with dark hair, relaxed natural posture, vowel viseme lip-sync, natural blinking, and spring-bone hair physics.',
    vrmPath: '/avatars/vrm1-sample.vrm',
    backdropId: 'library',
    accentClass: 'from-amber-400 to-orange-500',
    swatchHex: '#f59e0b',
  },
  {
    id: '/avatars/realistic-male.glb',
    name: 'Marcus (Realistic 3D)',
    subtitle: 'Photorealistic 3D Human Male',
    badge: 'Realistic Male',
    styleCategory: 'realistic',
    gender: 'male',
    defaultVoice: 'Puck',
    description: 'Refined realistic 3D human male with natural blonde hair and facial hair, executive styling, ARKit blendshape lip-sync, and head-tracking.',
    vrmPath: '/avatars/realistic-male.glb?v=blonde2',
    backdropId: 'hologram',
    accentClass: 'from-blue-500 to-indigo-600',
    swatchHex: '#3b82f6',
  },
  {
    id: '/avatars/robot-expressive.glb',
    name: 'BEMO (3D Robot)',
    subtitle: 'Pixar-Style Animated Droid',
    badge: '3D Robot',
    styleCategory: 'robot',
    gender: 'neutral',
    defaultVoice: 'Puck',
    description: 'Expressive 3D robot with facial morph targets (Surprised, Angry, Sad) and skeletal animations (Idle, Wave, ThumbsUp, Yes).',
    vrmPath: '/avatars/robot-expressive.glb',
    backdropId: 'hologram',
    accentClass: 'from-yellow-400 to-amber-500',
    swatchHex: '#facc15',
  },
  {
    id: '/avatars/cyber-xbot.glb',
    name: 'Nexus-X (Cyber Android)',
    subtitle: 'Sophisticated Off-White Android',
    badge: 'Cyber Android',
    styleCategory: 'cyber',
    gender: 'neutral',
    defaultVoice: 'Zephyr',
    description: 'Sophisticated humanoid robot in polished ceramic off-white with sleek graphite joints, friendly digital OLED eyes, expressive smile, and head tracking.',
    vrmPath: '/avatars/cyber-xbot.glb',
    backdropId: 'hologram',
    accentClass: 'from-slate-100 to-cyan-500',
    swatchHex: '#f1f5f9',
  },
  {
    id: 'procedural://neural-orb',
    name: 'Aether (Neural AI Orb)',
    subtitle: 'Jarvis-Style Hologram Core',
    badge: 'AI Hologram',
    styleCategory: 'hologram-orb',
    gender: 'neutral',
    defaultVoice: 'Aoede',
    description: 'Non-humanoid 3D volumetric plasma intelligence with counter-rotating gyroscopic rings and real-time audio-reactive geometry.',
    vrmPath: 'procedural://neural-orb',
    backdropId: 'hologram',
    accentClass: 'from-cyan-400 to-blue-500',
    swatchHex: '#00ffcc',
  },
  {
    id: '/avatars/sculpt-bust.glb',
    name: 'Socrates (3D Sculpture)',
    subtitle: 'Classical Gilded Bronze Bust',
    badge: '3D Sculpture',
    styleCategory: 'sculpture',
    gender: 'male',
    defaultVoice: 'Charon',
    description: 'Photogrammetric 3D sculpted philosopher bust rendered in gilded bronze-marble for wisdom, history, and deep research.',
    vrmPath: '/avatars/sculpt-bust.glb',
    backdropId: 'library',
    accentClass: 'from-amber-300 to-yellow-600',
    swatchHex: '#eab308',
  },
  {
    id: '/avatars/avatar-sample-a.vrm',
    name: 'Maya (Anime VRM)',
    subtitle: 'Expressive VTuber Companion',
    badge: 'Anime VRM',
    styleCategory: 'anime',
    gender: 'female',
    defaultVoice: 'Algenib',
    description: 'High-detail VRoid humanoid character with vowel viseme lip-sync, natural blinking, and spring-bone hair physics.',
    vrmPath: '/avatars/avatar-sample-a.vrm',
    backdropId: 'zen',
    accentClass: 'from-cyan-400 to-teal-500',
    swatchHex: '#22d3ee',
  },
  {
    id: '/avatars/realistic-soldier.glb',
    name: 'Kai (Tactical 3D)',
    subtitle: 'Executive Field Strategist',
    badge: 'Realistic 3D',
    styleCategory: 'realistic',
    gender: 'male',
    defaultVoice: 'Fenrir',
    description: 'Realistic 3D tactical strategist character with natural idle stance, head tracking, and analytical discourse.',
    vrmPath: '/avatars/realistic-soldier.glb',
    backdropId: 'library',
    accentClass: 'from-blue-400 to-indigo-500',
    swatchHex: '#60a5fa',
  },
  {
    id: '/avatars/avatar-sample-d.vrm',
    name: 'Astra (Stylized VRM)',
    subtitle: 'Sleek Sci-Fi Companion',
    badge: 'Anime VRM',
    styleCategory: 'anime',
    gender: 'female',
    defaultVoice: 'Aoede',
    description: 'Sleek stylized VRoid humanoid companion with vowel viseme lip-sync, natural blinking, and relaxed posture.',
    vrmPath: '/avatars/avatar-sample-d.vrm',
    backdropId: 'cyberpunk',
    accentClass: 'from-teal-400 to-emerald-600',
    swatchHex: '#34d399',
  },
  {
    id: '/avatars/avatar-sample-c.vrm',
    name: 'Kael (Cyber Guardian VRM)',
    subtitle: 'Stylized Tactical Strategist',
    badge: 'Cyber VRM',
    styleCategory: 'anime',
    gender: 'male',
    defaultVoice: 'Charon',
    description: 'Stylized VRM companion with sharp cybernetic styling, full vowel lip-sync, natural blinking, and spring-bone physics.',
    vrmPath: '/avatars/avatar-sample-c.vrm',
    backdropId: 'cyberpunk',
    accentClass: 'from-emerald-500 to-slate-900',
    swatchHex: '#10b981',
  },
  {
    id: '/avatars/alicia-solid.vrm',
    name: 'Alicia (Solid VRM)',
    subtitle: 'Classic Japanese VTuber',
    badge: 'Classic Anime',
    styleCategory: 'anime',
    gender: 'female',
    defaultVoice: 'Aoede',
    description: 'Iconic Japanese anime companion featuring flowing twin-tail hair physics, expressive emotive eyes, and charming conversational warmth.',
    vrmPath: '/avatars/alicia-solid.vrm',
    backdropId: 'zen',
    accentClass: 'from-rose-400 to-pink-500',
    swatchHex: '#fb7185',
  },
  {
    id: '/avatars/avatar-sample-b.vrm',
    name: 'Kuro (Cyberpunk VRM)',
    subtitle: 'Neo-Tokyo Street Hacker',
    badge: 'Cyberpunk Anime',
    styleCategory: 'anime',
    gender: 'male',
    defaultVoice: 'Fenrir',
    description: 'Stylized streetwear hacker companion from Neo-Tokyo with dark cyber aesthetics, sharp wit, and agile technical discourse.',
    vrmPath: '/avatars/avatar-sample-b.vrm',
    backdropId: 'cyberpunk',
    accentClass: 'from-fuchsia-500 to-purple-600',
    swatchHex: '#c084fc',
  },
  {
    id: 'procedural://quantum-chronos',
    name: 'Chronos (Quantum Tesseract)',
    subtitle: '4D Relativistic Hypercore',
    badge: 'Quantum AI',
    styleCategory: 'hologram-orb',
    gender: 'neutral',
    defaultVoice: 'Zephyr',
    description: 'Procedural 4D hypercube quantum core with nested tesseract wireframes, relativistic golden-violet plasma flares, and audio-reactive time dilation.',
    vrmPath: 'procedural://quantum-chronos',
    backdropId: 'hologram',
    accentClass: 'from-amber-400 to-purple-600',
    swatchHex: '#d946ef',
  },
];

export function getAvatarPresetById(mayaUrl?: string): AvatarPresetOption | undefined {
  if (!mayaUrl) return AVATAR_PRESET_OPTIONS[0];
  const normalized = mayaUrl.split('#')[0].replace(/^\/maya\//, '/');
  if (normalized === '/avatars/companion.vrm' || normalized === 'avatars/companion.vrm') {
    return AVATAR_PRESET_OPTIONS[6];
  }
  if (normalized === '/avatars/realistic-michelle.glb' || normalized === 'avatars/realistic-michelle.glb') {
    return AVATAR_PRESET_OPTIONS[0];
  }
  return AVATAR_PRESET_OPTIONS.find(
    (p) =>
      p.id === mayaUrl ||
      p.id === normalized ||
      p.vrmPath === mayaUrl ||
      p.vrmPath === normalized ||
      p.vrmPath.split('?')[0] === normalized
  );
}
