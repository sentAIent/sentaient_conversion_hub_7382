import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Share2,
  Terminal,
  Trash2,
} from 'lucide-react';
import { getAuthHeaders } from '../../utils/authToken';
import { useAutopilotAccess } from '../../utils/autopilotAccess';

const LOCAL_STORAGE_KEY = 'autopilot_brand_accounts_v1';
const CLI_SYNC_CMD = 'npm --prefix autopilot/publisher run meta:accounts -- --sync';

const DEFAULT_CONFIG = {
  version: '1.0.0',
  globalDefaults: {
    facebookPageIds: ['215095011697482'],
    instagramAlwaysPublishIds: ['17841467094169108', '17841466889608731'],
    instagramAlwaysCrosspost: true,
  },
  brands: {},
};

function parseCsvIds(value) {
  const raw = Array.isArray(value) ? value : String(value || '').split(',');
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    const clean = String(item || '').trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

function mergeAccountList(existing = [], incoming = []) {
  const map = new Map();
  for (const acc of existing) {
    if (!acc?.id) continue;
    map.set(String(acc.id), { ...acc, id: String(acc.id) });
  }
  for (const acc of incoming) {
    if (!acc?.id) continue;
    const id = String(acc.id);
    const prev = map.get(id);
    map.set(id, {
      id,
      username: acc.username || prev?.username || null,
      name: acc.name || prev?.name || null,
      source: acc.source || prev?.source || 'discovered',
      verified: Boolean(acc.verified || prev?.verified),
    });
  }
  return [...map.values()].sort((a, b) =>
    String(a.username || a.id).localeCompare(String(b.username || b.id))
  );
}

function buildHandleLookup(discoveryAccounts, brands) {
  const lookup = new Map();
  for (const acc of discoveryAccounts) {
    if (acc?.id && acc?.username) {
      lookup.set(String(acc.id), `@${String(acc.username).replace(/^@/, '')}`);
    }
  }
  for (const entry of Object.values(brands || {})) {
    const ids = Array.isArray(entry?.instagramAccountIds) ? entry.instagramAccountIds : [];
    const handles = Array.isArray(entry?.handles) ? entry.handles : [];
    ids.forEach((rawId, idx) => {
      const id = String(rawId || '').trim();
      if (id && handles[idx] && !lookup.has(id)) {
        lookup.set(id, String(handles[idx]).startsWith('@') ? handles[idx] : `@${handles[idx]}`);
      }
    });
  }
  return lookup;
}

export default function AutopilotAccountsRouting({ isAdmin: isAdminProp, onCreateMyBrand } = {}) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const isInternalBrand = access.isInternalBrand;
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [discovery, setDiscovery] = useState({
    generatedAt: null,
    pages: [],
    instagramAccounts: [],
  });
  const [loading, setLoading] = useState(true);
  const [discovering, setDiscovering] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [newBrandSlug, setNewBrandSlug] = useState('');
  const [showAddBrand, setShowAddBrand] = useState(false);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      let baseConfig = DEFAULT_CONFIG;
      let loadedDiscovery = { generatedAt: null, pages: [], instagramAccounts: [] };

      try {
        const res = await fetch('/data/autopilot-brand-accounts.json', { cache: 'no-store' });
        if (res.ok) {
          const parsed = await res.json();
          if (parsed && typeof parsed === 'object') {
            baseConfig = {
              ...DEFAULT_CONFIG,
              ...parsed,
              globalDefaults: {
                ...DEFAULT_CONFIG.globalDefaults,
                ...(parsed.globalDefaults || {}),
              },
              brands: parsed.brands || {},
            };
          }
        }
      } catch {
        // Non-fatal fallback to defaults
      }

      try {
        const dRes = await fetch('/data/autopilot-meta-discovery.json', { cache: 'no-store' });
        if (dRes.ok) {
          const dParsed = await dRes.json();
          if (dParsed && typeof dParsed === 'object') {
            loadedDiscovery = {
              generatedAt: dParsed.generatedAt || null,
              pages: Array.isArray(dParsed.pages) ? dParsed.pages : [],
              instagramAccounts: Array.isArray(dParsed.instagramAccounts) ? dParsed.instagramAccounts : [],
            };
          }
        }
      } catch {
        // Snapshot may not exist yet
      }

      try {
        const rawLocal = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (rawLocal) {
          const localParsed = JSON.parse(rawLocal);
          if (localParsed && typeof localParsed === 'object' && localParsed.brands) {
            baseConfig = {
              ...baseConfig,
              ...localParsed,
              globalDefaults: {
                ...baseConfig.globalDefaults,
                ...(localParsed.globalDefaults || {}),
              },
              brands: { ...baseConfig.brands, ...localParsed.brands },
            };
          }
        }
      } catch {
        // Ignore invalid localStorage payload
      }

      // Ensure every brand-config IG account also appears as a selectable chip even before live sync
      const fallbackFromBrands = [];
      for (const [brandKey, entry] of Object.entries(baseConfig.brands || {})) {
        const ids = Array.isArray(entry?.instagramAccountIds) ? entry.instagramAccountIds : [];
        const handles = Array.isArray(entry?.handles) ? entry.handles : [];
        ids.forEach((rawId, idx) => {
          const id = String(rawId || '').trim();
          if (!id) return;
          fallbackFromBrands.push({
            id,
            username: handles[idx] ? String(handles[idx]).replace(/^@/, '') : null,
            name: null,
            source: `brand_config:${brandKey}`,
            verified: false,
          });
        });
      }

      if (active) {
        setConfig(baseConfig);
        setDiscovery({
          generatedAt: loadedDiscovery.generatedAt,
          pages: loadedDiscovery.pages,
          instagramAccounts: mergeAccountList(fallbackFromBrands, loadedDiscovery.instagramAccounts),
        });
        setLoading(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const handleLookup = useMemo(
    () => buildHandleLookup(discovery.instagramAccounts, config.brands),
    [discovery.instagramAccounts, config.brands]
  );

  const labelForIg = (id) => handleLookup.get(String(id)) || String(id);

  const copyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setStatus({ type: 'warn', text: 'Clipboard unavailable in this browser context.' });
    }
  };

  const handleDiscoverMeta = async () => {
    if (!isAdmin) return;
    setDiscovering(true);
    setStatus(null);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/autopilot-planner', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'discover_meta_accounts' }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setStatus({
          type: 'error',
          text: data?.error || `Meta discovery endpoint returned HTTP ${res.status}.`,
        });
        return;
      }
      if (data.live) {
        setDiscovery((prev) => ({
          generatedAt: data.generatedAt || new Date().toISOString(),
          pages: Array.isArray(data.pages) && data.pages.length > 0 ? data.pages : prev.pages,
          instagramAccounts: mergeAccountList(prev.instagramAccounts, data.instagramAccounts || []),
        }));
        setStatus({
          type: 'ok',
          text: `Live Meta discovery synced ${(data.pages || []).length} Page(s) and ${(data.instagramAccounts || []).length} Instagram account(s).${data.warnings?.length ? ` Note: ${data.warnings[0]}` : ''}`,
        });
      } else {
        setStatus({
          type: 'warn',
          text: data.hint || `Live Meta token not configured on server. Run \`${CLI_SYNC_CMD}\` locally to refresh.`,
        });
      }
    } catch (err) {
      setStatus({
        type: 'warn',
        text: `Could not reach live Meta discovery (${err.message}). Showing local snapshot — run \`${CLI_SYNC_CMD}\` locally to refresh.`,
      });
    } finally {
      setDiscovering(false);
    }
  };

  const handleSaveRouting = async () => {
    setSaving(true);
    setStatus(null);
    const enrichedBrands = {};
    for (const [slug, entry] of Object.entries(config.brands || {})) {
      const igIds = parseCsvIds(entry.instagramAccountIds);
      enrichedBrands[slug] = {
        ...entry,
        instagramAccountIds: igIds,
        handles: igIds.map((id) => labelForIg(id)),
      };
    }
    const payload = {
      ...config,
      updatedAt: new Date().toISOString(),
      globalDefaults: {
        facebookPageIds: parseCsvIds(config.globalDefaults?.facebookPageIds),
        instagramAlwaysPublishIds: parseCsvIds(config.globalDefaults?.instagramAlwaysPublishIds),
        instagramAlwaysCrosspost: config.globalDefaults?.instagramAlwaysCrosspost !== false,
      },
      brands: enrichedBrands,
    };

    try {
      if (isAdmin) {
        window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
      } else {
        const clientOnlyBrands = {};
        for (const [slug, entry] of Object.entries(enrichedBrands)) {
          if (!isInternalBrand(slug)) {
            clientOnlyBrands[slug] = { ...entry, alsoPostToDefault: false };
          }
        }
        window.localStorage.setItem(
          LOCAL_STORAGE_KEY,
          JSON.stringify({ version: payload.version, updatedAt: payload.updatedAt, brands: clientOnlyBrands })
        );
      }
    } catch {
      // Non-fatal
    }

    if (!isAdmin) {
      setConfig(payload);
      setSaving(false);
      setStatus({
        type: 'ok',
        text: 'Saved your custom brand routing locally in this browser. SentAIent production routing remains Admin-only.',
      });
      return;
    }

    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/autopilot-planner', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'save_brand_accounts', config: payload }),
      });
      const data = await res.json().catch(() => null);
      setConfig(payload);
      if (res.ok && data?.ok && data.persisted) {
        setStatus({
          type: 'ok',
          text: 'Saved routing to browser & Supabase Storage (autopilot-secrets/brand-accounts.json).',
        });
      } else if (res.ok && data?.ok) {
        setStatus({
          type: 'warn',
          text: `Saved locally in this browser. Server storage skipped${data?.warning ? ` (${data.warning})` : ' — copy JSON secret below for GitHub Actions'}.`,
        });
      } else {
        setStatus({
          type: 'warn',
          text: `Saved locally in this browser (API returned HTTP ${res.status}). Copy JSON secret below for GitHub Actions.`,
        });
      }
    } catch {
      setConfig(payload);
      setStatus({
        type: 'warn',
        text: 'Saved locally in this browser. Copy JSON secret below to update GitHub Actions.',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleGlobalIg = (id) => {
    setConfig((prev) => {
      const cur = parseCsvIds(prev.globalDefaults?.instagramAlwaysPublishIds);
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return {
        ...prev,
        globalDefaults: { ...prev.globalDefaults, instagramAlwaysPublishIds: next },
      };
    });
  };

  const toggleGlobalFb = (id) => {
    setConfig((prev) => {
      const cur = parseCsvIds(prev.globalDefaults?.facebookPageIds);
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return {
        ...prev,
        globalDefaults: { ...prev.globalDefaults, facebookPageIds: next },
      };
    });
  };

  const updateBrand = (slug, patch) => {
    setConfig((prev) => ({
      ...prev,
      brands: {
        ...prev.brands,
        [slug]: {
          ...(prev.brands?.[slug] || {}),
          ...patch,
        },
      },
    }));
  };

  const toggleBrandIg = (slug, id) => {
    const entry = config.brands?.[slug] || {};
    const cur = parseCsvIds(entry.instagramAccountIds);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    updateBrand(slug, {
      instagramAccountIds: next,
      handles: next.map((igId) => labelForIg(igId)),
    });
  };

  const handleAddBrand = (e) => {
    e.preventDefault();
    const slug = newBrandSlug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!slug) return;
    if (!isAdmin && isInternalBrand(slug)) {
      setStatus({
        type: 'error',
        text: `"${slug}" is reserved for SentAIent internal brands. Enter your own client brand slug.`,
      });
      return;
    }
    if (!config.brands?.[slug]) {
      updateBrand(slug, {
        instagramAccountIds: [],
        handles: [],
        facebookPageIds: [],
        linkedinAuthorUrn: '',
        telegramChatIds: [],
        alsoPostToDefault: isAdmin,
      });
    }
    setNewBrandSlug('');
    setShowAddBrand(false);
    setStatus({
      type: 'ok',
      text: isAdmin
        ? `Added brand "${slug}" — select IG accounts and click Save Routing.`
        : `Added your client brand "${slug}" — configure your own routing IDs and click Save My Brand Routing.`,
    });
  };

  const handleRemoveBrand = (slug) => {
    if (!isAdmin && isInternalBrand(slug)) return;
    setConfig((prev) => {
      const nextBrands = { ...prev.brands };
      delete nextBrands[slug];
      return { ...prev, brands: nextBrands };
    });
  };

  const buildSecretJson = () => {
    const out = {};
    for (const [slug, entry] of Object.entries(config.brands || {})) {
      const igIds = parseCsvIds(entry.instagramAccountIds);
      const fbIds = parseCsvIds(entry.facebookPageIds);
      const tgIds = parseCsvIds(entry.telegramChatIds);
      out[slug] = {
        ...(igIds.length > 0 ? { instagramAccountIds: igIds } : {}),
        ...(fbIds.length > 0 ? { facebookPageIds: fbIds } : {}),
        ...(entry.linkedinAuthorUrn ? { linkedinAuthorUrn: String(entry.linkedinAuthorUrn).trim() } : {}),
        ...(tgIds.length > 0 ? { telegramChatIds: tgIds } : {}),
        ...(typeof entry.alsoPostToDefault === 'boolean' ? { alsoPostToDefault: entry.alsoPostToDefault } : {}),
      };
    }
    return `AUTOPILOT_BRAND_ACCOUNTS_JSON='${JSON.stringify(out)}'`;
  };

  const computeEffectiveIgIds = (entry) => {
    const brandIds = parseCsvIds(entry?.instagramAccountIds);
    const globalIds = parseCsvIds(config.globalDefaults?.instagramAlwaysPublishIds);
    const explicitlyOff = entry?.alsoPostToDefault === false;
    const includeGlobal =
      !explicitlyOff &&
      (config.globalDefaults?.instagramAlwaysCrosspost !== false || entry?.alsoPostToDefault === true);
    return parseCsvIds([...(includeGlobal ? globalIds : []), ...brandIds]);
  };

  const brandSlugs = Object.keys(config.brands || {});
  const globalIgIds = parseCsvIds(config.globalDefaults?.instagramAlwaysPublishIds);
  const globalFbIds = parseCsvIds(config.globalDefaults?.facebookPageIds);

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-10 flex items-center justify-center gap-3 text-sm text-cyan-200">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Meta discovery snapshot &amp; brand account routing...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <section className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300">
              <Share2 className="w-4 h-4" /> Meta Discovery &amp; Multi-Account Brand Routing
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              Accounts &amp; Cross-Post Routing
            </h2>
            <p className="text-xs text-slate-300">
              {discovery.pages.length} Facebook Page(s) · {discovery.instagramAccounts.length} Instagram Business account(s) · {brandSlugs.length} routed brand(s)
              {discovery.generatedAt && (
                <span className="ml-2 font-mono text-emerald-300">
                  · Synced {new Date(discovery.generatedAt).toLocaleString()}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDiscoverMeta}
              disabled={!isAdmin || discovering}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-950 border border-cyan-500/50 text-cyan-200 hover:bg-cyan-500/10 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {!isAdmin ? <Lock className="w-3.5 h-3.5" /> : discovering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              {isAdmin ? 'Discover Meta Accounts' : 'Discover Meta (Admin Only)'}
            </button>

            <button
              type="button"
              onClick={handleSaveRouting}
              disabled={saving}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 hover:brightness-110 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {isAdmin ? 'Save Routing' : 'Save My Brand Routing (Local)'}
            </button>

            <button
              type="button"
              disabled={!isAdmin}
              onClick={() => copyText('secret', buildSecretJson())}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-950 border border-slate-700 text-slate-200 hover:border-emerald-400/50 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {!isAdmin ? <Lock className="w-3.5 h-3.5" /> : copiedKey === 'secret' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              {!isAdmin ? 'Secret (Admin Only)' : copiedKey === 'secret' ? 'Copied Secret' : 'Copy JSON Secret'}
            </button>
          </div>
        </div>

        {!isAdmin && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              SentAIent&apos;s production account IDs and global routing are protected (Admin Only). You can add &amp; configure routing for your own custom client brand(s) below.
            </span>
            {onCreateMyBrand && (
              <button
                type="button"
                onClick={onCreateMyBrand}
                className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-100 font-bold cursor-pointer"
              >
                + Create My Brand
              </button>
            )}
          </div>
        )}

        {/* Copyable CLI sync command */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-slate-950/90 border border-slate-800 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-300 overflow-x-auto">
            <Terminal className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <code className="whitespace-nowrap">{CLI_SYNC_CMD}</code>
          </div>
          <button
            type="button"
            onClick={() => copyText('cli', CLI_SYNC_CMD)}
            className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 border border-slate-700 text-cyan-200 hover:border-cyan-400 flex items-center gap-1 cursor-pointer"
          >
            {copiedKey === 'cli' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
            {copiedKey === 'cli' ? 'Copied' : 'Copy CLI'}
          </button>
        </div>

        {status && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
              status.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                : status.type === 'error'
                ? 'bg-rose-500/10 border-rose-400/40 text-rose-200'
                : 'bg-amber-500/10 border-amber-400/40 text-amber-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{status.text}</span>
          </div>
        )}
      </section>

      {/* Global Always-Publish Defaults Panel */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-emerald-300">
              <Globe className="w-3.5 h-3.5" /> Global Always-Publish Defaults
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Every brand&apos;s Instagram post automatically cross-posts to these hub accounts unless disabled per brand.
            </p>
          </div>
          <label className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 select-none ${isAdmin ? 'cursor-pointer' : 'opacity-55 cursor-not-allowed'}`}>
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={config.globalDefaults?.instagramAlwaysCrosspost !== false}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  globalDefaults: {
                    ...prev.globalDefaults,
                    instagramAlwaysCrosspost: e.target.checked,
                  },
                }))
              }
              className="w-4 h-4 accent-emerald-400"
            />
            <span className="text-xs font-bold text-slate-200">instagramAlwaysCrosspost</span>
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5">
            <label className="block text-[11px] font-mono uppercase text-slate-300">
              Global Facebook Page IDs
            </label>
            <input
              type="text"
              disabled={!isAdmin}
              value={isAdmin ? globalFbIds.join(', ') : '•••• (Admin Only)'}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  globalDefaults: {
                    ...prev.globalDefaults,
                    facebookPageIds: parseCsvIds(e.target.value),
                  },
                }))
              }
              placeholder="215095011697482"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
            />
            {isAdmin && discovery.pages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {discovery.pages.map((p) => {
                  const selected = globalFbIds.includes(String(p.id));
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleGlobalFb(String(p.id))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition cursor-pointer ${
                        selected
                          ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {p.name} ({p.id})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase text-slate-300">
                Global Always-Publish Instagram Accounts
              </span>
              <span className="text-[11px] font-mono text-emerald-300">{globalIgIds.length} active</span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {discovery.instagramAccounts.map((acc) => {
                const active = globalIgIds.includes(acc.id);
                const label = isAdmin ? (acc.username ? `@${acc.username}` : acc.id) : (acc.username ? `@${acc.username}` : '••••');
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => toggleGlobalIg(acc.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Per-Brand Multi-Account Routing Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-white">
              Per-Brand Multi-Account Routing ({brandSlugs.length})
            </h3>
            <p className="text-xs text-slate-400">
              Toggle discovered Instagram handles or add custom IDs, Facebook Pages, LinkedIn URNs, and Telegram Chat IDs per brand.
            </p>
          </div>
          {!showAddBrand ? (
            <button
              type="button"
              onClick={() => setShowAddBrand(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-900 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Client Brand
            </button>
          ) : (
            <form onSubmit={handleAddBrand} className="flex items-center gap-2">
              <input
                type="text"
                value={newBrandSlug}
                onChange={(e) => setNewBrandSlug(e.target.value)}
                placeholder="e.g. acme_client"
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-400 text-slate-950 cursor-pointer"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddBrand(false);
                  setNewBrandSlug('');
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {brandSlugs.map((slug) => {
            const entry = config.brands[slug] || {};
            const cardLocked = !isAdmin && isInternalBrand(slug);
            const brandIgIds = parseCsvIds(entry.instagramAccountIds);
            const effectiveIgIds = computeEffectiveIgIds(entry);
            const fbIds = parseCsvIds(entry.facebookPageIds);
            const tgIds = parseCsvIds(entry.telegramChatIds);

            return (
              <article
                key={slug}
                className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-extrabold text-white capitalize flex items-center gap-2">
                      {slug}
                      {cardLocked ? (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> Demo
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300">
                          {effectiveIgIds.length} IG target{effectiveIgIds.length === 1 ? '' : 's'}
                        </span>
                      )}
                    </h4>
                    <p className="text-[11px] font-mono text-slate-500">key: {slug}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className={`inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 select-none ${cardLocked || !isAdmin ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`}>
                      <input
                        type="checkbox"
                        disabled={cardLocked || !isAdmin}
                        checked={isAdmin ? entry.alsoPostToDefault !== false : false}
                        onChange={(e) => updateBrand(slug, { alsoPostToDefault: e.target.checked })}
                        className="w-3.5 h-3.5 accent-emerald-400"
                      />
                      alsoPostToDefault
                    </label>
                    <button
                      type="button"
                      disabled={cardLocked}
                      onClick={() => handleRemoveBrand(slug)}
                      title={cardLocked ? 'Admin only' : `Remove ${slug}`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Clickable IG handle chips */}
                {!cardLocked && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-slate-400">
                    Instagram Business Accounts
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                    {discovery.instagramAccounts.map((acc) => {
                      const active = brandIgIds.includes(acc.id);
                      const isGlobal = globalIgIds.includes(acc.id);
                      const label = acc.username ? `@${acc.username}` : acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => toggleBrandIg(slug, acc.id)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                              : isGlobal && entry.alsoPostToDefault !== false && config.globalDefaults?.instagramAlwaysCrosspost !== false
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300/90'
                              : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600 hover:text-slate-300'
                          }`}
                          title={acc.id}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                )}

                {/* Custom comma-separated inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">
                      Custom IG Account IDs
                    </span>
                    <input
                      type="text"
                      disabled={cardLocked}
                      value={cardLocked ? '•••• (Admin Only)' : brandIgIds.join(', ')}
                      onChange={(e) => {
                        const ids = parseCsvIds(e.target.value);
                        updateBrand(slug, {
                          instagramAccountIds: ids,
                          handles: ids.map((id) => labelForIg(id)),
                        });
                      }}
                      placeholder="178414..."
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-white focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">
                      Facebook Page ID(s)
                    </span>
                    <input
                      type="text"
                      disabled={cardLocked}
                      value={cardLocked ? '•••• (Admin Only)' : fbIds.join(', ')}
                      onChange={(e) => updateBrand(slug, { facebookPageIds: parseCsvIds(e.target.value) })}
                      placeholder={isAdmin ? `Global (${globalFbIds[0] || 'none'})` : 'Your Facebook Page ID'}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-white focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">
                      LinkedIn Author URN
                    </span>
                    <input
                      type="text"
                      disabled={cardLocked}
                      value={cardLocked ? '•••• (Admin Only)' : (entry.linkedinAuthorUrn || '')}
                      onChange={(e) => updateBrand(slug, { linkedinAuthorUrn: e.target.value })}
                      placeholder="urn:li:organization:... or person"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-white focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">
                      Telegram Chat ID(s)
                    </span>
                    <input
                      type="text"
                      disabled={cardLocked}
                      value={cardLocked ? '•••• (Admin Only)' : tgIds.join(', ')}
                      onChange={(e) => updateBrand(slug, { telegramChatIds: parseCsvIds(e.target.value) })}
                      placeholder="e.g. @yourchannel"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-white focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
                    />
                  </label>
                </div>

                {/* Live Effective Instagram Destinations */}
                <div className="rounded-xl bg-slate-950/80 border border-slate-800/80 px-3 py-2 space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-emerald-300">
                    Effective Instagram Destinations
                  </span>
                  {effectiveIgIds.length === 0 ? (
                    <p className="text-[11px] text-slate-500">No Instagram destinations selected.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {effectiveIgIds.map((id) => {
                        const fromGlobal =
                          globalIgIds.includes(id) &&
                          !brandIgIds.includes(id);
                        return (
                          <span
                            key={id}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-mono border ${
                              fromGlobal
                                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                                : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                            }`}
                          >
                            {labelForIg(id)}
                            {fromGlobal ? ' (global)' : ''}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Free Distribution Channels Readiness */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono uppercase text-cyan-300">Zero-Fee Distribution Expansion</div>
            <h3 className="text-base font-extrabold text-white">Channel Readiness &amp; 1-Step Connect Keys</h3>
          </div>
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 w-fit">
            5 Active Free Channels • 3 Ready to Add
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {[
            { name: 'Instagram', status: 'ACTIVE', note: 'Feed, Stories & Trial Reels via Meta Graph' },
            { name: 'Facebook', status: 'ACTIVE', note: 'Page posts + Page-token Insights live' },
            { name: 'LinkedIn', status: 'ACTIVE', note: 'Enforced 2/24h safe ceiling' },
            { name: 'X (Twitter)', status: 'ACTIVE', note: 'Enabled in schedule-config (10/24h ceiling)' },
            { name: 'Telegram', status: 'ACTIVE', note: 'Instant bot broadcast & alerts' },
            { name: 'Bluesky', status: 'SETUP', note: 'Add BLUESKY_HANDLE & BLUESKY_APP_PASSWORD' },
            { name: 'YouTube Shorts', status: 'SETUP', note: 'Add YOUTUBE_CLIENT_ID / SECRET / REFRESH_TOKEN' },
            { name: 'TikTok', status: 'SETUP', note: 'Add TIKTOK_CLIENT_KEY / SECRET + run tiktok:auth' },
          ].map((ch) => (
            <div
              key={ch.name}
              className={`rounded-xl border p-3 space-y-1 ${
                ch.status === 'ACTIVE'
                  ? 'bg-emerald-950/20 border-emerald-500/35'
                  : 'bg-slate-950/80 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{ch.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                    ch.status === 'ACTIVE'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {ch.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{ch.note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
