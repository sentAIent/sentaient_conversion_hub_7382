import React, { useState, useEffect } from 'react';
import { Search, X, Compass, Play, ExternalLink, Activity } from 'lucide-react';
import {
  ECOSYSTEM_APPS,
  ECOSYSTEM_CATEGORIES,
  fetchEcosystemTelemetry,
  navigateToWorldByApp,
} from '../../services/ecosystemBridge';
import { usePassport } from '../../context/PassportContext';

export default function EcosystemDirectoryModal({ isOpen, onClose, onOpenSandbox }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [telemetry, setTelemetry] = useState(null);
  const { getAppLaunchUrl } = usePassport();

  useEffect(() => {
    if (!isOpen) return;
    fetchEcosystemTelemetry().then(setTelemetry);
  }, [isOpen]);

  if (!isOpen) return null;

  const filtered = ECOSYSTEM_APPS.filter((app) => {
    const matchesCat = category === 'All' || app.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      app.name.toLowerCase().includes(q) ||
      app.tagline.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[88dvh] flex flex-col rounded-2xl bg-[#070d1b] border border-white/15 shadow-2xl text-white overflow-hidden">
        {/* Header & Search */}
        <div className="p-4 border-b border-white/10 flex items-center gap-3">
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
            Pyramid: <strong className="text-cyan-300">${(telemetry?.pyramidProfit || 40058.19).toLocaleString()}</strong>
          </span>
          <span className="text-slate-300">
            Contango↔Liquid: <strong className="text-emerald-400">{telemetry?.contangoLiquidSync?.status || 'SYNCED'}</strong>
          </span>
          <span className="text-slate-300">
            Sphinx Real Estate: <strong className="text-amber-300">{telemetry?.realEstateIntel?.parcelsIndexed || '14,820'} parcels</strong>
          </span>
          <span className="text-slate-300">
            LightSpeed SLA: <strong className="text-sky-300">{telemetry?.edgeDefense?.slaUptime || '99.999%'}</strong>
          </span>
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

        {/* App Grid */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((app) => {
            const launchUrl = getAppLaunchUrl(app.appUrl);
            return (
              <div
                key={app.id}
                className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-white/25 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ background: app.color }} />
                      {app.name}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{app.category.split(' ')[0]}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{app.tagline}</p>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                  <button
                    onClick={() => {
                      navigateToWorldByApp(app);
                      onClose();
                    }}
                    className="flex-1 py-1.5 px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Compass className="w-3 h-3" /> 3D World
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
          })}
        </div>
      </div>
    </div>
  );
}
