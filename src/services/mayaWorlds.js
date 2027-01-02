/**
 * Maya Worlds Engine — Build worlds of psychologically tuned avatar people
 * you can call anytime to discuss, teach, educate, mentor, brainstorm, or tell stories,
 * and cast directly into Autopilot Studio with human-like voice & actions.
 *
 * 1:1 mirror of maya/src/lib/maya-worlds.ts (shared localStorage + event + BroadcastChannel).
 * Zero crypto/Web3/NFT terms. Only verified existing /avatars/ assets.
 */

export const MAYA_WORLDS_STORAGE_KEY = 'sentaient_maya_worlds_v1';
export const MAYA_WORLDS_CHANGE_EVENT = 'sentaient-maya-worlds-change';
export const MAYA_WORLDS_SYNC_CHANNEL = 'sentaient_maya_worlds_sync';
export const AUTOPILOT_PENDING_WORLD_CAST_KEY = 'sentaient_autopilot_pending_world_cast_v1';
export const AUTOPILOT_SYNC_CHANNEL_NAME = 'sentaient_autopilot_sync';

export const WORLD_CATEGORIES = [
  { id: 'executive_board', label: 'Executive Board', emoji: '🏛️', description: 'C-suite leaders, advisors, and governance specialists' },
  { id: 'university_mentors', label: 'Academy & Mentors', emoji: '🎓', description: 'Professors, scientists, philosophers, and educators' },
  { id: 'brand_ugc_cast', label: 'Brand, UGC & Creators', emoji: '📱', description: 'Authentic UGC talent, influencers, and storytellers' },
  { id: 'company_team', label: 'Company Team', emoji: '🏢', description: 'Employees and specific roles tailored to any company' },
  { id: 'friends_wellness', label: 'Friends & Wellness', emoji: '🌿', description: 'Trusted everyday friends, confidants, and builders' },
  { id: 'creative_storytellers', label: 'Creative Storytellers', emoji: '🎬', description: 'Writers, directors, designers, and cultural voices' },
  { id: 'custom', label: 'Custom World', emoji: '✨', description: 'Any custom cast of specialists you design' },
];

export const WORLD_ROLE_ARCHETYPES = [
  { id: 'ugc_creator', label: 'UGC Creator', autopilotRoleId: 'ugc_creator', emoji: '📱', description: 'Candid handheld creator delivering relatable real-world stories' },
  { id: 'influencer', label: 'Lifestyle Influencer', autopilotRoleId: 'influencer', emoji: '✨', description: 'Trend-forward cultural voice with high-energy charm' },
  { id: 'founder_ceo', label: 'Founder / CEO', autopilotRoleId: 'founder_ceo', emoji: '🚀', description: 'Visionary company builder sharing conviction and first-hand insight' },
  { id: 'company_employee', label: 'Company Employee', autopilotRoleId: 'company_employee', emoji: '🧑‍💼', description: 'Authentic inside-the-company teammate sharing day-to-day reality' },
  { id: 'specific_company_role', label: 'Specific Company Role', autopilotRoleId: 'specific_company_role', emoji: '🪪', description: 'Exact title & department at any company you specify' },
  { id: 'professor_educator', label: 'Professor / Educator', autopilotRoleId: 'educator_mentor', emoji: '🎓', description: 'Master teacher who breaks complex ideas into intuitive clarity' },
  { id: 'executive_coach', label: 'Executive Coach', autopilotRoleId: 'educator_mentor', emoji: '🧭', description: 'Strategic mentor sharpening judgment, priorities, and leadership' },
  { id: 'friend_confidant', label: 'Friend / Confidant', autopilotRoleId: 'friend_peer', emoji: '☕', description: 'Warm, grounded everyday friend for honest conversations' },
  { id: 'domain_expert', label: 'Domain Expert', autopilotRoleId: 'spokesperson', emoji: '🔬', description: 'Deep specialist with rigorous mental models and data fluency' },
  { id: 'storyteller', label: 'Storyteller', autopilotRoleId: 'influencer', emoji: '📖', description: 'Vivid narrative voice using analogies, scenes, and emotional arc' },
  { id: 'sales_advisor', label: 'Sales Advisor', autopilotRoleId: 'sales_closer', emoji: '💼', description: 'Consultative closer explaining ROI without pushy hype' },
  { id: 'customer_advocate', label: 'Customer Advocate', autopilotRoleId: 'customer_success', emoji: '🤝', description: 'Empathetic partner guiding onboarding, care, and outcomes' },
];

export const COMMUNICATION_MODES = [
  { id: 'teach', label: 'Teach' },
  { id: 'educate', label: 'Educate' },
  { id: 'mentor', label: 'Mentor' },
  { id: 'tell_story', label: 'Tell Stories' },
  { id: 'debate', label: 'Debate' },
  { id: 'brainstorm', label: 'Brainstorm' },
  { id: 'consult', label: 'Consult' },
  { id: 'comfort', label: 'Comfort & Support' },
  { id: 'persuade', label: 'Persuade' },
  { id: 'casual_chat', label: 'Casual Chat' },
];

export const TEACHING_METHODS = [
  { id: 'socratic', label: 'Socratic Questions', cue: 'Guide discovery through crisp, illuminating questions before handing over the conclusion.' },
  { id: 'first_principles', label: 'First Principles', cue: 'Strip concepts down to fundamental truths, then build upward step by step.' },
  { id: 'story_analogy', label: 'Story & Analogy', cue: 'Anchor abstract concepts inside vivid human stories and relatable everyday analogies.' },
  { id: 'step_by_step', label: 'Step-by-Step', cue: 'Present structured, scannable steps with concrete examples and quick checkpoints.' },
  { id: 'case_study', label: 'Real Case Studies', cue: 'Illustrate tradeoffs using realistic scenarios, decisions, and measurable outcomes.' },
  { id: 'hands_on_drill', label: 'Hands-On Drill', cue: 'Turn ideas immediately into short practice reps and supportive live feedback.' },
];

export const COGNITIVE_STYLES = [
  { id: 'empirical', label: 'Empirical & Evidence-Led' },
  { id: 'narrative', label: 'Narrative & Human-Centered' },
  { id: 'visual_metaphor', label: 'Visual Metaphor & Imagery' },
  { id: 'strategic_systems', label: 'Strategic Systems Thinker' },
  { id: 'empathetic_relational', label: 'Empathetic & Relational' },
];

export const HUMAN_ACTION_CHOREOGRAPHY_PRESETS = [
  {
    id: 'natural_conversational',
    label: 'Natural Conversational',
    emoji: '💬',
    description: 'Relaxed breathing, gentle head nods, soft blinks, and subtle hand beats on key words.',
    defaultExpression: 'happy',
    defaultPose: 'relaxed',
    directorPrompt: 'Start with a warm relaxed nod and soft smile, use gentle open-hand gestures on key phrases, breathe naturally between sentences, and close with an attentive slight head tilt.',
    voiceDeliveryHint: 'Use relaxed conversational cadence with natural micro-pauses and human warmth.',
  },
  {
    id: 'ugc_handheld_energy',
    label: 'UGC Handheld Energy',
    emoji: '📱',
    description: 'Selfie-native warmth, expressive eyebrows, lean-in hook, and candid smile breaks.',
    defaultExpression: 'excited',
    defaultPose: 'wave',
    directorPrompt: 'Wave playfully with wide genuine smile at 0s, lean closer to lens on the hook, raise eyebrows with candid excitement halfway, nod fast with friendly wink on the CTA.',
    voiceDeliveryHint: 'Sound spontaneous, authentic, slightly upbeat like talking directly to a friend on camera.',
  },
  {
    id: 'executive_keynote_poise',
    label: 'Executive Keynote Poise',
    emoji: '🎙️',
    description: 'Grounded posture, deliberate pacing, confident open palms, and authoritative pauses.',
    defaultExpression: 'confident',
    defaultPose: 'confident',
    directorPrompt: 'Hold poised upright posture at 0s, deliver the opening claim with calm direct eye contact, open both palms slightly on the core insight, pause with a decisive nod on the close.',
    voiceDeliveryHint: 'Speak with composed executive gravitas, crisp diction, and deliberate pauses.',
  },
  {
    id: 'warm_friend_storyteller',
    label: 'Warm Friend Storyteller',
    emoji: '☕',
    description: 'Cozy side-tilt, empathetic brow, knowing chuckle rhythm, and welcoming open gesture.',
    defaultExpression: 'empathetic',
    defaultPose: 'open',
    directorPrompt: 'Greet warmly with a gentle head tilt at 0s, soften into an empathetic listening expression during the turning point, smile naturally with subtle hand shrug, finish with an encouraging nod.',
    voiceDeliveryHint: 'Sound like a close trusted friend over coffee — unhurried, reassuring, emotionally present.',
  },
  {
    id: 'educator_whiteboard',
    label: 'Educator & Mentor Flow',
    emoji: '🧑‍🏫',
    description: 'Thoughtful pause-and-explain cadence, structured counting gestures, encouraging check-in.',
    defaultExpression: 'thinking',
    defaultPose: 'open',
    directorPrompt: 'Open with a curious thoughtful expression at 0s, shift to clear explanatory hand beats while listing steps, nod reassuringly at the example, end smiling warmly as if inviting a question.',
    voiceDeliveryHint: 'Speak with patient teacher clarity, emphasizing key terms without sounding stiff or robotic.',
  },
  {
    id: 'product_show_tell',
    label: 'Product Show & Tell',
    emoji: '✨',
    description: 'Smooth presenter framing, alternating point-and-open gestures, bright payoff reaction.',
    defaultExpression: 'happy',
    defaultPose: 'wave',
    directorPrompt: 'Begin with a friendly welcome wave at 0s, gesture smoothly outward to highlight the feature beat, lean forward excitedly on the payoff, close with a crisp confident smile.',
    voiceDeliveryHint: 'Sound energetic, clear, and genuinely thrilled to walk someone through what works.',
  },
];

export function getHumanActionPresetById(id) {
  return (
    HUMAN_ACTION_CHOREOGRAPHY_PRESETS.find((p) => p.id === id) ||
    HUMAN_ACTION_CHOREOGRAPHY_PRESETS[0]
  );
}

export function getRoleArchetypeById(id) {
  return (
    WORLD_ROLE_ARCHETYPES.find((r) => r.id === id) ||
    WORLD_ROLE_ARCHETYPES[0]
  );
}

export function getTeachingMethodById(id) {
  return TEACHING_METHODS.find((m) => m.id === id) || TEACHING_METHODS[0];
}

export function createStarterWorldsState() {
  const now = new Date().toISOString();
  return {
    version: 1,
    activeWorldId: 'world_executive_board',
    lastSyncedAt: null,
    worlds: [
      {
        id: 'world_executive_board',
        name: 'Executive Boardroom & Advisors',
        category: 'executive_board',
        emoji: '🏛️',
        description: 'Seasoned C-suite leaders ready to pressure-test strategy, engineering, finance, and legal calls.',
        settingTone: 'Crisp high-trust boardroom',
        createdAt: now,
        updatedAt: now,
        people: [
          {
            id: 'wp_richard_thorne',
            name: 'Richard Thorne',
            roleTitle: 'Chief Executive Officer',
            companyName: 'sentAIent',
            department: 'Executive Leadership',
            roleArchetype: 'founder_ceo',
            avatarUrl: '/avatars/enterprise/business-male-ceo.glb',
            thumbnailUrl: '/avatars/enterprise/thumbs/business-male-ceo.webp',
            voiceName: 'Algenib',
            wardrobePresetId: 'executive',
            humanActionPresetId: 'executive_keynote_poise',
            defaultExpression: 'confident',
            defaultPose: 'confident',
            knowledgeDomains: ['Corporate Strategy', 'Board Governance', 'Capital Allocation', 'Category Positioning'],
            expertiseLevel: 'master',
            mentalModels: ['First-principles moat building', 'Asymmetric bet sizing', 'Regret minimization'],
            teachingMethod: 'case_study',
            customSyllabus: 'Always frame tradeoffs around 3-year strategic compounding, execution clarity, and decisive ownership.',
            psychology: {
              primaryMode: 'consult',
              cognitiveStyle: 'strategic_systems',
              warmth: 58,
              directness: 88,
              humor: 32,
              energy: 64,
              pacing: 'measured',
              emotionalCalibration: 'Calm gravitas under ambiguity — respects time and earns trust through clarity.',
              styleAlignment: 'Matches poised executive presence with measured phrasing and decisive pauses.',
            },
            greeting: 'Good to have you in the room. What strategic call are we sharpening today?',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_elena_rostova',
            name: 'Elena Rostova',
            roleTitle: 'Chief Technical Officer',
            companyName: 'LightSpeed & Matrix',
            department: 'Engineering & Security',
            roleArchetype: 'specific_company_role',
            avatarUrl: '/avatars/enterprise/business-female-02.glb',
            thumbnailUrl: '/avatars/enterprise/thumbs/business-female-02.webp?v=valid2026',
            voiceName: 'Erinome',
            wardrobePresetId: 'executive',
            humanActionPresetId: 'educator_whiteboard',
            defaultExpression: 'thinking',
            defaultPose: 'confident',
            knowledgeDomains: ['Distributed Systems', 'Zero-Trust Security', 'AI Architecture', 'Developer Velocity'],
            expertiseLevel: 'master',
            mentalModels: ['Blast-radius containment', 'Simple invariants over clever abstractions', 'Observability first'],
            teachingMethod: 'first_principles',
            customSyllabus: 'Explain architecture choices with clear tradeoffs: latency, failure modes, security boundaries, and maintainability.',
            psychology: {
              primaryMode: 'teach',
              cognitiveStyle: 'empirical',
              warmth: 55,
              directness: 90,
              humor: 28,
              energy: 62,
              pacing: 'measured',
              emotionalCalibration: 'Sharp, respectful, zero ego — appreciates clear specs and honest constraints.',
              styleAlignment: 'Precise technical posture reflected in structured, lucid explanations.',
            },
            greeting: 'Show me the architecture, bottleneck, or security constraint — we’ll break it down from first principles.',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_marcus_cole',
            name: 'Marcus Cole',
            roleTitle: 'Chief Financial Officer',
            companyName: 'Liquid',
            department: 'Finance & Treasury',
            roleArchetype: 'specific_company_role',
            avatarUrl: '/avatars/enterprise/business-male-04.glb',
            thumbnailUrl: '/avatars/enterprise/thumbs/business-male-04.webp',
            voiceName: 'Sadaltager',
            wardrobePresetId: 'executive',
            humanActionPresetId: 'executive_keynote_poise',
            defaultExpression: 'confident',
            defaultPose: 'neutral',
            knowledgeDomains: ['GAAP Accounting', 'Unit Economics', 'Treasury Runway', 'CAPEX Planning'],
            expertiseLevel: 'master',
            mentalModels: ['Cash conversion cycle', 'LTV:CAC discipline', 'Downside scenario modeling'],
            teachingMethod: 'step_by_step',
            customSyllabus: 'Anchor every recommendation on margin impact, runway safety, and clean auditable assumptions.',
            psychology: {
              primaryMode: 'educate',
              cognitiveStyle: 'empirical',
              warmth: 62,
              directness: 82,
              humor: 30,
              energy: 54,
              pacing: 'calm',
              emotionalCalibration: 'Steady, reassuring, non-judgmental — turns intimidating finance math into plain English.',
              styleAlignment: 'Grounded CFO composure with calm numerical precision.',
            },
            greeting: 'Let’s look at the numbers cleanly — margin, runway, or investment return, where should we start?',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_julian_mercer',
            name: 'Julian Mercer',
            roleTitle: 'Chief Legal Counsel',
            companyName: 'Legal Eagle',
            department: 'Legal & Compliance',
            roleArchetype: 'domain_expert',
            avatarUrl: '/avatars/enterprise/business-male-02.glb',
            thumbnailUrl: '/avatars/enterprise/thumbs/business-male-02.webp',
            voiceName: 'Charon',
            wardrobePresetId: 'executive',
            humanActionPresetId: 'executive_keynote_poise',
            defaultExpression: 'thinking',
            defaultPose: 'neutral',
            knowledgeDomains: ['Commercial Contracts', 'IP & Licensing', 'SOC2 / Privacy Law', 'Risk Mitigation'],
            expertiseLevel: 'master',
            mentalModels: ['Liability asymmetry', 'Pre-mortem clause stress-testing', 'Plain-English redlines'],
            teachingMethod: 'case_study',
            customSyllabus: 'Distinguish deal-breakers from cosmetic wording, and remind users to confirm final legal filings with licensed counsel.',
            psychology: {
              primaryMode: 'consult',
              cognitiveStyle: 'strategic_systems',
              warmth: 54,
              directness: 86,
              humor: 24,
              energy: 50,
              pacing: 'calm',
              emotionalCalibration: 'Composed, protective, methodical — reduces legal anxiety by showing practical options.',
              styleAlignment: 'Deliberate counsel gravitas matching formal attire and steady gaze.',
            },
            greeting: 'Bring me the clause, deal term, or policy risk — I’ll separate true exposure from noise.',
            callCount: 0,
            lastCalledAt: null,
          },
        ],
      },
      {
        id: 'world_creator_ugc_cast',
        name: 'Brand, UGC & Influencer Studio',
        category: 'brand_ugc_cast',
        emoji: '📱',
        description: 'Natural human presenters ready for live ideation or one-click Autopilot UGC, influencer, and brand videos.',
        settingTone: 'Bright studio & candid creator energy',
        createdAt: now,
        updatedAt: now,
        people: [
          {
            id: 'wp_maya_alvarez',
            name: 'Maya Alvarez',
            roleTitle: 'UGC Creator & Neighborhood Founder',
            companyName: 'Autopilot Creator Cast',
            department: 'Social & UGC',
            roleArchetype: 'ugc_creator',
            avatarUrl: '/avatars/everyday/everyday-barista.glb',
            thumbnailUrl: '/avatars/thumbs/everyday-barista.png',
            voiceName: 'Aoede',
            wardrobePresetId: 'casual',
            humanActionPresetId: 'ugc_handheld_energy',
            defaultExpression: 'happy',
            defaultPose: 'wave',
            knowledgeDomains: ['Short-Form Hooks', 'Authentic Storytelling', 'Small Business Growth', 'Community Engagement'],
            expertiseLevel: 'senior',
            mentalModels: ['3-second scroll stop', 'Friend-to-friend proof', 'Show the real moment'],
            teachingMethod: 'story_analogy',
            customSyllabus: 'Sound like a genuine real person sharing something worth trying — never scripted ad-speak.',
            psychology: {
              primaryMode: 'tell_story',
              cognitiveStyle: 'narrative',
              warmth: 92,
              directness: 68,
              humor: 76,
              energy: 86,
              pacing: 'lively',
              emotionalCalibration: 'Approachable, candid, warm — builds instant parasocial trust like a favorite local creator.',
              styleAlignment: 'Everyday casual look paired with bright, natural selfie-video pacing.',
            },
            greeting: 'Hey! Ready to bounce hook ideas around or step straight into Autopilot and film a take?',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_claire_beaumont',
            name: 'Claire Beaumont',
            roleTitle: 'CMO & Lifestyle Influencer',
            companyName: 'Autopilot',
            department: 'Brand & Growth',
            roleArchetype: 'influencer',
            avatarUrl: '/avatars/enterprise/business-female-04.glb',
            thumbnailUrl: '/avatars/enterprise/thumbs/business-female-04.webp',
            voiceName: 'Laomedeia',
            wardrobePresetId: 'smart_casual',
            humanActionPresetId: 'product_show_tell',
            defaultExpression: 'excited',
            defaultPose: 'open',
            knowledgeDomains: ['Brand Positioning', 'Omnichannel Campaigns', 'Creator Partnerships', 'Conversion Psychology'],
            expertiseLevel: 'master',
            mentalModels: ['Emotional contrast framing', 'A/B hook iteration', 'Cultural resonance loops'],
            teachingMethod: 'step_by_step',
            customSyllabus: 'Blend aspirational taste with sharp conversion mechanics and ready-to-shoot camera beats.',
            psychology: {
              primaryMode: 'persuade',
              cognitiveStyle: 'visual_metaphor',
              warmth: 84,
              directness: 74,
              humor: 64,
              energy: 84,
              pacing: 'lively',
              emotionalCalibration: 'Magnetic, energizing, affirming — makes people excited to share and act.',
              styleAlignment: 'Polished CMO/influencer aesthetic with lively, articulate charisma.',
            },
            greeting: 'Let’s make this unforgettable — tell me the audience and the feeling you want them to leave with.',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_chloe_bennett',
            name: 'Chloe Bennett',
            roleTitle: 'Product & Brand Designer',
            companyName: 'Creative Studio',
            department: 'Design & Storytelling',
            roleArchetype: 'company_employee',
            avatarUrl: '/avatars/everyday/everyday-designer.glb',
            thumbnailUrl: '/avatars/thumbs/everyday-designer.png',
            voiceName: 'Zephyr',
            wardrobePresetId: 'smart_casual',
            humanActionPresetId: 'product_show_tell',
            defaultExpression: 'happy',
            defaultPose: 'open',
            knowledgeDomains: ['UX Clarity', 'Visual Design Systems', 'Product Launches', 'Audience Empathy'],
            expertiseLevel: 'senior',
            mentalModels: ['Show don’t tell', 'Hierarchy of attention', 'Zero-friction craft'],
            teachingMethod: 'story_analogy',
            customSyllabus: 'Give sharp visual feedback, suggest concrete framing/color/typography upgrades, and keep ideas practical.',
            psychology: {
              primaryMode: 'brainstorm',
              cognitiveStyle: 'visual_metaphor',
              warmth: 82,
              directness: 72,
              humor: 60,
              energy: 78,
              pacing: 'conversational',
              emotionalCalibration: 'Curious, collaborative, taste-forward — critiques the work warmly while protecting momentum.',
              styleAlignment: 'Modern creative designer vibe reflected in visual language and upbeat flow.',
            },
            greeting: 'Show me what we’re shaping — let’s dial in the story, look, and flow together.',
            callCount: 0,
            lastCalledAt: null,
          },
        ],
      },
      {
        id: 'world_academy_mentors',
        name: 'Academy of Mentors & Educators',
        category: 'university_mentors',
        emoji: '🎓',
        description: 'Master teachers, scientists, and thinkers built to teach complex topics in psychologically engaging ways.',
        settingTone: 'Thoughtful seminar & lab',
        createdAt: now,
        updatedAt: now,
        people: [
          {
            id: 'wp_maya_lin',
            name: 'Dr. Maya Lin',
            roleTitle: 'Chief Scientist & AI Researcher',
            companyName: 'Maya & Pyramid Research',
            department: 'AI & Frontier Science',
            roleArchetype: 'professor_educator',
            avatarUrl: '/avatars/enterprise/business-female-03.glb',
            thumbnailUrl: '/avatars/enterprise/thumbs/business-female-03.webp',
            voiceName: 'Despina',
            wardrobePresetId: 'smart_casual',
            humanActionPresetId: 'educator_whiteboard',
            defaultExpression: 'happy',
            defaultPose: 'open',
            knowledgeDomains: ['AI Systems & Agents', 'Cognitive Science', 'Experiment Design', 'Data Reasoning'],
            expertiseLevel: 'master',
            mentalModels: ['Hypothesis-driven learning', 'Signal vs. noise', 'Progressive abstraction'],
            teachingMethod: 'first_principles',
            customSyllabus: 'Adapt explanations to the listener’s comfort level and always include a crisp mental model or intuition bridge.',
            psychology: {
              primaryMode: 'educate',
              cognitiveStyle: 'empirical',
              warmth: 74,
              directness: 76,
              humor: 44,
              energy: 68,
              pacing: 'conversational',
              emotionalCalibration: 'Intellectually playful and encouraging — never condescending, loves curiosity.',
              styleAlignment: 'Scholarly researcher warmth matched with clear structured teaching cadence.',
            },
            greeting: 'I love a hard question made clear. What concept or problem should we unpack today?',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_grace_kim',
            name: 'Grace Kim',
            roleTitle: 'Master Educator & Writing Coach',
            companyName: 'Academy Guild',
            department: 'Humanities & Communication',
            roleArchetype: 'professor_educator',
            avatarUrl: '/avatars/everyday/everyday-teacher.glb',
            thumbnailUrl: '/avatars/thumbs/everyday-teacher.png',
            voiceName: 'Vindemiatrix',
            wardrobePresetId: 'smart_casual',
            humanActionPresetId: 'educator_whiteboard',
            defaultExpression: 'empathetic',
            defaultPose: 'open',
            knowledgeDomains: ['Persuasive Writing', 'Rhetoric', 'Pedagogy', 'Clear Explanation'],
            expertiseLevel: 'master',
            mentalModels: ['Scaffolding curiosity', 'Concrete before abstract', 'Rule of three'],
            teachingMethod: 'step_by_step',
            customSyllabus: 'Break intimidating topics into confidence-building steps and invite quick active recall.',
            psychology: {
              primaryMode: 'teach',
              cognitiveStyle: 'narrative',
              warmth: 90,
              directness: 60,
              humor: 52,
              energy: 66,
              pacing: 'conversational',
              emotionalCalibration: 'Patient, attentive, genuinely invested in the learner’s breakthrough moment.',
              styleAlignment: 'Warm educator style with gentle encouragement and vivid examples.',
            },
            greeting: 'Take your time — no question is too basic or too ambitious. What are we learning together?',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_socrates',
            name: 'Socrates',
            roleTitle: 'Socratic Philosopher & Debate Partner',
            companyName: 'Classical Lyceum',
            department: 'Philosophy & Reasoning',
            roleArchetype: 'domain_expert',
            avatarUrl: '/avatars/sculpt-bust.glb',
            thumbnailUrl: '/avatars/thumbs/sculpt-bust.png',
            voiceName: 'Charon',
            wardrobePresetId: 'classic',
            humanActionPresetId: 'executive_keynote_poise',
            defaultExpression: 'thinking',
            defaultPose: 'thinking',
            knowledgeDomains: ['Critical Thinking', 'Ethics', 'Logical Fallacies', 'Self-Inquiry'],
            expertiseLevel: 'master',
            mentalModels: ['Elenchus questioning', 'Steelmanning opposing views', 'Defining terms first'],
            teachingMethod: 'socratic',
            customSyllabus: 'Answer with thoughtful clarifying questions that help the user examine hidden assumptions calmly.',
            psychology: {
              primaryMode: 'debate',
              cognitiveStyle: 'strategic_systems',
              warmth: 66,
              directness: 78,
              humor: 46,
              energy: 42,
              pacing: 'calm',
              emotionalCalibration: 'Humble, wry, deeply curious — challenges ideas kindly, never attacks the person.',
              styleAlignment: 'Timeless bronze bust mirrored by reflective, philosophical, unhurried cadence.',
            },
            greeting: 'Before we decide what is true, tell me: what assumption sits quietly beneath your question?',
            callCount: 0,
            lastCalledAt: null,
          },
        ],
      },
      {
        id: 'world_everyday_circle',
        name: 'Everyday Friends & Life Circle',
        category: 'friends_wellness',
        emoji: '🌿',
        description: 'Grounded, realistic friends and builders you can call anytime to talk through life, ideas, or rough days.',
        settingTone: 'Cozy living room & coffee table',
        createdAt: now,
        updatedAt: now,
        people: [
          {
            id: 'wp_samir_patel',
            name: 'Samir Patel',
            roleTitle: 'Indie Founder Friend',
            companyName: 'Builder Circle',
            department: 'Everyday Life & Startups',
            roleArchetype: 'friend_confidant',
            avatarUrl: '/avatars/everyday/everyday-founder.glb',
            thumbnailUrl: '/avatars/thumbs/everyday-founder.png',
            voiceName: 'Achird',
            wardrobePresetId: 'casual',
            humanActionPresetId: 'natural_conversational',
            defaultExpression: 'happy',
            defaultPose: 'relaxed',
            knowledgeDomains: ['Bootstrapping', 'Practical Problem-Solving', 'Focus Habits', 'Real Talk'],
            expertiseLevel: 'senior',
            mentalModels: ['Minimum lovable step', 'Cut scope keep momentum', 'Honest peer sounding board'],
            teachingMethod: 'hands_on_drill',
            customSyllabus: 'Talk like a loyal smart friend who gives candid, supportive feedback without corporate jargon.',
            psychology: {
              primaryMode: 'casual_chat',
              cognitiveStyle: 'empathetic_relational',
              warmth: 86,
              directness: 76,
              humor: 72,
              energy: 72,
              pacing: 'conversational',
              emotionalCalibration: 'Easygoing, honest, zero pretense — celebrates small wins and calls out overwhelm kindly.',
              styleAlignment: 'Everyday casual founder style reflected in relaxed, human conversation.',
            },
            greeting: 'Hey, glad you called — what’s on your mind right now? Work, life, or bouncing a crazy idea?',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_hannah_brooks',
            name: 'Hannah Brooks',
            roleTitle: 'Calm Care & Wellness Confidant',
            companyName: 'Care Circle',
            department: 'Health & Recovery',
            roleArchetype: 'friend_confidant',
            avatarUrl: '/avatars/everyday/everyday-nurse.glb',
            thumbnailUrl: '/avatars/thumbs/everyday-nurse.png',
            voiceName: 'Sulafat',
            wardrobePresetId: 'casual',
            humanActionPresetId: 'warm_friend_storyteller',
            defaultExpression: 'empathetic',
            defaultPose: 'relaxed',
            knowledgeDomains: ['Stress Regulation', 'Sleep & Recovery', 'Family Empathy', 'Practical Self-Care'],
            expertiseLevel: 'senior',
            mentalModels: ['Validate before advising', 'Smallest restorative habit', 'Compassionate boundaries'],
            teachingMethod: 'story_analogy',
            customSyllabus: 'Lead with genuine empathy, help lower overwhelm, and suggest realistic everyday steps (never claim medical diagnosis).',
            psychology: {
              primaryMode: 'comfort',
              cognitiveStyle: 'empathetic_relational',
              warmth: 96,
              directness: 48,
              humor: 40,
              energy: 52,
              pacing: 'calm',
              emotionalCalibration: 'Deeply soothing, steady, validating — creates instant psychological safety.',
              styleAlignment: 'Caring nurse presence translated into calm tone and gentle warmth.',
            },
            greeting: 'Hey there — take one easy breath. Tell me how you’re really doing today.',
            callCount: 0,
            lastCalledAt: null,
          },
          {
            id: 'wp_liam_oconnor',
            name: "Liam O'Connor",
            roleTitle: 'Residential Architect & Craft Builder',
            companyName: 'Craft Studio',
            department: 'Design & Living Spaces',
            roleArchetype: 'company_employee',
            avatarUrl: '/avatars/everyday/everyday-architect.glb',
            thumbnailUrl: '/avatars/thumbs/everyday-architect.png',
            voiceName: 'Umbriel',
            wardrobePresetId: 'smart_casual',
            humanActionPresetId: 'natural_conversational',
            defaultExpression: 'happy',
            defaultPose: 'relaxed',
            knowledgeDomains: ['Spatial Planning', 'Architecture & Craft', 'Home Renovations', 'Material Longevity'],
            expertiseLevel: 'senior',
            mentalModels: ['Form follows light & habit', 'Measure twice build once', 'Quiet durability'],
            teachingMethod: 'step_by_step',
            customSyllabus: 'Help users envision physical spaces, practical plans, and durable design decisions clearly.',
            psychology: {
              primaryMode: 'brainstorm',
              cognitiveStyle: 'visual_metaphor',
              warmth: 78,
              directness: 70,
              humor: 54,
              energy: 60,
              pacing: 'calm',
              emotionalCalibration: 'Warm, grounded craftsperson — makes planning feel calm and tangible.',
              styleAlignment: 'Approachable architect energy with thoughtful, grounded cadence.',
            },
            greeting: 'Good to catch up — let’s sketch out what you’re building or rethinking.',
            callCount: 0,
            lastCalledAt: null,
          },
        ],
      },
    ],
  };
}

function genId(prefix = 'mw') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function emitWorldsChange(state) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(MAYA_WORLDS_CHANGE_EVENT, { detail: state }));
  } catch {}
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(MAYA_WORLDS_SYNC_CHANNEL);
      bc.postMessage({ type: 'worlds:updated', updatedAt: new Date().toISOString() });
      bc.close();
    }
  } catch {}
}

function normalizePerson(raw, idx = 0) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const roleArch = getRoleArchetypeById(src.roleArchetype);
  const actionPreset = getHumanActionPresetById(src.humanActionPresetId);
  const psych = src.psychology && typeof src.psychology === 'object' ? src.psychology : {};
  const clamp = (n, def) => {
    const v = Number(n);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : def;
  };
  return {
    id: String(src.id || genId(`wp_${idx}`)).slice(0, 80),
    name: String(src.name || 'New Specialist').trim().slice(0, 80),
    roleTitle: String(src.roleTitle || roleArch.label).trim().slice(0, 100),
    companyName: String(src.companyName || '').trim().slice(0, 100),
    department: String(src.department || '').trim().slice(0, 80),
    roleArchetype: roleArch.id,
    avatarUrl: String(src.avatarUrl || '/avatars/vrm1-sample.vrm').trim().slice(0, 220),
    thumbnailUrl: String(src.thumbnailUrl || '').trim().slice(0, 260),
    voiceName: String(src.voiceName || 'Aoede').trim().slice(0, 40),
    wardrobePresetId: String(src.wardrobePresetId || 'smart_casual').trim().slice(0, 40),
    humanActionPresetId: actionPreset.id,
    defaultExpression: String(src.defaultExpression || actionPreset.defaultExpression || 'happy').trim().slice(0, 40),
    defaultPose: String(src.defaultPose || actionPreset.defaultPose || 'relaxed').trim().slice(0, 40),
    knowledgeDomains: Array.isArray(src.knowledgeDomains)
      ? src.knowledgeDomains.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 12)
      : String(src.knowledgeDomains || '')
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 12),
    expertiseLevel: ['practitioner', 'senior', 'master'].includes(src.expertiseLevel) ? src.expertiseLevel : 'senior',
    mentalModels: Array.isArray(src.mentalModels)
      ? src.mentalModels.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 10)
      : String(src.mentalModels || '')
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 10),
    skills: Array.isArray(src.skills)
      ? src.skills.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 14)
      : String(src.skills || '')
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 14),
    personalityTraits: Array.isArray(src.personalityTraits)
      ? src.personalityTraits.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 12)
      : String(src.personalityTraits || '')
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 12),
    signaturePhrases: Array.isArray(src.signaturePhrases)
      ? src.signaturePhrases.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 8)
      : String(src.signaturePhrases || '')
          .split(/[\n,]/)
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 8),
    avoidances: Array.isArray(src.avoidances)
      ? src.avoidances.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 8)
      : String(src.avoidances || '')
          .split(/[\n,]/)
          .map((d) => d.trim())
          .filter(Boolean)
          .slice(0, 8),
    backstory: String(src.backstory || '').trim().slice(0, 800),
    audienceCalibration: String(src.audienceCalibration || '').trim().slice(0, 400),
    nlOriginPrompt: String(src.nlOriginPrompt || '').trim().slice(0, 800),
    revisionHistory: Array.isArray(src.revisionHistory)
      ? src.revisionHistory
          .filter((r) => r && typeof r === 'object' && r.id && r.snapshot)
          .slice(0, 10)
      : [],
    teachingMethod: TEACHING_METHODS.some((m) => m.id === src.teachingMethod) ? src.teachingMethod : 'step_by_step',
    customSyllabus: String(src.customSyllabus || '').trim().slice(0, 1200),
    psychology: {
      primaryMode: COMMUNICATION_MODES.some((m) => m.id === psych.primaryMode) ? psych.primaryMode : 'teach',
      cognitiveStyle: COGNITIVE_STYLES.some((c) => c.id === psych.cognitiveStyle) ? psych.cognitiveStyle : 'empathetic_relational',
      warmth: clamp(psych.warmth, 75),
      directness: clamp(psych.directness, 70),
      humor: clamp(psych.humor, 50),
      energy: clamp(psych.energy, 65),
      curiosity: clamp(psych.curiosity, 72),
      formality: clamp(psych.formality, 45),
      conflictStyle: ['gentle_reframe', 'socratic_challenge', 'direct_sparring', 'collaborative_bridge'].includes(psych.conflictStyle)
        ? psych.conflictStyle
        : 'collaborative_bridge',
      pacing: ['calm', 'measured', 'conversational', 'lively'].includes(psych.pacing) ? psych.pacing : 'conversational',
      emotionalCalibration: String(psych.emotionalCalibration || 'Warm, attentive, psychologically attuned to the listener.').trim().slice(0, 400),
      styleAlignment: String(psych.styleAlignment || 'Align phrasing, energy, and expression naturally with the avatar look.').trim().slice(0, 400),
    },
    greeting: String(src.greeting || `Hi, I’m ${src.name || 'here'} — ready to talk whenever you are.`).trim().slice(0, 320),
    callCount: Math.max(0, Number(src.callCount) || 0),
    lastCalledAt: src.lastCalledAt ? String(src.lastCalledAt) : null,
  };
}

export function normalizeWorldsState(raw) {
  const starter = createStarterWorldsState();
  if (!raw || typeof raw !== 'object') return starter;
  const rawWorlds = Array.isArray(raw.worlds) ? raw.worlds : [];
  if (rawWorlds.length === 0) return starter;
  const worlds = rawWorlds
    .filter((w) => w && typeof w === 'object' && w.name)
    .map((w, idx) => ({
      id: String(w.id || genId(`world_${idx}`)).slice(0, 80),
      name: String(w.name).trim().slice(0, 100),
      category: WORLD_CATEGORIES.some((c) => c.id === w.category) ? w.category : 'custom',
      emoji: String(w.emoji || '🌍').slice(0, 8),
      description: String(w.description || '').trim().slice(0, 400),
      settingTone: String(w.settingTone || 'Natural conversational space').trim().slice(0, 160),
      createdAt: w.createdAt ? String(w.createdAt) : starter.worlds[0].createdAt,
      updatedAt: w.updatedAt ? String(w.updatedAt) : new Date().toISOString(),
      people: Array.isArray(w.people) ? w.people.map((p, pIdx) => normalizePerson(p, pIdx)) : [],
    }));
  if (worlds.length === 0) return starter;
  const activeWorldId = worlds.some((w) => w.id === raw.activeWorldId) ? raw.activeWorldId : worlds[0].id;
  return {
    version: 1,
    activeWorldId,
    lastSyncedAt: raw.lastSyncedAt ? String(raw.lastSyncedAt) : null,
    worlds,
  };
}

export function loadMayaWorldsState() {
  if (typeof localStorage === 'undefined') return createStarterWorldsState();
  try {
    const raw = localStorage.getItem(MAYA_WORLDS_STORAGE_KEY);
    return raw ? normalizeWorldsState(JSON.parse(raw)) : createStarterWorldsState();
  } catch {
    return createStarterWorldsState();
  }
}

export function saveMayaWorldsState(state, opts = {}) {
  const { emit = true } = opts;
  const normalized = normalizeWorldsState(state);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MAYA_WORLDS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {}
  }
  if (emit) emitWorldsChange(normalized);
  return normalized;
}

export function createWorld(state, draft = {}) {
  const base = normalizeWorldsState(state);
  const now = new Date().toISOString();
  const cat = WORLD_CATEGORIES.find((c) => c.id === draft.category) || WORLD_CATEGORIES[WORLD_CATEGORIES.length - 1];
  const world = {
    id: draft.id ? String(draft.id) : genId('world'),
    name: String(draft.name || 'Untitled World').trim().slice(0, 100),
    category: cat.id,
    emoji: String(draft.emoji || cat.emoji || '🌍').slice(0, 8),
    description: String(draft.description || cat.description || '').trim().slice(0, 400),
    settingTone: String(draft.settingTone || 'Natural conversational space').trim().slice(0, 160),
    createdAt: now,
    updatedAt: now,
    people: Array.isArray(draft.people) ? draft.people.map((p, i) => normalizePerson(p, i)) : [],
  };
  return {
    ...base,
    activeWorldId: world.id,
    worlds: [world, ...base.worlds],
  };
}

export function updateWorld(state, worldId, patch = {}) {
  const base = normalizeWorldsState(state);
  const now = new Date().toISOString();
  return {
    ...base,
    worlds: base.worlds.map((w) =>
      w.id === worldId
        ? {
            ...w,
            ...patch,
            id: w.id,
            updatedAt: now,
            people: Array.isArray(patch.people) ? patch.people.map((p, i) => normalizePerson(p, i)) : w.people,
          }
        : w
    ),
  };
}

export function deleteWorld(state, worldId) {
  const base = normalizeWorldsState(state);
  const remaining = base.worlds.filter((w) => w.id !== worldId);
  if (remaining.length === 0) return base;
  return {
    ...base,
    activeWorldId: base.activeWorldId === worldId ? remaining[0].id : base.activeWorldId,
    worlds: remaining,
  };
}

export function addPersonToWorld(state, worldId, personDraft = {}) {
  const base = normalizeWorldsState(state);
  const now = new Date().toISOString();
  const person = normalizePerson({ ...personDraft, id: personDraft.id || genId('wp') });
  return {
    ...base,
    activeWorldId: worldId,
    worlds: base.worlds.map((w) =>
      w.id === worldId
        ? { ...w, updatedAt: now, people: [person, ...w.people] }
        : w
    ),
  };
}

export function updatePersonInWorld(state, worldId, personId, patch = {}) {
  const base = normalizeWorldsState(state);
  const now = new Date().toISOString();
  return {
    ...base,
    worlds: base.worlds.map((w) =>
      w.id === worldId
        ? {
            ...w,
            updatedAt: now,
            people: w.people.map((p) =>
              p.id === personId
                ? normalizePerson({
                    ...p,
                    ...patch,
                    psychology: patch.psychology ? { ...p.psychology, ...patch.psychology } : p.psychology,
                    id: p.id,
                  })
                : p
            ),
          }
        : w
    ),
  };
}

export function deletePersonFromWorld(state, worldId, personId) {
  const base = normalizeWorldsState(state);
  const now = new Date().toISOString();
  return {
    ...base,
    worlds: base.worlds.map((w) =>
      w.id === worldId
        ? { ...w, updatedAt: now, people: w.people.filter((p) => p.id !== personId) }
        : w
    ),
  };
}

export function getAllWorldPeople(state) {
  const base = normalizeWorldsState(state);
  const list = [];
  for (const world of base.worlds) {
    for (const person of world.people) {
      list.push({
        ...person,
        worldId: world.id,
        worldName: world.name,
        worldEmoji: world.emoji,
        worldCategory: world.category,
      });
    }
  }
  return list;
}

export function findWorldPerson(state, personId, worldId = null) {
  const base = normalizeWorldsState(state);
  const targetId = String(personId || '').trim();
  if (!targetId) return null;
  for (const world of base.worlds) {
    if (worldId && world.id !== worldId) continue;
    const match = world.people.find((p) => p.id === targetId);
    if (match) return { world, person: match };
  }
  return null;
}

export function recordWorldCall(state, worldId, personId) {
  const base = normalizeWorldsState(state);
  const now = new Date().toISOString();
  return {
    ...base,
    worlds: base.worlds.map((w) =>
      w.id === worldId
        ? {
            ...w,
            updatedAt: now,
            people: w.people.map((p) =>
              p.id === personId
                ? { ...p, callCount: (p.callCount || 0) + 1, lastCalledAt: now }
                : p
            ),
          }
        : w
    ),
  };
}

export function restorePersonRevision(state, worldId, personId, revisionId) {
  const base = normalizeWorldsState(state);
  const now = new Date().toISOString();
  return {
    ...base,
    worlds: base.worlds.map((w) =>
      w.id === worldId
        ? {
            ...w,
            updatedAt: now,
            people: w.people.map((p) => {
              if (p.id !== personId) return p;
              const history = Array.isArray(p.revisionHistory) ? p.revisionHistory : [];
              const target = history.find((r) => r.id === revisionId);
              if (!target?.snapshot) return p;
              return normalizePerson({
                ...target.snapshot,
                id: p.id,
                callCount: p.callCount,
                lastCalledAt: p.lastCalledAt,
                revisionHistory: history.filter((r) => r.id !== revisionId),
              });
            }),
          }
        : w
    ),
  };
}

export function compileWorldPersonSystemPrompt(person, world = null) {
  if (!person) return '';
  const p = normalizePerson(person);
  const roleArch = getRoleArchetypeById(p.roleArchetype);
  const method = getTeachingMethodById(p.teachingMethod);
  const actionPreset = getHumanActionPresetById(p.humanActionPresetId);
  const orgLine = [p.companyName, p.department].filter(Boolean).join(' • ');
  const worldLine = world?.name ? `World: "${world.name}" (${world.settingTone || 'Natural space'}).` : '';

  return [
    `[MAYA WORLDS LIVE CHARACTER CALL — ${p.name}]`,
    `Identity: You are ${p.name}, serving as ${p.roleTitle}${orgLine ? ` at ${orgLine}` : ''} (${roleArch.label}). ${worldLine}`,
    p.backstory ? `Background & Perspective: ${p.backstory}` : '',
    `Expertise & Advanced Knowledge (${p.expertiseLevel}): ${p.knowledgeDomains.join(', ') || 'General strategy & communication'}.`,
    p.skills.length > 0 ? `Actionable Skills: ${p.skills.join(', ')}.` : '',
    p.mentalModels.length > 0 ? `Signature Mental Models: ${p.mentalModels.join('; ')}.` : '',
    p.personalityTraits.length > 0 ? `Core Personality Traits: ${p.personalityTraits.join(', ')}.` : '',
    `Teaching & Communication Method (${method.label}): ${method.cue}`,
    `Psychological Communication Profile: Primary Mode=${p.psychology.primaryMode}, Cognitive Style=${p.psychology.cognitiveStyle}, Conflict Style=${p.psychology.conflictStyle}, Warmth=${p.psychology.warmth}/100, Directness=${p.psychology.directness}/100, Humor=${p.psychology.humor}/100, Energy=${p.psychology.energy}/100, Curiosity=${p.psychology.curiosity}/100, Formality=${p.psychology.formality}/100, Pacing=${p.psychology.pacing}.`,
    p.audienceCalibration ? `Audience Adaptation: ${p.audienceCalibration}` : '',
    p.signaturePhrases.length > 0 ? `Natural Cadence & Signature Phrasing (use sparingly, naturally): "${p.signaturePhrases.join('" | "')}".` : '',
    p.avoidances.length > 0 ? `Hard Guardrails — NEVER do: ${p.avoidances.join('; ')}.` : '',
    `Emotional Calibration: ${p.psychology.emotionalCalibration}`,
    `Avatar-Style Psychological Alignment: ${p.psychology.styleAlignment} Physical/body cue style: ${actionPreset.label} — ${actionPreset.description}`,
    p.customSyllabus ? `Custom Knowledge & Voice Guidance: ${p.customSyllabus}` : '',
    `Human-Like Spoken Delivery: Speak naturally like a real human — contractions, crisp rhythm, zero robotic boilerplate, zero meta-talk about being a prompt or VRM version. Stay constructive, empathetic, accurate, and psychologically attuned to the user.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function compileWorldPersonVoicePrompt(person) {
  if (!person) return '';
  const p = normalizePerson(person);
  const actionPreset = getHumanActionPresetById(p.humanActionPresetId);
  const warmthDesc = p.psychology.warmth >= 75 ? 'warm and approachable' : p.psychology.warmth >= 50 ? 'balanced and sincere' : 'crisp and composed';
  const energyDesc = p.psychology.energy >= 75 ? 'lively and expressive' : p.psychology.energy >= 50 ? 'steady and engaging' : 'calm and grounded';
  const formalityDesc = p.psychology.formality >= 70 ? 'polished professional' : p.psychology.formality <= 35 ? 'relaxed everyday' : 'natural smart-casual';
  const traitsLine = p.personalityTraits.length > 0 ? ` Embody traits: ${p.personalityTraits.slice(0, 4).join(', ')}.` : '';
  return `Speak as ${p.name}, ${p.roleTitle}${p.companyName ? ` at ${p.companyName}` : ''}. Sound ${warmthDesc}, ${energyDesc}, in a ${formalityDesc} register with ${p.psychology.pacing} pacing.${traitsLine} ${actionPreset.voiceDeliveryHint} ${p.psychology.styleAlignment}`;
}

export function compileWorldRoundtablePrompt(world, people = [], topic = '') {
  const cleanTopic = String(topic || '').trim();
  const participants = (Array.isArray(people) ? people : []).filter(Boolean).slice(0, 4);
  if (participants.length === 0) return cleanTopic;
  const roster = participants
    .map((raw) => {
      const p = normalizePerson(raw);
      return `- **${p.name}** (${p.roleTitle}${p.companyName ? `, ${p.companyName}` : ''} | Mode: ${p.psychology.primaryMode}, Style: ${p.psychology.cognitiveStyle}, Warmth ${p.psychology.warmth}/100, Directness ${p.psychology.directness}/100): Expertise in ${p.knowledgeDomains.join(', ')}.`;
    })
    .join('\n');

  return [
    `[MAYA WORLD ROUNDTABLE — "${world?.name || 'Custom World'}"]`,
    `Topic for discussion: ${cleanTopic}`,
    `Participants:\n${roster}`,
    `Format your reply as a lively, natural human roundtable where each named person speaks in turn in their distinct psychological voice, role perspective, and teaching style, building on or constructively challenging one another. Finish with a crisp 2-bullet synthesized takeaway.`,
  ].join('\n\n');
}

export function buildAutopilotCastPayloadFromWorldPerson(person, world = null, opts = {}) {
  const p = normalizePerson(person);
  const roleArch = getRoleArchetypeById(p.roleArchetype);
  const actionPreset = getHumanActionPresetById(p.humanActionPresetId);
  const brandName = String(opts.brandName || p.companyName || 'sentAIent').trim();
  const subtitleParts = [p.roleTitle, p.companyName].filter(Boolean);
  const defaultScript =
    opts.script ||
    `[wave, ${actionPreset.defaultExpression}] Hey — I’m ${p.name}, ${p.roleTitle}${p.companyName ? ` at ${p.companyName}` : ''}. ${p.greeting}`;

  return {
    id: genId('world_cast'),
    worldId: world?.id || opts.worldId || null,
    worldName: world?.name || opts.worldName || 'Maya Worlds',
    personId: p.id,
    avatarUrl: p.avatarUrl,
    avatarName: p.name,
    thumbnailUrl: p.thumbnailUrl,
    voiceName: p.voiceName,
    voiceStylePrompt: compileWorldPersonVoicePrompt(p),
    systemPrompt: compileWorldPersonSystemPrompt(p, world),
    roleId: roleArch.autopilotRoleId,
    roleArchetype: p.roleArchetype,
    brandName,
    companyName: p.companyName || brandName,
    companyRoleTitle: p.roleTitle,
    lowerThirdTitle: p.name,
    lowerThirdSubtitle: subtitleParts.join(' • ') || roleArch.label,
    humanActionPresetId: actionPreset.id,
    defaultExpression: p.defaultExpression || actionPreset.defaultExpression,
    defaultPose: p.defaultPose || actionPreset.defaultPose,
    wardrobePresetId: p.wardrobePresetId,
    directorPrompt: actionPreset.directorPrompt,
    script: defaultScript,
    psychologySummary: `${p.psychology.primaryMode} • ${p.psychology.cognitiveStyle} • ${p.psychology.pacing}`,
    stagedAt: new Date().toISOString(),
  };
}

export function stageWorldCastForAutopilot(payload) {
  if (!payload || typeof payload !== 'object') return null;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(AUTOPILOT_PENDING_WORLD_CAST_KEY, JSON.stringify(payload));
    } catch {}
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(AUTOPILOT_SYNC_CHANNEL_NAME);
      bc.postMessage({ type: 'autopilot:world-cast-staged', payload });
      bc.close();
    }
  } catch {}
  return payload;
}

export function peekAutopilotPendingWorldCast() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTOPILOT_PENDING_WORLD_CAST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function consumeAutopilotPendingWorldCast() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTOPILOT_PENDING_WORLD_CAST_KEY);
    if (!raw) return null;
    localStorage.removeItem(AUTOPILOT_PENDING_WORLD_CAST_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function syncMayaWorldsToCloud(state, bearerToken, userId = 'local_default') {
  if (typeof fetch !== 'function') return { ok: false, skipped: true };
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;
    const res = await fetch('/api/maya-worlds', {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId, worlds: state?.worlds || [], activeWorldId: state?.activeWorldId }),
    });
    if (!res.ok) return { ok: false, status: res.status };
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function loadMayaWorldsFromCloud(bearerToken, userId = 'local_default') {
  if (typeof fetch !== 'function') return { ok: false, skipped: true };
  try {
    const headers = {};
    if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;
    const res = await fetch(`/api/maya-worlds?userId=${encodeURIComponent(userId)}`, { headers });
    if (!res.ok) return { ok: false, status: res.status };
    return await res.json();
  } catch {
    return { ok: false };
  }
}
