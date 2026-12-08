import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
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
  Check,
  ExternalLink,
  AlertTriangle,
  LogOut,
  LogIn,
} from 'lucide-react';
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
  loadUserPreferences,
  saveUserPreferences,
  resetUserPreferences,
  getLocalStorageSummary,
  exportUserDataBundle,
  clearAnalyticsLocalData,
  nukeAllLocalData,
} from '../../services/userPreferences';
import { notify } from '../../utils/notify';

const TABS = [
  { id: 'experience', label: 'Experience & 3D', icon: Sliders },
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
  const [prefs, setPrefs] = useState(loadUserPreferences);
  const [modality, setModality] = useState(loadModalitySettings);
  const [mayaTheme, setMayaTheme] = useState(loadMayaTheme);
  const [memoryCount, setMemoryCount] = useState(() => loadMayaMemories().length);
  const [tourSeconds, setTourSeconds] = useState(() => {
    try {
      const saved = parseInt(window.localStorage.getItem('sentient_tour_seconds') || '8', 10);
      return Number.isFinite(saved) && saved >= 3 && saved <= 60 ? saved : 8;
    } catch {
      return 8;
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
    setConfirmNukeOpen(false);
    setExportedFlag(false);
    setStatusNotice('Saved automatically');

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const updatePref = (patch, message = 'Saved automatically') => {
    const next = saveUserPreferences(patch);
    setPrefs(next);
    setStorageSummary(getLocalStorageSummary());
    setStatusNotice(message);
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
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-6 animate-fadeIn"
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
                      3D Render Fidelity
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
                        Duration paused at each 3D world during guided tours.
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

                <SettingToggleRow
                  title="Reduced Motion & Comfort"
                  description="Softens animated UI transitions and camera acceleration cues."
                  checked={prefs.reducedMotion}
                  onChange={(val) => updatePref({ reducedMotion: val })}
                />

                <SettingToggleRow
                  title="Command Palette Shortcut"
                  description="Enable quick keyboard launch for Explore Apps across the 3D hub."
                  badge="⌘K / Ctrl+K"
                  checked={prefs.enableCommandPalette}
                  onChange={(val) => updatePref({ enableCommandPalette: val })}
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
                  description="Share crash and performance signals to improve 3D stability and load speed."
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
