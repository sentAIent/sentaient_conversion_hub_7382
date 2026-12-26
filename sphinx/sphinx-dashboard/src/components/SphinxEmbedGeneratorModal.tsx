"use client";
import React, { useMemo, useState } from 'react';
import { X, Copy, Check, ExternalLink, Code2 } from 'lucide-react';
import {
  PRESET_META,
  EMBED_ACCENT_COLORS,
  generateSphinxEmbedSnippets,
  SphinxEmbedPreset,
  SphinxEmbedMode,
  SphinxEmbedPosition,
} from '../lib/embed/sphinxEmbedConfig';

interface SphinxEmbedGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCenter: { lat: number; lon: number };
  homeLocation: { lat: number; lon: number; name: string } | null;
}

export const SphinxEmbedGeneratorModal: React.FC<SphinxEmbedGeneratorModalProps> = ({
  isOpen,
  onClose,
  currentCenter,
  homeLocation,
}) => {
  const [preset, setPreset] = useState<SphinxEmbedPreset>('all');
  const [mode, setMode] = useState<SphinxEmbedMode>('map');
  const [position, setPosition] = useState<SphinxEmbedPosition>('bottom-right');
  const [accentColor, setAccentColor] = useState<string>('#06b6d4');
  const [siteName, setSiteName] = useState<string>('SPHINX Live');
  const [locSource, setLocSource] = useState<'visitor' | 'center' | 'home'>('visitor');
  const [copiedKey, setCopiedKey] = useState<'script' | 'iframe' | null>(null);
  const [showInlinePreview, setShowInlinePreview] = useState(false);

  const isLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const hostOrigin =
    typeof window !== 'undefined' && !isLocal
      ? window.location.origin
      : 'https://sentaient.com';

  const snippets = useMemo(() => {
    const loc =
      locSource === 'home' && homeLocation
        ? { lat: homeLocation.lat, lon: homeLocation.lon, label: homeLocation.name }
        : locSource === 'center'
          ? { lat: currentCenter.lat, lon: currentCenter.lon, label: 'Pinned Sector' }
          : { lat: null, lon: null, label: '' };
    return generateSphinxEmbedSnippets(
      { preset, mode, position, accentColor, siteName, ...loc },
      hostOrigin
    );
  }, [preset, mode, position, accentColor, siteName, locSource, homeLocation, currentCenter, hostOrigin]);

  if (!isOpen) return null;

  const queryPart = snippets.directUrl.includes('?') ? `?${snippets.directUrl.split('?')[1]}` : '';
  const previewUrl =
    isLocal && typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname.startsWith('/sphinx') ? '/sphinx/embed/' : '/embed/'}${queryPart}`
      : snippets.directUrl;

  const copyText = (key: 'script' | 'iframe', text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div
      data-testid="sphinx-embed-generator-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md font-mono"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#060d1b] border border-cyan-500/60 rounded-2xl shadow-2xl text-slate-100 flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/40">
          <div className="flex items-center gap-2">
            <Code2 size={18} className="text-cyan-400" />
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">EMBED SPHINX WIDGET</h2>
              <p className="text-[10px] text-gray-400">Drop-in floating launcher (&lt;script&gt;) or inline &lt;iframe&gt; for any site</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 cursor-pointer">
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          {/* Preset Selector */}
          <div className="space-y-1.5">
            <label className="text-[10px] text-gray-400 uppercase font-bold">Default Focus Preset</label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_META.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  title={p.description}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    preset === p.id
                      ? 'bg-cyan-500 text-black border-cyan-400'
                      : 'bg-white/5 text-gray-300 border-white/10 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Layout Mode & Corner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-400 uppercase font-bold">Layout Mode</label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode('map')}
                  className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    mode === 'map' ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-gray-400'
                  }`}
                >
                  Map + Brief
                </button>
                <button
                  type="button"
                  onClick={() => setMode('compact')}
                  className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    mode === 'compact' ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-gray-400'
                  }`}
                >
                  Compact Only
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-400 uppercase font-bold">Floating Launcher Corner</label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPosition('bottom-right')}
                  className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    position === 'bottom-right' ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-gray-400'
                  }`}
                >
                  Bottom Right
                </button>
                <button
                  type="button"
                  onClick={() => setPosition('bottom-left')}
                  className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    position === 'bottom-left' ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-gray-400'
                  }`}
                >
                  Bottom Left
                </button>
              </div>
            </div>
          </div>

          {/* Default Location */}
          <div className="space-y-1.5">
            <label className="text-[10px] text-gray-400 uppercase font-bold">Default Location</label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setLocSource('visitor')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  locSource === 'visitor' ? 'bg-emerald-950 border-emerald-400 text-emerald-200' : 'bg-white/5 border-white/10 text-gray-300'
                }`}
              >
                Visitor Sets Own Location (Recommended)
              </button>
              <button
                type="button"
                onClick={() => setLocSource('center')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  locSource === 'center' ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-gray-300'
                }`}
              >
                Current Map Center
              </button>
              {homeLocation && (
                <button
                  type="button"
                  onClick={() => setLocSource('home')}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    locSource === 'home' ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-gray-300'
                  }`}
                >
                  Home: {homeLocation.name}
                </button>
              )}
            </div>
          </div>

          {/* Accent Color & Widget Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-400 uppercase font-bold">Accent Color</label>
              <div className="flex gap-1.5">
                {EMBED_ACCENT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setAccentColor(c.hex)}
                    title={c.name}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      accentColor === c.hex ? 'border-white scale-110' : 'border-transparent opacity-75'
                    }`}
                    style={{ background: c.hex }}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-400 uppercase font-bold">Widget Title</label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                maxLength={60}
                className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white text-xs"
              />
            </div>
          </div>

          {/* Script Snippet */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-cyan-300 uppercase font-bold">1. Floating Launcher Script (like Maya)</span>
              <button
                type="button"
                onClick={() => copyText('script', snippets.scriptSnippet)}
                className="px-2 py-0.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'script' ? <Check size={11} /> : <Copy size={11} />}
                <span>{copiedKey === 'script' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-2.5 rounded-lg bg-black/70 border border-white/10 text-[10px] text-emerald-200 overflow-x-auto whitespace-pre-wrap break-all">
              {snippets.scriptSnippet}
            </pre>
          </div>

          {/* Iframe Snippet */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-cyan-300 uppercase font-bold">2. Direct Inline Iframe (like MindWave)</span>
              <button
                type="button"
                onClick={() => copyText('iframe', snippets.iframeSnippet)}
                className="px-2 py-0.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'iframe' ? <Check size={11} /> : <Copy size={11} />}
                <span>{copiedKey === 'iframe' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-2.5 rounded-lg bg-black/70 border border-white/10 text-[10px] text-sky-200 overflow-x-auto whitespace-pre-wrap break-all">
              {snippets.iframeSnippet}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowInlinePreview((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg border font-bold text-xs cursor-pointer transition-colors ${
                showInlinePreview
                  ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                  : 'bg-white/5 hover:bg-white/10 border-white/15 text-gray-200'
              }`}
            >
              {showInlinePreview ? 'Hide Live Preview' : 'Toggle Live Preview'}
            </button>
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs flex items-center gap-1.5"
            >
              <span>Open Live Preview</span>
              <ExternalLink size={12} />
            </a>
          </div>

          {showInlinePreview && (
            <div className="rounded-xl overflow-hidden border border-cyan-500/40 bg-black/70">
              <iframe
                src={previewUrl}
                title="SPHINX Live Embed Preview"
                allow="geolocation"
                className="w-full h-[460px] border-0 block"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SphinxEmbedGeneratorModal;
