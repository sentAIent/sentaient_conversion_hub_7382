// Unified Stripe Product & Price Fallback Catalog
// Live prices & Stripe Price/PaymentLink IDs are dynamically managed via Matrix -> Stripe Price & Link Studio
// (/api/matrix/stripe/catalog) and executed via server-side Stripe Checkout Sessions (/api/matrix/stripe/checkout).

export const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

export const STRIPE_PRODUCTS = {
  aiReadinessAudit: { name: 'AI Readiness Audit', price: 997, mode: 'payment' },
  aiImplementationStarter: { name: 'AI Implementation — Growth', price: 4997, mode: 'payment' },
  aiImplementationPro: { name: 'AI Implementation — Pro', price: 9997, mode: 'payment' },
  aiImplementationMonthly: { name: 'AI Implementation Retainer', price: 1497, mode: 'subscription', interval: 'month' },
  enterpriseMonthly: { name: 'Enterprise AI Partnership', price: 2997, mode: 'subscription', interval: 'month' },

  stack_real_estate: { name: 'Real Estate & Asset Suite (4 Apps)', price: 185, mode: 'subscription', interval: 'month', credits: 1000 },
  stack_quant_finance: { name: 'Alpha, Quant & Treasury Suite (3 Apps)', price: 149, mode: 'subscription', interval: 'month', credits: 1000 },
  stack_autonomous_founder: { name: 'Autonomous Revenue & Ops Suite (4 Apps)', price: 219, mode: 'subscription', interval: 'month', credits: 1000 },
  stack_enterprise_infra: { name: 'AI CTO & Zero-Trust DevSecOps Suite (4 Apps)', price: 259, mode: 'subscription', interval: 'month', credits: 1000 },
  stack_peak_human: { name: 'Peak Human, Social & Play Suite (4 Apps)', price: 32.99, mode: 'subscription', interval: 'month', credits: 1500 },

  thruster: { name: 'Thruster — 500 Aether Credits', price: 2.99, mode: 'payment', credits: 500 },
  antigravity: { name: 'Antigravity — 1,200 Aether Credits', price: 5.99, mode: 'payment', credits: 1200 },
  warp: { name: 'Warp — 2,800 Aether Credits', price: 12.99, mode: 'payment', credits: 2800 },
  hyperdrive: { name: 'Hyperdrive — 6,500 Aether Credits', price: 29.99, mode: 'payment', credits: 6500 },
  lightspeed: { name: 'Lightspeed — 15,000 Aether Credits', price: 59.99, mode: 'payment', credits: 15000 },
  eventHorizon: { name: 'Event Horizon — 35,000 Aether Credits', price: 119.99, mode: 'payment', credits: 35000 },
  singularity: { name: 'Singularity — 100,000 Aether Credits', price: 299.99, mode: 'payment', credits: 100000 },

  proPilotMonthly: { name: 'Nirvana Pro Pilot Subscription', price: 14.99, mode: 'subscription', interval: 'month', credits: 2000 },
  aiCompanionMonthly: { name: 'AI Desktop Companion Subscription', price: 19.99, mode: 'subscription', interval: 'month' },
  sphinx_pro_tactical: { name: 'SPHINX Pro Tactical', price: 29, mode: 'subscription', interval: 'month' },
  sphinx_sovereign_sentinel: { name: 'SPHINX Sovereign Sentinel', price: 99, mode: 'subscription', interval: 'month' },

  autopilot_starter: { name: 'AutoPilot Starter — 1 Brand Workspace', price: 49, mode: 'subscription', interval: 'month', credits: 1500 },
  autopilot_pro: { name: 'AutoPilot Pro — 5 Brand Workspaces', price: 149, mode: 'subscription', interval: 'month', credits: 5000 },
  autopilot_agency: { name: 'AutoPilot Agency — Unlimited Client Brands', price: 399, mode: 'subscription', interval: 'month', credits: 15000 },
};

const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com';
export const CHECKOUT_SUCCESS_URL = `${origin}/checkout-success`;
export const CHECKOUT_CANCEL_URL = `${origin}/pricing`;
