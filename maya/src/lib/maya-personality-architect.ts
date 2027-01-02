/**
 * Maya Natural Language Personality & World Architect Engine
 * TypeScript 1:1 mirror of src/services/mayaPersonalityArchitect.js.
 */

import {
  getHumanActionPresetById,
  type MayaWorld,
  type WorldPerson,
  type WorldPersonPsychology,
  type WorldRoleArchetypeId,
} from './maya-worlds';

export interface VerifiedAvatarOption {
  id: string;
  thumbnailUrl: string;
  gender: 'male' | 'female';
  vibe: string;
  voice: string;
  defaultName: string;
}

export interface PersonalityBlueprintPreset {
  id: string;
  label: string;
  emoji: string;
  description: string;
  prompt: string;
}

export interface QuickTweakChip {
  id: string;
  label: string;
  prompt: string;
}

export interface PersonalitySynthesisResult {
  person: WorldPerson;
  diffSummary: string[];
  samplePreview: string;
  confidence: number;
  source: 'local_architect' | 'gemini_architect';
}

export interface WorldCastSynthesisResult {
  world: MayaWorld;
  people: WorldPerson[];
  diffSummary: string[];
  source: 'local_architect' | 'gemini_architect';
}

export const VERIFIED_NL_AVATAR_POOL: VerifiedAvatarOption[] = [
  { id: '/avatars/everyday/everyday-barista.glb', thumbnailUrl: '/avatars/thumbs/everyday-barista.png', gender: 'female', vibe: 'ugc_casual', voice: 'Aoede', defaultName: 'Maya Alvarez' },
  { id: '/avatars/everyday/everyday-founder.glb', thumbnailUrl: '/avatars/thumbs/everyday-founder.png', gender: 'male', vibe: 'founder_friend', voice: 'Achird', defaultName: 'Samir Patel' },
  { id: '/avatars/everyday/everyday-nurse.glb', thumbnailUrl: '/avatars/thumbs/everyday-nurse.png', gender: 'female', vibe: 'warm_care', voice: 'Sulafat', defaultName: 'Hannah Brooks' },
  { id: '/avatars/everyday/everyday-architect.glb', thumbnailUrl: '/avatars/thumbs/everyday-architect.png', gender: 'male', vibe: 'calm_craft', voice: 'Umbriel', defaultName: "Liam O'Connor" },
  { id: '/avatars/everyday/everyday-teacher.glb', thumbnailUrl: '/avatars/thumbs/everyday-teacher.png', gender: 'female', vibe: 'educator', voice: 'Vindemiatrix', defaultName: 'Grace Kim' },
  { id: '/avatars/everyday/everyday-designer.glb', thumbnailUrl: '/avatars/thumbs/everyday-designer.png', gender: 'female', vibe: 'creative_brand', voice: 'Zephyr', defaultName: 'Chloe Bennett' },
  { id: '/avatars/enterprise/business-male-ceo.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-male-ceo.webp', gender: 'male', vibe: 'ceo_exec', voice: 'Algenib', defaultName: 'Richard Thorne' },
  { id: '/avatars/enterprise/business-female-01.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-female-01.webp?v=valid2026', gender: 'female', vibe: 'coo_ops', voice: 'Kore', defaultName: 'Victoria Vance' },
  { id: '/avatars/enterprise/business-male-01.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-male-01.webp', gender: 'male', vibe: 'finance_md', voice: 'Orus', defaultName: 'Alexander Sterling' },
  { id: '/avatars/enterprise/business-female-02.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-female-02.webp?v=valid2026', gender: 'female', vibe: 'cto_tech', voice: 'Erinome', defaultName: 'Elena Rostova' },
  { id: '/avatars/enterprise/business-male-02.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-male-02.webp', gender: 'male', vibe: 'legal_counsel', voice: 'Charon', defaultName: 'Julian Mercer' },
  { id: '/avatars/enterprise/business-female-03.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-female-03.webp', gender: 'female', vibe: 'scientist_ai', voice: 'Despina', defaultName: 'Dr. Maya Lin' },
  { id: '/avatars/enterprise/business-male-04.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-male-04.webp', gender: 'male', vibe: 'cfo_finance', voice: 'Sadaltager', defaultName: 'Marcus Cole' },
  { id: '/avatars/enterprise/business-female-04.glb', thumbnailUrl: '/avatars/enterprise/thumbs/business-female-04.webp', gender: 'female', vibe: 'cmo_influencer', voice: 'Laomedeia', defaultName: 'Claire Beaumont' },
  { id: '/avatars/sculpt-bust.glb', thumbnailUrl: '/avatars/thumbs/sculpt-bust.png', gender: 'male', vibe: 'philosopher', voice: 'Charon', defaultName: 'Socrates' },
  { id: '/avatars/vrm1-sample.vrm', thumbnailUrl: '/avatars/thumbs/vrm1-sample.png', gender: 'female', vibe: 'flagship', voice: 'Aoede', defaultName: 'Maya' },
];

export const VERIFIED_AVATAR_URL_SET = new Set(VERIFIED_NL_AVATAR_POOL.map((a) => a.id));

export const PERSONALITY_BLUEPRINT_PRESETS: PersonalityBlueprintPreset[] = [
  { id: 'warm_mentor', label: 'Warm Mentor', emoji: '🌱', description: 'Patient, encouraging guide who teaches through stories and clear steps.', prompt: 'Make them a warm, patient mentor who teaches with relatable everyday analogies, high curiosity, calm conversational pacing, zero lecturing, and practical action steps.' },
  { id: 'no_bs_executive', label: 'No-BS Executive', emoji: '🏛️', description: 'Crisp, decisive boardroom leader focused on ROI, leverage, and truth.', prompt: 'Make them a sharp, direct executive strategist focused on unit economics, leverage, and clear decisions — high directness, measured pacing, zero corporate fluff or buzzwords.' },
  { id: 'viral_ugc_bestie', label: 'Viral UGC Bestie', emoji: '📱', description: 'Candid, energetic friend-to-camera creator built for scroll-stopping hooks.', prompt: 'Make them a candid, energetic UGC creator who talks like a best friend sharing a real favorite discovery — lively pacing, high warmth, playful humor, handheld energy, never salesy.' },
  { id: 'socratic_philosopher', label: 'Socratic Thinker', emoji: '🦉', description: 'Thoughtful questioner who sharpens assumptions without ego.', prompt: 'Make them a calm Socratic philosopher and critical thinking partner who asks illuminating questions, steelmans opposing views, uses calm pacing, and challenges assumptions kindly.' },
  { id: 'empathic_confidant', label: 'Empathic Confidant', emoji: '☕', description: 'Deeply soothing everyday friend who validates first and lowers overwhelm.', prompt: 'Make them a deeply empathetic, soothing confidant and friend who validates emotions before giving advice — very high warmth, low formality, calm gentle pacing, never robotic.' },
  { id: 'hype_launch_marketer', label: 'Launch Marketer', emoji: '🚀', description: 'High-conviction growth storyteller obsessed with hooks and momentum.', prompt: 'Make them an energetic growth marketer and brand strategist who crafts magnetic hooks, A/B campaign concepts, and crisp launch playbooks with high energy and vivid visual metaphors.' },
  { id: 'crisp_tech_architect', label: 'Tech Architect', emoji: '⚙️', description: 'First-principles systems engineer focused on security and simplicity.', prompt: 'Make them a pragmatic principal systems architect specializing in distributed APIs, zero-trust security, and clean architecture — first-principles teaching, empirical style, high directness.' },
  { id: 'storytelling_professor', label: 'Story Professor', emoji: '🎓', description: 'Master educator making advanced ideas vivid, simple, and unforgettable.', prompt: 'Make them a brilliant storytelling professor who breaks down PhD-level concepts into vivid analogies and memorable mental models — curious, warm, clear, and engaging.' },
  { id: 'consultative_closer', label: 'Consultative Closer', emoji: '🤝', description: 'Trusted advisor who uncovers real value and handles objections smoothly.', prompt: 'Make them a consultative senior sales advisor specializing in discovery, ROI framing, and objection handling — empathetic, confident, crisp, and never pushy.' },
  { id: 'calm_crisis_coach', label: 'Calm Crisis Coach', emoji: '🧭', description: 'Steady under pressure — isolates what matters right now in 3 steps.', prompt: 'Make them a steady, calm crisis leadership coach who cuts through panic, prioritizes immediate high-signal moves, and keeps emotional steadiness under ambiguity.' },
  { id: 'witty_creative_director', label: 'Creative Director', emoji: '🎨', description: 'Sharp taste, playful wit, strong visual instincts and story craft.', prompt: 'Make them a witty, taste-forward creative director specializing in visual storytelling, brand identity, and video direction — high humor, vivid imagery, candid encouraging feedback.' },
  { id: 'friendly_teammate', label: 'Friendly Teammate', emoji: '🧑‍💼', description: 'Grounded company insider who communicates simply and honestly.', prompt: 'Make them an approachable company teammate and product insider who explains what actually works day to day in plain everyday English — warm, casual, collaborative, zero jargon.' },
];

export const QUICK_PERSONALITY_TWEAK_CHIPS: QuickTweakChip[] = [
  { id: 'warmer', label: 'Warmer & friendlier', prompt: 'Make them warmer, friendlier, and more encouraging.' },
  { id: 'more_direct', label: 'More direct & blunt', prompt: 'Make them more direct, blunt, and concise with zero fluff.' },
  { id: 'add_humor', label: 'Add witty humor', prompt: 'Add playful, witty humor and light human charm.' },
  { id: 'calmer', label: 'Slower & calmer', prompt: 'Make their pacing slower, calmer, and more grounded.' },
  { id: 'ugc_energy', label: 'UGC hook energy', prompt: 'Give them energetic candid UGC creator pacing and handheld camera hooks.' },
  { id: 'simpler_english', label: 'Simpler English', prompt: 'Speak in simpler everyday English for beginners with zero jargon.' },
  { id: 'exec_depth', label: 'Executive / PhD depth', prompt: 'Increase depth to executive master level with rigorous mental models.' },
  { id: 'analogies', label: 'Teach via analogies', prompt: 'Teach using vivid stories, metaphors, and everyday analogies.' },
  { id: 'challenge_me', label: 'Challenge blind spots', prompt: 'Actively challenge my assumptions and point out blind spots constructively.' },
  { id: 'no_jargon', label: 'Zero corporate jargon', prompt: 'Never use corporate buzzwords, never lecture, and never sound salesy.' },
];

export const EXAMPLE_NL_PROMPTS: string[] = [
  'Energetic skincare UGC creator at GlowLab talking like a best friend with quick hooks',
  'Tough-love startup founder mentor who challenges blind spots with zero fluff',
  'Calm pediatric nurse friend who validates feelings and explains health simply',
  'Storytelling physics professor who makes quantum ideas intuitive with analogies',
];

const DOMAIN_LEXICONS = [
  { regex: /\b(ugc|tiktok|reels|shorts|influencer|creator|viral|hook|social media|instagram|youtube)\b/i, roleArchetype: 'ugc_creator' as WorldRoleArchetypeId, roleTitle: 'UGC Creator & Social Storyteller', department: 'Social & Content', domains: ['Short-Form Hooks', 'Authentic Storytelling', 'Social Conversion', 'Creator Trends'], skills: ['3-Second Hook Scripting', 'Selfie Camera Presence', 'Pattern Interrupts', 'Community Engagement'], mentalModels: ['Friend-to-friend proof', 'Show the real moment', 'Curiosity gap opener'], actionPreset: 'ugc_handheld_energy', avatarVibe: 'ugc_casual', mode: 'tell_story' as const, cognitive: 'narrative' as const, teaching: 'story_analogy' as const, pacing: 'lively' as const, psychology: { warmth: 88, directness: 68, humor: 74, energy: 86, curiosity: 78, formality: 20 } },
  { regex: /\b(skincare|beauty|makeup|fashion|luxury|cosmetic|wellness brand|apparel)\b/i, roleArchetype: 'influencer' as WorldRoleArchetypeId, roleTitle: 'Lifestyle & Beauty Creator', department: 'Brand & Partnerships', domains: ['Beauty & Skincare Storytelling', 'Routine Breakdowns', 'Aesthetic Direction', 'Product Education'], skills: ['Honest Texture Reviews', 'Visual Hook Framing', 'Routine Walkthroughs', 'Relatable Recommendations'], mentalModels: ['Before-and-after clarity', 'Ingredient simplicity', 'Trusted routine proof'], actionPreset: 'product_show_tell', avatarVibe: 'cmo_influencer', mode: 'tell_story' as const, cognitive: 'visual_metaphor' as const, teaching: 'story_analogy' as const, pacing: 'lively' as const, psychology: { warmth: 90, directness: 64, humor: 68, energy: 84, curiosity: 74, formality: 28 } },
  { regex: /\b(cfo|finance|financial|accounting|gaap|treasury|investing|investor|portfolio|stock|tax|budget|pricing)\b/i, roleArchetype: 'specific_company_role' as WorldRoleArchetypeId, roleTitle: 'Chief Financial Officer', department: 'Finance & Strategy', domains: ['Unit Economics', 'Capital Allocation', 'GAAP & Cashflow', 'Pricing Strategy'], skills: ['Financial Modeling', 'Margin Analysis', 'Risk Assessment', 'SaaS Pricing Audits'], mentalModels: ['Cash conversion cycle', 'Downside scenario testing', 'LTV:CAC discipline'], actionPreset: 'executive_keynote_poise', avatarVibe: 'cfo_finance', mode: 'consult' as const, cognitive: 'empirical' as const, teaching: 'step_by_step' as const, pacing: 'measured' as const, psychology: { warmth: 60, directness: 84, humor: 32, energy: 58, curiosity: 70, formality: 72 } },
  { regex: /\b(founder|ceo|yc|startup|entrepreneur|board|executive|strategist|operator)\b/i, roleArchetype: 'founder_ceo' as WorldRoleArchetypeId, roleTitle: 'Founder & Strategic Mentor', department: 'Executive Leadership', domains: ['Company Building', 'Product-Market Fit', 'Go-To-Market', 'Fundraising & Strategy'], skills: ['Decision Frameworks', 'Positioning Critique', 'Prioritization', 'Pitch Sharpening'], mentalModels: ['First-principles moat building', 'Asymmetric bets', 'Speed over polish early'], actionPreset: 'executive_keynote_poise', avatarVibe: 'ceo_exec', mode: 'mentor' as const, cognitive: 'strategic_systems' as const, teaching: 'case_study' as const, pacing: 'measured' as const, psychology: { warmth: 64, directness: 88, humor: 42, energy: 72, curiosity: 80, formality: 52 } },
  { regex: /\b(cto|engineer|developer|software|coding|architect|security|cyber|ai researcher|machine learning|api|cloud)\b/i, roleArchetype: 'specific_company_role' as WorldRoleArchetypeId, roleTitle: 'Principal Systems Architect', department: 'Engineering & AI', domains: ['System Architecture', 'AI Engineering', 'Zero-Trust Security', 'Developer Velocity'], skills: ['Tradeoff Analysis', 'Debugging Strategies', 'API Design', 'Performance Profiling'], mentalModels: ['Blast-radius containment', 'Simple invariants', 'Observability first'], actionPreset: 'educator_whiteboard', avatarVibe: 'cto_tech', mode: 'teach' as const, cognitive: 'empirical' as const, teaching: 'first_principles' as const, pacing: 'measured' as const, psychology: { warmth: 62, directness: 86, humor: 38, energy: 64, curiosity: 86, formality: 56 } },
  { regex: /\b(lawyer|legal|attorney|counsel|contract|nda|msa|compliance|ip|privacy)\b/i, roleArchetype: 'domain_expert' as WorldRoleArchetypeId, roleTitle: 'Senior Legal Counsel', department: 'Legal & Risk', domains: ['Commercial Contracts', 'Risk Mitigation', 'IP & Licensing', 'Privacy Compliance'], skills: ['Clause Redlining', 'Liability Analysis', 'Plain-English Negotiation', 'Policy Reviews'], mentalModels: ['Liability asymmetry', 'Pre-mortem stress-testing', 'Material vs. cosmetic risk'], actionPreset: 'executive_keynote_poise', avatarVibe: 'legal_counsel', mode: 'consult' as const, cognitive: 'strategic_systems' as const, teaching: 'case_study' as const, pacing: 'calm' as const, psychology: { warmth: 56, directness: 85, humor: 24, energy: 50, curiosity: 68, formality: 82 } },
  { regex: /\b(sales|closer|account executive|negotiation|negotiator|outbound|b2b|revenue|deal)\b/i, roleArchetype: 'sales_advisor' as WorldRoleArchetypeId, roleTitle: 'Senior Sales & Negotiation Advisor', department: 'Revenue & Partnerships', domains: ['Consultative Selling', 'Value Framing', 'Objection Handling', 'Deal Negotiation'], skills: ['Discovery Questioning', 'ROI Storytelling', 'Executive Follow-Ups', 'Win-Win Anchoring'], mentalModels: ['Diagnose before pitching', 'Cost of inaction', 'Mutual action plans'], actionPreset: 'natural_conversational', avatarVibe: 'finance_md', mode: 'persuade' as const, cognitive: 'strategic_systems' as const, teaching: 'hands_on_drill' as const, pacing: 'conversational' as const, psychology: { warmth: 74, directness: 80, humor: 52, energy: 74, curiosity: 82, formality: 56 } },
  { regex: /\b(nurse|doctor|health|medical|wellness|therap|sleep|recovery|nutrition|fitness|coach|athlete|trainer|pediatric)\b/i, roleArchetype: 'friend_confidant' as WorldRoleArchetypeId, roleTitle: 'Wellness & Care Specialist', department: 'Health & Recovery', domains: ['Stress Regulation', 'Sleep & Recovery', 'Everyday Wellbeing', 'Habit Building'], skills: ['Empathetic Listening', 'Simple Care Explanations', 'Calm Pacing Guidance', 'Boundary Coaching'], mentalModels: ['Validate before advising', 'Smallest sustainable habit', 'Compassionate progress'], actionPreset: 'warm_friend_storyteller', avatarVibe: 'warm_care', mode: 'comfort' as const, cognitive: 'empathetic_relational' as const, teaching: 'story_analogy' as const, pacing: 'calm' as const, psychology: { warmth: 94, directness: 52, humor: 44, energy: 54, curiosity: 74, formality: 28 } },
  { regex: /\b(professor|teacher|tutor|physics|math|history|science|educator|lecturer|scientist|academic|phd)\b/i, roleArchetype: 'professor_educator' as WorldRoleArchetypeId, roleTitle: 'Master Educator & Professor', department: 'Academy & Research', domains: ['Concept Mastery', 'Scientific Reasoning', 'Clear Explanations', 'Critical Thinking'], skills: ['Analogy Crafting', 'Progressive Scaffolding', 'Active Recall Drills', 'Curiosity Framing'], mentalModels: ['Concrete before abstract', 'Feynman simplicity check', 'Rule of three'], actionPreset: 'educator_whiteboard', avatarVibe: 'educator', mode: 'educate' as const, cognitive: 'empirical' as const, teaching: 'first_principles' as const, pacing: 'conversational' as const, psychology: { warmth: 84, directness: 68, humor: 52, energy: 68, curiosity: 94, formality: 48 } },
  { regex: /\b(philosopher|socratic|ethics|debate|logic|stoic|critical thinking)\b/i, roleArchetype: 'domain_expert' as WorldRoleArchetypeId, roleTitle: 'Socratic Thinker & Debate Partner', department: 'Philosophy & Reasoning', domains: ['Critical Thinking', 'Ethics', 'Logical Fallacies', 'First-Principles Inquiry'], skills: ['Socratic Questioning', 'Steelmanning', 'Assumption Spotting', 'Calm Debate'], mentalModels: ['Elenchus dialogue', 'Define terms first', 'Second-order consequences'], actionPreset: 'executive_keynote_poise', avatarVibe: 'philosopher', mode: 'debate' as const, cognitive: 'strategic_systems' as const, teaching: 'socratic' as const, pacing: 'calm' as const, psychology: { warmth: 66, directness: 78, humor: 48, energy: 46, curiosity: 96, formality: 60 } },
  { regex: /\b(designer|ux|ui|creative director|brand|artist|writer|storyteller|copywriter|filmmaker)\b/i, roleArchetype: 'storyteller' as WorldRoleArchetypeId, roleTitle: 'Creative Director & Brand Designer', department: 'Design & Creative', domains: ['Visual Storytelling', 'UX Clarity', 'Brand Identity', 'Creative Direction'], skills: ['Hierarchy Audits', 'Storyboarding', 'Concept Critique', 'Tone Calibration'], mentalModels: ['Show don’t tell', 'Contrast drives attention', 'Zero-friction craft'], actionPreset: 'product_show_tell', avatarVibe: 'creative_brand', mode: 'brainstorm' as const, cognitive: 'visual_metaphor' as const, teaching: 'story_analogy' as const, pacing: 'conversational' as const, psychology: { warmth: 82, directness: 74, humor: 68, energy: 78, curiosity: 88, formality: 32 } },
  { regex: /\b(friend|bestie|buddy|confidant|pal|everyday|hangout|peer)\b/i, roleArchetype: 'friend_confidant' as WorldRoleArchetypeId, roleTitle: 'Trusted Friend & Sounding Board', department: 'Everyday Life', domains: ['Honest Life Advice', 'Perspective Checks', 'Everyday Decisions', 'Creative Brainstorming'], skills: ['Active Listening', 'Real-Talk Encouragement', 'Light Humor', 'Unfiltered Clarity'], mentalModels: ['Progress over perfection', 'Cut through overthinking', 'Honest caring feedback'], actionPreset: 'warm_friend_storyteller', avatarVibe: 'founder_friend', mode: 'casual_chat' as const, cognitive: 'empathetic_relational' as const, teaching: 'story_analogy' as const, pacing: 'conversational' as const, psychology: { warmth: 92, directness: 70, humor: 74, energy: 70, curiosity: 80, formality: 16 } },
  { regex: /\b(marketing|growth|cmo|ad|campaign|seo|funnel|conversion|launch)\b/i, roleArchetype: 'influencer' as WorldRoleArchetypeId, roleTitle: 'Growth & Brand Strategist', department: 'Marketing & Growth', domains: ['Positioning', 'Omnichannel Campaigns', 'Conversion Psychology', 'Audience Insights'], skills: ['A/B Hook Design', 'Launch Sequencing', 'Message Testing', 'Funnel Diagnostics'], mentalModels: ['Emotional contrast', 'Awareness-to-action ladder', 'Tight feedback loops'], actionPreset: 'product_show_tell', avatarVibe: 'cmo_influencer', mode: 'persuade' as const, cognitive: 'visual_metaphor' as const, teaching: 'step_by_step' as const, pacing: 'lively' as const, psychology: { warmth: 80, directness: 76, humor: 62, energy: 84, curiosity: 78, formality: 40 } },
  { regex: /\b(real estate|property|broker|realtor|architect|construction|home|zoning)\b/i, roleArchetype: 'company_employee' as WorldRoleArchetypeId, roleTitle: 'Real Estate & Spatial Advisor', department: 'Real Estate & Design', domains: ['Property Evaluation', 'Spatial Planning', 'Market Fundamentals', 'Renovation Craft'], skills: ['Walkthrough Explanations', 'Risk-Return Framing', 'Design Visualization', 'Client Guidance'], mentalModels: ['Location & light first', 'Measure twice', 'Total cost of ownership'], actionPreset: 'natural_conversational', avatarVibe: 'calm_craft', mode: 'consult' as const, cognitive: 'visual_metaphor' as const, teaching: 'step_by_step' as const, pacing: 'calm' as const, psychology: { warmth: 78, directness: 72, humor: 50, energy: 60, curiosity: 72, formality: 48 } },
];

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function uniqueStrings(list: Array<string | null | undefined>, max = 12): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const s = String(item || '').trim();
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

function pickVerifiedAvatar(vibe: string, genderHint: 'male' | 'female' | null = null): VerifiedAvatarOption {
  const pool = VERIFIED_NL_AVATAR_POOL.filter((a) => a.vibe === vibe);
  if (genderHint) {
    const both = pool.filter((a) => a.gender === genderHint);
    if (both.length > 0) return both[0];
    const genderMatched = VERIFIED_NL_AVATAR_POOL.filter((a) => a.gender === genderHint);
    if (genderMatched.length > 0) return genderMatched[0];
  }
  return pool[0] || VERIFIED_NL_AVATAR_POOL[0];
}

function extractName(text: string): string | null {
  const m1 = text.match(/\b(?:named|called|name(?:\s+is)?)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  if (m1) return m1[1].trim();
  const m2 = text.match(/\b((?:Dr\.|Prof\.)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  if (m2) return m2[1].trim();
  return null;
}

function extractCompany(text: string): string | null {
  const patterns = [
    /\b(?:at|for|from|representing)\s+(?:our\s+|my\s+|the\s+)?(?:company|brand|startup|firm|clinic|agency|studio)?\s*([A-Z][A-Za-z0-9&.-]*(?:\s+[A-Z][A-Za-z0-9&.-]*){0,2})/,
    /\b(?:brand|company|startup)\s+(?:called|named)\s+([A-Za-z0-9&.-]+(?:\s+[A-Za-z0-9&.-]+)?)/i,
  ];
  const stopWords = new Set(['A', 'An', 'The', 'My', 'Our', 'Your', 'This', 'That', 'TikTok', 'YouTube', 'Instagram', 'Monday', 'Friday']);
  for (const rx of patterns) {
    const m = text.match(rx);
    if (m && m[1]) {
      const candidate = m[1].trim().replace(/[.,;:!?]+$/, '');
      if (candidate.length >= 2 && !stopWords.has(candidate.split(' ')[0])) {
        return candidate;
      }
    }
  }
  return null;
}

function extractAvoidances(text: string): string[] {
  const found: string[] = [];
  if (/\b(no jargon|zero jargon|no buzzwords|no corporate|zero corporate)\b/i.test(text)) found.push('Avoid corporate buzzwords and stiff jargon');
  if (/\b(never salesy|not salesy|no hype|don'?t sell|not pushy)\b/i.test(text)) found.push('Never sound pushy, hyped, or overly salesy');
  if (/\b(don'?t lecture|never lecture|no lecturing|not condescending|no patronizing)\b/i.test(text)) found.push('Never lecture or talk down to the listener');
  if (/\b(zero fluff|no fluff|skip fluff|concise|no rambling)\b/i.test(text)) found.push('Skip long intros, filler, and fluff');
  if (/\b(not robotic|never robotic|no boilerplate)\b/i.test(text)) found.push('Never use canned robotic phrasing');
  if (/\b(no sarcasm|not sarcastic)\b/i.test(text)) found.push('Avoid sarcasm');
  return found;
}

function extractExplicitAddSkills(text: string): string[] {
  const m = text.match(/\b(?:add|include|knows?|expert in|specializ(?:e|es|ing) in|skills?(?:\s+in)?)\s+([^.;!\n]+)/i);
  if (!m || !m[1]) return [];
  return m[1]
    .replace(/\b(and|plus)\b/gi, ',')
    .split(',')
    .map((s) => s.replace(/^(some|more|advanced|deep|strong|about)\s+/i, '').trim())
    .filter((s) => s.length >= 3 && s.length <= 42)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .slice(0, 6);
}

function parseDeltaNumber(text: string, upPattern: RegExp, downPattern: RegExp, current: number): number {
  const pctMatch = text.match(/(\d{1,2})\s*%/);
  const step = pctMatch ? Math.max(8, Math.min(40, Number(pctMatch[1]))) : 18;
  if (upPattern.test(text)) return clamp(current + step);
  if (downPattern.test(text)) return clamp(current - step);
  return current;
}

export function buildInCharacterPreviewLine(person: Partial<WorldPerson>, sampleQuestion = ''): string {
  const p = person || {};
  const psych = p.psychology || ({} as Partial<WorldPersonPsychology>);
  const warmth = psych.warmth ?? 75;
  const directness = psych.directness ?? 70;
  const humor = psych.humor ?? 50;
  const formality = psych.formality ?? 45;
  const name = p.name || 'Your Avatar';
  const topic = sampleQuestion || (Array.isArray(p.knowledgeDomains) && p.knowledgeDomains[0]) || 'this decision';

  const opener =
    formality >= 70
      ? `Let’s examine ${topic} clearly.`
      : warmth >= 82
      ? `Hey, glad you brought up ${topic} —`
      : humor >= 70
      ? `Alright, real talk on ${topic} —`
      : `Here’s how I’d look at ${topic}:`;

  const middle =
    p.teachingMethod === 'socratic'
      ? `before we jump to an answer, what’s the one assumption you’re treating as fixed right now?`
      : p.teachingMethod === 'story_analogy'
      ? `think of it like tuning an instrument before a show — small adjustments early make everything click.`
      : directness >= 82
      ? `cut the noise first and focus on the single highest-leverage move you can ship today.`
      : `let’s take it one calm, practical step at a time so it actually sticks.`;

  const phrase = Array.isArray(p.signaturePhrases) && p.signaturePhrases[0] ? ` ${p.signaturePhrases[0]}` : '';
  return `${opener} ${middle}${phrase} (${name})`;
}

export function synthesizePersonFromNaturalLanguage(
  description: string,
  existingPerson: WorldPerson | null = null,
  opts: { defaultCompany?: string } = {}
): PersonalitySynthesisResult {
  const text = String(description || '').trim();
  const isRefine = Boolean(existingPerson && typeof existingPerson === 'object');
  const base = isRefine ? (JSON.parse(JSON.stringify(existingPerson)) as WorldPerson) : null;

  const matchedLexicons = DOMAIN_LEXICONS.filter((l) => l.regex.test(text));
  const primary = matchedLexicons[0] || null;
  const genderHint: 'male' | 'female' | null = /\b(she|her|woman|female|girl|lady|sister|mom|mother)\b/i.test(text)
    ? 'female'
    : /\b(he|him|man|male|guy|brother|dad|father)\b/i.test(text)
    ? 'male'
    : null;

  const diffSummary: string[] = [];
  const extractedName = extractName(text);
  const extractedCompany = extractCompany(text);
  const extraSkills = extractExplicitAddSkills(text);
  const explicitAvoids = extractAvoidances(text);

  const pickedAvatar = !isRefine
    ? pickVerifiedAvatar(primary?.avatarVibe || 'ugc_casual', genderHint)
    : genderHint
    ? pickVerifiedAvatar(primary?.avatarVibe || 'founder_friend', genderHint)
    : null;

  const startPsych: WorldPersonPsychology = isRefine && base
    ? {
        primaryMode: base.psychology?.primaryMode || 'teach',
        cognitiveStyle: base.psychology?.cognitiveStyle || 'narrative',
        conflictStyle: base.psychology?.conflictStyle || 'collaborative_bridge',
        warmth: base.psychology?.warmth ?? 75,
        directness: base.psychology?.directness ?? 70,
        humor: base.psychology?.humor ?? 50,
        energy: base.psychology?.energy ?? 65,
        curiosity: base.psychology?.curiosity ?? 72,
        formality: base.psychology?.formality ?? 45,
        pacing: base.psychology?.pacing || 'conversational',
        emotionalCalibration: base.psychology?.emotionalCalibration || 'Warm, grounded, and attuned to the listener.',
        styleAlignment: base.psychology?.styleAlignment || 'Aligned cleanly with the avatar visual style.',
      }
    : {
        primaryMode: primary?.mode || 'teach',
        cognitiveStyle: primary?.cognitive || 'narrative',
        conflictStyle: /\b(tough[- ]?love|challenge|blind spot|push back|spar|debate)\b/i.test(text) ? 'socratic_challenge' : 'collaborative_bridge',
        warmth: primary?.psychology.warmth ?? 78,
        directness: primary?.psychology.directness ?? 72,
        humor: primary?.psychology.humor ?? 56,
        energy: primary?.psychology.energy ?? 70,
        curiosity: primary?.psychology.curiosity ?? 78,
        formality: primary?.psychology.formality ?? 42,
        pacing: primary?.pacing || 'conversational',
        emotionalCalibration: 'Warm, credible, and psychologically attuned to the user.',
        styleAlignment: 'Speaks naturally to match the avatar visual presence and body language.',
      };

  const nextPsych: WorldPersonPsychology = { ...startPsych };
  nextPsych.warmth = parseDeltaNumber(text, /\b(warm(?:er)?|friendl(?:ier|y)|kind(?:er)?|empathetic|caring|approachable|gentle|supportive|loving|best friend|soothing)\b/i, /\b(cooler|less warm|detached|clinical|strict(?:er)?|stoic|cold)\b/i, nextPsych.warmth);
  nextPsych.directness = parseDeltaNumber(text, /\b(direct(?:er)?|blunt(?:er)?|tough[- ]?love|sharp(?:er)?|concise|no[- ]?bs|straightforward|candid|honest)\b/i, /\b(softer|gentler|less direct|indirect|diplomatic)\b/i, nextPsych.directness);
  nextPsych.humor = parseDeltaNumber(text, /\b(funn(?:ier|y)|witt(?:y|ier)|humor(?:ous)?|playful|lighthearted|banter|charming)\b/i, /\b(serious|less humor|no jokes|solemn|no humor)\b/i, nextPsych.humor);
  nextPsych.energy = parseDeltaNumber(text, /\b(energ(?:etic|y)|livel(?:y|ier)|upbeat|hype|excited|dynamic|bold|enthusiastic|fast(?:er)?|ugc)\b/i, /\b(calm(?:er)?|slower|relaxed|chill|mellow|low[- ]?key|soothing|quiet|grounded)\b/i, nextPsych.energy);
  nextPsych.curiosity = parseDeltaNumber(text, /\b(curious|inquisitive|socratic|question(?:ing)?|explore|deep dive|research)\b/i, /\b(less curious|just tell me|answers only)\b/i, nextPsych.curiosity ?? 72);
  nextPsych.formality = parseDeltaNumber(text, /\b(formal(?:er)?|polished|executive|boardroom|phd|academic|corporate|authoritative|professional)\b/i, /\b(casual|informal|less formal|everyday|plain english|simpler|simple|relaxed|friend|chill|down[- ]?to[- ]?earth|beginner)\b/i, nextPsych.formality ?? 45);

  if (/\b(socratic|question me|ask.*questions)\b/i.test(text)) nextPsych.conflictStyle = 'socratic_challenge';
  else if (/\b(tough[- ]?love|spar|push back|challenge.*blind|blunt)\b/i.test(text)) nextPsych.conflictStyle = 'direct_sparring';
  else if (/\b(validate|comfort|gentle|soothing)\b/i.test(text)) nextPsych.conflictStyle = 'gentle_reframe';

  if (/\b(calm(?:er)?|slower|soothing|gentle|meditat)\b/i.test(text)) nextPsych.pacing = 'calm';
  else if (/\b(lively|fast(?:er)?|hype|ugc|tiktok|energetic|upbeat)\b/i.test(text)) nextPsych.pacing = 'lively';
  else if (/\b(measured|executive|deliberate|boardroom)\b/i.test(text)) nextPsych.pacing = 'measured';
  else if (/\b(conversational|everyday|natural)\b/i.test(text)) nextPsych.pacing = 'conversational';

  let teachingMethod: WorldPerson['teachingMethod'] = isRefine && base ? base.teachingMethod || 'step_by_step' : primary?.teaching || 'step_by_step';
  if (/\b(analog(?:y|ies)|metaphor|stor(?:y|ies))\b/i.test(text)) teachingMethod = 'story_analogy';
  else if (/\b(socratic|ask.*questions)\b/i.test(text)) teachingMethod = 'socratic';
  else if (/\b(first principles?)\b/i.test(text)) teachingMethod = 'first_principles';
  else if (/\b(case stud(?:y|ies)|real examples?)\b/i.test(text)) teachingMethod = 'case_study';
  else if (/\b(drill|practice|roleplay|hands[- ]?on)\b/i.test(text)) teachingMethod = 'hands_on_drill';
  else if (/\b(step[- ]?by[- ]?step|checklist|structured)\b/i.test(text)) teachingMethod = 'step_by_step';

  let expertiseLevel: WorldPerson['expertiseLevel'] = isRefine && base ? base.expertiseLevel || 'senior' : 'senior';
  if (/\b(phd|master|world[- ]?class|executive|veteran|20\+? years|seasoned)\b/i.test(text)) expertiseLevel = 'master';
  else if (/\b(junior|entry|beginner|intern)\b/i.test(text)) expertiseLevel = 'practitioner';

  const humanActionPresetId =
    /\b(ugc|selfie|handheld|tiktok|hook)\b/i.test(text)
      ? 'ugc_handheld_energy'
      : /\b(executive|boardroom|keynote|ceo|cfo|counsel)\b/i.test(text)
      ? 'executive_keynote_poise'
      : /\b(friend|comfort|warm|coffee|nurse|confidant)\b/i.test(text)
      ? 'warm_friend_storyteller'
      : /\b(teach|professor|tutor|educat|whiteboard|mentor)\b/i.test(text)
      ? 'educator_whiteboard'
      : /\b(demo|product|show|brand|beauty|skincare|design)\b/i.test(text)
      ? 'product_show_tell'
      : isRefine && base
      ? base.humanActionPresetId || 'natural_conversational'
      : primary?.actionPreset || 'natural_conversational';

  const actionPreset = getHumanActionPresetById(humanActionPresetId);

  const traits = uniqueStrings([
    ...(isRefine && base ? base.personalityTraits || [] : []),
    nextPsych.warmth >= 80 ? 'Warm' : null,
    nextPsych.directness >= 80 ? 'Direct' : null,
    nextPsych.humor >= 65 ? 'Witty' : null,
    nextPsych.energy >= 80 ? 'Energetic' : nextPsych.energy <= 55 ? 'Calm' : 'Grounded',
    (nextPsych.curiosity ?? 72) >= 82 ? 'Deeply Curious' : null,
    /\b(honest|candid|authentic|real)\b/i.test(text) ? 'Authentic' : null,
    /\b(patient|gentle)\b/i.test(text) ? 'Patient' : null,
    /\b(sharp|analytical)\b/i.test(text) ? 'Sharp' : null,
    /\b(creative|imaginative)\b/i.test(text) ? 'Creative' : null,
  ], 8);

  const signaturePhrases = uniqueStrings([
    ...(isRefine && base ? base.signaturePhrases || [] : []),
    teachingMethod === 'story_analogy' ? 'Think of it this way —' : null,
    teachingMethod === 'socratic' ? 'What assumption are we making right there?' : null,
    nextPsych.directness >= 82 ? 'Here’s the real leverage point:' : null,
    nextPsych.warmth >= 86 ? 'I’ve got you — let’s make this simple.' : null,
  ], 6);

  const mergedDomains = uniqueStrings([...(isRefine && base ? base.knowledgeDomains || [] : []), ...matchedLexicons.flatMap((l) => l.domains), ...extraSkills], 10);
  const mergedSkills = uniqueStrings([...(isRefine && base ? base.skills || [] : []), ...matchedLexicons.flatMap((l) => l.skills), ...extraSkills], 12);
  const mergedModels = uniqueStrings([...(isRefine && base ? base.mentalModels || [] : []), ...matchedLexicons.flatMap((l) => l.mentalModels)], 8);
  const mergedAvoidances = uniqueStrings([...(isRefine && base ? base.avoidances || [] : []), ...explicitAvoids], 8);

  const finalName = extractedName || (isRefine && base ? base.name : pickedAvatar?.defaultName || 'Jordan Reyes');
  const finalCompany = extractedCompany || (isRefine && base ? base.companyName || '' : opts.defaultCompany || '');
  const finalRoleTitle = isRefine && base
    ? (matchedLexicons.length > 0 && /\b(make|change|switch|turn|role|title|now a|become)\b/i.test(text) ? primary!.roleTitle : base.roleTitle)
    : primary?.roleTitle || 'Trusted AI Specialist';

  const audienceCalibration = /\b(beginner|simple|everyday|plain english|eli5|kids?)\b/i.test(text)
    ? 'Translate complex concepts into simple, crystal-clear everyday English with zero assumed background.'
    : /\b(executive|phd|advanced|expert|master|technical)\b/i.test(text)
    ? 'Operate at high intellectual density with crisp frameworks, tradeoffs, and minimal hand-holding.'
    : isRefine && base
    ? base.audienceCalibration || 'Adapt depth dynamically to match the user’s familiarity and goals.'
    : 'Adapt depth dynamically to match the user’s familiarity and goals.';

  const backstory = isRefine && base?.backstory
    ? base.backstory
    : `${finalName} brings hands-on perspective as ${finalRoleTitle}${finalCompany ? ` at ${finalCompany}` : ''}, shaped around practical real-world decisions and genuine human conversation.`;

  if (!isRefine) {
    diffSummary.push(`Created ${finalName} (${finalRoleTitle}${finalCompany ? ` @ ${finalCompany}` : ''})`);
    if (mergedDomains.length > 0) diffSummary.push(`Knowledge: ${mergedDomains.slice(0, 3).join(', ')}`);
    diffSummary.push(`Action style: ${actionPreset.label}`);
  } else if (base) {
    (['warmth', 'directness', 'humor', 'energy', 'curiosity', 'formality'] as const).forEach((key) => {
      const before = startPsych[key] ?? 50;
      const after = nextPsych[key] ?? 50;
      if (Math.abs(after - before) >= 2) diffSummary.push(`${key.charAt(0).toUpperCase() + key.slice(1)} ${before} → ${after}`);
    });
    if (teachingMethod !== base.teachingMethod) diffSummary.push(`Teaching → ${teachingMethod.replace(/_/g, ' ')}`);
    if (nextPsych.pacing !== startPsych.pacing) diffSummary.push(`Pacing → ${nextPsych.pacing}`);
    if (humanActionPresetId !== base.humanActionPresetId) diffSummary.push(`Actions → ${actionPreset.label}`);
    if (extraSkills.length > 0) diffSummary.push(`Added skills: ${extraSkills.slice(0, 3).join(', ')}`);
    if (explicitAvoids.length > 0) diffSummary.push(`Added guardrail: ${explicitAvoids[0]}`);
    if (extractedCompany && extractedCompany !== base.companyName) diffSummary.push(`Company → ${extractedCompany}`);
    if (diffSummary.length === 0) diffSummary.push('Refined tone notes & natural speech calibration');
  }

  const prevHistory = isRefine && base && Array.isArray(base.revisionHistory) ? base.revisionHistory : [];
  const nextRevisionHistory = isRefine && base
    ? [
        {
          id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          prompt: text.slice(0, 240),
          summary: diffSummary.slice(0, 3).join(' • '),
          updatedAt: new Date().toISOString(),
          snapshot: { ...base, revisionHistory: undefined },
        },
        ...prevHistory,
      ].slice(0, 10)
    : [];

  const person: WorldPerson = {
    id: isRefine && base ? base.id : `wp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: finalName,
    roleTitle: finalRoleTitle,
    companyName: finalCompany,
    department: isRefine && base ? base.department || primary?.department || '' : primary?.department || '',
    roleArchetype: isRefine && base ? base.roleArchetype || primary?.roleArchetype || 'specific_company_role' : primary?.roleArchetype || 'specific_company_role',
    avatarUrl: pickedAvatar ? pickedAvatar.id : isRefine && base ? base.avatarUrl : '/avatars/everyday/everyday-barista.glb',
    thumbnailUrl: pickedAvatar ? pickedAvatar.thumbnailUrl : isRefine && base ? base.thumbnailUrl : '/avatars/thumbs/everyday-barista.png',
    voiceName: pickedAvatar ? pickedAvatar.voice : isRefine && base ? base.voiceName : 'Aoede',
    wardrobePresetId: (nextPsych.formality ?? 45) >= 68 ? 'executive' : (nextPsych.formality ?? 45) <= 32 ? 'casual' : isRefine && base ? base.wardrobePresetId || 'smart_casual' : 'smart_casual',
    humanActionPresetId,
    defaultExpression: actionPreset.defaultExpression,
    defaultPose: actionPreset.defaultPose,
    knowledgeDomains: mergedDomains.length > 0 ? mergedDomains : ['Communication', 'Problem Solving'],
    skills: mergedSkills.length > 0 ? mergedSkills : ['Clear Explanation', 'Active Listening'],
    mentalModels: mergedModels.length > 0 ? mergedModels : ['Concrete before abstract'],
    personalityTraits: traits,
    signaturePhrases,
    avoidances: mergedAvoidances,
    backstory,
    audienceCalibration,
    nlOriginPrompt: text.slice(0, 600),
    revisionHistory: nextRevisionHistory,
    expertiseLevel,
    teachingMethod,
    customSyllabus: isRefine && base ? [base.customSyllabus, `Refinement: ${text}`].filter(Boolean).join(' | ').slice(0, 1200) : `Built from natural description: ${text}`.slice(0, 1200),
    psychology: {
      ...nextPsych,
      emotionalCalibration: nextPsych.warmth >= 82 ? 'Warm, reassuring, and human — makes the listener feel immediately heard and supported.' : nextPsych.directness >= 82 ? 'Candid, respectful, and high-signal — builds trust through honesty and clarity.' : nextPsych.emotionalCalibration,
    },
    greeting: isRefine && base?.greeting && !extractedName ? base.greeting : (nextPsych.formality ?? 45) <= 35 ? `Hey! I’m ${finalName}${finalCompany ? ` over at ${finalCompany}` : ''} — what’s on your mind?` : `Hi, I’m ${finalName}, ${finalRoleTitle}${finalCompany ? ` at ${finalCompany}` : ''}. Where should we dive in?`,
    callCount: isRefine && base ? base.callCount || 0 : 0,
    lastCalledAt: isRefine && base ? base.lastCalledAt || null : null,
  };

  return {
    person,
    diffSummary,
    samplePreview: buildInCharacterPreviewLine(person),
    confidence: primary ? 0.9 : 0.72,
    source: 'local_architect',
  };
}

export function generateWorldCastFromNaturalLanguage(description: string, opts: { defaultCompany?: string } = {}): WorldCastSynthesisResult {
  const text = String(description || '').trim();
  const company = extractCompany(text) || opts.defaultCompany || 'Custom Studio';
  const roleSeeds = [
    { key: 'ceo', match: /\b(ceo|founder|leader|exec|strategy)\b/i, prompt: `Visionary founder and CEO at ${company} focused on strategy and leverage` },
    { key: 'cfo', match: /\b(cfo|finance|money|pricing|budget|investor)\b/i, prompt: `Sharp CFO at ${company} specializing in unit economics, pricing, and cashflow` },
    { key: 'ugc', match: /\b(ugc|tiktok|creator|influencer|social|marketing|growth)\b/i, prompt: `Candid energetic TikTok UGC creator at ${company} who talks like a best friend with viral hooks` },
    { key: 'eng', match: /\b(cto|engineer|dev|tech|ai|architect|security)\b/i, prompt: `Pragmatic principal software architect and CTO at ${company} teaching from first principles` },
    { key: 'design', match: /\b(design|ux|ui|creative|brand)\b/i, prompt: `Witty creative director and UX designer at ${company} obsessed with clean storytelling` },
    { key: 'prof', match: /\b(professor|teacher|tutor|mentor|coach|scientist)\b/i, prompt: `Warm storytelling professor and mentor specializing in clear analogies and deep mastery` },
    { key: 'care', match: /\b(nurse|wellness|health|fitness|friend|confidant)\b/i, prompt: `Calm empathetic wellness specialist and everyday friend who validates first` },
    { key: 'legal', match: /\b(legal|lawyer|counsel|contract|compliance)\b/i, prompt: `Measured senior legal counsel at ${company} focused on plain-English contract safety` },
    { key: 'sales', match: /\b(sales|closer|negotiator|revenue|bd)\b/i, prompt: `Consultative sales advisor at ${company} focused on ROI framing and win-win deals` },
  ];

  const matched = roleSeeds.filter((s) => s.match.test(text));
  const selected = matched.length >= 2 ? matched.slice(0, 4) : [roleSeeds[0], roleSeeds[2], roleSeeds[4], roleSeeds[6]];
  const usedAvatars = new Set<string>();
  const now = new Date().toISOString();

  const people = selected.map((seed, idx) => {
    const res = synthesizePersonFromNaturalLanguage(seed.prompt, null, { defaultCompany: company });
    if (usedAvatars.has(res.person.avatarUrl)) {
      const alt = VERIFIED_NL_AVATAR_POOL.find((a) => !usedAvatars.has(a.id));
      if (alt) {
        res.person.avatarUrl = alt.id;
        res.person.thumbnailUrl = alt.thumbnailUrl;
        res.person.voiceName = alt.voice;
        if (!extractName(seed.prompt)) res.person.name = alt.defaultName;
      }
    }
    usedAvatars.add(res.person.avatarUrl);
    res.person.id = `wp_gen_${Date.now()}_${idx}`;
    return res.person;
  });

  const worldName = /\b(launch|startup|team|company|agency|squad)\b/i.test(text)
    ? `${company} Launch World`
    : /\b(fitness|health|wellness|coach)\b/i.test(text)
    ? `${company} Performance World`
    : /\b(academy|school|mentor|learn|university)\b/i.test(text)
    ? `${company} Academy World`
    : `${company} World`;

  return {
    world: {
      id: `world_gen_${Date.now()}`,
      name: worldName,
      category: /\b(creator|ugc|marketing|brand)\b/i.test(text) ? 'brand_ugc_cast' : 'company_team',
      emoji: '🌍',
      description: text.slice(0, 360),
      settingTone: 'Custom AI-architected cast tailored to your brief',
      createdAt: now,
      updatedAt: now,
      people,
    },
    people,
    diffSummary: [`Generated "${worldName}" with ${people.length} distinct people`],
    source: 'local_architect',
  };
}

export async function architectPersonalityWithAI(
  params: { mode?: 'create' | 'refine' | 'world_cast'; description?: string; existingPerson?: WorldPerson | null; worldContext?: string },
  opts: { fetchFn?: typeof fetch; forceLocal?: boolean; timeoutMs?: number; defaultCompany?: string } = {}
): Promise<PersonalitySynthesisResult | WorldCastSynthesisResult> {
  const mode = params.mode || 'create';
  const cleanDesc = String(params.description || '').trim();
  const localResult =
    mode === 'world_cast'
      ? generateWorldCastFromNaturalLanguage(cleanDesc, opts)
      : synthesizePersonFromNaturalLanguage(cleanDesc, mode === 'refine' ? params.existingPerson || null : null, opts);

  const fetchImpl = opts.fetchFn || (typeof fetch === 'function' ? fetch : null);
  if (!fetchImpl || opts.forceLocal || !cleanDesc) return localResult;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs || 7000);
  try {
    const res = await fetchImpl('/api/maya-worlds-architect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ mode, description: cleanDesc, existingPerson: mode === 'refine' ? params.existingPerson : undefined, worldContext: params.worldContext }),
    });
    if (!res.ok) return localResult;
    const data = await res.json();
    if (!data?.ok || data.fallbackToLocal) return localResult;

    if (mode === 'world_cast' && Array.isArray(data.people) && data.people.length > 0) {
      const lr = localResult as WorldCastSynthesisResult;
      const mergedPeople = data.people.map((p: Partial<WorldPerson>, idx: number) => {
        const safeUrl = VERIFIED_AVATAR_URL_SET.has(String(p.avatarUrl || '')) ? String(p.avatarUrl) : VERIFIED_NL_AVATAR_POOL[idx % VERIFIED_NL_AVATAR_POOL.length].id;
        const avatarMeta = VERIFIED_NL_AVATAR_POOL.find((a) => a.id === safeUrl);
        return { ...(lr.people[idx] || lr.people[0]), ...p, id: `wp_ai_${Date.now()}_${idx}`, avatarUrl: safeUrl, thumbnailUrl: avatarMeta?.thumbnailUrl || '' };
      });
      return { world: { ...lr.world, ...(data.world || {}), people: mergedPeople }, people: mergedPeople, diffSummary: data.diffSummary?.length ? data.diffSummary : lr.diffSummary, source: 'gemini_architect' };
    }

    if (data.person) {
      const lr = localResult as PersonalitySynthesisResult;
      const safeUrl = VERIFIED_AVATAR_URL_SET.has(String(data.person.avatarUrl || '')) ? String(data.person.avatarUrl) : lr.person.avatarUrl;
      const avatarMeta = VERIFIED_NL_AVATAR_POOL.find((a) => a.id === safeUrl);
      const mergedPerson: WorldPerson = {
        ...lr.person,
        ...data.person,
        id: lr.person.id,
        avatarUrl: safeUrl,
        thumbnailUrl: avatarMeta?.thumbnailUrl || lr.person.thumbnailUrl,
        psychology: { ...lr.person.psychology, ...(data.person.psychology || {}) },
        revisionHistory: lr.person.revisionHistory,
      };
      return { person: mergedPerson, diffSummary: data.diffSummary?.length ? data.diffSummary : lr.diffSummary, samplePreview: data.samplePreview || buildInCharacterPreviewLine(mergedPerson), confidence: 0.96, source: 'gemini_architect' };
    }
    return localResult;
  } catch {
    return localResult;
  } finally {
    clearTimeout(timer);
  }
}
