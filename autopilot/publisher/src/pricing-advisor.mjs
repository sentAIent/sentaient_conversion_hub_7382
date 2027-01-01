/**
 * Autonomous Pricing & Promo Advisor.
 * Evaluates full-funnel conversion signals against active verified offers
 * and proposes safe, opt-in pricing experiments and auto-expiry actions.
 */

export function autoExpireStaleOffers(offers = [], now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const soonCutoffMs = nowMs + 48 * 60 * 60 * 1000;
  const expiredCodes = [];
  const expiringSoonCodes = [];

  const updated = (Array.isArray(offers) ? offers : []).map((offer) => {
    if (!offer || typeof offer !== 'object') return offer;
    const copy = { ...offer };
    if (copy.active === false || !copy.expiresAt) return copy;

    const expMs = new Date(copy.expiresAt).getTime();
    if (!Number.isFinite(expMs)) return copy;

    if (expMs < nowMs) {
      copy.active = false;
      copy.autoExpiredAt = new Date(nowMs).toISOString();
      if (copy.code) expiredCodes.push(String(copy.code).trim());
    } else if (expMs <= soonCutoffMs && copy.code) {
      expiringSoonCodes.push(String(copy.code).trim());
    }
    return copy;
  });

  return {
    offers: updated,
    expiredCodes,
    expiringSoonCodes,
  };
}

export function generatePricingRecommendations({
  evalReport = {},
  funnelAttribution = {},
  offers = [],
  now = new Date(),
} = {}) {
  const nowIso = now instanceof Date ? now.toISOString() : new Date(now).toISOString();
  const { offers: cleanedOffers, expiredCodes, expiringSoonCodes } = autoExpireStaleOffers(offers, now);
  const activeOffers = cleanedOffers.filter((o) => o && o.active !== false && o.code);
  const byBrand = funnelAttribution?.byBrand && typeof funnelAttribution.byBrand === 'object'
    ? funnelAttribution.byBrand
    : {};
  const brandSummary = Array.isArray(evalReport?.brandSummary)
    ? evalReport.brandSummary
    : Array.isArray(evalReport?.brandLeaderboard)
    ? evalReport.brandLeaderboard
    : [];

  const brandIds = new Set([
    ...Object.keys(byBrand),
    ...brandSummary.map((b) => String(b?.brandId || '').toLowerCase()).filter(Boolean),
  ]);

  const recommendations = [];

  if (expiredCodes.length > 0 || expiringSoonCodes.length > 0) {
    recommendations.push({
      id: 'stale_or_expiring_promo_global',
      brandId: 'all',
      type: 'stale_or_expiring_promo',
      severity: expiredCodes.length > 0 ? 'high' : 'medium',
      title:
        expiredCodes.length > 0
          ? `Auto-expire ${expiredCodes.length} stale promo code(s)`
          : `Refresh ${expiringSoonCodes.length} promo code(s) expiring within 48h`,
      rationale: [
        expiredCodes.length > 0 ? `Expired but marked active: ${expiredCodes.join(', ')}.` : null,
        expiringSoonCodes.length > 0 ? `Expiring soon: ${expiringSoonCodes.join(', ')}.` : null,
      ]
        .filter(Boolean)
        .join(' '),
      suggestedAction: 'Review and rotate active offers in /autopilot/planner?tab=pricing.',
    });
  }

  for (const brandId of brandIds) {
    const f = byBrand[brandId] || {};
    const bRow = brandSummary.find((b) => String(b?.brandId || '').toLowerCase() === brandId) || {};
    const pricingInquiries = Number(f.pricingInquiries || 0);
    const dmsSent = Number(f.dmsSent || 0);
    const checkouts = Number(f.checkouts || 0);
    const views = Number(bRow.actualViews || bRow.views || 0);
    const dmToSaleRate = Number(f.dmToSaleRate || 0);

    if (checkouts === 0 && (pricingInquiries >= 3 || (views >= 500 && dmsSent >= 2))) {
      recommendations.push({
        id: `high_intent_zero_checkout_${brandId}`,
        brandId,
        type: 'high_intent_zero_checkout',
        severity: 'high',
        title: `Test a 72h 15% launch promo for ${brandId}`,
        rationale: `${pricingInquiries} pricing inquiries, ${dmsSent} DMs sent, and ${views} views produced 0 checkouts.`,
        suggestedAction: 'Create a time-boxed 15% launch promo or lower-friction Starter tier in Stripe Pricing Manager.',
      });
    }

    if (checkouts >= 2 && dmToSaleRate >= 3) {
      recommendations.push({
        id: `winning_tier_upsell_${brandId}`,
        brandId,
        type: 'winning_tier_upsell',
        severity: 'medium',
        title: `Add Annual (20% off) or Agency upsell tier for ${brandId}`,
        rationale: `${checkouts} checkouts with ${dmToSaleRate}% DM→Sale rate shows validated buyer demand.`,
        suggestedAction: 'Introduce an annual billing discount or higher-quota Agency tier to lift ARPU.',
      });
    }
  }

  const totalInquiries = Number(funnelAttribution?.pricingInquiries || 0) + Number(funnelAttribution?.dmsSent || 0);
  if (totalInquiries > 0 && activeOffers.length === 0) {
    recommendations.push({
      id: 'zero_active_promos_for_focus_brand',
      brandId: 'all',
      type: 'zero_active_promos_for_focus_brand',
      severity: 'medium',
      title: 'Configure an opt-in verified launch offer for DM & pricing replies',
      rationale: `${totalInquiries} active funnel touches occurred with 0 active verified offers in pricing-offers.json.`,
      suggestedAction: 'Add a verified promo code in /autopilot/planner?tab=pricing so Maya can share it accurately.',
    });
  }

  const sevRank = { high: 0, medium: 1, low: 2 };
  recommendations.sort((a, b) => (sevRank[a.severity] ?? 3) - (sevRank[b.severity] ?? 3));

  return {
    generatedAt: nowIso,
    totalRecommendations: recommendations.length,
    expiredOfferCodes: expiredCodes,
    expiringSoonCodes,
    recommendations,
  };
}
