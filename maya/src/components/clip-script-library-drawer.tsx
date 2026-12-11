'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  CLIP_SCRIPT_TONES,
  getScriptToneById,
  type ClipScriptToneId,
} from '@/lib/avatar-clip-studio';
import {
  AVATAR_TALENT_ROLES,
  CLIP_CHANNEL_PROFILES,
  CLIP_SCRIPT_CATEGORIES,
  DEFAULT_MERGE_VARS,
  applyGlobalToneToAllTemplates,
  generateAbHookVariants,
  getChannelProfileById,
  getTalentRoleById,
  hydrateScriptTemplate,
  loadLibraryTonePreferences,
  renderTemplateWithTone,
  resolveTemplateEffectiveTone,
  saveLibraryTonePreferences,
  searchScriptLibrary,
  type AvatarTalentRoleId,
  type ClipChannelId,
  type ClipLibraryTonePreferences,
  type ClipScriptCategoryId,
  type ClipScriptMergeVars,
  type ClipScriptTemplate,
} from '@/lib/clip-studio-library';

export interface ScriptTemplateSelectionPayload {
  template: ClipScriptTemplate;
  hydratedScript: string;
  baseHydratedScript: string;
  toneId: ClipScriptToneId;
  directorPrompt: string;
  roleId: AvatarTalentRoleId;
  channelId: ClipChannelId;
  cta: string;
  mergeVars: ClipScriptMergeVars;
}

interface ClipScriptLibraryDrawerProps {
  isOpen: boolean;
  onClose?: () => void;
  embedded?: boolean;
  initialRoleId?: string;
  initialChannelId?: string;
  initialGlobalTone?: ClipScriptToneId;
  initialMergeVars?: ClipScriptMergeVars;
  onSelectTemplate: (payload: ScriptTemplateSelectionPayload) => void;
}

export default function ClipScriptLibraryDrawer({
  isOpen,
  onClose,
  embedded = false,
  initialRoleId = 'all',
  initialChannelId = 'all',
  initialGlobalTone,
  initialMergeVars,
  onSelectTemplate,
}: ClipScriptLibraryDrawerProps) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<ClipScriptCategoryId | 'all'>('all');
  const [roleFilter, setRoleFilter] = useState<AvatarTalentRoleId | 'all'>('all');
  const [channelFilter, setChannelFilter] = useState<ClipChannelId | 'all'>('all');
  const [mergeVars, setMergeVars] = useState<ClipScriptMergeVars>({
    ...DEFAULT_MERGE_VARS,
    ...initialMergeVars,
  });
  const [tonePrefs, setTonePrefs] = useState<ClipLibraryTonePreferences>(() => loadLibraryTonePreferences());

  useEffect(() => {
    if (isOpen) {
      setRoleFilter('all');
      setChannelFilter('all');
      const loaded = loadLibraryTonePreferences();
      setTonePrefs(
        initialGlobalTone && !Object.keys(loaded.templateOverrides).length && loaded.globalTone === 'original'
          ? { globalTone: initialGlobalTone, templateOverrides: {} }
          : loaded
      );
      if (initialMergeVars) {
        setMergeVars((prev) => ({ ...prev, ...initialMergeVars }));
      }
    }
  }, [isOpen]);
  const [selectedId, setSelectedId] = useState<string>('mkt_brand_origin');
  const [activeHookIdx, setActiveHookIdx] = useState<number>(-1);

  const matches = useMemo(
    () =>
      searchScriptLibrary({
        query,
        categoryId,
        roleId: roleFilter,
        channelId: channelFilter,
      }),
    [query, categoryId, roleFilter, channelFilter]
  );

  const renderedTemplatesMap = useMemo(
    () => applyGlobalToneToAllTemplates(matches, mergeVars, tonePrefs.globalTone, tonePrefs.templateOverrides),
    [matches, mergeVars, tonePrefs]
  );

  const selectedTemplate = useMemo(
    () => matches.find((t) => t.id === selectedId) || matches[0] || null,
    [matches, selectedId]
  );

  const selectedEffectiveTone = useMemo(
    () =>
      selectedTemplate
        ? resolveTemplateEffectiveTone(selectedTemplate.id, tonePrefs)
        : { toneId: tonePrefs.globalTone, source: 'global' as const },
    [selectedTemplate, tonePrefs]
  );

  const renderedSelected = useMemo(() => {
    if (!selectedTemplate) return null;
    return (
      renderedTemplatesMap[selectedTemplate.id] ||
      renderTemplateWithTone(selectedTemplate, mergeVars, selectedEffectiveTone.toneId)
    );
  }, [selectedTemplate, renderedTemplatesMap, mergeVars, selectedEffectiveTone.toneId]);

  const hookVariants = useMemo(() => {
    if (!selectedTemplate) return [];
    return generateAbHookVariants(
      selectedTemplate.script,
      selectedTemplate.roleId,
      mergeVars,
      selectedEffectiveTone.toneId
    );
  }, [selectedTemplate, mergeVars, selectedEffectiveTone.toneId]);

  const previewScript =
    activeHookIdx >= 0 && hookVariants[activeHookIdx]
      ? hookVariants[activeHookIdx].script
      : renderedSelected?.script || '';

  const metrics = useMemo(
    () => renderedSelected?.metrics || { wordCount: 0, estimatedSec: 0, pacingLabel: 'Ideal Social', hookScore: 70, hookFeedback: '', hasActionTags: false },
    [renderedSelected]
  );

  if (!embedded && !isOpen) return null;

  const updateVar = (key: keyof ClipScriptMergeVars, val: string) => {
    setMergeVars((prev) => ({ ...prev, [key]: val }));
  };

  const updateTonePrefs = (updater: (prev: ClipLibraryTonePreferences) => ClipLibraryTonePreferences) => {
    setTonePrefs((prev) => saveLibraryTonePreferences(updater(prev)));
  };

  const handleSetGlobalTone = (nextTone: ClipScriptToneId) => {
    setActiveHookIdx(-1);
    updateTonePrefs((prev) => ({ ...prev, globalTone: nextTone }));
  };

  const handleApplyGlobalToAllClearOverrides = () => {
    setActiveHookIdx(-1);
    updateTonePrefs((prev) => ({ globalTone: prev.globalTone, templateOverrides: {} }));
  };

  const handleResetAllLibraryTones = () => {
    setActiveHookIdx(-1);
    updateTonePrefs(() => ({ globalTone: 'original', templateOverrides: {} }));
  };

  const handleSetIndividualTone = (templateId: string, nextTone: ClipScriptToneId) => {
    setActiveHookIdx(-1);
    updateTonePrefs((prev) => {
      const nextOverrides = { ...prev.templateOverrides };
      if (nextTone === prev.globalTone) {
        delete nextOverrides[templateId];
      } else {
        nextOverrides[templateId] = nextTone;
      }
      return { ...prev, templateOverrides: nextOverrides };
    });
  };

  const handleLoadSelected = () => {
    if (!selectedTemplate || !renderedSelected) return;
    const pickedChannel =
      channelFilter !== 'all' ? channelFilter : selectedTemplate.recommendedChannels[0] || 'social_short';
    onSelectTemplate({
      template: selectedTemplate,
      hydratedScript: previewScript,
      baseHydratedScript: renderedSelected.baseScript,
      toneId: selectedEffectiveTone.toneId,
      directorPrompt: selectedTemplate.directorPrompt,
      roleId: selectedTemplate.roleId,
      channelId: pickedChannel,
      cta: mergeVars.cta?.trim() || selectedTemplate.defaultCta,
      mergeVars,
    });
  };

  const customOverrideCount = Object.keys(tonePrefs.templateOverrides).length;
  const globalToneMeta = getScriptToneById(tonePrefs.globalTone);

  const innerContent = (
    <div className="flex flex-col h-full max-h-[88vh] w-full bg-slate-950/95 text-white rounded-2xl border border-cyan-500/35 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900/90">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-cyan-300" />
          <h3 className="text-sm font-extrabold tracking-tight">
            Pro Script & Scenario Library
          </h3>
          <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[10px] font-mono text-cyan-200">
            {matches.length} scripts ready
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveHookIdx(-1);
              }}
              placeholder="Search business, baby, graduation, holiday, sms..."
              className="pl-7 pr-3 py-1.5 w-60 sm:w-72 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-400 outline-none focus:border-cyan-400"
            />
          </div>
          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Script Library"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category & Filter Strip */}
      <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-900/60 space-y-2">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setCategoryId('all');
              setActiveHookIdx(-1);
            }}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer border ${
              categoryId === 'all'
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            All 12 Scenarios
          </button>
          {CLIP_SCRIPT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryId(cat.id);
                setActiveHookIdx(-1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer border ${
                categoryId === cat.id
                  ? 'bg-indigo-500/30 border-indigo-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="flex items-center gap-2 text-[10px] font-mono text-slate-300">
            <span className="shrink-0 text-amber-300">AI ROLE:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
            >
              <option value="all">All 10 Avatar Roles</option>
              {AVATAR_TALENT_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.emoji} {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-[10px] font-mono text-slate-300">
            <span className="shrink-0 text-cyan-300">CHANNEL:</span>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as any)}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
            >
              <option value="all">All 12 Channels</option>
              {CLIP_CHANNEL_PROFILES.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.emoji} {ch.label} ({ch.aspectRatio})
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Global All-Templates Tone Control */}
        <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="text-cyan-300 font-bold">ALL TEMPLATES TONE:</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-100">
                All {matches.length} templates → {globalToneMeta.label}
              </span>
              {customOverrideCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200">
                  {customOverrideCount} custom
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {customOverrideCount > 0 && (
                <button
                  type="button"
                  onClick={handleApplyGlobalToAllClearOverrides}
                  className="px-2 py-0.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-[10px] font-bold text-cyan-100 cursor-pointer"
                >
                  Apply {globalToneMeta.shortLabel} to All
                </button>
              )}
              {(tonePrefs.globalTone !== 'original' || customOverrideCount > 0) && (
                <button
                  type="button"
                  onClick={handleResetAllLibraryTones}
                  className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-semibold text-slate-200 cursor-pointer"
                >
                  ↺ Reset All
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {CLIP_SCRIPT_TONES.map((t) => {
              const active = tonePrefs.globalTone === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSetGlobalTone(t.id)}
                  title={`Apply ${t.shortLabel} tone to all templates in library`}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer border transition ${
                    active
                      ? 'bg-cyan-500/30 border-cyan-400 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Body Split: Templates List + Live Variable Hydrator & A/B Hook Preview */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left List */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-800 overflow-y-auto p-2.5 space-y-1.5 max-h-60 lg:max-h-none">
          {matches.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              No templates matched those filters — clear search or switch scenario.
            </div>
          ) : (
            matches.map((tpl) => {
              const role = getTalentRoleById(tpl.roleId);
              const isSelected = selectedTemplate?.id === tpl.id;
              const eff = resolveTemplateEffectiveTone(tpl.id, tonePrefs);
              const effMeta = getScriptToneById(eff.toneId);
              const renderedPreview = renderedTemplatesMap[tpl.id]?.script || tpl.script;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(tpl.id);
                    setActiveHookIdx(-1);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-600 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{tpl.title}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                          eff.source === 'individual'
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : eff.toneId !== 'original'
                            ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                            : 'bg-slate-950 border-slate-700 text-slate-400'
                        }`}
                      >
                        {effMeta.emoji} {effMeta.shortLabel}
                        {eff.source === 'individual' ? ' • Custom' : ''}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-cyan-200">
                        {tpl.aspectRatio}
                      </span>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-300/80 truncate mt-1">
                    {renderedPreview.replace(/\[[^\]]+\]\s*/g, '')}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-400">
                    <span>{role.emoji} {role.label}</span>
                    <span>•</span>
                    <span>{tpl.tags.slice(0, 3).join(', ')}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail + Merge Vars + Preview */}
        <div className="lg:col-span-7 overflow-y-auto p-3.5 space-y-3 bg-slate-950/70">
          {selectedTemplate && (
            <>
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400 mb-1.5">
                  Personalize Merge Variables (Auto-Fills Script Live)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={mergeVars.recipient || ''}
                    onChange={(e) => updateVar('recipient', e.target.value)}
                    placeholder="Recipient (e.g. Sarah)"
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    value={mergeVars.brand || ''}
                    onChange={(e) => updateVar('brand', e.target.value)}
                    placeholder="Brand (e.g. sentAIent)"
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    value={mergeVars.product || ''}
                    onChange={(e) => updateVar('product', e.target.value)}
                    placeholder="Product / Offer"
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    value={mergeVars.company || ''}
                    onChange={(e) => updateVar('company', e.target.value)}
                    placeholder="Recipient Company"
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    value={mergeVars.milestone || ''}
                    onChange={(e) => updateVar('milestone', e.target.value)}
                    placeholder="Milestone / Occasion win"
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    value={mergeVars.cta || ''}
                    onChange={(e) => updateVar('cta', e.target.value)}
                    placeholder="CTA (e.g. tap link below)"
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* A/B Hooks Switcher */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-mono uppercase text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Hook Angle Variants
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300">
                    {metrics.wordCount} words • ~{metrics.estimatedSec}s • Hook {metrics.hookScore}/99
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveHookIdx(-1)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      activeHookIdx === -1
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    Original Template
                  </button>
                  {hookVariants.map((hv, idx) => (
                    <button
                      key={hv.id}
                      type="button"
                      onClick={() => setActiveHookIdx(idx)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        activeHookIdx === idx
                          ? 'bg-pink-500/25 border-pink-400 text-pink-100'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {hv.badge}
                    </button>
                  ))}
                </div>
              </div>

              {/* Individual Per-Template Tone Control */}
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase text-amber-300 font-bold">
                    This Template Tone ({selectedEffectiveTone.source === 'individual' ? 'Individual Override' : `Inherits ${globalToneMeta.shortLabel}`})
                  </span>
                  {selectedEffectiveTone.source === 'individual' && (
                    <button
                      type="button"
                      onClick={() => handleSetIndividualTone(selectedTemplate.id, tonePrefs.globalTone)}
                      className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-semibold text-cyan-200 cursor-pointer"
                    >
                      Match All ({globalToneMeta.shortLabel})
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {CLIP_SCRIPT_TONES.map((t) => {
                    const active = selectedEffectiveTone.toneId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSetIndividualTone(selectedTemplate.id, t.id)}
                        title={t.description}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer transition ${
                          active
                            ? selectedEffectiveTone.source === 'individual'
                              ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                              : 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                            : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Hydrated Script Preview */}
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                  <span>SUBJECT: {renderedSelected?.emailSubject || hydrateScriptTemplate(selectedTemplate.emailSubject, mergeVars)}</span>
                  <span className="text-cyan-300">
                    {selectedTemplate.recommendedChannels
                      .map((cid) => getChannelProfileById(cid).emoji)
                      .join(' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {previewScript}
                </p>
                <div className="text-[10px] text-indigo-300">
                  <strong>Director Cue:</strong> {selectedTemplate.directorPrompt}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {!embedded && onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLoadSelected}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-110 text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  {embedded ? <Check className="w-3.5 h-3.5" /> : <Wand2 className="w-3.5 h-3.5" />}
                  Load Script & Choreography into Studio
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) return innerContent;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-[170] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md"
    >
      <div className="w-full max-w-4xl">{innerContent}</div>
    </div>
  );
}
