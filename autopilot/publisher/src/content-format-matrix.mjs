import fs from 'fs';
import path from 'path';
import { REPO_ROOT } from './env.mjs';
import { MAYA_AVATAR_ROSTER, COUNCIL_SEATS } from './maya-avatars.mjs';

export const FOCUS_8_BRANDS = [
  'icebreaker',
  'mindwave',
  'autopilot',
  'maya',
  'sphinx',
  'interstellar',
  'legaleagle',
  'sentaient',
];

export const REEL_VIDEO_FORMATS = new Set([
  'editorial_motion_reel',
  'product_demo_reel',
  'vertical_avatar_reel',
  'ugc_avatar_reel',
  'founder_dispatch_reel',
  'bts_team_reel',
  'council_debate_reel',
  'dual_avatar_skit_reel',
]);

export function isReelVideoFormat(formatId = '') {
  return REEL_VIDEO_FORMATS.has(String(formatId || '').trim().toLowerCase());
}

export const AVATAR_LED_REEL_FORMATS = new Set([
  'ugc_avatar_reel',
  'founder_dispatch_reel',
  'bts_team_reel',
  'council_debate_reel',
  'dual_avatar_skit_reel',
]);

export function isAvatarLedReelFormat(formatId = '') {
  return AVATAR_LED_REEL_FORMATS.has(String(formatId || '').trim().toLowerCase());
}

export const EVERYDAY_UGC_AVATARS = [
  {
    id: 'everyday_barista',
    name: 'Maya K.',
    shortName: 'Maya K.',
    roleTitle: 'Coffee Shop Regular',
    thumbAsset: 'public/avatars/thumbs/everyday-barista.png',
    voiceName: 'Laomedeia',
    brandIds: ['icebreaker', 'maya'],
  },
  {
    id: 'everyday_runner',
    name: 'Jordan R.',
    shortName: 'Jordan R.',
    roleTitle: 'Morning Runner',
    thumbAsset: 'public/avatars/thumbs/everyday-runner.png',
    voiceName: 'Puck',
    brandIds: ['icebreaker', 'mindwave', 'elevate'],
  },
  {
    id: 'everyday_gradstudent',
    name: 'Priya S.',
    shortName: 'Priya S.',
    roleTitle: 'Grad Student',
    thumbAsset: 'public/avatars/thumbs/everyday-gradstudent.png',
    voiceName: 'Leda',
    brandIds: ['icebreaker', 'maya', 'mindwave'],
  },
  {
    id: 'everyday_photographer',
    name: 'Carlos V.',
    shortName: 'Carlos V.',
    roleTitle: 'Street Photographer',
    thumbAsset: 'public/avatars/thumbs/everyday-photographer.png',
    voiceName: 'Fenrir',
    brandIds: ['icebreaker', 'autopilot'],
  },
  {
    id: 'everyday_founder',
    name: 'Alex M.',
    shortName: 'Alex M.',
    roleTitle: 'Founder & Builder',
    thumbAsset: 'public/avatars/thumbs/everyday-founder.png',
    voiceName: 'Algenib',
    brandIds: ['sentaient', 'autopilot', 'legaleagle', 'liquid'],
  },
  {
    id: 'everyday_architect',
    name: 'Devon H.',
    shortName: 'Devon H.',
    roleTitle: 'Principal Architect',
    thumbAsset: 'public/avatars/thumbs/everyday-architect.png',
    voiceName: 'Orus',
    brandIds: ['legaleagle', 'sphinx'],
  },
  {
    id: 'everyday_craftsman',
    name: 'Sam T.',
    shortName: 'Sam T.',
    roleTitle: 'Independent Contractor',
    thumbAsset: 'public/avatars/thumbs/everyday-craftsman.png',
    voiceName: 'Fenrir',
    brandIds: ['legaleagle', 'liquid'],
  },
  {
    id: 'everyday_yoga',
    name: 'Elena P.',
    shortName: 'Elena P.',
    roleTitle: 'Wellness Instructor',
    thumbAsset: 'public/avatars/thumbs/everyday-yoga.png',
    voiceName: 'Despina',
    brandIds: ['mindwave', 'maya'],
  },
  {
    id: 'everyday_nurse',
    name: 'Tessa L.',
    shortName: 'Tessa L.',
    roleTitle: 'ICU Nurse',
    thumbAsset: 'public/avatars/thumbs/everyday-nurse.png',
    voiceName: 'Sulafat',
    brandIds: ['mindwave', 'sphinx'],
  },
  {
    id: 'everyday_musician',
    name: 'Mina D.',
    shortName: 'Mina D.',
    roleTitle: 'Sound Producer',
    thumbAsset: 'public/avatars/thumbs/everyday-musician.png',
    voiceName: 'Despina',
    brandIds: ['mindwave', 'interstellar'],
  },
  {
    id: 'everyday_engineer',
    name: 'Kenji W.',
    shortName: 'Kenji W.',
    roleTitle: 'Systems Engineer',
    thumbAsset: 'public/avatars/thumbs/everyday-engineer.png',
    voiceName: 'Charon',
    brandIds: ['sphinx', 'interstellar', 'matrix', 'lightspeed'],
  },
  {
    id: 'everyday_snowboarder',
    name: 'Kai B.',
    shortName: 'Kai B.',
    roleTitle: 'Backcountry Rider',
    thumbAsset: 'public/avatars/thumbs/everyday-snowboarder.png',
    voiceName: 'Puck',
    brandIds: ['sphinx', 'elevate'],
  },
  {
    id: 'everyday_parent',
    name: 'Hannah G.',
    shortName: 'Hannah G.',
    roleTitle: 'Family Organizer',
    thumbAsset: 'public/avatars/thumbs/everyday-parent.png',
    voiceName: 'Kore',
    brandIds: ['sphinx', 'maya'],
  },
  {
    id: 'everyday_designer',
    name: 'Chloe N.',
    shortName: 'Chloe N.',
    roleTitle: 'Brand Designer',
    thumbAsset: 'public/avatars/thumbs/everyday-designer.png',
    voiceName: 'Zephyr',
    brandIds: ['autopilot', 'maya', 'sentaient'],
  },
  {
    id: 'everyday_teacher',
    name: 'Nora F.',
    shortName: 'Nora F.',
    roleTitle: 'Educator',
    thumbAsset: 'public/avatars/thumbs/everyday-teacher.png',
    voiceName: 'Leda',
    brandIds: ['maya', 'mindwave'],
  },
  {
    id: 'everyday_skateboarder',
    name: 'Leo C.',
    shortName: 'Leo C.',
    roleTitle: 'Indie Gamer',
    thumbAsset: 'public/avatars/thumbs/everyday-skateboarder.png',
    voiceName: 'Puck',
    brandIds: ['interstellar', 'elevate'],
  },
];

export const CONTENT_FORMAT_PLAYBOOK = {
  ugc_avatar_reel: {
    id: 'ugc_avatar_reel',
    label: 'Everyday UGC Problem → Relief Reel',
    badge: 'REAL USE CASE • UGC',
    castType: 'everyday_ugc',
    targetMixPercent: 20,
    idealUseCases: [
      'First-person problem solved in a relatable real-life moment',
      'Concrete time saved, money saved, or stress removed',
      'Quick cutaway to live inside-app proof',
    ],
    scriptStructure: 'POV pain hook -> live app proof cutaway -> tangible outcome + keyword comment CTA',
    isVideo: true,
  },
  founder_dispatch_reel: {
    id: 'founder_dispatch_reel',
    label: 'Founder Dispatch / Coming Soon',
    badge: 'FOUNDER DISPATCH',
    castType: 'founder',
    targetMixPercent: 12,
    idealUseCases: [
      'High-level product thesis and contrarian industry takes',
      'Building an autonomous AI company in public',
      'Coming soon previews, launches, and pricing philosophy',
    ],
    scriptStructure: 'Bold founder thesis or teaser -> candid insight -> comment question',
    isVideo: true,
  },
  bts_team_reel: {
    id: 'bts_team_reel',
    label: 'Behind-the-Scenes Team Reel',
    badge: 'BEHIND THE SCENES',
    castType: 'team_employee',
    targetMixPercent: 12,
    idealUseCases: [
      'How we engineered a hard feature under the hood',
      'Product craft decisions and QA standards',
      'Department-level shipping logs (CTO, Scientist, Legal, CMO, Community)',
    ],
    scriptStructure: 'Insider build hook -> technical/craft proof beat -> builder takeaway',
    isVideo: true,
  },
  product_demo_reel: {
    id: 'product_demo_reel',
    label: '16s Live In-App Product Demo Reel',
    badge: 'LIVE DEMO TOUR',
    castType: 'product_ui',
    targetMixPercent: 14,
    idealUseCases: [
      'Show-don’t-tell multi-screen interactive product tours',
      'Visually rich apps (Maya 3D avatar, Sphinx 3D satellite map, Legal Eagle)',
    ],
    scriptStructure: 'Outcome cover -> multi-screen 16s live UI tour -> CTA endcard',
    isVideo: true,
  },
  council_debate_reel: {
    id: 'council_debate_reel',
    label: '4-Voice AI Council Debate',
    badge: '4-VOICE COUNCIL',
    castType: 'council_4',
    targetMixPercent: 8,
    idealUseCases: [
      'Polarizing industry debates that spark comment threads',
      'Multi-perspective breakdown (Visionary, Realist, Contrarian, User Advocate)',
    ],
    scriptStructure: '4 rapid color-coded seat takes -> cliffhanger poll CTA',
    isVideo: true,
  },
  dual_avatar_skit_reel: {
    id: 'dual_avatar_skit_reel',
    label: 'Skeptic vs. Believer Dual Skit',
    badge: 'SKEPTIC VS BELIEVER',
    castType: 'dual_ugc_skit',
    targetMixPercent: 5,
    idealUseCases: [
      'Crushing top buyer objections naturally through dialogue',
      'Zero-download browser proof moments',
    ],
    scriptStructure: 'Skeptic doubt -> Believer live proof -> Reaction + CTA',
    isVideo: true,
  },
  editorial_carousel: {
    id: 'editorial_carousel',
    label: 'Old Way vs New Way / Playbook Carousel',
    badge: '5-SLIDE PLAYBOOK',
    castType: 'editorial_graphic',
    targetMixPercent: 14,
    idealUseCases: [
      'High-save educational playbooks and cost breakdowns',
      'Side-by-side Old Way vs New Way proof spreads',
    ],
    scriptStructure: 'Bold hook cover -> Old vs New -> 3 steps -> CTA closer',
    isVideo: false,
  },
  editorial_motion_reel: {
    id: 'editorial_motion_reel',
    label: 'Editorial Kinetic Motion Reel',
    badge: 'EDITORIAL REEL',
    castType: 'editorial_motion',
    targetMixPercent: 5,
    idealUseCases: [
      'Fast-paced kinetic typography storytelling for cold reach',
    ],
    scriptStructure: 'Pattern interrupt -> 3 proof beats -> seamless loop CTA',
    isVideo: true,
  },
  data_stat_card: {
    id: 'data_stat_card',
    label: 'Contrarian Stat / Comparison Card',
    badge: 'DATA & PROOF',
    castType: 'editorial_graphic',
    targetMixPercent: 4,
    idealUseCases: [
      'Grid-stopping stat posters and side-by-side comparisons',
    ],
    scriptStructure: 'Single undeniable stat + sharp takeaway',
    isVideo: false,
  },
  visual_bento_showcase: {
    id: 'visual_bento_showcase',
    label: 'Bento Feature Grid',
    badge: 'FEATURE OVERVIEW',
    castType: 'editorial_graphic',
    targetMixPercent: 3,
    idealUseCases: [
      'Scannable multi-feature product summary cards',
    ],
    scriptStructure: '4-tile capability grid + single clear CTA',
    isVideo: false,
  },
  editorial_poster: {
    id: 'editorial_poster',
    label: 'Editorial Manifesto Poster',
    badge: 'MANIFESTO',
    castType: 'editorial_graphic',
    targetMixPercent: 3,
    idealUseCases: [
      'Brand authority quotes and aesthetic feed polarity alternation',
    ],
    scriptStructure: 'Provocative 6-word truth + concise subtitle',
    isVideo: false,
  },
};

const BTS_EMPLOYEE_BY_BRAND = {
  icebreaker: 'nadia_al_mansoor',
  legaleagle: 'julian_mercer',
  sphinx: 'elena_rostova',
  maya: 'dr_maya_lin',
  mindwave: 'dr_maya_lin',
  autopilot: 'claire_beaumont',
  interstellar: 'david_chen',
  sentaient: 'richard_thorne',
  elevate: 'david_chen',
  liquid: 'marcus_cole',
  lightspeed: 'elena_rostova',
  matrix: 'elena_rostova',
  contangoquant: 'alexander_sterling',
  fantasyquant: 'david_chen',
  pyramid: 'victoria_vance',
};

const CLEAN_PORTRAIT_BY_EMPLOYEE = {
  richard_thorne: 'public/avatars/thumbs/everyday-founder.png',
  claire_beaumont: 'public/avatars/thumbs/everyday-designer.png',
  dr_maya_lin: 'public/avatars/thumbs/everyday-counselor.png',
  elena_rostova: 'public/avatars/thumbs/everyday-barista.png',
  julian_mercer: 'public/avatars/thumbs/everyday-architect.png',
  victoria_vance: 'public/avatars/thumbs/everyday-teacher.png',
  alexander_sterling: 'public/avatars/thumbs/everyday-retiree.png',
  marcus_cole: 'public/avatars/thumbs/everyday-bookseller.png',
  david_chen: 'public/avatars/thumbs/everyday-engineer.png',
  nadia_al_mansoor: 'public/avatars/thumbs/everyday-gradstudent.png',
};

function enrichAvatarAsset(avatar) {
  if (!avatar) return null;
  const rawRel = avatar.thumbAsset || 'public/avatars/thumbs/everyday-founder.png';
  // Never emit legacy T-pose/A-pose enterprise thumbnails in rendered social Reels
  const rel =
    rawRel.includes('/enterprise/thumbs/') && CLEAN_PORTRAIT_BY_EMPLOYEE[avatar.id]
      ? CLEAN_PORTRAIT_BY_EMPLOYEE[avatar.id]
      : rawRel;
  const abs = path.join(REPO_ROOT, rel);
  const exists = fs.existsSync(abs);
  return {
    ...avatar,
    thumbAsset: rel,
    thumbAbsPath: abs,
    assetExists: exists,
  };
}

export function castAvatarForFormat({
  brandId = 'sentaient',
  postFormat = 'ugc_avatar_reel',
  seed = 0,
} = {}) {
  const normBrand = String(brandId || 'sentaient').toLowerCase().replace(/[^a-z0-9]/g, '');
  const fmt = String(postFormat || 'ugc_avatar_reel').toLowerCase();
  const safeSeed = Math.abs(Math.round(Number(seed) || 0));

  if (fmt === 'founder_dispatch_reel') {
    const founderUgc = EVERYDAY_UGC_AVATARS.find((a) => a.id === 'everyday_founder');
    const ceoEnterprise = MAYA_AVATAR_ROSTER.find((a) => a.id === 'richard_thorne');
    const chosen = safeSeed % 2 === 0 ? founderUgc : (ceoEnterprise || founderUgc);
    return {
      castType: 'founder',
      badgeLabel: 'FOUNDER DISPATCH',
      formatId: fmt,
      primary: enrichAvatarAsset({ ...chosen, roleTitle: 'Founder & CEO' }),
      secondary: null,
      seats: [],
    };
  }

  if (fmt === 'bts_team_reel') {
    const preferredId = BTS_EMPLOYEE_BY_BRAND[normBrand];
    const primaryEmp =
      MAYA_AVATAR_ROSTER.find((a) => a.id === preferredId) ||
      MAYA_AVATAR_ROSTER.find((a) => (a.brandIds || []).includes(normBrand)) ||
      MAYA_AVATAR_ROSTER[0];
    return {
      castType: 'team_employee',
      badgeLabel: 'BEHIND THE SCENES',
      formatId: fmt,
      primary: enrichAvatarAsset(primaryEmp),
      secondary: null,
      seats: [],
    };
  }

  if (fmt === 'council_debate_reel') {
    const enrichedSeats = COUNCIL_SEATS.map((seat) => {
      const emp = MAYA_AVATAR_ROSTER.find((a) => a.id === seat.avatarId) || MAYA_AVATAR_ROSTER[0];
      return {
        ...seat,
        avatar: enrichAvatarAsset(emp),
      };
    });
    return {
      castType: 'council_4',
      badgeLabel: '4-VOICE AI COUNCIL',
      formatId: fmt,
      primary: enrichedSeats[0].avatar,
      secondary: enrichedSeats[1]?.avatar || null,
      seats: enrichedSeats,
    };
  }

  if (fmt === 'dual_avatar_skit_reel') {
    const matched = EVERYDAY_UGC_AVATARS.filter((a) => (a.brandIds || []).includes(normBrand));
    const pool = matched.length >= 2 ? matched : EVERYDAY_UGC_AVATARS;
    const primaryIdx = safeSeed % pool.length;
    const secondaryIdx = (primaryIdx + 1) % pool.length;
    const primary = enrichAvatarAsset(pool[primaryIdx]);
    const secondary = enrichAvatarAsset(pool[secondaryIdx]);
    return {
      castType: 'dual_ugc_skit',
      badgeLabel: 'SKEPTIC VS BELIEVER',
      formatId: fmt,
      primary,
      secondary,
      seats: [],
    };
  }

  // Default: Everyday UGC Problem -> Relief avatar
  const matched = EVERYDAY_UGC_AVATARS.filter((a) => (a.brandIds || []).includes(normBrand));
  const pool = matched.length > 0 ? matched : EVERYDAY_UGC_AVATARS;
  const primary = enrichAvatarAsset(pool[safeSeed % pool.length]);
  return {
    castType: 'everyday_ugc',
    badgeLabel: 'REAL USE CASE • UGC',
    formatId: fmt,
    primary,
    secondary: null,
    seats: [],
  };
}

export function buildFormatCreativePromptDirective({
  postFormat = 'ugc_avatar_reel',
  brandMeta = {},
  cast = null,
} = {}) {
  const brandName = brandMeta?.name || 'SentAIent';
  const fmt = String(postFormat || '').toLowerCase();
  const speaker = cast?.primary?.shortName || cast?.primary?.name || 'our presenter';
  const role = cast?.primary?.roleTitle || '';

  if (fmt === 'ugc_avatar_reel') {
    return `FORMAT: EVERYDAY UGC PROBLEM -> RELIEF REEL (Presenter: ${speaker}, ${role}). Write in natural, relatable first-person language showing a specific real-life problem ${brandName} solved, time/money/stress saved, and end with a tangible result + keyword comment CTA.`;
  }
  if (fmt === 'founder_dispatch_reel') {
    return `FORMAT: FOUNDER DISPATCH / VISION & COMING SOON (Presenter: ${speaker}, Founder & CEO). Share a candid, high-level founder thesis, a building-in-public lesson, or a teaser for what is shipping next at ${brandName}. End with a sharp question that invites smart replies.`;
  }
  if (fmt === 'bts_team_reel') {
    return `FORMAT: BEHIND-THE-SCENES TEAM REEL (Presenter: ${speaker}, ${role}). Pull back the curtain on one real product, engineering, or QA decision behind ${brandName} — explain WHY the team built it that way and how it helps users.`;
  }
  if (fmt === 'council_debate_reel') {
    return `FORMAT: 4-VOICE AI COUNCIL DEBATE (Seats: Visionary, Realist, Contrarian, User Advocate). Frame the core industry tension around ${brandName} as a sharp 4-way debate where every seat has a distinct take, ending with a poll question ("Which seat wins—1, 2, 3, or 4?").`;
  }
  if (fmt === 'dual_avatar_skit_reel') {
    const skeptic = cast?.primary?.shortName || 'Alex';
    const believer = cast?.secondary?.shortName || 'Maya';
    return `FORMAT: DUAL-AVATAR SKEPTIC VS BELIEVER SKIT (${skeptic} vs ${believer}). Open with ${skeptic}'s honest skepticism, answer immediately with ${believer}'s tangible live-browser proof of ${brandName}, and close with a crisp takeaway + keyword comment CTA.`;
  }
  return `FORMAT: ${CONTENT_FORMAT_PLAYBOOK[fmt]?.label || fmt}. Keep every sentence concrete, scroll-stopping, and focused on clear user benefit.`;
}
