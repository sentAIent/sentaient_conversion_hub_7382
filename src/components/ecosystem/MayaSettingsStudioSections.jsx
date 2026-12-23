import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Play,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Volume2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  AVATAR_BODY_POSES,
  AVATAR_FACIAL_EXPRESSIONS,
} from '../../services/mayaAvatarControls';
import {
  BUILT_IN_DIRECTOR_SCENES,
  INTRO_TEMPLATE_TOKENS,
  buildDynamicIntroMessage,
  parseAvatarIdentity,
} from '../../services/mayaStudioProfiles';

function getCategoryBadge(preset) {
  if (!preset) return { label: 'AI Guide', cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' };
  const sc = preset.styleCategory || preset.category;
  if (preset.category === 'professional' || preset.enterpriseRecommended) {
    return { label: 'Executive', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/45' };
  }
  if (preset.category === 'lifestyle') {
    return preset.lifestyleGroup === 'sports'
      ? { label: 'Active', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/45' }
      : { label: 'Everyday', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45' };
  }
  if (sc === 'robot' || preset.category === 'robot') {
    return { label: 'Robot', cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45' };
  }
  if (sc === 'species' || preset.category === 'species') {
    return { label: 'Species', cls: 'bg-rose-500/20 text-rose-200 border-rose-400/45' };
  }
  if (sc === 'anime' || preset.category === 'anime') {
    return { label: 'Anime', cls: 'bg-purple-500/20 text-purple-200 border-purple-400/45' };
  }
  return { label: 'AI & Art', cls: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/45' };
}

export function AvatarThumbnailPreviewModal({
  presets = [],
  previewId = null,
  activeId = '',
  onChangePreviewId,
  onSelectAvatar,
}) {
  const index = previewId ? presets.findIndex((p) => p.id === previewId) : -1;
  const preset = index >= 0 ? presets[index] : null;

  useEffect(() => {
    if (!preset) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onChangePreviewId?.(null);
      } else if (e.key === 'ArrowLeft' && presets.length > 1) {
        e.preventDefault();
        onChangePreviewId?.(presets[(index - 1 + presets.length) % presets.length].id);
      } else if (e.key === 'ArrowRight' && presets.length > 1) {
        e.preventDefault();
        onChangePreviewId?.(presets[(index + 1) % presets.length].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preset, index, presets, onChangePreviewId]);

  if (!preset) return null;
  const identity = parseAvatarIdentity(preset);
  const badge = getCategoryBadge(preset);
  const isSelected = activeId === preset.id;

  return (
    <div
      data-testid="avatar-preview-lightbox"
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3"
      onClick={() => onChangePreviewId?.(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Preview ${identity.fullName}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-cyan-400/40 bg-[#070f24] text-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold ${badge.cls}`}>
              {preset.badge || badge.label}
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {index + 1} / {presets.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChangePreviewId?.(null)}
            aria-label="Close avatar preview"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative flex items-center justify-center bg-gradient-to-b from-slate-900 via-[#0d1736] to-[#050814] h-64 px-10">
          {presets.length > 1 && (
            <button
              type="button"
              onClick={() => onChangePreviewId?.(presets[(index - 1 + presets.length) % presets.length].id)}
              aria-label="Previous avatar"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/80 border border-white/20 text-white hover:border-cyan-300 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <div className="w-52 h-52 rounded-2xl overflow-hidden border-2 border-cyan-400/45 shadow-2xl bg-slate-900 flex items-center justify-center">
            {preset.thumbnailUrl ? (
              <img
                src={preset.thumbnailUrl}
                alt={identity.fullName}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <Sparkles className="w-12 h-12 text-cyan-300" />
            )}
          </div>
          {presets.length > 1 && (
            <button
              type="button"
              onClick={() => onChangePreviewId?.(presets[(index + 1) % presets.length].id)}
              aria-label="Next avatar"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/80 border border-white/20 text-white hover:border-cyan-300 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-3.5 space-y-2.5">
          <div>
            <div className="text-sm font-bold text-white leading-snug">{identity.fullName}</div>
            <div className="text-[11px] text-cyan-200/85 mt-0.5">{identity.roleTitle}</div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-300">
              <Volume2 className="w-3 h-3 text-cyan-300" />
              {preset.defaultVoice || 'Aoede'}
            </span>
            <button
              type="button"
              data-testid="avatar-lightbox-select-btn"
              onClick={() => {
                onSelectAvatar?.(preset.id);
                onChangePreviewId?.(null);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                isSelected
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
              }`}
            >
              {isSelected ? (
                <>
                  <Check className="w-3 h-3" /> Active
                </>
              ) : (
                'Select & Load Avatar'
              )}
            </button>
          </div>
          <div className="text-[9px] text-center text-slate-500 font-mono">
            Browse with ← / → keys without loading 3D models
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProminentAvatarDrawerPanel({
  avatarUrl,
  presets = [],
  isLightTheme = false,
  onSelectAvatar,
  onClose,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryTab, setCategoryTab] = useState('all');
  const [previewId, setPreviewId] = useState(null);

  const counts = useMemo(() => {
    const all = presets.length;
    const everyday = presets.filter((p) => p.category === 'lifestyle' && p.lifestyleGroup !== 'sports').length;
    const sports = presets.filter((p) => p.category === 'lifestyle' && p.lifestyleGroup === 'sports').length;
    const pro = presets.filter((p) => p.category === 'professional' || p.enterpriseRecommended).length;
    const robot = presets.filter((p) => (p.styleCategory || p.category) === 'robot').length;
    const species = presets.filter((p) => (p.styleCategory || p.category) === 'species').length;
    const anime = presets.filter((p) => (p.styleCategory || p.category) === 'anime').length;
    const ai = presets.filter((p) => {
      const sc = p.styleCategory || p.category;
      return sc === 'ai' || sc === 'hologram-orb' || sc === 'sculpture';
    }).length;
    return { all, everyday, sports, pro, robot, species, anime, ai };
  }, [presets]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return presets.filter((av) => {
      const isPro = av.category === 'professional' || av.enterpriseRecommended;
      const isLife = av.category === 'lifestyle';
      const sc = av.styleCategory || av.category;
      if (categoryTab === 'everyday' && !(isLife && av.lifestyleGroup !== 'sports')) return false;
      if (categoryTab === 'sports' && !(isLife && av.lifestyleGroup === 'sports')) return false;
      if (categoryTab === 'pro' && !isPro) return false;
      if (categoryTab === 'robot' && sc !== 'robot') return false;
      if (categoryTab === 'species' && sc !== 'species') return false;
      if (categoryTab === 'anime' && sc !== 'anime') return false;
      if (categoryTab === 'ai' && !(sc === 'ai' || sc === 'hologram-orb' || sc === 'sculpture')) return false;
      if (!q) return true;
      return `${av.name || ''} ${av.subtitle || ''} ${av.badge || ''} ${sc || ''}`.toLowerCase().includes(q);
    });
  }, [presets, categoryTab, searchQuery]);

  return (
    <div
      data-testid="maya-prominent-avatar-drawer"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden border-b ${
        isLightTheme ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-[#070f24] border-white/10 text-white'
      }`}
    >
      <div
        className={`shrink-0 px-3 py-2 border-b flex items-center justify-between gap-2 ${
          isLightTheme ? 'border-slate-200 bg-white' : 'border-white/10 bg-[#0b1530]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isLightTheme ? 'text-indigo-700' : 'text-cyan-300'}`}>
            Select 3D Avatar &amp; Style
          </span>
          <span className="text-[10px] font-mono text-slate-400">({filtered.length})</span>
        </div>
        <button
          type="button"
          onClick={() => onClose?.()}
          className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
        >
          <Check className="w-3 h-3" /> Done
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, robot, species, role..."
              className={`w-full pl-6 pr-2 py-1 rounded-lg border text-[11px] outline-none ${
                isLightTheme
                  ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  : 'bg-black/45 border-white/15 text-white placeholder:text-slate-400 focus:border-cyan-400/60'
              }`}
            />
          </div>
          {filtered.length > 0 && (
            <button
              type="button"
              data-testid="maya-avatar-quick-preview-btn"
              onClick={() => setPreviewId(filtered[0].id)}
              className="px-2 py-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-200 text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              title="Browse enlarged portraits without loading 3D models"
            >
              <ZoomIn className="w-3 h-3" />
              <span>Quick Preview</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'pro', label: `Executives (${counts.pro})` },
            { id: 'everyday', label: `Everyday (${counts.everyday})` },
            { id: 'sports', label: `Active (${counts.sports})` },
            { id: 'robot', label: `Robots (${counts.robot})` },
            { id: 'species', label: `Species (${counts.species})` },
            { id: 'anime', label: `Anime (${counts.anime})` },
            { id: 'ai', label: `AI & Art (${counts.ai})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`maya-avatar-tab-${tab.id}`}
              onClick={() => setCategoryTab(tab.id)}
              className={`px-2 py-0.5 rounded-full border text-[9px] font-bold cursor-pointer transition ${
                categoryTab === tab.id
                  ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                  : isLightTheme
                  ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  : 'bg-white/[0.05] border-white/15 text-slate-300 hover:border-cyan-400/45'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pr-0.5">
          {filtered.map((av) => {
            const avId = parseAvatarIdentity(av);
            const avBadge = getCategoryBadge(av);
            const isSelected = avatarUrl === av.id;
            return (
              <div
                key={av.id}
                className={`relative rounded-xl border p-1.5 transition flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-cyan-500/20 border-cyan-300 text-white shadow'
                    : isLightTheme
                    ? 'bg-white border-slate-200 text-slate-800 hover:border-cyan-400'
                    : 'bg-white/[0.04] border-white/10 text-slate-200 hover:border-cyan-400/50 hover:bg-white/[0.08]'
                }`}
              >
                <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-900 border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAvatar?.(av.id);
                      onClose?.();
                    }}
                    className="w-full h-full block cursor-pointer"
                    aria-label={`Select ${avId.fullName}`}
                  >
                    {av.thumbnailUrl ? (
                      <img
                        src={av.thumbnailUrl}
                        alt={avId.fullName}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-indigo-500/20">
                        <Sparkles className="w-5 h-5 text-cyan-300" />
                      </div>
                    )}
                  </button>
                  <button
                    type="button"
                    data-testid="avatar-zoom-btn"
                    aria-label={`Enlarge preview of ${avId.fullName}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewId(av.id);
                    }}
                    className="absolute top-1 right-1 w-6 h-6 rounded-md bg-slate-950/75 hover:bg-cyan-400 hover:text-slate-950 border border-white/25 text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <ZoomIn className="w-3 h-3" />
                  </button>
                  <span className={`absolute bottom-1 left-1 px-1 py-0 rounded text-[8px] font-mono border backdrop-blur-sm ${avBadge.cls}`}>
                    {avBadge.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectAvatar?.(av.id);
                    onClose?.();
                  }}
                  className="text-left min-w-0 cursor-pointer"
                >
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-[10px] font-bold truncate flex-1">{avId.fullName}</span>
                    {isSelected && <Check className="w-3 h-3 text-cyan-300 shrink-0" />}
                  </div>
                  <div className="text-[9px] text-slate-400 truncate">{avId.roleTitle}</div>
                </button>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-3 text-center text-[11px] text-slate-400">
              No avatars matched &ldquo;{searchQuery}&rdquo;.
            </div>
          )}
        </div>
      </div>

      <AvatarThumbnailPreviewModal
        presets={filtered}
        previewId={previewId}
        activeId={avatarUrl}
        onChangePreviewId={setPreviewId}
        onSelectAvatar={(id) => {
          onSelectAvatar?.(id);
          onClose?.();
        }}
      />
    </div>
  );
}

export function ProminentAvatarSwitcherBar({
  avatarUrl,
  presets,
  selectedPreset,
  isLightTheme = false,
  onSelectAvatar,
  isOpen,
  onToggleOpen,
  renderDrawerExternally = false,
}) {
  const identity = parseAvatarIdentity(selectedPreset);
  const badge = getCategoryBadge(selectedPreset);

  return (
    <div
      className={`shrink-0 border-b z-20 ${
        isLightTheme
          ? 'bg-white/95 border-slate-200 text-slate-900'
          : 'bg-gradient-to-r from-[#0e1936] via-[#0b1530] to-[#101c3b] border-cyan-400/25 text-white'
      }`}
    >
      <div className="px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-full p-0.5 bg-gradient-to-tr from-cyan-400 via-indigo-400 to-amber-300 shrink-0 shadow">
            <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 flex items-center justify-center">
              {selectedPreset?.thumbnailUrl ? (
                <img
                  src={selectedPreset.thumbnailUrl}
                  alt={identity.fullName}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Sparkles className="w-4 h-4 text-cyan-300" />
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                data-testid="maya-active-avatar-name"
                className={`text-xs font-bold truncate ${isLightTheme ? 'text-slate-900' : 'text-white'}`}
              >
                {identity.fullName}
              </span>
              <span className={`px-1.5 py-0 rounded-full border text-[9px] font-mono font-bold shrink-0 ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
            <div
              className={`text-[10px] truncate ${isLightTheme ? 'text-slate-600' : 'text-cyan-200/85'}`}
              title={identity.roleTitle}
            >
              {identity.roleTitle}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="maya-prominent-avatar-switcher"
          aria-expanded={isOpen}
          onClick={onToggleOpen}
          className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-bold tracking-wide inline-flex items-center gap-1 shrink-0 cursor-pointer transition shadow-sm ${
            isOpen
              ? 'bg-cyan-400 text-slate-950 border-cyan-200'
              : 'bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-100 border-cyan-400/55'
          }`}
        >
          <span>{isOpen ? 'Close' : 'Switch Avatar'}</span>
          <span>{isOpen ? '▴' : '▾'}</span>
        </button>
      </div>

      {!renderDrawerExternally && isOpen && (
        <div className="max-h-72 overflow-hidden flex flex-col">
          <ProminentAvatarDrawerPanel
            avatarUrl={avatarUrl}
            presets={presets}
            isLightTheme={isLightTheme}
            onSelectAvatar={onSelectAvatar}
            onClose={onToggleOpen}
          />
        </div>
      )}
    </div>
  );
}

export function MayaSettingsStudioSections({
  avatarUrl,
  selectedPreset,
  effectiveConfig,
  bodyPose,
  onChangeBodyPose,
  emotion,
  onChangeEmotion,
  expressionIntensity,
  onChangeExpressionIntensity,
  voiceRate,
  onChangeVoiceRate,
  voicePitch,
  onChangeVoicePitch,
  introTemplate,
  onSaveIntroTemplate,
  autoSpeakIntro,
  onToggleAutoSpeakIntro,
  onTestSpeakText,
  profilesState,
  onCaptureProfile,
  onApplyProfile,
  onSetDefaultProfile,
  onDuplicateProfile,
  onDeleteProfile,
  onExportProfiles,
  onImportProfiles,
  onResetPose,
}) {
  const [sceneName, setSceneName] = useState('');
  const [sceneScope, setSceneScope] = useState('avatar');
  const [draftIntro, setDraftIntro] = useState(introTemplate || '');
  const [importError, setImportError] = useState('');
  const [savedToast, setSavedToast] = useState('');

  React.useEffect(() => {
    setDraftIntro(introTemplate || '');
  }, [introTemplate, avatarUrl]);

  const previewIntro = useMemo(
    () =>
      buildDynamicIntroMessage({
        avatarPreset: selectedPreset,
        effectiveConfig,
        customIntroTemplate: draftIntro,
      }),
    [selectedPreset, effectiveConfig, draftIntro]
  );

  const handleSaveScene = () => {
    const label = sceneName.trim() || `${parseAvatarIdentity(selectedPreset).firstName} Studio Scene`;
    onCaptureProfile({
      name: label,
      scope: sceneScope,
      introMessageTemplate: draftIntro.trim(),
    });
    setSceneName('');
    setSavedToast(`Saved "${label}"`);
    window.setTimeout(() => setSavedToast(''), 2200);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setImportError('');
        onImportProfiles(String(reader.result || ''));
        setSavedToast('Imported Studio Scenes');
        window.setTimeout(() => setSavedToast(''), 2200);
      } catch (err) {
        setImportError(err?.message || 'Could not import JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const profiles = Array.isArray(profilesState?.profiles) ? profilesState.profiles : [];
  const defaultGlobalId = profilesState?.defaultProfileId || null;
  const defaultForThisAvatarId = profilesState?.perAvatarDefaults?.[avatarUrl] || null;

  return (
    <div className="space-y-3 pt-2 border-t border-white/10">
      {/* 1. Saved Studio Scenes & Director Presets */}
      <div
        data-testid="maya-studio-profiles-section"
        className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-950/65 to-slate-950/80 border border-indigo-400/30 space-y-2"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-200 font-bold">
              Saved Studio Scenes &amp; Profiles
            </div>
            <div className="text-[10px] text-slate-400">
              Save body pose, dragged limbs, expression, intro message, voice &amp; lighting
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onExportProfiles}
              title="Export all saved scenes as JSON"
              className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-[9px] font-mono text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-2.5 h-2.5" /> Export
            </button>
            <label
              title="Import saved scenes JSON"
              className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-[9px] font-mono text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-2.5 h-2.5" /> Import
              <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <input
            type="text"
            data-testid="maya-scene-name-input"
            value={sceneName}
            onChange={(e) => setSceneName(e.target.value)}
            placeholder="Scene name (e.g. Warm Morning Host)..."
            className="flex-1 min-w-[140px] px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-[11px] text-white placeholder:text-slate-400"
          />
          <select
            value={sceneScope}
            onChange={(e) => setSceneScope(e.target.value)}
            aria-label="Scene Scope"
            className="px-1.5 py-1 rounded-lg bg-black/50 border border-white/15 text-[10px] text-slate-200"
          >
            <option value="avatar">This Avatar</option>
            <option value="global">All Avatars</option>
          </select>
          <button
            type="button"
            data-testid="maya-save-scene-btn"
            onClick={handleSaveScene}
            className="px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Save className="w-3 h-3" /> Save Scene
          </button>
        </div>

        {savedToast && (
          <div className="text-[10px] text-emerald-300 font-mono">✓ {savedToast}</div>
        )}
        {importError && (
          <div className="text-[10px] text-rose-300 font-mono">{importError}</div>
        )}

        {profiles.length > 0 && (
          <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
            {profiles.map((prof) => {
              const isDefForAvatar = defaultForThisAvatarId === prof.id;
              const isGlobalDef = defaultGlobalId === prof.id;
              return (
                <div
                  key={prof.id}
                  className="px-2 py-1.5 rounded-lg bg-black/35 border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-white truncate">{prof.name}</span>
                      {(isDefForAvatar || isGlobalDef) && (
                        <span className="px-1 rounded bg-amber-500/25 border border-amber-400/50 text-[8px] font-mono text-amber-200 shrink-0">
                          {isDefForAvatar ? 'AVATAR DEFAULT' : 'DEFAULT'}
                        </span>
                      )}
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">
                      {prof.bodyPoseId.replace(/_/g, ' ')} • {prof.expressionId} • {prof.lightingPreset}
                      {prof.rigPoseSnapshot ? ' • custom limb pose' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onApplyProfile(prof)}
                      className="px-2 py-0.5 rounded bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/40 text-cyan-100 text-[9px] font-bold cursor-pointer"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetDefaultProfile(prof.id, prof.scope === 'avatar' ? avatarUrl : null)}
                      title={prof.scope === 'avatar' ? 'Set as default for this avatar' : 'Set as global default'}
                      className={`p-1 rounded border cursor-pointer ${
                        isDefForAvatar || isGlobalDef
                          ? 'bg-amber-400/25 border-amber-300/60 text-amber-200'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-amber-200'
                      }`}
                    >
                      <Star className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProfile(prof.id)}
                      title="Duplicate scene"
                      className="p-1 rounded bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 cursor-pointer"
                    >
                      <Copy className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(prof.id)}
                      title="Delete scene"
                      className="p-1 rounded bg-white/5 hover:bg-rose-500/25 border border-white/10 text-slate-400 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="space-y-1 pt-1">
          <div className="text-[9px] font-mono uppercase text-slate-400">One-Click Director Scenes</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
            {BUILT_IN_DIRECTOR_SCENES.map((scene) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => onApplyProfile(scene)}
                title={scene.description}
                className="px-2 py-1.5 rounded-lg bg-white/[0.05] hover:bg-indigo-500/25 border border-white/10 hover:border-indigo-400/50 text-left transition cursor-pointer"
              >
                <div className="text-[10px] font-bold text-white truncate">{scene.name}</div>
                <div className="text-[8px] text-indigo-200/80 truncate">{scene.lightingPreset} • {scene.responseStyle}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Body Posture & 12-Pose Library */}
      <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase text-cyan-300 font-bold">
            Body Posture &amp; Pose Library (12)
          </span>
          <button
            type="button"
            onClick={onResetPose}
            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-[9px] font-mono text-slate-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" /> Reset Natural
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
          {AVATAR_BODY_POSES.map((pose) => {
            const active = bodyPose === pose.id;
            return (
              <button
                key={pose.id}
                type="button"
                data-testid={`maya-settings-pose-${pose.id}`}
                onClick={() => onChangeBodyPose(pose.id)}
                title={pose.description}
                className={`px-2 py-1.5 rounded-lg border text-left transition cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-cyan-500/25 border-cyan-300 text-white font-bold'
                    : 'bg-black/30 border-white/10 text-slate-300 hover:border-cyan-400/40'
                }`}
              >
                <span className="text-sm leading-none">{pose.icon}</span>
                <span className="text-[10px] truncate">{pose.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Facial Expression & Presence */}
      <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase text-pink-300 font-bold">
            Default Facial Expression
          </span>
          <span className="text-[10px] font-mono text-slate-300">
            Intensity: {Number(expressionIntensity).toFixed(2)}×
          </span>
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          {AVATAR_FACIAL_EXPRESSIONS.map((expr) => (
            <button
              key={expr.id}
              type="button"
              onClick={() => onChangeEmotion(expr.id)}
              title={expr.label}
              className={`px-1.5 py-1 rounded-lg border text-xs cursor-pointer transition inline-flex items-center gap-1 ${
                emotion === expr.id
                  ? 'bg-pink-500/30 border-pink-300 text-white font-bold'
                  : 'bg-black/30 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span>{expr.emoji}</span>
              <span className="text-[9px]">{expr.label}</span>
            </button>
          ))}
        </div>
        <input
          type="range"
          min="0.6"
          max="1.35"
          step="0.05"
          aria-label="Expression Intensity"
          value={expressionIntensity}
          onChange={(e) => onChangeExpressionIntensity(Number(e.target.value))}
          className="w-full accent-pink-400 cursor-pointer"
        />
      </div>

      {/* 4. Dynamic Intro Message Designer & Voice Fine-Tuning */}
      <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
            Dynamic Intro Message &amp; Voice Tuning
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onTestSpeakText(previewIntro)}
              className="px-2 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/50 text-emerald-100 text-[9px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-2.5 h-2.5" /> Speak Intro
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftIntro('');
                onSaveIntroTemplate('');
              }}
              className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-300 text-[9px] cursor-pointer"
            >
              Reset Dynamic
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {INTRO_TEMPLATE_TOKENS.map((t) => (
            <button
              key={t.token}
              type="button"
              onClick={() => {
                const next = `${draftIntro}${draftIntro && !draftIntro.endsWith(' ') ? ' ' : ''}${t.token}`;
                setDraftIntro(next);
                onSaveIntroTemplate(next);
              }}
              className="px-1.5 py-0.5 rounded bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/35 text-cyan-200 text-[9px] font-mono cursor-pointer"
            >
              +{t.token}
            </button>
          ))}
        </div>

        <textarea
          rows={2}
          data-testid="maya-intro-template-input"
          value={draftIntro}
          onChange={(e) => setDraftIntro(e.target.value)}
          onBlur={() => onSaveIntroTemplate(draftIntro)}
          placeholder="Leave blank for automatic character-aware greeting, or write custom text with {{name}}, {{role}}, {{app}}..."
          className="w-full px-2 py-1.5 rounded-lg bg-black/50 border border-white/15 text-[11px] text-white placeholder:text-slate-400 resize-y"
        />

        <div
          data-testid="maya-intro-live-preview"
          className="px-2.5 py-1.5 rounded-lg bg-emerald-950/35 border border-emerald-400/25 text-[10px] text-emerald-100 leading-relaxed"
        >
          <span className="font-mono uppercase text-[8px] text-emerald-300/80 block mb-0.5">
            Live Intro Preview
          </span>
          {previewIntro}
        </div>

        <label className="flex items-center justify-between gap-3 py-1 text-[11px] text-slate-300 cursor-pointer select-none">
          <span>Auto-speak intro message when switching avatars</span>
          <span className="relative inline-flex items-center shrink-0">
            <input
              type="checkbox"
              role="switch"
              aria-label="Auto-speak intro message when switching avatars"
              checked={autoSpeakIntro}
              onChange={(e) => onToggleAutoSpeakIntro(e.target.checked)}
              className="sr-only peer"
            />
            <span className="w-9 h-5 bg-slate-700 rounded-full peer peer-checked:bg-emerald-500 transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
          </span>
        </label>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <label className="space-y-1">
            <span className="flex items-center justify-between text-[10px] text-slate-300 font-mono">
              <span>Voice Speed</span>
              <span>{Number(voiceRate).toFixed(2)}×</span>
            </span>
            <input
              type="range"
              min="0.8"
              max="1.25"
              step="0.02"
              aria-label="Voice Speed"
              value={voiceRate}
              onChange={(e) => onChangeVoiceRate(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </label>
          <label className="space-y-1">
            <span className="flex items-center justify-between text-[10px] text-slate-300 font-mono">
              <span>Voice Pitch</span>
              <span>{Number(voicePitch).toFixed(2)}×</span>
            </span>
            <input
              type="range"
              min="0.85"
              max="1.15"
              step="0.01"
              aria-label="Voice Pitch"
              value={voicePitch}
              onChange={(e) => onChangeVoicePitch(Number(e.target.value))}
              className="w-full accent-indigo-400 cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
