/**
 * Maya Worlds Natural Language Personality Architect (Serverless API)
 * Converts plain-English descriptions or refinement tweaks into structured,
 * psychologically calibrated avatar profiles (or complete multi-person Worlds).
 *
 * Security: uses shared _security.js middleware with positional arguments for
 * checkRateLimit(key, max, windowMs) and parseJsonBody(event, maxBytes).
 * Zero secret exposure; gracefully returns { ok: true, fallbackToLocal: true }
 * when GEMINI_API_KEY is not configured so client falls back seamlessly.
 */

const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  sanitizePromptInput,
} = require('./_security');

const VERIFIED_AVATAR_URLS = new Set([
  '/avatars/vrm1-sample.vrm',
  '/avatars/avatar-sample-a.vrm',
  '/avatars/avatar-sample-b.vrm',
  '/avatars/avatar-sample-c.vrm',
  '/avatars/avatar-sample-d.vrm',
  '/avatars/sculpt-bust.glb',
  '/avatars/enterprise/business-male-ceo.glb',
  '/avatars/enterprise/business-female-01.glb',
  '/avatars/enterprise/business-male-01.glb',
  '/avatars/enterprise/business-female-02.glb',
  '/avatars/enterprise/business-male-02.glb',
  '/avatars/enterprise/business-female-03.glb',
  '/avatars/enterprise/business-male-04.glb',
  '/avatars/enterprise/business-female-04.glb',
  '/avatars/everyday/everyday-barista.glb',
  '/avatars/everyday/everyday-founder.glb',
  '/avatars/everyday/everyday-nurse.glb',
  '/avatars/everyday/everyday-architect.glb',
  '/avatars/everyday/everyday-teacher.glb',
  '/avatars/everyday/everyday-designer.glb',
]);

const BANNED_PATTERN = /\b(solana|phantom|nft|web3|metamask|muse|cloveh2o)\b/i;

function getGeminiKey() {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    ''
  );
}

function sanitizeAvatarUrl(url) {
  const clean = String(url || '').trim();
  return VERIFIED_AVATAR_URLS.has(clean) ? clean : undefined;
}

function sanitizePersonPatch(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const cleanStr = (v, max = 320) => {
    const s = sanitizePromptInput(String(v || ''), max).trim();
    return BANNED_PATTERN.test(s) ? '' : s;
  };
  const cleanList = (arr, maxItems = 12, maxLen = 80) =>
    Array.isArray(arr)
      ? arr
          .map((x) => cleanStr(x, maxLen))
          .filter(Boolean)
          .slice(0, maxItems)
      : undefined;
  const clamp = (n) => {
    const v = Number(n);
    return Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : undefined;
  };

  const out = {};
  if (raw.name) out.name = cleanStr(raw.name, 80);
  if (raw.roleTitle) out.roleTitle = cleanStr(raw.roleTitle, 100);
  if (raw.companyName !== undefined) out.companyName = cleanStr(raw.companyName, 100);
  if (raw.department !== undefined) out.department = cleanStr(raw.department, 80);
  if (raw.roleArchetype) out.roleArchetype = cleanStr(raw.roleArchetype, 40);
  const safeAvatar = sanitizeAvatarUrl(raw.avatarUrl);
  if (safeAvatar) out.avatarUrl = safeAvatar;
  if (raw.voiceName) out.voiceName = cleanStr(raw.voiceName, 40);
  if (raw.humanActionPresetId) out.humanActionPresetId = cleanStr(raw.humanActionPresetId, 48);
  if (raw.defaultExpression) out.defaultExpression = cleanStr(raw.defaultExpression, 40);
  if (raw.defaultPose) out.defaultPose = cleanStr(raw.defaultPose, 40);
  if (raw.teachingMethod) out.teachingMethod = cleanStr(raw.teachingMethod, 40);
  if (raw.expertiseLevel) out.expertiseLevel = cleanStr(raw.expertiseLevel, 24);
  if (raw.backstory) out.backstory = cleanStr(raw.backstory, 800);
  if (raw.audienceCalibration) out.audienceCalibration = cleanStr(raw.audienceCalibration, 400);
  if (raw.customSyllabus) out.customSyllabus = cleanStr(raw.customSyllabus, 1000);
  if (raw.greeting) out.greeting = cleanStr(raw.greeting, 320);

  const lists = [
    ['knowledgeDomains', 12],
    ['skills', 14],
    ['mentalModels', 10],
    ['personalityTraits', 12],
    ['signaturePhrases', 8],
    ['avoidances', 8],
  ];
  for (const [k, max] of lists) {
    const val = cleanList(raw[k], max);
    if (val && val.length > 0) out[k] = val;
  }

  if (raw.psychology && typeof raw.psychology === 'object') {
    const p = raw.psychology;
    const psych = {};
    if (p.primaryMode) psych.primaryMode = cleanStr(p.primaryMode, 32);
    if (p.cognitiveStyle) psych.cognitiveStyle = cleanStr(p.cognitiveStyle, 40);
    if (p.conflictStyle) psych.conflictStyle = cleanStr(p.conflictStyle, 40);
    if (p.pacing) psych.pacing = cleanStr(p.pacing, 24);
    if (p.emotionalCalibration) psych.emotionalCalibration = cleanStr(p.emotionalCalibration, 400);
    if (p.styleAlignment) psych.styleAlignment = cleanStr(p.styleAlignment, 400);
    for (const key of ['warmth', 'directness', 'humor', 'energy', 'curiosity', 'formality']) {
      const val = clamp(p[key]);
      if (val !== undefined) psych[key] = val;
    }
    if (Object.keys(psych).length > 0) out.psychology = psych;
  }

  return out;
}

exports.handler = async (event) => {
  const headers = {
    ...getSecurityHeaders(event),
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method not allowed' }) };
  }

  const clientIp = getClientIp(event);
  const rl = checkRateLimit(`maya-worlds-architect:${clientIp}`, 30, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers,
      body: JSON.stringify({ ok: false, error: 'Too many requests. Please slow down.' }),
    };
  }

  const parsed = parseJsonBody(event, 120_000);
  if (!parsed.ok) {
    return {
      statusCode: parsed.statusCode || 400,
      headers,
      body: JSON.stringify({ ok: false, error: parsed.error || 'Invalid JSON body.' }),
    };
  }

  const body = parsed.data || {};
  const mode = ['create', 'refine', 'world_cast'].includes(body.mode) ? body.mode : 'create';
  const description = sanitizePromptInput(String(body.description || ''), 1600).trim();
  if (!description) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: 'A plain-English description is required.' }),
    };
  }

  const apiKey = getGeminiKey();
  if (!apiKey || typeof fetch !== 'function') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, mode, fallbackToLocal: true, reason: 'no_api_key' }),
    };
  }

  const existingSummary =
    mode === 'refine' && body.existingPerson && typeof body.existingPerson === 'object'
      ? JSON.stringify({
          name: body.existingPerson.name,
          roleTitle: body.existingPerson.roleTitle,
          companyName: body.existingPerson.companyName,
          department: body.existingPerson.department,
          knowledgeDomains: body.existingPerson.knowledgeDomains,
          skills: body.existingPerson.skills,
          personalityTraits: body.existingPerson.personalityTraits,
          psychology: body.existingPerson.psychology,
          teachingMethod: body.existingPerson.teachingMethod,
          avoidances: body.existingPerson.avoidances,
        }).slice(0, 2000)
      : '';

  const avatarList = Array.from(VERIFIED_AVATAR_URLS).join(', ');
  const instruction =
    mode === 'world_cast'
      ? `You are a character psychologist designing a cohesive Maya World cast (3-4 distinct human specialists).
Return strict JSON: { "world": { "name": string, "category": "executive_board"|"university_mentors"|"brand_ugc_cast"|"company_team"|"friends_wellness"|"creative_storytellers"|"custom", "emoji": string, "description": string, "settingTone": string }, "people": [PersonObject, ...], "diffSummary": string[] }.`
      : `You are a character psychologist and voice director for Maya Worlds.
${mode === 'refine' ? `REFINE the existing avatar profile ONLY where the user asks, preserving untouched identity/strengths. Existing: ${existingSummary}` : 'CREATE a complete, lifelike human avatar profile from scratch.'}
Return strict JSON: { "person": PersonObject, "diffSummary": string[], "samplePreview": string }.`;

  const schemaHint = `PersonObject fields: name, roleTitle, companyName, department, roleArchetype (ugc_creator|influencer|founder_ceo|company_employee|specific_company_role|professor_educator|executive_coach|friend_confidant|domain_expert|storyteller|sales_advisor|customer_advocate), avatarUrl (ONLY from: ${avatarList}), voiceName, humanActionPresetId (natural_conversational|ugc_handheld_energy|executive_keynote_poise|warm_friend_storyteller|educator_whiteboard|product_show_tell), teachingMethod (socratic|first_principles|story_analogy|step_by_step|case_study|hands_on_drill), expertiseLevel (practitioner|senior|master), knowledgeDomains (array), skills (array), mentalModels (array), personalityTraits (array), signaturePhrases (array), avoidances (array), backstory, audienceCalibration, customSyllabus, greeting, psychology: { primaryMode, cognitiveStyle, conflictStyle, warmth (0-100), directness (0-100), humor (0-100), energy (0-100), curiosity (0-100), formality (0-100), pacing (calm|measured|conversational|lively), emotionalCalibration, styleAlignment }. Never mention crypto, Web3, NFTs, Solana, Muse, or CloveH2O.`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const model = 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${instruction}\n\n${schemaHint}\n\nUser request:\n${description}` }],
          },
        ],
        generationConfig: {
          temperature: 0.45,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ ok: true, mode, fallbackToLocal: true, reason: `upstream_${res.status}` }),
      };
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsedJson = JSON.parse(rawText);

    if (mode === 'world_cast') {
      const people = Array.isArray(parsedJson?.people)
        ? parsedJson.people.map(sanitizePersonPatch).filter(Boolean).slice(0, 5)
        : [];
      if (people.length === 0) {
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true, mode, fallbackToLocal: true }) };
      }
      const w = parsedJson.world || {};
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          ok: true,
          mode,
          source: 'gemini_architect',
          world: {
            name: sanitizePromptInput(String(w.name || 'Custom World'), 100),
            category: sanitizePromptInput(String(w.category || 'custom'), 40),
            emoji: String(w.emoji || '🌍').slice(0, 8),
            description: sanitizePromptInput(String(w.description || description), 400),
            settingTone: sanitizePromptInput(String(w.settingTone || 'Natural conversational space'), 160),
          },
          people,
          diffSummary: Array.isArray(parsedJson.diffSummary)
            ? parsedJson.diffSummary.map((s) => sanitizePromptInput(String(s), 140)).slice(0, 8)
            : [],
        }),
      };
    }

    const personPatch = sanitizePersonPatch(parsedJson?.person);
    if (!personPatch) {
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true, mode, fallbackToLocal: true }) };
    }
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        mode,
        source: 'gemini_architect',
        person: personPatch,
        diffSummary: Array.isArray(parsedJson?.diffSummary)
          ? parsedJson.diffSummary.map((s) => sanitizePromptInput(String(s), 140)).slice(0, 10)
          : [],
        samplePreview: sanitizePromptInput(String(parsedJson?.samplePreview || ''), 400),
      }),
    };
  } catch {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, mode, fallbackToLocal: true, reason: 'architect_error' }),
    };
  } finally {
    clearTimeout(timer);
  }
};
