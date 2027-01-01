import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeDollarSign,
  Calendar,
  CheckCircle2,
  Globe,
  Loader2,
  Rocket,
  ShieldCheck,
  Sparkles,
  Share2,
} from 'lucide-react';
import {
  importBrandDnaFromUrl,
  saveClientWorkspaceRemote,
} from '../../services/autopilotPlannerApi';
import {
  connectTenantStripe,
  upsertPricingSku,
} from '../../services/pricingManagerApi';
import { isInternalSentaientBrand, saveClientPlanLocal } from '../../utils/autopilotAccess';

const DEFAULT_BRAND = {
  id: '',
  name: '',
  websiteUrl: '',
  category: 'SaaS & Digital Product',
  tagline: '',
  accentHex: '#22D3EE',
  logoUrl: '',
  audience: 'Founders, operators, and growth-focused teams',
  voiceRules: 'Clear, direct, concrete benefits. Zero fluff.',
  commentKeyword: 'START',
  featureBenefits: ['', '', ''],
  plainEnglishHooks: ['', '', ''],
};

const DEFAULT_SOCIALS = {
  instagramAccountId: '',
  instagramHandle: '',
  linkedinAuthorUrn: '',
  facebookPageId: '',
};

export default function AutopilotClientOnboardingWizard({ onComplete }) {
  const [step, setStep] = useState(1);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [brandBrief, setBrandBrief] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState(null);
  const [error, setError] = useState(null);

  const [brand, setBrand] = useState(DEFAULT_BRAND);
  const [socials, setSocials] = useState(DEFAULT_SOCIALS);
  const [stripeMode, setStripeMode] = useState('skip'); // 'skip' | 'connect' | 'restricted_key'
  const [stripeValue, setStripeValue] = useState('');
  const [starterSkus, setStarterSkus] = useState([]);
  const [starterSlots, setStarterSlots] = useState([]);
  const [syncSkusToStripe, setSyncSkusToStripe] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [launchResult, setLaunchResult] = useState(null);

  const computedSlug = useMemo(() => {
    const raw = (brand.id || brand.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    return raw;
  }, [brand.id, brand.name]);

  const isReservedBrand = computedSlug ? isInternalSentaientBrand(computedSlug) : false;

  const previewSlots = useMemo(() => {
    if (starterSlots.length > 0) return starterSlots;
    const brandName = brand.name || 'Your Brand';
    const hooks = (brand.plainEnglishHooks || []).filter(Boolean);
    const fallbackHooks = hooks.length > 0
      ? hooks
      : [
          `Why teams switch to ${brandName}`,
          `3 mistakes ${brandName} eliminates`,
          `How ${brandName} saves hours weekly`,
        ];
    const formats = [
      { id: 'editorial_motion_reel', label: '9:16 Seamless Loop Reel', platforms: ['instagram', 'facebook'] },
      { id: 'editorial_carousel', label: '5-Slide Carousel', platforms: ['instagram', 'linkedin'] },
      { id: 'comparison_vs_card', label: 'Old Way vs New Way Card', platforms: ['instagram', 'facebook'] },
      { id: 'editorial_poster', label: 'Editorial Poster', platforms: ['linkedin', 'facebook'] },
    ];
    const out = [];
    const now = new Date();
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d)).toISOString().slice(0, 10);
      for (let s = 0; s < 2; s += 1) {
        const idx = d * 2 + s;
        const f = formats[idx % formats.length];
        out.push({
          slotNumber: idx + 1,
          date,
          timeUtc: s === 0 ? '09:30' : '16:30',
          brandId: computedSlug || 'client-brand',
          brandName,
          formatId: f.id,
          formatLabel: f.label,
          suggestedHook: fallbackHooks[idx % fallbackHooks.length],
          platforms: f.platforms,
          potentialScore: 86 + ((idx * 3) % 11),
          status: 'planned',
        });
      }
    }
    return out;
  }, [starterSlots, brand.name, brand.plainEnglishHooks, computedSlug]);

  const previewSkus = useMemo(() => {
    if (starterSkus.length > 0) return starterSkus;
    const brandName = brand.name || 'Your Brand';
    const slug = computedSlug || 'client-brand';
    return [
      { skuKey: `${slug}_starter`, name: `${brandName} Starter`, price: 49, annualPrice: 490, currency: 'usd', mode: 'subscription', interval: 'month', description: `Essential ${brandName} access for solo operators.` },
      { skuKey: `${slug}_pro`, name: `${brandName} Pro`, price: 149, annualPrice: 1490, currency: 'usd', mode: 'subscription', interval: 'month', description: `Full automation & growth toolkit for teams.` },
      { skuKey: `${slug}_enterprise`, name: `${brandName} Enterprise`, price: 399, annualPrice: 3990, currency: 'usd', mode: 'subscription', interval: 'month', description: `Multi-seat governance & priority support.` },
    ];
  }, [starterSkus, brand.name, computedSlug]);

  const handleScanUrl = async () => {
    setError(null);
    setScanNote(null);
    if (!websiteUrl.trim()) {
      setError('Enter your website URL to auto-import Brand DNA.');
      return;
    }
    setScanning(true);
    try {
      const res = await importBrandDnaFromUrl({ url: websiteUrl.trim(), brandBrief: brandBrief.trim() });
      const dna = res.brandDna;
      setBrand({
        id: dna.id || '',
        name: dna.name || '',
        websiteUrl: dna.websiteUrl || websiteUrl.trim(),
        category: dna.category || 'SaaS & Digital Product',
        tagline: dna.tagline || '',
        accentHex: dna.accentHex || '#22D3EE',
        logoUrl: dna.logoUrl || '',
        audience: dna.audience || '',
        voiceRules: dna.voiceRules || '',
        commentKeyword: dna.commentKeyword || 'START',
        featureBenefits: Array.isArray(dna.featureBenefits) ? [...dna.featureBenefits, '', '', ''].slice(0, 3) : ['', '', ''],
        plainEnglishHooks: Array.isArray(dna.plainEnglishHooks) ? [...dna.plainEnglishHooks, '', '', ''].slice(0, 3) : ['', '', ''],
      });
      setStarterSlots(Array.isArray(dna.starterCalendarSlots) ? dna.starterCalendarSlots : []);
      setStarterSkus(Array.isArray(dna.starterSkus) ? dna.starterSkus : []);
      setScanNote(`Imported Brand DNA via ${dna.source || 'URL scan'} — review & tweak any field below.`);
    } catch (err) {
      setError(err?.message || 'Could not scan that URL. You can fill in your brand details manually below.');
    } finally {
      setScanning(false);
    }
  };

  const handleLaunchWorkspace = async () => {
    setError(null);
    if (!brand.name.trim()) {
      setError('Brand name is required.');
      setStep(1);
      return;
    }
    if (isReservedBrand) {
      setError(`"${computedSlug}" is a reserved SentAIent internal brand slug. Pick a unique slug for your workspace.`);
      setStep(1);
      return;
    }
    const slug = computedSlug || `brand-${Date.now()}`;
    setLaunching(true);
    try {
      const profilePayload = {
        id: slug,
        name: brand.name.trim(),
        clientType: 'client',
        category: brand.category.trim(),
        websiteUrl: brand.websiteUrl.trim() || websiteUrl.trim(),
        tagline: brand.tagline.trim(),
        accentHex: brand.accentHex || '#22D3EE',
        logoUrl: brand.logoUrl.trim(),
        audience: brand.audience.trim(),
        voiceRules: brand.voiceRules.trim(),
        commentKeyword: (brand.commentKeyword || 'START').toUpperCase(),
        featureBenefits: (brand.featureBenefits || []).map((b) => b.trim()).filter(Boolean),
        plainEnglishHooks: (brand.plainEnglishHooks || []).map((h) => h.trim()).filter(Boolean),
        socialAccounts: {
          instagramAccountIds: socials.instagramAccountId.trim() ? [socials.instagramAccountId.trim()] : [],
          handles: socials.instagramHandle.trim() ? [socials.instagramHandle.trim()] : [],
          linkedinAuthorUrns: socials.linkedinAuthorUrn.trim() ? [socials.linkedinAuthorUrn.trim()] : [],
          facebookPageIds: socials.facebookPageId.trim() ? [socials.facebookPageId.trim()] : [],
          alsoPostToDefault: false,
        },
      };

      const planRecord = saveClientPlanLocal({
        id: `onboard_${slug}_${Date.now()}`,
        title: `${brand.name.trim()} • 7-Day Launch Calendar`,
        horizon: 'week',
        daysCount: 7,
        brandId: slug,
        scheduleSlots: previewSlots,
      });

      const notes = [];
      let stripeConnected = false;
      if (stripeMode !== 'skip' && stripeValue.trim()) {
        try {
          await connectTenantStripe(
            stripeMode === 'connect'
              ? { mode: 'connect', stripeAccountId: stripeValue.trim() }
              : { mode: 'restricted_key', restrictedApiKey: stripeValue.trim() }
          );
          stripeConnected = true;
          notes.push('Connected Stripe Revenue Engine.');
        } catch (err) {
          notes.push(`Stripe setup skipped (${err?.message || 'sign in required'}).`);
        }
      }

      if (syncSkusToStripe && previewSkus.length > 0) {
        let syncedCount = 0;
        for (const sku of previewSkus) {
          try {
            await upsertPricingSku(sku);
            syncedCount += 1;
          } catch {
            // User may not be signed in yet or Stripe not connected
          }
        }
        if (syncedCount > 0) notes.push(`Added ${syncedCount} starter pricing tiers.`);
      }

      const remote = await saveClientWorkspaceRemote({
        brands: { [slug]: profilePayload },
        socialAccounts: { [slug]: profilePayload.socialAccounts },
        plans: [planRecord],
        onboardingCompletedAt: new Date().toISOString(),
      });

      setLaunchResult({
        brand: profilePayload,
        plan: planRecord,
        persistedRemote: Boolean(remote?.persisted),
        stripeConnected,
        notes,
      });
      if (typeof onComplete === 'function') {
        onComplete({ brand: profilePayload, plan: planRecord, persistedRemote: Boolean(remote?.persisted) });
      }
    } catch (err) {
      setError(err?.message || 'Failed to launch workspace.');
    } finally {
      setLaunching(false);
    }
  };

  if (launchResult) {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-emerald-950/60 via-slate-900 to-cyan-950/60 border border-emerald-400/50 p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
          <div>
            <div className="text-[11px] font-mono uppercase text-emerald-300 font-bold">Workspace Launched</div>
            <h2 className="text-2xl font-extrabold text-white">{launchResult.brand.name} is ready for autonomous publishing</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-slate-400 font-mono uppercase text-[10px]">Workspace Isolation</div>
            <div className="text-emerald-300 font-bold mt-1">100% Isolated (`{launchResult.brand.id}`)</div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-slate-400 font-mono uppercase text-[10px]">Launch Calendar</div>
            <div className="text-cyan-300 font-bold mt-1">{launchResult.plan.scheduleSlots.length} Multi-Format Slots (7d)</div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-slate-400 font-mono uppercase text-[10px]">Storage Sync</div>
            <div className="text-white font-bold mt-1">{launchResult.persistedRemote ? 'Synced to Cloud' : 'Saved Locally (Sign in to Sync)'}</div>
          </div>
        </div>
        {launchResult.notes.length > 0 && (
          <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside">
            {launchResult.notes.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/35 p-5 sm:p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase font-bold text-cyan-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> 3-Step Self-Serve Client Onboarding
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
            Launch an Autonomous Brand Workspace in 90 Seconds
          </h2>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          {[
            { num: 1, label: 'Brand DNA' },
            { num: 2, label: 'Socials & Stripe' },
            { num: 3, label: 'Launch Plan' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`px-3 py-1.5 rounded-full border transition cursor-pointer ${
                step === s.num
                  ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-extrabold'
                  : step > s.num
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              {s.num}. {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/45 px-4 py-2.5 text-xs text-rose-200 font-semibold">
          {error}
        </div>
      )}
      {scanNote && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-2.5 text-xs text-emerald-200 font-semibold">
          {scanNote}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-cyan-300" /> Auto-Import Brand DNA from Website URL
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://yourcompany.com"
                className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                disabled={scanning}
                onClick={handleScanUrl}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {scanning ? 'Scanning...' : 'Scan URL & Build Brand DNA'}
              </button>
            </div>
            <input
              type="text"
              value={brandBrief}
              onChange={(e) => setBrandBrief(e.target.value)}
              placeholder="Optional 1-line brief (target customer, core offer, pricing)..."
              className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400 font-mono uppercase text-[10px]">Brand Name *</span>
              <input
                type="text"
                value={brand.name}
                onChange={(e) => setBrand((p) => ({ ...p, name: e.target.value }))}
                placeholder="Acme Growth AI"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono uppercase text-[10px]">Workspace Slug</span>
              <input
                type="text"
                value={brand.id}
                onChange={(e) => setBrand((p) => ({ ...p, id: e.target.value }))}
                placeholder={computedSlug || 'acme-growth'}
                className={`w-full rounded-xl bg-slate-950 border px-3 py-2 text-white font-mono ${isReservedBrand ? 'border-rose-400' : 'border-slate-700'}`}
              />
              {isReservedBrand && <span className="text-[10px] text-rose-300">Reserved SentAIent brand name — pick a custom slug.</span>}
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono uppercase text-[10px]">Category</span>
              <input
                type="text"
                value={brand.category}
                onChange={(e) => setBrand((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-slate-400 font-mono uppercase text-[10px]">Accent Color</span>
                <div className="flex items-center gap-2 rounded-xl bg-slate-950 border border-slate-700 px-2 py-1.5">
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(brand.accentHex) ? brand.accentHex : '#22D3EE'}
                    onChange={(e) => setBrand((p) => ({ ...p, accentHex: e.target.value }))}
                    className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-slate-200">{brand.accentHex}</span>
                </div>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 font-mono uppercase text-[10px]">DM Trigger Keyword</span>
                <input
                  type="text"
                  value={brand.commentKeyword}
                  onChange={(e) => setBrand((p) => ({ ...p, commentKeyword: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) }))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-cyan-300 font-mono font-bold"
                />
              </label>
            </div>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-slate-400 font-mono uppercase text-[10px]">Tagline / Core Promise</span>
              <input
                type="text"
                value={brand.tagline}
                onChange={(e) => setBrand((p) => ({ ...p, tagline: e.target.value }))}
                placeholder="One crisp sentence explaining what customers get."
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
              />
            </label>
          </div>
          <div className="space-y-2">
            <div className="text-[10px] font-mono uppercase text-slate-400">3 Value Hooks (Used in Launch Calendar)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => (
                <input
                  key={i}
                  type="text"
                  value={brand.plainEnglishHooks[i] || ''}
                  onChange={(e) =>
                    setBrand((p) => {
                      const next = [...(p.plainEnglishHooks || ['', '', ''])];
                      next[i] = e.target.value;
                      return { ...p, plainEnglishHooks: next };
                    })
                  }
                  placeholder={`Hook ${i + 1}`}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5 text-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-mono text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% Isolated Client Workspace (alsoPostToDefault locked OFF)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-950 border border-slate-800 p-4">
            <div className="sm:col-span-2 text-white font-bold flex items-center gap-2">
              <Share2 className="w-4 h-4 text-cyan-300" /> Social Accounts (Optional — Add Now or Later)
            </div>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono uppercase text-[10px]">Instagram Business Account ID</span>
              <input
                type="text"
                value={socials.instagramAccountId}
                onChange={(e) => setSocials((s) => ({ ...s, instagramAccountId: e.target.value }))}
                placeholder="1784..."
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono uppercase text-[10px]">Instagram Handle</span>
              <input
                type="text"
                value={socials.instagramHandle}
                onChange={(e) => setSocials((s) => ({ ...s, instagramHandle: e.target.value }))}
                placeholder="@yourbrand"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono uppercase text-[10px]">LinkedIn Company Page URN</span>
              <input
                type="text"
                value={socials.linkedinAuthorUrn}
                onChange={(e) => setSocials((s) => ({ ...s, linkedinAuthorUrn: e.target.value }))}
                placeholder="urn:li:organization:12345678"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono uppercase text-[10px]">Facebook Page ID</span>
              <input
                type="text"
                value={socials.facebookPageId}
                onChange={(e) => setSocials((s) => ({ ...s, facebookPageId: e.target.value }))}
                placeholder="100..."
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white font-mono"
              />
            </label>
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
            <div className="text-white font-bold flex items-center gap-2">
              <BadgeDollarSign className="w-4 h-4 text-emerald-300" /> Stripe Revenue &amp; Pricing Engine (Encrypted Vault)
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'skip', label: 'Set up later' },
                { id: 'connect', label: 'Stripe Connect Account (acct_...)' },
                { id: 'restricted_key', label: 'Restricted API Key (rk_live_...)' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { setStripeMode(m.id); setStripeValue(''); }}
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    stripeMode === m.id ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {stripeMode !== 'skip' && (
              <input
                type={stripeMode === 'restricted_key' ? 'password' : 'text'}
                value={stripeValue}
                onChange={(e) => setStripeValue(e.target.value)}
                placeholder={stripeMode === 'connect' ? 'acct_1234567890' : 'rk_live_...'}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white font-mono"
              />
            )}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5 text-xs">
          <div className="space-y-2">
            <div className="font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-300" /> Auto-Generated 7-Day Launch Calendar ({previewSlots.length} Slots)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
              {previewSlots.map((slot) => (
                <div key={slot.slotNumber} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-cyan-300">{slot.date} • {slot.timeUtc} UTC</span>
                    <span className="text-emerald-300">Score {slot.potentialScore}</span>
                  </div>
                  <div className="font-bold text-white truncate">{slot.suggestedHook}</div>
                  <div className="text-[11px] text-slate-400">{slot.formatLabel} • {slot.platforms.join(', ')}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-2">
                <BadgeDollarSign className="w-4 h-4 text-emerald-300" /> Suggested Good / Better / Best Pricing Ladder
              </span>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncSkusToStripe}
                  onChange={(e) => setSyncSkusToStripe(e.target.checked)}
                />
                Seed SKUs into Pricing Studio on launch
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {previewSkus.map((sku) => (
                <div key={sku.skuKey} className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-1">
                  <div className="font-extrabold text-white">{sku.name}</div>
                  <div className="text-lg font-mono font-extrabold text-emerald-300">${sku.price}<span className="text-[11px] text-slate-400">/mo</span></div>
                  <div className="text-[11px] text-slate-400">{sku.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-slate-800 pt-4">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1}
          className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>
        {step < 3 ? (
          <button
            type="button"
            onClick={() => {
              if (step === 1 && !brand.name.trim()) {
                setError('Enter your Brand Name (or scan a URL) to continue.');
                return;
              }
              if (step === 1 && isReservedBrand) {
                setError(`"${computedSlug}" is reserved for SentAIent internal brands.`);
                return;
              }
              setError(null);
              setStep((s) => Math.min(3, s + 1));
            }}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            Continue <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            disabled={launching}
            onClick={handleLaunchWorkspace}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 text-xs font-extrabold flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {launching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
            {launching ? 'Launching Workspace...' : 'Launch My Autonomous Workspace'}
          </button>
        )}
      </div>
    </div>
  );
}
