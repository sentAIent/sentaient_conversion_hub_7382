"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

export type TacticalModuleCategory =
  | "Weather & Hazards"
  | "Defense & CBRN"
  | "Comms, RF & Space"
  | "Air, Sea & Land Nav"
  | "Cyber, OSINT & Recon"
  | "Power & Infrastructure"
  | "Medical, Survival & Legal";

export interface TacticalModuleItem {
  id: string;
  label: string;
  icon: string;
  category: TacticalModuleCategory;
  badge?: string;
  description: string;
  active?: boolean;
  onSelect: () => void;
}

export interface TacticalModulesMenuProps {
  open: boolean;
  onClose: () => void;
  items: TacticalModuleItem[];
  maxHeight: number;
  isLegendCollapsed?: boolean;
  onOpenDataLegend?: () => void;
}

const CATEGORIES: TacticalModuleCategory[] = [
  "Weather & Hazards",
  "Defense & CBRN",
  "Comms, RF & Space",
  "Air, Sea & Land Nav",
  "Cyber, OSINT & Recon",
  "Power & Infrastructure",
  "Medical, Survival & Legal",
];

/** Categorized, searchable popover menu of standalone tactical modules and simulators. */
export const TacticalModulesMenu: React.FC<TacticalModulesMenuProps> = ({
  open,
  onClose,
  items,
  maxHeight,
  isLegendCollapsed,
  onOpenDataLegend,
}) => {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<TacticalModuleCategory | "All">("All");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
    setQuery("");
  }, [open]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: items.length };
    for (const cat of CATEGORIES) counts[cat] = 0;
    for (const item of items) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.badge && item.badge.toLowerCase().includes(q))
      );
    });
  }, [items, query, selectedCategory]);

  if (!open) return null;

  const showGrouped = selectedCategory === "All" && query.trim() === "";

  const renderItem = (item: TacticalModuleItem) => (
    <button
      key={item.id}
      type="button"
      data-testid={item.id}
      title={item.description}
      onClick={() => {
        item.onSelect();
        onClose();
      }}
      className={`px-2.5 py-2 rounded-lg text-left flex flex-col gap-0.5 border transition-colors ${
        item.active
          ? "bg-cyan-950/80 text-cyan-200 border-cyan-500/70 shadow-[0_0_10px_rgba(6,182,212,0.25)]"
          : "bg-black/40 border-gray-800/80 hover:bg-cyan-950/40 hover:border-cyan-700/60 text-gray-200"
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <span className="flex items-center gap-1.5 font-semibold text-xs truncate min-w-0">
          <span aria-hidden="true" className="shrink-0">
            {item.icon}
          </span>
          <span className="truncate">{item.label}</span>
        </span>
        {item.active ? (
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-900/80 text-cyan-300 border border-cyan-500/60 font-bold shrink-0">
            ACTIVE
          </span>
        ) : item.badge ? (
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-cyan-400 border border-cyan-900/70 font-bold shrink-0">
            {item.badge}
          </span>
        ) : null}
      </div>
      <span className="text-[10px] text-gray-400 truncate">{item.description}</span>
    </button>
  );

  return (
    <div
      style={{ maxHeight: `${maxHeight}px` }}
      data-testid="hud-tools-dropdown"
      role="dialog"
      aria-label="Tactical Defense"
      className="absolute right-0 top-full mt-2 w-[min(660px,calc(100vw-24px))] bg-black/98 border border-cyan-500/80 rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.95)] backdrop-blur-2xl z-[100] flex flex-col font-mono text-xs overflow-hidden pointer-events-auto animate-in fade-in slide-in-from-top-2 duration-150"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      {/* Sticky Header: Title, Search & Category Filter */}
      <div className="p-2.5 border-b border-cyan-900/60 bg-black/95 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              TACTICAL DEFENSE
            </span>
            <span className="text-[10px] text-gray-400">
              {filteredItems.length} / {items.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tactical Defense menu"
            className="px-1.5 py-0.5 rounded text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            ✕
          </button>
        </div>

        <input
          ref={searchInputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Tactical Defense (e.g., radar, SDR, flood, crime, solar)..."
          aria-label="Search Tactical Defense"
          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-cyan-900/80 focus:border-cyan-400 focus:outline-none text-xs text-white placeholder:text-gray-500"
        />

        <div className="flex flex-wrap gap-1" role="group" aria-label="Tactical Defense categories">
          {(["All", ...CATEGORIES] as const).map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-0.5 rounded-full text-[10px] border transition-colors ${
                  isSelected
                    ? "bg-cyan-950 border-cyan-400 text-cyan-200 font-bold"
                    : "bg-black/60 border-gray-800 text-gray-400 hover:text-white hover:border-gray-600"
                }`}
              >
                {cat} ({categoryCounts[cat] ?? 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Module Grid */}
      <div className="overflow-y-auto custom-scrollbar p-2.5 space-y-3 flex-1 min-h-0">
        {filteredItems.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-xs">
            No Tactical Defense tools match &ldquo;{query}&rdquo;.
          </div>
        ) : showGrouped ? (
          CATEGORIES.map((cat) => {
            const group = filteredItems.filter((item) => item.category === cat);
            if (group.length === 0) return null;
            return (
              <section key={cat} aria-label={cat} className="space-y-1.5">
                <div className="flex items-center justify-between px-1 border-b border-cyan-950/80 pb-1">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    {cat}
                  </h3>
                  <span className="text-[10px] text-gray-500">{group.length}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {group.map(renderItem)}
                </div>
              </section>
            );
          })
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {filteredItems.map(renderItem)}
          </div>
        )}
      </div>

      {/* Footer pointing map-layer toggles to DATA panel */}
      <div className="px-2.5 py-1.5 border-t border-cyan-900/60 bg-black/95 flex items-center justify-between gap-2 text-[10px] text-gray-400 shrink-0">
        <span>Map layers (wildfires, flights, pipelines, etc.) live in the DATA panel.</span>
        {isLegendCollapsed && onOpenDataLegend && (
          <button
            type="button"
            onClick={() => {
              onOpenDataLegend();
              onClose();
            }}
            className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-600/70 text-cyan-300 hover:bg-cyan-900 font-bold shrink-0"
          >
            Open DATA
          </button>
        )}
      </div>
    </div>
  );
};
