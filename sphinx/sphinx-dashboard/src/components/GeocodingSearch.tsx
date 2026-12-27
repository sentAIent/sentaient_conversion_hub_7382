import React, { useState, useEffect, useRef, useMemo } from 'react';
import { searchCuratedLocations, CuratedLocation } from '../lib/geo/curatedLocations';
import {
  GeocodingCategory,
  GeocodingSuggestion,
  inferUserCountry,
  searchLocationsComprehensive,
  rankAndDeduplicateSuggestions,
} from '../lib/geo/geocodingEngine';

export interface GeocodingResult {
  lat: number;
  lon: number;
  name: string;
  context: string;
  city?: string;
  state?: string;
  country?: string;
  countryCode?: string;
  postcode?: string;
  category?: GeocodingCategory;
  icon?: string;
  zoom?: number;
  metadata?: any;
}

interface GeocodingSearchProps {
  onLocationSelected: (location: GeocodingResult) => void;
  placeholder?: string;
  biasLat?: number;
  biasLon?: number;
  preferredCountry?: string | null;
}

const US_STATE_CODES = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC',
]);

const CA_PROVINCE_CODES = new Set([
  'AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT',
]);

function inferCuratedCountryCode(stateOrCountry?: string): string | undefined {
  if (!stateOrCountry) return undefined;
  const upper = stateOrCountry.trim().toUpperCase();
  if (US_STATE_CODES.has(upper)) return 'US';
  if (CA_PROVINCE_CODES.has(upper)) return 'CA';
  return undefined;
}

function toCuratedSuggestions(cleanQuery: string): GeocodingSuggestion[] {
  return searchCuratedLocations(cleanQuery, 6).map((c: CuratedLocation) => ({
    id: c.id,
    name: c.name,
    context: c.subtitle,
    lat: c.lat,
    lon: c.lon,
    city: c.stateOrCountry,
    state: c.stateOrCountry,
    country: c.stateOrCountry,
    countryCode: inferCuratedCountryCode(c.stateOrCountry),
    category: c.category,
    icon: c.icon,
    zoom: c.zoom,
    source: 'curated',
    metadata: c.metadata,
  }));
}

function getCategoryLabel(category: GeocodingCategory): string {
  switch (category) {
    case 'postal':
      return 'ZIP / Postal';
    case 'ski_resort':
      return 'Ski Resort';
    case 'lake':
      return 'Lake';
    case 'mountain':
      return 'Peak';
    case 'city':
      return 'City';
    default:
      return 'Location';
  }
}

export function GeocodingSearch({
  onLocationSelected,
  placeholder = 'Search city, postal/ZIP, or address...',
  biasLat,
  biasLon,
  preferredCountry,
}: GeocodingSearchProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodingSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [globalMode, setGlobalMode] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isSelectingRef = useRef(false);

  const autoCountry = useMemo(
    () => inferUserCountry({ preferredCountry, biasLat, biasLon }),
    [preferredCountry, biasLat, biasLon]
  );
  const activeCountry = globalMode ? null : autoCountry;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isSelectingRef.current) {
      isSelectingRef.current = false;
      return;
    }
    const cleanQuery = query.trim();
    if (!cleanQuery) {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
      setSuggestions([]);
      setHasSearched(false);
      setLoading(false);
      setShowDropdown(false);
      return;
    }

    // 1. Instant 0ms local recognition for curated ski resorts, lakes, and peaks
    const localMatches = toCuratedSuggestions(cleanQuery);
    if (localMatches.length > 0) {
      setSuggestions(
        rankAndDeduplicateSuggestions(localMatches, cleanQuery, {
          inferredCountry: activeCountry,
          biasLat,
          biasLon,
          limit: 20,
        })
      );
      setShowDropdown(true);
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) abortRef.current.abort();

    // 2. Comprehensive multi-provider global/country-aware geocoding
    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setShowDropdown(true);
      try {
        const results = await searchLocationsComprehensive(cleanQuery, {
          inferredCountry: activeCountry,
          biasLat,
          biasLon,
          limit: 20,
          signal: controller.signal,
          curatedMatches: localMatches,
        });
        if (controller.signal.aborted) return;
        setSuggestions(results);
        setHasSearched(true);
        setShowDropdown(true);
      } catch {
        if (!controller.signal.aborted) {
          setHasSearched(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [query, activeCountry, biasLat, biasLon]);

  const handleSelect = (sugg: GeocodingSuggestion) => {
    isSelectingRef.current = true;
    setQuery(sugg.name);
    setShowDropdown(false);
    setLoading(false);
    onLocationSelected({
      lat: sugg.lat,
      lon: sugg.lon,
      name: sugg.name,
      context: sugg.context,
      city: sugg.city,
      state: sugg.state,
      country: sugg.country,
      countryCode: sugg.countryCode,
      postcode: sugg.postcode,
      category: sugg.category,
      icon: sugg.icon,
      zoom: sugg.zoom,
      metadata: sugg.metadata,
    });
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuery = query.trim();
    if (!cleanQuery) return;

    if (suggestions.length > 0 && hasSearched && !loading) {
      handleSelect(suggestions[0]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) abortRef.current.abort();

    const localMatches = toCuratedSuggestions(cleanQuery);
    setLoading(true);
    setShowDropdown(true);
    try {
      const results = await searchLocationsComprehensive(cleanQuery, {
        inferredCountry: activeCountry,
        biasLat,
        biasLon,
        limit: 20,
        curatedMatches: localMatches,
      });
      setSuggestions(results);
      setHasSearched(true);
      if (results.length > 0) {
        handleSelect(results[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <form onSubmit={handleSearch} className="flex relative w-full items-center">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            isSelectingRef.current = false;
            setHasSearched(false);
            setQuery(e.target.value);
            setShowDropdown(true);
          }}
          placeholder={placeholder}
          aria-label="Search city, postal code, ZIP, or address"
          className="bg-black/85 border border-cyan-800/80 text-white text-xs sm:text-sm font-mono py-1.5 pl-2.5 pr-8 rounded-lg shadow-[0_0_10px_rgba(8,145,178,0.3)] backdrop-blur w-full focus:outline-none focus:border-cyan-400 transition-colors placeholder:text-gray-500"
        />
        <div className="absolute right-0 top-0 bottom-0 px-2.5 text-cyan-400 flex items-center justify-center pointer-events-none">
          {loading ? (
            <div className="w-4 h-4 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          )}
        </div>
      </form>

      {showDropdown && (suggestions.length > 0 || (hasSearched && !loading && query.trim().length > 0)) && (
        <div
          data-testid="geocoding-suggestions-dropdown"
          className="absolute top-full left-0 mt-1.5 w-full min-w-[260px] max-w-[calc(100vw-20px)] max-h-[min(420px,calc(100vh-120px))] overflow-y-auto bg-black/95 border border-cyan-800/80 rounded-xl shadow-[0_10px_35px_rgba(0,0,0,0.88)] backdrop-blur-xl z-50 divide-y divide-cyan-900/30"
        >
          <div className="px-3 py-1.5 bg-cyan-950/40 flex items-center justify-between gap-2 text-[9px] font-mono uppercase tracking-wider text-cyan-300/85 sticky top-0 backdrop-blur-md">
            <span className="truncate">
              {activeCountry
                ? `Prioritizing ${activeCountry} • Global included`
                : 'Global Search • All countries'}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {loading ? (
                <span className="text-cyan-400">Searching...</span>
              ) : (
                suggestions.length > 0 && (
                  <span data-testid="geocoding-results-count" className="text-cyan-400/80">
                    {suggestions.length} {suggestions.length === 1 ? 'result' : 'results'}
                  </span>
                )
              )}
              {autoCountry && (
                <button
                  type="button"
                  data-testid="geocoding-global-toggle"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setGlobalMode((prev) => !prev);
                  }}
                  className="px-1.5 py-0.5 rounded border border-cyan-500/40 bg-black/50 hover:bg-cyan-900/50 text-cyan-200 text-[8px] font-bold uppercase cursor-pointer"
                >
                  {activeCountry ? 'Global Only' : `Prioritize ${autoCountry}`}
                </button>
              )}
            </div>
          </div>
          {suggestions.map((sugg) => (
            <button
              type="button"
              key={sugg.id}
              data-testid="geocoding-suggestion-item"
              onClick={() => handleSelect(sugg)}
              className="w-full text-left px-3 py-2 hover:bg-cyan-900/40 transition-colors flex items-center gap-2.5 group cursor-pointer"
            >
              <span className="text-base shrink-0 select-none">{sugg.icon}</span>
              <div className="flex flex-col min-w-0 flex-1">
                <div className="flex items-center gap-1.5 justify-between">
                  <span className="text-cyan-100 font-mono text-xs truncate group-hover:text-cyan-300 font-medium">
                    {sugg.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {sugg.countryCode && (
                      <span
                        className={`text-[9px] font-mono uppercase px-1 py-0.5 rounded border font-bold ${
                          activeCountry && sugg.countryCode === activeCountry
                            ? 'bg-cyan-900/70 text-cyan-200 border-cyan-400/60'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        {sugg.countryCode}
                      </span>
                    )}
                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                        sugg.category === 'postal'
                          ? 'bg-sky-950/80 text-sky-300 border-sky-500/50'
                          : sugg.category === 'ski_resort'
                            ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/50'
                            : sugg.category === 'lake'
                              ? 'bg-blue-950/80 text-blue-300 border-blue-500/50'
                              : sugg.category === 'mountain'
                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
                                : 'bg-slate-900 text-gray-400 border-gray-700'
                      }`}
                    >
                      {getCategoryLabel(sugg.category)}
                    </span>
                  </div>
                </div>
                {sugg.context && (
                  <span className="text-gray-400 font-mono text-[10px] truncate mt-0.5">
                    {sugg.context}
                  </span>
                )}
              </div>
            </button>
          ))}
          {suggestions.length === 0 && hasSearched && !loading && (
            <div className="px-3 py-3 text-center text-[11px] font-mono text-gray-400">
              No matching locations found for &ldquo;{query.trim()}&rdquo;.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export default GeocodingSearch;
