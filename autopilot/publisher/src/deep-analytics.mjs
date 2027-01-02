/**
 * Granular Element-Level & Counterfactual ("Alternatives Considered") Analytics Engine.
 *
 * Works seamlessly on BOTH newly traced posts (with full `contentAnatomy` and
 * `alternativesConsidered` metadata) AND historical ledger entries by deriving
 * headline, title, format, archetype, polarity, hashtag, and QA attributes.
 */

function classifyOpeningType(text) {
  const s = String(text || '').trim();
  if (!s) return 'statement';
  if (/\?$/.test(s)) return 'question';
  if (/^\d|^[$€£]\d|\b\d+[%×x]\b|\b\d{1,3},\d{3}\b/i.test(s)) return 'number_stat';
  if (/^(stop|skip|ditch|quit|never|forget|build|ship|turn|run|review|spot|carve|play|meet|close|see|drop|master|lock|own|survive|outrun|ride|calibrate)\b/i.test(s)) {
    return 'imperative';
  }
  if (/\bvs\.?\b|\binstead of\b|\bwithout\b|\bbeats\b|\bnot\b/i.test(s)) return 'contrast';
  return 'statement';
}

function getBucketWordCount(count) {
  if (count <= 4) return '2-4 words';
  if (count <= 6) return '5-6 words';
  return '7+ words';
}

function getBucketTitleChars(len) {
  if (len <= 32) return '<=32 chars';
  if (len <= 44) return '33-44 chars';
  return '45+ chars';
}

function getBucketSubChars(len) {
  if (len <= 55) return 'concise (<=55)';
  if (len <= 78) return 'medium (56-78)';
  return 'detailed (79+)';
}

function getBucketCaptionChars(len) {
  if (len <= 160) return 'short (<=160)';
  if (len <= 400) return 'medium (161-400)';
  return 'long (401+)';
}

function getBucketHashtagCount(count) {
  if (count <= 0) return '0 tags';
  if (count <= 2) return '1-2 tags';
  if (count <= 4) return '3-4 tags';
  return '5+ tags';
}

function getQaBand(score) {
  const n = Number(score);
  if (!Number.isFinite(n) || n <= 0) return 'unscored';
  if (n >= 95) return '95-100';
  if (n >= 88) return '88-94';
  return '<88';
}

function makeStatAccumulator() {
  return {
    count: 0,
    observedCount: 0,
    views: 0,
    reach: 0,
    engagements: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    engRateSum: 0,
    conversions: 0,
    revenueCents: 0,
  };
}

function addEntryToAcc(map, key, metrics, conv) {
  const k = String(key || 'unknown');
  if (!map[k]) map[k] = makeStatAccumulator();
  const a = map[k];
  a.count += 1;
  if (metrics.observed) {
    a.observedCount += 1;
    a.views += metrics.views;
    a.reach += metrics.reach;
    a.engagements += metrics.engagements;
    a.likes += metrics.likes;
    a.comments += metrics.comments;
    a.shares += metrics.shares;
    a.saves += metrics.saves;
    a.engRateSum += metrics.engagementRate;
  }
  if (conv) {
    a.conversions += conv.count || 0;
    a.revenueCents += conv.revenueCents || 0;
  }
}

function finalizeMap(map) {
  return Object.entries(map)
    .map(([key, a]) => ({
      key,
      count: a.count,
      observedCount: a.observedCount,
      views: a.views,
      reach: a.reach,
      engagements: a.engagements,
      likes: a.likes,
      comments: a.comments,
      shares: a.shares,
      saves: a.saves,
      avgViews: a.observedCount > 0 ? Math.round(a.views / a.observedCount) : 0,
      avgEngRate: a.observedCount > 0 ? Math.round((a.engRateSum / a.observedCount) * 100) / 100 : 0,
      conversions: a.conversions,
      revenueCents: a.revenueCents,
    }))
    .sort((x, y) => y.avgViews - x.avgViews || y.avgEngRate - x.avgEngRate || y.count - x.count);
}

function extractEntryMetrics(entry) {
  const am = entry?.actualMetrics || null;
  if (!am || typeof am !== 'object') {
    return {
      observed: false,
      views: 0,
      reach: 0,
      engagements: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
      engagementRate: 0,
    };
  }
  const views = Number(am.views || am.impressions || 0);
  const reach = Number(am.reach || 0);
  const likes = Number(am.likes || 0);
  const comments = Number(am.comments || 0);
  const shares = Number(am.shares || 0);
  const saves = Number(am.saves || 0);
  const engagements = Number(am.engagements ?? (likes + comments + shares + saves));
  const engagementRate = Number.isFinite(Number(am.engagementRate))
    ? Number(am.engagementRate)
    : views > 0
    ? Math.round((engagements / views) * 10000) / 100
    : 0;
  return {
    observed: true,
    views,
    reach,
    engagements,
    likes,
    comments,
    shares,
    saves,
    engagementRate,
  };
}

function pickTopWinner(rows) {
  const withObs = (rows || []).filter((r) => r.observedCount > 0 && r.views > 0);
  return withObs.length > 0 ? withObs[0] : (rows || [])[0] || null;
}

/**
 * Computes full-funnel attribution across comment replies, DMs, Maya DM replies,
 * founder escalations, and Stripe checkout events.
 */
export function computeFunnelAttribution({ commentEvents = [], conversions = [] } = {}) {
  const safeEvents = Array.isArray(commentEvents) ? commentEvents : [];
  const safeConversions = Array.isArray(conversions) ? conversions : [];

  const makeBucket = () => ({
    commentsReplied: 0,
    dmsSent: 0,
    dmRepliesHandled: 0,
    dmEscalations: 0,
    linkedinReplies: 0,
    pricingInquiries: 0,
    checkouts: 0,
    revenueCents: 0,
  });

  const totals = makeBucket();
  const byBrand = {};
  const ensureBrand = (brandId) => {
    const k = String(brandId || 'sentaient').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'sentaient';
    if (!byBrand[k]) byBrand[k] = makeBucket();
    return byBrand[k];
  };

  for (const ev of safeEvents) {
    if (!ev || ev.dryRun) continue;
    const b = ensureBrand(ev.brandId);
    const stage = String(ev.stage || '').toLowerCase();
    const plat = String(ev.platform || '').toLowerCase();
    const intent = String(ev.intent || '').toLowerCase();

    if (stage === 'dm_reply' || plat === 'instagram_dm') {
      if (ev.replySent) {
        totals.dmRepliesHandled += 1;
        b.dmRepliesHandled += 1;
      }
      if (ev.escalated) {
        totals.dmEscalations += 1;
        b.dmEscalations += 1;
      }
    } else {
      if (ev.replySent) {
        totals.commentsReplied += 1;
        b.commentsReplied += 1;
        if (plat === 'linkedin') {
          totals.linkedinReplies += 1;
          b.linkedinReplies += 1;
        }
      }
      if (ev.dmSent) {
        totals.dmsSent += 1;
        b.dmsSent += 1;
      }
    }

    if (intent === 'pricing_question' || intent === 'pricing_purchase') {
      totals.pricingInquiries += 1;
      b.pricingInquiries += 1;
    }
  }

  for (const c of safeConversions) {
    if (!c) continue;
    const b = ensureBrand(c.brandId || c.utm_campaign || 'sentaient');
    const rev = Number(c.revenueCents ?? c.amount_total ?? 0);
    const safeRev = Number.isFinite(rev) && rev > 0 ? rev : 0;
    totals.checkouts += 1;
    totals.revenueCents += safeRev;
    b.checkouts += 1;
    b.revenueCents += safeRev;
  }

  const pct = (num, den) => (den > 0 ? Math.round((num / den) * 10000) / 100 : 0);
  const attachRates = (bucket) => ({
    ...bucket,
    commentToDmRate: pct(bucket.dmsSent, bucket.commentsReplied),
    dmToReplyRate: pct(bucket.dmRepliesHandled, bucket.dmsSent),
    dmToSaleRate: pct(bucket.checkouts, bucket.dmsSent + bucket.dmRepliesHandled),
    overallConversionRate: pct(bucket.checkouts, bucket.commentsReplied + bucket.dmRepliesHandled),
  });

  const finalizedBrands = {};
  for (const [k, v] of Object.entries(byBrand)) {
    finalizedBrands[k] = attachRates(v);
  }

  const topConvertingBrands = Object.entries(finalizedBrands)
    .map(([brandId, stats]) => ({ brandId, ...stats }))
    .sort((a, b) => b.revenueCents - a.revenueCents || b.checkouts - a.checkouts || b.dmsSent - a.dmsSent);

  return {
    ...attachRates(totals),
    byBrand: finalizedBrands,
    topConvertingBrands,
  };
}

/**
 * Computes comprehensive element-level and counterfactual analytics across all published posts.
 */
export function computeDeepContentAnalytics({ publishedEntries = [], conversions = [], commentEvents = [] } = {}) {
  const live = (publishedEntries || []).filter(
    (e) => !e.dryRun && (e.status === 'published' || e.status === 'partial')
  );

  // Aggregate conversions by runId/brandId when provided
  const convByBrand = {};
  for (const c of conversions || []) {
    const b = String(c?.brandId || c?.utm_campaign || '').toLowerCase();
    if (!b) continue;
    if (!convByBrand[b]) convByBrand[b] = { count: 0, revenueCents: 0 };
    convByBrand[b].count += 1;
    convByBrand[b].revenueCents += Number(c?.revenueCents || c?.amount_total || 0);
  }

  // Title accumulators
  const titleWords = {};
  const titleChars = {};
  const openingTypes = {};
  const hookStyles = {};
  const titleRows = [];

  // Subtitle accumulators
  const subtitleLengths = {};
  const subtitleRows = [];

  // Text copy accumulators
  const captionLengths = {};
  const structureSignals = {};

  // Visuals accumulators
  const postFormats = {};
  const archetypes = {};
  const polarities = {};
  const storyLayouts = {};
  const backgroundSources = {};
  const qaBands = {};
  const reelModes = {};

  // Hashtag accumulators
  const perHashtag = {};
  const hashtagCounts = {};

  // Alternatives / counterfactual accumulators
  let postsWithTraces = 0;
  let totalAlternativesLogged = 0;
  const llmVsDeterministic = {};
  const qaRetryBuckets = {};
  const distillationBuckets = {};
  const decisionAudits = [];

  for (const entry of live) {
    const metrics = extractEntryMetrics(entry);
    const anat = entry?.contentAnatomy || null;
    const alts = entry?.alternativesConsidered || null;
    const brandId = String(entry?.brandId || '').toLowerCase();
    const conv = convByBrand[brandId] || null;

    if (anat || alts) postsWithTraces += 1;

    // 1. Title / Headline
    const selectedHeadline = String(anat?.title?.selected || entry?.coverHeadline || entry?.title || '').trim();
    const rawTitle = String(anat?.title?.rawTitle || entry?.title || '').trim();
    const wordCount = Number(anat?.title?.wordCount) || selectedHeadline.split(/\s+/).filter(Boolean).length;
    const charCount = Number(anat?.title?.charCount) || selectedHeadline.length;
    const openingType = anat?.title?.openingType || classifyOpeningType(selectedHeadline);
    const hookStyle = anat?.title?.hookStyle || entry?.hookStyle || 'pattern_interrupt';

    addEntryToAcc(titleWords, getBucketWordCount(wordCount), metrics, null);
    addEntryToAcc(titleChars, getBucketTitleChars(charCount), metrics, null);
    addEntryToAcc(openingTypes, openingType, metrics, null);
    addEntryToAcc(hookStyles, hookStyle, metrics, null);

    titleRows.push({
      runId: entry.runId,
      brandName: entry.brandName || entry.brandId,
      headline: selectedHeadline,
      rawTitle,
      wordCount,
      charCount,
      openingType,
      hookStyle,
      views: metrics.views,
      engagements: metrics.engagements,
      engagementRate: metrics.engagementRate,
      observed: metrics.observed,
    });

    // 2. Subtitle
    const subtitleText = String(anat?.subtitle?.selected || '').trim();
    if (subtitleText) {
      addEntryToAcc(subtitleLengths, getBucketSubChars(subtitleText.length), metrics, null);
      subtitleRows.push({
        runId: entry.runId,
        brandName: entry.brandName || entry.brandId,
        subtitle: subtitleText,
        charCount: subtitleText.length,
        views: metrics.views,
        engagements: metrics.engagements,
        engagementRate: metrics.engagementRate,
      });
    }

    // 3. Text Copy & Structure Signals
    if (anat?.text) {
      addEntryToAcc(captionLengths, getBucketCaptionChars(Number(anat.text.captionCharCount) || 0), metrics, null);
      addEntryToAcc(structureSignals, anat.text.hasBullets ? 'with_bullets' : 'no_bullets', metrics, null);
      addEntryToAcc(structureSignals, anat.text.hasQuestionCloser ? 'with_question_closer' : 'no_question_closer', metrics, null);
      addEntryToAcc(structureSignals, anat.text.hasSavePrompt ? 'with_save_prompt' : 'no_save_prompt', metrics, null);
      addEntryToAcc(structureSignals, (Number(anat.text.voiceoverWordCount) || 0) > 0 ? 'with_voiceover' : 'no_voiceover', metrics, null);
      if ((anat.text.cmoAutoFixes || []).length > 0) {
        addEntryToAcc(structureSignals, 'cmo_auto_healed', metrics, null);
      }
    }

    // 4. Visuals & Formats
    const fmt = anat?.visuals?.postFormat || entry?.postFormat || 'editorial_poster';
    const arch = anat?.visuals?.archetypeId || entry?.visualArchetype || 'unspecified';
    const pol = anat?.visuals?.colorPolarity || entry?.colorPolarity || 'dark';
    const sLayout = anat?.visuals?.storyLayout || entry?.storyLayout || 'none';
    const bgSrc = anat?.visuals?.backgroundSource || (entry?.backgroundAsset ? 'gallery_backdrop' : 'unspecified');
    const qaBand = getQaBand(anat?.visuals?.qaScore ?? entry?.qaScore);
    const isTrial = Boolean(anat?.visuals?.isTrialReel ?? entry?.isTrialReel);

    addEntryToAcc(postFormats, fmt, metrics, conv);
    addEntryToAcc(archetypes, arch, metrics, null);
    addEntryToAcc(polarities, pol, metrics, null);
    addEntryToAcc(storyLayouts, sLayout, metrics, null);
    addEntryToAcc(backgroundSources, bgSrc, metrics, null);
    addEntryToAcc(qaBands, qaBand, metrics, null);
    if (fmt.includes('reel')) {
      addEntryToAcc(reelModes, isTrial ? 'trial_reel' : 'standard_reel', metrics, null);
    }

    // 5. Hashtags
    const tags = Array.isArray(anat?.hashtags?.selected)
      ? anat.hashtags.selected
      : [];
    addEntryToAcc(hashtagCounts, getBucketHashtagCount(tags.length), metrics, null);
    for (const tag of tags) {
      const normalized = String(tag || '').trim().toLowerCase();
      if (!normalized.startsWith('#')) continue;
      addEntryToAcc(perHashtag, normalized, metrics, null);
    }

    // 6. Alternatives Considered & Counterfactuals
    const src = String(anat?.source || 'historical_untraced');
    const srcBucket = src.includes('gemini') ? 'llm_directed' : src === 'historical_untraced' ? 'historical_baseline' : 'deterministic_fallback';
    addEntryToAcc(llmVsDeterministic, srcBucket, metrics, null);

    const qaRetried = Boolean(anat?.visuals?.qaRetried || (alts?.qaRetries || []).length > 0);
    addEntryToAcc(qaRetryBuckets, qaRetried ? 'qa_retried_or_healed' : 'first_pass_clean', metrics, null);

    const wasDistilled = Boolean(selectedHeadline && rawTitle && selectedHeadline.toLowerCase() !== rawTitle.toLowerCase());
    addEntryToAcc(distillationBuckets, wasDistilled ? 'headline_distilled' : 'raw_title_used', metrics, null);

    const titleAlts = Array.isArray(alts?.titles) ? alts.titles : [];
    const subAlts = Array.isArray(alts?.subtitles) ? alts.subtitles : [];
    const tagAlts = Array.isArray(alts?.hashtags) ? alts.hashtags : [];
    const visAlts = alts?.visuals || null;
    const queueAlts = Array.isArray(alts?.queueRunnerUps) ? alts.queueRunnerUps : [];
    const qaRetries = Array.isArray(alts?.qaRetries) ? alts.qaRetries : [];

    const altCount =
      titleAlts.length +
      subAlts.length +
      tagAlts.length +
      queueAlts.length +
      (visAlts?.candidateFormats?.length || 0) +
      (visAlts?.candidateArchetypes?.length || 0) +
      (alts?.backgroundAlternatives?.length || 0);
    totalAlternativesLogged += altCount;

    let verdict = 'Awaiting initial metrics';
    if (metrics.observed) {
      if (metrics.views >= 100 || metrics.engagementRate >= 8) verdict = 'Outperformer — scale winning pattern';
      else if (metrics.views >= 20 || metrics.engagementRate >= 3) verdict = 'Solid baseline — keep testing hooks';
      else verdict = 'Below average — rotate format/title';
    }

    decisionAudits.push({
      runId: entry.runId,
      brandId: entry.brandId,
      brandName: entry.brandName || entry.brandId,
      publishedAt: entry.publishedAt,
      views: metrics.views,
      engagements: metrics.engagements,
      engagementRate: metrics.engagementRate,
      observed: metrics.observed,
      source: src,
      selected: {
        title: selectedHeadline,
        rawTitle,
        subtitle: subtitleText,
        format: fmt,
        archetype: arch,
        polarity: pol,
        hashtags: tags,
        qaScore: anat?.visuals?.qaScore ?? entry?.qaScore ?? null,
      },
      alternatives: {
        titles: titleAlts,
        subtitles: subAlts,
        hashtags: tagAlts,
        formats: visAlts?.candidateFormats || [],
        archetypes: visAlts?.candidateArchetypes || [],
        backgrounds: alts?.backgroundAlternatives || [],
        queueRunnerUps: queueAlts,
      },
      qaRetries,
      verdict,
    });
  }

  const finalizedTitleWords = finalizeMap(titleWords);
  const finalizedTitleChars = finalizeMap(titleChars);
  const finalizedOpenings = finalizeMap(openingTypes);
  const finalizedHookStyles = finalizeMap(hookStyles);
  const finalizedSubLengths = finalizeMap(subtitleLengths);
  const finalizedCapLengths = finalizeMap(captionLengths);
  const finalizedStructures = finalizeMap(structureSignals);
  const finalizedFormats = finalizeMap(postFormats);
  const finalizedArchetypes = finalizeMap(archetypes);
  const finalizedPolarities = finalizeMap(polarities);
  const finalizedStoryLayouts = finalizeMap(storyLayouts);
  const finalizedBgSources = finalizeMap(backgroundSources);
  const finalizedQaBands = finalizeMap(qaBands);
  const finalizedReelModes = finalizeMap(reelModes);
  const finalizedHashtags = finalizeMap(perHashtag).slice(0, 25);
  const finalizedHashtagCounts = finalizeMap(hashtagCounts);
  const finalizedLlmVsDet = finalizeMap(llmVsDeterministic);
  const finalizedQaRetries = finalizeMap(qaRetryBuckets);
  const finalizedDistill = finalizeMap(distillationBuckets);

  const sortedTitles = [...titleRows].sort((a, b) => b.views - a.views || b.engagements - a.engagements);
  const sortedSubtitles = [...subtitleRows].sort((a, b) => b.views - a.views || b.engagements - a.engagements);

  // Format counterfactuals: for each format, compare its avg views against the overall average
  const observedLive = live.map(extractEntryMetrics).filter((m) => m.observed);
  const overallAvgViews = observedLive.length > 0
    ? Math.round(observedLive.reduce((s, m) => s + m.views, 0) / observedLive.length)
    : 0;
  const formatCounterfactuals = finalizedFormats.map((f) => ({
    format: f.key,
    avgViews: f.avgViews,
    deltaVsOverall: f.observedCount > 0 ? f.avgViews - overallAvgViews : 0,
    avgEngRate: f.avgEngRate,
    count: f.count,
  }));

  // Strategic Insights
  const strategicInsights = [];
  const winFmt = pickTopWinner(finalizedFormats);
  if (winFmt && winFmt.observedCount > 0) {
    strategicInsights.push(`Top format: "${winFmt.key}" averaging ${winFmt.avgViews} views & ${winFmt.avgEngRate}% eng across ${winFmt.observedCount} tracked post(s).`);
  }
  const winArch = pickTopWinner(finalizedArchetypes);
  if (winArch && winArch.observedCount > 0) {
    strategicInsights.push(`Top visual archetype: "${winArch.key}" (${winArch.avgViews} avg views, ${winArch.avgEngRate}% eng).`);
  }
  const winOpening = pickTopWinner(finalizedOpenings);
  if (winOpening && winOpening.observedCount > 0) {
    strategicInsights.push(`Best headline opening style: "${winOpening.key}" (${winOpening.avgViews} avg views).`);
  }
  const winWords = pickTopWinner(finalizedTitleWords);
  if (winWords && winWords.observedCount > 0) {
    strategicInsights.push(`Sweet-spot title length: ${winWords.key} (${winWords.avgViews} avg views, ${winWords.avgEngRate}% eng).`);
  }
  const winPol = pickTopWinner(finalizedPolarities);
  if (winPol && winPol.observedCount > 0) {
    strategicInsights.push(`Leading visual polarity: "${winPol.key}" (${winPol.avgViews} avg views).`);
  }
  const winTag = pickTopWinner(finalizedHashtags);
  if (winTag && winTag.observedCount > 0) {
    strategicInsights.push(`Top performing hashtag: ${winTag.key} (${winTag.avgViews} avg views across ${winTag.count} post(s)).`);
  }
  if (postsWithTraces === 0 && live.length > 0) {
    strategicInsights.push('Full element-level & alternatives-considered tracing is now active — every new publish will populate subtitle, caption structure, hashtag, and counterfactual audits automatically.');
  }

  decisionAudits.sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

  const funnelAttribution = computeFunnelAttribution({ commentEvents, conversions });

  return {
    generatedAt: new Date().toISOString(),
    totalPostsAnalyzed: live.length,
    overallAvgViews,
    funnelAttribution,
    titleAnalysis: {
      wordCountBuckets: finalizedTitleWords,
      charLengthBuckets: finalizedTitleChars,
      openingTypes: finalizedOpenings,
      hookStyles: finalizedHookStyles,
      topTitles: sortedTitles.slice(0, 8),
      underperformingTitles: sortedTitles.filter((t) => t.observed).slice(-5).reverse(),
    },
    subtitleAnalysis: {
      lengthBuckets: finalizedSubLengths,
      topSubtitles: sortedSubtitles.slice(0, 8),
    },
    textCopyAnalysis: {
      captionLengthBuckets: finalizedCapLengths,
      structureSignals: finalizedStructures,
    },
    visualsAnalysis: {
      postFormats: finalizedFormats,
      archetypes: finalizedArchetypes,
      polarities: finalizedPolarities,
      storyLayouts: finalizedStoryLayouts,
      backgroundSources: finalizedBgSources,
      qaScoreBands: finalizedQaBands,
      trialVsStandardReels: finalizedReelModes,
    },
    hashtagAnalysis: {
      perHashtagLeaderboard: finalizedHashtags,
      hashtagCountBuckets: finalizedHashtagCounts,
    },
    alternativesAnalysis: {
      summary: {
        postsWithTraces,
        totalAlternativesLogged,
        llmVsDeterministic: finalizedLlmVsDet,
        qaRetriedVsFirstPass: finalizedQaRetries,
        headlineDistillationLift: finalizedDistill,
        formatCounterfactuals,
      },
      recentDecisionAudits: decisionAudits.slice(0, 12),
    },
    strategicInsights,
  };
}
