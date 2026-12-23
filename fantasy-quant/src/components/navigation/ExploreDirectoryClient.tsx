'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  LayoutGrid,
  Sparkles,
  ArrowUpRight,
  ShieldAlert,
  Compass,
  Filter,
} from 'lucide-react';
import {
  PUBLIC_NAVIGATION_ITEMS,
  NAV_CATEGORY_META,
  DYNAMIC_QUICK_LINKS,
  getCategoryCounts,
  searchNavigationItems,
  type NavCategoryId,
  type NavigationItem,
} from '@/lib/navigation/navigationCatalog';
import { useAdminNavigation } from '@/hooks/useAdminNavigation';

const CATEGORY_ORDER: readonly NavCategoryId[] = [
  'scouting',
  'dfs',
  'odds',
  'leagues',
  'quant',
  'account',
];

export default function ExploreDirectoryClient() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category');

  const isValidCategory = (val: string | null): val is NavCategoryId =>
    Boolean(val && CATEGORY_ORDER.includes(val as NavCategoryId));

  const [selectedCategory, setSelectedCategory] = useState<NavCategoryId | 'all'>(
    isValidCategory(initialCategory) ? initialCategory : 'all'
  );
  const [query, setQuery] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const { isAdmin, adminNavItems } = useAdminNavigation();

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (isValidCategory(paramCat)) {
      setSelectedCategory(paramCat);
    } else if (!paramCat) {
      setSelectedCategory('all');
    }
  }, [searchParams]);

  const categoryCounts = useMemo(
    () => getCategoryCounts(PUBLIC_NAVIGATION_ITEMS),
    []
  );

  const filteredItems = useMemo(() => {
    const searched = searchNavigationItems(
      PUBLIC_NAVIGATION_ITEMS,
      query,
      selectedCategory
    );
    return featuredOnly ? searched.filter((item) => Boolean(item.featured)) : searched;
  }, [query, selectedCategory, featuredOnly]);

  const groupedItems = useMemo(() => {
    const groups = new Map<NavCategoryId, NavigationItem[]>();
    for (const catId of CATEGORY_ORDER) {
      groups.set(catId, []);
    }
    for (const item of filteredItems) {
      groups.get(item.category)?.push(item);
    }
    return groups;
  }, [filteredItems]);

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Header Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-cyan-950/30 border border-slate-800 p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
                <LayoutGrid size={13} />
                <span>Complete App Directory · {PUBLIC_NAVIGATION_ITEMS.length} Public Views</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Explore Every FantasyQuant Engine &amp; Dashboard
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                1-click access to every scouting model, NFL Week 15 bet/fantasy board, Monte Carlo simulator, league tool, telemetry analyzer, and compliance workspace — or press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300 font-mono text-xs">⌘K</kbd> from any page.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/quant-ledger"
                className="px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition-colors"
              >
                Week 15 Quant Ledger
              </Link>
              <Link
                href="/football-analytics"
                className="px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold transition-colors"
              >
                Football Analytics
              </Link>
              <Link
                href="/player-matchup-intel"
                className="px-4 py-2 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-indigo-300 text-xs font-bold transition-colors"
              >
                Nth-Degree Matchup Intel
              </Link>
            </div>
          </div>

          {/* Search & Controls */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400 pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by view name, metric, route (/xtd-screener, YAC, FAAB, copula)..."
                aria-label="Filter views"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-sm text-white placeholder-slate-500 font-mono"
              />
            </div>

            <button
              type="button"
              onClick={() => setFeaturedOnly((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono border transition-colors ${
                featuredOnly
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-bold'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Sparkles size={13} className={featuredOnly ? 'text-cyan-300' : 'text-slate-500'} />
              <span>{featuredOnly ? 'Flagship Featured Only' : 'All Views Shown'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('fq:open-command-palette'))}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-mono bg-slate-950 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-white transition-colors"
            >
              <Filter size={13} className="text-cyan-400" />
              <span>Quick Jump (⌘K)</span>
            </button>
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-bold'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              All Categories ({PUBLIC_NAVIGATION_ITEMS.length})
            </button>
            {CATEGORY_ORDER.map((catId) => {
              const meta = NAV_CATEGORY_META[catId];
              const isSelected = selectedCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => setSelectedCategory(catId)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-bold'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {meta.label} ({categoryCounts[catId]})
                </button>
              );
            })}
          </div>
        </section>

        {/* Supreme Admin Section — Strictly Rendered ONLY When Authenticated As Admin */}
        {isAdmin && adminNavItems.length > 0 && (
          <section className="rounded-3xl bg-rose-950/20 border border-rose-500/35 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-base">
                <ShieldAlert size={18} />
                <h2>Supreme Admin Consoles ({adminNavItems.length})</h2>
              </div>
              <span className="text-[11px] font-mono text-rose-300/80 px-2.5 py-1 rounded-full bg-rose-950/60 border border-rose-500/30">
                Hidden From All Client Users
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {adminNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-2xl bg-slate-950/80 border border-rose-500/25 hover:border-rose-400 p-4 transition-all flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white group-hover:text-rose-200">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-500/30">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-rose-300/80 pt-2 border-t border-slate-800/80">
                    <span>{item.href}</span>
                    <ArrowUpRight size={13} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Categorized Directory Sections */}
        {filteredItems.length === 0 ? (
          <div className="rounded-3xl bg-slate-900/60 border border-slate-800 p-12 text-center space-y-3">
            <Compass size={28} className="mx-auto text-slate-500" />
            <p className="text-sm text-slate-300 font-semibold">
              No views matched "{query}".
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('all');
                setFeaturedOnly(false);
              }}
              className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-mono"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {CATEGORY_ORDER.map((catId) => {
              const items = groupedItems.get(catId) ?? [];
              if (items.length === 0) return null;
              const meta = NAV_CATEGORY_META[catId];
              return (
                <section key={catId} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-lg font-black text-white">{meta.label}</h2>
                        <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${meta.accent}`}>
                          {items.length} views
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{meta.tagline}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="group rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/50 p-4 transition-all flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-bold text-white group-hover:text-cyan-300 leading-snug">
                              {item.title}
                            </span>
                            {item.badge && (
                              <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-700">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 group-hover:text-cyan-400 pt-2 border-t border-slate-800/60">
                          <span>{item.href}</span>
                          <ArrowUpRight size={13} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Dynamic Parameterized Route Presets */}
        <section className="rounded-3xl bg-slate-900/60 border border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-white">
                Dynamic Team &amp; Position Views
              </h2>
              <p className="text-xs text-slate-400">
                1-click presets for parameterized dynamic routes (`/players/[id]`, `/strength-of-schedule/[position]`).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {DYNAMIC_QUICK_LINKS.map((dyn) => (
              <Link
                key={dyn.href}
                href={dyn.href}
                className="group rounded-2xl bg-slate-950/75 border border-slate-800 hover:border-cyan-500/40 p-3.5 transition-all flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white group-hover:text-cyan-300">
                      {dyn.title}
                    </span>
                    {dyn.badge && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700">
                        {dyn.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{dyn.description}</p>
                </div>
                <span className="text-[10px] font-mono text-slate-500 group-hover:text-cyan-400">
                  {dyn.href} →
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
