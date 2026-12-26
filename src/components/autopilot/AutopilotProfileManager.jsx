import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  loadBrandProfileKitsClient,
  saveBrandProfileKitClient,
  syncSocialProfileClient,
} from '../../services/autopilotPlannerApi';
import { useAutopilotAccess } from '../../utils/autopilotAccess';

const PLATFORM_META = [
  { id: 'telegram', label: 'Telegram', apiMode: 'direct_api', maxChars: 255, supports: 'Bio, Title & Logo', editUrl: 'https://web.telegram.org/', note: 'Full official Bot API sync wherever the bot is Admin.' },
  { id: 'bluesky', label: 'Bluesky', apiMode: 'direct_api', maxChars: 256, supports: 'Bio, Display Name & Logo', editUrl: 'https://bsky.app/settings', note: 'Full official AT Protocol sync via app.bsky.actor.profile.' },
  { id: 'facebook', label: 'Facebook Page', apiMode: 'partial_api', maxChars: 101, supports: 'Profile Logo (API) • Bio (Copy Kit)', editUrl: 'https://business.facebook.com/latest/settings/', note: 'Graph API updates Page picture; intro/bio edits happen in Meta Business Suite.' },
  { id: 'youtube', label: 'YouTube', apiMode: 'partial_api', maxChars: 1000, supports: 'Channel Bio (API) • Avatar (Google Account)', editUrl: 'https://studio.youtube.com/channel/editing/profile', note: 'Data API v3 updates channel description & banner; avatar follows Google Account.' },
  { id: 'instagram', label: 'Instagram', apiMode: 'copy_kit', maxChars: 150, supports: 'Read-Only API • 1-Click Kit', editUrl: 'https://www.instagram.com/accounts/edit/', note: 'Meta Graph API does not allow editing IG bio or profile photo programmatically.' },
  { id: 'linkedin', label: 'LinkedIn', apiMode: 'copy_kit', maxChars: 220, supports: 'Read-Only API • 1-Click Kit', editUrl: 'https://www.linkedin.com/in/me/', note: 'Standard OAuth (w_member_social) cannot edit headline, bio, or logo.' },
  { id: 'x', label: 'X (Twitter)', apiMode: 'copy_kit', maxChars: 160, supports: 'Read-Only API • 1-Click Kit', editUrl: 'https://x.com/settings/profile', note: 'Official X API v2 has no bio/avatar write endpoint on standard tiers.' },
  { id: 'tiktok', label: 'TikTok', apiMode: 'copy_kit', maxChars: 80, supports: 'Read-Only API • 1-Click Kit', editUrl: 'https://www.tiktok.com/setting', note: 'TikTok Display/Posting APIs are read-only for bio and avatar.' },
];

const DEFAULT_BRAND_HANDLES = {
  sentaient: ['@sentaient.ai', '@sentaient.sai'],
  interstellar: ['@interstellargame'],
  fantasyquant: ['@mostvaluablequant'],
  autopilot: ['@flyautopilotai'],
  lightspeed: ['@lightspeed_ai', '@lightspeedsecurity'],
  pyramid: ['@pyramid_ops'],
  mindwave: ['@mindwave_frequencies'],
  icebreaker: ['@realicebreaker'],
  legaleagle: ['@legal_eagle_ai'],
  contangoquant: ['@contangoquantai'],
  liquid: ['@liquid_financial'],
  elevate: ['@elevate_snowboarding'],
  maya: ['@maya_the_avatar'],
  matrix: ['@the_matrix_agent'],
  sphinx: ['@sphinx_defense'],
};

function trimToLimit(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max).trimEnd();
  const sp = sliced.lastIndexOf(' ');
  return (sp > max * 0.65 ? sliced.slice(0, sp) : sliced).replace(/[,;:\-\s]+$/, '');
}

function buildDefaultKit(brandProfile) {
  const id = String(brandProfile?.id || 'sentaient').toLowerCase();
  const name = brandProfile?.name || id;
  const category = brandProfile?.category || 'AI Software';
  const webUrl = brandProfile?.webUrl || 'https://sentaient.com';
  const host = webUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const fact = brandProfile?.approvedFacts?.[0] || `${name} — ${category} by SentAIent.`;
  const rawLogo = brandProfile?.assets?.logoAsset || 'public/sentaient_logo_final.png';
  const logoPath = rawLogo.startsWith('/') ? rawLogo : `/${rawLogo.replace(/^public\//, '')}`;
  const bios = {};
  for (const p of PLATFORM_META) {
    if (p.id === 'tiktok') bios[p.id] = trimToLimit(`${name}: ${category}. ${host}`, p.maxChars);
    else if (p.id === 'instagram') bios[p.id] = trimToLimit(`${name} | ${category} — ${fact} ${host}`, p.maxChars);
    else if (p.id === 'youtube') bios[p.id] = `${name} — Official channel by SentAIent.\n\n${fact}\n\n${webUrl}`.slice(0, p.maxChars);
    else bios[p.id] = trimToLimit(`${name} • ${fact} ${host}`, p.maxChars);
  }
  return { brandId: id, displayName: name, category, webUrl, logoPath, bios };
}

export default function AutopilotProfileManager({ brandProfiles = {}, isAdmin: isAdminProp, onCreateMyBrand }) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const isInternalBrand = access.isInternalBrand;
  const brandKeys = useMemo(() => Object.keys(brandProfiles), [brandProfiles]);
  const [selectedId, setSelectedId] = useState(brandKeys[0] || 'sentaient');
  const [savedKits, setSavedKits] = useState({});
  const [apiReadiness, setApiReadiness] = useState({});
  const [draft, setDraft] = useState(() => buildDefaultKit(brandProfiles[brandKeys[0] || 'sentaient']));
  const [saving, setSaving] = useState(false);
  const [syncingPlat, setSyncingPlat] = useState(null);
  const [syncResults, setSyncResults] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    let active = true;
    loadBrandProfileKitsClient().then((res) => {
      if (!active) return;
      setSavedKits(res.kits || {});
      setApiReadiness(res.apiReadiness || {});
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedId && brandKeys[0]) setSelectedId(brandKeys[0]);
  }, [brandKeys, selectedId]);

  useEffect(() => {
    const bp = brandProfiles[selectedId] || { id: selectedId, name: selectedId };
    const base = buildDefaultKit(bp);
    const saved = savedKits[selectedId];
    setDraft(saved ? { ...base, ...saved, bios: { ...base.bios, ...(saved.bios || {}) } } : base);
    setSyncResults({});
  }, [selectedId, brandProfiles, savedKits]);

  const isLocked = !isAdmin && isInternalBrand(brandProfiles[selectedId] || selectedId);
  const handles = useMemo(() => {
    const key = String(selectedId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return DEFAULT_BRAND_HANDLES[key] || [];
  }, [selectedId]);

  const handleSave = async () => {
    if (isLocked) return;
    setSaving(true);
    setStatusMsg(null);
    const res = await saveBrandProfileKitClient(selectedId, draft);
    setSaving(false);
    setSavedKits((prev) => ({ ...prev, [selectedId]: res.kit || draft }));
    setStatusMsg(res.persisted ? `Saved profile kit for ${draft.displayName} to Supabase.` : `Saved profile kit for ${draft.displayName} locally.`);
  };

  const handleSync = async (platforms) => {
    if (isLocked) return;
    setSyncingPlat(platforms.join(','));
    setStatusMsg(null);
    const res = await syncSocialProfileClient({ brandId: selectedId, platforms, kit: draft });
    setSyncingPlat(null);
    const nextMap = { ...syncResults };
    for (const r of res.results || []) nextMap[r.platform] = r;
    setSyncResults(nextMap);
    if (!res.ok && res.error) setStatusMsg(`Sync error: ${res.error}`);
  };

  const handleCopy = async (platId, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(platId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {}
  };

  const handleAutoTailor = () => {
    if (isLocked) return;
    const bp = brandProfiles[selectedId] || { id: selectedId, name: draft.displayName, category: draft.category, webUrl: draft.webUrl };
    setDraft((prev) => ({ ...buildDefaultKit({ ...bp, name: prev.displayName, category: prev.category, webUrl: prev.webUrl }), logoPath: prev.logoPath }));
    setStatusMsg('Auto-tailored bios to exact character limits for all 8 platforms.');
  };

  const directPlatforms = PLATFORM_META.filter((p) => p.apiMode !== 'copy_kit');
  const copyKitPlatforms = PLATFORM_META.filter((p) => p.apiMode === 'copy_kit');

  return (
    <div className="space-y-5">
      {/* Header & Brand Selector */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
              <UserCheck className="w-4 h-4" /> Unified Social Brand Profile Manager
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Official API Sync + 1-Click Bio &amp; Logo Kits (All 8 Platforms)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Sync directly where official APIs allow writes (Telegram, Bluesky, Facebook Logo, YouTube Bio) and export character-perfect Copy Kits where APIs are read-only (Instagram, LinkedIn, X, TikTok).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!isAdmin && isLocked && onCreateMyBrand && (
              <button
                type="button"
                onClick={onCreateMyBrand}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold cursor-pointer hover:bg-emerald-500/30"
              >
                + Create My Brand Kit
              </button>
            )}
            <button
              type="button"
              disabled={isLocked}
              onClick={handleAutoTailor}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:border-cyan-400/50 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Auto-Tailor Bios
            </button>
            <button
              type="button"
              disabled={isLocked || saving}
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer hover:brightness-110 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Profile Kit'}
            </button>
          </div>
        </div>

        {/* Brand Pills */}
        <div className="flex flex-wrap gap-1.5">
          {brandKeys.map((k) => {
            const bp = brandProfiles[k];
            const active = selectedId === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedId(k)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {bp?.name || k}
              </button>
            );
          })}
        </div>

        {isLocked && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" /> Viewing SentAIent&apos;s official profile kit in read-only mode. Admin authentication is required to modify or sync official SentAIent profiles.
          </div>
        )}
        {statusMsg && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {statusMsg}
          </div>
        )}

        {/* Core Identity Fields */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-950/75 border border-slate-800 rounded-xl p-4">
          <div className="md:col-span-2 flex flex-col items-center gap-2">
            <img
              src={draft.logoPath}
              alt={draft.displayName}
              className="w-20 h-20 rounded-2xl object-contain bg-slate-900 border border-slate-700 p-2"
            />
            <a
              href={draft.logoPath}
              download={`${selectedId}-logo.png`}
              className="text-[11px] font-mono text-cyan-300 hover:underline flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> Download Logo
            </a>
          </div>
          <div className="md:col-span-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Display Name</span>
              <input
                type="text"
                disabled={isLocked}
                value={draft.displayName || ''}
                onChange={(e) => setDraft((p) => ({ ...p, displayName: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Category / Tagline</span>
              <input
                type="text"
                disabled={isLocked}
                value={draft.category || ''}
                onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Bio Website URL</span>
              <input
                type="url"
                disabled={isLocked}
                value={draft.webUrl || ''}
                onChange={(e) => setDraft((p) => ({ ...p, webUrl: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-60"
              />
            </label>
            {handles.length > 0 && (
              <div className="sm:col-span-3 flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Mapped IG Handles:</span>
                {handles.map((h) => (
                  <span key={h} className="px-2 py-0.5 rounded-full bg-pink-500/15 border border-pink-400/30 text-pink-200 font-mono text-[11px]">
                    {h}
                  </span>
                ))}
                {selectedId !== 'sentaient' && (
                  <>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px]">+ @sentaient.ai</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px]">+ @sentaient.sai</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Official Direct API Sync Platforms */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-mono uppercase text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Official API Write Support (1-Click Live Sync)
          </div>
          <button
            type="button"
            disabled={isLocked || Boolean(syncingPlat)}
            onClick={() => handleSync(['telegram', 'bluesky', 'facebook', 'youtube'])}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/30 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingPlat ? 'animate-spin' : ''}`} /> Sync All Writable APIs
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {directPlatforms.map((plat) => {
            const val = draft.bios?.[plat.id] || '';
            const ready = apiReadiness[plat.id];
            const res = syncResults[plat.id];
            return (
              <div key={plat.id} className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-white text-sm">{plat.label}</div>
                    <div className="text-[11px] text-emerald-300 font-mono">{plat.supports}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] border ${
                    ready ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}>
                    {ready ? 'API READY' : 'KEYS MISSING'}
                  </span>
                </div>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  maxLength={plat.maxChars}
                  value={val}
                  onChange={(e) => setDraft((p) => ({ ...p, bios: { ...(p.bios || {}), [plat.id]: e.target.value } }))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 p-2.5 text-slate-100 resize-none disabled:opacity-60"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-mono ${val.length > plat.maxChars * 0.92 ? 'text-amber-300' : 'text-slate-400'}`}>
                    {val.length} / {plat.maxChars} chars
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(plat.id, val)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === plat.id ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />} Copy
                    </button>
                    <button
                      type="button"
                      disabled={isLocked || syncingPlat === plat.id}
                      onClick={() => handleSync([plat.id])}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold hover:bg-cyan-500/30 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncingPlat === plat.id ? 'animate-spin' : ''}`} /> Sync API
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">{plat.note}</p>
                {res && (
                  <div className={`rounded-lg px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 ${
                    res.ok ? 'bg-emerald-500/15 text-emerald-200' : 'bg-amber-500/15 text-amber-200'
                  }`}>
                    {res.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                    <span>{res.detail}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Read-Only APIs -> 1-Click Profile Copy Kits */}
      <section className="space-y-3">
        <div className="text-xs font-mono uppercase text-amber-300">
          Read-Only Official APIs (Safe Zero-Ban 1-Click Copy + Logo Kit)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {copyKitPlatforms.map((plat) => {
            const val = draft.bios?.[plat.id] || '';
            return (
              <div key={plat.id} className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-white text-sm">{plat.label}</div>
                    <div className="text-[11px] text-amber-300 font-mono">{plat.supports}</div>
                  </div>
                  <a
                    href={plat.editUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-cyan-200 text-[11px] font-bold flex items-center gap-1 hover:border-cyan-400/50"
                  >
                    Open Edit <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <textarea
                  rows={3}
                  disabled={isLocked}
                  maxLength={plat.maxChars}
                  value={val}
                  onChange={(e) => setDraft((p) => ({ ...p, bios: { ...(p.bios || {}), [plat.id]: e.target.value } }))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 p-2.5 text-slate-100 resize-none disabled:opacity-60"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-mono ${val.length > plat.maxChars * 0.92 ? 'text-amber-300' : 'text-slate-400'}`}>
                    {val.length} / {plat.maxChars} chars
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={draft.logoPath}
                      download={`${selectedId}-${plat.id}-logo.png`}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> Logo
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(plat.id, val)}
                      className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-400/90 to-pink-400/90 text-slate-950 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === plat.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedId === plat.id ? 'Copied!' : 'Copy Bio'}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">{plat.note}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
