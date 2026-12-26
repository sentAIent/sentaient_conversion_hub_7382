import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../../hooks/useModalOverlaySync';
import {
  X,
  Sliders,
  Bot,
  KeyRound,
  Bell,
  ShieldAlert,
  Sparkles,
  Download,
  Trash2,
  RotateCcw,
  Pause,
  RotateCw,
  Check,
  ExternalLink,
  AlertTriangle,
  LogOut,
  LogIn,
  MousePointer2,
  Palette,
  Lock,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { usePassport } from '../../context/PassportContext';
import {
  MAYA_COLOR_THEMES,
  loadMayaTheme,
  saveMayaTheme,
  resetMayaTheme,
  loadModalitySettings,
  saveModalitySettings,
  loadMayaMemories,
  clearMayaMemories,
} from '../../services/mayaEngine';
import {
  getSafeModeOverride,
  isSafePerformanceMode,
  setSafePerformanceModeOverride,
} from '../../utils/devicePerformance';
import {
  loadUserPreferences,
  saveUserPreferences,
  resetUserPreferences,
  getLocalStorageSummary,
  exportUserDataBundle,
  clearAnalyticsLocalData,
  nukeAllLocalData,
  DEFAULT_CURSOR_PREFS,
  DEFAULT_PAGE_TINT,
  PAGE_TINT_SWATCHES,
  RAINBOW_SWATCH_BG,
  PAGE_TINT_EVENT,
  resolveAccountTintKey,
  loadAccountPageTint,
  saveAccountPageTint,
  sanitizePageTintPrefs,
} from '../../services/userPreferences';
import { getOrCreateAbAssignment } from '../../services/abExperiments';
import { notify } from '../../utils/notify';
import {
  CURSOR_SHAPES,
  CURSOR_COLOR_SWATCHES,
  buildCursorSvg,
} from './GlobalCustomCursor';

const TABS = [
  { id: 'experience', label: 'Experience & Display', icon: Sliders },
  { id: 'cursor', label: 'Mouse & Cursor', icon: MousePointer2 },
  { id: 'maya', label: 'Maya AI & Voice', icon: Bot },
  { id: 'account', label: 'Account & Passport', icon: KeyRound },
  { id: 'audio', label: 'Audio & Alerts', icon: Bell },
  { id: 'privacy', label: 'Privacy & Data', icon: ShieldAlert, dangerAccent: true },
];

const GRAPHICS_OPTIONS = [
  { id: 'auto', label: 'Auto', desc: 'Adaptive GPU scaling' },
  { id: 'ultra', label: 'Ultra', desc: 'Full shaders & bloom' },
  { id: 'balanced', label: 'Balanced', desc: 'Smooth 60fps target' },
  { id: 'performance', label: 'Performance', desc: 'Battery & low-power' },
];

const RING_ROTATION_OPTIONS = [
  { id: 'ccw', label: 'Counterclockwise', desc: 'Wave passes counter-clockwise', icon: RotateCcw },
  { id: 'paused', label: 'Paused (0°)', desc: 'Centered & stationary', icon: Pause },
  { id: 'cw', label: 'Clockwise', desc: 'Wave passes clockwise around ring', icon: RotateCw },
];

function SettingToggleRow({ title, description, checked, onChange, badge }) {
  return (
    <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-colors">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">{title}</span>
          {badge && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider bg-[#60A9FF]/15 text-[#60A9FF] border border-[#60A9FF]/30">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full transition-all duration-200 cursor-pointer border ${
          checked
            ? 'bg-[#60A9FF]/80 border-[#60A9FF] shadow-[0_0_12px_rgba(96,169,255,0.45)]'
            : 'bg-slate-800 border-white/15'
        }`}
      >
        <span
          className={`block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </div>
  );
}

export default function EcosystemSettingsModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const auth = useAuth();
  const currentUser = auth?.currentUser;
  const logout = auth?.logout;
  const { passport, signInPassport, signOutPassport } = usePassport();

  const [activeTab, setActiveTab] = useState('experience');

  useModalOverlaySync(isOpen);
  const [prefs, setPrefs] = useState(loadUserPreferences);
  const lastActiveRingDirRef = useRef(prefs.ringRotationDirection === 'ccw' ? 'ccw' : 'cw');
  const [modality, setModality] = useState(loadModalitySettings);
  const [mayaTheme, setMayaTheme] = useState(loadMayaTheme);
  const [memoryCount, setMemoryCount] = useState(() => loadMayaMemories().length);
  const accountKey = resolveAccountTintKey(currentUser, passport);
  const isLoggedInForTint = Boolean(accountKey);
  const [pageTint, setPageTint] = useState(() => {
    if (!accountKey) return { ...DEFAULT_PAGE_TINT };
    if (currentUser?.preferences?.pageTint) return sanitizePageTintPrefs(currentUser.preferences.pageTint);
    return loadAccountPageTint(accountKey) || sanitizePageTintPrefs(loadUserPreferences().pageTint);
  });
  const [safeModeOverride, setSafeModeOverride] = useState(() => getSafeModeOverride());
  const [safeModeActive, setSafeModeActive] = useState(() => isSafePerformanceMode());
  const [tourSeconds, setTourSeconds] = useState(() => {
    const abPause = getOrCreateAbAssignment().autoTourPauseSeconds || 8;
    try {
      const savedRaw = window.localStorage.getItem('sentient_tour_seconds');
      if (!savedRaw) return abPause;
      const saved = parseInt(savedRaw, 10);
      return Number.isFinite(saved) && saved >= 3 && saved <= 60 ? saved : abPause;
    } catch {
      return abPause;
    }
  });
  const [storageSummary, setStorageSummary] = useState(getLocalStorageSummary);
  const [statusNotice, setStatusNotice] = useState('Saved automatically');
  const [confirmNukeOpen, setConfirmNukeOpen] = useState(false);
  const [isNuking, setIsNuking] = useState(false);
  const [exportedFlag, setExportedFlag] = useState(false);
  const [passportEmail, setPassportEmail] = useState('');
  const [passportError, setPassportError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    setPassportError('');
    setPrefs(loadUserPreferences());
    setModality(loadModalitySettings());
    setMayaTheme(loadMayaTheme());
    setMemoryCount(loadMayaMemories().length);
    setStorageSummary(getLocalStorageSummary());
    setSafeModeOverride(getSafeModeOverride());
    setSafeModeActive(isSafePerformanceMode());
    setConfirmNukeOpen(false);
    setExportedFlag(false);
    setStatusNotice('Saved automatically');
    if (accountKey) {
      const nextTint = currentUser?.preferences?.pageTint
        ? sanitizePageTintPrefs(currentUser.preferences.pageTint)
        : loadAccountPageTint(accountKey) || sanitizePageTintPrefs(loadUserPreferences().pageTint);
      setPageTint(nextTint);
    } else {
      setPageTint({ ...DEFAULT_PAGE_TINT });
    }

    const onTintChanged = (ev) => {
      if (accountKey && ev?.detail?.tint) {
        setPageTint(sanitizePageTintPrefs(ev.detail.tint));
      }
    };
    const onSafeModeChanged = (ev) => {
      setSafeModeOverride(getSafeModeOverride());
      setSafeModeActive(
        typeof ev?.detail?.enabled === 'boolean' ? ev.detail.enabled : isSafePerformanceMode()
      );
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener(PAGE_TINT_EVENT, onTintChanged);
    window.addEventListener('sentaient:safe-mode-change', onSafeModeChanged);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(PAGE_TINT_EVENT, onTintChanged);
      window.removeEventListener('sentaient:safe-mode-change', onSafeModeChanged);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, accountKey, currentUser]);

  if (!isOpen || typeof document === 'undefined') return null;

  const updatePref = (patch, message = 'Saved automatically') => {
    const next = saveUserPreferences(patch);
    setPrefs(next);
    setStorageSummary(getLocalStorageSummary());
    setStatusNotice(message);
  };

  const updatePageTint = (patch, message = 'Page color tint updated') => {
    if (!isLoggedInForTint) return;
    const next = saveAccountPageTint(accountKey, sanitizePageTintPrefs({ ...pageTint, ...patch }));
    setPageTint(next);
    setPrefs(loadUserPreferences());
    setStorageSummary(getLocalStorageSummary());
    setStatusNotice(message);
    if (currentUser?.uid && db) {
      setDoc(doc(db, 'users', currentUser.uid), { preferences: { pageTint: next } }, { merge: true }).catch(() => {});
    }
  };

  const cursorPrefs = { ...DEFAULT_CURSOR_PREFS, ...(prefs.cursor || {}) };

  const updateCursorPref = (patch, message = 'Cursor updated') => {
    updatePref({ cursor: { ...cursorPrefs, ...patch } }, message);
  };

  const renderCursorPreview = (shapeKey, sizeClass = 'w-6 h-6') => {
    const imageUrl = CURSOR_SHAPES[shapeKey]?.imageUrl;
    if (imageUrl) {
      return (
        <img
          src={imageUrl}
          alt={CURSOR_SHAPES[shapeKey]?.name || shapeKey}
          className={`${sizeClass} object-contain`}
        />
      );
    }
    if (shapeKey === 'default') {
      return <MousePointer2 className={sizeClass} style={{ color: cursorPrefs.color }} />;
    }
    const svg = buildCursorSvg(shapeKey, cursorPrefs.color, cursorPrefs.secondaryColor, cursorPrefs.opacity);
    if (!svg) return null;
    return (
      <img
        src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`}
        alt={CURSOR_SHAPES[shapeKey]?.name || shapeKey}
        className={`${sizeClass} object-contain`}
      />
    );
  };

  const updateModalityPref = (patch) => {
    const next = saveModalitySettings(patch);
    setModality(next);
    setStatusNotice('Maya modality updated');
  };

  const handleTourSecondsChange = (val) => {
    const clamped = Math.max(3, Math.min(60, Number(val) || 8));
    setTourSeconds(clamped);
    try {
      if (window.AutoTourManager?.setSeconds) {
        window.AutoTourManager.setSeconds(clamped);
      } else {
        window.localStorage.setItem('sentient_tour_seconds', String(clamped));
      }
    } catch {
      // ignore
    }
    setStatusNotice(`Auto-tour dwell set to ${clamped}s`);
  };

  const handleConfirmNuke = async () => {
    setIsNuking(true);
    await nukeAllLocalData();
  };

  const handlePassportActivate = (e) => {
    e.preventDefault();
    const trimmed = passportEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setPassportError('Please enter a valid email address.');
      return;
    }
    setPassportError('');
    signInPassport({ email: trimmed });
    setPassportEmail('');
    setStorageSummary(getLocalStorageSummary());
    setStatusNotice('Universal Passport activated');
    notify({
      title: 'Universal Passport Activated',
      message: `Shared wallet linked to ${trimmed}.`,
      tone: 'success',
    });
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className={`fixed inset-0 z-[130] flex items-center justify-center ${MODAL_BACKDROP_CLASS} p-3 sm:p-6 animate-fadeIn transition-colors duration-200`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ecosystem-settings-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[88dvh] flex flex-col rounded-2xl bg-[#070d1b]/95 border border-white/15 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.88),0_0_50px_rgba(96,169,255,0.16)] text-white overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 bg-white/[0.02]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/sentaient_logo_final.png"
              alt="sentAIent"
              className="h-5 sm:h-6 w-auto object-contain drop-shadow-[0_0_8px_rgba(96,169,255,0.45)] shrink-0"
            />
            <div className="h-4 w-px bg-white/15 shrink-0" />
            <div className="min-w-0">
              <h2 id="ecosystem-settings-title" className="text-sm sm:text-base font-bold text-white truncate">
                Settings &amp; Privacy
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Sidebar Tabs + Content */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* Sidebar Navigation */}
          <nav
            aria-label="Settings Categories"
            className="sm:w-52 shrink-0 border-b sm:border-b-0 sm:border-r border-white/10 bg-white/[0.02] p-2 sm:p-3 flex sm:flex-col gap-1 overflow-x-auto"
          >
            {TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer text-left ${
                    isActive
                      ? tab.dangerAccent
                        ? 'bg-rose-500/15 text-rose-200 border border-rose-400/40 shadow-[0_0_16px_rgba(244,63,94,0.16)]'
                        : 'bg-[#60A9FF]/15 text-white border border-[#60A9FF]/45 shadow-[0_0_16px_rgba(96,169,255,0.18)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.06] border border-transparent'
                  }`}
                >
                  <TabIcon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? tab.dangerAccent
                          ? 'text-rose-300'
                          : 'text-[#60A9FF]'
                        : tab.dangerAccent
                        ? 'text-rose-400/70'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Main Tab Content */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            {activeTab === 'experience' && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#60A9FF] font-semibold">
                      Graphics Fidelity
                    </span>
                    <span className="text-[11px] text-slate-400">Active: {prefs.graphicsQuality.toUpperCase()}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {GRAPHICS_OPTIONS.map((opt) => {
                      const selected = prefs.graphicsQuality === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePref({ graphicsQuality: opt.id }, `Render quality: ${opt.label}`)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white shadow-[0_0_14px_rgba(96,169,255,0.22)]'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white">Auto-Tour Station Dwell Time</div>
                      <div className="text-xs text-slate-400">
                        Duration paused at each world during guided tours.
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#60A9FF]/15 border border-[#60A9FF]/35 text-xs font-mono font-bold text-[#B8D9FF]">
                      {tourSeconds}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={60}
                    value={tourSeconds}
                    onChange={(e) => handleTourSecondsChange(e.target.value)}
                    className="w-full accent-[#60A9FF] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>3s Rapid</span>
                    <span>8s Standard</span>
                    <span>60s Deep Explore</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#60A9FF] font-semibold">
                      Ring of Logos Rotation
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Active:{' '}
                      {(prefs.ringRotationDirection || 'cw') === 'paused'
                        ? 'PAUSED (0°)'
                        : (prefs.ringRotationDirection || 'cw') === 'ccw'
                          ? 'COUNTERCLOCKWISE'
                          : 'CLOCKWISE'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {RING_ROTATION_OPTIONS.map((opt) => {
                      const selected = (prefs.ringRotationDirection || 'cw') === opt.id;
                      const DirIcon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const currentDir = prefs.ringRotationDirection || 'cw';
                            if (opt.id === 'paused' && currentDir === 'paused') {
                              const resumeDir = lastActiveRingDirRef.current || 'cw';
                              updatePref({ ringRotationDirection: resumeDir }, `Logo ring rotation: ${resumeDir === 'ccw' ? 'Counterclockwise' : 'Clockwise'}`);
                              return;
                            }
                            if (opt.id === 'cw' || opt.id === 'ccw') {
                              lastActiveRingDirRef.current = opt.id;
                            } else if (currentDir === 'cw' || currentDir === 'ccw') {
                              lastActiveRingDirRef.current = currentDir;
                            }
                            updatePref({ ringRotationDirection: opt.id }, `Logo ring rotation: ${opt.label}`);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                            selected
                              ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white shadow-[0_0_14px_rgba(96,169,255,0.22)]'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                              selected
                                ? 'bg-[#60A9FF]/25 border-[#60A9FF]/60 text-[#B8D9FF]'
                                : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            <DirIcon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{opt.label}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate">{opt.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3D Graphics & Performance Mode */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-white">3D Graphics & Performance Mode</div>
                        <div className="text-xs text-slate-400">
                          Synced live with the bottom-left Safe Mode / HD pill.
                        </div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase ${
                        safeModeActive
                          ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                          : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          safeModeActive ? 'bg-amber-400' : 'bg-cyan-400'
                        }`}
                      />
                      Running: {safeModeActive ? 'Safe Mode' : 'Full HD'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: 'auto', label: 'Auto', desc: 'Auto-detects mobile/tablet & <=8GB' },
                      { id: 'safe', label: 'Safe Mode', desc: 'Lighter GPU/RAM, crisp 1.35x + half-res Bloom' },
                      { id: 'hd', label: 'Full HD', desc: 'Max 1.5x Retina + full 8-level Bloom' },
                    ].map((opt) => {
                      const selected = safeModeOverride === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const enabled = setSafePerformanceModeOverride(opt.id);
                            setSafeModeOverride(opt.id);
                            setSafeModeActive(enabled);
                            setStatusNotice(`Graphics mode: ${opt.label}`);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white shadow-[0_0_14px_rgba(96,169,255,0.22)]'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Page Color Tint (Logged-In Setting) */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Palette className="w-4 h-4 text-[#60A9FF] shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-white">Page Color Tint</div>
                        <div className="text-xs text-slate-400">
                          Apply a custom color wash across every page in the hub.
                        </div>
                      </div>
                    </div>
                    {isLoggedInForTint && (
                      <button
                        type="button"
                        role="switch"
                        aria-label="Enable Page Color Tint"
                        aria-checked={pageTint.enabled}
                        onClick={() => updatePageTint({ enabled: !pageTint.enabled }, pageTint.enabled ? 'Page color tint disabled' : 'Page color tint enabled')}
                        className={`relative shrink-0 w-11 h-6 rounded-full transition-all duration-200 cursor-pointer border ${
                          pageTint.enabled
                            ? 'bg-[#60A9FF]/80 border-[#60A9FF] shadow-[0_0_12px_rgba(96,169,255,0.45)]'
                            : 'bg-slate-800 border-white/15'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                            pageTint.enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {isLoggedInForTint ? (
                    <div className="space-y-3 pt-2 border-t border-white/10">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-slate-300">Tint Color</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            aria-label="Settings Page Color Tint Picker"
                            value={pageTint.color}
                            onChange={(e) => updatePageTint({ color: e.target.value, rainbow: false, enabled: true })}
                            className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0"
                          />
                          <span className="text-xs font-mono text-[#B8D9FF]">
                            {pageTint.rainbow ? 'RAINBOW' : pageTint.color}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {PAGE_TINT_SWATCHES.map((hex) => {
                          const active = pageTint.enabled && !pageTint.rainbow && pageTint.color.toUpperCase() === hex.toUpperCase();
                          return (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updatePageTint({ color: hex, rainbow: false, enabled: true })}
                              aria-label={`Select page tint ${hex}`}
                              title={hex}
                              style={{ backgroundColor: hex }}
                              className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                                active ? 'ring-2 ring-white scale-110 border-white' : 'border-white/25'
                              }`}
                            />
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => updatePageTint({ rainbow: true, enabled: true }, 'Page color tint: Rainbow Cycle')}
                          aria-label="Select Rainbow cycling tint"
                          title="Rainbow Cycle"
                          style={{ background: RAINBOW_SWATCH_BG }}
                          className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                            pageTint.enabled && pageTint.rainbow ? 'ring-2 ring-white scale-110 border-white' : 'border-white/25'
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300 font-medium">Intensity</span>
                          <span className="px-2 py-0.5 rounded bg-[#60A9FF]/15 border border-[#60A9FF]/30 text-[11px] font-mono text-[#B8D9FF]">
                            {Math.round(pageTint.intensity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          aria-label="Settings page tint intensity"
                          min={0.05}
                          max={1.0}
                          step={0.01}
                          value={pageTint.intensity}
                          onChange={(e) => updatePageTint({ intensity: Number(e.target.value), enabled: true })}
                          className="w-full accent-[#60A9FF] cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          {[
                            { id: 'ambient', label: 'Atmospheric' },
                            { id: 'color', label: 'Color Grade' },
                            { id: 'soft-light', label: 'Soft Glow' },
                          ].map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => updatePageTint({ mode: m.id, enabled: true })}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                pageTint.mode === m.id
                                  ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white'
                                  : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => updatePageTint({ ...DEFAULT_PAGE_TINT, enabled: false }, 'Page color tint reset')}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                        <Lock className="w-3.5 h-3.5 text-[#60A9FF] shrink-0 mt-0.5" />
                        <span>
                          Log in or activate your Passport to save a custom Page Color Tint in Settings. Live preview is available anytime from the bottom-left palette picker on any page.
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose?.();
                            navigate('/login');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#60A9FF]/20 hover:bg-[#60A9FF]/30 border border-[#60A9FF]/50 text-xs font-semibold text-[#B8D9FF] hover:text-white cursor-pointer transition-colors"
                        >
                          Sign In
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('account')}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer transition-colors"
                        >
                          Passport
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <SettingToggleRow
                  title="Reduced Motion & Comfort"
                  description="Softens animated UI transitions and camera acceleration cues."
                  checked={prefs.reducedMotion}
                  onChange={(val) => updatePref({ reducedMotion: val })}
                />

                <SettingToggleRow
                  title="Command Palette Shortcut"
                  description="Enable quick keyboard launch for Explore Apps across the hub."
                  badge="⌘K / Ctrl+K"
                  checked={prefs.enableCommandPalette}
                  onChange={(val) => updatePref({ enableCommandPalette: val })}
                />
              </>
            )}

            {activeTab === 'cursor' && (
              <>
                {/* Live Active Cursor Header */}
                <div className="p-3.5 rounded-xl bg-[#60A9FF]/10 border border-[#60A9FF]/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-950/80 border border-white/15 flex items-center justify-center shrink-0">
                      {renderCursorPreview(cursorPrefs.shape, 'w-6 h-6')}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-mono uppercase tracking-wider text-[#60A9FF] font-semibold">
                        Custom Cursor · {CURSOR_SHAPES[cursorPrefs.shape]?.name || 'Tribal Sun'}
                      </div>
                      <div className="text-[11px] text-slate-300 truncate">
                        {cursorPrefs.shape === 'default'
                          ? 'Using standard system pointer'
                          : `Color ${cursorPrefs.color} · ${Math.round((cursorPrefs.opacity ?? 1) * 100)}% opacity`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updatePref({ cursor: { ...DEFAULT_CURSOR_PREFS } }, 'Cursor reset to Tribal Sun');
                      notify({
                        title: 'Cursor Reset',
                        message: 'Mouse cursor restored to Tribal Sun.',
                        tone: 'info',
                        duration: 2800,
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>

                {/* Shape Selector Grid (MindWave + Sphinx) */}
                <div className="space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#60A9FF] font-semibold">
                    Cursor Shape
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {Object.entries(CURSOR_SHAPES).map(([key, item]) => {
                      const active = cursorPrefs.shape === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => updateCursorPref({ shape: key, explicit: true }, `Cursor: ${item.name}`)}
                          className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-[#60A9FF]/15 border-[#60A9FF] text-white shadow-[0_0_16px_rgba(96,169,255,0.28)]'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="h-7 flex items-center justify-center">
                            {renderCursorPreview(key, 'w-6 h-6')}
                          </div>
                          <span className="text-[11px] font-semibold tracking-tight truncate w-full text-center">
                            {item.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary & MindWave Secondary Color + Quick Swatches */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-white">Cursor Color</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Cursor Color"
                        value={cursorPrefs.color}
                        onChange={(e) => updateCursorPref({ color: e.target.value })}
                        className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0"
                      />
                      <span className="text-xs font-mono text-[#B8D9FF]">
                        {cursorPrefs.color}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/10">
                    {CURSOR_COLOR_SWATCHES.map((hex) => {
                      const active = cursorPrefs.color.toUpperCase() === hex.toUpperCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateCursorPref({ color: hex })}
                          aria-label={`Select color ${hex}`}
                          title={hex}
                          style={{ backgroundColor: hex }}
                          className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                            active ? 'ring-2 ring-white scale-110 border-white' : 'border-white/25'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Cursor Opacity (20% - 100% + quick presets matching Sphinx) */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">Cursor Opacity</span>
                    <span className="px-2 py-0.5 rounded-lg bg-[#60A9FF]/15 border border-[#60A9FF]/35 text-xs font-mono font-bold text-[#B8D9FF]">
                      {Math.round((cursorPrefs.opacity ?? 1.0) * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[0.25, 0.5, 0.75, 1.0].map((val) => {
                      const active = Math.abs((cursorPrefs.opacity ?? 1.0) - val) < 0.04;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => updateCursorPref({ opacity: val })}
                          className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white font-bold'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {Math.round(val * 100)}%
                        </button>
                      );
                    })}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        type="button"
                        onClick={() =>
                          updateCursorPref({
                            opacity: Math.max(0.2, Math.round(((cursorPrefs.opacity ?? 1.0) - 0.1) * 10) / 10),
                          })
                        }
                        className="px-2 py-1 text-[11px] font-mono rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 cursor-pointer"
                      >
                        -10%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCursorPref({
                            opacity: Math.min(1.0, Math.round(((cursorPrefs.opacity ?? 1.0) + 0.1) * 10) / 10),
                          })
                        }
                        className="px-2 py-1 text-[11px] font-mono rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 cursor-pointer"
                      >
                        +10%
                      </button>
                    </div>
                  </div>
                </div>

                {/* MindWave Hover Complementary Color Shift */}
                <SettingToggleRow
                  title="Interactive Hover Color Shift"
                  description="Shrinks SVG cursors by 30% and shifts to the complementary accent color over clickable buttons, links, and world portals."
                  checked={cursorPrefs.hoverEffect !== false}
                  onChange={(val) => updateCursorPref({ hoverEffect: val })}
                />
              </>
            )}

            {activeTab === 'maya' && (
              <>
                <div className="space-y-2.5">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#60A9FF] font-semibold">
                    Maya Voice &amp; Transcript Controls
                  </div>
                  <SettingToggleRow
                    title="Voice Output Active"
                    description="Allow Maya to speak responses automatically in voice/avatar sessions."
                    checked={!modality.voicePaused}
                    onChange={(val) => updateModalityPref({ voicePaused: !val })}
                  />
                  <SettingToggleRow
                    title="Auto-Pause Voice When Tab Hidden"
                    description="Automatically pauses speech playback if you switch browser tabs."
                    checked={modality.autoPauseOnHidden}
                    onChange={(val) => updateModalityPref({ autoPauseOnHidden: val })}
                  />
                  <SettingToggleRow
                    title="Show Live Text Transcript"
                    description="Display real-time text captions alongside Maya avatar responses."
                    checked={!modality.textFeedHidden}
                    onChange={(val) => updateModalityPref({ textFeedHidden: !val })}
                  />
                  <SettingToggleRow
                    title="Auto-Scroll Transcript"
                    description="Keep the conversation feed scrolled to the newest message."
                    checked={!modality.textScrollPaused}
                    onChange={(val) => updateModalityPref({ textScrollPaused: !val })}
                  />
                  <SettingToggleRow
                    title="Avatar Mouth Lip-Sync"
                    description="Animate the 3D avatar mouth while speaking (turn off to keep the mouth still while voice plays)."
                    checked={modality.lipSyncEnabled !== false}
                    onChange={(val) => updateModalityPref({ lipSyncEnabled: val })}
                  />
                  <div className={`flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/10 ${modality.lipSyncEnabled === false ? 'opacity-50 pointer-events-none' : ''}`}>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">Lip-Sync Motion Intensity</div>
                      <div className="text-[11px] text-slate-400">
                        Choose Subtle, Balanced, or Expressive mouth animation while speaking.
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      {[
                        { id: 'subtle', label: 'Subtle' },
                        { id: 'balanced', label: 'Balanced' },
                        { id: 'expressive', label: 'Expressive' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={modality.lipSyncEnabled === false}
                          onClick={() => updateModalityPref({ lipSyncIntensity: opt.id })}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono cursor-pointer transition ${
                            (modality.lipSyncIntensity || 'balanced') === opt.id
                              ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100 font-bold'
                              : 'bg-black/40 border-white/15 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#60A9FF] font-semibold">
                      Maya Concierge Theme ({mayaTheme.name})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const reset = resetMayaTheme();
                        setMayaTheme(reset);
                        setStatusNotice('Maya theme reset to Obsidian');
                      }}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {MAYA_COLOR_THEMES.map((preset) => {
                      const active = mayaTheme.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            const next = saveMayaTheme(preset);
                            setMayaTheme(next);
                            setStatusNotice(`Maya theme: ${preset.name}`);
                          }}
                          className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                            active
                              ? 'border-white bg-white/15 shadow-sm'
                              : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                          }`}
                        >
                          <div
                            className="w-full h-3.5 rounded mb-1 border border-white/20"
                            style={{ background: `linear-gradient(90deg, ${preset.primary}, ${preset.accent})` }}
                          />
                          <div className="text-[10px] font-medium text-slate-200 truncate">{preset.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <div>
                    <div className="text-sm font-semibold text-white">Maya Personalization Memory</div>
                    <div className="text-xs text-slate-400">
                      {memoryCount} saved preference{memoryCount === 1 ? '' : 's'} stored locally for context continuity.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={memoryCount === 0}
                    onClick={() => {
                      clearMayaMemories();
                      setMemoryCount(0);
                      setStorageSummary(getLocalStorageSummary());
                      setStatusNotice('Maya memories cleared');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    Clear Memories
                  </button>
                </div>
              </>
            )}

            {activeTab === 'account' && (
              <>
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Authenticated Profile
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      {currentUser?.email || 'Guest Explorer Session'}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {currentUser
                        ? 'Signed in across sentAIent web experiences.'
                        : 'Sign in to sync your profile and saved sessions.'}
                    </div>
                  </div>
                  {currentUser ? (
                    <button
                      type="button"
                      onClick={async () => {
                        onClose?.();
                        if (logout) await logout();
                        navigate('/');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Log Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose?.();
                        navigate('/login');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#60A9FF]/20 hover:bg-[#60A9FF]/30 border border-[#60A9FF]/45 text-xs font-semibold text-white cursor-pointer transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" /> Sign In
                    </button>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-500/[0.08] to-sky-500/[0.08] border border-emerald-400/25 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-emerald-300 font-semibold">
                        sentAIent Universal Passport
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">
                        {passport.tier} • {passport.credits} Credits
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5">
                        {passport.user?.email
                          ? `Linked to ${passport.user.email}`
                          : 'Link an email to carry credits & access across 14+ platforms.'}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-xs font-mono font-bold text-emerald-200">
                      {passport.unlockedStacks.length} Stacks
                    </span>
                  </div>

                  {passport.isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => {
                        signOutPassport();
                        setStatusNotice('Passport unlinked locally');
                        notify({
                          title: 'Passport Unlinked',
                          message: 'Local Passport session unlinked from this browser.',
                          tone: 'info',
                        });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer transition-colors"
                    >
                      Unlink Passport
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <form noValidate onSubmit={handlePassportActivate} className="flex gap-2">
                        <input
                          type="email"
                          value={passportEmail}
                          onChange={(e) => {
                            setPassportEmail(e.target.value);
                            if (passportError) setPassportError('');
                          }}
                          placeholder="you@domain.com"
                          className={`flex-1 px-3 py-1.5 rounded-lg bg-slate-950/80 border text-xs text-white placeholder-slate-500 outline-none ${
                            passportError ? 'border-rose-400/60 focus:border-rose-400' : 'border-white/15 focus:border-emerald-400'
                          }`}
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-black text-xs font-bold cursor-pointer transition-colors"
                        >
                          Activate
                        </button>
                      </form>
                      {passportError && (
                        <p className="text-[11px] text-rose-300">{passportError}</p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'audio' && (
              <>
                <SettingToggleRow
                  title="Ambient Soundscapes & UI Audio"
                  description="Enable spatial audio beds and subtle interface interaction feedback."
                  checked={prefs.ambientAudioEnabled}
                  onChange={(val) => updatePref({ ambientAudioEnabled: val })}
                />

                <div
                  className={`p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2 ${
                    !prefs.ambientAudioEnabled ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Master Volume</span>
                    <span className="text-xs font-mono font-bold text-[#60A9FF]">{prefs.masterVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    disabled={!prefs.ambientAudioEnabled}
                    value={prefs.masterVolume}
                    onChange={(e) => updatePref({ masterVolume: Number(e.target.value) })}
                    className="w-full accent-[#60A9FF] cursor-pointer disabled:cursor-not-allowed"
                  />
                </div>

                <SettingToggleRow
                  title="Periodic Feedback Invitations"
                  description="Allow gentle reminders to rate your experience and claim free consumer gifts."
                  checked={prefs.feedbackPromptsEnabled}
                  onChange={(val) => updatePref({ feedbackPromptsEnabled: val })}
                />

                <SettingToggleRow
                  title="Anonymous Ecosystem Diagnostics"
                  description="Share crash and performance signals to improve stability and load speed."
                  checked={prefs.telemetryEnabled}
                  onChange={(val) => updatePref({ telemetryEnabled: val })}
                />
              </>
            )}

            {activeTab === 'privacy' && (
              <>
                {/* Local Storage Summary */}
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#60A9FF] font-semibold">
                        Local Browser Footprint
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {storageSummary.totalKeys} stored item{storageSummary.totalKeys === 1 ? '' : 's'} ({storageSummary.totalKB} KB) in your browser.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        exportUserDataBundle();
                        setExportedFlag(true);
                        setStatusNotice('Exported JSON archive');
                        setTimeout(() => setExportedFlag(false), 2500);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#60A9FF]/15 hover:bg-[#60A9FF]/25 border border-[#60A9FF]/40 text-xs font-semibold text-[#B8D9FF] cursor-pointer transition-colors"
                    >
                      {exportedFlag ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Download className="w-3.5 h-3.5" />}
                      <span>{exportedFlag ? 'Exported' : 'Export My Data'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    {[
                      { label: 'Passport', ...storageSummary.buckets.passport },
                      { label: 'Maya AI', ...storageSummary.buckets.maya },
                      { label: 'Analytics', ...storageSummary.buckets.analytics },
                      { label: 'Preferences', ...storageSummary.buckets.preferences },
                    ].map((b) => (
                      <div key={b.label} className="p-2 rounded-lg bg-slate-950/70 border border-white/10">
                        <div className="text-slate-400">{b.label}</div>
                        <div className="font-mono font-bold text-white mt-0.5">
                          {b.keys} key{b.keys === 1 ? '' : 's'} · {b.kb} KB
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const count = clearAnalyticsLocalData();
                        setStorageSummary(getLocalStorageSummary());
                        setStatusNotice(`Cleared ${count} analytics item(s)`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-slate-200 cursor-pointer transition-colors"
                    >
                      Clear Local Analytics
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const reset = resetUserPreferences();
                        setPrefs(reset);
                        setStorageSummary(getLocalStorageSummary());
                        setStatusNotice('Preferences reset to defaults');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-slate-200 cursor-pointer transition-colors"
                    >
                      Reset Preferences
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose?.();
                        navigate('/trust-transparency-hub');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-sky-300 cursor-pointer transition-colors"
                    >
                      <span>Trust &amp; Transparency Hub</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Danger Zone: Nuke My Data */}
                <div className="p-4 rounded-xl bg-rose-500/[0.07] border border-rose-500/35 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-rose-300 font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Danger Zone · Complete Local Wipe</span>
                      </div>
                      <h3 className="text-sm font-bold text-white mt-1">Nuke My Data</h3>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        Permanently erases all local preferences, Universal Passport tokens, Maya memories, imported GDPR/RAG archives (IndexedDB), session caches, and telemetry from this browser.
                      </p>
                    </div>
                  </div>

                  {!confirmNukeOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmNukeOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600/85 hover:bg-rose-500 border border-rose-400/50 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-all shadow-lg shadow-rose-950/50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Nuke My Data</span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-950/90 border border-rose-400/50 space-y-2.5">
                      <p className="text-xs text-rose-200 font-medium">
                        This permanently clears LocalStorage, SessionStorage, and all local IndexedDB databases and reloads the app. This cannot be undone.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isNuking}
                          onClick={handleConfirmNuke}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isNuking ? 'Wiping All Data...' : 'Confirm Permanent Wipe'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isNuking}
                          onClick={() => setConfirmNukeOpen(false)}
                          className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-[#60A9FF]" />
            <span>{statusNotice}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#60A9FF] hover:bg-[#7BB8FF] text-slate-950 text-xs font-bold cursor-pointer transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
