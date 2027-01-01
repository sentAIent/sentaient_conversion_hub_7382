/**
 * Clip Studio AI Talent Roles, 12 Distribution Channels, 64+ Business & Life Milestone Scripts,
 * A/B Hook Generator, Channel Export Packages & Autopilot Campaign Queue Engine (Maya Studio)
 */

import {
  applyScriptTone,
  applyToneToEmailSubject,
  normalizeClipScriptTone,
  type AvatarClipProject,
  type ClipAspectRatio,
  type ClipScriptToneId,
  type ClipScriptVibe,
  type ClipSubtitleStyle,
} from './avatar-clip-studio';

export type AvatarTalentRoleId =
  | 'spokesperson'
  | 'ugc_creator'
  | 'influencer'
  | 'fashion_model'
  | 'sales_closer'
  | 'product_demo'
  | 'customer_success'
  | 'hr_recruiter'
  | 'community_host'
  | 'personal_concierge'
  | 'founder_ceo'
  | 'company_employee'
  | 'specific_company_role'
  | 'friend_peer'
  | 'educator_mentor';

export interface AvatarTalentRole {
  id: AvatarTalentRoleId;
  label: string;
  emoji: string;
  tagline: string;
  defaultVibe: ClipScriptVibe;
  defaultAspectRatio: ClipAspectRatio;
  defaultFraming: 'face' | 'upper' | 'full';
  defaultSubtitleStyle: ClipSubtitleStyle;
  voiceStylePrompt: string;
  recommendedAvatars: string[];
  lowerThirdPrefix: string;
}

export const AVATAR_TALENT_ROLES: AvatarTalentRole[] = [
  {
    id: 'spokesperson',
    label: 'Brand Spokesperson',
    emoji: '🎙️',
    tagline: 'Authoritative executive or keynote narrator for flagship launches & PR',
    defaultVibe: 'direct',
    defaultAspectRatio: '16:9',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'classic',
    voiceStylePrompt: 'Speak with crisp executive presence, warm poise, and trustworthy broadcast pacing.',
    recommendedAvatars: ['Victoria Vance', 'Arthur Vance', 'Marcus'],
    lowerThirdPrefix: 'Official Spokesperson',
  },
  {
    id: 'ugc_creator',
    label: 'UGC Creator',
    emoji: '📱',
    tagline: 'Handheld selfie energy with authentic hooks for paid social & native feeds',
    defaultVibe: 'casual',
    defaultAspectRatio: '9:16',
    defaultFraming: 'face',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak like a candid creator talking directly into a phone camera — real, unscripted, high relatability.',
    recommendedAvatars: ['Claire Beaumont', 'Maya Lin', 'Angle'],
    lowerThirdPrefix: 'Creator Spotlight',
  },
  {
    id: 'influencer',
    label: 'Lifestyle Influencer',
    emoji: '✨',
    tagline: 'Trend-forward storytelling for brand partnerships, collabs & drops',
    defaultVibe: 'hype',
    defaultAspectRatio: '9:16',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak with magnetic warmth, expressive inflection, and effortless creator charisma.',
    recommendedAvatars: ['Claire Beaumont', 'Elena Rostova', 'Sofia'],
    lowerThirdPrefix: 'Featured Partner',
  },
  {
    id: 'fashion_model',
    label: 'Brand & Visual Model',
    emoji: '🕶️',
    tagline: 'Poised studio showcase & lookbook framing for luxury, retail & design brands',
    defaultVibe: 'warm',
    defaultAspectRatio: '9:16',
    defaultFraming: 'full',
    defaultSubtitleStyle: 'minimal',
    voiceStylePrompt: 'Speak with calm editorial elegance, poised pauses, and understated luxury tone.',
    recommendedAvatars: ['Sofia', 'Claire Beaumont', 'Marcus'],
    lowerThirdPrefix: 'Studio Showcase',
  },
  {
    id: 'sales_closer',
    label: 'Revenue & Sales AE',
    emoji: '💼',
    tagline: 'High-converting personalized outbound, follow-ups & deal-desk walkthroughs',
    defaultVibe: 'direct',
    defaultAspectRatio: '16:9',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak like a trusted senior advisor — concise, empathetic, ROI-focused, zero pushy hype.',
    recommendedAvatars: ['Marcus Chen', 'Marcus', 'Victoria Vance'],
    lowerThirdPrefix: 'Executive Advisor',
  },
  {
    id: 'product_demo',
    label: 'Product Demo Host',
    emoji: '🖥️',
    tagline: 'Clear step-by-step walkthroughs for onboarding, SaaS features & tutorials',
    defaultVibe: 'casual',
    defaultAspectRatio: '16:9',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak with upbeat clarity and practical enthusiasm, breaking complex steps into simple takeaways.',
    recommendedAvatars: ['Maya Lin', 'Elena Rostova', 'BEMO'],
    lowerThirdPrefix: 'Product Specialist',
  },
  {
    id: 'customer_success',
    label: 'Client Success Partner',
    emoji: '🤝',
    tagline: 'Warm onboarding welcomes, QBR recaps, renewal check-ins & milestone saves',
    defaultVibe: 'warm',
    defaultAspectRatio: '16:9',
    defaultFraming: 'face',
    defaultSubtitleStyle: 'classic',
    voiceStylePrompt: 'Speak with genuine care, reassuring calm, and attentive hospitality.',
    recommendedAvatars: ['Priya Patel', 'Victoria Vance', 'Angle'],
    lowerThirdPrefix: 'Client Success',
  },
  {
    id: 'hr_recruiter',
    label: 'People & Culture Lead',
    emoji: '🌟',
    tagline: 'Candidate outreach, Day-1 welcomes, employee awards & company announcements',
    defaultVibe: 'warm',
    defaultAspectRatio: '1:1',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'classic',
    voiceStylePrompt: 'Speak with welcoming encouragement, sincerity, and collaborative team warmth.',
    recommendedAvatars: ['Priya Patel', 'Arthur Vance', 'Claire Beaumont'],
    lowerThirdPrefix: 'People & Culture',
  },
  {
    id: 'community_host',
    label: 'Community & Event MC',
    emoji: '📣',
    tagline: 'Public outreach, town halls, charity drives, livestreams & event invites',
    defaultVibe: 'hype',
    defaultAspectRatio: '9:16',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak with energetic community spirit, rallying warmth, and inviting inclusivity.',
    recommendedAvatars: ['BEMO', 'Claire Beaumont', 'Marcus Chen'],
    lowerThirdPrefix: 'Community Host',
  },
  {
    id: 'personal_concierge',
    label: 'Celebration & Milestone Host',
    emoji: '🎉',
    tagline: 'Heartfelt personal videos for birthdays, babies, graduations, holidays & SMS notes',
    defaultVibe: 'warm',
    defaultAspectRatio: '9:16',
    defaultFraming: 'face',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak from the heart like a close friend sending a memorable personal greeting.',
    recommendedAvatars: ['Angle', 'Victoria Vance', 'Arthur Vance'],
    lowerThirdPrefix: 'Special Greeting',
  },
  {
    id: 'founder_ceo',
    label: 'Founder / CEO',
    emoji: '🚀',
    tagline: 'Authentic founder conviction, vision notes, investor updates & category storytelling',
    defaultVibe: 'direct',
    defaultAspectRatio: '16:9',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'classic',
    voiceStylePrompt: 'Speak like a grounded, passionate founder talking candidly — clear conviction, human warmth, zero corporate fluff.',
    recommendedAvatars: ['Richard Thorne', 'Samir Patel', 'Maya Lin'],
    lowerThirdPrefix: 'Founder & CEO',
  },
  {
    id: 'company_employee',
    label: 'Company Employee',
    emoji: '🧑‍💼',
    tagline: 'Relatable inside-the-team voice for product launches, culture & behind-the-scenes clips',
    defaultVibe: 'casual',
    defaultAspectRatio: '9:16',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak like a friendly teammate sharing an honest day-to-day win with natural conversational pacing.',
    recommendedAvatars: ['Chloe Bennett', "Liam O'Connor", 'Maya Alvarez'],
    lowerThirdPrefix: 'Team Member',
  },
  {
    id: 'specific_company_role',
    label: 'Specific Company Role',
    emoji: '🪪',
    tagline: 'Custom exact role & department at any company you specify (VP, PM, Engineer, Nurse, etc.)',
    defaultVibe: 'direct',
    defaultAspectRatio: '16:9',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'classic',
    voiceStylePrompt: 'Speak with authentic day-in-the-role domain fluency, natural human cadence, and clear expertise tailored to the specified title and company.',
    recommendedAvatars: ['Elena Rostova', 'Marcus Cole', 'Julian Mercer'],
    lowerThirdPrefix: 'Specialist',
  },
  {
    id: 'friend_peer',
    label: 'Everyday Friend / Peer',
    emoji: '☕',
    tagline: 'Real everyday friend energy for candid check-ins, recommendations & honest conversations',
    defaultVibe: 'warm',
    defaultAspectRatio: '9:16',
    defaultFraming: 'face',
    defaultSubtitleStyle: 'kinetic',
    voiceStylePrompt: 'Speak like a close, trustworthy friend over coffee — relaxed, sincere, unhurried, and genuinely human.',
    recommendedAvatars: ['Samir Patel', 'Hannah Brooks', 'Maya Alvarez'],
    lowerThirdPrefix: 'Friend & Peer',
  },
  {
    id: 'educator_mentor',
    label: 'Educator / Mentor',
    emoji: '🎓',
    tagline: 'Clear teaching, coaching & step-by-step explainers tailored to how people learn',
    defaultVibe: 'warm',
    defaultAspectRatio: '16:9',
    defaultFraming: 'upper',
    defaultSubtitleStyle: 'classic',
    voiceStylePrompt: 'Speak like a gifted mentor — patient, lucid, encouraging, using crisp analogies and natural pauses.',
    recommendedAvatars: ['Grace Kim', 'Dr. Maya Lin', 'Socrates'],
    lowerThirdPrefix: 'Educator & Mentor',
  },
];

export type ClipChannelId =
  | 'social_short'
  | 'social_landscape'
  | 'icebreaker'
  | 'email_video'
  | 'blog_embed'
  | 'reddit_post'
  | 'website_hero'
  | 'sms_mms'
  | 'paid_ad'
  | 'pr_outreach'
  | 'linkedin_dm'
  | 'internal_team';

export interface ClipChannelProfile {
  id: ClipChannelId;
  label: string;
  emoji: string;
  aspectRatio: ClipAspectRatio;
  idealDurationSec: string;
  subtitleStyle: ClipSubtitleStyle;
  description: string;
  exportKind: 'social' | 'email' | 'embed' | 'reddit' | 'sms' | 'icebreaker';
}

export const CLIP_CHANNEL_PROFILES: ClipChannelProfile[] = [
  { id: 'social_short', label: 'Reels / TikTok / Shorts', emoji: '📲', aspectRatio: '9:16', idealDurationSec: '12–28s', subtitleStyle: 'kinetic', description: 'Vertical 9:16 with bold kinetic captions in the center safe zone.', exportKind: 'social' },
  { id: 'social_landscape', label: 'LinkedIn / X / YouTube', emoji: '🎬', aspectRatio: '16:9', idealDurationSec: '20–45s', subtitleStyle: 'classic', description: 'Widescreen 16:9 with broadcast lower-thirds & CTA end banner.', exportKind: 'social' },
  { id: 'icebreaker', label: 'Icebreaker Live Feed', emoji: '❄️', aspectRatio: '9:16', idealDurationSec: '8–20s', subtitleStyle: 'kinetic', description: 'Native Icebreaker check-in & event discovery video card.', exportKind: 'icebreaker' },
  { id: 'email_video', label: 'Email Video Embed', emoji: '📧', aspectRatio: '16:9', idealDurationSec: '15–30s', subtitleStyle: 'classic', description: 'Generates responsive HTML email player card + subject line + preview link.', exportKind: 'email' },
  { id: 'blog_embed', label: 'Blog Article Embed', emoji: '📝', aspectRatio: '16:9', idealDurationSec: '20–40s', subtitleStyle: 'classic', description: 'Copies responsive iframe/card snippet for Ghost, Substack, WordPress & Notion.', exportKind: 'embed' },
  { id: 'reddit_post', label: 'Reddit Discussion Post', emoji: '🤖', aspectRatio: '16:9', idealDurationSec: '15–35s', subtitleStyle: 'minimal', description: 'Zero-fluff builder tone + ready Markdown post + direct submit intent.', exportKind: 'reddit' },
  { id: 'website_hero', label: 'Website Concierge / Hero', emoji: '🌐', aspectRatio: '1:1', idealDurationSec: '12–25s', subtitleStyle: 'minimal', description: 'Floating corner or hero embed snippet for landing pages & product portals.', exportKind: 'embed' },
  { id: 'sms_mms', label: 'SMS / Text / WhatsApp', emoji: '💬', aspectRatio: '9:16', idealDurationSec: '5–14s', subtitleStyle: 'kinetic', description: 'Punchy ultra-personal mobile greeting with concise text + clip link.', exportKind: 'sms' },
  { id: 'paid_ad', label: 'Paid Performance Ad', emoji: '🎯', aspectRatio: '9:16', idealDurationSec: '15–30s', subtitleStyle: 'kinetic', description: '3-second pattern-interrupt hook + social proof + direct offer CTA.', exportKind: 'social' },
  { id: 'pr_outreach', label: 'Public Outreach / PR', emoji: '📰', aspectRatio: '16:9', idealDurationSec: '20–45s', subtitleStyle: 'classic', description: 'Spokesperson statement for press kits, partners & community announcements.', exportKind: 'email' },
  { id: 'linkedin_dm', label: 'Sales DM / ABM Video', emoji: '⚡', aspectRatio: '16:9', idealDurationSec: '12–22s', subtitleStyle: 'classic', description: '1-to-1 executive video pitch personalized with recipient name & company.', exportKind: 'social' },
  { id: 'internal_team', label: 'Internal Recognition / Slack', emoji: '🏆', aspectRatio: '1:1', idealDurationSec: '10–25s', subtitleStyle: 'kinetic', description: 'All-hands shoutouts, promotions, onboarding & milestone kudos.', exportKind: 'embed' },
];

export type ClipScriptCategoryId =
  | 'marketing'
  | 'advertising_ugc'
  | 'sales'
  | 'product_demos'
  | 'public_outreach'
  | 'web_blog_email'
  | 'holidays'
  | 'birthdays'
  | 'family_milestones'
  | 'graduations'
  | 'recognition'
  | 'sms_dm';

export interface ClipScriptCategory {
  id: ClipScriptCategoryId;
  label: string;
  emoji: string;
  description: string;
}

export const CLIP_SCRIPT_CATEGORIES: ClipScriptCategory[] = [
  { id: 'marketing', label: 'Marketing & Brand', emoji: '📣', description: 'Positioning, brand stories, waitlists, case studies & newsletters' },
  { id: 'advertising_ugc', label: 'Paid Ads, UGC & Influencers', emoji: '📱', description: 'Scroll-stopping UGC hooks, creator collabs, luxury lookbooks & retargeting' },
  { id: 'sales', label: 'Sales & B2B Outreach', emoji: '💼', description: 'Cold outreach, proposal walkthroughs, follow-ups, renewals & referrals' },
  { id: 'product_demos', label: 'Product Demos & Launches', emoji: '🚀', description: '60s micro-demos, feature drops, onboarding & comparison clips' },
  { id: 'public_outreach', label: 'Public Outreach, PR & Reddit', emoji: '🌍', description: 'Press statements, charity drives, town halls, events & Reddit launches' },
  { id: 'web_blog_email', label: 'Web, Blog & Email Video', emoji: '🌐', description: 'Website greeters, blog companion intros, cold email & executive briefings' },
  { id: 'holidays', label: 'Holiday & Seasonal Wishes', emoji: '🎄', description: 'New Year, Valentine/Appreciation, Thanksgiving, Holidays, Summer & BFCM' },
  { id: 'birthdays', label: 'Birthdays & Anniversaries', emoji: '🎂', description: 'Client birthdays, teammate shoutouts, milestones, belated & work anniversaries' },
  { id: 'family_milestones', label: 'New Baby & Family', emoji: '👶', description: 'New baby birth congrats, adoption, wedding/engagement, new home & retirement' },
  { id: 'graduations', label: 'Graduations & Academic', emoji: '🎓', description: 'Kid high school graduation, college degree, certification pass & honor roll' },
  { id: 'recognition', label: 'Public & Pro Recognition', emoji: '🏆', description: 'Employee of the month, promotion, press award, client win & donor thank-you' },
  { id: 'sms_dm', label: 'Text (SMS) & DM Quick Clips', emoji: '💬', description: '5–12s personal text-message check-ins, confirmations & VIP invites' },
];

export interface ClipScriptMergeVars {
  brand?: string;
  product?: string;
  recipient?: string;
  sender?: string;
  company?: string;
  offer?: string;
  cta?: string;
  occasion?: string;
  milestone?: string;
}

export interface ClipScriptTemplate {
  id: string;
  title: string;
  categoryId: ClipScriptCategoryId;
  roleId: AvatarTalentRoleId;
  recommendedChannels: ClipChannelId[];
  aspectRatio: ClipAspectRatio;
  vibe: ClipScriptVibe;
  tags: string[];
  script: string;
  directorPrompt: string;
  defaultCta: string;
  emailSubject: string;
  hashtags: string[];
}

export const CLIP_SCRIPT_LIBRARY: ClipScriptTemplate[] = [
  // 1. MARKETING & BRAND (6)
  {
    id: 'mkt_brand_origin',
    title: 'Founder Brand Story (Why We Built This)',
    categoryId: 'marketing',
    roleId: 'spokesperson',
    recommendedChannels: ['social_landscape', 'website_hero', 'blog_embed'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['brand', 'founder', 'story', 'mission', 'website'],
    script: '[wave, happy] Hey {{recipient}}, real quick story behind {{brand}}. We started because teams were drowning in disconnected tools instead of actually shipping great work. Today {{product}} puts that whole workflow in one calm place — {{cta}}.',
    directorPrompt: 'Wave warmly at 0s, lean in confidently halfway, nod with a proud smile at the end',
    defaultCta: 'Try it free today',
    emailSubject: 'Why we built {{brand}} (30s founder note)',
    hashtags: ['#FounderStory', '#BuiltInPublic', '#AI'],
  },
  {
    id: 'mkt_social_proof_win',
    title: 'Client Transformation Case Study',
    categoryId: 'marketing',
    roleId: 'spokesperson',
    recommendedChannels: ['social_landscape', 'email_video', 'paid_ad'],
    aspectRatio: '16:9',
    vibe: 'direct',
    tags: ['case study', 'roi', 'client', 'proof', 'results'],
    script: '[nod, happy] Quick win worth sharing — {{company}} was losing hours every week on manual busywork. Three weeks after switching to {{product}}, they {{milestone}}. Want the exact playbook? {{cta}}.',
    directorPrompt: 'Nod confidently at 0s, hands on hips at 3s for credibility, smile warmly at the end',
    defaultCta: 'Grab the playbook below',
    emailSubject: 'How {{company}} pulled this off in 3 weeks',
    hashtags: ['#CustomerWin', '#Growth', '#CaseStudy'],
  },
  {
    id: 'mkt_waitlist_vip',
    title: 'VIP Early Access Waitlist Open',
    categoryId: 'marketing',
    roleId: 'influencer',
    recommendedChannels: ['social_short', 'icebreaker', 'email_video'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['waitlist', 'early access', 'vip', 'drop', 'launch'],
    script: '[wave, laughing] Okay {{recipient}}, early access for {{product}} just unlocked for our first wave! If you want {{offer}} before we open to the public, hop in now — {{cta}}.',
    directorPrompt: 'Wave excitedly with joy at 0s, look amazed halfway, wink playfully at the end',
    defaultCta: 'Claim early access now',
    emailSubject: 'Your early-access invite for {{product}} is live',
    hashtags: ['#EarlyAccess', '#VIPDrop', '#NewLaunch'],
  },
  {
    id: 'mkt_myth_buster',
    title: 'Industry Myth Buster Hot Take',
    categoryId: 'marketing',
    roleId: 'ugc_creator',
    recommendedChannels: ['social_short', 'social_landscape', 'reddit_post'],
    aspectRatio: '9:16',
    vibe: 'direct',
    tags: ['myth', 'thought leadership', 'viral', 'hook'],
    script: '[thinking] Can we stop pretending you need a massive agency budget just to run video across every channel? With {{product}}, one 20-second take scales everywhere cleanly. Seriously, {{cta}}.',
    directorPrompt: 'Hand on chin thoughtfully at 0s, adjust glasses at 2.5s, nod with fire at the end',
    defaultCta: 'See it run live',
    emailSubject: 'Unpopular opinion on scaling video content',
    hashtags: ['#MarketingTruth', '#CreatorEconomy', '#Growth'],
  },
  {
    id: 'mkt_rebrand_reveal',
    title: 'Fresh Brand / Website Relaunch',
    categoryId: 'marketing',
    roleId: 'fashion_model',
    recommendedChannels: ['website_hero', 'social_landscape', 'social_short'],
    aspectRatio: '16:9',
    vibe: 'hype',
    tags: ['rebrand', 'website', 'reveal', 'design'],
    script: '[wave, happy] Welcome to the brand-new {{brand}}. Cleaner look, faster engine, and built from the ground up around {{product}}. Take a spin around the new experience and let us know what you think — {{cta}}.',
    directorPrompt: 'Poised smile and wave at 0s, hands on hips proudly halfway, gratitude bow at the end',
    defaultCta: 'Explore the new site',
    emailSubject: 'Say hello to the new {{brand}} ✨',
    hashtags: ['#NewLook', '#BrandReveal', '#Design'],
  },
  {
    id: 'mkt_newsletter_recap',
    title: 'Weekly Digest Video Companion',
    categoryId: 'marketing',
    roleId: 'community_host',
    recommendedChannels: ['email_video', 'blog_embed', 'social_short'],
    aspectRatio: '16:9',
    vibe: 'casual',
    tags: ['newsletter', 'digest', 'weekly', 'email', 'subtack'],
    script: '[wave, happy] Hey {{recipient}}, happy Friday! Quick 15-second TL;DR of this week’s {{brand}} drop: three big takeaways, one tool shortcut, and {{offer}}. Hit play below or read the full breakdown — {{cta}}.',
    directorPrompt: 'Friendly wave at 0s, nod energetically halfway, warm smile at the end',
    defaultCta: 'Read this week’s issue',
    emailSubject: 'Your 15-second Friday TL;DR from {{brand}}',
    hashtags: ['#WeeklyDigest', '#Newsletter', '#Insights'],
  },

  // 2. PAID ADS, UGC & INFLUENCERS (6)
  {
    id: 'ads_ugc_problem_solution',
    title: 'UGC "I Finally Switched" Scroll Stopper',
    categoryId: 'advertising_ugc',
    roleId: 'ugc_creator',
    recommendedChannels: ['paid_ad', 'social_short', 'icebreaker'],
    aspectRatio: '9:16',
    vibe: 'casual',
    tags: ['ugc', 'ad', 'tiktok', 'reels', 'problem-solution'],
    script: '[surprised] Wait — nobody told me creating studio-grade avatar videos could take less than two minutes?! I swapped my old workflow for {{product}} and got {{offer}} on day one. Seriously, {{cta}}.',
    directorPrompt: 'Look genuinely surprised at 0s, nod excitedly halfway, playful wink at the end',
    defaultCta: 'Tap the link to try',
    emailSubject: 'Okay, why did nobody tell me about {{product}}?',
    hashtags: ['#UGC', '#TikTokMadeMeBuyIt', '#CreatorTools'],
  },
  {
    id: 'ads_ugc_three_reasons',
    title: 'UGC "3 Reasons I Keep Using This"',
    categoryId: 'advertising_ugc',
    roleId: 'ugc_creator',
    recommendedChannels: ['paid_ad', 'social_short'],
    aspectRatio: '9:16',
    vibe: 'casual',
    tags: ['ugc', 'listicle', 'reasons', 'conversion'],
    script: '[happy] Three quick reasons {{product}} stayed in my daily stack: one, zero camera setup; two, natural voices and captions auto-sync; and three, {{offer}} straight to every feed. {{cta}}!',
    directorPrompt: 'Warm smile at 0s, nod on each beat, hands on hips confidently at the end',
    defaultCta: 'Grab it now',
    emailSubject: '3 reasons I stopped filming the hard way',
    hashtags: ['#3ReasonsWhy', '#UGCAd', '#SmartWorkflow'],
  },
  {
    id: 'ads_influencer_collab',
    title: 'Influencer Brand Collab Unboxing / First Look',
    categoryId: 'advertising_ugc',
    roleId: 'influencer',
    recommendedChannels: ['social_short', 'icebreaker', 'paid_ad'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['influencer', 'collab', 'sponsorship', 'creator'],
    script: '[wave, laughing] You guys kept asking what I use with {{brand}} — so yes, I teamed up with them on {{product}}! Honestly obsessed with how effortless it feels, plus they gave you {{offer}}. {{cta}}!',
    directorPrompt: 'Laughing wave at 0s, thrilled expression halfway, playful kiss/wink at the end',
    defaultCta: 'Use my partner link',
    emailSubject: 'My favorite collab this season with {{brand}}',
    hashtags: ['#BrandPartner', '#Collab', '#MustTry'],
  },
  {
    id: 'ads_model_luxury_lookbook',
    title: 'Brand Model Studio Showcase',
    categoryId: 'advertising_ugc',
    roleId: 'fashion_model',
    recommendedChannels: ['social_short', 'paid_ad', 'website_hero'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['model', 'fashion', 'luxury', 'editorial', 'lookbook'],
    script: '[happy] Minimal lines, effortless presence — welcome to the new {{product}} collection by {{brand}}. Crafted to stand out on every screen without saying too much. Discover the look — {{cta}}.',
    directorPrompt: 'Editorial poised smile at 0s, confident hands-on-hips turn halfway, serene smile at the end',
    defaultCta: 'Shop the collection',
    emailSubject: 'Introducing {{product}} — The Studio Collection',
    hashtags: ['#Editorial', '#StudioLook', '#BrandShowcase'],
  },
  {
    id: 'ads_retargeting_nudge',
    title: 'Warm Cart / Signup Retargeting Nudge',
    categoryId: 'advertising_ugc',
    roleId: 'ugc_creator',
    recommendedChannels: ['paid_ad', 'email_video', 'sms_mms'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['retargeting', 'cart', 'reminder', 'offer', 'paid'],
    script: '[wink, happy] Hey {{recipient}}, noticed you checked out {{product}} earlier and bounced before finishing! Totally get it — here’s {{offer}} waiting in your corner whenever you’re ready. {{cta}}.',
    directorPrompt: 'Playful wink at 0s, empathetic nod halfway, warm wave at the end',
    defaultCta: 'Finish in 1 click',
    emailSubject: 'Still thinking about {{product}}? Here’s {{offer}}',
    hashtags: ['#QuickReminder', '#SpecialOffer'],
  },
  {
    id: 'ads_before_after_hook',
    title: 'Before vs. After Paid Ad Split Hook',
    categoryId: 'advertising_ugc',
    roleId: 'influencer',
    recommendedChannels: ['paid_ad', 'social_short'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['before after', 'ad', 'direct response', 'performance'],
    script: '[disgusted] Old way: renting lights, doing 14 awkward takes, and still spending four hours captioning. [laughing] New way with {{product}}: type or tweak, hit record once, done in thirty seconds. {{cta}}!',
    directorPrompt: 'Expressive grimace at 0s for the old way, bright joyful smile halfway, fire celebration at the end',
    defaultCta: 'Switch in 30 seconds',
    emailSubject: 'Stop doing 14 takes on camera',
    hashtags: ['#BeforeAndAfter', '#VideoMarketing', '#TimeSaver'],
  },

  // 3. SALES & B2B OUTREACH (6)
  {
    id: 'sales_cold_video_intro',
    title: 'Personalized 1-to-1 Prospect Video Intro',
    categoryId: 'sales',
    roleId: 'sales_closer',
    recommendedChannels: ['linkedin_dm', 'email_video'],
    aspectRatio: '16:9',
    vibe: 'casual',
    tags: ['cold email', 'sdr', 'b2b', 'outbound', 'prospecting'],
    script: '[wave, happy] Hey {{recipient}}, {{sender}} here from {{brand}}. Took a quick look at {{company}} and recorded this 15-second note on how similar teams are using {{product}} to {{milestone}}. Open to a quick peek this week? {{cta}}.',
    directorPrompt: 'Warm handshake wave at 0s, thoughtful nod halfway, friendly confident smile at the end',
    defaultCta: 'Grab 10 mins on my calendar',
    emailSubject: '15-second idea for {{company}}',
    hashtags: ['#B2BSales', '#PersonalizedVideo'],
  },
  {
    id: 'sales_post_demo_followup',
    title: 'Post-Demo Executive Recap',
    categoryId: 'sales',
    roleId: 'sales_closer',
    recommendedChannels: ['email_video', 'linkedin_dm'],
    aspectRatio: '16:9',
    vibe: 'direct',
    tags: ['demo', 'followup', 'recap', 'champion', 'deal'],
    script: '[nod, happy] Great chatting today, {{recipient}}! Quick recap you can forward internally: {{product}} covers your top goals, cuts setup time right away, and includes {{offer}}. Ping me anytime — {{cta}}.',
    directorPrompt: 'Nod appreciatively at 0s, adjust glasses for clarity halfway, reassuring smile at the end',
    defaultCta: 'Review summary & next steps',
    emailSubject: 'Recap + shareable clip for the {{company}} team',
    hashtags: ['#SalesFollowUp', '#Partnership'],
  },
  {
    id: 'sales_proposal_walkthrough',
    title: 'Interactive Proposal & Pricing Note',
    categoryId: 'sales',
    roleId: 'spokesperson',
    recommendedChannels: ['email_video', 'linkedin_dm'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['proposal', 'pricing', 'closing', 'enterprise'],
    script: '[happy] Hey {{recipient}}, putting a face to the proposal I just sent for {{company}}. Everything is scoped around {{product}} with {{offer}} locked in through Friday. Let’s tweak anything together — {{cta}}.',
    directorPrompt: 'Calm executive smile at 0s, thoughtful nod halfway, gratitude bow at the end',
    defaultCta: 'Approve or request edits',
    emailSubject: 'Quick walkthrough of your {{brand}} proposal',
    hashtags: ['#Proposal', '#Enterprise'],
  },
  {
    id: 'sales_winback_checkin',
    title: 'Dormant Deal / Pipeline Re-Activation',
    categoryId: 'sales',
    roleId: 'sales_closer',
    recommendedChannels: ['email_video', 'sms_mms', 'linkedin_dm'],
    aspectRatio: '16:9',
    vibe: 'casual',
    tags: ['winback', 'pipeline', 'reengage', 'sales'],
    script: '[wave, warm] Hey {{recipient}}, hope Q4 at {{company}} is treating you well! Zero pressure — just wanted to show you two huge upgrades we shipped to {{product}} since we last spoke. Worth a quick look? {{cta}}.',
    directorPrompt: 'Friendly wave at 0s, enthusiastic nod halfway, open relaxed smile at the end',
    defaultCta: 'See what changed',
    emailSubject: 'Two big updates since we last connected',
    hashtags: ['#CheckIn', '#ProductUpdate'],
  },
  {
    id: 'sales_referral_ask',
    title: 'Warm Client Referral Request',
    categoryId: 'sales',
    roleId: 'customer_success',
    recommendedChannels: ['email_video', 'sms_mms'],
    aspectRatio: '1:1',
    vibe: 'warm',
    tags: ['referral', 'client', 'ambassador', 'b2b'],
    script: '[happy] Hey {{recipient}}! Seeing {{company}} hit {{milestone}} made our whole week. If anyone in your network would love {{product}} too, we’d love an intro — plus {{offer}} for both of you. {{cta}}!',
    directorPrompt: 'Delighted smile at 0s, gratitude bow halfway, warm wave at the end',
    defaultCta: 'Share your referral link',
    emailSubject: 'Know anyone else aiming for {{milestone}}?',
    hashtags: ['#ClientLove', '#Referral'],
  },
  {
    id: 'sales_renewal_vip',
    title: 'Proactive Renewal & Expansion Brief',
    categoryId: 'sales',
    roleId: 'customer_success',
    recommendedChannels: ['email_video', 'internal_team'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['renewal', 'csm', 'upsell', 'qbr', 'retention'],
    script: '[nod, happy] Hi {{recipient}} — ahead of your renewal, here’s our quick highlight reel for {{company}}: you’ve reached {{milestone}}, and unlocking {{product}} adds even more runway with {{offer}}. {{cta}}!',
    directorPrompt: 'Confident nod at 0s, happy thumbs-up vibe halfway, warm smile at the end',
    defaultCta: 'Book our QBR sync',
    emailSubject: '{{company}} × {{brand}} QBR highlights + renewal perks',
    hashtags: ['#CustomerSuccess', '#Partnership'],
  },

  // 4. PRODUCT DEMOS & LAUNCHES (5)
  {
    id: 'demo_sixty_sec_tour',
    title: '20-Second Micro Product Tour',
    categoryId: 'product_demos',
    roleId: 'product_demo',
    recommendedChannels: ['website_hero', 'blog_embed', 'social_landscape'],
    aspectRatio: '16:9',
    vibe: 'direct',
    tags: ['demo', 'product', 'tour', 'onboarding', 'saas'],
    script: '[wave, happy] Here’s {{product}} in twenty seconds flat: pick an avatar role, drop in a prompt or template, click Speak & Record, and export cleanly to any social feed, email, or webpage. Ready to build yours? {{cta}}.',
    directorPrompt: 'Quick wave at 0s, adjust glasses thoughtfully while explaining, confident nod at the end',
    defaultCta: 'Launch the interactive demo',
    emailSubject: 'Watch {{product}} in 20 seconds',
    hashtags: ['#ProductDemo', '#SaaS', '#Workflow'],
  },
  {
    id: 'demo_feature_drop',
    title: 'Major Feature Release Spotlight',
    categoryId: 'product_demos',
    roleId: 'product_demo',
    recommendedChannels: ['social_short', 'email_video', 'blog_embed'],
    aspectRatio: '16:9',
    vibe: 'hype',
    tags: ['feature', 'changelog', 'release', 'launch'],
    script: '[surprised, laughing] Big drop today inside {{brand}}! {{product}} is officially live — faster voice start, multi-channel export kits, and 60+ scripts built right in. Go try it right now — {{cta}}!',
    directorPrompt: 'Surprised celebration at 0s, enthusiastic nod halfway, thumbs-up energy at the end',
    defaultCta: 'Explore the new release',
    emailSubject: 'New in {{brand}}: {{product}} just shipped 🚀',
    hashtags: ['#NewFeature', '#ProductLaunch', '#Shipping'],
  },
  {
    id: 'demo_onboarding_welcome',
    title: 'New User Day-1 Onboarding Welcome',
    categoryId: 'product_demos',
    roleId: 'customer_success',
    recommendedChannels: ['email_video', 'website_hero'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['onboarding', 'welcome', 'activation', 'saas'],
    script: '[wave, happy] Welcome aboard {{recipient}}! So excited you joined {{brand}}. Start with one quick template inside {{product}} — you’ll publish your first asset in under five minutes. Need anything? {{cta}}.',
    directorPrompt: 'Warm welcome wave at 0s, reassuring nod halfway, bright friendly smile at the end',
    defaultCta: 'Open your quick-start checklist',
    emailSubject: 'Welcome to {{brand}}, {{recipient}}! (20s start guide)',
    hashtags: ['#Welcome', '#GettingStarted'],
  },
  {
    id: 'demo_faq_deep_dive',
    title: 'Top Customer Question Answered Live',
    categoryId: 'product_demos',
    roleId: 'product_demo',
    recommendedChannels: ['website_hero', 'blog_embed', 'reddit_post'],
    aspectRatio: '1:1',
    vibe: 'casual',
    tags: ['faq', 'help', 'support', 'tutorial'],
    script: '[thinking] People ask us all the time: can I customize {{product}} for our own brand voice and deploy across channels? Short answer: yes — one workspace handles spokespeople, UGC, email, and web embeds. {{cta}}.',
    directorPrompt: 'Hand on chin thoughtfully at 0s, nod clearly halfway, helpful smile at the end',
    defaultCta: 'Read the full guide',
    emailSubject: 'Quick answer on customizing {{product}}',
    hashtags: ['#HowTo', '#ProductTips'],
  },
  {
    id: 'demo_autopilot_scale',
    title: 'Autopilot Multi-Channel Campaign Demo',
    categoryId: 'product_demos',
    roleId: 'product_demo',
    recommendedChannels: ['social_landscape', 'paid_ad', 'email_video'],
    aspectRatio: '16:9',
    vibe: 'hype',
    tags: ['autopilot', 'automation', 'campaigns', 'omnipresence'],
    script: '[wave, happy] Watch how {{brand}} turns one brief into a full omnichannel video campaign in Autopilot: cast your AI avatar, pick UGC or Spokesperson mode, generate 3 A/B hooks, and queue across every platform automatically. {{cta}}!',
    directorPrompt: 'Wave at 0s, hands on hips confidently halfway, celebratory nod at the end',
    defaultCta: 'Open Autopilot Studio',
    emailSubject: '1 Brief → Full AI Avatar Campaign in Autopilot',
    hashtags: ['#Autopilot', '#AIMarketing', '#Omnichannel'],
  },

  // 5. PUBLIC OUTREACH, PR & COMMUNITY (5)
  {
    id: 'pr_press_announcement',
    title: 'Official Press & Partnership Statement',
    categoryId: 'public_outreach',
    roleId: 'spokesperson',
    recommendedChannels: ['pr_outreach', 'social_landscape', 'blog_embed'],
    aspectRatio: '16:9',
    vibe: 'direct',
    tags: ['pr', 'press', 'media', 'partnership', 'news'],
    script: '[nod, happy] Hello everyone — {{sender}} speaking on behalf of {{brand}}. Today we’re proud to share {{milestone}} alongside our partners, expanding access to {{product}} globally. Read the full release — {{cta}}.',
    directorPrompt: 'Authoritative nod at 0s, composed spokesperson posture halfway, gracious smile at the end',
    defaultCta: 'View press kit & statement',
    emailSubject: 'FOR IMMEDIATE RELEASE: {{brand}} announces {{milestone}}',
    hashtags: ['#PressRelease', '#Announcement', '#Innovation'],
  },
  {
    id: 'pr_community_event_invite',
    title: 'Live Town Hall / Webinar / Meetup Invite',
    categoryId: 'public_outreach',
    roleId: 'community_host',
    recommendedChannels: ['icebreaker', 'social_short', 'email_video'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['event', 'webinar', 'meetup', 'town hall', 'rsvp'],
    script: '[wave, laughing] Hey folks! We’re hosting {{occasion}} live and we want you in the room — expect live demos, real Q&A, and zero fluff. Save your seat before spots fill up — {{cta}}!',
    directorPrompt: 'Big enthusiastic wave at 0s, excited nod halfway, warm beckoning smile at the end',
    defaultCta: 'RSVP free right here',
    emailSubject: 'You’re invited: {{occasion}} live session',
    hashtags: ['#LiveEvent', '#Community', '#RSVP'],
  },
  {
    id: 'pr_charity_impact',
    title: 'Community Impact & Charity Drive Appeal',
    categoryId: 'public_outreach',
    roleId: 'community_host',
    recommendedChannels: ['social_landscape', 'email_video', 'social_short'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['charity', 'nonprofit', 'impact', 'fundraiser', 'outreach'],
    script: '[empathetic, happy] Hey friends — this month {{brand}} is rallying around {{occasion}} to support our local community. Every share and contribution goes straight toward {{milestone}}. Thank you for showing up — {{cta}}.',
    directorPrompt: 'Sincere empathetic expression at 0s, gratitude bow halfway, warm hopeful smile at the end',
    defaultCta: 'Join the community drive',
    emailSubject: 'Helping our community reach {{milestone}} together',
    hashtags: ['#CommunityImpact', '#GiveBack'],
  },
  {
    id: 'pr_reddit_show_tell',
    title: 'Reddit Show-and-Tell / Builder Launch',
    categoryId: 'public_outreach',
    roleId: 'product_demo',
    recommendedChannels: ['reddit_post', 'blog_embed'],
    aspectRatio: '16:9',
    vibe: 'casual',
    tags: ['reddit', 'builders', 'indie', 'feedback', 'open'],
    script: '[wave] Hey Reddit — no corporate buzzwords here. We’ve spent months fixing why browser avatar video capture feels laggy and robotic, and just shipped {{product}} with local timeline editing. Tear it apart in the comments — {{cta}}.',
    directorPrompt: 'Casual chill wave at 0s, thoughtful chin rub halfway, genuine appreciative nod at the end',
    defaultCta: 'Drop honest feedback below',
    emailSubject: 'Show Reddit: We rebuilt {{product}} cleanly in the browser',
    hashtags: ['#SideProject', '#WebDev', '#BuildInPublic'],
  },
  {
    id: 'pr_public_trust_update',
    title: 'Transparent Customer Trust & Security Note',
    categoryId: 'public_outreach',
    roleId: 'spokesperson',
    recommendedChannels: ['pr_outreach', 'email_video', 'website_hero'],
    aspectRatio: '16:9',
    vibe: 'direct',
    tags: ['trust', 'security', 'transparency', 'governance'],
    script: '[nod] Quick transparency update from {{brand}}. Your privacy and data ownership always come first with {{product}}, which is why we’ve added clearer controls and independent audits. Full details anytime — {{cta}}.',
    directorPrompt: 'Grounded nod at 0s, hands on hips steadily halfway, respectful gratitude bow at the end',
    defaultCta: 'Visit our Trust Hub',
    emailSubject: 'An important Trust & Security update from {{brand}}',
    hashtags: ['#Trust', '#PrivacyFirst'],
  },

  // 6. WEBSITE, BLOG & EMAIL VIDEO (5)
  {
    id: 'web_homepage_greeter',
    title: 'Website Interactive Hero Concierge',
    categoryId: 'web_blog_email',
    roleId: 'spokesperson',
    recommendedChannels: ['website_hero'],
    aspectRatio: '1:1',
    vibe: 'warm',
    tags: ['website', 'widget', 'hero', 'concierge', 'landing page'],
    script: '[wave, happy] Hey there, welcome to {{brand}}! I’m {{sender}} — whether you’re here to explore {{product}}, see pricing, or grab {{offer}}, I can point you straight to the good stuff in seconds. {{cta}}!',
    directorPrompt: 'Friendly website wave at 0s, bright approachable nod halfway, welcoming smile at the end',
    defaultCta: 'Ask a question or start tour',
    emailSubject: 'Meet your interactive {{brand}} concierge',
    hashtags: ['#WebsiteUX', '#AIConcierge'],
  },
  {
    id: 'web_blog_post_summary',
    title: 'Blog Article 20-Second Reader Hook',
    categoryId: 'web_blog_email',
    roleId: 'ugc_creator',
    recommendedChannels: ['blog_embed', 'social_short'],
    aspectRatio: '16:9',
    vibe: 'casual',
    tags: ['blog', 'article', 'seo', 'reader', 'substack'],
    script: '[happy] Short on time before diving into this article? Here’s the punchline: {{product}} boils down to three repeatable habits we unpacked below, plus a free template waiting at the end. {{cta}}!',
    directorPrompt: 'Conversational smile at 0s, adjust glasses thoughtfully halfway, playful nod at the end',
    defaultCta: 'Scroll for the full guide',
    emailSubject: 'Watch the 20s summary + grab the template',
    hashtags: ['#BlogVideo', '#Guides'],
  },
  {
    id: 'web_lead_magnet_delivery',
    title: 'Free Guide / Resource Email Delivery',
    categoryId: 'web_blog_email',
    roleId: 'customer_success',
    recommendedChannels: ['email_video', 'website_hero'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['email', 'lead magnet', 'ebook', 'playbook'],
    script: '[wave, happy] Hey {{recipient}}, thanks for grabbing our {{product}} guide! Inside you’ll find our exact checklists plus {{offer}} if you decide to try it hands-on. Hit reply anytime — {{cta}}.',
    directorPrompt: 'Warm greeting wave at 0s, encouraging nod halfway, grateful smile at the end',
    defaultCta: 'Download your playbook now',
    emailSubject: 'Here’s your {{product}} playbook (plus a quick note)',
    hashtags: ['#FreeResource', '#Playbook'],
  },
  {
    id: 'web_pricing_clarifier',
    title: 'Pricing Page Trust & ROI Booster',
    categoryId: 'web_blog_email',
    roleId: 'sales_closer',
    recommendedChannels: ['website_hero', 'email_video'],
    aspectRatio: '1:1',
    vibe: 'direct',
    tags: ['pricing', 'conversion', 'checkout', 'objection'],
    script: '[nod, happy] Quick note while you’re comparing plans: no hidden seat traps, cancel anytime, and {{offer}} applies cleanly on day one with {{product}}. Need a custom bundle for {{company}}? {{cta}}.',
    directorPrompt: 'Calm trustworthy nod at 0s, hands on hips steadily halfway, friendly wink at the end',
    defaultCta: 'Compare plans or chat live',
    emailSubject: 'Transparent breakdown of {{brand}} plans',
    hashtags: ['#TransparentPricing', '#SaaS'],
  },
  {
    id: 'web_unsubscribe_winback',
    title: 'Support Ticket Resolved + Delight Check',
    categoryId: 'web_blog_email',
    roleId: 'customer_success',
    recommendedChannels: ['email_video', 'sms_mms'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['support', 'csat', 'ticket', 'delight'],
    script: '[happy] Hey {{recipient}}, {{sender}} here — wanted to personally confirm we’ve squared away your request on {{product}}! Give it a quick test and reply if anything feels off. Always in your corner — {{cta}}.',
    directorPrompt: 'Warm reassuring smile at 0s, nod halfway, gratitude bow at the end',
    defaultCta: 'Confirm everything looks great',
    emailSubject: 'All set on your {{brand}} request ✨',
    hashtags: ['#CustomerCare'],
  },

  // 7. HOLIDAY & SEASONAL WISHES (6)
  {
    id: 'hol_new_year',
    title: 'Happy New Year Wishes (Clients & Partners)',
    categoryId: 'holidays',
    roleId: 'personal_concierge',
    recommendedChannels: ['email_video', 'social_landscape', 'sms_mms', 'icebreaker'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['holiday', 'new year', '2026', 'clients', 'wishes'],
    script: '[wave, laughing] Happy New Year, {{recipient}}! Huge thank-you from everyone at {{brand}} for riding with us this past year. Wishing you bold wins, good health, and breakthrough momentum ahead — cheers!',
    directorPrompt: 'Celebratory wave with joy at 0s, toast vibe halfway, warm gratitude bow at the end',
    defaultCta: 'Cheers to the year ahead 🥂',
    emailSubject: 'Happy New Year from {{sender}} & the {{brand}} team! 🎆',
    hashtags: ['#HappyNewYear', '#Gratitude'],
  },
  {
    id: 'hol_christmas_holidays',
    title: 'Warm Holiday & End-of-Year Greetings',
    categoryId: 'holidays',
    roleId: 'personal_concierge',
    recommendedChannels: ['email_video', 'social_landscape', 'sms_mms'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['holiday', 'christmas', 'season greetings', 'winter', 'december'],
    script: '[wave, happy] Warmest holiday wishes to you and your loved ones, {{recipient}}! Thank you for making this year unforgettable for {{brand}}. Hope you get real rest, cozy nights, and joy this season!',
    directorPrompt: 'Cozy smiling wave at 0s, gentle nod halfway, heartfelt gratitude bow at the end',
    defaultCta: 'Happy Holidays from our team ✨',
    emailSubject: 'Wishing you a wonderful holiday season, {{recipient}}!',
    hashtags: ['#HappyHolidays', '#SeasonsGreetings'],
  },
  {
    id: 'hol_thanksgiving_gratitude',
    title: 'Thanksgiving & Partner Gratitude Note',
    categoryId: 'holidays',
    roleId: 'spokesperson',
    recommendedChannels: ['email_video', 'social_landscape', 'linkedin_dm'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['thanksgiving', 'gratitude', 'thank you', 'holiday'],
    script: '[happy] Quick Thanksgiving note from {{sender}} and {{brand}}: out of everything we shipped this year, we’re most grateful for partners and friends like you, {{recipient}}. Hope your table is full and peaceful!',
    directorPrompt: 'Heartfelt gratitude bow at 0s, warm smile halfway, gentle wave at the end',
    defaultCta: 'Grateful for you every day 🍂',
    emailSubject: 'A quick thank-you note from {{brand}} 🍁',
    hashtags: ['#Thanksgiving', '#Grateful'],
  },
  {
    id: 'hol_valentines_client_love',
    title: 'Client & Community Appreciation Day',
    categoryId: 'holidays',
    roleId: 'customer_success',
    recommendedChannels: ['email_video', 'social_short', 'sms_mms'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['valentines', 'appreciation', 'client love', 'holiday'],
    script: '[kiss, happy] Spreading a little appreciation today, {{recipient}}! Honestly, working with folks like you at {{company}} makes our jobs a joy. Treat yourself to {{offer}} on us today — {{cta}}!',
    directorPrompt: 'Playful smile/kiss at 0s, happy nod halfway, warm heart gesture at the end',
    defaultCta: 'Claim your appreciation gift ❤️',
    emailSubject: 'A small appreciation gift from {{brand}} ❤️',
    hashtags: ['#ClientAppreciation', '#ThankYou'],
  },
  {
    id: 'hol_summer_fourth_july',
    title: 'Summer / Independence Day Kickoff',
    categoryId: 'holidays',
    roleId: 'community_host',
    recommendedChannels: ['social_short', 'icebreaker', 'sms_mms'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['summer', 'july 4', 'holiday', 'long weekend'],
    script: '[wave, laughing] Happy long weekend, {{recipient}}! Whether you’re firing up the grill, hitting the beach, or catching fireworks, wishing you sunshine, great company, and zero inbox stress. Enjoy!',
    directorPrompt: 'Sunny laughing wave at 0s, celebratory nod halfway, playful wink at the end',
    defaultCta: 'Have an amazing holiday weekend ☀️',
    emailSubject: 'Happy long weekend from {{brand}}!',
    hashtags: ['#HappyFourth', '#SummerVibes'],
  },
  {
    id: 'hol_bfcm_promo',
    title: 'Black Friday / Cyber Monday Flash Video',
    categoryId: 'holidays',
    roleId: 'ugc_creator',
    recommendedChannels: ['paid_ad', 'social_short', 'email_video', 'sms_mms'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['black friday', 'cyber monday', 'bfcm', 'holiday', 'sale'],
    script: '[surprised, laughing] Okay {{recipient}}, our biggest drop of the entire year just went live! Right now you can lock in {{offer}} on {{product}} before the timer hits zero. Don’t sleep on it — {{cta}}!',
    directorPrompt: 'Amazed expression at 0s, energetic nod halfway, hype celebration at the end',
    defaultCta: 'Unlock the holiday deal',
    emailSubject: 'LIVE NOW: {{offer}} on {{product}} (Biggest drop of the year)',
    hashtags: ['#BlackFriday', '#CyberMonday', '#LimitedTime'],
  },

  // 8. BIRTHDAYS & WORK ANNIVERSARIES (5)
  {
    id: 'bday_client_vip',
    title: 'VIP Client Happy Birthday Greeting',
    categoryId: 'birthdays',
    roleId: 'personal_concierge',
    recommendedChannels: ['email_video', 'sms_mms', 'linkedin_dm'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['birthday', 'client', 'vip', 'celebration'],
    script: '[wave, laughing] Happy Birthday, {{recipient}}! Hope your day is packed with good food, favorite people, and zero work emails. Thank you for being part of the {{brand}} family — {{offer}} is on us this week! 🎂',
    directorPrompt: 'Joyful birthday wave at 0s, warm celebration halfway, happy wink at the end',
    defaultCta: 'Enjoy your birthday treat 🎁',
    emailSubject: 'Happy Birthday, {{recipient}}! 🎉 (Quick personal video)',
    hashtags: ['#HappyBirthday', '#Celebrate'],
  },
  {
    id: 'bday_teammate_shoutout',
    title: 'Teammate / Coworker Birthday Shoutout',
    categoryId: 'birthdays',
    roleId: 'hr_recruiter',
    recommendedChannels: ['internal_team', 'sms_mms', 'icebreaker'],
    aspectRatio: '1:1',
    vibe: 'hype',
    tags: ['birthday', 'team', 'coworker', 'slack', 'culture'],
    script: '[wave, laughing] Happy Birthday to the legend, {{recipient}}! Everyone at {{brand}} seriously appreciates your energy and brilliance every single day. Take the afternoon off, celebrate huge, and save us a slice! 🥳',
    directorPrompt: 'High-energy wave at 0s, cheering expression halfway, playful bow at the end',
    defaultCta: 'Drop a birthday emoji below 🎂',
    emailSubject: 'Happy Birthday {{recipient}}!! 🥳',
    hashtags: ['#TeamCulture', '#BirthdayShoutout'],
  },
  {
    id: 'bday_milestone_age',
    title: 'Big Milestone Birthday (30th / 40th / 50th)',
    categoryId: 'birthdays',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'email_video', 'social_short'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['milestone birthday', '30th', '40th', '50th', 'personal'],
    script: '[laughing, happy] Happy milestone birthday, {{recipient}}!! Honestly, looking at everything you’ve built and the people who adore you, this next chapter is going to be your absolute best yet. Celebrate big tonight! 🥂',
    directorPrompt: 'Warm celebratory smile at 0s, heartfelt nod halfway, cheerful wave at the end',
    defaultCta: 'Here’s to your best decade yet ✨',
    emailSubject: 'Cheers to a huge milestone, {{recipient}}! 🥂',
    hashtags: ['#MilestoneBirthday', '#Cheers'],
  },
  {
    id: 'bday_belated_funny',
    title: 'Charming Belated Birthday Apology',
    categoryId: 'birthdays',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'email_video'],
    aspectRatio: '9:16',
    vibe: 'casual',
    tags: ['belated birthday', 'funny', 'sms', 'personal'],
    script: '[playful, laughing] Okay {{recipient}}, I’m fashionably late, I admit it — Happy Belated Birthday! Consider this extending your birthday week officially through Friday. Hope you celebrated in style!',
    directorPrompt: 'Playful smirk at 0s, charming shrug nod halfway, wink at the end',
    defaultCta: 'Happy Birthday Week 🎉',
    emailSubject: 'Extending your birthday all week, {{recipient}} 😉',
    hashtags: ['#HappyBelatedBirthday'],
  },
  {
    id: 'bday_work_anniversary',
    title: 'Work / Partnership Anniversary',
    categoryId: 'birthdays',
    roleId: 'hr_recruiter',
    recommendedChannels: ['internal_team', 'social_landscape', 'email_video'],
    aspectRatio: '1:1',
    vibe: 'warm',
    tags: ['anniversary', 'workiversary', 'team', 'partner'],
    script: '[wave, happy] Happy Anniversary with {{brand}}, {{recipient}}! Looking back at {{milestone}}, we’re genuinely lucky to build alongside you. Here’s to many more wins together — thank you!',
    directorPrompt: 'Proud smiling wave at 0s, respectful nod halfway, gratitude bow at the end',
    defaultCta: 'Celebrate this milestone 🏆',
    emailSubject: 'Happy Workiversary, {{recipient}}! 🏆',
    hashtags: ['#Workiversary', '#TeamAppreciation'],
  },

  // 9. NEW BABY, FAMILY & LIFE MILESTONES (5)
  {
    id: 'fam_new_baby_congrats',
    title: 'Congratulations on Your New Baby / Birth',
    categoryId: 'family_milestones',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'email_video', 'internal_team'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['baby', 'birth', 'newborn', 'congratulations', 'family', 'kid'],
    script: '[wave, happy] Oh my goodness — huge congratulations on welcoming your sweet new baby, {{recipient}}! Everyone at {{brand}} is over the moon for your growing family. Wishing you all healthy snuggles, peaceful naps, and endless magic! 👶✨',
    directorPrompt: 'Beaming tender smile and wave at 0s, empathetic warm nod halfway, heartfelt gratitude bow at the end',
    defaultCta: 'So thrilled for your family 💛',
    emailSubject: 'Welcome to the world, little one! Congrats {{recipient}} 👶✨',
    hashtags: ['#NewBaby', '#Congratulations'],
  },
  {
    id: 'fam_kid_achievement',
    title: 'Proud Shoutout for Your Kid’s Big Win',
    categoryId: 'family_milestones',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'email_video', 'social_short'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['kid', 'child', 'proud', 'sports', 'recital', 'achievement'],
    script: '[laughing, happy] Hey {{recipient}} — we just heard the news about {{milestone}}! What an awesome accomplishment, you must be bursting with pride right now. Big high-five to the superstar from all of us!',
    directorPrompt: 'Excited proud laugh at 0s, enthusiastic clapping vibe halfway, warm thumbs-up smile at the end',
    defaultCta: 'Way to go!! 🌟',
    emailSubject: 'So proud! Huge congrats on {{milestone}} 🌟',
    hashtags: ['#ProudMoment', '#WayToGo'],
  },
  {
    id: 'fam_wedding_engagement',
    title: 'Engagement & Wedding Congratulations',
    categoryId: 'family_milestones',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'email_video', 'icebreaker'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['wedding', 'engagement', 'marriage', 'congrats'],
    script: '[surprised, laughing] Ahh huge congratulations, {{recipient}}!! Couldn’t be happier seeing you two step into this next chapter together. Wishing you a lifetime of laughter, adventures, and unforgettable memories! 💍✨',
    directorPrompt: 'Delighted surprised smile at 0s, joyful nod halfway, warm celebratory bow at the end',
    defaultCta: 'Cheers to the happy couple 🥂',
    emailSubject: 'Huge congratulations on your big news, {{recipient}}! 💍',
    hashtags: ['#Engaged', '#WeddingWishes'],
  },
  {
    id: 'fam_new_home',
    title: 'New Home / Keys-in-Hand Congrats',
    categoryId: 'family_milestones',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'email_video'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['new home', 'housewarming', 'real estate', 'moving'],
    script: '[wave, happy] Congrats on the new place, {{recipient}}! Getting the keys is the best feeling in the world. Wishing you cozy mornings, great neighbors, and zero unpacking chaos — welcome home! 🏡',
    directorPrompt: 'Cheerful housewarming wave at 0s, happy nod halfway, warm smile at the end',
    defaultCta: 'Happy Housewarming 🔑',
    emailSubject: 'Congrats on your new home, {{recipient}}! 🏡',
    hashtags: ['#NewHome', '#Housewarming'],
  },
  {
    id: 'fam_retirement_sendoff',
    title: 'Happy Retirement Tribute Video',
    categoryId: 'family_milestones',
    roleId: 'spokesperson',
    recommendedChannels: ['internal_team', 'email_video', 'social_landscape'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['retirement', 'tribute', 'farewell', 'recognition'],
    script: '[happy] {{recipient}}, after years of wisdom, kindness, and lifting up everyone around {{brand}}, you’ve officially earned every sunrise on your own schedule! Enjoy this incredible next chapter — you’ll always have family here!',
    directorPrompt: 'Respectful warm nod at 0s, grateful bow halfway, fond smiling wave at the end',
    defaultCta: 'Happy Retirement 🌅',
    emailSubject: 'Thank you & Happy Retirement, {{recipient}}!',
    hashtags: ['#HappyRetirement', '#Legend'],
  },

  // 10. GRADUATIONS & ACADEMIC MILESTONES (5)
  {
    id: 'grad_kid_high_school',
    title: 'Kid’s High School Graduation Congrats',
    categoryId: 'graduations',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'email_video', 'social_short'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['graduation', 'kid', 'high school', 'graduate', 'family'],
    script: '[wave, laughing] Hats off to your grad, {{recipient}}!! High school graduation is such a massive moment for your whole family — all those late nights, practices, and carpools paid off. Celebrate huge tonight! 🎓🎉',
    directorPrompt: 'Big proud celebratory wave at 0s, cheering smile halfway, happy bow at the end',
    defaultCta: 'Congrats Class Graduate 🎓',
    emailSubject: 'Toss that cap! Huge graduation congrats, {{recipient}} 🎓',
    hashtags: ['#Graduation', '#ClassOf2026', '#ProudParents'],
  },
  {
    id: 'grad_college_university',
    title: 'College / University Degree Celebration',
    categoryId: 'graduations',
    roleId: 'personal_concierge',
    recommendedChannels: ['social_short', 'sms_mms', 'email_video'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['graduation', 'college', 'university', 'degree'],
    script: '[laughing, happy] You officially made it across that stage, {{recipient}}!! Earning your degree takes grit, late nights, and serious heart. From everyone cheering you on at {{brand}} — go conquer what’s next! 🎓🚀',
    directorPrompt: 'Proud cheering smile at 0s, confident hands on hips halfway, thumbs-up wink at the end',
    defaultCta: 'Celebrate the graduate 🎓',
    emailSubject: 'You did it, graduate!! Congrats {{recipient}} 🎉',
    hashtags: ['#CollegeGrad', '#NewChapter'],
  },
  {
    id: 'grad_exam_certification',
    title: 'Bar / Medical / Pro Certification Pass',
    categoryId: 'graduations',
    roleId: 'spokesperson',
    recommendedChannels: ['linkedin_dm', 'sms_mms', 'email_video'],
    aspectRatio: '16:9',
    vibe: 'direct',
    tags: ['certification', 'exam', 'bar', 'license', 'professional'],
    script: '[nod, happy] Passed!! Massive congratulations on conquering {{milestone}}, {{recipient}}. Watching your discipline turn into real credentials is inspiring — welcome to the next tier!',
    directorPrompt: 'Respectful proud nod at 0s, adjust glasses approvingly halfway, big smile at the end',
    defaultCta: 'Well earned 👏',
    emailSubject: 'Huge congrats on passing {{milestone}}, {{recipient}}!',
    hashtags: ['#Certified', '#HardWorkPaysOff'],
  },
  {
    id: 'grad_scholarship_honors',
    title: 'Scholarship & Honor Roll Recognition',
    categoryId: 'graduations',
    roleId: 'hr_recruiter',
    recommendedChannels: ['email_video', 'social_landscape', 'sms_mms'],
    aspectRatio: '1:1',
    vibe: 'warm',
    tags: ['scholarship', 'honors', 'deans list', 'student', 'kid'],
    script: '[happy] Huge spotlight moment for earning {{milestone}}, {{recipient}}! Excellence doesn’t happen by accident — your curiosity and work ethic set the standard. Keep shining bright!',
    directorPrompt: 'Warm proud smile at 0s, nodding admiringly halfway, celebratory gratitude bow at the end',
    defaultCta: 'Keep shining 🌟',
    emailSubject: 'So proud of {{milestone}}! 🌟',
    hashtags: ['#HonorRoll', '#Scholarship'],
  },
  {
    id: 'grad_first_day_school',
    title: 'First Day of School Encouragement Note',
    categoryId: 'graduations',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'icebreaker'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['school', 'kid', 'first day', 'encouragement'],
    script: '[wave, happy] Hey superstar — happy first day of {{occasion}}! Take a deep breath, smile big, ask good questions, and have a blast out there today. We’re cheering you on!',
    directorPrompt: 'Gentle encouraging wave at 0s, playful reassuring wink halfway, proud smile at the end',
    defaultCta: 'You’ve got this 💪',
    emailSubject: 'Have an awesome first day! 🎒',
    hashtags: ['#FirstDay', '#YouGotThis'],
  },

  // 11. PUBLIC & PROFESSIONAL RECOGNITION (5)
  {
    id: 'rec_employee_of_month',
    title: 'Employee / MVP Spotlight Recognition',
    categoryId: 'recognition',
    roleId: 'hr_recruiter',
    recommendedChannels: ['internal_team', 'social_landscape', 'email_video'],
    aspectRatio: '1:1',
    vibe: 'hype',
    tags: ['employee', 'mvp', 'award', 'recognition', 'hr'],
    script: '[wave, laughing] Quick public spotlight at {{brand}} — huge round of applause for {{recipient}} for {{milestone}}! The way you elevate everyone around you doesn’t go unnoticed. Thank you for setting the bar so high! 🏆',
    directorPrompt: 'Enthusiastic applause-energy wave at 0s, proud nod halfway, gratitude bow at the end',
    defaultCta: 'Celebrate our MVP 🏆',
    emailSubject: 'Spotlight Shoutout: {{recipient}} 🏆',
    hashtags: ['#TeamSpotlight', '#EmployeeRecognition'],
  },
  {
    id: 'rec_promotion_congrats',
    title: 'Career Promotion Congratulations',
    categoryId: 'recognition',
    roleId: 'spokesperson',
    recommendedChannels: ['linkedin_dm', 'internal_team', 'sms_mms'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['promotion', 'career', 'leadership', 'congrats'],
    script: '[happy] Huge congrats on the well-deserved promotion at {{company}}, {{recipient}}! Nobody earns a seat at the table faster than someone who delivers quietly every single day. Excited to watch you lead!',
    directorPrompt: 'Confident approving nod at 0s, warm handshake wave halfway, proud smile at the end',
    defaultCta: 'Well deserved 🚀',
    emailSubject: 'Congrats on the big promotion, {{recipient}}! 🎉',
    hashtags: ['#CareerMilestone', '#Leadership'],
  },
  {
    id: 'rec_award_press_honoree',
    title: 'Public Award / Industry Honor Tribute',
    categoryId: 'recognition',
    roleId: 'spokesperson',
    recommendedChannels: ['social_landscape', 'pr_outreach', 'linkedin_dm'],
    aspectRatio: '16:9',
    vibe: 'direct',
    tags: ['award', 'public recognition', 'press', 'honor', 'gala'],
    script: '[nod, happy] On behalf of everyone at {{brand}}, we’re thrilled to recognize {{recipient}} for {{milestone}}. Impact like yours lifts the entire industry forward — thank you for leading by example! 👏',
    directorPrompt: 'Dignified nod at 0s, steady inspiring expression halfway, grateful bow at the end',
    defaultCta: 'Join us in honoring {{recipient}} 👏',
    emailSubject: 'Recognizing excellence: {{recipient}} honored for {{milestone}}',
    hashtags: ['#PublicRecognition', '#IndustryLeader'],
  },
  {
    id: 'rec_client_hero_spotlight',
    title: 'Customer Hero Public Shoutout',
    categoryId: 'recognition',
    roleId: 'customer_success',
    recommendedChannels: ['social_landscape', 'email_video', 'blog_embed'],
    aspectRatio: '16:9',
    vibe: 'warm',
    tags: ['customer spotlight', 'recognition', 'testimonial', 'partner'],
    script: '[wave, happy] Today’s Partner Spotlight goes straight to {{recipient}} and the team at {{company}}! Watching you achieve {{milestone}} with {{product}} has inspired our whole roadmap. Appreciate you!',
    directorPrompt: 'Warm spotlight wave at 0s, proud appreciative nod halfway, big thank-you smile at the end',
    defaultCta: 'Read their spotlight story',
    emailSubject: 'Partner Spotlight: How {{company}} is leading the way',
    hashtags: ['#CustomerSpotlight', '#PartnerWin'],
  },
  {
    id: 'rec_speaker_sponsor_thanks',
    title: 'Speaker / Panelist / Sponsor Thank-You',
    categoryId: 'recognition',
    roleId: 'community_host',
    recommendedChannels: ['linkedin_dm', 'email_video', 'social_short'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['speaker', 'sponsor', 'donor', 'conference', 'thank you'],
    script: '[wave, happy] Huge personal thank-you, {{recipient}}, for bringing so much insight and heart to {{occasion}}! Feedback from the audience has been electric — our doors are always open for next time!',
    directorPrompt: 'Grateful energetic wave at 0s, heartfelt bow halfway, warm smiling nod at the end',
    defaultCta: 'See event highlights',
    emailSubject: 'Thank you for making {{occasion}} unforgettable, {{recipient}}!',
    hashtags: ['#SpeakerAppreciation', '#ThankYou'],
  },

  // 12. TEXT MESSAGE (SMS) & DM QUICK CLIPS (5)
  {
    id: 'sms_warm_checkin',
    title: '5-Second Personal Text / SMS Check-In',
    categoryId: 'sms_dm',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'linkedin_dm'],
    aspectRatio: '9:16',
    vibe: 'casual',
    tags: ['sms', 'text message', 'quick', 'hello', 'whatsapp'],
    script: '[wave, happy] Hey {{recipient}}! Quick text wasn’t enough today — just popping on to say hope your week is rolling smoothly. Ping me if you want to catch up soon!',
    directorPrompt: 'Quick genuine selfie wave at 0s, relaxed smile halfway, wink at the end',
    defaultCta: 'Text me back anytime 📱',
    emailSubject: 'Quick 5s video hello from {{sender}}',
    hashtags: ['#QuickHello'],
  },
  {
    id: 'sms_meeting_confirm',
    title: 'Friendly Meeting / Coffee Reminder Clip',
    categoryId: 'sms_dm',
    roleId: 'sales_closer',
    recommendedChannels: ['sms_mms', 'email_video'],
    aspectRatio: '9:16',
    vibe: 'casual',
    tags: ['sms', 'meeting', 'confirmation', 'calendar', 'reminder'],
    script: '[wave, happy] Hey {{recipient}}, {{sender}} here — looking forward to connecting on {{occasion}}! Everything’s locked in on my end, just shout if you want to shift times or topics before we hop on.',
    directorPrompt: 'Friendly nod wave at 0s, relaxed confirming nod at the end',
    defaultCta: 'See you soon! 🗓️',
    emailSubject: 'Quick 5s confirm for {{occasion}}',
    hashtags: ['#LookingForward'],
  },
  {
    id: 'sms_thank_you_coffee',
    title: 'Immediate Post-Meeting Thank-You Text',
    categoryId: 'sms_dm',
    roleId: 'personal_concierge',
    recommendedChannels: ['sms_mms', 'linkedin_dm'],
    aspectRatio: '9:16',
    vibe: 'warm',
    tags: ['thank you', 'sms', 'post meeting', 'networking'],
    script: '[happy] Seriously loved catching up today, {{recipient}}! Super energized by our conversation around {{milestone}} — I’ll send those notes right over. Appreciate your time!',
    directorPrompt: 'Warm genuine smile at 0s, appreciative bow halfway, friendly wave at the end',
    defaultCta: 'Great connecting 🤝',
    emailSubject: 'Great catching up today, {{recipient}}!',
    hashtags: ['#ThankYou'],
  },
  {
    id: 'sms_icebreaker_spot_invite',
    title: 'See You Here / Live Meetup Text Drop',
    categoryId: 'sms_dm',
    roleId: 'community_host',
    recommendedChannels: ['icebreaker', 'sms_mms'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['icebreaker', 'meetup', 'sms', 'spot', 'tonight'],
    script: '[wave, laughing] Yo {{recipient}}, I’m over at {{occasion}} right now and the vibe is awesome! Swing through when you’re close — drop a reply so we don’t miss each other!',
    directorPrompt: 'Upbeat wave at 0s, excited wink at the end',
    defaultCta: 'Meet up here ❄️',
    emailSubject: 'Over at {{occasion}} now!',
    hashtags: ['#Icebreaker', '#LiveNow'],
  },
  {
    id: 'sms_vip_secret_drop',
    title: 'VIP Text Club Early Link Drop',
    categoryId: 'sms_dm',
    roleId: 'influencer',
    recommendedChannels: ['sms_mms', 'paid_ad'],
    aspectRatio: '9:16',
    vibe: 'hype',
    tags: ['sms club', 'vip', 'promo', 'ecommerce', 'offer'],
    script: '[wink, happy] Pssst {{recipient}} — quick VIP text for our close circle before the link goes public: {{offer}} on {{product}} is unlocked for the next 24 hours. {{cta}}!',
    directorPrompt: 'Playful wink at 0s, excited nod halfway, cheerful wave at the end',
    defaultCta: 'Unlock VIP link 🔓',
    emailSubject: 'VIP Text Drop: {{offer}} just unlocked',
    hashtags: ['#VIPText', '#EarlyDrop'],
  },
];

export const DEFAULT_MERGE_VARS: Required<ClipScriptMergeVars> = {
  brand: 'sentAIent',
  product: 'AI Avatar Studio',
  recipient: 'friend',
  sender: 'Maya',
  company: 'your team',
  offer: 'early VIP access',
  cta: 'check out the link below',
  occasion: 'this special celebration',
  milestone: 'an incredible milestone',
};

export function hydrateScriptTemplate(
  templateText: string,
  vars: ClipScriptMergeVars = {}
): string {
  const merged: Record<string, string> = {
    brand: (vars.brand || '').trim() || DEFAULT_MERGE_VARS.brand,
    product: (vars.product || '').trim() || DEFAULT_MERGE_VARS.product,
    recipient: (vars.recipient || '').trim() || DEFAULT_MERGE_VARS.recipient,
    sender: (vars.sender || '').trim() || DEFAULT_MERGE_VARS.sender,
    company: (vars.company || '').trim() || DEFAULT_MERGE_VARS.company,
    offer: (vars.offer || '').trim() || DEFAULT_MERGE_VARS.offer,
    cta: (vars.cta || '').trim() || DEFAULT_MERGE_VARS.cta,
    occasion: (vars.occasion || '').trim() || DEFAULT_MERGE_VARS.occasion,
    milestone: (vars.milestone || '').trim() || DEFAULT_MERGE_VARS.milestone,
  };
  return String(templateText || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => {
    const k = key.toLowerCase();
    return merged[k] || DEFAULT_MERGE_VARS.brand;
  });
}

export function getTalentRoleById(roleId?: string | null): AvatarTalentRole {
  return AVATAR_TALENT_ROLES.find((r) => r.id === roleId) || AVATAR_TALENT_ROLES[0];
}

export function getChannelProfileById(channelId?: string | null): ClipChannelProfile {
  return CLIP_CHANNEL_PROFILES.find((c) => c.id === channelId) || CLIP_CHANNEL_PROFILES[0];
}

export function searchScriptLibrary(filters: {
  query?: string;
  categoryId?: ClipScriptCategoryId | 'all';
  roleId?: AvatarTalentRoleId | 'all';
  channelId?: ClipChannelId | 'all';
} = {}): ClipScriptTemplate[] {
  const q = String(filters.query || '').trim().toLowerCase();
  return CLIP_SCRIPT_LIBRARY.filter((tpl) => {
    if (filters.categoryId && filters.categoryId !== 'all' && tpl.categoryId !== filters.categoryId) {
      return false;
    }
    if (filters.roleId && filters.roleId !== 'all' && tpl.roleId !== filters.roleId) {
      return false;
    }
    if (filters.channelId && filters.channelId !== 'all' && !tpl.recommendedChannels.includes(filters.channelId)) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      tpl.title,
      tpl.categoryId,
      tpl.roleId,
      tpl.script,
      tpl.emailSubject,
      ...tpl.tags,
      ...tpl.recommendedChannels,
    ]
      .join(' ')
      .toLowerCase();
    return q.split(/\s+/).every((token) => haystack.includes(token));
  });
}

export interface ScriptMetricsReport {
  wordCount: number;
  estimatedSec: number;
  pacingLabel: 'Punchy SMS' | 'Ideal Social' | 'Standard Pitch' | 'Long Form';
  hookScore: number;
  hookFeedback: string;
  hasActionTags: boolean;
}

export function estimateScriptMetrics(scriptText: string, speechRate = 1.0): ScriptMetricsReport {
  const raw = String(scriptText || '').trim();
  const hasActionTags = /\[[a-zA-Z0-9_,\s]+\]/.test(raw);
  const clean = raw.replace(/\[[^\]]+\]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const wps = 2.45 * Math.max(0.6, Math.min(1.6, speechRate || 1.0));
  const estimatedSec = words > 0 ? Math.max(1.5, Math.round((words / wps) * 10) / 10) : 0;

  let pacingLabel: ScriptMetricsReport['pacingLabel'] = 'Ideal Social';
  if (estimatedSec < 10) pacingLabel = 'Punchy SMS';
  else if (estimatedSec <= 30) pacingLabel = 'Ideal Social';
  else if (estimatedSec <= 60) pacingLabel = 'Standard Pitch';
  else pacingLabel = 'Long Form';

  const opener = clean.slice(0, 75).toLowerCase();
  let score = 62;
  if (/^(hey|yo|wait|okay|real quick|can we|happy|congrats|big|massive|three|pssst)/.test(opener)) score += 14;
  if (/[?!]/.test(opener)) score += 9;
  if (hasActionTags) score += 8;
  if (words >= 12 && words <= 65) score += 7;
  score = Math.min(99, score);

  const hookFeedback =
    score >= 88
      ? 'Scroll-stopping opener + natural spoken cadence'
      : score >= 75
      ? 'Strong conversational hook — add a question or [wave] beat to spike retention'
      : 'Starts slightly formal — try Make Conversational or an A/B Hook opener';

  return { wordCount: words, estimatedSec, pacingLabel, hookScore: score, hookFeedback, hasActionTags };
}

export interface AbHookVariant {
  id: string;
  angle: string;
  badge: string;
  script: string;
}

export const CLIP_LIBRARY_TONE_PREFS_STORAGE_KEY = 'sentaient_clip_library_tone_prefs_v1';

export interface ClipLibraryTonePreferences {
  globalTone: ClipScriptToneId;
  templateOverrides: Record<string, ClipScriptToneId>;
}

export function loadLibraryTonePreferences(): ClipLibraryTonePreferences {
  const fallback: ClipLibraryTonePreferences = { globalTone: 'original', templateOverrides: {} };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(CLIP_LIBRARY_TONE_PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const overrides: Record<string, ClipScriptToneId> = {};
    if (parsed.templateOverrides && typeof parsed.templateOverrides === 'object') {
      for (const [k, v] of Object.entries(parsed.templateOverrides)) {
        if (typeof v === 'string') overrides[k] = normalizeClipScriptTone(v);
      }
    }
    return {
      globalTone: normalizeClipScriptTone(parsed.globalTone || 'original'),
      templateOverrides: overrides,
    };
  } catch {
    return fallback;
  }
}

export function saveLibraryTonePreferences(prefs: ClipLibraryTonePreferences): ClipLibraryTonePreferences {
  const normalizedOverrides: Record<string, ClipScriptToneId> = {};
  for (const [k, v] of Object.entries(prefs.templateOverrides || {})) {
    normalizedOverrides[k] = normalizeClipScriptTone(v);
  }
  const clean: ClipLibraryTonePreferences = {
    globalTone: normalizeClipScriptTone(prefs.globalTone || 'original'),
    templateOverrides: normalizedOverrides,
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CLIP_LIBRARY_TONE_PREFS_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore storage quota errors
    }
  }
  return clean;
}

export function resolveTemplateEffectiveTone(
  templateId: string,
  prefs: ClipLibraryTonePreferences
): { toneId: ClipScriptToneId; source: 'individual' | 'global' } {
  const override = prefs?.templateOverrides?.[templateId];
  if (override) {
    return { toneId: override, source: 'individual' };
  }
  return { toneId: prefs?.globalTone || 'original', source: 'global' };
}

export interface RenderedTemplateWithTone {
  templateId: string;
  baseScript: string;
  script: string;
  emailSubject: string;
  directorPrompt: string;
  toneId: ClipScriptToneId;
  metrics: ScriptMetricsReport;
}

export function renderTemplateWithTone(
  template: ClipScriptTemplate,
  mergeVars: ClipScriptMergeVars = {},
  toneId: ClipScriptToneId = 'original'
): RenderedTemplateWithTone {
  const baseScript = hydrateScriptTemplate(template.script, mergeVars);
  const rawSubject = hydrateScriptTemplate(template.emailSubject, mergeVars);
  const normalizedTone = normalizeClipScriptTone(toneId);
  const script = normalizedTone === 'original' ? baseScript : applyScriptTone(baseScript, normalizedTone);
  const emailSubject =
    normalizedTone === 'original' ? rawSubject : applyToneToEmailSubject(rawSubject, normalizedTone);
  return {
    templateId: template.id,
    baseScript,
    script,
    emailSubject,
    directorPrompt: template.directorPrompt,
    toneId: normalizedTone,
    metrics: estimateScriptMetrics(script, 1.0),
  };
}

export function applyGlobalToneToAllTemplates(
  templates: ClipScriptTemplate[],
  mergeVars: ClipScriptMergeVars = {},
  globalTone: ClipScriptToneId = 'original',
  templateOverrides: Record<string, ClipScriptToneId> = {}
): Record<string, RenderedTemplateWithTone> {
  const out: Record<string, RenderedTemplateWithTone> = {};
  const normalizedGlobal = normalizeClipScriptTone(globalTone);
  for (const tpl of templates) {
    const effective = templateOverrides[tpl.id] ? normalizeClipScriptTone(templateOverrides[tpl.id]) : normalizedGlobal;
    out[tpl.id] = renderTemplateWithTone(tpl, mergeVars, effective);
  }
  return out;
}

export function generateAbHookVariants(
  baseScript: string,
  roleId?: AvatarTalentRoleId,
  vars: ClipScriptMergeVars = {},
  toneId?: ClipScriptToneId
): AbHookVariant[] {
  const hydrated = hydrateScriptTemplate(baseScript, vars).trim();
  const stripped = hydrated.replace(/^\[[^\]]+\]\s*/, '').trim();
  const sentences = stripped.split(/(?<=[.!?])\s+/).filter(Boolean);
  const bodyTail = sentences.length > 1 ? sentences.slice(1).join(' ') : stripped;
  const brand = (vars.brand || '').trim() || DEFAULT_MERGE_VARS.brand;
  const recipient = (vars.recipient || '').trim() || DEFAULT_MERGE_VARS.recipient;
  const product = (vars.product || '').trim() || DEFAULT_MERGE_VARS.product;

  const isPersonal = roleId === 'personal_concierge' || roleId === 'hr_recruiter';
  const applyToneIfNeeded = (txt: string) =>
    toneId && toneId !== 'original' ? applyScriptTone(txt, normalizeClipScriptTone(toneId)) : txt;

  if (isPersonal) {
    return [
      {
        id: 'hook_warm_personal',
        angle: 'Heartfelt Direct',
        badge: '💛 Personal',
        script: applyToneIfNeeded(`[wave, happy] Hey ${recipient}! Couldn’t resist sending a real video for this — ${bodyTail}`),
      },
      {
        id: 'hook_celebration_energy',
        angle: 'High-Energy Shoutout',
        badge: '🎉 Hype',
        script: applyToneIfNeeded(`[laughing, wave] Wait, stop everything for ten seconds, ${recipient}!! ${bodyTail}`),
      },
      {
        id: 'hook_short_sms',
        angle: '5-Second Text Clip',
        badge: '💬 SMS Short',
        script: applyToneIfNeeded(`[wink, happy] Quick smile straight to your phone, ${recipient} — ${sentences[0] || bodyTail}`),
      },
    ];
  }

  return [
    {
      id: 'hook_pattern_interrupt',
      angle: 'Pattern Interrupt',
      badge: '🔥 Paid Social',
      script: applyToneIfNeeded(`[surprised] Wait — are you still doing ${product} the slow way in 2026? ${bodyTail}`),
    },
    {
      id: 'hook_relatable_ugc',
      angle: 'Relatable UGC Story',
      badge: '📱 Creator UGC',
      script: applyToneIfNeeded(`[wave, happy] Okay ${recipient}, honest quick take from ${brand}: ${bodyTail}`),
    },
    {
      id: 'hook_direct_outcome',
      angle: 'Executive ROI',
      badge: '💼 Direct B2B',
      script: applyToneIfNeeded(`[nod] Real quick, ${recipient} — here’s the bottom-line win with ${product}: ${bodyTail}`),
    },
  ];
}

export interface ChannelExportPackage {
  channelId: ClipChannelId;
  emailSubject: string;
  emailHtml: string;
  blogIframeHtml: string;
  websiteWidgetHtml: string;
  redditTitle: string;
  redditMarkdown: string;
  smsText: string;
  socialCaption: string;
  hashtags: string[];
}

export function buildChannelExportPackage(
  project: Pick<AvatarClipProject, 'title' | 'script' | 'avatarName' | 'senderName' | 'recipientName' | 'durationSec' | 'aspectRatio'> & {
    ctaBannerText?: string;
    brandName?: string;
  },
  shareUrl: string,
  channelId: ClipChannelId = 'social_short'
): ChannelExportPackage {
  const brand = (project.brandName || '').trim() || 'sentAIent';
  const cta = (project.ctaBannerText || '').trim() || 'Watch Interactive 3D Clip';
  const cleanScript = String(project.script || '')
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const recipient = project.recipientName ? `Hi ${project.recipientName},` : 'Hey there,';
  const sender = project.senderName || project.avatarName || 'Maya';
  const emailSubject = `${project.title || 'Quick Video Message'} (Video Note from ${sender})`;
  const safeTitle = (project.title || 'AI Avatar Video').replace(/"/g, '&quot;');
  const escapedShareUrl = shareUrl.replace(/"/g, '&quot;');

  const emailHtml = `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;background:#0f172a;color:#f8fafc;border-radius:16px;padding:20px;border:1px solid #334155;">
  <p style="margin:0 0 8px 0;font-size:14px;color:#cbd5e1;">${recipient}</p>
  <p style="margin:0 0 14px 0;font-size:15px;line-height:1.5;color:#ffffff;">${cleanScript.slice(0, 220)}</p>
  <a href="${escapedShareUrl}" style="display:block;text-decoration:none;background:linear-gradient(135deg,#06b6d4,#6366f1);color:#020617;font-weight:700;text-align:center;padding:14px 18px;border-radius:12px;font-size:14px;">▶ ${cta} (${Math.round(project.durationSec)}s 3D Video)</a>
  <p style="margin:12px 0 0 0;font-size:12px;color:#94a3b8;">Sent by ${sender} via ${brand} AI Avatar Clip Studio</p>
</div>`;

  const blogIframeHtml = `<div style="position:relative;max-width:720px;margin:24px auto;border-radius:16px;overflow:hidden;border:1px solid rgba(148,163,184,0.28);background:#020617;">
  <iframe src="${escapedShareUrl}" title="${safeTitle}" width="100%" height="${project.aspectRatio === '9:16' ? '560' : '420'}" style="border:0;display:block;" allow="autoplay; microphone" loading="lazy"></iframe>
</div>`;

  const websiteWidgetHtml = `<!-- ${brand} Interactive AI Avatar Video Card -->
<script src="https://sentaient.com/maya-widget.js" defer></script>
<a href="${escapedShareUrl}" data-sentaient-clip="true" data-avatar="${(project.avatarName || 'Maya').replace(/"/g, '&quot;')}">${cta}</a>`;

  const redditTitle = `${project.title || 'Interactive 3D AI Avatar Clip'} — built in browser with ${brand}`;
  const redditMarkdown = `**${project.title || 'Quick Video Walkthrough'}**\n\n> "${cleanScript}"\n\nWatch & test the interactive 3D avatar clip here: [${cta}](${shareUrl})\n\nCurious to hear your honest thoughts & feedback!`;

  const smsText = `${recipient} ${cleanScript.slice(0, 110)}${cleanScript.length > 110 ? '…' : ''} Watch here (${Math.round(project.durationSec)}s): ${shareUrl}`;

  const hashtags = ['#AIAvatar', '#VideoMarketing', `#${brand.replace(/[^a-zA-Z0-9]/g, '') || 'sentAIent'}`];
  const socialCaption = `${cleanScript.slice(0, 180)}${cleanScript.length > 180 ? '…' : ''}\n\n${cta}: ${shareUrl}\n${hashtags.join(' ')}`;

  return {
    channelId,
    emailSubject,
    emailHtml,
    blogIframeHtml,
    websiteWidgetHtml,
    redditTitle,
    redditMarkdown,
    smsText,
    socialCaption,
    hashtags,
  };
}

// ==========================================
// AUTOPILOT HANDOFF & CAMPAIGN QUEUE STORE
// ==========================================

export const AUTOPILOT_PENDING_CLIP_STORAGE_KEY = 'sentaient_autopilot_pending_clip_v1';
export const AUTOPILOT_CAMPAIGN_QUEUE_STORAGE_KEY = 'sentaient_autopilot_campaign_queue_v1';

export interface AutopilotPendingClipPayload {
  project: AvatarClipProject;
  roleId?: AvatarTalentRoleId;
  channelId?: ClipChannelId;
  templateId?: string;
  brand?: string;
  campaignTitle?: string;
  stagedAt: string;
}

export interface AutopilotAvatarCampaignItem {
  id: string;
  createdAt: string;
  status: 'draft' | 'scheduled' | 'published';
  title: string;
  brand: string;
  avatarName: string;
  avatarUrl: string;
  roleId: AvatarTalentRoleId;
  channelId: ClipChannelId;
  aspectRatio: ClipAspectRatio;
  script: string;
  emailSubject: string;
  shareUrl: string;
  hasVideoBlob: boolean;
  keywords?: string[];
  terminology?: string[];
  oneLiner?: string;
  synopsis?: string;
  takeaways?: string[];
  directorStyle?: string;
  cameraFraming?: 'face' | 'portrait' | 'full';
  projectSnapshot: AvatarClipProject;
}

export function stageClipForAutopilot(
  payload: Omit<AutopilotPendingClipPayload, 'stagedAt'>
): AutopilotPendingClipPayload {
  const full: AutopilotPendingClipPayload = {
    ...payload,
    stagedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AUTOPILOT_PENDING_CLIP_STORAGE_KEY, JSON.stringify(full));
    } catch {
      // ignore storage quota errors
    }
  }
  return full;
}

export function peekAutopilotPendingClip(): AutopilotPendingClipPayload | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(AUTOPILOT_PENDING_CLIP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.project ? (parsed as AutopilotPendingClipPayload) : null;
  } catch {
    return null;
  }
}

export function consumeAutopilotPendingClip(): AutopilotPendingClipPayload | null {
  const item = peekAutopilotPendingClip();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(AUTOPILOT_PENDING_CLIP_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return item;
}

export function loadAutopilotCampaignQueue(): AutopilotAvatarCampaignItem[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(AUTOPILOT_CAMPAIGN_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueueAutopilotAvatarCampaign(
  entry: Omit<AutopilotAvatarCampaignItem, 'id' | 'createdAt'> & { id?: string; createdAt?: string }
): AutopilotAvatarCampaignItem[] {
  const normalized: AutopilotAvatarCampaignItem = {
    ...entry,
    id: entry.id || `ap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  const current = loadAutopilotCampaignQueue().filter((c) => c.id !== normalized.id);
  const next = [normalized, ...current].slice(0, 30);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AUTOPILOT_CAMPAIGN_QUEUE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function updateAutopilotCampaignStatus(
  id: string,
  status: AutopilotAvatarCampaignItem['status']
): AutopilotAvatarCampaignItem[] {
  const next = loadAutopilotCampaignQueue().map((item) =>
    item.id === id ? { ...item, status } : item
  );
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AUTOPILOT_CAMPAIGN_QUEUE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteAutopilotCampaignItem(id: string): AutopilotAvatarCampaignItem[] {
  const next = loadAutopilotCampaignQueue().filter((c) => c.id !== id);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AUTOPILOT_CAMPAIGN_QUEUE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
