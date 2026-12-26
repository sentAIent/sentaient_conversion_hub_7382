/**
 * Unified Client Maya Engine
 * Connects sentAIent UI components to Gemini 3 Flash (/api/maya-agent),
 * Gemini Neural Voice (/api/maya-speech) with pipelined sentence streaming,
 * custom Knowledge Base management, Pronunciation Studio lexicon,
 * Gemini audio transcription (/api/maya-transcribe),
 * full-duplex VAD barge-in, live camera vision, and persistent companion memory.
 */

import { ECOSYSTEM_APPS, ROLE_STACKS, findEcosystemApp } from './ecosystemBridge';
import {
  buildAvatarProgressBriefing,
  buildConversationalQuestionPrompt,
  isPersonalityProgressQuery,
  loadPersonalityEvaluation,
  recordConversationObservation,
  savePersonalityEvaluation,
} from './mayaPersonalityEvaluation';
import { cleanTextForLipSync, sharedLipSyncController } from './mayaLipSync';
import { normalizeLightingPresetId } from './mayaAvatarPresence';

export const MAYA_AVATAR_PRESETS = [
  {
    id: '/avatars/vrm1-sample.vrm',
    name: 'Maya / Angle (VRM 1.0)',
    subtitle: 'Flagship Expressive AI Companion',
    badge: 'VRM 1.0',
    category: 'anime',
    styleCategory: 'anime',
    thumbnailUrl: '/avatars/thumbs/vrm1-sample.png',
    swatchHex: '#f59e0b',
    gender: 'female',
    defaultVoice: 'Aoede',
    voiceStylePrompt: 'Speak warmly, naturally, and expressively as Angle, an approachable female companion.',
  },
  {
    id: '/avatars/robot-expressive.glb',
    name: 'BEMO (Animated Robot)',
    subtitle: 'Playful Expressive Studio Droid',
    badge: '3D Robot',
    category: 'robot',
    styleCategory: 'robot',
    thumbnailUrl: '/avatars/thumbs/robot-expressive.png',
    swatchHex: '#facc15',
    gender: 'neutral',
    defaultVoice: 'Puck',
    voiceStylePrompt: 'Speak with upbeat, playful, energetic curiosity.',
  },
  {
    id: '/avatars/cyber-xbot.glb',
    name: 'Nexus-X (Porcelain Android)',
    subtitle: 'Ceramic Studio Android with OLED Visor',
    badge: 'Android',
    category: 'robot',
    styleCategory: 'robot',
    thumbnailUrl: '/avatars/thumbs/cyber-xbot.png',
    swatchHex: '#38bdf8',
    gender: 'neutral',
    defaultVoice: 'Rasalgethi',
    voiceStylePrompt: 'Speak cleanly, crisply, and precisely like an advanced ceramic android intelligence.',
  },
  {
    id: 'procedural://lumi-bot',
    name: 'Lumi (Companion Bot)',
    subtitle: 'Pearl Ceramic Companion with Expressive OLED Face',
    badge: 'Companion Bot',
    category: 'robot',
    styleCategory: 'robot',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/lumi-bot.png',
    swatchHex: '#67e8f9',
    gender: 'neutral',
    defaultVoice: 'Zephyr',
    voiceStylePrompt: 'Speak gently, warmly, and playfully like a friendly luxury ceramic companion robot.',
  },
  {
    id: 'procedural://orion-automaton',
    name: 'Orion (Art-Deco Automaton)',
    subtitle: 'Brushed Brass & Blown-Glass Astrolabe Automaton',
    badge: 'Automaton',
    category: 'robot',
    styleCategory: 'robot',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/orion-automaton.png',
    swatchHex: '#d4a14a',
    gender: 'male',
    defaultVoice: 'Charon',
    voiceStylePrompt: 'Speak thoughtfully with classic mid-century horologist warmth and crisp articulation.',
  },
  {
    id: 'procedural://kitsune-spirit',
    name: 'Kitsune (Spirit Fox)',
    subtitle: 'Porcelain & Crimson-Gold Mythic Fox Companion',
    badge: 'Mythic Species',
    category: 'species',
    styleCategory: 'species',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/kitsune-spirit.png',
    swatchHex: '#e11d48',
    gender: 'female',
    defaultVoice: 'Callirrhoe',
    voiceStylePrompt: 'Speak gracefully, cleverly, and warmly like a serene mythic spirit fox.',
  },
  {
    id: 'procedural://sylph-flora',
    name: 'Sylph (Flora Spirit)',
    subtitle: 'Bioluminescent Jade & Lotus Botanical Entity',
    badge: 'Nature Species',
    category: 'species',
    styleCategory: 'species',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/sylph-flora.png',
    swatchHex: '#10b981',
    gender: 'female',
    defaultVoice: 'Achernar',
    voiceStylePrompt: 'Speak serenely, gently, and refreshingly like a living botanical spirit.',
  },
  {
    id: 'procedural://nova-celestial',
    name: 'Nova (Celestial Being)',
    subtitle: 'Starlight Quartz & Nebula Cosmic Entity',
    badge: 'Celestial',
    category: 'species',
    styleCategory: 'species',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/nova-celestial.png',
    swatchHex: '#a855f7',
    gender: 'neutral',
    defaultVoice: 'Despina',
    voiceStylePrompt: 'Speak luminously, calmly, and thoughtfully like an astral starlight guide.',
  },
  {
    id: 'procedural://draco-hatchling',
    name: 'Draco (Crystal Dragon)',
    subtitle: 'Sapphire & Pearl Iridescent Dragon Companion',
    badge: 'Crystal Dragon',
    category: 'species',
    styleCategory: 'species',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/draco-hatchling.png',
    swatchHex: '#0284c7',
    gender: 'male',
    defaultVoice: 'Achird',
    voiceStylePrompt: 'Speak brightly, warmly, and enthusiastically like a curious friendly crystal dragon.',
  },
  {
    id: 'procedural://neural-orb',
    name: 'Aether (Neural AI Orb)',
    subtitle: 'Audio-Reactive Plasma Core',
    badge: 'AI Hologram',
    category: 'ai',
    styleCategory: 'hologram-orb',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/neural-orb.png',
    swatchHex: '#00ffcc',
    gender: 'neutral',
    defaultVoice: 'Zephyr',
    voiceStylePrompt: 'Speak smoothly with calm, luminescent AI clarity.',
  },
  {
    id: '/avatars/sculpt-bust.glb',
    name: 'Socrates (Classical Bust)',
    subtitle: 'Classical Gilded Bronze Bust',
    badge: '3D Sculpture',
    category: 'ai',
    styleCategory: 'sculpture',
    thumbnailUrl: '/avatars/thumbs/sculpt-bust.png',
    swatchHex: '#eab308',
    gender: 'male',
    defaultVoice: 'Charon',
    voiceStylePrompt: 'Speak slowly, reflectively, and philosophically as classical mentor Socrates.',
  },
  {
    id: '/avatars/avatar-sample-a.vrm',
    name: 'Maya (Anime VRM)',
    subtitle: 'High-Detail VRoid Companion',
    badge: 'Anime VRM',
    category: 'anime',
    styleCategory: 'anime',
    thumbnailUrl: '/avatars/thumbs/avatar-sample-a.png',
    swatchHex: '#22d3ee',
    gender: 'female',
    defaultVoice: 'Leda',
    voiceStylePrompt: 'Speak brightly, warmly, and enthusiastically as Maya, a welcoming female AI companion.',
  },
  {
    id: '/avatars/avatar-sample-d.vrm',
    name: 'Astra (Stylized VRM)',
    subtitle: 'Sleek Futuristic Guide',
    badge: 'Anime VRM',
    category: 'anime',
    styleCategory: 'anime',
    thumbnailUrl: '/avatars/thumbs/avatar-sample-d.png',
    swatchHex: '#34d399',
    gender: 'female',
    defaultVoice: 'Autonoe',
    voiceStylePrompt: 'Speak with crisp, sleek, forward-looking composure.',
  },
  {
    id: '/avatars/avatar-sample-c.vrm',
    name: 'Kael (Neo-Minimalist VRM)',
    subtitle: 'Sleek Cyber-Style Anime Guide',
    badge: 'Anime VRM',
    category: 'anime',
    styleCategory: 'anime',
    thumbnailUrl: '/avatars/thumbs/avatar-sample-c.png',
    swatchHex: '#10b981',
    gender: 'male',
    defaultVoice: 'Orus',
    voiceStylePrompt: 'Speak firmly and deliberately with composed male poise.',
  },
  {
    id: '/avatars/alicia-solid.vrm',
    name: 'Alicia (Solid VRM)',
    subtitle: 'Twin-Tail VTuber Companion',
    badge: 'Classic Anime',
    category: 'anime',
    styleCategory: 'anime',
    thumbnailUrl: '/avatars/thumbs/alicia-solid.png',
    swatchHex: '#fb7185',
    gender: 'female',
    defaultVoice: 'Callirrhoe',
    voiceStylePrompt: 'Speak warmly with gentle conversational charm.',
  },
  {
    id: '/avatars/avatar-sample-b.vrm',
    name: 'Kuro (Cyberpunk VRM)',
    subtitle: 'Neo-Tokyo Streetwear Creator',
    badge: 'Cyberpunk VRM',
    category: 'anime',
    styleCategory: 'anime',
    thumbnailUrl: '/avatars/thumbs/avatar-sample-b.png',
    swatchHex: '#c084fc',
    gender: 'male',
    defaultVoice: 'Zubenelgenubi',
    voiceStylePrompt: 'Speak casually and sharply with witty technical confidence.',
  },
  {
    id: '/avatars/seed-san.vrm',
    name: 'Sora (Studio VRM)',
    subtitle: 'Warm Editorial Anime Companion',
    badge: 'Studio VRM',
    category: 'anime',
    styleCategory: 'anime',
    thumbnailUrl: '/avatars/thumbs/seed-san.png',
    swatchHex: '#38bdf8',
    gender: 'female',
    defaultVoice: 'Vindemiatrix',
    voiceStylePrompt: 'Speak clearly, warmly, and gently like a creative studio guide named Sora.',
  },
  {
    id: 'procedural://quantum-chronos',
    name: 'Chronos (Quantum Tesseract)',
    subtitle: '4D Relativistic Hypercore',
    badge: 'Quantum AI',
    category: 'ai',
    styleCategory: 'hologram-orb',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/quantum-chronos.png',
    swatchHex: '#d946ef',
    gender: 'neutral',
    defaultVoice: 'Schedar',
    voiceStylePrompt: 'Speak evenly and precisely as a composed quantum intelligence.',
  },
  // --- Professional & Enterprise Suite (All Users, Tailored for Enterprise Subscribers) ---
  {
    id: '/avatars/enterprise/business-male-ceo.glb',
    name: 'Richard Thorne — Chief Executive Officer',
    subtitle: 'Corporate Strategy, Board Governance & Vision (Executive Leadership)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-ceo.webp',
    gender: 'male',
    enterpriseRecommended: true,
    enterpriseDomain: 'Executive Leadership',
    defaultVoice: 'Algenib',
    voiceStylePrompt: 'Speak with seasoned, gravelly executive gravitas and calm authority as CEO Richard Thorne.',
  },
  {
    id: '/avatars/enterprise/business-female-01.glb',
    name: 'Victoria Vance — Chief Operating Officer',
    subtitle: 'Enterprise Operations & Real Estate Strategy (Sphinx CRE)',
    category: 'professional',
    rigType: 'valid',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-01.webp?v=valid2026',
    gender: 'female',
    enterpriseRecommended: true,
    enterpriseDomain: 'Sphinx CRE',
    defaultVoice: 'Kore',
    voiceStylePrompt: 'Speak with crisp, firm, strategic poise as Chief Operating Officer Victoria Vance.',
  },
  {
    id: '/avatars/enterprise/business-male-01.glb',
    name: 'Alexander Sterling — Managing Director',
    subtitle: 'Investment Banking & Quant Lead (Contango Quant)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-01.webp',
    gender: 'male',
    enterpriseRecommended: true,
    enterpriseDomain: 'Contango Quant',
    defaultVoice: 'Orus',
    voiceStylePrompt: 'Speak with commanding, measured investment-banking precision as Managing Director Alexander Sterling.',
  },
  {
    id: '/avatars/enterprise/business-female-02.glb',
    name: 'Elena Rostova — Chief Technical Officer',
    subtitle: 'Zero-Trust Infra & AI Systems (LightSpeed & Matrix)',
    category: 'professional',
    rigType: 'valid',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-02.webp?v=valid2026',
    gender: 'female',
    enterpriseRecommended: true,
    enterpriseDomain: 'LightSpeed & Matrix',
    defaultVoice: 'Erinome',
    voiceStylePrompt: 'Speak clearly, incisively, and analytically as Chief Technical Officer Elena Rostova.',
  },
  {
    id: '/avatars/enterprise/business-male-02.glb',
    name: 'Julian Mercer — Chief Legal Counsel',
    subtitle: 'General Counsel, Contracts & M&A (Legal Eagle)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-02.webp',
    gender: 'male',
    enterpriseRecommended: true,
    enterpriseDomain: 'Legal Eagle',
    defaultVoice: 'Charon',
    voiceStylePrompt: 'Speak with deep, deliberate legal authority as Chief Legal Counsel Julian Mercer.',
  },
  {
    id: '/avatars/enterprise/business-female-03.glb',
    name: 'Dr. Maya Lin — Chief Scientist',
    subtitle: 'AI Research, R&D & Frontier Systems (Maya & Pyramid)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-03.webp',
    gender: 'female',
    enterpriseRecommended: true,
    enterpriseDomain: 'Maya & Pyramid',
    defaultVoice: 'Despina',
    voiceStylePrompt: 'Speak smoothly and intellectually with frontier R&D curiosity as Chief Scientist Dr. Maya Lin.',
  },
  {
    id: '/avatars/enterprise/business-male-04.glb',
    name: 'Marcus Cole — Chief Financial Officer',
    subtitle: 'GAAP Accounting, Treasury & Tax Strategy (Liquid)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-04.webp',
    gender: 'male',
    enterpriseRecommended: true,
    enterpriseDomain: 'Liquid',
    defaultVoice: 'Sadaltager',
    voiceStylePrompt: 'Speak steadily and knowledgeably on capital and GAAP treasury strategy as CFO Marcus Cole.',
  },
  {
    id: '/avatars/enterprise/business-female-04.glb',
    name: 'Claire Beaumont — Chief Marketing Officer',
    subtitle: 'Omnichannel Revenue, Brand & Growth (Autopilot)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-04.webp',
    gender: 'female',
    enterpriseRecommended: true,
    enterpriseDomain: 'Autopilot',
    defaultVoice: 'Laomedeia',
    voiceStylePrompt: 'Speak with upbeat, polished charisma and persuasive clarity as CMO Claire Beaumont.',
  },
  {
    id: '/avatars/enterprise/business-male-06.glb',
    name: 'David Chen — Director of Quantitative Trading & Risk Mgmt',
    subtitle: 'Algorithmic Markets, Sports Analytics & Kelly Sizing (Contango & FantasyQuant)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-06.webp',
    gender: 'male',
    enterpriseRecommended: true,
    enterpriseDomain: 'Contango & FantasyQuant',
    defaultVoice: 'Iapetus',
    voiceStylePrompt: 'Speak briskly, clearly, and quantitatively as Quantitative Trading Director David Chen.',
  },
  {
    id: '/avatars/enterprise/business-female-05.glb',
    name: 'Nadia Al-Mansoor — Director of Human Resources',
    subtitle: 'Talent Strategy, Culture & People Ops (People & Culture)',
    category: 'professional',
    rigType: 'valid',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-05.webp',
    gender: 'female',
    enterpriseRecommended: true,
    enterpriseDomain: 'People & Culture',
    defaultVoice: 'Sulafat',
    voiceStylePrompt: 'Speak warmly, empathetically, and articulately on talent and culture as HR Director Nadia Al-Mansoor.',
  },
  {
    id: 'procedural://sovereign-monolith',
    name: 'Sovereign AI — Boardroom Monolith',
    subtitle: 'Obsidian & Gold Executive Core (Institutional Boardroom)',
    category: 'professional',
    styleCategory: 'professional',
    rigType: 'procedural',
    thumbnailUrl: '/avatars/thumbs/sovereign-monolith.png',
    swatchHex: '#d4af37',
    gender: 'neutral',
    enterpriseRecommended: true,
    enterpriseDomain: 'Institutional Boardroom',
    defaultVoice: 'Schedar',
    voiceStylePrompt: 'Speak with balanced, calm institutional clarity as the Sovereign AI Boardroom Core.',
  },
  // --- Everyday People & Active Lifestyle Section (15 Realistic Everyday People + 5 Clean Athletes) ---
  {
    id: '/avatars/everyday/everyday-barista.glb',
    name: 'Maya Alvarez — Neighborhood Coffee Roaster',
    subtitle: 'Local Small Business, Hospitality & Everyday Conversation',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-barista.png',
    gender: 'female',
    defaultVoice: 'Aoede',
    voiceStylePrompt: 'Speak warmly, naturally, and cheerfully like a friendly neighborhood coffee roaster named Maya Alvarez.',
    defaultCustomization: {
      height: 0.99,
      build: 0.99,
      shoulderWidth: 0.98,
      waistWidth: 0.96,
      headScale: 1.0,
      faceWidth: 0.99,
      cheekFullness: 0.08,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['gold_hoops', 'fitness_watch'],
      bodyPresetId: 'classic',
      facePresetId: 'balanced',
    },
  },
  {
    id: '/avatars/everyday/everyday-founder.glb',
    name: 'Samir Patel — Indie Startup Founder',
    subtitle: 'Product Building, Everyday Ops & Practical Advice',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'valid',
    thumbnailUrl: '/avatars/thumbs/everyday-founder.png',
    gender: 'male',
    defaultVoice: 'Achird',
    voiceStylePrompt: 'Speak thoughtfully, casually, and encouragingly like indie founder Samir Patel.',
    defaultCustomization: {
      height: 1.01,
      build: 0.98,
      shoulderWidth: 1.0,
      waistWidth: 0.97,
      headScale: 1.0,
      faceWidth: 0.99,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['fitness_watch'],
      bodyPresetId: 'classic',
      facePresetId: 'oval',
    },
  },
  {
    id: '/avatars/everyday/everyday-nurse.glb',
    name: 'Hannah Brooks — Pediatric Nurse',
    subtitle: 'Healthcare Empathy, Family Care & Calm Guidance',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-nurse.png',
    gender: 'female',
    defaultVoice: 'Sulafat',
    voiceStylePrompt: 'Speak gently, reassuringly, and practically like pediatric nurse Hannah Brooks.',
    defaultCustomization: {
      height: 0.98,
      build: 0.98,
      shoulderWidth: 0.97,
      headScale: 1.0,
      cheekFullness: 0.1,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['diamond_studs', 'wedding_band_platinum'],
      bodyPresetId: 'classic',
      facePresetId: 'round',
    },
  },
  {
    id: '/avatars/everyday/everyday-architect.glb',
    name: "Liam O'Connor — Residential Architect",
    subtitle: 'Home Design, Spatial Planning & Real-World Craft',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-architect.png',
    gender: 'male',
    defaultVoice: 'Umbriel',
    voiceStylePrompt: 'Speak calmly, warmly, and clearly like residential architect Liam O’Connor.',
    defaultCustomization: {
      height: 1.03,
      build: 1.01,
      shoulderWidth: 1.02,
      headScale: 1.0,
      jawWidth: 1.02,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['wedding_band_gold'],
      bodyPresetId: 'classic',
      facePresetId: 'balanced',
    },
  },
  {
    id: '/avatars/everyday/everyday-teacher.glb',
    name: 'Grace Kim — High School Literature Teacher',
    subtitle: 'Learning, Writing, Curiosity & Clear Explanations',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'valid',
    thumbnailUrl: '/avatars/thumbs/everyday-teacher.png',
    gender: 'female',
    defaultVoice: 'Vindemiatrix',
    voiceStylePrompt: 'Speak articulately, warmly, and patiently like literature teacher Grace Kim.',
    defaultCustomization: {
      height: 0.98,
      build: 0.97,
      shoulderWidth: 0.98,
      headScale: 1.0,
      faceWidth: 0.98,
      cheekFullness: 0.08,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['silver_hoops'],
      bodyPresetId: 'classic',
      facePresetId: 'oval',
    },
  },
  {
    id: '/avatars/everyday/everyday-designer.glb',
    name: 'Chloe Bennett — Product & Brand Designer',
    subtitle: 'UX Simplicity, Visual Taste & Creative Feedback',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'valid',
    thumbnailUrl: '/avatars/thumbs/everyday-designer.png',
    gender: 'female',
    defaultVoice: 'Zephyr',
    voiceStylePrompt: 'Speak brightly, crisply, and creatively like product designer Chloe Bennett.',
    defaultCustomization: {
      height: 1.0,
      build: 0.96,
      shoulderWidth: 0.97,
      headScale: 1.0,
      faceWidth: 0.98,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['gold_hoops', 'fitness_watch'],
      bodyPresetId: 'slim',
      facePresetId: 'heart',
    },
  },
  {
    id: '/avatars/everyday/everyday-engineer.glb',
    name: 'Noah Washington — Remote Software Engineer',
    subtitle: 'Everyday Tech, Productivity & Builder Workflows',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-engineer.png',
    gender: 'male',
    defaultVoice: 'Puck',
    voiceStylePrompt: 'Speak casually, clearly, and pragmatically like remote software engineer Noah Washington.',
    defaultCustomization: {
      height: 1.01,
      build: 1.0,
      shoulderWidth: 1.01,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['fitness_watch'],
      bodyPresetId: 'classic',
      facePresetId: 'balanced',
    },
  },
  {
    id: '/avatars/everyday/everyday-parent.glb',
    name: 'Rachel Morales — Home Chef & Busy Parent',
    subtitle: 'Family Scheduling, Meal Prep & Practical Living',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-parent.png',
    gender: 'female',
    defaultVoice: 'Callirrhoe',
    voiceStylePrompt: 'Speak warmly, humorously, and down-to-earth like home chef and busy parent Rachel Morales.',
    defaultCustomization: {
      height: 0.97,
      build: 1.01,
      shoulderWidth: 0.98,
      headScale: 1.0,
      cheekFullness: 0.12,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['diamond_studs', 'wedding_band_gold'],
      bodyPresetId: 'classic',
      facePresetId: 'round',
    },
  },
  {
    id: '/avatars/everyday/everyday-photographer.glb',
    name: 'Mateo Rivera — Documentary Photographer',
    subtitle: 'Visual Storytelling, Travel Notes & Human Moments',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-photographer.png',
    gender: 'male',
    defaultVoice: 'Algieba',
    voiceStylePrompt: 'Speak observantly, warmly, and naturally like documentary photographer Mateo Rivera.',
    defaultCustomization: {
      height: 1.02,
      build: 1.01,
      shoulderWidth: 1.02,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['fitness_watch'],
      bodyPresetId: 'classic',
      facePresetId: 'balanced',
    },
  },
  {
    id: '/avatars/everyday/everyday-bookseller.glb',
    name: 'Arthur Bennett — Independent Bookstore Owner',
    subtitle: 'Books, Community Events & Thoughtful Dialogue',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-bookseller.png',
    gender: 'male',
    defaultVoice: 'Enceladus',
    voiceStylePrompt: 'Speak kindly, reflectively, and conversationally like bookstore owner Arthur Bennett.',
    defaultCustomization: {
      height: 1.0,
      build: 1.03,
      shoulderWidth: 1.01,
      headScale: 1.0,
      cheekFullness: 0.08,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['wedding_band_gold'],
      bodyPresetId: 'classic',
      facePresetId: 'balanced',
    },
  },
  {
    id: '/avatars/everyday/everyday-gradstudent.glb',
    name: 'Zoe Chen — Graduate Psychology Researcher',
    subtitle: 'Human Behavior, Study Coaching & Everyday Science',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'valid',
    thumbnailUrl: '/avatars/thumbs/everyday-gradstudent.png',
    gender: 'female',
    defaultVoice: 'Despina',
    voiceStylePrompt: 'Speak thoughtfully, clearly, and curiously like graduate researcher Zoe Chen.',
    defaultCustomization: {
      height: 0.97,
      build: 0.95,
      shoulderWidth: 0.96,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['silver_hoops'],
      bodyPresetId: 'slim',
      facePresetId: 'oval',
    },
  },
  {
    id: '/avatars/everyday/everyday-counselor.glb',
    name: 'Aisha Hassan — Community Counselor',
    subtitle: 'Active Listening, Personal Growth & Everyday Clarity',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'valid',
    thumbnailUrl: '/avatars/thumbs/everyday-counselor.png',
    gender: 'female',
    defaultVoice: 'Achernar',
    voiceStylePrompt: 'Speak softly, empathetically, and reassuringly like community counselor Aisha Hassan.',
    defaultCustomization: {
      height: 0.99,
      build: 0.99,
      shoulderWidth: 0.98,
      headScale: 1.0,
      cheekFullness: 0.08,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['diamond_studs'],
      bodyPresetId: 'classic',
      facePresetId: 'heart',
    },
  },
  {
    id: '/avatars/everyday/everyday-craftsman.glb',
    name: 'Owen Gallagher — Custom Furniture Maker',
    subtitle: 'Woodworking, Practical DIY & Honest Advice',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-craftsman.png',
    gender: 'male',
    defaultVoice: 'Sadaltager',
    voiceStylePrompt: 'Speak plainly, steadily, and warmly like furniture maker Owen Gallagher.',
    defaultCustomization: {
      height: 1.03,
      build: 1.04,
      shoulderWidth: 1.04,
      headScale: 1.0,
      jawWidth: 1.03,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['wedding_band_platinum'],
      bodyPresetId: 'classic',
      facePresetId: 'square',
    },
  },
  {
    id: '/avatars/everyday/everyday-musician.glb',
    name: 'Nora Lindqvist — Acoustic Songwriter',
    subtitle: 'Indie Music, Creative Habits & Authentic Storytelling',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-musician.png',
    gender: 'female',
    defaultVoice: 'Autonoe',
    voiceStylePrompt: 'Speak warmly, creatively, and conversationally like acoustic songwriter Nora Lindqvist.',
    defaultCustomization: {
      height: 0.99,
      build: 0.96,
      shoulderWidth: 0.97,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['gold_hoops'],
      bodyPresetId: 'slim',
      facePresetId: 'oval',
    },
  },
  {
    id: '/avatars/everyday/everyday-retiree.glb',
    name: 'Walter Hughes — Retired High School Principal',
    subtitle: 'Life Stories, Mentorship & Family Milestones',
    badge: 'Everyday',
    category: 'lifestyle',
    lifestyleGroup: 'everyday',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-retiree.png',
    gender: 'male',
    defaultVoice: 'Schedar',
    voiceStylePrompt: 'Speak kindly, humorously, and with calm wisdom like retired principal Walter Hughes.',
    defaultCustomization: {
      height: 1.0,
      build: 1.04,
      shoulderWidth: 1.01,
      headScale: 1.0,
      cheekFullness: 0.1,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['wedding_band_gold'],
      bodyPresetId: 'classic',
      facePresetId: 'round',
    },
  },
  // --- Active & Athletes (5 Clean, Realistic Profiles) ---
  {
    id: '/avatars/everyday/everyday-snowboarder.glb',
    name: 'Skyler Hayes — Alpine Snowboarder',
    subtitle: 'Mountain Culture, Winter Travel & Active Lifestyle',
    badge: 'Active',
    category: 'lifestyle',
    lifestyleGroup: 'sports',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-snowboarder.png',
    gender: 'female',
    defaultVoice: 'Leda',
    voiceStylePrompt: 'Speak with upbeat, grounded mountain energy as alpine snowboarder Skyler Hayes.',
    defaultCustomization: {
      height: 1.0,
      build: 1.0,
      shoulderWidth: 1.02,
      headScale: 1.0,
      faceWidth: 0.98,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['fitness_watch'],
      bodyPresetId: 'athletic',
      facePresetId: 'oval',
    },
  },
  {
    id: '/avatars/everyday/everyday-skateboarder.glb',
    name: 'Devon Brooks — Street Skateboarder',
    subtitle: 'Skate Culture, Everyday Streetwear & Creator Content',
    badge: 'Active',
    category: 'lifestyle',
    lifestyleGroup: 'sports',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-skateboarder.png',
    gender: 'male',
    defaultVoice: 'Zubenelgenubi',
    voiceStylePrompt: 'Speak relaxed, authentic, and witty like street skateboarder Devon Brooks.',
    defaultCustomization: {
      height: 0.99,
      build: 0.97,
      shoulderWidth: 1.01,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['fitness_watch'],
      bodyPresetId: 'slim',
      facePresetId: 'balanced',
    },
  },
  {
    id: '/avatars/everyday/everyday-yoga.glb',
    name: 'Priya Nair — Yoga & Mindfulness Coach',
    subtitle: 'Mobility, Breathwork & Sustainable Wellness',
    badge: 'Active',
    category: 'lifestyle',
    lifestyleGroup: 'sports',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-yoga.png',
    gender: 'female',
    defaultVoice: 'Kore',
    voiceStylePrompt: 'Speak calmly, warmly, and clearly as yoga and mindfulness coach Priya Nair.',
    defaultCustomization: {
      height: 0.98,
      build: 0.96,
      shoulderWidth: 0.98,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['gold_hoops', 'fitness_watch'],
      bodyPresetId: 'slim',
      facePresetId: 'heart',
    },
  },
  {
    id: '/avatars/everyday/everyday-runner.glb',
    name: 'Jordan Ellis — Marathon & Trail Runner',
    subtitle: 'Endurance Training, Recovery Pacing & Outdoor Health',
    badge: 'Active',
    category: 'lifestyle',
    lifestyleGroup: 'sports',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-runner.png',
    gender: 'male',
    defaultVoice: 'Iapetus',
    voiceStylePrompt: 'Speak clearly, steadily, and motivatingly like marathon runner Jordan Ellis.',
    defaultCustomization: {
      height: 1.03,
      build: 0.98,
      shoulderWidth: 1.02,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['fitness_watch'],
      bodyPresetId: 'athletic',
      facePresetId: 'balanced',
    },
  },
  {
    id: '/avatars/everyday/everyday-tennis.glb',
    name: 'Sofia Conti — Club Tennis Coach',
    subtitle: 'Court Strategy, Technique & Everyday Fitness',
    badge: 'Active',
    category: 'lifestyle',
    lifestyleGroup: 'sports',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/thumbs/everyday-tennis.png',
    gender: 'female',
    defaultVoice: 'Laomedeia',
    voiceStylePrompt: 'Speak crisply, encouragingly, and brightly as club tennis coach Sofia Conti.',
    defaultCustomization: {
      height: 1.01,
      build: 0.98,
      shoulderWidth: 1.01,
      headScale: 1.0,
      hairStyle: 'default',
      topGarment: 'none',
      bottomGarment: 'none',
      accessories: ['fitness_watch', 'silver_hoops'],
      bodyPresetId: 'athletic',
      facePresetId: 'oval',
    },
  },
];

export const LEGACY_LIFESTYLE_AVATAR_MAP = {
  '/avatars/enterprise/business-female-04.glb#lifestyle-barista': '/avatars/everyday/everyday-barista.glb',
  '/avatars/enterprise/business-male-06.glb#lifestyle-founder': '/avatars/everyday/everyday-founder.glb',
  '/avatars/enterprise/business-female-03.glb#lifestyle-nurse': '/avatars/everyday/everyday-nurse.glb',
  '/avatars/enterprise/business-male-02.glb#lifestyle-architect': '/avatars/everyday/everyday-architect.glb',
  '/avatars/enterprise/business-female-01.glb#lifestyle-teacher': '/avatars/everyday/everyday-teacher.glb',
  '/avatars/enterprise/business-female-02.glb#lifestyle-designer': '/avatars/everyday/everyday-designer.glb',
  '/avatars/enterprise/business-male-04.glb#lifestyle-engineer': '/avatars/everyday/everyday-engineer.glb',
  '/avatars/enterprise/business-female-05.glb#lifestyle-parent': '/avatars/everyday/everyday-parent.glb',
  '/avatars/enterprise/business-male-01.glb#lifestyle-photographer': '/avatars/everyday/everyday-photographer.glb',
  '/avatars/enterprise/business-male-ceo.glb#lifestyle-bookseller': '/avatars/everyday/everyday-bookseller.glb',
  '/avatars/enterprise/business-female-03.glb#lifestyle-gradstudent': '/avatars/everyday/everyday-gradstudent.glb',
  '/avatars/enterprise/business-female-05.glb#lifestyle-counselor': '/avatars/everyday/everyday-counselor.glb',
  '/avatars/enterprise/business-male-02.glb#lifestyle-craftsman': '/avatars/everyday/everyday-craftsman.glb',
  '/avatars/enterprise/business-female-04.glb#lifestyle-musician': '/avatars/everyday/everyday-musician.glb',
  '/avatars/enterprise/business-male-ceo.glb#lifestyle-retiree': '/avatars/everyday/everyday-retiree.glb',
  '/avatars/enterprise/business-female-01.glb#lifestyle-snowboarder': '/avatars/everyday/everyday-snowboarder.glb',
  '/avatars/enterprise/business-male-04.glb#lifestyle-skateboarder': '/avatars/everyday/everyday-skateboarder.glb',
  '/avatars/enterprise/business-female-05.glb#lifestyle-yoga': '/avatars/everyday/everyday-yoga.glb',
  '/avatars/enterprise/business-male-01.glb#lifestyle-runner': '/avatars/everyday/everyday-runner.glb',
  '/avatars/enterprise/business-female-02.glb#lifestyle-tennis': '/avatars/everyday/everyday-tennis.glb',
};

export function getMayaAvatarPreset(id) {
  if (!id) return MAYA_AVATAR_PRESETS[0];
  const exact = MAYA_AVATAR_PRESETS.find((av) => av.id === id);
  if (exact) return exact;
  const legacyMapped = LEGACY_LIFESTYLE_AVATAR_MAP[String(id).replace(/^\/maya\//, '/')];
  if (legacyMapped) {
    const mappedMatch = MAYA_AVATAR_PRESETS.find((av) => av.id === legacyMapped);
    if (mappedMatch) return mappedMatch;
  }
  const base = String(id).split('#')[0];
  if (base === '/avatars/realistic-soldier.glb') {
    return MAYA_AVATAR_PRESETS.find((av) => av.id === '/avatars/enterprise/business-male-01.glb') || MAYA_AVATAR_PRESETS[0];
  }
  if (base === '/avatars/realistic-male.glb') {
    return MAYA_AVATAR_PRESETS.find((av) => av.id === '/avatars/enterprise/business-male-04.glb') || MAYA_AVATAR_PRESETS[0];
  }
  return MAYA_AVATAR_PRESETS.find((av) => av.id === base) || MAYA_AVATAR_PRESETS[0];
}

export const MAYA_PERSONAS = [
  {
    id: 'maya',
    name: 'Maya',
    role: 'Executive AI Concierge',
    description: 'Warm, perceptive AI concierge for ecosystem navigation, stack design & growth.',
    defaultVoice: 'Aoede',
  },
  {
    id: 'angle',
    name: 'Angle',
    role: 'Executive Coach',
    description: 'ROI-focused, direct business & execution strategist.',
    defaultVoice: 'Kore',
  },
  {
    id: 'orion',
    name: 'Orion',
    role: 'CTO Architect',
    description: 'Systems, Zero-Trust edge security & architecture specialist.',
    defaultVoice: 'Zephyr',
  },
  {
    id: 'socrates',
    name: 'Socrates',
    role: 'Strategic Mentor',
    description: 'Surfaces hidden assumptions and second-order strategic clarity.',
    defaultVoice: 'Charon',
  },
  {
    id: 'dr_insight',
    name: 'Dr. Insight',
    role: 'Behavioral Strategist',
    description: 'Identifies cognitive blind spots and decision leverage.',
    defaultVoice: 'Algenib',
  },
  {
    id: 'language_tutor',
    name: 'Maya Tutor',
    role: 'Language & Culture Coach',
    description: 'Multilingual fluency & natural phrasing mentor.',
    defaultVoice: 'Leda',
  },
];

export const MAYA_WORKFLOWS = [
  { id: 'concierge', label: 'Concierge', hint: 'Navigate ecosystem worlds, stacks & sandboxes' },
  { id: 'planner', label: 'Planner', hint: 'Break goals into concrete milestones' },
  { id: 'council', label: '4-Voice Council', hint: 'Visionary, Realist, Contrarian & User Advocate' },
  { id: 'socratic', label: 'Socratic', hint: 'Challenge blind spots with precision questions' },
  { id: 'language_tutor', label: 'Language', hint: 'Multilingual practice & natural feedback' },
  { id: 'zen', label: 'Zen', hint: 'Calm grounding cadence & mental clarity' },
];

export const MAYA_VOICES = [
  // Female Studio Voices
  { id: 'Aoede', label: 'Aoede', gender: 'female', tone: 'Breezy, warm studio female (Default)', pitchHint: 1.02, rateHint: 1.0, browserVoiceHints: ['ava', 'samantha', 'allison', 'google us english', 'jenny', 'aria'] },
  { id: 'Kore', label: 'Kore', gender: 'female', tone: 'Firm, crisp executive female', pitchHint: 0.99, rateHint: 0.99, browserVoiceHints: ['victoria', 'kate', 'serena', 'samantha', 'aria'] },
  { id: 'Leda', label: 'Leda', gender: 'female', tone: 'Youthful, bright conversational female', pitchHint: 1.03, rateHint: 1.02, browserVoiceHints: ['ava', 'samantha', 'karen', 'jenny', 'aria'] },
  { id: 'Zephyr', label: 'Zephyr', gender: 'female', tone: 'Bright, agile modern female', pitchHint: 1.03, rateHint: 1.01, browserVoiceHints: ['moira', 'samantha', 'allison', 'aria'] },
  { id: 'Gacrux', label: 'Gacrux', gender: 'female', tone: 'Mature, poised leadership female', pitchHint: 0.96, rateHint: 0.97, browserVoiceHints: ['kate', 'karen', 'victoria', 'fiona'] },
  { id: 'Sulafat', label: 'Sulafat', gender: 'female', tone: 'Warm, empathetic people-first female', pitchHint: 1.01, rateHint: 0.98, browserVoiceHints: ['ava', 'allison', 'tessa', 'samantha'] },
  { id: 'Despina', label: 'Despina', gender: 'female', tone: 'Smooth, articulate research female', pitchHint: 1.0, rateHint: 0.99, browserVoiceHints: ['serena', 'karen', 'moira', 'samantha'] },
  { id: 'Erinome', label: 'Erinome', gender: 'female', tone: 'Clear, analytical technical female', pitchHint: 0.99, rateHint: 1.0, browserVoiceHints: ['victoria', 'tessa', 'kate', 'allison'] },
  { id: 'Autonoe', label: 'Autonoe', gender: 'female', tone: 'Bright, spirited futuristic female', pitchHint: 1.03, rateHint: 1.02, browserVoiceHints: ['karen', 'ava', 'samantha', 'jenny'] },
  { id: 'Callirrhoe', label: 'Callirrhoe', gender: 'female', tone: 'Easy-going, melodic companion female', pitchHint: 1.03, rateHint: 1.0, browserVoiceHints: ['samantha', 'ava', 'kyoko', 'tessa'] },
  { id: 'Laomedeia', label: 'Laomedeia', gender: 'female', tone: 'Upbeat, charismatic marketing female', pitchHint: 1.03, rateHint: 1.02, browserVoiceHints: ['allison', 'ava', 'samantha', 'aria'] },
  { id: 'Vindemiatrix', label: 'Vindemiatrix', gender: 'female', tone: 'Gentle, reassuring counselor female', pitchHint: 1.0, rateHint: 0.97, browserVoiceHints: ['tessa', 'moira', 'karen', 'samantha'] },
  { id: 'Achernar', label: 'Achernar', gender: 'female', tone: 'Soft, serene mindfulness female', pitchHint: 1.01, rateHint: 0.96, browserVoiceHints: ['serena', 'fiona', 'samantha'] },

  // Male Studio Voices
  { id: 'Algenib', label: 'Algenib', gender: 'male', tone: 'Gravelly, seasoned senior male (CEO)', pitchHint: 0.93, rateHint: 0.96, browserVoiceHints: ['arthur', 'daniel', 'george', 'alex', 'david'] },
  { id: 'Charon', label: 'Charon', gender: 'male', tone: 'Deep, deliberative authority male', pitchHint: 0.93, rateHint: 0.97, browserVoiceHints: ['daniel', 'arthur', 'george', 'david', 'alex'] },
  { id: 'Orus', label: 'Orus', gender: 'male', tone: 'Firm, commanding executive male', pitchHint: 0.94, rateHint: 0.98, browserVoiceHints: ['alex', 'daniel', 'oliver', 'guy', 'david'] },
  { id: 'Fenrir', label: 'Fenrir', gender: 'male', tone: 'Resonant, driven baritone male', pitchHint: 0.94, rateHint: 1.0, browserVoiceHints: ['oliver', 'alex', 'david', 'james', 'daniel'] },
  { id: 'Puck', label: 'Puck', gender: 'male', tone: 'Upbeat, energetic companion male', pitchHint: 1.0, rateHint: 1.02, browserVoiceHints: ['aaron', 'guy', 'alex', 'daniel'] },
  { id: 'Sadaltager', label: 'Sadaltager', gender: 'male', tone: 'Knowledgeable, steady CFO male', pitchHint: 0.94, rateHint: 0.98, browserVoiceHints: ['daniel', 'alex', 'david', 'george'] },
  { id: 'Rasalgethi', label: 'Rasalgethi', gender: 'male', tone: 'Informative, precise technical male', pitchHint: 0.96, rateHint: 1.0, browserVoiceHints: ['alex', 'aaron', 'daniel', 'david'] },
  { id: 'Algieba', label: 'Algieba', gender: 'male', tone: 'Smooth, confident studio male', pitchHint: 0.95, rateHint: 0.99, browserVoiceHints: ['aaron', 'alex', 'daniel', 'oliver'] },
  { id: 'Iapetus', label: 'Iapetus', gender: 'male', tone: 'Clear, brisk quantitative male', pitchHint: 0.97, rateHint: 1.01, browserVoiceHints: ['alex', 'oliver', 'david', 'daniel'] },
  { id: 'Schedar', label: 'Schedar', gender: 'male', tone: 'Even, composed institutional male', pitchHint: 0.94, rateHint: 0.97, browserVoiceHints: ['george', 'daniel', 'arthur', 'alex'] },
  { id: 'Achird', label: 'Achird', gender: 'male', tone: 'Friendly, approachable male', pitchHint: 0.98, rateHint: 1.0, browserVoiceHints: ['aaron', 'alex', 'daniel', 'oliver'] },
  { id: 'Umbriel', label: 'Umbriel', gender: 'male', tone: 'Easy-going, calm mentor male', pitchHint: 0.95, rateHint: 0.98, browserVoiceHints: ['oliver', 'alex', 'daniel'] },
  { id: 'Enceladus', label: 'Enceladus', gender: 'male', tone: 'Reflective, subtle male', pitchHint: 0.95, rateHint: 0.97, browserVoiceHints: ['daniel', 'oliver', 'alex'] },
  { id: 'Zubenelgenubi', label: 'Zubenelgenubi', gender: 'male', tone: 'Casual, sharp streetwear male', pitchHint: 0.98, rateHint: 1.02, browserVoiceHints: ['aaron', 'alex', 'oliver', 'daniel'] },
];

export function resolveVoiceForAvatar(preset, currentVoiceName) {
  const fallback = preset?.defaultVoice || (preset?.gender === 'male' ? 'Charon' : 'Aoede');
  if (!currentVoiceName) return fallback;
  const spec = MAYA_VOICES.find((v) => v.id === currentVoiceName);
  if (!spec) return fallback;
  if (preset?.gender && preset.gender !== 'neutral' && spec.gender !== preset.gender) {
    return fallback;
  }
  return spec.id;
}

let cachedBrowserVoices = [];
let browserVoicesWarmed = false;
let voicesChangedBound = false;

export function prewarmSpeechVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const list = window.speechSynthesis.getVoices?.() || [];
    if (Array.isArray(list) && list.length > 0) {
      cachedBrowserVoices = list;
      browserVoicesWarmed = true;
    }
    if (!voicesChangedBound && typeof window.speechSynthesis.addEventListener === 'function') {
      voicesChangedBound = true;
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        try {
          const updated = window.speechSynthesis.getVoices?.() || [];
          if (Array.isArray(updated) && updated.length > 0) {
            cachedBrowserVoices = updated;
            browserVoicesWarmed = true;
          }
        } catch {
          // ignore
        }
      });
    }
  } catch {
    // ignore
  }
  return cachedBrowserVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  prewarmSpeechVoices();
}

const ROBOTIC_NOVELTY_BROWSER_RX =
  /\b(fred|ralph|albert|trinoids|zarvox|whisper|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe\s*organ|superstar|bad news|bahh|wobble|reed|rocko|sandy|shelley|flo|eddy|grandma|grandpa|junior|kathy|princess|espeak|eloquence|novelt|robot)\b/i;
const KNOWN_MALE_BROWSER_RX =
  /\b(daniel|david|alex|aaron|arthur|george|oliver|guy|james|matthew|stephen|andrew|brian|christopher|ryan|male)\b/i;
const KNOWN_FEMALE_BROWSER_RX =
  /\b(samantha|victoria|karen|moira|fiona|jenny|catherine|tessa|ava|allison|serena|kate|aria|sara|emma|zira|female)\b/i;

function scoreBrowserVoiceCandidate(v, hints) {
  const nm = String(v?.name || '').toLowerCase();
  let score = 0;
  if (/online\s*\(natural\)|natural|neural/i.test(nm)) score += 160;
  else if (/premium/i.test(nm)) score += 140;
  else if (/enhanced|siri/i.test(nm)) score += 125;
  else if (/google\s+us\s+english|google\s+uk\s+english\s+(female|male)/i.test(nm)) score += 115;
  else if (/microsoft\s+(aria|jenny|ava|emma|andrew|brian|guy)/i.test(nm)) score += 115;
  else if (/\b(ava|allison|samantha|daniel|alex|aria|jenny|guy|oliver|arthur)\b/i.test(nm)) score += 88;
  if (/compact|espeak|eloquence/i.test(nm)) score -= 80;
  if (v?.localService === false && /google|microsoft|neural|natural/i.test(nm)) score += 20;
  if (hints.length) {
    const idx = hints.findIndex((h) => nm.includes(h));
    if (idx !== -1) score += (hints.length - idx) * 18;
  }
  return score;
}

export function pickBrowserSpeechVoice(allVoices, { gender, voiceName, lang = 'en-US', baseRate = 1.0, basePitch = 1.0 } = {}) {
  const spec = MAYA_VOICES.find((v) => v.id === voiceName);
  const targetGender =
    gender === 'male' || gender === 'female' ? gender : spec?.gender || 'female';

  const voices = Array.isArray(allVoices) ? allVoices : [];
  const requestedLang = String(lang || 'en-US');
  const langPrefix = requestedLang.split('-')[0].toLowerCase();

  const langPool = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith(langPrefix));
  const englishPool = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('en'));
  const rawPool = langPool.length > 0 ? langPool : englishPool.length > 0 ? englishPool : voices;
  const nonNovelty = rawPool.filter((v) => !ROBOTIC_NOVELTY_BROWSER_RX.test(v.name || '') && !/compact/i.test(v.name || ''));
  const nonRoboticFallback = rawPool.filter((v) => !ROBOTIC_NOVELTY_BROWSER_RX.test(v.name || ''));
  const pool = nonNovelty.length > 0 ? nonNovelty : nonRoboticFallback.length > 0 ? nonRoboticFallback : rawPool;

  const sameGenderPool = pool.filter((v) =>
    targetGender === 'male'
      ? KNOWN_MALE_BROWSER_RX.test(v.name) && !KNOWN_FEMALE_BROWSER_RX.test(v.name)
      : KNOWN_FEMALE_BROWSER_RX.test(v.name) && !KNOWN_MALE_BROWSER_RX.test(v.name)
  );
  const searchPool = sameGenderPool.length > 0 ? sameGenderPool : pool;
  const hints = spec?.browserVoiceHints || [];

  let chosen = null;
  if (searchPool.length > 0) {
    chosen = [...searchPool].sort(
      (a, b) => scoreBrowserVoiceCandidate(b, hints) - scoreBrowserVoiceCandidate(a, hints)
    )[0];
  }

  let pitch = (spec?.pitchHint ?? (targetGender === 'male' ? 0.94 : 1.02)) * (Number(basePitch) || 1.0);
  if (chosen && sameGenderPool.length === 0) {
    pitch = targetGender === 'male' ? Math.min(pitch, 0.91) : Math.max(pitch, 1.04);
  }
  pitch = Math.max(0.86, Math.min(1.18, Number(pitch.toFixed(3))));
  const rate = Math.max(0.8, Math.min(1.25, Number(((Number(baseRate) || 1.0) * (spec?.rateHint ?? 1.0)).toFixed(3))));
  return { voice: chosen, pitch, rate, lang: chosen?.lang || requestedLang };
}

export const RESPONSE_STYLES = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'professional', label: 'Direct' },
  { id: 'warm', label: 'Warm' },
  { id: 'concise', label: 'Concise' },
  { id: 'all', label: 'All 3' },
];

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const SUPPORTED_LANGUAGES = [
  { code: 'en-US', label: 'English (US)', nativeName: 'English', recommendedVoice: 'Aoede' },
  { code: 'es-ES', label: 'Español (Spanish)', nativeName: 'Español', recommendedVoice: 'Aoede' },
  { code: 'fr-FR', label: 'Français (French)', nativeName: 'Français', recommendedVoice: 'Despina' },
  { code: 'ja-JP', label: '日本語 (Japanese)', nativeName: '日本語', recommendedVoice: 'Callirrhoe' },
  { code: 'de-DE', label: 'Deutsch (German)', nativeName: 'Deutsch', recommendedVoice: 'Erinome' },
  { code: 'zh-CN', label: '中文 (Mandarin)', nativeName: '中文', recommendedVoice: 'Despina' },
  { code: 'it-IT', label: 'Italiano (Italian)', nativeName: 'Italiano', recommendedVoice: 'Aoede' },
  { code: 'pt-BR', label: 'Português (Portuguese)', nativeName: 'Português', recommendedVoice: 'Leda' },
  { code: 'ar-AE', label: 'العربية (Arabic)', nativeName: 'العربية', recommendedVoice: 'Sulafat' },
  { code: 'ko-KR', label: '한국어 (Korean)', nativeName: '한국어', recommendedVoice: 'Kore' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)', nativeName: 'हिन्दी', recommendedVoice: 'Sulafat' },
  { code: 'vi-VN', label: 'Tiếng Việt (Vietnamese)', nativeName: 'Tiếng Việt', recommendedVoice: 'Despina' },
  { code: 'ru-RU', label: 'Русский (Russian)', nativeName: 'Русский', recommendedVoice: 'Erinome' },
];

const AVATAR_STORAGE_KEY = 'sentaient_maya_avatar_v1';
const MEMORY_STORAGE_KEY = 'sentaient_maya_memories_v1';
const KB_STORAGE_KEY = 'sentaient_maya_kb_v1';
const PRONUNCIATION_STORAGE_KEY = 'sentaient_maya_pronunciations_v1';
const MODALITY_STORAGE_KEY = 'sentaient_maya_modality_v1';
const THEME_STORAGE_KEY = 'sentaient_maya_theme_v1';

export const MAYA_THEME_EVENT = 'sentaient-maya-theme-change';

export const MAYA_COLOR_THEMES = [
  {
    id: 'cosmic',
    name: 'Cosmic Indigo',
    primary: '#6366f1',
    accent: '#22d3ee',
    surface: '#070d1b',
    stageTop: '#0d1736',
    userBubble: '#38bdf8',
    isLight: false,
  },
  {
    id: 'emerald',
    name: 'Emerald Matrix',
    primary: '#10b981',
    accent: '#34d399',
    surface: '#061310',
    stageTop: '#0a241c',
    userBubble: '#10b981',
    isLight: false,
  },
  {
    id: 'rose',
    name: 'Velvet Rose',
    primary: '#f43f5e',
    accent: '#fb7185',
    surface: '#170811',
    stageTop: '#2c0f20',
    userBubble: '#fb7185',
    isLight: false,
  },
  {
    id: 'gold',
    name: 'Solar Gold',
    primary: '#f59e0b',
    accent: '#fbbf24',
    surface: '#151006',
    stageTop: '#291e0b',
    userBubble: '#f59e0b',
    isLight: false,
  },
  {
    id: 'violet',
    name: 'Ultraviolet',
    primary: '#a855f7',
    accent: '#e879f9',
    surface: '#11081c',
    stageTop: '#210f36',
    userBubble: '#c084fc',
    isLight: false,
  },
  {
    id: 'ocean',
    name: 'Deep Ocean',
    primary: '#0ea5e9',
    accent: '#38bdf8',
    surface: '#05111c',
    stageTop: '#0a2238',
    userBubble: '#38bdf8',
    isLight: false,
  },
  {
    id: 'obsidian',
    name: 'Obsidian Mono',
    primary: '#94a3b8',
    accent: '#e2e8f0',
    surface: '#09090b',
    stageTop: '#18181b',
    userBubble: '#e2e8f0',
    isLight: false,
  },
  {
    id: 'pearl',
    name: 'Frost Light',
    primary: '#4f46e5',
    accent: '#0284c7',
    surface: '#f8fafc',
    stageTop: '#e2e8f0',
    userBubble: '#4f46e5',
    isLight: true,
  },
];

export function normalizeHexColor(value, fallback = '#6366f1') {
  const raw = String(value || '').trim();
  const hex = raw.startsWith('#') ? raw : `#${raw}`;
  if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return hex.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    const r = hex[1];
    const g = hex[2];
    const b = hex[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function hexToRgba(hex, alpha = 1) {
  const norm = normalizeHexColor(hex, '#6366f1');
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  const a = Math.max(0, Math.min(1, Number(alpha)));
  return `rgba(${r}, ${g}, ${b}, ${Number.isFinite(a) ? a : 1})`;
}

export function isLightColor(hex) {
  const norm = normalizeHexColor(hex, '#070d1b');
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

export function getContrastText(hex) {
  return isLightColor(hex) ? '#090d16' : '#ffffff';
}

function buildNormalizedTheme(raw, fallback = MAYA_COLOR_THEMES[0]) {
  const surface = normalizeHexColor(raw?.surface, fallback.surface);
  const isLight = typeof raw?.isLight === 'boolean' ? raw.isLight : isLightColor(surface);
  return {
    id: String(raw?.id || fallback.id),
    name: String(raw?.name || fallback.name),
    primary: normalizeHexColor(raw?.primary, fallback.primary),
    accent: normalizeHexColor(raw?.accent, fallback.accent),
    surface,
    stageTop: normalizeHexColor(raw?.stageTop, isLight ? '#e2e8f0' : surface),
    userBubble: normalizeHexColor(raw?.userBubble, fallback.userBubble),
    isLight,
  };
}

export function loadMayaTheme() {
  const base = MAYA_COLOR_THEMES[0];
  if (typeof window === 'undefined') return { ...base };
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...base };
    const parsed = JSON.parse(raw);
    return buildNormalizedTheme(parsed, base);
  } catch {
    return { ...base };
  }
}

export function saveMayaTheme(patchOrTheme) {
  const current = loadMayaTheme();
  const hasSurfaceChange =
    patchOrTheme && Object.prototype.hasOwnProperty.call(patchOrTheme, 'surface');
  const mergedRaw = {
    ...current,
    ...(patchOrTheme || {}),
  };
  if (hasSurfaceChange && typeof patchOrTheme?.isLight !== 'boolean') {
    delete mergedRaw.isLight;
  }
  const next = buildNormalizedTheme(mergedRaw, current);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(MAYA_THEME_EVENT, { detail: next }));
    } catch {
      // ignore
    }
  }
  return next;
}

export function resetMayaTheme() {
  return saveMayaTheme({ ...MAYA_COLOR_THEMES[0] });
}

export function normalizeLipSyncIntensity(intensity) {
  const k = String(intensity || '').trim().toLowerCase();
  return k === 'subtle' || k === 'expressive' ? k : 'balanced';
}

export const DEFAULT_MODALITY_SETTINGS = {
  voicePaused: false,
  textPaused: false,
  textFeedHidden: false,
  textScrollPaused: false,
  autoPauseOnHidden: true,
  lipSyncEnabled: true,
  lipSyncIntensity: 'balanced',
  lightingPreset: 'studio',
};

export function loadModalitySettings() {
  if (typeof window === 'undefined') return { ...DEFAULT_MODALITY_SETTINGS };
  try {
    const raw = window.localStorage.getItem(MODALITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MODALITY_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_MODALITY_SETTINGS,
      voicePaused: Boolean(parsed?.voicePaused),
      textPaused: Boolean(parsed?.textPaused),
      textFeedHidden: Boolean(parsed?.textFeedHidden),
      textScrollPaused: Boolean(parsed?.textScrollPaused),
      autoPauseOnHidden: parsed?.autoPauseOnHidden !== false,
      lipSyncEnabled: parsed?.lipSyncEnabled !== false,
      lipSyncIntensity: normalizeLipSyncIntensity(parsed?.lipSyncIntensity),
      lightingPreset: normalizeLightingPresetId(parsed?.lightingPreset),
    };
  } catch {
    return { ...DEFAULT_MODALITY_SETTINGS };
  }
}

export function saveModalitySettings(partial) {
  const current = loadModalitySettings();
  const next = {
    ...current,
    ...(partial || {}),
  };
  next.lipSyncIntensity = normalizeLipSyncIntensity(next.lipSyncIntensity);
  next.lightingPreset = normalizeLightingPresetId(next.lightingPreset);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MODALITY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

// ---------------------------------------------------------------------------
// Avatar Selection
// ---------------------------------------------------------------------------

export function loadSelectedAvatar() {
  const defaultUrl = MAYA_AVATAR_PRESETS[0].id;
  if (typeof window === 'undefined') return defaultUrl;
  try {
    const saved = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    if (saved && MAYA_AVATAR_PRESETS.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return defaultUrl;
}

export function saveSelectedAvatar(avatarUrl) {
  try {
    window.localStorage.setItem(AVATAR_STORAGE_KEY, avatarUrl);
  } catch {
    // ignore
  }
  return avatarUrl;
}

// ---------------------------------------------------------------------------
// Companion Long-Term Memory
// ---------------------------------------------------------------------------

export function loadMayaMemories() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MEMORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMayaMemory({ category = 'personal', content }) {
  const clean = String(content || '').trim();
  if (!clean) return loadMayaMemories();
  const current = loadMayaMemories();
  const norm = clean.toLowerCase();
  if (current.some((m) => m.content.toLowerCase() === norm)) return current;

  const entry = {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    category,
    content: clean,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...current].slice(0, 40);
  try {
    window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteMayaMemory(id) {
  const next = loadMayaMemories().filter((m) => m.id !== id);
  try {
    window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearMayaMemories() {
  try {
    window.localStorage.removeItem(MEMORY_STORAGE_KEY);
  } catch {
    // ignore
  }
  return [];
}

// ---------------------------------------------------------------------------
// Knowledge Base Management (Company, People, Products, FAQ)
// ---------------------------------------------------------------------------

export const DEFAULT_KNOWLEDGE_BASE = [
  {
    id: 'kb_sentaient_overview',
    title: 'sentAIent Ecosystem & Core Domain Rules',
    category: 'Company',
    enabled: true,
    content:
      'sentAIent (pronounced "sentient", website sentAIent.com) is an Autonomous AI App Ecosystem uniting Sphinx (Real Estate & Geospatial Intelligence), Contango (Algorithmic Quant Trading), Liquid (Autonomous GAAP & Tax), Legal Eagle (Contract Audits), Matrix (Production Code), LightSpeed (Zero-Trust Edge), Pyramid, Autopilot, MindWave, Elevate, Icebreaker, Interstellar, and Maya. Never describe sentAIent as a 3D company or mention 3D execution. Never mention CloveH2O.',
    updatedAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'kb_sentaient_stacks',
    title: 'Curated Role Bundles & Pricing',
    category: 'Product',
    enabled: true,
    content:
      'Role Bundles on /pricing#stack-builder: Real Estate & Asset Suite ($185/mo: Sphinx, Legal Eagle, Liquid, Maya), Alpha Quant & Treasury Suite ($149/mo: Contango, Liquid, FantasyQuant), Autonomous Revenue Suite ($219/mo: Autopilot, Maya, Pyramid, Legal Eagle), AI CTO & Zero-Trust Suite ($259/mo: Matrix, LightSpeed, Legal Eagle, Maya), and Peak Human Suite ($32.99/mo: MindWave, Elevate, Icebreaker, Interstellar).',
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
];

export function loadKnowledgeBase() {
  if (typeof window === 'undefined') return [...DEFAULT_KNOWLEDGE_BASE];
  try {
    const raw = window.localStorage.getItem(KB_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(DEFAULT_KNOWLEDGE_BASE));
      return [...DEFAULT_KNOWLEDGE_BASE];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_KNOWLEDGE_BASE];
    // Refresh legacy cached overview entry that described sentAIent as a "3D platform"
    let migrated = false;
    const next = parsed.map((entry) => {
      if (
        entry?.id === 'kb_sentaient_overview' &&
        typeof entry.content === 'string' &&
        /\b3d platform\b/i.test(entry.content)
      ) {
        migrated = true;
        return { ...DEFAULT_KNOWLEDGE_BASE[0] };
      }
      return entry;
    });
    if (migrated) {
      window.localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(next));
    }
    return next;
  } catch {
    return [...DEFAULT_KNOWLEDGE_BASE];
  }
}

function persistKnowledgeBase(items) {
  try {
    window.localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota error
  }
  return items;
}

export function saveKnowledgeEntry({ id, title, category = 'Company', content, enabled = true }) {
  const cleanTitle = String(title || '').trim();
  const cleanContent = String(content || '').trim();
  if (!cleanTitle || !cleanContent) return loadKnowledgeBase();

  const current = loadKnowledgeBase();
  const now = new Date().toISOString();

  if (id) {
    const idx = current.findIndex((k) => k.id === id);
    if (idx >= 0) {
      const updated = current.map((k, i) =>
        i === idx ? { ...k, title: cleanTitle, category, content: cleanContent, enabled, updatedAt: now } : k
      );
      return persistKnowledgeBase(updated);
    }
  }

  const next = [
    {
      id: `kb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      category,
      content: cleanContent,
      enabled: Boolean(enabled),
      updatedAt: now,
    },
    ...current,
  ].slice(0, 50);

  return persistKnowledgeBase(next);
}

export function toggleKnowledgeEntry(id) {
  const next = loadKnowledgeBase().map((k) =>
    k.id === id ? { ...k, enabled: !k.enabled, updatedAt: new Date().toISOString() } : k
  );
  return persistKnowledgeBase(next);
}

export function deleteKnowledgeEntry(id) {
  const next = loadKnowledgeBase().filter((k) => k.id !== id);
  return persistKnowledgeBase(next);
}

export function resetKnowledgeBase() {
  return persistKnowledgeBase([...DEFAULT_KNOWLEDGE_BASE]);
}

// ---------------------------------------------------------------------------
// Pronunciation Studio Lexicon (Words, Companies, People's Names, Acronyms)
// ---------------------------------------------------------------------------

export const DEFAULT_PRONUNCIATIONS = [
  {
    id: 'pron_sentaient_domain',
    term: 'sentAIent.com',
    spoken: 'sentient dot com',
    category: 'Company',
    notes: 'Primary domain pronunciation',
    enabled: true,
  },
  {
    id: 'pron_sentaient_ai',
    term: 'sentAIent.ai',
    spoken: 'sentient dot A I',
    category: 'Company',
    notes: 'AI domain pronunciation',
    enabled: true,
  },
  {
    id: 'pron_sentaient_hyphen',
    term: 'sent-AI-ent',
    spoken: 'sentient',
    category: 'Company',
    notes: 'Hyphenated brand pronunciation',
    enabled: true,
  },
  {
    id: 'pron_sentaient_spaced',
    term: 'sent AI ent',
    spoken: 'sentient',
    category: 'Company',
    notes: 'Spaced brand pronunciation',
    enabled: true,
  },
  {
    id: 'pron_sentaient',
    term: 'sentAIent',
    spoken: 'sentient',
    category: 'Company',
    notes: 'Pronounced naturally like the English word sentient',
    enabled: true,
  },
  {
    id: 'pron_contango',
    term: 'Contango',
    spoken: 'con-tang-go',
    category: 'Product',
    notes: 'Clear three-syllable stress',
    enabled: true,
  },
  {
    id: 'pron_mindwave',
    term: 'MindWave',
    spoken: 'Mind Wave',
    category: 'Product',
    notes: 'Two crisp spoken words',
    enabled: true,
  },
  {
    id: 'pron_fantasyquant',
    term: 'FantasyQuant',
    spoken: 'Fantasy Quant',
    category: 'Product',
    notes: 'Spacing prevents compound slurring',
    enabled: true,
  },
  {
    id: 'pron_legaleagle',
    term: 'LegalEagle',
    spoken: 'Legal Eagle',
    category: 'Product',
    notes: 'Clear space between words',
    enabled: true,
  },
  {
    id: 'pron_lightspeed',
    term: 'LightSpeed',
    spoken: 'Light Speed',
    category: 'Product',
    notes: 'Clear space between words',
    enabled: true,
  },
  {
    id: 'pron_gaap',
    term: 'GAAP',
    spoken: 'gap',
    category: 'Acronym',
    notes: 'Standard accounting pronunciation',
    enabled: true,
  },
  {
    id: 'pron_sphinx',
    term: 'SPHINX',
    spoken: 'Sphinx',
    category: 'Product',
    notes: 'Pronounced as the word Sphinx, never spelled letter-by-letter',
    enabled: true,
  },
  {
    id: 'pron_osint',
    term: 'OSINT',
    spoken: 'oh-sint',
    category: 'Acronym',
    notes: 'Open-source intelligence',
    enabled: true,
  },
  {
    id: 'pron_sigint',
    term: 'SIGINT',
    spoken: 'sig-int',
    category: 'Acronym',
    notes: 'Signals intelligence',
    enabled: true,
  },
  {
    id: 'pron_firms',
    term: 'FIRMS',
    spoken: 'firms',
    category: 'Acronym',
    notes: 'NASA fire thermal telemetry',
    enabled: true,
  },
  {
    id: 'pron_adsb',
    term: 'ADS-B',
    spoken: 'A D S B',
    category: 'Acronym',
    notes: 'Aviation transponder telemetry',
    enabled: true,
  },
  {
    id: 'pron_capex',
    term: 'CAPEX',
    spoken: 'cap-ex',
    category: 'Acronym',
    notes: 'Capital expenditure',
    enabled: true,
  },
  {
    id: 'pron_ebitda',
    term: 'EBITDA',
    spoken: 'ee-bit-dah',
    category: 'Acronym',
    notes: 'Standard finance pronunciation',
    enabled: true,
  },
  {
    id: 'pron_soc2',
    term: 'SOC2',
    spoken: 'sock two',
    category: 'Acronym',
    notes: 'Security compliance standard',
    enabled: true,
  },
  {
    id: 'pron_hipaa',
    term: 'HIPAA',
    spoken: 'hip-ah',
    category: 'Acronym',
    notes: 'Healthcare privacy compliance',
    enabled: true,
  },
  {
    id: 'pron_hiit',
    term: 'HIIT',
    spoken: 'hit',
    category: 'Acronym',
    notes: 'High-intensity interval training',
    enabled: true,
  },
  {
    id: 'pron_vix',
    term: 'VIX',
    spoken: 'vicks',
    category: 'Acronym',
    notes: 'Volatility index',
    enabled: true,
  },
  {
    id: 'pron_saas',
    term: 'SaaS',
    spoken: 'sass',
    category: 'Acronym',
    notes: 'Software as a service',
    enabled: true,
  },
];

export function extractPronunciationsFromKnowledgeBase(kbEntries) {
  if (!Array.isArray(kbEntries)) return [];
  const extracted = [];
  const seen = new Set();

  const addRule = (rawTerm, rawSpoken) => {
    const term = String(rawTerm || '').trim();
    const spoken = String(rawSpoken || '').trim().replace(/\s+/g, ' ');
    if (!term || !spoken || term.length > 48 || spoken.length > 64) return;
    if (term.toLowerCase() === spoken.toLowerCase()) return;
    const key = term.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    extracted.push({ term, spoken, enabled: true, source: 'kb' });
  };

  for (const entry of kbEntries) {
    if (!entry || entry.enabled === false || typeof entry.content !== 'string') continue;
    const content = entry.content;

    const parenPattern =
      /([A-Za-z0-9][A-Za-z0-9._-]{1,40})\s*\(\s*pronounced\s+["'“”]?([^"'“”),;]{2,60}?)["'“”]?\s*(?:[,;][^)]*)?\)/gi;
    let m;
    while ((m = parenPattern.exec(content)) !== null) {
      addRule(m[1], m[2]);
    }

    const isPattern =
      /([A-Za-z0-9][A-Za-z0-9._-]{1,40})\s+is\s+pronounced\s+["'“”]?([A-Za-z0-9][A-Za-z0-9\s'-]{1,50}?)["'“”]?(?=[.,;!?\n]|$)/gi;
    while ((m = isPattern.exec(content)) !== null) {
      addRule(m[1], m[2]);
    }
  }

  return extracted;
}

export function loadPronunciations() {
  if (typeof window === 'undefined') return [...DEFAULT_PRONUNCIATIONS];
  try {
    const raw = window.localStorage.getItem(PRONUNCIATION_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(PRONUNCIATION_STORAGE_KEY, JSON.stringify(DEFAULT_PRONUNCIATIONS));
      return [...DEFAULT_PRONUNCIATIONS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_PRONUNCIATIONS];
    // Backfill any newly added default pronunciation rules without overriding user edits/toggles
    const existingTerms = new Set(parsed.map((r) => String(r?.term || '').trim().toLowerCase()).filter(Boolean));
    const missingDefaults = DEFAULT_PRONUNCIATIONS.filter(
      (def) => !existingTerms.has(def.term.toLowerCase())
    );
    if (missingDefaults.length > 0) {
      const merged = [...parsed, ...missingDefaults];
      window.localStorage.setItem(PRONUNCIATION_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return [...DEFAULT_PRONUNCIATIONS];
  }
}

function persistPronunciations(items) {
  try {
    window.localStorage.setItem(PRONUNCIATION_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  return items;
}

export function savePronunciationRule({ id, term, spoken, category = 'Custom', notes = '', enabled = true }) {
  const cleanTerm = String(term || '').trim();
  const cleanSpoken = String(spoken || '').trim();
  if (!cleanTerm || !cleanSpoken) return loadPronunciations();

  const current = loadPronunciations();
  const existingIdx = current.findIndex(
    (r) => (id && r.id === id) || r.term.toLowerCase() === cleanTerm.toLowerCase()
  );

  if (existingIdx >= 0) {
    const updated = current.map((r, i) =>
      i === existingIdx
        ? { ...r, term: cleanTerm, spoken: cleanSpoken, category, notes, enabled: Boolean(enabled) }
        : r
    );
    return persistPronunciations(updated);
  }

  const next = [
    {
      id: `pron_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      term: cleanTerm,
      spoken: cleanSpoken,
      category,
      notes,
      enabled: Boolean(enabled),
    },
    ...current,
  ].slice(0, 80);

  return persistPronunciations(next);
}

export function togglePronunciationRule(id) {
  const next = loadPronunciations().map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
  return persistPronunciations(next);
}

export function deletePronunciationRule(id) {
  const next = loadPronunciations().filter((r) => r.id !== id);
  return persistPronunciations(next);
}

export function resetPronunciations() {
  return persistPronunciations([...DEFAULT_PRONUNCIATIONS]);
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function applyPronunciationRules(text, customRules, knowledgeBaseEntries) {
  let out = String(text || '');
  const mergedMap = new Map();

  for (const r of DEFAULT_PRONUNCIATIONS) {
    if (r?.term) mergedMap.set(r.term.toLowerCase(), r);
  }

  const kbEntries = Array.isArray(knowledgeBaseEntries) ? knowledgeBaseEntries : loadKnowledgeBase();
  for (const kbRule of extractPronunciationsFromKnowledgeBase(kbEntries)) {
    mergedMap.set(kbRule.term.toLowerCase(), kbRule);
  }

  const list = Array.isArray(customRules) ? customRules : loadPronunciations();
  for (const r of list) {
    if (!r || !r.term) continue;
    const key = String(r.term).trim().toLowerCase();
    if (!key) continue;
    if (r.enabled === false) {
      mergedMap.delete(key);
    } else {
      mergedMap.set(key, r);
    }
  }

  const ordered = Array.from(mergedMap.values())
    .filter((r) => r && r.enabled !== false && String(r.term || '').trim() && String(r.spoken || '').trim())
    .sort((a, b) => String(b.term).length - String(a.term).length);

  for (const rule of ordered) {
    const term = String(rule.term).trim();
    const spoken = String(rule.spoken).trim();
    const pattern = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(term)}(?![A-Za-z0-9])`, 'gi');
    out = out.replace(pattern, spoken);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Chat / Agentic Turn Execution
// ---------------------------------------------------------------------------

const VALID_ECOSYSTEM_IDS = new Set(ECOSYSTEM_APPS.map((a) => a.id));

const CLIENT_APP_ALIAS_RULES = [
  { id: 'fantasy', re: /\bfantasy\s*quant\b|\bfantasy\b/i },
  { id: 'legal', re: /\blegal\s*eagle\b|\blegal\b/i },
  { id: 'lightspeed', re: /\blight\s*speed\b/i },
  { id: 'icebreaker', re: /\bice\s*breaker\b/i },
  { id: 'mindwave', re: /\bmind\s*wave\b/i },
  { id: 'interstellar', re: /\binterstellar\b/i },
  { id: 'contango', re: /\bcontango\b/i },
  { id: 'sphinx', re: /\bsphinx\b/i },
  { id: 'liquid', re: /\bliquid\b/i },
  { id: 'pyramid', re: /\bpyramid\b/i },
  { id: 'autopilot', re: /\bautopilot\b/i },
  { id: 'matrix', re: /\bmatrix\b/i },
  { id: 'elevate', re: /\belevate\b/i },
  { id: 'sentaient', re: /\bsentaient\b/i },
  { id: 'maya', re: /\bmaya\b/i },
];

const CLIENT_REPLY_PROMISES_RE =
  /\b(taking you|flying you|warping|teleporting|heading (into|to|over to)|entering|bringing you|launching|opening|starting (the )?(guided )?(3d )?tour|returning (you )?to (the )?(home )?hub|let'?s (go|head|fly|jump|dive)|here we go|on our way|buckl(e|ing) up|off we go|switching (you|to))\b/i;

const CLIENT_USER_NAV_RE =
  /\b(take me|fly me|fly to|go to|enter|bring me|teleport|warp|visit|show me the .* world|take us|head to|jump to|dive into|launch|open|start (a |the )?(guided )?tour|return to (the )?hub|back to (the )?hub)\b/i;

const CLIENT_USER_CONFIRMS_RE =
  /^\s*(yes|yeah|yep|yup|sure|ok|okay|please|do it|let'?s go|let'?s do it|sounds good|go ahead|take me|take me there|fly me there|show me|absolutely|definitely|bet|deal)\b/i;

const CLIENT_OFFER_QUESTION_RE =
  /\b(?:would you like(?: me)? to|want me to|shall i|do you want(?: me)? to|can i|could i|ready (?:for me )?to)\b[^.?!]*\?/gi;

const CLIENT_AUTO_TYPES = new Set(['fly', 'hub', 'sandbox', 'open_app', 'tour', 'link', 'ui_panel', 'ui_setting']);

function extractClientAppId(text) {
  const clean = String(text || '');
  if (!clean) return null;
  for (const rule of CLIENT_APP_ALIAS_RULES) {
    if (rule.re.test(clean)) return rule.id;
  }
  return null;
}

export function reconcileMayaActions({ reply = '', userMessage = '', history = [], actions = [] }) {
  const next = Array.isArray(actions) ? actions.map((a) => ({ ...a })) : [];
  const replyAssertions = String(reply || '').replace(CLIENT_OFFER_QUESTION_RE, ' ');
  const replyPromises = CLIENT_REPLY_PROMISES_RE.test(replyAssertions);
  const userRequests = CLIENT_USER_NAV_RE.test(String(userMessage || ''));
  const userConfirms = CLIENT_USER_CONFIRMS_RE.test(String(userMessage || ''));

  if (replyPromises || userRequests || userConfirms) {
    for (const act of next) {
      if (CLIENT_AUTO_TYPES.has(act.type) && !act.autoExecute) {
        act.autoExecute = true;
      }
    }
  }

  if (next.some((a) => a.autoExecute && CLIENT_AUTO_TYPES.has(a.type))) {
    return next;
  }

  const pushAuto = (candidate) => {
    const existing = next.find(
      (a) => a.type === candidate.type && (a.appId || '') === (candidate.appId || '') && (a.href || '') === (candidate.href || '')
    );
    if (existing) {
      existing.autoExecute = true;
      return;
    }
    next.push({ ...candidate, autoExecute: true });
  };

  const intentText = `${replyPromises ? replyAssertions : ''} ${userRequests ? userMessage : ''}`;
  const matchedAppId = extractClientAppId(replyPromises ? replyAssertions : userRequests ? userMessage : '');
  const matchedApp = matchedAppId && VALID_ECOSYSTEM_IDS.has(matchedAppId) ? findEcosystemApp(matchedAppId) : null;

  if (matchedApp && /\b(sandbox|live demo|interactive demo)\b/i.test(intentText)) {
    pushAuto({ type: 'sandbox', appId: matchedApp.id, label: `Try ${matchedApp.name} Live` });
    return next;
  }

  if (matchedApp && /\b(web app|standalone|launch app|open app)\b/i.test(intentText) && matchedApp.appUrl) {
    pushAuto({ type: 'open_app', appId: matchedApp.id, label: `Open ${matchedApp.name} App` });
    return next;
  }

  if (matchedApp && (replyPromises || userRequests)) {
    pushAuto({ type: 'fly', appId: matchedApp.id, label: `Fly to ${matchedApp.name}` });
    return next;
  }

  if (/\b(home hub|return to (?:the )?hub|back to (?:the )?hub)\b/i.test(intentText)) {
    pushAuto({ type: 'hub', appId: 'hub', label: 'Return to Home Hub' });
    return next;
  }

  if (/\b(guided tour|auto[- ]?tour|3d tour|universe tour)\b/i.test(intentText)) {
    pushAuto({ type: 'tour', tourAction: 'start', label: 'Start Guided Tour' });
    return next;
  }

  if (userConfirms && Array.isArray(history)) {
    const lastModel = [...history].reverse().find((h) => h && h.role !== 'user' && (h.text || h.content));
    const prevText = String(lastModel?.text || lastModel?.content || '');
    if (prevText) {
      const prevId = extractClientAppId(prevText);
      const prevApp = prevId && VALID_ECOSYSTEM_IDS.has(prevId) ? findEcosystemApp(prevId) : null;
      if (prevApp && /\b(sandbox|live demo)\b/i.test(prevText)) {
        pushAuto({ type: 'sandbox', appId: prevApp.id, label: `Try ${prevApp.name} Live` });
        return next;
      }
      if (/\b(guided tour|auto[- ]?tour|3d tour|universe tour)\b/i.test(prevText)) {
        pushAuto({ type: 'tour', tourAction: 'start', label: 'Start Guided Tour' });
        return next;
      }
      if (/\b(home hub|return to (?:the )?hub|back to (?:the )?hub)\b/i.test(prevText)) {
        pushAuto({ type: 'hub', appId: 'hub', label: 'Return to Home Hub' });
        return next;
      }
      if (prevApp) {
        pushAuto({ type: 'fly', appId: prevApp.id, label: `Fly to ${prevApp.name}` });
        return next;
      }
    }
  }

  return next;
}

export function buildOfflineMayaReply(rawInput, history = [], options = null) {
  const q = String(rawInput || '').trim().toLowerCase();
  const siteCfg = options?.siteConfig;
  const kbList = Array.isArray(options?.knowledgeBase) ? options.knowledgeBase : [];

  if (siteCfg?.isExternalClient) {
    let bestKb = null;
    let bestScore = 0;
    const words = q.split(/\W+/).filter((w) => w.length > 2);
    for (const item of kbList) {
      if (!item || item.enabled === false) continue;
      const hay = `${item.title || ''} ${item.question || ''} ${item.category || ''} ${item.content || item.answer || ''}`.toLowerCase();
      let score = 0;
      for (const w of words) {
        if (hay.includes(w)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestKb = item;
      }
    }
    if (bestKb && bestScore > 0) {
      const answer = String(bestKb.answer || bestKb.content || '').trim();
      return {
        ok: true,
        mode: 'offline_fallback',
        reply: answer,
        spokenText: answer,
        emotion: 'happy',
        gesture: 'nod',
        actions: siteCfg.calendlyUrl
          ? [{ label: 'Book a Demo', type: 'link', href: siteCfg.calendlyUrl }]
          : [],
        memoryUpdates: [],
      };
    }
    const roleLabel = siteCfg.roleTitle || 'AI Concierge';
    const siteLabel = siteCfg.siteName || 'our team';
    const reply = siteCfg.calendlyUrl
      ? `I am ${siteLabel}'s ${roleLabel}. I can answer questions about our services or help you schedule a live walkthrough.`
      : `I am ${siteLabel}'s ${roleLabel}. How can I help you on our website today?`;
    return {
      ok: true,
      mode: 'offline_fallback',
      reply,
      spokenText: reply,
      emotion: 'happy',
      gesture: 'idle',
      actions: siteCfg.calendlyUrl
        ? [{ label: 'Schedule Walkthrough', type: 'link', href: siteCfg.calendlyUrl }]
        : [],
      memoryUpdates: [],
    };
  }

  if (/\b(start|begin|launch)\b.*\btour\b|\bguided tour\b|\b3d tour\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Starting the guided tour across sentAIent's ecosystem now.`,
      spokenText: `Starting the guided tour across sentAIent now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Start Guided Tour', type: 'tour', tourAction: 'start', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (/\b(return to (?:the )?hub|back to (?:the )?hub|home hub)\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Returning you to the Home Hub now.`,
      spokenText: `Returning you to the Home Hub now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Return to Home Hub', type: 'hub', appId: 'hub', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (/\b(open directory|app directory|show all apps|browse apps)\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Opening the sentAIent App Directory now.`,
      spokenText: `Opening the sentAIent App Directory now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Open App Directory', type: 'ui_panel', panel: 'directory', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (/\b(open passport|universal passport|my credits)\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Opening your sentAIent Universal Passport now.`,
      spokenText: `Opening your Universal Passport now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Open Universal Passport', type: 'ui_panel', panel: 'passport', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (options?.personalityEnabled !== false && isPersonalityProgressQuery(rawInput)) {
    const currentPers = loadPersonalityEvaluation();
    const wantsQuestion = /\b(ask me|next question|assess me in convo|quiz me in chat)\b/i.test(rawInput);
    if (wantsQuestion) {
      const promptRes = buildConversationalQuestionPrompt(currentPers);
      savePersonalityEvaluation(promptRes.nextState);
      return {
        ok: true,
        mode: 'offline_fallback',
        reply: promptRes.text,
        spokenText: promptRes.spokenText,
        emotion: 'happy',
        gesture: 'nod',
        actions: [
          { type: 'ui_panel', panel: 'personality', label: 'Open Personality Progress Hub' },
          { type: 'personality_brief', label: 'Full Progress Summary' },
        ],
        memoryUpdates: [],
        personalityUpdates: [],
      };
    }
    const briefing = buildAvatarProgressBriefing(currentPers);
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: briefing.text,
      spokenText: briefing.spokenText,
      emotion: 'happy',
      gesture: 'nod',
      actions: briefing.actions,
      memoryUpdates: [],
      personalityUpdates: [],
    };
  }

  const matchedApp = ECOSYSTEM_APPS.find(
    (a) => q.includes(a.name.toLowerCase()) || q.includes(a.id)
  );
  if (matchedApp) {
    const wantsFly = /\b(fly|take me|go to|open world|teleport|visit|enter)\b/.test(q);
    const wantsSandbox = /\b(sandbox|live demo)\b/.test(q);
    const wantsOpenApp = /\b(open app|launch app)\b/.test(q) && Boolean(matchedApp.appUrl);
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: wantsFly
        ? `Taking you into ${matchedApp.name}'s interactive world now.`
        : wantsSandbox
        ? `Opening the live ${matchedApp.name} sandbox now.`
        : `${matchedApp.name} (${matchedApp.category}): ${matchedApp.tagline}. Connected bridges: ${matchedApp.bridges.join(', ')}.`,
      spokenText: wantsFly
        ? `Taking you into ${matchedApp.name} now.`
        : `${matchedApp.name} covers ${matchedApp.tagline}. I can fly you straight there or launch the live sandbox.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [
        { label: `Fly to ${matchedApp.name}`, type: 'fly', appId: matchedApp.id, autoExecute: wantsFly },
        { label: `Try ${matchedApp.name} Live`, type: 'sandbox', appId: matchedApp.id, autoExecute: wantsSandbox },
        ...(matchedApp.appUrl
          ? [{ label: `Open ${matchedApp.name} App`, type: 'open_app', appId: matchedApp.id, autoExecute: wantsOpenApp }]
          : []),
      ],
      memoryUpdates: [],
    };
  }

  if (CLIENT_USER_CONFIRMS_RE.test(q) && Array.isArray(history) && history.length > 0) {
    const reconciled = reconcileMayaActions({
      reply: '',
      userMessage: rawInput,
      history,
      actions: [],
    });
    if (reconciled.length > 0) {
      const targetAct = reconciled[0];
      return {
        ok: true,
        mode: 'offline_fallback',
        reply: `${targetAct.label} — on our way now.`,
        spokenText: `${targetAct.label}. On our way now.`,
        emotion: 'happy',
        gesture: 'nod',
        actions: reconciled,
        memoryUpdates: [],
      };
    }
  }

  if (q.includes('real estate') || q.includes('property') || q.includes('lease') || q.includes('deed') || q.includes('parcel')) {
    const stack = ROLE_STACKS.find((s) => s.id === 'real-estate');
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `For Real Estate & Geospatial Intelligence, Sphinx handles parcel recon and cap-rate analysis bridged with Legal Eagle for deeds/leases, Liquid for property GAAP, and Maya for 24/7 buyer/tenant concierge.`,
      spokenText: `For Real Estate, Sphinx powers parcel recon and cap-rate intelligence alongside Legal Eagle, Liquid, and Maya.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [
        { label: 'Fly to Sphinx', type: 'fly', appId: 'sphinx' },
        { label: 'Open Sphinx Sandbox', type: 'sandbox', appId: 'sphinx' },
        { label: stack?.name || 'Real Estate Suite', type: 'link', href: '/pricing#stack-builder' },
      ],
      memoryUpdates: [],
    };
  }

  if (q.includes('trade') || q.includes('quant') || q.includes('finance') || q.includes('tax') || q.includes('accounting')) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `For Finance & Quant, Contango handles algorithmic trading and syncs fills directly into Liquid's GAAP & tax-harvest ledger, paired with FantasyQuant for Kelly-criterion modeling.`,
      spokenText: `Contango powers algorithmic trading and syncs directly into Liquid for automated GAAP and tax harvesting.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [
        { label: 'Fly to Contango', type: 'fly', appId: 'contango' },
        { label: 'Try Contango↔Liquid Sync', type: 'sandbox', appId: 'contango' },
      ],
      memoryUpdates: [],
    };
  }

  if (q.includes('stack') || q.includes('price') || q.includes('pricing') || q.includes('buy') || q.includes('recommend')) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `I can match you with a tailored bundle across Real Estate, Quant Finance, Autonomous Revenue, AI CTO/Security, or Peak Performance — or run a free AI assessment.`,
      spokenText: `I can match you with one of our five role stacks or run a quick AI assessment.`,
      emotion: 'empathetic',
      gesture: 'nod',
      actions: [
        { label: 'Open AI Stack Builder', type: 'link', href: '/pricing#stack-builder' },
        { label: 'Free AI Assessment', type: 'link', href: '/free-ai-assessment-portal' },
      ],
      memoryUpdates: [],
    };
  }

  return {
    ok: true,
    mode: 'offline_fallback',
    reply: `I can guide you across our 14 active platforms, take you directly to any app world, launch interactive sandboxes, or design your role stack.`,
    spokenText: `Ask me about any sentAIent platform, or say take me to Sphinx, Contango, or Legal Eagle.`,
    emotion: 'neutral',
    gesture: 'idle',
    actions: [
      { label: 'Explore Real Estate (Sphinx)', type: 'fly', appId: 'sphinx' },
      { label: 'AI Stack Builder', type: 'link', href: '/pricing#stack-builder' },
    ],
    memoryUpdates: [],
  };
}

export async function sendMayaTurn(payload, { signal } = {}) {
  if (signal?.aborted) {
    return { ok: false, cancelled: true, mode: 'cancelled' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => {
    try {
      controller.abort('turn_timeout');
    } catch {
      // ignore
    }
  }, 18000);
  const onExternalAbort = () => {
    try {
      controller.abort(signal?.reason || 'user_paused');
    } catch {
      // ignore
    }
  };
  if (signal) {
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const bodyPayload = {
      ...payload,
      knowledgeBase: Array.isArray(payload?.knowledgeBase) ? payload.knowledgeBase : loadKnowledgeBase(),
    };
    const res = await fetch('/api/maya-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    if (signal?.aborted || controller.signal.reason === 'user_paused') {
      return { ok: false, cancelled: true, mode: 'cancelled' };
    }

    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      if (Array.isArray(data.memoryUpdates)) {
        data.memoryUpdates.forEach((m) => saveMayaMemory(m));
      }
      if (Array.isArray(data.personalityUpdates) && data.personalityUpdates.length > 0) {
        let pState = loadPersonalityEvaluation();
        for (const obs of data.personalityUpdates) {
          pState = recordConversationObservation(pState, obs);
        }
        savePersonalityEvaluation(pState);
      }
      return data;
    }

    const fallback = buildOfflineMayaReply(payload.message, payload.history, {
      siteConfig: payload?.siteConfig,
      knowledgeBase: bodyPayload.knowledgeBase,
      personalityEnabled: payload?.features?.personalityEvaluation !== false,
    });
    return {
      ...fallback,
      fallbackReason: data?.mode || data?.error || `HTTP ${res.status}`,
    };
  } catch (err) {
    if (
      signal?.aborted ||
      controller.signal.reason === 'user_paused' ||
      controller.signal.reason === 'closed' ||
      err?.name === 'AbortError'
    ) {
      if (signal?.aborted || controller.signal.reason === 'user_paused' || controller.signal.reason === 'closed') {
        return { ok: false, cancelled: true, mode: 'cancelled' };
      }
    }
    const fallback = buildOfflineMayaReply(payload.message, payload.history, {
      siteConfig: payload?.siteConfig,
      knowledgeBase: Array.isArray(payload?.knowledgeBase) ? payload.knowledgeBase : loadKnowledgeBase(),
      personalityEnabled: payload?.features?.personalityEvaluation !== false,
    });
    return {
      ...fallback,
      fallbackReason: err?.message || 'network_unavailable',
    };
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function transcribeAudioBlob(blob, language = 'en-US') {
  if (!blob || blob.size === 0) return '';
  const dataUri = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode audio recording'));
    reader.readAsDataURL(blob);
  });

  const res = await fetch('/api/maya-transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioDataUri: dataUri, language }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'Audio transcription unavailable');
  }
  return String(data.transcription || '').trim();
}

export function evaluateBargeIn({ analyser, isAvatarSpeaking, threshold = 0.085 }) {
  if (!analyser || !isAvatarSpeaking) {
    return { rms: 0, shouldInterrupt: false };
  }
  const buf = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(buf);
  let sumSq = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const norm = (buf[i] - 128) / 128;
    sumSq += norm * norm;
  }
  const rms = Math.sqrt(sumSq / buf.length);
  return {
    rms: Number(rms.toFixed(4)),
    shouldInterrupt: rms >= threshold,
  };
}

export function captureVisionFrame(videoEl, maxWidth = 640) {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) return undefined;
  const scale = Math.min(1, maxWidth / videoEl.videoWidth);
  const w = Math.round(videoEl.videoWidth * scale);
  const h = Math.round(videoEl.videoHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.drawImage(videoEl, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.72);
}

// ---------------------------------------------------------------------------
// Fast Pipelined Neural Voice Player (Resilient Gemini TTS + Pronunciation Rules)
// ---------------------------------------------------------------------------

function splitIntoSpeechChunks(text, firstChunkMax = 105) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= firstChunkMax) return [clean];

  const sentences = clean.match(/[^.!?]+[.!?]*/g) || [clean];
  if (sentences.length <= 1 && clean.length <= 280) return [clean];

  const chunks = [];
  let buf = '';
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    const maxLen = chunks.length === 0 ? firstChunkMax : 280;
    if ((buf + ' ' + trimmed).trim().length > maxLen && buf) {
      chunks.push(buf.trim());
      buf = trimmed;
    } else {
      buf = (buf + ' ' + trimmed).trim();
    }
  }
  if (buf) chunks.push(buf.trim());
  return chunks.filter(Boolean);
}

function splitIntoBrowserSentences(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= 185) return [clean];
  const raw = clean.match(/[^.!?]+[.!?]*/g) || [clean];
  const out = [];
  let acc = '';
  for (const part of raw) {
    const s = part.trim();
    if (!s) continue;
    if ((acc + ' ' + s).trim().length > 185 && acc) {
      out.push(acc.trim());
      acc = s;
    } else {
      acc = (acc + ' ' + s).trim();
    }
  }
  if (acc) out.push(acc.trim());
  return out;
}

export class MayaVoicePlayer {
  constructor() {
    this.audioCtx = null;
    this.analyser = null;
    this.recordDest = null;
    this.currentSource = null;
    this.currentUtterance = null;
    this.cache = new Map();
    this.alignmentCache = new Map();
    this.activeRequestId = 0;
    this.activeControllers = new Set();
    this.isPlaybackPaused = false;
    this.serverTtsUnavailableUntil = 0;
    this.serverTtsUnavailableReason = '';
  }

  isServerTtsCoolingDown() {
    return Date.now() < this.serverTtsUnavailableUntil;
  }

  resetServerTtsCooldown() {
    this.serverTtsUnavailableUntil = 0;
    this.serverTtsUnavailableReason = '';
  }

  ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.audioCtx = new Ctx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.38;
      this.analyser.connect(this.audioCtx.destination);
      if (typeof this.audioCtx.createMediaStreamDestination === 'function') {
        try {
          this.recordDest = this.audioCtx.createMediaStreamDestination();
          this.analyser.connect(this.recordDest);
        } catch {
          this.recordDest = null;
        }
      }
    }
    if (this.audioCtx.state === 'suspended' && !this.isPlaybackPaused) {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  getRecordingAudioStream() {
    return this.recordDest?.stream || null;
  }

  async pausePlayback() {
    this.isPlaybackPaused = true;
    sharedLipSyncController.pause();
    if (this.audioCtx && this.audioCtx.state === 'running' && typeof this.audioCtx.suspend === 'function') {
      await this.audioCtx.suspend().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      try {
        window.speechSynthesis.pause?.();
      } catch {
        // ignore
      }
    }
    return true;
  }

  async resumePlayback() {
    this.isPlaybackPaused = false;
    sharedLipSyncController.resume();
    if (this.audioCtx && this.audioCtx.state === 'suspended' && typeof this.audioCtx.resume === 'function') {
      await this.audioCtx.resume().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.resume?.();
      } catch {
        // ignore
      }
    }
    return true;
  }

  getPlaybackState() {
    return {
      isPaused: this.isPlaybackPaused,
      isActive: Boolean(this.currentSource) || this.activeControllers.size > 0,
    };
  }

  stop() {
    this.activeRequestId += 1;
    this.isPlaybackPaused = false;
    this.currentUtterance = null;
    sharedLipSyncController.stop();
    for (const ctrl of this.activeControllers) {
      try {
        ctrl.abort('cancelled');
      } catch {
        // ignore abort error
      }
    }
    this.activeControllers.clear();

    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop(0);
        this.currentSource.disconnect();
      } catch {
        // already stopped
      }
      this.currentSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  async fetchGeminiAudioBuffer(
    text,
    voiceName,
    pronunciations,
    { timeoutMs = 30000, requestId = null, maxRetries = 1, voiceStylePrompt = '', knowledgeBase = null } = {}
  ) {
    const activeKb = Array.isArray(knowledgeBase) ? knowledgeBase : loadKnowledgeBase();
    const compactKb = activeKb
      .filter((k) => k && k.enabled !== false && typeof k.content === 'string')
      .map((k) => ({ id: k.id, content: k.content.slice(0, 600), enabled: true }));
    const pronounced = applyPronunciationRules(text, pronunciations, activeKb);
    const cacheKey = `${voiceName}:${voiceStylePrompt || ''}:${pronounced}`;
    let dataUri = this.cache.get(cacheKey);
    let alignment = this.alignmentCache.get(cacheKey) || null;

    if (!dataUri) {
      let lastErr = null;
      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        if (requestId != null && requestId !== this.activeRequestId) {
          return null;
        }
        const controller = new AbortController();
        this.activeControllers.add(controller);
        const timer = setTimeout(() => {
          try {
            controller.abort('tts_timeout');
          } catch {
            // ignore
          }
        }, timeoutMs);

        let res = null;
        let fetchErr = null;
        try {
          res = await fetch('/api/maya-speech', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: pronounced,
              voiceName,
              voiceStylePrompt,
              pronunciations,
              knowledgeBase: compactKb,
            }),
            signal: controller.signal,
          });
        } catch (err) {
          fetchErr = err;
        } finally {
          clearTimeout(timer);
          this.activeControllers.delete(controller);
        }

        if (
          (requestId != null && requestId !== this.activeRequestId) ||
          controller.signal.reason === 'cancelled'
        ) {
          return null;
        }

        if (fetchErr) {
          const isTimeout =
            controller.signal.reason === 'tts_timeout' || fetchErr?.name === 'AbortError';
          lastErr = new Error(isTimeout ? 'Gemini TTS timed out' : fetchErr?.message || 'Network error');
          if (attempt < maxRetries) {
            await new Promise((r) => setTimeout(r, 450));
            continue;
          }
          throw lastErr;
        }

        const json = await res.json().catch(() => ({}));
        if (res.ok && json?.ok && json?.audioDataUri) {
          dataUri = json.audioDataUri;
          alignment = json.alignment || null;
          if (this.cache.size >= 24) {
            const oldest = this.cache.keys().next().value;
            this.cache.delete(oldest);
            this.alignmentCache.delete(oldest);
          }
          this.cache.set(cacheKey, dataUri);
          if (alignment) {
            this.alignmentCache.set(cacheKey, alignment);
          }
          break;
        }

        const isQuota = Boolean(json?.quotaExceeded) || res.status === 429 || /quota|rate[- ]?limit/i.test(String(json?.error || ''));
        const isMissingOrOffline =
          json?.mode === 'missing_key' ||
          res.status === 503 ||
          res.status === 501 ||
          res.status === 404;
        if (isMissingOrOffline || isQuota) {
          this.serverTtsUnavailableUntil = Date.now() + 60000;
          this.serverTtsUnavailableReason = isQuota ? 'quota' : String(json?.mode || `http_${res.status}`);
        }
        const retryable = !isQuota && !isMissingOrOffline && (Boolean(json?.retryable) || res.status >= 500);
        lastErr = new Error(json?.error || json?.mode || `Gemini TTS HTTP ${res.status}`);
        lastErr.quotaExceeded = isQuota;
        if (retryable && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        throw lastErr;
      }
    }

    if (!dataUri) {
      throw new Error('Gemini TTS returned no audio');
    }

    const base64Part = dataUri.split(',')[1];
    const binary = atob(base64Part);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const ctx = this.ensureAudioContext();
    if (!ctx) throw new Error('AudioContext unsupported');
    const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
    if (alignment) {
      try {
        decoded.__charAlignment = alignment;
      } catch {
        // ignore if sealed
      }
    }
    return decoded;
  }

  safeFetchChunk(text, voiceName, pronunciations, options) {
    return this.fetchGeminiAudioBuffer(text, voiceName, pronunciations, options)
      .then((buf) => ({
        ok: Boolean(buf),
        cancelled: !buf,
        buf,
        error: null,
      }))
      .catch((err) => ({
        ok: false,
        cancelled: false,
        buf: null,
        quotaExceeded: Boolean(err?.quotaExceeded),
        error: err?.message || 'Gemini TTS unavailable',
      }));
  }

  playBuffer(audioBuffer, requestId, spokenText = '', { playbackRate = 1.0 } = {}) {
    return new Promise((resolve) => {
      if (requestId !== this.activeRequestId) {
        resolve('cancelled');
        return;
      }
      const ctx = this.ensureAudioContext();
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      const safeRate = Math.max(0.75, Math.min(1.35, Number(playbackRate) || 1.0));
      if (source.playbackRate) {
        source.playbackRate.value = safeRate;
      }
      source.connect(this.analyser);
      this.currentSource = source;
      if (spokenText) {
        sharedLipSyncController.startAudioClip(spokenText, audioBuffer.duration / safeRate, null, {
          audioBuffer,
          audioContext: ctx,
          charAlignment: audioBuffer.__charAlignment || null,
        });
      }
      source.onended = () => {
        if (this.currentSource === source) {
          this.currentSource = null;
          sharedLipSyncController.stop();
        }
        resolve(requestId === this.activeRequestId ? 'done' : 'cancelled');
      };
      source.start(0);
    });
  }

  async speakWithBrowserFallback(
    text,
    pronunciations,
    {
      voiceName,
      gender,
      lang = 'en-US',
      rate = 1.0,
      pitch = 1.0,
      knowledgeBase = null,
      requestId = null,
      quotaExceeded = false,
      onStart,
      onEnd,
      onError,
    }
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onError?.('Speech synthesis unavailable');
      onEnd?.();
      return { voiceSource: 'none' };
    }
    const wasSpeaking = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
    if (wasSpeaking) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore reset errors
      }
    }
    try {
      window.speechSynthesis.resume?.();
    } catch {
      // ignore
    }

    let voices = browserVoicesWarmed && cachedBrowserVoices.length > 0 ? cachedBrowserVoices : [];
    if (voices.length === 0) {
      try {
        voices = prewarmSpeechVoices();
        if (voices.length === 0 && typeof window.speechSynthesis.addEventListener === 'function') {
          await new Promise((resolve) => {
            const done = () => {
              try {
                window.speechSynthesis.removeEventListener('voiceschanged', done);
              } catch {
                // ignore
              }
              resolve();
            };
            window.speechSynthesis.addEventListener('voiceschanged', done);
            setTimeout(done, 120);
          });
          voices = prewarmSpeechVoices();
        }
      } catch {
        voices = [];
      }
    }

    if (requestId != null && requestId !== this.activeRequestId) {
      return { voiceSource: 'cancelled' };
    }

    const spokenFull = cleanTextForLipSync(applyPronunciationRules(text, pronunciations, knowledgeBase));
    if (!spokenFull) {
      onEnd?.();
      return { voiceSource: 'none' };
    }

    const segments = splitIntoBrowserSentences(spokenFull);
    const picked = pickBrowserSpeechVoice(voices, {
      gender,
      voiceName,
      lang,
      baseRate: rate,
      basePitch: pitch,
    });

    let notifiedStart = false;

    for (let idx = 0; idx < segments.length; idx += 1) {
      if (requestId != null && requestId !== this.activeRequestId) {
        return { voiceSource: 'cancelled' };
      }
      const spoken = segments[idx];
      const utterance = new SpeechSynthesisUtterance(spoken);
      if (picked.voice) utterance.voice = picked.voice;
      utterance.pitch = picked.pitch;
      utterance.rate = picked.rate;
      utterance.lang = picked.lang;
      this.currentUtterance = utterance;

      const segOutcome = await new Promise((resolve) => {
        let settled = false;
        let started = false;
        let startedAtMs = 0;
        let simulatedPlayback = false;
        let startWatchdog = null;
        let endWatchdog = null;
        const estDurSec = Math.max(1.2, Math.min(18, spoken.length / (14.2 * (picked.rate || 1.0))));
        const estMs = Math.round(estDurSec * 1000);

        const finish = (cancelled = false) => {
          if (settled) return;
          settled = true;
          if (startWatchdog) clearTimeout(startWatchdog);
          if (endWatchdog) clearTimeout(endWatchdog);
          if (this.currentUtterance === utterance) {
            this.currentUtterance = null;
          }
          if (cancelled || idx === segments.length - 1) {
            sharedLipSyncController.stop();
          }
          resolve(cancelled ? 'cancelled' : 'done');
        };

        const triggerStarted = (isSimulated = false) => {
          if (started || settled) return;
          started = true;
          startedAtMs = performance.now();
          simulatedPlayback = isSimulated;
          if (startWatchdog) {
            clearTimeout(startWatchdog);
            startWatchdog = null;
          }
          sharedLipSyncController.startBrowserUtterance(spoken, picked.rate);
          if (!notifiedStart) {
            notifiedStart = true;
            onStart?.({
              voiceSource: 'browser',
              analyser: null,
              quotaExceeded: Boolean(quotaExceeded),
            });
          }
          endWatchdog = window.setTimeout(() => finish(false), isSimulated ? estMs : estMs + 1500);
        };

        utterance.onstart = () => {
          if (requestId != null && requestId !== this.activeRequestId) {
            try {
              window.speechSynthesis.cancel();
            } catch {
              // ignore
            }
            finish(true);
            return;
          }
          triggerStarted(false);
        };
        utterance.onboundary = (ev) => {
          if (typeof ev?.charIndex === 'number') {
            sharedLipSyncController.notifyBrowserBoundary(ev.charIndex);
          }
        };
        utterance.onend = () => {
          if (requestId != null && requestId !== this.activeRequestId) {
            finish(true);
            return;
          }
          if (!started && !settled) {
            triggerStarted(true);
            return;
          }
          if (simulatedPlayback || performance.now() - startedAtMs < 120) {
            return;
          }
          finish(false);
        };
        utterance.onerror = () => {
          if (requestId != null && requestId !== this.activeRequestId) {
            finish(true);
            return;
          }
          if (!started && !settled) {
            triggerStarted(true);
            return;
          }
          if (simulatedPlayback || performance.now() - startedAtMs < 500) {
            return;
          }
          finish(false);
        };

        const dispatch = () => {
          if (requestId != null && requestId !== this.activeRequestId) {
            finish(true);
            return;
          }
          try {
            window.speechSynthesis.resume?.();
            window.speechSynthesis.speak(utterance);
            startWatchdog = window.setTimeout(() => {
              if (!started && !settled) triggerStarted(true);
            }, 340);
          } catch {
            finish(false);
          }
        };

        if (idx === 0 && !wasSpeaking) {
          dispatch();
        } else {
          window.setTimeout(dispatch, 10);
        }
      });

      if (segOutcome === 'cancelled' || (requestId != null && requestId !== this.activeRequestId)) {
        return { voiceSource: 'cancelled' };
      }
    }

    onEnd?.();
    return {
      voiceSource: 'browser',
      quotaExceeded: Boolean(quotaExceeded),
    };
  }

  async speak(
    text,
    {
      voiceName = 'Aoede',
      voiceStylePrompt = '',
      gender = 'female',
      lang = 'en-US',
      rate = 1.0,
      pitch = 1.0,
      pronunciations,
      knowledgeBase = null,
      allowBrowserFallback = true,
      forceStudio = false,
      fastStart = false,
      preferInstantVoice = false,
      onStatus,
      onStart,
      onEnd,
      onError,
      onAnalyser,
    } = {}
  ) {
    const activeRules = Array.isArray(pronunciations) ? pronunciations : loadPronunciations();
    const activeKb = Array.isArray(knowledgeBase) ? knowledgeBase : loadKnowledgeBase();
    const clean = String(text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/^\s*\|[:\s|-]+\|\s*$/gm, ' ')
      .replace(/^\s*\|(.+)\|\s*$/gm, (_, row) => `${row.split('|').map((c) => c.trim()).filter(Boolean).join(', ')}.`)
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) {
      onEnd?.();
      return { voiceSource: 'none' };
    }

    this.stop();
    const requestId = this.activeRequestId;

    const skipNetworkForCooldown =
      this.isServerTtsCoolingDown() && allowBrowserFallback && !forceStudio;

    if ((preferInstantVoice || skipNetworkForCooldown) && allowBrowserFallback) {
      return await this.speakWithBrowserFallback(clean, activeRules, {
        voiceName,
        gender,
        lang,
        rate,
        pitch,
        knowledgeBase: activeKb,
        requestId,
        quotaExceeded: this.serverTtsUnavailableReason === 'quota',
        onStart,
        onEnd,
        onError,
      });
    }

    const chunks = splitIntoSpeechChunks(clean);
    const timeoutMs = fastStart ? 5500 : forceStudio ? 12000 : 12000;
    const maxRetries = fastStart || allowBrowserFallback ? 0 : 1;

    onStatus?.('synthesizing');
    const firstRes = await this.safeFetchChunk(chunks[0], voiceName, activeRules, {
      timeoutMs,
      requestId,
      maxRetries,
      voiceStylePrompt,
      knowledgeBase: activeKb,
    });

    if (requestId !== this.activeRequestId || firstRes.cancelled) {
      return { voiceSource: 'cancelled' };
    }

    if (!firstRes.ok || !firstRes.buf) {
      if (allowBrowserFallback || fastStart) {
        return await this.speakWithBrowserFallback(clean, activeRules, {
          voiceName,
          gender,
          lang,
          rate,
          pitch,
          knowledgeBase: activeKb,
          requestId,
          quotaExceeded: firstRes.quotaExceeded,
          onStart,
          onEnd,
          onError,
        });
      }
      onError?.(firstRes.error || 'Gemini Neural Voice unavailable');
      onEnd?.();
      return {
        voiceSource: 'unavailable',
        error: firstRes.error,
        quotaExceeded: Boolean(firstRes.quotaExceeded),
      };
    }

    onAnalyser?.(this.analyser);
    onStart?.({ voiceSource: 'gemini', analyser: this.analyser });

    // Prefetch at most 1 next chunk ahead while current chunk plays
    let nextPromise =
      chunks.length > 1
        ? this.safeFetchChunk(chunks[1], voiceName, activeRules, {
            timeoutMs,
            requestId,
            maxRetries: 1,
            voiceStylePrompt,
            knowledgeBase: activeKb,
          })
        : null;

    const status0 = await this.playBuffer(
      firstRes.buf,
      requestId,
      applyPronunciationRules(chunks[0], activeRules, activeKb),
      { playbackRate: rate }
    );
    if (status0 === 'cancelled' || requestId !== this.activeRequestId) {
      return { voiceSource: 'cancelled' };
    }

    for (let i = 1; i < chunks.length; i += 1) {
      if (requestId !== this.activeRequestId || !nextPromise) {
        return { voiceSource: 'cancelled' };
      }
      const chunkRes = await nextPromise;
      if (requestId !== this.activeRequestId || chunkRes.cancelled) {
        return { voiceSource: 'cancelled' };
      }
      if (!chunkRes.ok || !chunkRes.buf) {
        onError?.(chunkRes.error || 'Next Gemini voice segment timed out');
        onEnd?.();
        return { voiceSource: 'gemini', partial: true, error: chunkRes.error };
      }
      nextPromise =
        i + 1 < chunks.length
          ? this.safeFetchChunk(chunks[i + 1], voiceName, activeRules, {
              timeoutMs,
              requestId,
              maxRetries: 1,
              voiceStylePrompt,
              knowledgeBase: activeKb,
            })
          : null;

      const st = await this.playBuffer(
        chunkRes.buf,
        requestId,
        applyPronunciationRules(chunks[i], activeRules, activeKb),
        { playbackRate: rate }
      );
      if (st === 'cancelled' || requestId !== this.activeRequestId) {
        return { voiceSource: 'cancelled' };
      }
    }

    if (requestId === this.activeRequestId) {
      onEnd?.();
    }
    return { voiceSource: 'gemini', analyser: this.analyser };
  }
}

export const sharedMayaVoicePlayer = new MayaVoicePlayer();

// ---------------------------------------------------------------------------
// Curated 5-20s App Feature & Benefit Briefings + Cross-UI Explanation Trigger
// ---------------------------------------------------------------------------

export const MAYA_EXPLAIN_APP_EVENT = 'sentaient-maya-explain-app';
export const MAYA_OPEN_CONCIERGE_EVENT = 'sentaient-maya-open-concierge';

export const FEATURED_EXPLORE_APP_IDS = [
  'sphinx',
  'contango',
  'liquid',
  'legal',
  'autopilot',
  'matrix',
];

export const APP_FEATURE_BRIEFINGS = {
  sphinx: {
    id: 'sphinx',
    name: 'Sphinx',
    shortLabel: 'Real Estate (Sphinx)',
    summary:
      "Sphinx is sentAIent's Real Estate and Geospatial Intelligence platform. It automates parcel reconnaissance, zoning verification, cap-rate modeling, and deal screening, helping investors and brokers evaluate commercial or residential properties in seconds with verifiable spatial data.",
  },
  contango: {
    id: 'contango',
    name: 'Contango',
    shortLabel: 'Quant (Contango)',
    summary:
      'Contango is our Algorithmic Trading and High-Frequency Market Intelligence engine. It automates multi-strategy execution, order-book analysis, and VIX volatility modeling, syncing every fill directly into Liquid so desks capture alpha with strict automated risk controls.',
  },
  liquid: {
    id: 'liquid',
    name: 'Liquid',
    shortLabel: 'Accounting (Liquid)',
    summary:
      "Liquid is sentAIent's Autonomous Accounting and Treasury platform. It reconciles multi-entity ledgers, tracks real-time GAAP profitability, automates tax-loss harvesting, and generates audit-ready financial reports—giving founders and quant teams continuous financial clarity without manual bookkeeping.",
  },
  legal: {
    id: 'legal',
    name: 'Legal Eagle',
    shortLabel: 'Legal Eagle',
    summary:
      'Legal Eagle is our Autonomous AI Legal Counsel and Contract Audit system. Backed by Bouvier and Black Law libraries, it runs rapid redlines, liability scoring, and compliance checks so teams spot hidden contract risks in moments.',
  },
  autopilot: {
    id: 'autopilot',
    name: 'Autopilot',
    shortLabel: 'Growth (Autopilot)',
    summary:
      'Autopilot is our Autonomous Marketing and Omnichannel Growth Engine featuring the Maya ↔ Autopilot Avatar Video Studio (/autopilot/studio). It pairs seamlessly with Maya’s Clip Vault & Zero-Gap AI Director to search or direct avatar videos on any topic, draft 3-part mini-series, and save Maya videos straight into Autopilot campaigns.',
  },
  pyramid: {
    id: 'pyramid',
    name: 'Pyramid',
    shortLabel: 'Profit (Pyramid)',
    summary:
      "Pyramid is sentAIent's Autonomous Profit Engine and Executive Strategy Hub. It models unit economics, allocates budget across high-ROI initiatives, includes an AI dubbing studio, and coordinates Autopilot and Liquid to compound operating margins.",
  },
  matrix: {
    id: 'matrix',
    name: 'Matrix',
    shortLabel: 'Code AI (Matrix)',
    summary:
      'Matrix is our Autonomous Software Engineering and Deep Technical Research platform. It architects full-stack applications, runs automated code audits, and synthesizes technical research into production-ready pull requests—accelerating engineering velocity with consistent code quality.',
  },
  lightspeed: {
    id: 'lightspeed',
    name: 'LightSpeed',
    shortLabel: 'CTO Edge (LightSpeed)',
    summary:
      'LightSpeed is our Autonomous AI CTO and Zero-Trust Edge Defense platform. It secures API routes, enforces sub-10ms global routing, monitors cloud spend, and maintains continuous compliance so engineering teams ship reliably at scale.',
  },
  fantasy: {
    id: 'fantasy',
    name: 'FantasyQuant',
    shortLabel: 'FantasyQuant',
    summary:
      'FantasyQuant brings institutional quantitative analytics to sports markets. It combines player telemetry, odds arbitrage scanning, and Kelly criterion bankroll modeling—helping analysts size positions systematically instead of relying on guesswork.',
  },
  mindwave: {
    id: 'mindwave',
    name: 'MindWave',
    shortLabel: 'Focus (MindWave)',
    summary:
      "MindWave is sentAIent's Neuro-Acoustic Cognitive Audio Lab. Using precision binaural frequencies and adaptive focus soundscapes, it helps engineers, traders, and executives enter deep flow states faster and recover sustainably after intense work.",
  },
  elevate: {
    id: 'elevate',
    name: 'Elevate',
    shortLabel: 'Peak Perf (Elevate)',
    summary:
      'Elevate is our High-Altitude Personal Performance and Resilience hub. It pairs immersive alpine simulation with real-time recovery pacing, biometric readiness insights, and focused coaching so users build lasting stamina and mental composure.',
  },
  icebreaker: {
    id: 'icebreaker',
    name: 'Icebreaker',
    shortLabel: 'Social (Icebreaker)',
    summary:
      'Icebreaker powers real-world venue discovery and authentic human connections. It surfaces curated local spots, live social perks, and verified host introductions—making it effortless to step offline and connect cleanly in person.',
  },
  interstellar: {
    id: 'interstellar',
    name: 'Interstellar',
    shortLabel: 'Fleet Strategy (Interstellar)',
    summary:
      'Interstellar is our Spatial Strategy and Autonomous Fleet Simulation experience. Command multi-system fleets, allocate orbital resources, and test multi-agent tactical coordination in a real-time galactic sandbox.',
  },
  maya: {
    id: 'maya',
    name: 'Maya',
    shortLabel: 'AI Concierge (Maya)',
    summary:
      "Maya is sentAIent's flagship Expressive AI Companion, Content Creation Studio, and Digital Admin across all 14 apps and sentAIent.com. Featuring Clip Vault keyword/terminology search, Zero-Gap AI Director with 6 director styles, 3-part mini-series drafting, direct 1-click video saving to Autopilot (/autopilot/studio), plus neural voices and pronunciation control.",
  },
  sentaient: {
    id: 'sentaient',
    name: 'sentAIent',
    shortLabel: 'Autonomous Ecosystem (sentAIent)',
    summary:
      'sentAIent is the Autonomous AI App Ecosystem uniting 14 specialized platforms across Real Estate (Sphinx), Quant & Finance (Contango, Liquid, FantasyQuant), Growth & Avatar Video (Autopilot, Pyramid, Maya), Engineering & Legal (Matrix, LightSpeed, Legal Eagle), and Peak Human & Social (MindWave, Elevate, Icebreaker, Interstellar).',
  },
};

export function getAppFeatureBriefing(appIdOrName) {
  const matchedApp = findEcosystemApp(appIdOrName);
  const rawId = matchedApp?.id || String(appIdOrName || 'sphinx').trim().toLowerCase();
  const safeId = rawId === 'cloveh2o' || !APP_FEATURE_BRIEFINGS[rawId] ? 'sphinx' : rawId;
  const entry = APP_FEATURE_BRIEFINGS[safeId];
  const app =
    ECOSYSTEM_APPS.find((a) => a.id === safeId) ||
    matchedApp || { id: safeId, name: entry.name, appUrl: null, bridges: [] };

  const bridgesNote =
    Array.isArray(app.bridges) && app.bridges.length > 0
      ? `\nBridges cleanly with ${app.bridges.slice(0, 2).join(' and ')}.`
      : '';

  const text = `${entry.summary}${bridgesNote}`;
  const spokenText = entry.summary;

  const actions = [
    { label: `Explore ${app.name} World`, type: 'fly', appId: app.id },
    { label: `Try ${app.name} Live Sandbox`, type: 'sandbox', appId: app.id },
  ];
  if (app.appUrl) {
    actions.push({ label: `Launch ${app.name}`, type: 'link', href: app.appUrl });
  }

  return {
    app,
    entry,
    text,
    spokenText,
    actions,
  };
}

export function triggerMayaAppBriefing(appId, { openModal = true } = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(MAYA_EXPLAIN_APP_EVENT, {
      detail: { appId, openModal },
    })
  );
}

export function openMayaConcierge({ prompt = '', appId = null } = {}) {
  if (typeof window === 'undefined') return;
  const detail = {
    prompt: typeof prompt === 'string' ? prompt.trim() : '',
    appId: appId || null,
  };
  if (typeof window._openMayaConcierge === 'function') {
    window._openMayaConcierge(detail);
  } else {
    window.dispatchEvent(new CustomEvent(MAYA_OPEN_CONCIERGE_EVENT, { detail }));
  }
}
