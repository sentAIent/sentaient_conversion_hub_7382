'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight, LayoutGrid, ShieldAlert } from 'lucide-react';
import { QUANT_DICTIONARY } from '@/data/quantDictionary';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { useAdminNavigation } from '@/hooks/useAdminNavigation';
import {
  PUBLIC_NAVIGATION_ITEMS,
  NAV_CATEGORY_META,
  type NavCategoryId,
} from '@/lib/navigation/navigationCatalog';

interface PaletteNavItem {
  title: string;
  href: string;
  category: NavCategoryId | 'admin';
  categoryLabel: string;
  description: string;
  badge?: string;
}

const SPOTLIGHT_ITEMS: readonly PaletteNavItem[] = [
  {
    title: 'All Views Directory',
    href: '/explore',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Browse, filter & launch every dashboard, model & simulator in FantasyQuant',
    badge: 'All',
  },
  {
    title: 'Advanced Football Performance Analytics',
    href: '/football-analytics',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'YAC/YACOE, RB Yards After Contact, O-Line YBC & QB WR/TE/RB accuracy splits',
    badge: 'Quant',
  },
  {
    title: 'NFL Quant Prediction Ledger (Week 15 Live)',
    href: '/quant-ledger',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    description: 'Full Week 15 NFL lines, 48 props & 5-format fantasy projections plus Week 14 scores',
    badge: 'Live',
  },
  {
    title: 'Nth-Degree Player Matchup Intel (Pro+)',
    href: '/player-matchup-intel',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Deep-dive DC scheme, coverage shell splits, OL trenches & 5-chart dossiers',
    badge: 'Pro+',
  },
];

export default function CommandPalette() {
  const { t } = useLocale();
  const { isAdmin, adminNavItems } = useAdminNavigation();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();

  const allNavItems = useMemo<PaletteNavItem[]>(() => {
    const map = new Map<string, PaletteNavItem>();
    for (const spot of SPOTLIGHT_ITEMS) {
      map.set(spot.href, spot);
    }
    for (const pub of PUBLIC_NAVIGATION_ITEMS) {
      if (!map.has(pub.href)) {
        map.set(pub.href, {
          title: pub.title,
          href: pub.href,
          category: pub.category,
          categoryLabel: pub.categoryLabel,
          description: pub.description,
          badge: pub.badge,
        });
      }
    }
    if (isAdmin && adminNavItems.length > 0) {
      for (const adm of adminNavItems) {
        map.set(adm.href, {
          title: adm.title,
          href: adm.href,
          category: 'admin',
          categoryLabel: 'Supreme Admin',
          description: adm.description,
          badge: adm.badge,
        });
      }
    }
    return Array.from(map.values());
  }, [isAdmin, adminNavItems]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allNavItems.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q) ||
        (item.badge ? item.badge.toLowerCase().includes(q) : false)
      );
    });
  }, [allNavItems, query, selectedCategory]);

  const filteredDict = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return Object.values(QUANT_DICTIONARY).slice(0, 4);
    return Object.values(QUANT_DICTIONARY)
      .filter(
        (entry) =>
          entry.term.toLowerCase().includes(q) ||
          entry.acronym.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [query]);

  // Listen for Cmd/Ctrl+K and MobileBottomNav custom trigger event
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    const handleCustomOpen = () => setIsOpen(true);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('fq:open-command-palette', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('fq:open-command-palette', handleCustomOpen);
    };
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, selectedCategory]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredItems[activeIndex];
      if (target) {
        setIsOpen(false);
        router.push(target.href);
      }
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 hover:text-white hover:border-slate-700 transition-all font-mono"
        title="Open Command Palette (Cmd + K)"
      >
        <Search size={12} className="text-cyan-400" />
        <span className="hidden md:inline">{t.navSearchPlaceholder}</span>
        <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 border border-slate-700">
          ⌘K
        </kbd>
      </button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center pt-16 sm:pt-20 p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsOpen(false);
      }}
    >
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-4 space-y-3 text-slate-100 shadow-2xl relative font-sans">
        {/* Search Input Bar */}
        <div className="relative flex items-center border-b border-slate-800 pb-3">
          <Search size={18} className="text-cyan-400 mr-3 shrink-0" />
          <input
            type="text"
            placeholder={`Search all ${allNavItems.length} views, routes, tools, or metrics (WOPR, YBC, MME)...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            autoFocus
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none font-mono"
          />
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close command palette"
            className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors ${
              selectedCategory === 'all'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            All ({allNavItems.length})
          </button>
          {(Object.keys(NAV_CATEGORY_META) as NavCategoryId[]).map((catId) => (
            <button
              key={catId}
              type="button"
              onClick={() => setSelectedCategory(catId)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors ${
                selectedCategory === catId
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {NAV_CATEGORY_META[catId].shortLabel}
            </button>
          ))}
          {isAdmin && adminNavItems.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedCategory('admin')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors ${
                selectedCategory === 'admin'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold'
                  : 'bg-rose-950/30 text-rose-300/80 border border-rose-500/30 hover:text-rose-200'
              }`}
            >
              <ShieldAlert size={11} />
              Admin ({adminNavItems.length})
            </button>
          )}
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto space-y-4 pr-1">
          {filteredItems.length > 0 && (
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest px-2 block mb-2">
                Views &amp; Models ({filteredItems.length})
              </span>
              <div className="space-y-1">
                {filteredItems.map((item, idx) => {
                  const isHighlighted = idx === activeIndex;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex items-center justify-between p-2.5 rounded-xl transition-all group ${
                        isHighlighted
                          ? 'bg-slate-800 border border-cyan-500/40'
                          : 'hover:bg-slate-800/80 border border-transparent'
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white group-hover:text-cyan-300">
                            {item.title}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                              item.category === 'admin'
                                ? 'bg-rose-950 text-rose-300 border-rose-500/40'
                                : 'bg-slate-950 text-slate-400 border-slate-800'
                            }`}
                          >
                            {item.categoryLabel}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {item.href}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400 font-sans block mt-0.5 truncate">
                          {item.description}
                        </span>
                      </div>
                      <ArrowRight
                        size={13}
                        className="text-slate-500 group-hover:text-cyan-400 transition-transform group-hover:translate-x-1 shrink-0"
                      />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dictionary Matches */}
          {filteredDict.length > 0 && (
            <div className="pt-2 border-t border-slate-800">
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest px-2 block mb-2">
                Matching Quant Dictionary Terms
              </span>
              <div className="space-y-1">
                {filteredDict.map((d) => (
                  <Link
                    key={d.id}
                    href={`/dictionary#${d.id}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-800/80 transition-all font-mono text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-300 font-bold">{d.acronym}</span>
                      <span className="text-slate-400">— {d.term}</span>
                    </div>
                    <span className="text-[10px] text-slate-500">{d.category}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {filteredItems.length === 0 && filteredDict.length === 0 && (
            <div className="py-8 text-center text-slate-500 font-mono text-xs">
              No results found for "{query}". Try searching "Monte Carlo", "YBC", "Week 15", or "DFS".
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-400">
          <span>↑↓ select · Enter open · ESC close</span>
          <Link
            href="/explore"
            onClick={() => setIsOpen(false)}
            className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-bold"
          >
            <LayoutGrid size={11} />
            <span>Open Full Directory ({allNavItems.length} views)</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
