import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

/**
 * Automatic Per-Post AI Background Artwork Generator for SentAIent AutoPilot.
 *
 * Uses Gemini native image generation models (`gemini-3.1-flash-image` /
 * `gemini-3.1-flash-lite-image` / `gemini-2.5-flash-image`) to produce fresh,
 * unique, topic-matched, 100% ZERO-TEXT editorial backdrops for every single post
 * while keeping brand logos locked and prominent.
 *
 * Gracefully degrades to rotated brand gallery imagery whenever offline,
 * disabled via config, or if image quota is unavailable.
 */

export const GEMINI_IMAGE_MODELS = [
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image',
  'gemini-3.1-flash-image-preview',
];

const CAMERA_ANGLES = [
  'wide cinematic establishing shot with dramatic depth of field',
  'low-angle hero perspective looking upward into atmospheric light',
  'sleek aerial macro perspective with clean sweeping geometry',
  'intimate editorial three-quarter angle with creamy foreground bokeh',
  'symmetrical architectural framing with generous central breathing room',
  'dynamic diagonal composition leading the eye toward luminous light',
];

const LIGHTING_MOODS = [
  'bright sunlit editorial daylight with crisp natural shadows and vibrant sky tones',
  'golden-hour directional backlighting slicing through soft warm atmospheric mist',
  'clean warm gallery softbox lighting over pale travertine, alabaster, and brushed metal',
  'crisp cool dawn haze transitioning into serene slate-blue mountain light',
  'moody twilight blue-hour lighting with rich obsidian shadows and luminous rim glow',
  'dramatic storm-lit chiaroscuro with soft volumetric light shafts',
];

const COMPOSITION_STYLES = [
  'ultra-clean minimalist editorial photography with calm dark negative space for overlay typography',
  'fine-art cinema key art with rich textures and uncluttered upper/lower composition bands',
  'luxury architectural magazine visual style with tack-sharp micro-detail and smooth shadow falloff',
  'premium commercial campaign photography inspired by Apple, Leica, and Wired cover art',
];

const ZERO_TEXT_GUARDRAIL =
  'STRICTLY ZERO text, ZERO letters, ZERO words, ZERO numbers, ZERO typography, ZERO captions, ZERO charts, ZERO HUD labels, ZERO UI frames, ZERO phone screens, ZERO watermarks, ZERO logos anywhere in the image.';

function hashSeed(input) {
  const s = String(input || '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Builds a topic-aware, visually varied, zero-text image generation prompt
 * unique to this exact brand, post headline, slide index, and run seed.
 */
export function buildVisualArtPrompt({
  brandMeta = {},
  brandDna = {},
  creative = {},
  slideIndex = 0,
  totalVariants = 1,
  seed = '',
} = {}) {
  const brandId = String(brandMeta?.id || brandDna?.id || 'sentaient').toLowerCase();
  const brandName = brandMeta?.name || brandDna?.name || 'SentAIent';
  const category = brandDna?.category || brandMeta?.category || 'Modern AI Web Application';
  const visualDirection =
    brandDna?.visualDirection ||
    'High-craft editorial dark studio photography with rich atmospheric lighting and clean negative space.';

  const headline = String(creative?.coverHeadline || brandName).trim();
  const subheadline = String(creative?.subheadline || '').trim();
  const slideTopic =
    slideIndex > 0 && Array.isArray(creative?.slides) && creative.slides[slideIndex - 1]?.headline
      ? String(creative.slides[slideIndex - 1].headline).trim()
      : '';

  const seedHash = hashSeed(`${brandId}|${headline}|${slideTopic}|${seed}|v${slideIndex}`);
  const angle = CAMERA_ANGLES[seedHash % CAMERA_ANGLES.length];
  const lighting = LIGHTING_MOODS[(seedHash >>> 3) % LIGHTING_MOODS.length];
  const style = COMPOSITION_STYLES[(seedHash >>> 6) % COMPOSITION_STYLES.length];

  const variantHint =
    totalVariants > 1
      ? slideIndex === 0
        ? 'Hero cover visual: iconic focal point with atmospheric depth.'
        : `Companion visual #${slideIndex + 1}: distinctly different vantage point, color rhythm, and scene elements from the cover while matching the same brand world.`
      : 'Standalone hero campaign backdrop.';

  const topicLine = slideTopic
    ? `Post concept: "${headline}" — slide focus: "${slideTopic}".`
    : subheadline
    ? `Post concept: "${headline}" — ${subheadline}`
    : `Post concept: "${headline}".`;

  return [
    `Create a breathtaking background visual for "${brandName}" (${category}).`,
    `Brand visual world: ${visualDirection}`,
    topicLine,
    variantHint,
    `Direction: ${angle}; ${lighting}; ${style}.`,
    'Leave clean, calm, darker atmospheric space in the top and bottom thirds so overlaid white headlines remain effortlessly readable.',
    ZERO_TEXT_GUARDRAIL,
  ].join(' ');
}

function extractInlineImage(responseJson) {
  const candidates = Array.isArray(responseJson?.candidates) ? responseJson.candidates : [];
  for (const cand of candidates) {
    const parts = Array.isArray(cand?.content?.parts) ? cand.content.parts : [];
    for (const part of parts) {
      const inline = part?.inlineData || part?.inline_data;
      if (inline?.data) {
        const mimeType = inline.mimeType || inline.mime_type || 'image/png';
        return { buffer: Buffer.from(inline.data, 'base64'), mimeType };
      }
    }
  }
  return null;
}

async function callGeminiImageModel({ model, prompt, aspectRatio, apiKey, fetchImpl, timeoutMs, includeImageConfig }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('gemini_image_timeout'), timeoutMs);
  try {
    const generationConfig = {
      responseModalities: ['IMAGE'],
      ...(includeImageConfig && aspectRatio ? { imageConfig: { aspectRatio } } : {}),
    };
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
    });
    const text = await res.text().catch(() => '');
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    return { ok: res.ok, status: res.status, data, rawError: res.ok ? null : text.slice(0, 300) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates a single bespoke image buffer via Gemini native image models.
 * Retries once without `imageConfig` if an older model rejects it with HTTP 400.
 */
export async function generateBespokeImageBuffer({
  prompt,
  aspectRatio = '3:4',
  apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY,
  fetchImpl = fetch,
  timeoutMs = 45000,
  models = GEMINI_IMAGE_MODELS,
} = {}) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Missing GEMINI_API_KEY for bespoke image generation.');
  }

  let lastErr = 'No Gemini image model succeeded';
  for (const model of models) {
    try {
      let attempt = await callGeminiImageModel({
        model,
        prompt,
        aspectRatio,
        apiKey: cleanKey,
        fetchImpl,
        timeoutMs,
        includeImageConfig: true,
      });

      if (!attempt.ok && attempt.status === 400 && /imageConfig|image_config|aspectRatio|aspect_ratio|unknown name/i.test(attempt.rawError || '')) {
        attempt = await callGeminiImageModel({
          model,
          prompt,
          aspectRatio,
          apiKey: cleanKey,
          fetchImpl,
          timeoutMs,
          includeImageConfig: false,
        });
      }

      if (!attempt.ok) {
        lastErr = `${model} HTTP ${attempt.status}: ${attempt.rawError || 'unknown error'}`;
        continue;
      }

      const img = extractInlineImage(attempt.data);
      if (img && img.buffer.length >= 2048) {
        return { ...img, model };
      }
      lastErr = `${model} returned empty or non-image response`;
    } catch (err) {
      lastErr = `${model} error: ${err?.message || String(err)}`;
    }
  }

  throw new Error(lastErr);
}

/**
 * Generates unique, topic-matched JPEG backdrops for a single AutoPilot post.
 * Never throws: gracefully returns `{ paths: [], source: 'gallery_rotated' }` if disabled or unavailable.
 */
export async function generatePostVisualArt({
  brandMeta = {},
  brandDna = {},
  creative = {},
  postFormat = 'editorial_poster',
  archetypeId = 'cinematic_action_poster',
  outDir,
  runId = '',
  creativeControls = null,
  brandProfile = null,
  env = process.env,
  fetchImpl = fetch,
  skipGeneration = false,
} = {}) {
  const disabledByGlobal = creativeControls?.autoGenerateBackgrounds === false;
  const disabledByBrand = brandProfile?.assets?.autoGenerateBackgrounds === false;
  const apiKey = String(env?.GEMINI_API_KEY || env?.GOOGLE_AI_API_KEY || '').trim();

  if (skipGeneration || disabledByGlobal || disabledByBrand || !apiKey || !outDir) {
    return {
      paths: [],
      source: 'gallery_rotated',
      modelsUsed: [],
      reason: skipGeneration
        ? 'skip_requested'
        : disabledByGlobal
        ? 'disabled_by_schedule_config'
        : disabledByBrand
        ? 'disabled_by_brand_profile'
        : !apiKey
        ? 'missing_gemini_key'
        : 'missing_out_dir',
    };
  }

  const normalizedFmt = String(postFormat || 'editorial_poster').toLowerCase();
  const isReel = normalizedFmt === 'editorial_motion_reel' || normalizedFmt === 'product_demo_reel';
  const isCarousel = normalizedFmt === 'editorial_carousel';
  const variantCount = isCarousel || isReel ? 2 : 1;
  const aspectRatio = isReel ? '9:16' : '3:4';
  const targetW = 1080;
  const targetH = isReel ? 1920 : 1350;

  fs.mkdirSync(outDir, { recursive: true });
  const paths = [];
  const modelsUsed = [];
  const errors = [];

  for (let i = 0; i < variantCount; i += 1) {
    const prompt = buildVisualArtPrompt({
      brandMeta,
      brandDna,
      creative,
      slideIndex: i,
      totalVariants: variantCount,
      seed: `${runId || Date.now()}:${archetypeId}`,
    });
    try {
      const generated = await generateBespokeImageBuffer({
        prompt,
        aspectRatio,
        apiKey,
        fetchImpl,
      });
      const destPath = path.join(outDir, `bg_art_${i}.jpg`);
      await sharp(generated.buffer)
        .resize(targetW, targetH, { fit: 'cover', position: 'center' })
        .jpeg({ quality: 90, mozjpeg: true })
        .toFile(destPath);
      if (fs.existsSync(destPath) && fs.statSync(destPath).size >= 15000) {
        paths.push(destPath);
        if (!modelsUsed.includes(generated.model)) modelsUsed.push(generated.model);
      }
    } catch (err) {
      errors.push(err?.message || String(err));
    }
  }

  return {
    paths,
    source: paths.length > 0 ? 'ai_bespoke' : 'gallery_rotated',
    modelsUsed,
    ...(errors.length > 0 ? { errors } : {}),
  };
}
