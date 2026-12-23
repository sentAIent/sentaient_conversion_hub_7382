/**
 * Hard-Block Brand-Content Integrity Gate for SentAIent Autopilot.
 * Prevents cross-brand content contamination (e.g., MindWave neuroscience/dopamine posts
 * leaking into Elevate snowboarding, B2B cold-email SDR spam leaking into Icebreaker social,
 * or ancient Egyptian sacred-geometry posts leaking into PyRAmid business ops).
 */

export const BRAND_INTEGRITY_RULES = {
  elevate: {
    name: 'Elevate',
    canonicalDomain: '3D backcountry snowboarding survival game, Alaskan spines, cliff drops, blizzard whiteout survival & alpine carving physics',
    requiredAny: [
      /\b(snowboard\w*|mountain\w*|alpine|powder|slope\w*|ski\w*|carv\w*|backcountry|avalanche|blizzard|whiteout|cornice|spine\w*|cliff\w*|vertical\s+drop|chairlift|halfpipe|park\s+ride|gopro|action\s+sports?|snow\s+condition\w*|winter\s+sports?|gear\s+track\w*|board\s+is\s+lying)\b/i,
    ],
    forbidden: [
      /\b(dopamine|circadian|neuroscience|binaural|acoustic\s+rhythm\w*|brainwave\w*|cognitive\s+stamina|cognitive\s+bandwidth|cognitive\s+output|flow\s+state\w*\s+in\s+under|meditation|solfeggio|cymatics|parasympathetic)\b/i,
    ],
    suggestedReassignBrand: 'mindwave',
  },
  icebreaker: {
    name: 'Icebreaker',
    canonicalDomain: 'Real-world location-based social discovery and in-person connection',
    requiredAny: [
      /\b(social|real[\s-]world|irl|meet\s+people|conversation\w*|awkward\w*|coffee\s+shop\w*|campus\w*|networking\s+event\w*|location[\s-]based|serendipity|swip\w*|shared\s+space\w*|radar|open\s+to\s+chat\w*|break\w*\s+the\s+ice|friend\w*|communit\w*)\b/i,
    ],
    forbidden: [
      /\b(domain\s+warm[\s-]?up|inbox\s+deliverability|cold\s+lead\w*|cold\s+email\w*|sdr\s+agent\w*|pipeline\s+growth|reply\s+rate\w*|outreach\s+structure|pitch\s+template\w*|prospecting|high[\s-]ticket\s+enterprise\s+contract\w*)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  pyramid: {
    name: 'PyRAmid',
    canonicalDomain: 'Autonomous AI business operations, opportunity discovery & venture execution',
    requiredAny: [
      /\b(business|venture\w*|revenue|enterprise\w*|opportunit\w*|operational|margin\w*|strategic|roadmap|ai\s+ops|execution|corporate|market\s+data|autonomous)\b/i,
    ],
    forbidden: [
      /\b(sacred\s+architecture|golden\s+ratio|harmonic\s+proportion\w*|ancient\s+egypt\w*|pharaoh\w*|giza)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  mindwave: {
    name: 'MindWave',
    canonicalDomain: 'Binaural beats, acoustic brainwave entrainment, calm, focus, sleep & stress relief',
    requiredAny: [
      /\b(binaural|brainwave\w*|audio[\s-]visual\w*|acoust\w*|frequenc\w*|gamma|alpha|theta|delta|meditat\w*|mindful\w*|stress|anxiety|sleep|nervous\s+system|cymatics|solfeggio|dopamine|circadian|focus|calm|parasympathetic|neuroscience|flow\s+state\w*)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|avalanche|fantasy\s+football|dfs\s+lineup|zero[\s-]day\s+exploit|indemnification\s+clause)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  fantasyquant: {
    name: 'Fantasy Quant',
    canonicalDomain: 'Quantitative sports analytics, DFS game theory & fantasy league modeling',
    requiredAny: [
      /\b(fantasy|dfs|lineup\w*|roster\w*|player\w*|sports?|tournament\w*|league\w*|waiver\s+wire|target\s+share|red\s+zone|monte\s+carlo|stacking|projection\w*|ownership\s+leverage|team\s+pace)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|avalanche|indemnification\s+clause|ransomware)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  lightspeed: {
    name: 'LightSpeed',
    canonicalDomain: 'Autonomous cybersecurity, AI CTO cloud runtime defense, latency & uptime',
    requiredAny: [
      /\b(cyber\w*|security|zero[\s-]day|exploit\w*|downtime|uptime|latency|cto|cloud|server\w*|lock[\s-]free|cache\s+locality|throughput|distributed\s+system\w*|runtime|infrastructure|defense)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|fantasy\s+football|dating|coffee\s+shop)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  interstellar: {
    name: 'Interstellar',
    canonicalDomain: '3D browser space simulation, orbital physics, galactic strategy & exploration',
    requiredAny: [
      /\b(space|orbital|galax\w*|galactic|planet\w*|stellar|interstellar|spaceship\w*|fleet\w*|mars|exoplanet\w*|relativistic|gravitational|coloniz\w*|propulsion|star\s*map|cosmic)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|fantasy\s+football|indemnification\s+clause|domain\s+warm[\s-]?up)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  legaleagle: {
    name: 'Legal Eagle',
    canonicalDomain: 'Contract drafting, clause analysis, redlining, legal research & compliance',
    requiredAny: [
      /\b(legal|contract\w*|clause\w*|redlin\w*|compliance|indemnif\w*|case\s+law|due\s+diligence|intellectual\s+property|agreement\w*|counsel|regulatory|m&a)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|fantasy\s+football|spaceship|avalanche)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  sphinx: {
    name: 'Sphinx',
    canonicalDomain: 'Real-time threat intelligence, crisis & disaster alerts, zero-trust & smart perimeter safety',
    requiredAny: [
      /\b(threat\w*|disaster\w*|alert\w*|intrusion\w*|ransomware|zero[\s-]trust|firewall\w*|perimeter|safety|security|crisis|smart\s+home|api\s+key|weather|shield|containment)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|fantasy\s+football|ancient\s+egypt\w*|pharaoh)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  liquid: {
    name: 'Liquid',
    canonicalDomain: 'Financial accounting, tax liability forecasting, liquidity & compliant tokenomics',
    requiredAny: [
      /\b(revenue\w*|expense\w*|tax\w*|accounting|financial|liquidity|crypto\w*|tokenomics|spreadsheet\w*|capital\s+efficiency|market\s+making|cash\s+flow|treasury)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|fantasy\s+football|avalanche|spaceship)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  contangoquant: {
    name: 'Contango Quant',
    canonicalDomain: 'Quantitative finance, futures curves, derivatives, volatility term structures & algorithmic trading',
    requiredAny: [
      /\b(contango|backwardation|futures|derivative\w*|volatility|quant\w*|arbitrage|roll\s+yield\w*|order\s+book|risk\s+parity|algorithmic\s+execution|term\s+structure\w*|mathematical\s+model\w*|market\w*)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|fantasy\s+football|avalanche|dating)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  matrix: {
    name: 'Matrix',
    canonicalDomain: 'Autonomous AI coding agents, engineering workflows, research synthesis & telemetry',
    requiredAny: [
      /\b(coding|software|developer\w*|engineer\w*|agent\w*|debug\w*|telemetry|anomal\w*|research|documentation|orchestrat\w*|architecture|production\s+code|matrix)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|binaural|fantasy\s+football|avalanche|indemnification\s+clause)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  maya: {
    name: 'Maya',
    canonicalDomain: '3D AI avatar, personal/executive AI concierge, multimodal branding, styling & coaching',
    requiredAny: [
      /\b(maya|avatar\w*|assistant|concierge|stylist|wardrobe|brand\w*|creative|campaign\w*|vision\s+model\w*|multimodal|personal\s+growth|coaching|customer\s+support|design\s+system\w*|generative\s+ai|productivity)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|avalanche|fantasy\s+football|zero[\s-]day\s+exploit|sec\s+filing)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  autopilot: {
    name: 'AutoPilot',
    canonicalDomain: 'Autonomous AI marketing, multi-brand syndication, social growth & closed-loop creative calibration',
    requiredAny: [
      /\b(autopilot|marketing|syndicat\w*|social\s+media|brand\w*|organic\s+reach|conversion\w*|content|campaign\w*|telemetry|agentic|automation|founder\s+burnout)\b/i,
    ],
    forbidden: [
      /\b(snowboard\w*|avalanche|binaural|fantasy\s+football|indemnification\s+clause)\b/i,
    ],
    suggestedReassignBrand: null,
  },
  sentaient: {
    name: 'SentAIent',
    canonicalDomain: 'Human-centered AI app ecosystem, local LLMs, autonomous agents & AI innovation',
    requiredAny: [
      /\b(sentaient|ai|llm\w*|agent\w*|ecosystem|automation|telemetry|privacy|enterprise|brand\w*|web\s+app\w*|model\w*|marketing|content)\b/i,
    ],
    forbidden: [],
    suggestedReassignBrand: null,
  },
};

/**
 * Validates that a candidate library item genuinely belongs to its assigned brand.
 * Returns { valid, brandId, reason, matchedForbidden, missingDomainAnchor, suggestedBrand }.
 */
export function validateBrandContentIntegrity({ brandId, title = '', bodyText = '' } = {}) {
  const key = String(brandId || 'sentaient').toLowerCase().replace(/[^a-z0-9]/g, '');
  const rule = BRAND_INTEGRITY_RULES[key];
  if (!rule) {
    return { valid: true, brandId: key, reason: null, suggestedBrand: null };
  }

  const blob = `${String(title || '')}\n${String(bodyText || '')}`;

  for (const re of rule.forbidden || []) {
    const m = blob.match(re);
    if (m) {
      return {
        valid: false,
        brandId: key,
        reason: `Contaminated content for ${rule.name}: matched forbidden cross-brand term "${m[0]}" (expected ${rule.canonicalDomain}).`,
        matchedForbidden: m[0],
        missingDomainAnchor: false,
        suggestedBrand: rule.suggestedReassignBrand || null,
      };
    }
  }

  const reqList = rule.requiredAny || [];
  if (reqList.length > 0) {
    const hasAnchor = reqList.some((re) => re.test(blob));
    if (!hasAnchor) {
      return {
        valid: false,
        brandId: key,
        reason: `Off-brand content for ${rule.name}: missing any domain anchor matching ${rule.canonicalDomain}.`,
        matchedForbidden: null,
        missingDomainAnchor: true,
        suggestedBrand: null,
      };
    }
  }

  return { valid: true, brandId: key, reason: null, suggestedBrand: null };
}
