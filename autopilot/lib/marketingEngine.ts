export interface AdCreativeVariant {
  format: '9:16_reel' | '1:1_carousel' | '16:9_hero';
  headline: string;
  primaryText: string;
  cta: string;
}

export interface AttributionChannelMetric {
  channel: 'meta' | 'tiktok' | 'search' | 'email';
  spendDollars: number;
  attributedRevenueDollars: number;
  conversions: number;
}

export function synthesizeAdCreativeVariants(productName: string, valueProp: string): AdCreativeVariant[] {
  return [
    { format: '9:16_reel', headline: `${productName}: Built for Speed`, primaryText: valueProp, cta: 'Try Free' },
    { format: '1:1_carousel', headline: `Why Teams Switch to ${productName}`, primaryText: valueProp, cta: 'Compare Plans' },
    { format: '16:9_hero', headline: `${productName} Enterprise Studio`, primaryText: valueProp, cta: 'Book Demo' },
  ];
}

export function computeMultiTouchRoasAndBayesianShift(channels: AttributionChannelMetric[]) {
  const totalRevenue = channels.reduce((s, c) => s + c.attributedRevenueDollars, 0);
  const totalSpend = channels.reduce((s, c) => s + c.spendDollars, 0);
  const overallRoas = totalSpend > 0 ? Math.round((totalRevenue / totalSpend) * 100) / 100 : 0;
  const bestChannel = [...channels].sort(
    (a, b) => (b.spendDollars > 0 ? b.attributedRevenueDollars / b.spendDollars : 0) - (a.spendDollars > 0 ? a.attributedRevenueDollars / a.spendDollars : 0)
  )[0];
  return {
    overallRoas,
    bayesianWinnerShiftTarget: bestChannel?.channel || 'search',
  };
}

export function buildLifecycleDripSequence(goal: 'cart_recovery' | 'trial_onboarding') {
  if (goal === 'cart_recovery') {
    return [
      { delayHours: 1, channel: 'email', subject: 'Finish checking out with 1-click checkout' },
      { delayHours: 6, channel: 'sms', subject: 'Your saved cart is still waiting' },
    ];
  }
  return [
    { delayHours: 0, channel: 'email', subject: 'Welcome to SentAIent Autopilot Studio' },
    { delayHours: 48, channel: 'email', subject: 'Launch your first multi-channel creative batch' },
  ];
}

export function scoreCompetitorAdLibraryHook(hookText: string) {
  const words = hookText.trim().split(/\s+/).filter(Boolean).length;
  const hasQuantifier = /\d+%|\$\d+|\d+x/i.test(hookText);
  return {
    wordCount: words,
    hasQuantifier,
    hookScore: Math.min(100, (hasQuantifier ? 55 : 35) + Math.min(45, words * 4)),
  };
}

export interface CampaignKillSwitchCommand {
  campaignId: string;
  action: 'approve_push' | 'pause_kill_switch';
  reason: string;
}
