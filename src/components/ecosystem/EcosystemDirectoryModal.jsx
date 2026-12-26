import React, { useState, useEffect } from 'react';
import { Search, X, Compass, Play, ExternalLink, Activity, Sparkles } from 'lucide-react';
import {
  ECOSYSTEM_APPS,
  ECOSYSTEM_CATEGORIES,
  fetchEcosystemTelemetry,
  navigateToWorldByApp,
} from '../../services/ecosystemBridge';
import { triggerMayaAppBriefing } from '../../services/mayaEngine';
import { usePassport } from '../../context/PassportContext';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../../hooks/useModalOverlaySync';

const AUDIENCE_STYLES = {
  hub: {
    label: 'HUB',
    card: 'bg-[#60A9FF]/[0.10] border-[#60A9FF]/55 hover:bg-[#60A9FF]/[0.22] hover:border-[#60A9FF] hover:ring-1 hover:ring-[#60A9FF]/80 hover:shadow-[0_0_28px_rgba(96,169,255,0.45),inset_0_0_24px_rgba(96,169,255,0.16)]',
    badge: 'bg-[#60A9FF]/20 text-[#B8D9FF] border border-[#60A9FF]/50',
    descriptor: 'text-[#60A9FF]',
  },
  business: {
    label: 'ENTERPRISE',
    card: 'bg-[#60A9FF]/[0.08] border-[#60A9FF]/40 hover:bg-[#60A9FF]/[0.20] hover:border-[#60A9FF] hover:ring-1 hover:ring-[#60A9FF]/80 hover:shadow-[0_0_28px_rgba(96,169,255,0.45),inset_0_0_24px_rgba(96,169,255,0.16)]',
    badge: 'bg-[#60A9FF]/20 text-[#B8D9FF] border border-[#60A9FF]/45',
    descriptor: 'text-[#60A9FF]',
  },
  hybrid: {
    label: 'HYBRID',
    card: 'bg-white/[0.11] border-white/85 shadow-[0_0_14px_rgba(255,255,255,0.14)] hover:bg-gradient-to-br hover:from-white/[0.22] hover:via-[#60A9FF]/[0.16] hover:to-[#FF5500]/[0.12] hover:border-white hover:ring-1 hover:ring-white/95 hover:shadow-[0_0_28px_rgba(255,255,255,0.42),0_0_40px_rgba(96,169,255,0.22),inset_0_0_24px_rgba(255,255,255,0.16)]',
    badge: 'bg-white/20 text-white border border-white/85',
    descriptor: 'text-white',
  },
  consumer: {
    label: 'CONSUMER',
    card: 'bg-[#FF5500]/[0.09] border-[#FF5500]/45 hover:bg-[#FF5500]/[0.20] hover:border-[#FF5500] hover:ring-1 hover:ring-[#FF5500]/80 hover:shadow-[0_0_28px_rgba(255,85,0,0.45),inset_0_0_24px_rgba(255,85,0,0.16)]',
    badge: 'bg-[#FF5500]/20 text-[#FF9B66] border border-[#FF5500]/50',
    descriptor: 'text-[#FF7028]',
  },
};

export default function EcosystemDirectoryModal({ isOpen, onClose, onOpenSandbox }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [audienceFilter, setAudienceFilter] = useState('all');
  const [telemetry, setTelemetry] = useState(null);
  const { getAppLaunchUrl } = usePassport();

  useModalOverlaySync(isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    fetchEcosystemTelemetry().then(setTelemetry);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const enterpriseCount = ECOSYSTEM_APPS.filter((a) => a.audience === 'business').length;
  const hybridCount = ECOSYSTEM_APPS.filter((a) => a.audience === 'hybrid').length;
  const consumerCount = ECOSYSTEM_APPS.filter((a) => a.audience === 'consumer').length;

  const audienceRank = { hub: 0, business: 1, hybrid: 2, consumer: 3 };
  const filtered = ECOSYSTEM_APPS.filter((app) => {
    const appCategories =
      Array.isArray(app.categories) && app.categories.length > 0
        ? app.categories
        : [app.category];
    const matchesCat = category === 'All' || appCategories.includes(category);
    const matchesAudience = audienceFilter === 'all' || app.audience === audienceFilter;
    const q = query.trim().toLowerCase();
    const audienceSearchText =
      app.audience === 'hybrid'
        ? 'hybrid consumer enterprise business'
        : app.audience === 'business'
        ? 'business enterprise'
        : app.audience || '';
    const matchesQuery =
      !q ||
      app.name.toLowerCase().includes(q) ||
      (app.shortDescriptor || '').toLowerCase().includes(q) ||
      Object.values(app.categoryDescriptors || {}).some((d) => String(d).toLowerCase().includes(q)) ||
      audienceSearchText.includes(q) ||
      app.tagline.toLowerCase().includes(q) ||
      Object.values(app.categoryTaglines || {}).some((t) => String(t).toLowerCase().includes(q)) ||
      appCategories.some((c) => (c || '').toLowerCase().includes(q));
    return matchesCat && matchesAudience && matchesQuery;
  }).sort((a, b) => {
    if (a.id === 'sentaient') return -1;
    if (b.id === 'sentaient') return 1;
    return (audienceRank[a.audience] ?? 9) - (audienceRank[b.audience] ?? 9);
  });

  const hubEnterpriseApps = filtered.filter((a) => a.audience === 'hub' || a.audience === 'business');
  const audienceSections = [
    {
      id: 'hub-enterprise',
      title: 'Enterprise',
      dotClass: 'bg-[#60A9FF]',
      titleClass: 'text-[#B8D9FF]',
      badgeClass: 'bg-[#60A9FF]/15 text-[#60A9FF] border-[#60A9FF]/35',
      apps: hubEnterpriseApps,
    },
    {
      id: 'hybrid',
      title: 'Hybrid · Enterprise & Consumer',
      dotClass: 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]',
      titleClass: 'text-white',
      badgeClass: 'bg-white/15 text-white border-white/75',
      apps: filtered.filter((a) => a.audience === 'hybrid'),
    },
    {
      id: 'consumer',
      title: 'Consumer',
      dotClass: 'bg-[#FF5500] shadow-[0_0_8px_rgba(255,85,0,0.7)]',
      titleClass: 'text-[#FF8547]',
      badgeClass: 'bg-[#FF5500]/15 text-[#FF7A33] border-[#FF5500]/40',
      apps: filtered.filter((a) => a.audience === 'consumer'),
    },
  ].filter((section) => section.apps.length > 0);

  const renderAppCard = (app) => {
    const launchUrl = getAppLaunchUrl(app.appUrl);
    const style = AUDIENCE_STYLES[app.audience] || AUDIENCE_STYLES.business;
    const displayDescriptor =
      (app.categoryDescriptors && app.categoryDescriptors[category]) || app.shortDescriptor;
    const displayTagline =
      (app.categoryTaglines && app.categoryTaglines[category]) || app.tagline;
    return (
      <div
        key={app.id}
        className={`group p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all duration-200 ease-out hover:-translate-y-0.5 ${style.card}`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full shrink-0 transition-transform duration-200 group-hover:scale-125"
                style={{ background: app.color, boxShadow: `0 0 8px ${app.color}` }}
              />
              {app.name}
            </span>
            <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold tracking-wider uppercase ${style.badge}`}>
              {style.label}
            </span>
          </div>
          {displayDescriptor && (
            <div className={`text-[11px] font-semibold mt-1 ${style.descriptor}`}>
              {displayDescriptor}
            </div>
          )}
          <p className="text-xs text-slate-400 group-hover:text-slate-200 transition-colors mt-1 leading-relaxed">{displayTagline}</p>
        </div>

        <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              onClose();
              triggerMayaAppBriefing(app.id, { openModal: true });
            }}
            title={`Ask Maya for a quick overview of ${app.name}`}
            className="py-1.5 px-2 rounded-lg bg-[#D8B4FE]/20 hover:bg-[#D8B4FE]/35 text-[#D8B4FE] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3" /> Maya Brief
          </button>
          <button
            onClick={() => {
              navigateToWorldByApp(app);
              onClose();
            }}
            className="flex-1 py-1.5 px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Compass className="w-3 h-3" /> World
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenSandbox(app.id);
            }}
            className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Play className="w-3 h-3" /> Try Live
          </button>
          {launchUrl && (
            <a
              href={launchUrl}
              target={launchUrl.startsWith('http') ? '_blank' : '_self'}
              rel="noreferrer"
              className="py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center justify-center"
              title={`Open ${app.name}`}
            >
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className={`fixed inset-0 z-[115] flex items-center justify-center ${MODAL_BACKDROP_CLASS} p-3 sm:p-6 transition-colors duration-200`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[88dvh] flex flex-col rounded-2xl bg-[#070d1b] border border-white/15 shadow-2xl text-white overflow-hidden"
      >
        {/* Header & Search */}
        <div className="p-4 border-b border-white/10 flex items-center gap-3">
          <div className="flex items-center pr-3 border-r border-white/15 shrink-0">
            <img
              src="/sentaient_logo_final.png"
              alt="sentAIent"
              className="h-6 sm:h-7 w-auto object-contain drop-shadow-[0_0_8px_rgba(96,169,255,0.45)]"
            />
          </div>
          <Search className="w-4 h-4 text-sky-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all 14+ platforms (Sphinx Real Estate, Contango, Liquid, Legal Eagle...)"
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-400 outline-none"
          />
          <button
            onClick={onClose}
            aria-label="Close Directory"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Telemetry Strip */}
        <div className="px-4 py-2.5 bg-white/[0.03] border-b border-white/10 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <Activity className="w-3.5 h-3.5" /> LIVE ECOSYSTEM
          </span>
          <span className="text-slate-300">
            Pyramid: <strong className="text-[#A855F7]">${(telemetry?.pyramidProfit || 40058.19).toLocaleString()}</strong>
          </span>
          <span className="text-slate-300">
            Contango↔Liquid: <strong className="text-[#00FF88]">{telemetry?.contangoLiquidSync?.status || 'SYNCED'}</strong>
          </span>
          <span className="text-slate-300">
            Sphinx Real Estate: <strong className="text-[#F59E0B]">{telemetry?.realEstateIntel?.parcelsIndexed || '14,820'} parcels</strong>
          </span>
          <span className="text-slate-300">
            LightSpeed SLA: <strong className="text-[#0080FF]">{telemetry?.edgeDefense?.slaUptime || '99.999%'}</strong>
          </span>
        </div>

        {/* Explore sentAIent's Technology Description + Business vs Consumer Color Legend */}
        <div className="px-4 pt-2.5 pb-1 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-sky-300">Explore sentAIent&apos;s technology</strong> — click Maya Brief for a quick features &amp; benefits overview, fly to its interactive world, or launch live.
          </span>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setAudienceFilter('all')}
              className={`px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition border ${
                audienceFilter === 'all'
                  ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              All ({ECOSYSTEM_APPS.length})
            </button>
            <button
              type="button"
              onClick={() => setAudienceFilter((prev) => (prev === 'business' ? 'all' : 'business'))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition border ${
                audienceFilter === 'business'
                  ? 'bg-[#60A9FF]/30 border-[#60A9FF] text-[#E6F2FF]'
                  : 'bg-[#60A9FF]/10 border-[#60A9FF]/35 text-[#60A9FF] hover:bg-[#60A9FF]/20'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#60A9FF]" />
              Enterprise · Business &amp; Ops ({enterpriseCount})
            </button>
            <button
              type="button"
              onClick={() => setAudienceFilter((prev) => (prev === 'hybrid' ? 'all' : 'hybrid'))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition border ${
                audienceFilter === 'hybrid'
                  ? 'bg-white/25 border-white text-white'
                  : 'bg-white/10 border-white/75 text-white hover:bg-white/20 hover:border-white'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
              Hybrid · Enterprise &amp; Consumer ({hybridCount})
            </button>
            <button
              type="button"
              onClick={() => setAudienceFilter((prev) => (prev === 'consumer' ? 'all' : 'consumer'))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition border ${
                audienceFilter === 'consumer'
                  ? 'bg-[#FF5500]/30 border-[#FF5500] text-[#FFD1B8]'
                  : 'bg-[#FF5500]/10 border-[#FF5500]/40 text-[#FF7028] hover:bg-[#FF5500]/20'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#FF5500] shadow-[0_0_6px_rgba(255,85,0,0.75)]" />
              Consumer ({consumerCount})
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="px-4 py-2.5 border-b border-white/10 flex items-center gap-2 overflow-x-auto">
          {ECOSYSTEM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                category === cat
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* App Grid Organized by Audience */}
        <div className="p-4 overflow-y-auto space-y-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-400">No platforms match your current filters.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                  setAudienceFilter('all');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-semibold text-sky-200 cursor-pointer transition"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            audienceSections.map((section) => (
              <section key={section.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${section.dotClass}`} />
                    <h3 className={`text-xs font-mono font-bold uppercase tracking-wider ${section.titleClass}`}>
                      {section.title}
                    </h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold ${section.badgeClass}`}>
                    {section.apps.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {section.apps.map(renderAppCard)}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
