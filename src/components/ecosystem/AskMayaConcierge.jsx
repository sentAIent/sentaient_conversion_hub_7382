import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Camera,
  CameraOff,
  Paperclip,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Brain,
  BookOpen,
  AudioLines,
  Palette,
  Play,
  Square,
  MessageSquareOff,
  Copy,
  Check,
  Eye,
  RotateCcw,
  Upload,
  Maximize2,
  Minimize2,
  X,
  Compass,
  ArrowRight,
  KeyRound,
  Trash2,
  ExternalLink,
  Layers,
  Globe,
  Calendar,
  CalendarClock,
  Plug,
  Activity,
  AlertCircle,
  Clapperboard,
  Film,
  Video,
  Tv,
  Users,
  Lock,
  History,
  MoreHorizontal,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  Columns2,
} from 'lucide-react';
import { notify } from '../../utils/notify';
import {
  navigateToWorldByApp,
  controlUniverseTour,
  findEcosystemApp,
  orchestrateMultiAppGoal,
} from '../../services/ecosystemBridge';
import { usePassport, hasClipStudioAccess, hasPhotorealisticAccess } from '../../context/PassportContext';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../../hooks/useModalOverlaySync';
import analytics from '../../services/ComprehensiveAnalytics';
import {
  createMayaEmbedAnalyticsTracker,
  detectMayaEmbedSource,
  recordMayaEmbedStandaloneEvent,
} from '../../services/mayaEmbedAnalytics';
import MayaAvatarStage, { prewarmAvatarBuffers } from './MayaAvatarStage';
import {
  AvatarThumbnailPreviewModal,
  MayaSettingsStudioSections,
  ProminentAvatarDrawerPanel,
  ProminentAvatarSwitcherBar,
} from './MayaSettingsStudioSections';
import {
  buildDynamicIntroMessage,
  deleteStudioProfile,
  duplicateStudioProfile,
  exportStudioProfilesJson,
  getEffectiveIntroTemplate,
  importStudioProfilesJson,
  loadStudioProfilesState,
  parseAvatarIdentity,
  resolveActiveStudioProfile,
  saveCustomIntroTemplate,
  saveStudioProfile,
  setDefaultStudioProfile,
  updateStudioPreferences,
} from '../../services/mayaStudioProfiles';
import MayaDailyBriefingBanner from './MayaDailyBriefingBanner';
import FourVoiceCouncilStage, {
  CouncilRosterPicker,
  COUNCIL_SEATS,
  loadCouncilAvatars,
  normalizeCouncilAvatars,
  parseCouncilSpeechSegments,
  randomizeCouncilAvatars,
  saveCouncilAvatars,
} from './FourVoiceCouncilStage';
import { MayaMediaControlsBar, MayaMediaControlsDrawer } from './MayaMediaControlsPanel';
const MayaThemePickerPanel = lazy(() => import('./MayaThemePickerPanel'));
const MayaPersonalityPanel = lazy(() => import('./MayaPersonalityPanel'));
const MiAmorPlaygroundWorkspace = lazy(() => import('../mi-amor/MiAmorPlaygroundWorkspace'));
const MiAmorSplitStage = lazy(() => import('../mi-amor/MiAmorSplitStage'));
const MayaClipStudioModal = lazy(() => import('./MayaClipStudioModal'));
import {
  consumeAutopilotPendingClip,
  peekAutopilotPendingClip,
} from '../../services/clipStudioLibrary';
import { useWidgetTint } from '../../hooks/useWidgetTint';
import WidgetTintOverlay from '../ui/WidgetTintOverlay';
import { WidgetTintHeaderControl } from '../ui/WidgetTintControls';
import {
  CLIP_EMOJI_PALETTE,
  CONVERSATIONAL_VOICE_STYLE_PROMPT,
  CompositedClipRecorder,
  buildSubtitleCuesFromSpeech,
  createClipProject,
  exportClipToSocialPlatform,
  getActiveActionAtTime,
  insertEmojiOnTimeline,
  saveClipToInbox,
  stripScriptActionTags,
  syncSubtitlesFromScript,
  triggerBlobDownload,
} from '../../services/mayaClipStudio';
import {
  compileBlueprintToClipProject,
  generateDirectedBlueprint,
  generateDirectedSeries,
  saveBlueprintToClipVaultAndAutopilot,
} from '../../services/mayaClipCatalogDirector';
import {
  PERSONALITY_CHANGE_EVENT,
  analyzeConversationTurn,
  buildAvatarProgressBriefing,
  buildConversationalQuestionPrompt,
  buildPersonalityContextForAvatar,
  computePersonalityReport,
  loadPersonalityEvaluation,
  recordConversationObservation,
  savePersonalityEvaluation,
} from '../../services/mayaPersonalityEvaluation';
import { sanitizeMayaViewMode, useAdaptiveMayaLayout } from '../../hooks/useAdaptiveMayaLayout';
import {
  MAYA_AVATAR_PRESETS,
  getMayaAvatarPreset,
  MAYA_PERSONAS,
  MAYA_WORKFLOWS,
  MAYA_VOICES,
  MAYA_COLOR_THEMES,
  RESPONSE_STYLES,
  CEFR_LEVELS,
  SUPPORTED_LANGUAGES,
  MAYA_THEME_EVENT,
  MAYA_EXPLAIN_APP_EVENT,
  FEATURED_EXPLORE_APP_IDS,
  APP_FEATURE_BRIEFINGS,
  getAppFeatureBriefing,
  loadSelectedAvatar,
  saveSelectedAvatar,
  loadModalitySettings,
  saveModalitySettings,
  loadMayaTheme,
  saveMayaTheme,
  resetMayaTheme,
  hexToRgba,
  getContrastText,
  loadMayaMemories,
  saveMayaMemory,
  deleteMayaMemory,
  clearMayaMemories,
  loadKnowledgeBase,
  saveKnowledgeEntry,
  toggleKnowledgeEntry,
  deleteKnowledgeEntry,
  resetKnowledgeBase,
  loadPronunciations,
  savePronunciationRule,
  togglePronunciationRule,
  deletePronunciationRule,
  resetPronunciations,
  reconcileMayaActions,
  sendMayaTurn,
  transcribeAudioBlob,
  evaluateBargeIn,
  captureVisionFrame,
  prewarmSpeechVoices,
  sharedMayaVoicePlayer,
} from '../../services/mayaEngine';
import {
  WEBSITE_LIVE_AVATAR_PROVIDERS,
  loadWebsiteLiveAvatarConfig,
  saveWebsiteLiveAvatarConfig,
  requestWebsiteLiveAvatarSession,
} from '../../services/photorealisticAvatar';
import {
  MAYA_SITE_CONFIG_EVENT,
  loadSentaientSiteConfig,
  resolveWidgetConfig,
} from '../../services/mayaWidgetConfig';
import {
  MAYA_LAUNCHER_CONFIG_EVENT,
  computeLauncherPositionStyle,
  formatBrandAvatarsSubtitle,
  getAppLauncherDefaults,
  getAppLauncherOverride,
  loadLauncherMinimizedState,
  normalizeLauncherConfig,
  resolveActiveLauncherPosition,
  resolveMinimizedDockEdge,
  saveLauncherMinimizedState,
  shouldHideLauncherOnPath,
} from '../../services/mayaLauncherConfig';
import {
  executeAdminIntegration,
  loadAdminWorkspaceMode,
} from '../../services/mayaAdminIntegrations';
import { sanitizeUrl } from '../../utils/securityGuard';
const MayaWardrobeCustomizerPanel = lazy(() => import('./MayaWardrobeCustomizerPanel'));
const MayaContentStudioPanel = lazy(() => import('./MayaContentStudioPanel'));
const MayaHabitsPanel = lazy(() => import('./MayaHabitsPanel'));
const MayaConnectionsPanel = lazy(() => import('./MayaConnectionsPanel'));
const MayaFlowPanel = lazy(() => import('./MayaFlowPanel'));
const MayaWorldsPanel = lazy(() => import('./MayaWorldsPanel'));
const MayaSportsNetworkDrawer = lazy(() => import('./MayaSportsNetworkDrawer'));
import {
  MAYA_WORLDS_CHANGE_EVENT,
  MAYA_WORLDS_STORAGE_KEY,
  buildAutopilotCastPayloadFromWorldPerson,
  compileWorldPersonSystemPrompt,
  compileWorldPersonVoicePrompt,
  getAllWorldPeople,
  loadMayaWorldsState,
  recordWorldCall,
  saveMayaWorldsState,
  stageWorldCastForAutopilot,
  updatePersonInWorld,
} from '../../services/mayaWorlds';
import {
  QUICK_PERSONALITY_TWEAK_CHIPS,
  architectPersonalityWithAI,
} from '../../services/mayaPersonalityArchitect';
import {
  MAYA_FLOW_CHANGE_EVENT,
  MAYA_FLOW_STORAGE_KEY,
  addCommitment,
  buildSafeFlowContextForMaya,
  extractCommitmentsFromText,
  getPendingApprovalsCount,
  loadFlowState,
} from '../../services/mayaFlowEngine';
import {
  MAYA_CONNECTED_APPS_CHANGE_EVENT,
  MAYA_CONNECTED_APPS_STORAGE_KEY,
  buildSafeConnectionsContextForMaya,
  executeConnectedAppAction,
  getHabitEligibleApps,
  loadConnectedAppsState,
} from '../../services/mayaConnectedApps';
import {
  MAYA_HABITS_CHANGE_EVENT,
  MAYA_HABITS_STORAGE_KEY,
  getDueHabits,
  loadHabitsState,
  logHabitRunToCloud,
  recordHabitRun,
} from '../../services/mayaHabits';
import MayaRichMessageContent from './MayaRichMessageContent';
import { compressImageDataUrl } from '../../services/mayaRichVisuals';
import {
  WIDGET_HISTORY_EVENT,
  createWidgetAutoTitle,
  getWidgetConversation,
  getWidgetConversations,
  isWidgetConversationHistoryEnabled,
  saveWidgetConversation,
  setActiveWidgetConversationId,
  setWidgetConversationHistoryEnabled,
} from '../../services/mayaConversationHistory';
import {
  CONTENT_STUDIO_STATE_EVENT,
  catalogConversationsForStudio,
  evaluateConversationForContent,
  loadContentStudioState,
} from '../../services/mayaContentCreationStudio';
import {
  loadAvatarCustomizationForId,
  saveAvatarCustomizationForId,
} from '../../services/mayaAvatarCustomization';

const FRAMING_ORDER = ['face', 'portrait', 'three_quarter', 'full'];
const MODAL_WIDTH_STORAGE_KEY = 'sentaient_maya_modal_width_v1';

export function PassportModal({ isOpen, onClose }) {
  const {
    passport,
    pendingReferralCode,
    isVerifiedAdmin,
    isLocalhostOrigin,
    enableLocalAdminMode,
    signInPassport,
    signOutPassport,
    setPassportTier,
    redeemCoupon,
  } = usePassport();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponStatus, setCouponStatus] = useState(null);
  const [redeeming, setRedeeming] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useModalOverlaySync(isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    setFormError('');
    setCouponStatus(null);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address to activate your Passport.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      const result = await signInPassport({ email: cleanEmail, name });
      if (result?.ok === false) {
        setFormError(result.error || 'Could not activate Passport.');
        return;
      }
      notify({
        title: result?.referralCredited ? 'Passport Activated + Referral Bonus!' : 'Universal Passport Activated',
        message: result?.referralCredited
          ? `Shared wallet linked to ${cleanEmail} (+500 CR referral bonus awarded).`
          : `Shared wallet & session linked to ${cleanEmail}.`,
        tone: 'success',
      });
      setEmail('');
      setName('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRedeemCoupon = async (e) => {
    e.preventDefault();
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;
    setRedeeming(true);
    setCouponStatus(null);
    try {
      const res = await redeemCoupon(clean);
      if (res?.ok) {
        setCouponInput('');
        setCouponStatus({ ok: true, text: `+${res.creditsAwarded || 250} CR credited! New balance: ${res.credits} CR` });
      } else {
        setCouponStatus({ ok: false, text: res?.error || 'Unable to redeem coupon code.' });
      }
    } finally {
      setRedeeming(false);
    }
  };

  const copyRefCode = () => {
    if (!passport.referralCode || typeof navigator === 'undefined') return;
    navigator.clipboard?.writeText(`https://sentaient.com?ref=${passport.referralCode}`).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className={`fixed inset-0 z-[999999] flex items-center justify-center ${MODAL_BACKDROP_CLASS} p-4 animate-fadeIn transition-colors duration-200`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="universal-passport-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'linear-gradient(155deg, rgba(11, 21, 44, 0.97) 0%, rgba(7, 13, 29, 0.98) 55%, rgba(4, 7, 18, 0.99) 100%)',
        }}
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-white/15 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.88),0_0_50px_rgba(52,211,153,0.16),inset_0_1px_0_rgba(255,255,255,0.16)] text-white p-5 space-y-4"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
        />
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-emerald-400" />
            </div>
            <h3 id="universal-passport-title" className="text-base font-bold tracking-tight">sentAIent Universal Passport</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Universal Passport"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase text-emerald-300">{passport.tier}</div>
            <div className="text-sm font-bold text-white">
              {passport.isAuthenticated ? passport.user?.email : 'Guest Explorer'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono text-slate-400">SHARED WALLET</div>
            <div className="text-base font-extrabold text-emerald-400">{passport.credits} CR</div>
          </div>
        </div>

        {isVerifiedAdmin ? (
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-cyan-300">
              Admin Access Mode Override (Verified @sentaient.com / QA)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {['Free', 'Explorer', 'Pro', 'Premium', 'Enterprise', 'Admin'].map((tierOption) => (
                <button
                  key={tierOption}
                  type="button"
                  onClick={async () => {
                    const res = await setPassportTier?.(tierOption);
                    notify({
                      title: res?.ok ? 'Access Mode Updated' : 'Tier Switch Blocked',
                      message: res?.ok
                        ? `Active Passport tier switched to ${tierOption}.`
                        : res?.error || 'Unable to change tier.',
                      tone: res?.ok ? 'info' : 'warning',
                      duration: 2800,
                    });
                  }}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    passport.tier === tierOption
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:border-cyan-400/40'
                  }`}
                >
                  {tierOption}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-[10px] font-mono uppercase text-cyan-300">Active Plan Tier</div>
              <div className="text-xs font-semibold text-white mt-0.5">{passport.tier}</div>
            </div>
            <div className="flex items-center gap-1.5">
              {isLocalhostOrigin && (
                <button
                  type="button"
                  data-testid="maya-local-admin-enable-btn"
                  onClick={() => {
                    enableLocalAdminMode?.(true);
                    notify({
                      title: 'Admin QA Mode Enabled',
                      message: 'You can now switch between Free, Premium, Enterprise, and Admin tiers on localhost.',
                      tone: 'success',
                    });
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[11px] font-bold text-amber-200 transition-colors cursor-pointer"
                >
                  Enable Admin QA
                </button>
              )}
              <a
                href="/pricing"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-[11px] font-bold text-cyan-200 transition-colors"
              >
                Upgrade Plan
              </a>
            </div>
          </div>
        )}

        {!passport.isAuthenticated ? (
          <form noValidate onSubmit={handleSubmit} className="space-y-2.5">
            {pendingReferralCode && (
              <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-200 flex items-center justify-between">
                <span>Invite code <strong className="font-mono">{pendingReferralCode}</strong> applied</span>
                <span className="font-mono font-bold text-emerald-300">+500 CR Bonus</span>
              </div>
            )}
            <p className="text-xs text-slate-300 leading-relaxed">
              Activate one Passport to carry credits &amp; session tokens across sentAIent&apos;s ecosystem of software applications ({pendingReferralCode ? '+500 referral CR ready' : '500 welcome CR'}).
            </p>
            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200 backdrop-blur-md"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full px-3 py-2 rounded-xl bg-slate-950/75 border border-white/15 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-400/70 transition-colors"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="you@company.com"
              className={`w-full px-3 py-2 rounded-xl bg-slate-950/75 border text-xs text-white placeholder-slate-500 outline-none transition-colors ${
                formError ? 'border-rose-400/60 focus:border-rose-400' : 'border-white/15 focus:border-emerald-400/70'
              }`}
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-110 disabled:opacity-60 text-slate-950 font-bold text-xs tracking-wide shadow-[0_8px_24px_rgba(52,211,153,0.28)] transition-all active:scale-[0.99] cursor-pointer"
            >
              {submitting ? 'ACTIVATING PASSPORT...' : 'ACTIVATE UNIVERSAL PASSPORT'}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            {passport.referralCode && (
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span className="text-cyan-300">Share &amp; Earn Code</span>
                  <span className="text-emerald-300">
                    {passport.referralStats?.totalReferrals || 0} referred · +{passport.referralStats?.creditsEarned || 0} CR
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 bg-slate-950/70 border border-white/10 rounded-lg px-2.5 py-1.5">
                  <span className="font-mono text-xs font-bold text-white">{passport.referralCode}</span>
                  <button
                    type="button"
                    onClick={copyRefCode}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-[11px] font-semibold text-cyan-200 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedCode ? 'Copied' : 'Copy Invite'}
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleRedeemCoupon} className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-slate-400">Redeem Credit Coupon</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="SENT-INT-XXXXXX"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950/75 border border-white/15 text-xs text-white font-mono placeholder-slate-500 outline-none focus:border-emerald-400/60"
                />
                <button
                  type="submit"
                  disabled={redeeming || !couponInput.trim()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 border border-emerald-400/40 text-xs font-bold text-emerald-200 cursor-pointer"
                >
                  {redeeming ? '...' : 'Redeem'}
                </button>
              </div>
              {couponStatus && (
                <div className={`text-[11px] ${couponStatus.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {couponStatus.text}
                </div>
              )}
            </form>

            {passport.recentActivity.length > 0 && (
              <div className="space-y-1 max-h-32 overflow-y-auto">
                <div className="text-[10px] font-mono uppercase text-slate-400">Recent Cross-App Activity</div>
                {passport.recentActivity.map((act, i) => (
                  <div key={i} className="text-xs text-slate-300 bg-white/5 px-2.5 py-1.5 rounded-lg">
                    {act.label}
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                signOutPassport();
                notify({
                  title: 'Passport Signed Out',
                  message: 'Your local session has returned to Guest Explorer mode.',
                  tone: 'info',
                  duration: 3000,
                });
              }}
              className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              Sign Out Passport
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function MayaLauncherButton({
  isOpen,
  onClick,
  className = '',
  style = null,
  buttonRef = null,
  launcherConfig = null,
  appId = 'sentaient',
  brandName = '',
  minimized = undefined,
  onMinimizedChange = null,
  disableAutoPosition = false,
  analyticsContext = null,
}) {
  const scopeKey = String(appId || 'sentaient').trim().toLowerCase() || 'sentaient';
  const [theme, setTheme] = useState(() => loadMayaTheme());
  const { effectiveButtonTint } = useWidgetTint('maya');
  const [siteLauncher, setSiteLauncher] = useState(() =>
    scopeKey === 'sentaient' ? loadSentaientSiteConfig()?.launcher || null : null
  );
  const [appOverride, setAppOverride] = useState(() => getAppLauncherOverride(scopeKey));
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 0 && window.innerWidth < 768 : false
  );
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
  );
  const [dragPos, setDragPos] = useState(null);
  const [isHovered, setIsHovered] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  const dragStateRef = useRef(null);
  const suppressClickRef = useRef(false);
  const internalBtnRef = useRef(null);
  const impressionSentRef = useRef(false);

  const defaultLauncherCfg = getAppLauncherDefaults(scopeKey);
  const launcherFallback = brandName
    ? { ...defaultLauncherCfg, subtitle: formatBrandAvatarsSubtitle(brandName) }
    : defaultLauncherCfg;

  const cfg = normalizeLauncherConfig(
    {
      ...launcherFallback,
      ...(siteLauncher || {}),
      ...(appOverride || {}),
      ...(launcherConfig && typeof launcherConfig === 'object' ? launcherConfig : {}),
    },
    launcherFallback
  );

  const [internalMinimized, setInternalMinimized] = useState(() =>
    loadLauncherMinimizedState(scopeKey, cfg.defaultState, cfg.persistUserState)
  );
  const isControlledMin = typeof minimized === 'boolean';
  const isMinimized = cfg.allowMinimize && (isControlledMin ? minimized : internalMinimized);

  const resolvedEmbedSource =
    analyticsContext?.embedSource ||
    (scopeKey === 'sentaient' ? 'sentaient_site' : 'first_party_embed');

  const setMinimizedState = (nextVal) => {
    const boolVal = Boolean(nextVal);
    if (!isControlledMin) {
      setInternalMinimized(boolVal);
    }
    saveLauncherMinimizedState(scopeKey, boolVal, cfg.persistUserState);
    recordMayaEmbedStandaloneEvent(
      boolVal ? 'maya_launcher_minimized' : 'maya_launcher_expanded',
      {
        appId: scopeKey,
        embedSource: resolvedEmbedSource,
        hostOrigin: analyticsContext?.hostOrigin,
        hostPath: analyticsContext?.hostPath,
        launcherPosition: resolveActiveLauncherPosition(cfg, isMobile),
        launcherState: boolVal ? 'minimized' : 'expanded',
        dockEdge: resolveMinimizedDockEdge(cfg, isMobile),
        trigger: 'user',
      }
    );
    onMinimizedChange?.(boolVal);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('sentaient:exempt-sync'));
      });
    }
  };

  useEffect(() => {
    if (scopeKey === 'sentaient') {
      setSiteLauncher(loadSentaientSiteConfig()?.launcher || null);
    }
    setAppOverride(getAppLauncherOverride(scopeKey));
    const syncTheme = (ev) => {
      setTheme(ev?.detail || loadMayaTheme());
    };
    const syncSite = (ev) => {
      if (scopeKey === 'sentaient') {
        const nextSite = ev?.detail || loadSentaientSiteConfig();
        setSiteLauncher(nextSite?.launcher || null);
      }
      setAppOverride(getAppLauncherOverride(scopeKey));
    };
    const syncLauncher = (ev) => {
      if (!ev?.detail?.appId || ev.detail.appId === scopeKey) {
        setAppOverride(getAppLauncherOverride(scopeKey));
        if (scopeKey === 'sentaient') {
          setSiteLauncher(loadSentaientSiteConfig()?.launcher || null);
        }
      }
    };
    const syncViewport = () => {
      if (typeof window === 'undefined') return;
      setIsMobile(window.innerWidth > 0 && window.innerWidth < 768);
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener(MAYA_THEME_EVENT, syncTheme);
    window.addEventListener(MAYA_SITE_CONFIG_EVENT, syncSite);
    window.addEventListener(MAYA_LAUNCHER_CONFIG_EVENT, syncLauncher);
    window.addEventListener('storage', syncTheme);
    window.addEventListener('storage', syncSite);
    window.addEventListener('resize', syncViewport);
    window.addEventListener('popstate', syncViewport);
    return () => {
      window.removeEventListener(MAYA_THEME_EVENT, syncTheme);
      window.removeEventListener(MAYA_SITE_CONFIG_EVENT, syncSite);
      window.removeEventListener(MAYA_LAUNCHER_CONFIG_EVENT, syncLauncher);
      window.removeEventListener('storage', syncTheme);
      window.removeEventListener('storage', syncSite);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('popstate', syncViewport);
    };
  }, [scopeKey]);

  useEffect(() => {
    if (isControlledMin) return;
    setInternalMinimized(loadLauncherMinimizedState(scopeKey, cfg.defaultState, cfg.persistUserState));
  }, [scopeKey, cfg.defaultState, cfg.persistUserState, isControlledMin]);

  useEffect(() => {
    if (typeof document === 'undefined' || !cfg.anchorSelector) {
      setAnchorEl(null);
      return;
    }
    try {
      const target = document.querySelector(cfg.anchorSelector);
      setAnchorEl(target || null);
    } catch {
      setAnchorEl(null);
    }
  }, [cfg.anchorSelector, pathname]);

  useEffect(() => {
    if (isOpen || isMinimized || isHovered || !cfg.allowMinimize || !cfg.autoMinimizeSeconds) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setMinimizedState(true);
    }, cfg.autoMinimizeSeconds * 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isMinimized, isHovered, cfg.allowMinimize, cfg.autoMinimizeSeconds]);

  useEffect(() => {
    if (impressionSentRef.current) return;
    if (isMobile && cfg.hideOnMobile) return;
    if (shouldHideLauncherOnPath(pathname, cfg.hideOnRoutes)) return;
    impressionSentRef.current = true;
    recordMayaEmbedStandaloneEvent('maya_embed_impression', {
      appId: scopeKey,
      embedSource: resolvedEmbedSource,
      hostOrigin: analyticsContext?.hostOrigin,
      hostPath: analyticsContext?.hostPath,
      launcherPosition: resolveActiveLauncherPosition(cfg, isMobile),
      launcherState: isMinimized ? 'minimized' : 'expanded',
      trigger: 'react_mount',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, resolvedEmbedSource, isMobile, pathname]);

  if (isOpen) return null;
  if (isMobile && cfg.hideOnMobile) return null;
  if (shouldHideLauncherOnPath(pathname, cfg.hideOnRoutes)) return null;

  const isLight = Boolean(theme?.isLight);
  const activePos = resolveActiveLauncherPosition(cfg, isMobile);
  const dockEdge = dragPos?.edge || resolveMinimizedDockEdge(cfg, isMobile);
  const hasExplicitPosStyle = Boolean(
    disableAutoPosition ||
      (style && (style.right !== undefined || style.left !== undefined || style.top !== undefined || style.bottom !== undefined))
  );

  let computedStyle = {};
  if (anchorEl && !isMinimized) {
    computedStyle = { position: 'relative' };
  } else if (hasExplicitPosStyle) {
    const baseStyle = { ...(style || {}) };
    if (isMinimized) {
      delete baseStyle.left;
      delete baseStyle.right;
      baseStyle[dockEdge] = '0px';
    }
    computedStyle = baseStyle;
  } else {
    computedStyle = {
      ...computeLauncherPositionStyle(cfg, {
        isMinimized,
        isMobile,
        baseZIndex: Math.max(9991, Number(cfg.zIndex) || 9991),
        dragPos,
      }),
      ...(style || {}),
    };
  }

  const sizeTokens =
    cfg.size === 'sm'
      ? { wrap: 'gap-1.5 pl-1.5 pr-2 py-1', avatar: 'w-7 h-7 sm:w-8 sm:h-8', title: 'text-xs', sub: 'text-[9px]', capW: 'w-6' }
      : cfg.size === 'lg'
      ? { wrap: 'gap-2.5 pl-2.5 pr-3 py-2', avatar: 'w-11 h-11', title: 'text-sm sm:text-base', sub: 'text-[10.5px]', capW: 'w-8' }
      : { wrap: 'gap-2 pl-2 pr-2.5 py-1.5', avatar: 'w-9 h-9 sm:w-10 sm:h-10', title: 'text-xs sm:text-sm', sub: 'text-[10px]', capW: 'w-7' };

  const assignRef = (node) => {
    internalBtnRef.current = node;
    if (typeof buttonRef === 'function') buttonRef(node);
    else if (buttonRef && typeof buttonRef === 'object') buttonRef.current = node;
  };

  const handlePointerDown = (e) => {
    if (!cfg.draggable || anchorEl || e.button !== 0) return;
    if (e.target?.closest?.('[data-maya-no-drag="true"]')) return;
    const el = internalBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startTop: rect.top,
      moved: false,
    };
    const onMove = (moveEv) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const dx = moveEv.clientX - ds.startX;
      const dy = moveEv.clientY - ds.startY;
      if (Math.hypot(dx, dy) > 6) ds.moved = true;
      if (!ds.moved) return;
      const edge = moveEv.clientX < window.innerWidth / 2 ? 'left' : 'right';
      const maxTop = Math.max(8, window.innerHeight - 64);
      const nextTop = Math.max(8, Math.min(maxTop, ds.startTop + dy));
      setDragPos({ edge, topPx: nextTop });
    };
    const onUp = () => {
      const ds = dragStateRef.current;
      if (ds?.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
      dragStateRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleMainClick = (e) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    recordMayaEmbedStandaloneEvent('maya_launcher_clicked', {
      appId: scopeKey,
      embedSource: resolvedEmbedSource,
      hostOrigin: analyticsContext?.hostOrigin,
      hostPath: analyticsContext?.hostPath,
      launcherPosition: activePos,
      launcherState: isMinimized ? 'minimized' : 'expanded',
      trigger: 'launcher',
    });
    onClick?.(e);
  };

  const baseBg = isLight
    ? `linear-gradient(135deg, ${theme.surface}, ${theme.stageTop || '#e2e8f0'})`
    : `linear-gradient(135deg, ${theme.surface}, ${theme.stageTop || '#131d42'})`;
  const baseBorder = hexToRgba(theme.accent, 0.72);
  const baseShadow = `0 8px 32px ${hexToRgba(theme.accent, 0.3)}, 0 4px 16px ${hexToRgba(theme.primary, 0.35)}`;

  const sanitizedClass = hasExplicitPosStyle
    ? className.replace(/\bbottom-\S+|\bright-\S+|\bleft-\S+|\btop-\S+/g, '').trim()
    : className || (anchorEl ? '' : 'max-w-[calc(100vw-24px)]');

  const node = isMinimized ? (
    <div
      ref={assignRef}
      data-testid="maya-launcher-minimized-lotus"
      data-dock-edge={dockEdge}
      data-launcher-position={activePos}
      data-tint-exempt="ask-maya"
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onPointerDown={handlePointerDown}
      style={{
        ...computedStyle,
        display: 'flex',
        alignItems: 'center',
        paddingRight: dockEdge === 'right' ? '8px' : '0px',
        paddingLeft: dockEdge === 'left' ? '8px' : '0px',
      }}
      className={`${sanitizedClass} group select-none bg-transparent border-0 shadow-none`}
    >
      <div
        className={`relative w-12 h-12 rounded-full transition-transform duration-200 ${
          dockEdge === 'right' ? 'group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'
        }`}
        style={{
          background: isLight
            ? `radial-gradient(circle at 50% 42%, #ffffff, ${theme.surface || '#e2e8f0'})`
            : `radial-gradient(circle at 50% 42%, #1e1b4b, ${theme.surface || '#0b132b'})`,
          boxShadow: `0 0 18px ${hexToRgba(theme.accent, 0.36)}, 0 6px 20px rgba(2, 6, 23, 0.55)`,
        }}
      >
        {/* Open circular SVG border ring around the Lotus */}
        <svg
          viewBox="0 0 48 48"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          aria-hidden="true"
        >
          <path
            d={
              dockEdge === 'right'
                ? 'M 4.1 15.9 A 21.5 21.5 0 1 1 4.1 32.1'
                : 'M 43.9 32.1 A 21.5 21.5 0 1 1 43.9 15.9'
            }
            fill="none"
            stroke={theme.accent}
            strokeWidth="1.75"
            strokeOpacity="0.88"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 4px ${hexToRgba(theme.accent, 0.55)})` }}
          />
        </svg>

        {/* Full circle click target to open Ask Maya */}
        <button
          type="button"
          onClick={handleMainClick}
          aria-label={`${cfg.label} (minimized lotus) — click to open`}
          title={`Open ${cfg.label}`}
          className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center cursor-pointer"
        >
          <img
            src="/maya_logo_final.png"
            alt="Maya Lotus"
            className="w-7 h-7 object-contain transition-transform duration-200 group-hover:scale-110"
            style={{
              transform: dockEdge === 'right' ? 'translateX(1px)' : 'translateX(-1px)',
              filter: `drop-shadow(0 0 6px ${hexToRgba('#d8b4fe', 0.45)})`,
            }}
          />
          <WidgetTintOverlay
            effectiveTint={effectiveButtonTint}
            roundedClass="rounded-full"
            testId="maya-button-tint-overlay"
          />
        </button>

        {/* Glowing expand arrow built right into the circular border gap */}
        <button
          type="button"
          data-testid="maya-launcher-expand-btn"
          data-maya-no-drag="true"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMinimizedState(false);
          }}
          aria-label="Expand Ask Maya button"
          title="Expand Ask Maya button"
          className={`absolute top-1/2 -translate-y-1/2 z-20 w-[18px] h-8 bg-transparent border-0 p-0 flex items-center justify-center cursor-pointer transition-transform duration-200 ${
            dockEdge === 'right' ? '-left-[1px] hover:-translate-x-0.5' : '-right-[1px] hover:translate-x-0.5'
          }`}
        >
          <svg
            viewBox="0 0 12 18"
            className="w-3 h-[18px] overflow-visible"
            aria-hidden="true"
          >
            <path
              d={dockEdge === 'right' ? 'M 8.4 3.4 L 2.8 9 L 8.4 14.6' : 'M 3.6 3.4 L 9.2 9 L 3.6 14.6'}
              fill="none"
              stroke="#f5d0fe"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                filter: `drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 11px ${theme.accent})`,
              }}
            />
          </svg>
        </button>

        {/* Live status dot tucked on outer lower rim */}
        <span
          className={`absolute bottom-0.5 flex h-2 w-2 pointer-events-none ${
            dockEdge === 'right' ? 'right-0.5' : 'left-0.5'
          }`}
        >
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D8B4FE] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D8B4FE] border border-[#0b132b] shadow-[0_0_6px_#D8B4FE]" />
        </span>
      </div>
    </div>
  ) : (
    <div
      ref={assignRef}
      data-testid="maya-launcher-expanded"
      data-launcher-position={activePos}
      data-dock-edge={dockEdge}
      data-tint-exempt="ask-maya"
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onPointerDown={handlePointerDown}
      style={{
        ...computedStyle,
        background: baseBg,
        borderColor: baseBorder,
        boxShadow: baseShadow,
        color: isLight ? '#0f172a' : '#ffffff',
        flexDirection: dockEdge === 'left' ? 'row-reverse' : 'row',
      }}
      className={`${sanitizedClass} relative group flex items-stretch overflow-hidden p-0 rounded-full border backdrop-blur-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${
        cfg.draggable && !anchorEl ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      <WidgetTintOverlay
        effectiveTint={effectiveButtonTint}
        roundedClass="rounded-full"
        testId="maya-button-tint-overlay"
      />
      <button
        type="button"
        onClick={handleMainClick}
        aria-label={`${cfg.label} sentAIent AI Concierge`}
        className={`flex items-center ${sizeTokens.wrap} text-left cursor-pointer`}
      >
        <div className={`relative ${sizeTokens.avatar} shrink-0`}>
          <div
            style={{ borderColor: hexToRgba(theme.accent, 0.75) }}
            className="w-full h-full rounded-full overflow-hidden border bg-indigo-950/90 shadow-inner flex items-center justify-center p-[3.5px]"
          >
            <img
              src="/maya_logo_final.png"
              alt="Maya AI"
              className="w-full h-full object-contain group-hover:scale-105 transition-transform"
            />
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D8B4FE] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#D8B4FE] border border-[#0b132b] shadow-[0_0_8px_#D8B4FE]" />
          </span>
        </div>
        <div className="text-left leading-tight">
          <div className={`flex items-center gap-1.5 ${sizeTokens.title} font-bold tracking-tight whitespace-nowrap`}>
            <span>{cfg.label}</span>
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
          </div>
          {cfg.showSubtitle && cfg.subtitle && (
            <div
              style={{ color: isLight ? theme.primary : hexToRgba(theme.accent, 0.9) }}
              className={`hidden sm:block ${sizeTokens.sub} font-mono whitespace-nowrap`}
            >
              {cfg.subtitle}
            </div>
          )}
        </div>
      </button>

      {cfg.allowMinimize && (
        <button
          type="button"
          data-testid="maya-launcher-minimize-btn"
          data-maya-no-drag="true"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMinimizedState(true);
          }}
          aria-label="Minimize Ask Maya to side lotus"
          title="Minimize to Maya Lotus"
          style={{
            background: `linear-gradient(180deg, rgba(192,132,252,0.16), ${hexToRgba(theme.accent, 0.12)})`,
            borderColor: 'rgba(255,255,255,0.15)',
            color: '#f3e8ff',
          }}
          className={`${sizeTokens.capW} shrink-0 self-stretch flex items-center justify-center transition-colors hover:bg-white/15 cursor-pointer ${
            dockEdge === 'left' ? 'border-r' : 'border-l'
          }`}
        >
          {dockEdge === 'left' ? (
            <ChevronLeft
              className="w-3.5 h-3.5"
              style={{
                color: '#f3e8ff',
                filter: `drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 10px ${theme.accent})`,
              }}
            />
          ) : (
            <ChevronRight
              className="w-3.5 h-3.5"
              style={{
                color: '#f3e8ff',
                filter: `drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 10px ${theme.accent})`,
              }}
            />
          )}
        </button>
      )}
    </div>
  );

  if (anchorEl && !isMinimized) {
    return createPortal(node, anchorEl);
  }
  if (typeof document !== 'undefined' && computedStyle?.position === 'fixed') {
    return createPortal(node, document.body);
  }
  return node;
}

export default function AskMayaConcierge({
  isOpen,
  onClose,
  onOpenSandbox,
  onOpenDirectory = null,
  onOpenPassport = null,
  pendingAppBriefing = null,
  onConsumedAppBriefing = null,
  pendingPrompt = null,
  onConsumedPrompt = null,
  embedded = false,
  siteConfig = null,
  appId = null,
  hostContext = null,
  hostActions = [],
  onInvokeHostAction = null,
  onEmitBridgeEvent = null,
  parentOrigin = '',
  channelToken = '',
  analyticsContext = null,
  viewMode = undefined,
  defaultViewMode = undefined,
  onViewModeChange = null,
}) {
  const {
    passport,
    isVerifiedAdmin,
    isLocalhostOrigin,
    enableLocalAdminMode,
    setPassportTier,
    isInstitutionalOrAdmin,
    canUseClipStudio,
    canUsePhotorealistic,
  } = usePassport();

  // Resolved site & feature capability flags (sentAIent default vs. live admin override vs. external client embed)
  const [storedSiteConfig, setStoredSiteConfig] = useState(() => loadSentaientSiteConfig());
  const { effectiveWindowTint } = useWidgetTint('maya');

  useEffect(() => {
    if (siteConfig || embedded) return undefined;
    const syncSiteConfig = (ev) => {
      setStoredSiteConfig(ev?.detail || loadSentaientSiteConfig());
    };
    window.addEventListener(MAYA_SITE_CONFIG_EVENT, syncSiteConfig);
    window.addEventListener('storage', syncSiteConfig);
    return () => {
      window.removeEventListener(MAYA_SITE_CONFIG_EVENT, syncSiteConfig);
      window.removeEventListener('storage', syncSiteConfig);
    };
  }, [siteConfig, embedded]);

  const effectiveConfig = resolveWidgetConfig(siteConfig || storedSiteConfig, {
    isExternalClient: siteConfig?.isExternalClient ?? embedded,
  });
  const features = effectiveConfig.features;
  const isExternalClient = Boolean(effectiveConfig.isExternalClient);

  // Core chat & multimodal state
  const [input, setInput] = useState('');
  const [showAllExploreApps, setShowAllExploreApps] = useState(false);
  const [compactMode, setCompactMode] = useState(() => Boolean(effectiveConfig.gpuFriendlyDefault));
  const [mini3dOptIn, setMini3dOptIn] = useState(false);

  useEffect(() => {
    setCompactMode(Boolean(effectiveConfig.gpuFriendlyDefault));
  }, [effectiveConfig.appId, effectiveConfig.gpuFriendlyDefault]);
  const initialAvatarUrlForBoot = siteConfig?.avatarUrl ? effectiveConfig.avatarUrl : loadSelectedAvatar();
  const initialStudioStateRef = useRef(null);
  if (!initialStudioStateRef.current) {
    initialStudioStateRef.current = loadStudioProfilesState();
  }
  const [studioProfilesState, setStudioProfilesState] = useState(() => initialStudioStateRef.current);
  const [showProminentAvatarDrawer, setShowProminentAvatarDrawer] = useState(false);
  const [showHeaderMoreMenu, setShowHeaderMoreMenu] = useState(false);
  const [chatTextSize, setChatTextSize] = useState(() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('maya_widget_chat_text_size_v1') : null;
      if (saved === 'xs' || saved === 'sm' || saved === 'md') return saved;
    } catch {}
    return 'sm';
  });
  const updateChatTextSize = (nextSize) => {
    setChatTextSize(nextSize);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('maya_widget_chat_text_size_v1', nextSize);
      }
    } catch {}
  };
  const chatTextSizeClass =
    chatTextSize === 'xs' ? 'text-[11px]' : chatTextSize === 'md' ? 'text-sm' : 'text-xs';
  const [bodyPose, setBodyPose] = useState(
    () =>
      resolveActiveStudioProfile(initialAvatarUrlForBoot, initialStudioStateRef.current)?.bodyPoseId ||
      initialStudioStateRef.current.defaultBodyPoseId ||
      'relaxed_natural'
  );
  const [expressionIntensity, setExpressionIntensity] = useState(
    () =>
      resolveActiveStudioProfile(initialAvatarUrlForBoot, initialStudioStateRef.current)?.expressionIntensity ??
      initialStudioStateRef.current.expressionIntensity ??
      1.0
  );
  const [voiceRate, setVoiceRate] = useState(
    () =>
      resolveActiveStudioProfile(initialAvatarUrlForBoot, initialStudioStateRef.current)?.voiceRate ??
      initialStudioStateRef.current.voiceRate ??
      1.0
  );
  const [voicePitch, setVoicePitch] = useState(
    () =>
      resolveActiveStudioProfile(initialAvatarUrlForBoot, initialStudioStateRef.current)?.voicePitch ??
      initialStudioStateRef.current.voicePitch ??
      1.0
  );
  const [savedRigPose, setSavedRigPose] = useState(
    () => resolveActiveStudioProfile(initialAvatarUrlForBoot, initialStudioStateRef.current)?.rigPoseSnapshot || null
  );
  const stageRigHandleRef = useRef(null);
  const [messages, setMessages] = useState(() => {
    const initPreset = getMayaAvatarPreset(initialAvatarUrlForBoot);
    const activeProf = resolveActiveStudioProfile(initialAvatarUrlForBoot, initialStudioStateRef.current);
    const introTpl =
      activeProf?.introMessageTemplate ||
      getEffectiveIntroTemplate(initialAvatarUrlForBoot, initialStudioStateRef.current);
    return [
      {
        role: 'maya',
        text: buildDynamicIntroMessage({
          avatarPreset: initPreset,
          effectiveConfig,
          customIntroTemplate: introTpl,
        }),
        actions: [],
      },
    ];
  });
  const [isThinking, setIsThinking] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const prewarmedVoicesRef = useRef(false);
  const prewarmedAvatarRef = useRef(false);

  // Agentic & Avatar controls
  const userSelectedAvatarRef = useRef(false);
  const lastSiteAvatarRef = useRef(siteConfig?.avatarUrl || null);
  const [avatarUrl, setAvatarUrl] = useState(() =>
    siteConfig?.avatarUrl ? effectiveConfig.avatarUrl : loadSelectedAvatar()
  );
  const [avatarCustomization, setAvatarCustomization] = useState(() => {
    const initialUrl = siteConfig?.avatarUrl ? effectiveConfig.avatarUrl : loadSelectedAvatar();
    const initialPreset = getMayaAvatarPreset(initialUrl);
    return loadAvatarCustomizationForId(initialUrl, initialPreset?.defaultCustomization);
  });
  const [rosterGalleryTab, setRosterGalleryTab] = useState('lifestyle');
  const [settingsLightboxId, setSettingsLightboxId] = useState(null);
  const [avatarRenderMode, setAvatarRenderMode] = useState('3d');
  const [liveAvatarCfg, setLiveAvatarCfg] = useState(() => loadWebsiteLiveAvatarConfig());
  const [liveSession, setLiveSession] = useState(null);
  const [framing, setFraming] = useState(() => effectiveConfig.framing || 'face'); // 'face' | 'portrait' | 'full'
  const [personaId, setPersonaId] = useState(() =>
    features.languageLearning || !siteConfig?.specializedRole ? 'maya' : 'maya'
  );
  const [workflowMode, setWorkflowMode] = useState(() =>
    features.languageLearning && effectiveConfig.specializedRole === 'language_coach'
      ? 'language_tutor'
      : 'concierge'
  );
  const [councilAvatars, setCouncilAvatars] = useState(() =>
    Array.isArray(siteConfig?.councilAvatars) && siteConfig.councilAvatars.length === 4
      ? normalizeCouncilAvatars(siteConfig.councilAvatars)
      : loadCouncilAvatars()
  );
  const [activeCouncilSeat, setActiveCouncilSeat] = useState(0);
  const [showCouncilPicker, setShowCouncilPicker] = useState(false);
  const [responseStyle, setResponseStyle] = useState('balanced');
  const [voiceName, setVoiceName] = useState(() => {
    const p = getMayaAvatarPreset(avatarUrl);
    return p?.defaultVoice || 'Aoede';
  });
  const [language, setLanguage] = useState(() => effectiveConfig.language || 'en-US');
  const [cefrLevel, setCefrLevel] = useState('B1');
  const [allowBrowserFallback, setAllowBrowserFallback] = useState(true);
  const [modality, setModality] = useState(() => {
    const loaded = loadModalitySettings();
    let hasExplicitUserLipSync = false;
    try {
      if (typeof window !== 'undefined') {
        const raw = window.localStorage.getItem('sentaient_maya_modality_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          hasExplicitUserLipSync = typeof parsed?.lipSyncEnabled === 'boolean';
        }
      }
    } catch {
      // ignore
    }
    if (!hasExplicitUserLipSync && typeof effectiveConfig.lipSyncEnabled === 'boolean') {
      return { ...loaded, lipSyncEnabled: effectiveConfig.lipSyncEnabled };
    }
    return loaded;
  });
  const { voicePaused, textPaused, textFeedHidden, textScrollPaused, autoPauseOnHidden, lipSyncEnabled = true, lipSyncIntensity = 'balanced', lightingPreset = 'studio' } = modality;
  const [theme, setTheme] = useState(() => {
    const baseTheme = loadMayaTheme();
    if (isExternalClient && siteConfig?.brandPrimaryColor) {
      return { ...baseTheme, primary: effectiveConfig.brandPrimaryColor };
    }
    return baseTheme;
  });
  const [internalViewMode, setInternalViewMode] = useState(() =>
    sanitizeMayaViewMode(defaultViewMode, embedded ? 'expanded' : 'standard')
  );
  const isViewModeControlled =
    viewMode === 'mini' || viewMode === 'standard' || viewMode === 'expanded';
  const activeViewMode = embedded
    ? 'expanded'
    : isViewModeControlled
      ? viewMode
      : internalViewMode;
  const isMiniView = !embedded && activeViewMode === 'mini';
  const expanded = activeViewMode === 'expanded';
  const isStagePausedForGpu = compactMode || (isMiniView && !mini3dOptIn);

  useEffect(() => {
    if (!isOpen || !isMiniView) {
      setMini3dOptIn(false);
    }
  }, [isOpen, isMiniView]);

  // Lazily pre-warm speech voices & active avatar only when Maya actually opens
  useEffect(() => {
    if (!isOpen) return;
    if (!prewarmedVoicesRef.current) {
      prewarmedVoicesRef.current = true;
      prewarmSpeechVoices();
    }
    if (!isStagePausedForGpu && !prewarmedAvatarRef.current) {
      prewarmedAvatarRef.current = true;
      prewarmAvatarBuffers([avatarUrl || initialAvatarUrlForBoot]);
    }
  }, [isOpen, isStagePausedForGpu, avatarUrl, initialAvatarUrlForBoot]);

  // Guard runtime state if feature flags turn off language learning or 4-voice council
  useEffect(() => {
    if (!features.languageLearning) {
      if (workflowMode === 'language_tutor') setWorkflowMode('concierge');
      if (personaId === 'language_tutor') setPersonaId('maya');
    }
    if (features.fourVoiceCouncil === false && workflowMode === 'council') {
      setWorkflowMode('concierge');
    }
  }, [features.languageLearning, features.fourVoiceCouncil, workflowMode, personaId]);

  const embedTrackerRef = useRef(null);
  const [habitsState, setHabitsState] = useState(() => loadHabitsState());
  const [runningHabitId, setRunningHabitId] = useState(null);
  const runningHabitRef = useRef(false);
  const executeHabitNowRef = useRef(null);
  const activeHabitsCount = (habitsState?.habits || []).filter((h) => h.enabled).length;
  const [connectionsState, setConnectionsState] = useState(() => loadConnectedAppsState());
  const [pendingHabitDraft, setPendingHabitDraft] = useState(null);
  const connectedAppsCount = Object.keys(connectionsState?.connections || {}).length;
  const habitEligibleApps = getHabitEligibleApps(connectionsState);
  const [flowState, setFlowState] = useState(() => loadFlowState());
  const pendingApprovalsCount = getPendingApprovalsCount(flowState);
  const flowPaused = Boolean(flowState?.privacy?.masterKillSwitch);
  const [worldsState, setWorldsState] = useState(() => loadMayaWorldsState());
  const [activeWorldCall, setActiveWorldCall] = useState(null);
  const [showLiveTuneBar, setShowLiveTuneBar] = useState(false);
  const [liveTuneInput, setLiveTuneInput] = useState('');
  const [liveTuneBusy, setLiveTuneBusy] = useState(false);
  const [liveTuneDiff, setLiveTuneDiff] = useState(null);
  const worldsPeopleCount = useMemo(() => getAllWorldPeople(worldsState).length, [worldsState]);

  useEffect(() => {
    const syncWorlds = (e) => {
      if (e?.detail && typeof e.detail === 'object') {
        setWorldsState(e.detail);
      } else {
        setWorldsState(loadMayaWorldsState());
      }
    };
    const onWorldsStorage = (e) => {
      if (e.key === MAYA_WORLDS_STORAGE_KEY) setWorldsState(loadMayaWorldsState());
    };
    const onOpenPanelEv = (e) => {
      const targetPanel = e?.detail?.panel;
      if (targetPanel && typeof setActivePanel === 'function') {
        setActivePanel(targetPanel);
      }
    };
    window.addEventListener(MAYA_WORLDS_CHANGE_EVENT, syncWorlds);
    window.addEventListener('storage', onWorldsStorage);
    window.addEventListener('sentaient:maya-open-panel', onOpenPanelEv);
    return () => {
      window.removeEventListener(MAYA_WORLDS_CHANGE_EVENT, syncWorlds);
      window.removeEventListener('storage', onWorldsStorage);
      window.removeEventListener('sentaient:maya-open-panel', onOpenPanelEv);
    };
  }, []);

  useEffect(() => {
    const syncFlow = (e) => {
      if (e?.detail && typeof e.detail === 'object') {
        setFlowState(e.detail);
      } else {
        setFlowState(loadFlowState());
      }
    };
    const onFlowStorage = (e) => {
      if (e.key === MAYA_FLOW_STORAGE_KEY) setFlowState(loadFlowState());
    };
    window.addEventListener(MAYA_FLOW_CHANGE_EVENT, syncFlow);
    window.addEventListener('storage', onFlowStorage);
    return () => {
      window.removeEventListener(MAYA_FLOW_CHANGE_EVENT, syncFlow);
      window.removeEventListener('storage', onFlowStorage);
    };
  }, []);

  useEffect(() => {
    const syncConnections = (e) => {
      if (e?.detail && typeof e.detail === 'object') {
        setConnectionsState(e.detail);
      } else {
        setConnectionsState(loadConnectedAppsState());
      }
    };
    const onConnStorage = (e) => {
      if (e.key === MAYA_CONNECTED_APPS_STORAGE_KEY) setConnectionsState(loadConnectedAppsState());
    };
    window.addEventListener(MAYA_CONNECTED_APPS_CHANGE_EVENT, syncConnections);
    window.addEventListener('storage', onConnStorage);
    return () => {
      window.removeEventListener(MAYA_CONNECTED_APPS_CHANGE_EVENT, syncConnections);
      window.removeEventListener('storage', onConnStorage);
    };
  }, []);

  useEffect(() => {
    const syncLocalHabits = (e) => {
      if (e?.detail && typeof e.detail === 'object') {
        setHabitsState(e.detail);
      } else {
        setHabitsState(loadHabitsState());
      }
    };
    const onStorage = (e) => {
      if (e.key === MAYA_HABITS_STORAGE_KEY) setHabitsState(loadHabitsState());
    };
    window.addEventListener(MAYA_HABITS_CHANGE_EVENT, syncLocalHabits);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(MAYA_HABITS_CHANGE_EVENT, syncLocalHabits);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (runningHabitRef.current) return;
      if (loadFlowState().privacy?.masterKillSwitch) return;
      const due = getDueHabits(loadHabitsState());
      if (due.length > 0) {
        executeHabitNowRef.current?.(due[0], { trigger: 'scheduled' });
      }
    }, 15000);
    return () => window.clearInterval(id);
  }, []);
  const wasOpenForAnalyticsRef = useRef(false);
  const embedLoadedSentRef = useRef(false);
  const prevClipStudioOpenRef = useRef(false);
  const resolvedAnalyticsAppId = String(appId || effectiveConfig.appId || 'sentaient').trim().toLowerCase() || 'sentaient';
  const resolvedAnalyticsSource =
    analyticsContext?.embedSource ||
    detectMayaEmbedSource({
      embedded,
      isExternalClient,
      isFirstPartyVerified: embedded && !isExternalClient && resolvedAnalyticsAppId !== 'sentaient',
      appId: resolvedAnalyticsAppId,
    });

  useEffect(() => {
    const tracker = createMayaEmbedAnalyticsTracker({
      embedSource: resolvedAnalyticsSource,
      appId: resolvedAnalyticsAppId,
      siteId: effectiveConfig.siteId || resolvedAnalyticsAppId,
      siteName: effectiveConfig.siteName || 'Ask Maya',
      hostOrigin:
        analyticsContext?.hostOrigin ||
        parentOrigin ||
        (typeof window !== 'undefined' ? window.location.origin : undefined),
      hostPath:
        analyticsContext?.hostPath ||
        (typeof window !== 'undefined' ? window.location.pathname : '/'),
      launcherPosition: effectiveConfig.launcher?.position || effectiveConfig.position || 'bottom-right',
      avatarId: avatarUrl,
      workflowMode,
      language,
      lipSyncEnabled,
      onBridgeEmit: onEmitBridgeEvent,
      onLocalFeature: (featName, meta) => {
        try {
          analytics.trackFeatureUsage('Maya Embed', featName, meta);
        } catch {}
      },
    });
    embedTrackerRef.current = tracker;
    return () => {
      tracker.dispose();
      if (embedTrackerRef.current === tracker) {
        embedTrackerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedAnalyticsSource, resolvedAnalyticsAppId, embedded, parentOrigin]);

  useEffect(() => {
    embedTrackerRef.current?.updateSnapshot({
      avatarId: avatarUrl,
      workflowMode,
      language,
      lipSyncEnabled,
    });
  }, [avatarUrl, workflowMode, language, lipSyncEnabled]);

  useEffect(() => {
    const tracker = embedTrackerRef.current;
    if (!tracker) return;
    if (isOpen && !wasOpenForAnalyticsRef.current) {
      if (embedded && !embedLoadedSentRef.current) {
        embedLoadedSentRef.current = true;
        tracker.track('maya_embed_loaded', { trigger: 'iframe_mount' });
      } else if (!embedded) {
        tracker.track('maya_embed_opened', { trigger: 'panel_open' });
      }
      tracker.startEngagementSession({
        avatarId: avatarUrl,
        workflowMode,
        language,
        lipSyncEnabled,
      });
    } else if (!isOpen && wasOpenForAnalyticsRef.current) {
      tracker.stopEngagementSession({ reason: 'close' });
      if (!embedded) {
        tracker.track('maya_embed_closed', { trigger: 'panel_close' });
      }
    }
    wasOpenForAnalyticsRef.current = Boolean(isOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, embedded]);

  useEffect(() => {
    if (siteConfig?.avatarUrl && siteConfig.avatarUrl !== lastSiteAvatarRef.current) {
      lastSiteAvatarRef.current = siteConfig.avatarUrl;
      if (!userSelectedAvatarRef.current) {
        setAvatarUrl(effectiveConfig.avatarUrl);
        const p = getMayaAvatarPreset(effectiveConfig.avatarUrl);
        setAvatarCustomization(loadAvatarCustomizationForId(effectiveConfig.avatarUrl, p?.defaultCustomization));
        if (p?.defaultVoice) setVoiceName(p.defaultVoice);
      }
    }
  }, [siteConfig?.avatarUrl, effectiveConfig.avatarUrl]);

  useEffect(() => {
    if (siteConfig?.framing) {
      setFraming(effectiveConfig.framing);
    }
    if (Array.isArray(siteConfig?.councilAvatars) && siteConfig.councilAvatars.length === 4) {
      setCouncilAvatars(normalizeCouncilAvatars(siteConfig.councilAvatars));
    }
    if (siteConfig?.brandPrimaryColor) {
      setTheme((prev) => ({ ...prev, primary: effectiveConfig.brandPrimaryColor }));
    }
  }, [
    siteConfig?.framing,
    siteConfig?.councilAvatars,
    siteConfig?.brandPrimaryColor,
    effectiveConfig.framing,
    effectiveConfig.brandPrimaryColor,
  ]);

  // Audio & Text compute/playback pause runtime states
  const [audioPlaybackPaused, setAudioPlaybackPaused] = useState(false);
  const [isSynthesizingVoice, setIsSynthesizingVoice] = useState(false);
  const [ttsCallsSaved, setTtsCallsSaved] = useState(0);
  const [queuedMessages, setQueuedMessages] = useState([]);
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);

  // Side/Top Management Drawer ('none' | 'media' | 'theme' | 'settings' | 'memories' | 'kb' | 'pronunciation' | 'studio' | 'mi_amor')
  const [activePanel, setActivePanel] = useState('none');
  const [miAmorStageState, setMiAmorStageState] = useState({
    ageVerified: false,
    userAvatarUrl: null,
    userName: 'You',
    partnerAvatarUrl: null,
    partnerName: 'Alex',
    activeExpression: 'blushing',
    activeGesture: 'relaxed_natural',
    dualView: true,
    stage3dEnabled: true,
    backdropId: 'candlelit_velvet',
    activeBurst: null,
  });
  const [miAmorStageOverrides, setMiAmorStageOverrides] = useState({
    dualView: undefined,
    stage3dEnabled: undefined,
    backdropId: undefined,
    userAvatarUrl: undefined,
    partnerAvatarUrl: undefined,
  });
  const [studioInitialTab, setStudioInitialTab] = useState('notifications');
  const [studioInitialIndices, setStudioInitialIndices] = useState(null);
  const [customModalWidth, setCustomModalWidth] = useState(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = Number(window.localStorage.getItem(MODAL_WIDTH_STORAGE_KEY));
      return Number.isFinite(saved) && saved >= 320 ? saved : null;
    } catch {
      return null;
    }
  });
  const [customStageWidth, setCustomStageWidth] = useState(null);
  const [isResizing, setIsResizing] = useState(false);
  const resizeCleanupRef = useRef(null);
  const layout = useAdaptiveMayaLayout({
    viewMode: activeViewMode,
    expanded,
    hasActivePanel: activePanel !== 'none' || showProminentAvatarDrawer,
    customModalWidth: isMiniView ? null : customModalWidth,
    customStageWidth: isMiniView ? null : customStageWidth,
  });

  const handleSelectViewMode = (nextMode) => {
    const sanitized = sanitizeMayaViewMode(nextMode, 'standard');
    setCustomModalWidth(null);
    setCustomStageWidth(null);
    if (!isViewModeControlled) {
      setInternalViewMode(sanitized);
    }
    onViewModeChange?.(sanitized);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('sentaient:exempt-sync'));
      });
    }
  };

  // Memory State
  const [memories, setMemories] = useState(() => loadMayaMemories());
  const [newMemoryText, setNewMemoryText] = useState('');

  // Conversation History & Content Creation Studio State
  const [activeWidgetConvId, setActiveWidgetConvId] = useState(() => `wconv_${Date.now()}`);
  const [historyEnabled, setHistoryEnabled] = useState(() => isWidgetConversationHistoryEnabled());
  const [promisingContentCount, setPromisingContentCount] = useState(0);
  const notifiedWidgetConvsRef = useRef(new Set());

  // Personality Evaluation State
  const [personalityState, setPersonalityState] = useState(() => loadPersonalityEvaluation());
  useEffect(() => {
    const syncPersonality = () => setPersonalityState(loadPersonalityEvaluation());
    window.addEventListener(PERSONALITY_CHANGE_EVENT, syncPersonality);
    window.addEventListener('storage', syncPersonality);
    return () => {
      window.removeEventListener(PERSONALITY_CHANGE_EVENT, syncPersonality);
      window.removeEventListener('storage', syncPersonality);
    };
  }, []);
  const personalityReport = computePersonalityReport(personalityState);

  // Knowledge Base State
  const [knowledgeBase, setKnowledgeBase] = useState(() => loadKnowledgeBase());
  const [kbSearch, setKbSearch] = useState('');
  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState('Company');
  const [kbContent, setKbContent] = useState('');

  // Pronunciation Studio State
  const [pronunciations, setPronunciations] = useState(() => loadPronunciations());
  const [pronTerm, setPronTerm] = useState('');
  const [pronSpoken, setPronSpoken] = useState('');
  const [pronCategory, setPronCategory] = useState('Company');
  const [pronTestSentence, setPronTestSentence] = useState('Welcome to sentAIent.com — ask Maya about Sphinx.');

  // Avatar & Voice runtime state
  const [emotion, setEmotion] = useState('neutral');
  const [gesture, setGesture] = useState('wave');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Auto-settle one-shot gestures (including opening 'wave') back to idle after choreography plays
  useEffect(() => {
    if (!gesture || gesture === 'idle') return undefined;
    const timer = window.setTimeout(() => {
      setGesture('idle');
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [gesture]);

  useEffect(() => {
    onEmitBridgeEvent?.(isSpeaking ? 'maya:speaking-start' : 'maya:speaking-end', {
      audioDucking: Boolean(effectiveConfig.audioDucking),
    });
  }, [isSpeaking, effectiveConfig.audioDucking, onEmitBridgeEvent]);
  const [audioAnalyser, setAudioAnalyser] = useState(null);
  const [engineBadge, setEngineBadge] = useState(() =>
    loadModalitySettings().textPaused ? 'TEXT PAUSED • 0 AI COMPUTE' : 'GEMINI 3 FLASH'
  );
  const [voiceBadge, setVoiceBadge] = useState(() =>
    loadModalitySettings().voicePaused ? 'AUDIO PAUSED • TEXT ONLY' : 'NEURAL VOICE'
  );

  // Recording / Full-duplex / Live Vision state
  const [isListening, setIsListening] = useState(false);
  const [duplexActive, setDuplexActive] = useState(false);
  const [visionActive, setVisionActive] = useState(false);

  // Avatar Clip Studio & CapCut-style Timeline State
  const stageContainerRef = useRef(null);
  const compositedRecorderRef = useRef(null);
  const speakTurnNonceRef = useRef(0);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [showClipStudioModal, setShowClipStudioModal] = useState(false);
  const [showSportsNetworkDrawer, setShowSportsNetworkDrawer] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.location.search.includes('sportsNetwork=1');
    } catch {
      return false;
    }
  });
  const [showRecordModeMenu, setShowRecordModeMenu] = useState(false);
  const [capturedClipBanner, setCapturedClipBanner] = useState(false);
  const recordingOriginRef = useRef('live-stage');
  const [clipRawVideoUrl, setClipRawVideoUrl] = useState(null);
  const [clipRawVideoBlob, setClipRawVideoBlob] = useState(null);
  const [activeLiveSubtitle, setActiveLiveSubtitle] = useState('');
  const [liveFloatingEmojis, setLiveFloatingEmojis] = useState([]);
  const [clipProject, setClipProject] = useState(() =>
    createClipProject({
      avatarUrl: loadSelectedAvatar() || '/avatars/vrm1-sample.vrm',
      avatarName: 'Maya',
      voiceName: 'Aoede',
    })
  );
  const clipProjectRef = useRef(clipProject);
  const updateClipProject = (next) => {
    clipProjectRef.current = next;
    setClipProject(next);
  };

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const kbFileInputRef = useRef(null);
  const visionVideoRef = useRef(null);
  const visionStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recognitionRef = useRef(null);
  const duplexMicStreamRef = useRef(null);
  const duplexAudioCtxRef = useRef(null);
  const duplexAnalyserRef = useRef(null);
  const activeTurnAbortRef = useRef(null);
  const preserveVoiceOnCloseRef = useRef(false);
  const executeActionRef = useRef(null);

  const updateModality = (patch) => {
    setModality((prev) => saveModalitySettings({ ...prev, ...patch }));
  };

  useEffect(() => {
    if (textScrollPaused || textFeedHidden) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, textScrollPaused, textFeedHidden]);

  useEffect(() => {
    if (!autoPauseOnHidden || typeof document === 'undefined') return undefined;
    const onVisibility = () => {
      if (document.hidden && isSpeaking && !audioPlaybackPaused) {
        sharedMayaVoicePlayer.pausePlayback();
        setAudioPlaybackPaused(true);
        setVoiceBadge('PLAYBACK PAUSED');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [autoPauseOnHidden, isSpeaking, audioPlaybackPaused]);

  useEffect(() => {
    const syncStudioCount = (currentConvRecord = null) => {
      const stored = getWidgetConversations().map((c) => ({
        ...c,
        messages: (c.messages || []).map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: String(m.text || m.content || ''),
          timestamp: m.timestamp,
        })),
      }));
      if (
        currentConvRecord &&
        currentConvRecord.messages?.length &&
        !stored.some((c) => c.id === currentConvRecord.id)
      ) {
        stored.unshift(currentConvRecord);
      }
      const catalog = catalogConversationsForStudio(stored, loadContentStudioState());
      setPromisingContentCount(catalog.unreadCount);
    };

    const hasUserTurn = messages.some((m) => m.role === 'user');
    const canonMsgs = messages.map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: String(m.text || ''),
      ...(m.imageDataUri ? { imageDataUri: m.imageDataUri } : {}),
      ...(Array.isArray(m.attachments) && m.attachments.length > 0
        ? {
            attachments: m.attachments
              .filter((a) => String(a?.mimeType || '').startsWith('image/') && a?.dataUri)
              .slice(0, 2)
              .map((a) => ({ name: a.name || 'Image', mimeType: a.mimeType, dataUrl: a.dataUri })),
          }
        : {}),
      timestamp: m.timestamp || new Date().toISOString(),
    }));
    const existing = getWidgetConversation(activeWidgetConvId);
    const activePreset = getMayaAvatarPreset(avatarUrl);
    const convRecord = {
      id: activeWidgetConvId,
      title:
        existing?.title && existing.title !== 'New Conversation'
          ? existing.title
          : createWidgetAutoTitle(messages.find((m) => m.role === 'user')?.text || 'Concierge Session'),
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      avatarName: activePreset?.name?.split('—')[0]?.trim() || 'Maya AI',
      avatarUrl,
      messages: canonMsgs,
    };

    if (hasUserTurn && features.conversationHistory !== false && historyEnabled) {
      saveWidgetConversation(convRecord);
      setActiveWidgetConversationId(activeWidgetConvId);
    }

    syncStudioCount(hasUserTurn ? convRecord : null);

    const lastMsg = messages[messages.length - 1];
    if (hasUserTurn && lastMsg && lastMsg.role !== 'user') {
      const review = evaluateConversationForContent(convRecord);
      if (review.isPromising && !notifiedWidgetConvsRef.current.has(convRecord.id)) {
        notifiedWidgetConvsRef.current.add(convRecord.id);
        notify({ message: `🌟 Promising Content Flagged (${review.overallScore}/100) — open Studio to publish!`, tone: 'info' });
      }
    }

    if (typeof window === 'undefined') return undefined;
    const onStudioUpdate = () => syncStudioCount(hasUserTurn ? convRecord : null);
    const onHistoryPref = () => setHistoryEnabled(isWidgetConversationHistoryEnabled());
    window.addEventListener(CONTENT_STUDIO_STATE_EVENT, onStudioUpdate);
    window.addEventListener(WIDGET_HISTORY_EVENT, onHistoryPref);
    return () => {
      window.removeEventListener(CONTENT_STUDIO_STATE_EVENT, onStudioUpdate);
      window.removeEventListener(WIDGET_HISTORY_EVENT, onHistoryPref);
    };
  }, [messages, activeWidgetConvId, historyEnabled, features.conversationHistory, avatarUrl]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autopilotClip') === '1' && peekAutopilotPendingClip()) {
      const staged = consumeAutopilotPendingClip();
      if (staged?.project) {
        updateClipProject(createClipProject(staged.project));
        setShowClipStudioModal(true);
      }
    }
  }, [isOpen]);

  const stopAllHardware = ({ keepVoice = false } = {}) => {
    if (activeTurnAbortRef.current) {
      try {
        activeTurnAbortRef.current.abort('closed');
      } catch {
        // ignore
      }
      activeTurnAbortRef.current = null;
    }
    setIsThinking(false);
    if (!keepVoice) {
      sharedMayaVoicePlayer.stop();
      setIsSpeaking(false);
      setAudioPlaybackPaused(false);
      setIsSynthesizingVoice(false);
      setAudioAnalyser(null);
    }

    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
    recognitionRef.current = null;

    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    mediaRecorderRef.current = null;
    setIsListening(false);

    try {
      duplexMicStreamRef.current?.getTracks?.().forEach((t) => t.stop());
    } catch {
      // ignore
    }
    duplexMicStreamRef.current = null;
    duplexAnalyserRef.current = null;

    try {
      duplexAudioCtxRef.current?.close?.();
    } catch {
      // ignore
    }
    duplexAudioCtxRef.current = null;
    setDuplexActive(false);

    try {
      visionStreamRef.current?.getTracks?.().forEach((t) => t.stop());
    } catch {
      // ignore
    }
    visionStreamRef.current = null;
    setVisionActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      const keepVoice = preserveVoiceOnCloseRef.current;
      preserveVoiceOnCloseRef.current = false;
      stopAllHardware({ keepVoice });
    }
    return () => {
      if (!isOpen) return;
      const keepVoice = preserveVoiceOnCloseRef.current;
      preserveVoiceOnCloseRef.current = false;
      stopAllHardware({ keepVoice });
    };
  }, [isOpen]);

  // VAD Barge-in loop during Full-Duplex mode
  useEffect(() => {
    if (!duplexActive) return;
    const id = window.setInterval(() => {
      const { shouldInterrupt } = evaluateBargeIn({
        analyser: duplexAnalyserRef.current,
        isAvatarSpeaking: isSpeaking,
        threshold: 0.085,
      });
      if (shouldInterrupt) {
        sharedMayaVoicePlayer.stop();
        setIsSpeaking(false);
      }
    }, 180);
    return () => window.clearInterval(id);
  }, [duplexActive, isSpeaking]);

  const handleExplainAppRef = useRef(null);
  const sendMessageRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !pendingAppBriefing) return;
    handleExplainAppRef.current?.(pendingAppBriefing);
    onConsumedAppBriefing?.();
  }, [isOpen, pendingAppBriefing]);

  useEffect(() => {
    if (!isOpen || !pendingPrompt) return;
    const promptToSend = String(pendingPrompt).trim();
    onConsumedPrompt?.();
    if (!promptToSend) return;
    sendMessageRef.current?.(promptToSend, { bypassPauseCheck: true });
  }, [isOpen, pendingPrompt]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onExplain = (ev) => {
      const id = ev?.detail?.appId;
      if (id) handleExplainAppRef.current?.(id);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !embedded) onClose?.();
    };
    window.addEventListener(MAYA_EXPLAIN_APP_EVENT, onExplain);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(MAYA_EXPLAIN_APP_EVENT, onExplain);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, embedded, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isRecordingClip) return undefined;
    const id = window.setInterval(() => {
      if (compositedRecorderRef.current) {
        setRecordingElapsedSec(compositedRecorderRef.current.getElapsedSec());
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [isRecordingClip]);

  useEffect(() => {
    if (!embedded || typeof window === 'undefined' || !window.parent || window.parent === window) {
      return;
    }
    const expandedFrame = workflowMode === 'council' || showClipStudioModal || activePanel === 'mi_amor';
    let targetOrigin = '';
    const refCandidate = parentOrigin || document.referrer || '';
    if (refCandidate && /^https?:\/\//i.test(refCandidate)) {
      try {
        targetOrigin = new URL(refCandidate).origin;
      } catch {}
    }
    if (targetOrigin) {
      window.parent.postMessage({ type: 'maya:resize', expanded: expandedFrame, channelToken }, targetOrigin);
    }
  }, [embedded, workflowMode, showClipStudioModal, activePanel, parentOrigin, channelToken]);

  useEffect(() => {
    return () => {
      resizeCleanupRef.current?.();
    };
  }, []);

  const hasPhotorealistic =
    (isVerifiedAdmin ? Boolean(canUsePhotorealistic) : Boolean(canUsePhotorealistic) || hasPhotorealisticAccess(passport)) &&
    (isVerifiedAdmin || !isExternalClient || features.livePhotorealistic !== false);

  useEffect(() => {
    if (showClipStudioModal && !prevClipStudioOpenRef.current) {
      embedTrackerRef.current?.track('maya_clip_studio_opened', {
        avatarId: avatarUrl,
        workflowMode,
      });
    }
    prevClipStudioOpenRef.current = Boolean(showClipStudioModal);
  }, [showClipStudioModal, avatarUrl, workflowMode]);

  useEffect(() => {
    if (!hasPhotorealistic && avatarRenderMode === 'photorealistic') {
      setAvatarRenderMode('3d');
    }
  }, [hasPhotorealistic, avatarRenderMode]);

  const isMayaBackdropModal = !embedded && Boolean(isOpen) && !isMiniView;
  const isFullExpanded =
    isMayaBackdropModal &&
    (Boolean(expanded) || layout.modalWidth >= layout.availW * 0.75);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    window.__sentaientMayaOpen = isMayaBackdropModal;
    window.__sentaientMayaExpanded = isFullExpanded;
    window.dispatchEvent(
      new CustomEvent('sentaient:maya-expanded-change', {
        detail: { open: isMayaBackdropModal, expanded: isFullExpanded },
      })
    );
    window.dispatchEvent(new Event('sentaient:exempt-sync'));
    return () => {
      window.__sentaientMayaOpen = false;
      window.__sentaientMayaExpanded = false;
      window.dispatchEvent(
        new CustomEvent('sentaient:maya-expanded-change', {
          detail: { open: false, expanded: false },
        })
      );
      window.dispatchEvent(new Event('sentaient:exempt-sync'));
    };
  }, [isMayaBackdropModal, isFullExpanded, activeViewMode]);

  if (!isOpen) return null;

  const resetHorizontalResize = () => {
    resizeCleanupRef.current?.();
    setCustomModalWidth(null);
    setCustomStageWidth(null);
    setIsResizing(false);
    try {
      window.localStorage.removeItem(MODAL_WIDTH_STORAGE_KEY);
    } catch {
      // ignore storage error
    }
  };

  const startModalHorizontalResize = (e) => {
    if (embedded) return;
    e.preventDefault();
    e.stopPropagation();
    resizeCleanupRef.current?.();

    const startX = e.clientX;
    const startModalW = layout.modalWidth;
    const startStageW = layout.stageWidth;
    const isSplit = layout.useSplitLayout;
    const minW = layout.minModalWidth || 340;
    const maxW = layout.availW || window.innerWidth;
    let latestModalW = startModalW;

    setIsResizing(true);

    const onMove = (ev) => {
      const dx = startX - ev.clientX;
      const nextModalW = Math.max(minW, Math.min(maxW, Math.round(startModalW + dx)));
      latestModalW = nextModalW;
      setCustomModalWidth(nextModalW);
      if (isSplit) {
        const maxStageW = Math.max(240, nextModalW - 280);
        const nextStageW = Math.max(220, Math.min(maxStageW, startStageW + (nextModalW - startModalW)));
        setCustomStageWidth(nextStageW);
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      resizeCleanupRef.current = null;
      setIsResizing(false);
    };

    const onUp = () => {
      cleanup();
      try {
        window.localStorage.setItem(MODAL_WIDTH_STORAGE_KEY, String(latestModalW));
      } catch {
        // ignore storage error
      }
    };

    resizeCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startStageSplitterResize = (e) => {
    if (!layout.useSplitLayout) return;
    e.preventDefault();
    e.stopPropagation();
    resizeCleanupRef.current?.();

    const startX = e.clientX;
    const startStageW = layout.stageWidth;
    const maxStageW = Math.max(240, layout.modalWidth - 280);
    setIsResizing(true);

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const nextStageW = Math.max(220, Math.min(maxStageW, Math.round(startStageW + dx)));
      setCustomStageWidth(nextStageW);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      resizeCleanupRef.current = null;
      setIsResizing(false);
    };

    const onUp = () => cleanup();

    resizeCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const togglePanel = (name) => {
    setShowProminentAvatarDrawer(false);
    setActivePanel((prev) => (prev === name ? 'none' : name));
  };

  const applyStudioProfileToRuntime = (profile, targetAvatarId = avatarUrl) => {
    if (!profile) return;
    if (profile.bodyPoseId) setBodyPose(profile.bodyPoseId);
    if (profile.rigPoseSnapshot) {
      setSavedRigPose(profile.rigPoseSnapshot);
      stageRigHandleRef.current?.applyPoseSnapshot?.(profile.rigPoseSnapshot);
    } else {
      setSavedRigPose(null);
      stageRigHandleRef.current?.clearManualPose?.();
    }
    if (profile.expressionId) setEmotion(profile.expressionId);
    if (Number.isFinite(profile.expressionIntensity)) setExpressionIntensity(profile.expressionIntensity);
    if (profile.framing) setFraming(profile.framing);
    if (profile.lightingPreset) updateModality({ lightingPreset: profile.lightingPreset });
    if (Number.isFinite(profile.voiceRate)) setVoiceRate(profile.voiceRate);
    if (Number.isFinite(profile.voicePitch)) setVoicePitch(profile.voicePitch);
    if (profile.responseStyle) setResponseStyle(profile.responseStyle);
    if (profile.voiceName) setVoiceName(profile.voiceName);
    if (profile.wardrobeSnapshot && typeof profile.wardrobeSnapshot === 'object') {
      setAvatarCustomization(profile.wardrobeSnapshot);
    }
    const preset = getMayaAvatarPreset(targetAvatarId);
    const introMsg = buildDynamicIntroMessage({
      avatarPreset: preset,
      effectiveConfig,
      customIntroTemplate:
        profile.introMessageTemplate || getEffectiveIntroTemplate(targetAvatarId, studioProfilesState),
    });
    setMessages((prev) => {
      if (prev.some((m) => m.role === 'user')) return prev;
      return [{ role: 'maya', text: introMsg, actions: [] }];
    });
  };

  const handleAvatarChange = (id) => {
    userSelectedAvatarRef.current = true;
    saveSelectedAvatar(id);
    setAvatarUrl(id);
    embedTrackerRef.current?.track('maya_avatar_changed', { avatarId: id });
    const preset = getMayaAvatarPreset(id);
    setAvatarCustomization(loadAvatarCustomizationForId(id, preset?.defaultCustomization));
    if (preset?.defaultVoice) {
      setVoiceName(preset.defaultVoice);
    }
    const latestProfiles = loadStudioProfilesState();
    setStudioProfilesState(latestProfiles);
    const activeProf = resolveActiveStudioProfile(id, latestProfiles);
    if (activeProf) {
      setBodyPose(activeProf.bodyPoseId || 'relaxed_natural');
      setExpressionIntensity(activeProf.expressionIntensity ?? 1.0);
      setVoiceRate(activeProf.voiceRate ?? 1.0);
      setVoicePitch(activeProf.voicePitch ?? 1.0);
      if (activeProf.expressionId) setEmotion(activeProf.expressionId);
      if (activeProf.framing) setFraming(activeProf.framing);
      if (activeProf.lightingPreset) updateModality({ lightingPreset: activeProf.lightingPreset });
      setSavedRigPose(activeProf.rigPoseSnapshot || null);
    } else {
      setSavedRigPose(null);
    }
    const introTpl =
      activeProf?.introMessageTemplate || getEffectiveIntroTemplate(id, latestProfiles);
    const nextGreeting = buildDynamicIntroMessage({
      avatarPreset: preset,
      effectiveConfig,
      customIntroTemplate: introTpl,
    });
    setMessages((prev) => {
      const hasUserTurn = prev.some((m) => m.role === 'user');
      if (hasUserTurn) return prev;
      return [{ role: 'maya', text: nextGreeting, actions: [] }];
    });
    if ((activeProf?.autoSpeakIntro || latestProfiles.autoSpeakIntro) && !voicePaused && features.voice) {
      window.setTimeout(() => speakText(nextGreeting, false, { fastStart: true }), 80);
    }
  };

  const handleSelectCouncilSeat = (seatIdx) => {
    setActiveCouncilSeat(seatIdx);
    const seatAvatarId = councilAvatars[seatIdx];
    const preset = getMayaAvatarPreset(seatAvatarId);
    if (preset?.defaultVoice) {
      setVoiceName(preset.defaultVoice);
    }
  };

  const handleChangeCouncilAvatar = (seatIdx, nextAvatarId) => {
    const nextList = councilAvatars.map((id, i) => (i === seatIdx ? nextAvatarId : id));
    const saved = saveCouncilAvatars(nextList);
    setCouncilAvatars(saved);
    if (seatIdx === activeCouncilSeat) {
      const preset = getMayaAvatarPreset(saved[seatIdx]);
      if (preset?.defaultVoice) {
        setVoiceName(preset.defaultVoice);
      }
    }
  };

  const handleRandomizeCouncil = () => {
    const saved = saveCouncilAvatars(randomizeCouncilAvatars());
    setCouncilAvatars(saved);
    const preset = getMayaAvatarPreset(saved[activeCouncilSeat]);
    if (preset?.defaultVoice) {
      setVoiceName(preset.defaultVoice);
    }
  };

  const handleResetCouncil = () => {
    const saved = saveCouncilAvatars(COUNCIL_SEATS.map((s) => s.defaultAvatarId));
    setCouncilAvatars(saved);
    const preset = getMayaAvatarPreset(saved[activeCouncilSeat]);
    if (preset?.defaultVoice) {
      setVoiceName(preset.defaultVoice);
    }
  };

  const handleToggleLiveRenderMode = async () => {
    const nextMode = avatarRenderMode === 'photorealistic' ? '3d' : 'photorealistic';
    if (nextMode === 'photorealistic' && !hasPhotorealistic) {
      notify({
        title: 'Premium & Enterprise Only',
        message: 'Photorealistic Live Streaming (Simli / HeyGen / Tavus) unlocks on Premium, Enterprise, or Admin plans.',
        tone: 'warning',
      });
      return;
    }
    setAvatarRenderMode(nextMode);
    if (nextMode === 'photorealistic') {
      const res = await requestWebsiteLiveAvatarSession({
        provider: liveAvatarCfg.provider,
        avatarId: avatarUrl,
        faceId: liveAvatarCfg.faceId,
        byokApiKey: liveAvatarCfg.byokApiKey,
      });
      setLiveSession(res);
    }
  };

  const handleCustomDigitalTwinUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const blobUrl = URL.createObjectURL(file);
      userSelectedAvatarRef.current = true;
      setAvatarUrl(blobUrl);
      setAvatarRenderMode('3d');
    } catch {
      // Ignore object URL creation issues
    }
    e.target.value = '';
  };

  const handleSelectThemePreset = (preset) => {
    setTheme(saveMayaTheme(preset));
  };

  const handleUpdateCustomColor = (key, hexValue) => {
    const patch = { id: 'custom', name: 'Custom', [key]: hexValue };
    if (key === 'surface') {
      patch.stageTop = hexValue;
    }
    setTheme(saveMayaTheme(patch));
  };

  const handleResetTheme = () => {
    setTheme(resetMayaTheme());
  };

  const handleStopAudioNow = () => {
    speakTurnNonceRef.current += 1;
    sharedMayaVoicePlayer.stop();
    setIsSpeaking(false);
    setAudioPlaybackPaused(false);
    setIsSynthesizingVoice(false);
    setVoiceBadge(voicePaused ? 'AUDIO PAUSED • TEXT ONLY' : 'NEURAL VOICE');
  };

  const handlePausePlayback = async () => {
    await sharedMayaVoicePlayer.pausePlayback();
    setAudioPlaybackPaused(true);
    setVoiceBadge('PLAYBACK PAUSED');
  };

  const handleResumePlayback = async () => {
    await sharedMayaVoicePlayer.resumePlayback();
    setAudioPlaybackPaused(false);
    setVoiceBadge(`GEMINI TTS (${voiceName.toUpperCase()})`);
  };

  const handleToggleVoicePaused = () => {
    const nextPaused = !voicePaused;
    updateModality({ voicePaused: nextPaused });
    embedTrackerRef.current?.track('maya_voice_toggled', {
      voicePaused: nextPaused,
      detail: nextPaused ? 'paused' : 'enabled',
    });
    if (nextPaused) {
      speakTurnNonceRef.current += 1;
      sharedMayaVoicePlayer.stop();
      setIsSpeaking(false);
      setAudioPlaybackPaused(false);
      setIsSynthesizingVoice(false);
      setVoiceBadge('AUDIO PAUSED • TEXT ONLY');
      if (duplexActive) {
        toggleDuplexCall();
      }
    } else {
      setVoiceBadge('NEURAL VOICE');
    }
  };

  const handleToggleLipSync = () => {
    const nextVal = !lipSyncEnabled;
    updateModality({ lipSyncEnabled: nextVal });
    embedTrackerRef.current?.track('maya_lipsync_toggled', {
      lipSyncEnabled: nextVal,
      detail: nextVal ? 'on' : 'off',
    });
  };

  const handleChangeLipSyncIntensity = (nextIntensity) => {
    updateModality({ lipSyncIntensity: nextIntensity });
  };

  const handleAbortActiveTurn = () => {
    if (activeTurnAbortRef.current) {
      try {
        activeTurnAbortRef.current.abort('user_paused');
      } catch {
        // ignore
      }
      activeTurnAbortRef.current = null;
    }
    setIsThinking(false);
    setEmotion('neutral');
    setGesture('idle');
  };

  const handleToggleTextPaused = () => {
    const nextPaused = !textPaused;
    updateModality({ textPaused: nextPaused });
    if (nextPaused) {
      handleAbortActiveTurn();
      setEngineBadge('TEXT PAUSED • 0 AI COMPUTE');
    } else {
      setEngineBadge('GEMINI 3 FLASH');
    }
  };

  const handleApplyModePreset = (preset) => {
    if (preset === 'full') {
      updateModality({ voicePaused: false, textPaused: false, textFeedHidden: false });
      setVoiceBadge('NEURAL VOICE');
      setEngineBadge('GEMINI 3 FLASH');
    } else if (preset === 'text_only') {
      sharedMayaVoicePlayer.stop();
      setIsSpeaking(false);
      setAudioPlaybackPaused(false);
      setIsSynthesizingVoice(false);
      if (duplexActive) toggleDuplexCall();
      updateModality({ voicePaused: true, textPaused: false, textFeedHidden: false });
      setVoiceBadge('AUDIO PAUSED • TEXT ONLY');
      setEngineBadge('GEMINI 3 FLASH');
    } else if (preset === 'voice_only') {
      updateModality({ voicePaused: false, textPaused: false, textFeedHidden: true });
      setVoiceBadge('NEURAL VOICE');
      setEngineBadge('GEMINI 3 FLASH');
    } else if (preset === 'standby') {
      sharedMayaVoicePlayer.stop();
      setIsSpeaking(false);
      setAudioPlaybackPaused(false);
      setIsSynthesizingVoice(false);
      if (duplexActive) toggleDuplexCall();
      handleAbortActiveTurn();
      updateModality({ voicePaused: true, textPaused: true });
      setVoiceBadge('AUDIO PAUSED • TEXT ONLY');
      setEngineBadge('TEXT PAUSED • 0 AI COMPUTE');
    }
  };

  const handleStampClipEmoji = (item) => {
    if (!compositedRecorderRef.current) return;
    const tSec = compositedRecorderRef.current.getElapsedSec();
    const prev = clipProjectRef.current;
    const expanded = {
      ...prev,
      durationSec: Math.max(prev.durationSec, tSec + 1.8),
    };
    const updated = insertEmojiOnTimeline(expanded, {
      emoji: item.emoji,
      label: item.label,
      expressionId: item.expressionId,
      startSec: tSec,
      durationSec: 1.6,
      source: 'live-click',
    });
    updateClipProject(updated);
    const newest = updated.emojis[updated.emojis.length - 1];
    if (newest) {
      const pop = { id: newest.id, emoji: newest.emoji, xPct: newest.xPct, yPct: newest.yPct };
      setLiveFloatingEmojis((list) => [...list, pop]);
      window.setTimeout(() => {
        setLiveFloatingEmojis((list) => list.filter((p) => p.id !== pop.id));
      }, 1600);
    }
  };

  const hasClipAccess =
    !isExternalClient && (Boolean(canUseClipStudio) || hasClipStudioAccess(passport));

  const requireClipStudioAccess = () => {
    if (hasClipAccess) return true;
    setShowRecordModeMenu(false);
    notify({
      title: 'Maya Premium & Enterprise Only',
      message: 'Clip Studio creation and export require a Premium, Enterprise, or sentAIent Admin account.',
      type: 'warning',
    });
    setShowClipStudioModal(true);
    return false;
  };

  const handleToggleRecordClip = async (opts = {}) => {
    const hasActiveRecorder = Boolean(compositedRecorderRef.current);
    const shouldStop =
      opts?.action === 'stop'
        ? true
        : opts?.action === 'start'
        ? false
        : hasActiveRecorder;

    if (!shouldStop && !requireClipStudioAccess()) return;

    if (shouldStop) {
      if (!compositedRecorderRef.current) {
        setIsRecordingClip(false);
        setShowRecordModeMenu(false);
        setRecordingElapsedSec(0);
        return;
      }
      const { blob, durationSec } = await compositedRecorderRef.current.stop();
      compositedRecorderRef.current = null;
      setIsRecordingClip(false);
      setShowRecordModeMenu(false);
      setRecordingElapsedSec(0);
      setActiveLiveSubtitle('');
      if (clipRawVideoUrl) URL.revokeObjectURL(clipRawVideoUrl);
      const url = URL.createObjectURL(blob);
      setClipRawVideoBlob(blob);
      setClipRawVideoUrl(url);
      let finalProj = createClipProject({
        ...clipProjectRef.current,
        durationSec: Math.max(durationSec, clipProjectRef.current.durationSec),
        trimEndSec: Math.max(durationSec, clipProjectRef.current.durationSec),
      });
      if (finalProj.subtitles.length === 0 && finalProj.script) {
        finalProj = syncSubtitlesFromScript(finalProj, finalProj.script);
      }
      updateClipProject(finalProj);
      saveClipToInbox(finalProj);
      if (recordingOriginRef.current === 'clip-studio') {
        setCapturedClipBanner(false);
        setShowClipStudioModal(true);
        notify('Studio recording ready — edit timeline tracks, trim, or export!', 'success');
      } else {
        setCapturedClipBanner(true);
        notify('Live clip saved — click Edit in Clip Studio or Download anytime.', 'success');
      }
      return;
    }

    if (compositedRecorderRef.current) return;
    const canvas = stageContainerRef.current?.querySelector('canvas');
    if (!canvas) {
      notify('Wait for the 3D avatar stage to finish loading before recording.', 'warning');
      return;
    }

    const origin = opts?.origin || 'live-stage';
    recordingOriginRef.current = origin;
    setShowRecordModeMenu(false);
    setCapturedClipBanner(false);
    if (origin === 'clip-studio') {
      setShowClipStudioModal(false);
    }

    const activePreset = getMayaAvatarPreset(
      workflowMode === 'council' ? councilAvatars[activeCouncilSeat] || avatarUrl : avatarUrl
    );
    const resolvedVoice =
      activePreset?.gender && activePreset.gender !== 'neutral'
        ? (MAYA_VOICES.find((v) => v.id === voiceName && v.gender === activePreset.gender)?.id ||
          activePreset.defaultVoice ||
          voiceName)
        : voiceName;
    const { id: _prevId, createdAt: _prevCreated, ...restPrev } = clipProjectRef.current;
    const freshProj = opts?.preserveChoreography
      ? createClipProject({
          ...restPrev,
          title: restPrev.title || `${activePreset?.name?.split('—')[0]?.trim() || 'Maya'} Clip`,
          senderName: restPrev.senderName || passport?.name || 'sentAIent Visitor',
          avatarUrl,
          avatarName: activePreset?.name?.split('—')[0]?.trim() || 'Maya',
          voiceName: resolvedVoice,
          subtitles: [],
          audioSegments: [],
        })
      : createClipProject({
          title: `${activePreset?.name?.split('—')[0]?.trim() || 'Maya'} Clip`,
          senderName: passport?.name || 'sentAIent Visitor',
          avatarUrl,
          avatarName: activePreset?.name?.split('—')[0]?.trim() || 'Maya',
          voiceName: resolvedVoice,
          durationSec: 6,
        });
    updateClipProject(freshProj);

    try {
      const recorder = new CompositedClipRecorder(
        canvas,
        () => clipProjectRef.current,
        sharedMayaVoicePlayer.getRecordingAudioStream(),
        { burnOverlaysDuringCapture: origin !== 'clip-studio' }
      );
      recorder.start();
      compositedRecorderRef.current = recorder;
      setIsRecordingClip(true);
      setRecordingElapsedSec(0);
      notify('Recording avatar + choreography + subtitles!', 'info');
    } catch (err) {
      compositedRecorderRef.current = null;
      setIsRecordingClip(false);
      if (origin === 'clip-studio') {
        setShowClipStudioModal(true);
      }
      notify(err?.message || 'Unable to start video capture on this browser.', 'warning');
    }
  };

  const handleSpeakScriptAndRecord = async (scriptText, scheduledActions, opts = {}) => {
    if (!requireClipStudioAccess()) return;
    const clean = stripScriptActionTags(String(scriptText || '').trim());
    if (!clean) return;
    const actionsList = Array.isArray(scheduledActions)
      ? scheduledActions
      : clipProjectRef.current.actions || [];
    updateClipProject(
      createClipProject({
        ...clipProjectRef.current,
        script: scriptText,
        actions: actionsList,
      })
    );
    setShowClipStudioModal(false);

    let actionTimer = null;
    let didStartRecording = false;
    const startRecordingAndChoreography = async () => {
      if (didStartRecording) return;
      didStartRecording = true;
      if (!compositedRecorderRef.current) {
        await handleToggleRecordClip({ action: 'start', preserveChoreography: true, origin: 'clip-studio' });
      }
      let lastCueKey = '';
      actionTimer = window.setInterval(() => {
        if (!compositedRecorderRef.current) return;
        const elapsed = compositedRecorderRef.current.getElapsedSec();
        const activeCue = getActiveActionAtTime(clipProjectRef.current.actions || actionsList, elapsed);
        const cueKey = activeCue ? `${activeCue.id}:${activeCue.expression}:${activeCue.movement}` : 'idle';
        if (cueKey !== lastCueKey) {
          lastCueKey = cueKey;
          setEmotion(activeCue?.expression || 'neutral');
          setGesture(activeCue?.movement || 'idle');
        }
      }, 60);
    };

    try {
      if (opts?.instantVoice) {
        await startRecordingAndChoreography();
      }
      await speakText(clean, true, {
        fastStart: true,
        preferInstantVoice: Boolean(opts?.instantVoice),
        voiceStylePromptOverride: CONVERSATIONAL_VOICE_STYLE_PROMPT,
        onPlaybackStart: startRecordingAndChoreography,
      });
      if (compositedRecorderRef.current) {
        await new Promise((r) => setTimeout(r, 250));
        await handleToggleRecordClip({ action: 'stop', preserveChoreography: true, origin: 'clip-studio' });
      } else {
        setShowClipStudioModal(true);
      }
    } finally {
      if (actionTimer) window.clearInterval(actionTimer);
      setEmotion('neutral');
      setGesture('idle');
    }
  };

  const handleOpenClipStudio = () => {
    setShowRecordModeMenu(false);
    if (!hasClipAccess) {
      setShowClipStudioModal(true);
      return;
    }
    setCapturedClipBanner(false);
    if (!isRecordingClip && clipProject.subtitles.length === 0) {
      const activePreset = getMayaAvatarPreset(
      workflowMode === 'council' ? councilAvatars[activeCouncilSeat] || avatarUrl : avatarUrl
    );
      const lastAi = [...messages].reverse().find((m) => m.role === 'maya')?.text || '';
      const cues = lastAi ? buildSubtitleCuesFromSpeech(lastAi, 0, Math.max(4, lastAi.length / 14.5)) : [];
      updateClipProject(
        createClipProject({
          ...clipProject,
          avatarUrl,
          avatarName: activePreset?.name?.split('—')[0]?.trim() || 'Maya',
          voiceName,
          subtitles: cues,
          durationSec: cues.length ? Math.max(4, cues[cues.length - 1].endSec + 0.5) : 6,
        })
      );
    }
    setShowClipStudioModal(true);
  };

  const speakSingleTurn = async (
    textToSpeak,
    presetOverride = null,
    forceSpeak = false,
    turnNonce = null,
    speechOpts = {}
  ) => {
    if (!textToSpeak || !features.voice) return { voiceSource: 'skipped' };
    if (turnNonce !== null && turnNonce !== speakTurnNonceRef.current) {
      return { voiceSource: 'cancelled' };
    }
    const activePreset =
      presetOverride ||
      getMayaAvatarPreset(
        workflowMode === 'council' ? councilAvatars[activeCouncilSeat] || avatarUrl : avatarUrl
      );
    const candidateVoice = presetOverride?.defaultVoice || voiceName;
    const resolvedVoice =
      activePreset?.gender && activePreset.gender !== 'neutral'
        ? (MAYA_VOICES.find((v) => v.id === candidateVoice && v.gender === activePreset.gender)?.id ||
          activePreset.defaultVoice ||
          candidateVoice)
        : candidateVoice;
    if (resolvedVoice && resolvedVoice !== voiceName) {
      setVoiceName(resolvedVoice);
    }
    const mergedStylePrompt = [
      activePreset?.voiceStylePrompt || '',
      activeWorldCall?.person ? compileWorldPersonVoicePrompt(activeWorldCall.person) : '',
      speechOpts?.voiceStylePromptOverride || '',
    ]
      .filter(Boolean)
      .join(' ');
    const res = await sharedMayaVoicePlayer.speak(textToSpeak, {
      voiceName: resolvedVoice,
      voiceStylePrompt: mergedStylePrompt,
      gender: activePreset?.gender || 'female',
      lang: language || 'en-US',
      rate: voiceRate,
      pitch: voicePitch,
      pronunciations,
      knowledgeBase,
      allowBrowserFallback: allowBrowserFallback || Boolean(speechOpts?.fastStart),
      forceStudio: forceSpeak,
      fastStart: Boolean(speechOpts?.fastStart),
      preferInstantVoice: Boolean(speechOpts?.preferInstantVoice),
      onStatus: (st) => {
        if (st === 'synthesizing') {
          setIsSynthesizingVoice(true);
          setVoiceBadge('GEMINI TTS • GENERATING…');
        }
      },
      onAnalyser: (an) => setAudioAnalyser(an),
      onStart: async ({ voiceSource, analyser, quotaExceeded }) => {
        if (speechOpts?.onPlaybackStart) {
          await speechOpts.onPlaybackStart();
        }
        setIsSynthesizingVoice(false);
        setAudioPlaybackPaused(false);
        setIsSpeaking(true);
        setAudioAnalyser(analyser || null);
        setVoiceBadge(
          voiceSource === 'gemini'
            ? `GEMINI TTS (${resolvedVoice.toUpperCase()})`
            : quotaExceeded
            ? 'BROWSER VOICE (GEMINI QUOTA)'
            : 'BROWSER VOICE'
        );
        if (compositedRecorderRef.current) {
          const recStart = compositedRecorderRef.current.getElapsedSec();
          const clean = String(textToSpeak || '').replace(/[*_#>~`]/g, '').trim();
          const estDur = Math.max(1.2, clean.length / 14.5);
          const cues = buildSubtitleCuesFromSpeech(clean, recStart, recStart + estDur);
          const nextDur = Math.max(clipProjectRef.current.durationSec, recStart + estDur + 0.3);
          const prev = clipProjectRef.current;
          updateClipProject({
            ...prev,
            durationSec: nextDur,
            trimStartSec: 0,
            trimEndSec: nextDur,
            subtitles: [...prev.subtitles, ...cues],
            audioSegments: [
              ...prev.audioSegments,
              {
                id: `aud_${Date.now().toString(36)}`,
                label: activePreset?.name || prev.avatarName,
                startSec: recStart,
                endSec: Math.round((recStart + estDur) * 100) / 100,
                text: clean,
              },
            ],
          });
          setActiveLiveSubtitle(clean);
        }
      },
      onError: () => {
        setIsSynthesizingVoice(false);
        setAudioPlaybackPaused(false);
        setIsSpeaking(false);
        setAudioAnalyser(null);
        setActiveLiveSubtitle('');
        setVoiceBadge('VOICE BUSY • RETRY');
      },
      onEnd: () => {
        setIsSynthesizingVoice(false);
        setAudioPlaybackPaused(false);
        setIsSpeaking(false);
        setAudioAnalyser(null);
        setActiveLiveSubtitle('');
      },
    });
    if (res?.voiceSource === 'browser') {
      setVoiceBadge(res?.quotaExceeded ? 'BROWSER VOICE (GEMINI QUOTA)' : 'BROWSER VOICE');
    } else if (res?.voiceSource === 'unavailable') {
      setIsSynthesizingVoice(false);
      setAudioPlaybackPaused(false);
      setIsSpeaking(false);
      setVoiceBadge(res?.quotaExceeded ? 'GEMINI QUOTA EXCEEDED' : 'VOICE BUSY • RETRY');
    }
    return res;
  };

  const speakText = async (textToSpeak, forceSpeak = false, speechOpts = {}) => {
    if (!textToSpeak || !features.voice) return;
    if (voicePaused && !forceSpeak) {
      setTtsCallsSaved((n) => n + 1);
      setVoiceBadge('AUDIO PAUSED • TEXT ONLY');
      return;
    }
    const turnNonce = ++speakTurnNonceRef.current;
    if (workflowMode === 'council') {
      const segments = parseCouncilSpeechSegments(textToSpeak);
      if (segments.length >= 2) {
        for (const seg of segments) {
          if (turnNonce !== speakTurnNonceRef.current) break;
          setActiveCouncilSeat(seg.seatIdx);
          const seatPreset = getMayaAvatarPreset(councilAvatars[seg.seatIdx] || avatarUrl);
          const res = await speakSingleTurn(seg.text, seatPreset, forceSpeak, turnNonce, speechOpts);
          if (res?.voiceSource === 'cancelled') break;
        }
        return;
      }
    }
    await speakSingleTurn(textToSpeak, null, forceSpeak, turnNonce, speechOpts);
  };

  const handleExplainApp = (appId) => {
    const briefing = getAppFeatureBriefing(appId);
    setActivePanel('none');
    setEmotion('happy');
    setGesture('nod');
    setMessages((prev) => [
      ...prev,
      {
        role: 'maya',
        text: briefing.text,
        actions: briefing.actions,
      },
    ]);
    speakText(briefing.spokenText);
  };
  handleExplainAppRef.current = handleExplainApp;

  const handlePlayDailyBriefing = (briefing) => {
    if (!briefing?.script) return;
    setActivePanel('none');
    setEmotion('happy');
    setGesture('nod');
    const url = briefing.webAppHandoffUrl || `https://sentaient.com/${briefing.brandId || ''}`;
    setMessages((prev) => [
      ...prev,
      {
        role: 'maya',
        text: `**${briefing.hook}**\n\n${briefing.script}`,
        actions: [
          {
            label: `Open ${briefing.brandName || 'App'}`,
            url,
            appId: briefing.brandId || 'sentaient',
          },
        ],
      },
    ]);
    speakText(briefing.script, true, { fastStart: true });
  };

  const handleAvatarSharePersonalityProgress = (focusCategoryId) => {
    const latest = loadPersonalityEvaluation();
    const briefing = buildAvatarProgressBriefing(latest, { focusCategoryId });
    setActivePanel('none');
    setEmotion('happy');
    setGesture('nod');
    setMessages((prev) => [
      ...prev,
      {
        role: 'maya',
        text: briefing.text,
        actions: briefing.actions,
      },
    ]);
    speakText(briefing.spokenText);
  };

  const handleAvatarAskPersonalityQuestion = (categoryId) => {
    const latest = loadPersonalityEvaluation();
    const promptRes = buildConversationalQuestionPrompt(latest, categoryId);
    const saved = savePersonalityEvaluation(promptRes.nextState);
    setPersonalityState(saved);
    setActivePanel('none');
    setEmotion('happy');
    setGesture('nod');
    setMessages((prev) => [
      ...prev,
      {
        role: 'maya',
        text: promptRes.text,
        actions: [{ type: 'ui_panel', panel: 'personality', label: 'Open Category Quiz Cards' }],
      },
    ]);
    speakText(promptRes.spokenText);
  };

  const executeAction = (act, { fromAuto = false } = {}) => {
    if (!act) return;
    if (act.type === 'explain_app') {
      handleExplainApp(act.appId);
    } else if (act.type === 'fly') {
      preserveVoiceOnCloseRef.current = true;
      navigateToWorldByApp(act.appId);
      onClose();
    } else if (act.type === 'hub') {
      preserveVoiceOnCloseRef.current = true;
      navigateToWorldByApp('hub');
      onClose();
    } else if (act.type === 'tour') {
      const tourAction = act.tourAction || 'start';
      if (tourAction !== 'stop') {
        preserveVoiceOnCloseRef.current = true;
      }
      controlUniverseTour(tourAction, act.appId);
      if (tourAction !== 'stop') {
        onClose();
      }
    } else if (act.type === 'sandbox') {
      preserveVoiceOnCloseRef.current = true;
      onClose();
      if (typeof onOpenSandbox === 'function') {
        onOpenSandbox(act.appId);
      } else if (typeof window !== 'undefined' && typeof window._openEcosystemSandbox === 'function') {
        window._openEcosystemSandbox(act.appId);
      }
    } else if (act.type === 'open_app') {
      const targetApp = findEcosystemApp(act.appId);
      if (targetApp?.appUrl && typeof window !== 'undefined') {
        const opened = window.open(targetApp.appUrl, '_blank', 'noopener,noreferrer');
        if (!opened && !fromAuto) {
          window.location.assign(targetApp.appUrl);
        }
      }
    } else if (act.type === 'link') {
      if (act.href && typeof window !== 'undefined') {
        window.location.assign(act.href);
      }
    } else if (act.type === 'ui_panel') {
      if (act.panel === 'directory') {
        preserveVoiceOnCloseRef.current = true;
        if (typeof onOpenDirectory === 'function') {
          onOpenDirectory();
        } else if (typeof window !== 'undefined' && typeof window._openEcosystemDirectory === 'function') {
          window._openEcosystemDirectory();
        }
        onClose();
      } else if (act.panel === 'passport') {
        if (typeof onOpenPassport === 'function') {
          preserveVoiceOnCloseRef.current = true;
          onOpenPassport();
          onClose();
        }
      } else if (['theme', 'media', 'settings', 'memories', 'kb', 'pronunciation', 'personality', 'studio', 'wardrobe'].includes(act.panel)) {
        setActivePanel(act.panel);
      }
    } else if (act.type === 'save_video_to_autopilot') {
      const topic = act.topic || 'Ecosystem Spotlight';
      const brandName = act.brandName || effectiveConfig.siteName || 'sentAIent';
      const preset = getMayaAvatarPreset(avatarUrl);
      const avatarDisplayName = preset?.name?.split('—')[0]?.trim() || 'Maya';
      if (isExternalClient && features.clipRecorder === false) {
        notify({ message: 'Clip Studio & Autopilot saving is disabled on this site config.', tone: 'info' });
        return;
      }
      const blueprints = act.series
        ? generateDirectedSeries(topic, { toneId: act.toneId || 'casual', brandName })
        : [
            generateDirectedBlueprint(topic, {
              stylePreset: act.stylePreset || 'friendly_explainer',
              toneId: act.toneId || 'casual',
              brandName,
            }),
          ];
      let savedCount = 0;
      blueprints.forEach((bp) => {
        saveBlueprintToClipVaultAndAutopilot(bp, {
          brandName,
          avatarUrl,
          avatarName: avatarDisplayName,
        });
        savedCount += 1;
      });
      const firstBp = blueprints[0];
      if (firstBp && features.clipRecorder !== false) {
        updateClipProject(
          compileBlueprintToClipProject(firstBp, {
            avatarUrl,
            avatarName: avatarDisplayName,
          })
        );
      }
      notify({
        message: act.series
          ? `🎬 Saved ${savedCount}-part video mini-series for "${topic}" to Clip Vault & Autopilot!`
          : `🚀 Saved Maya video "${firstBp?.title || topic}" to Clip Vault & Autopilot Queue!`,
        tone: 'success',
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'maya',
          text: act.series
            ? `Drafted and saved a **${savedCount}-part omni-channel mini-series** for **"${topic}"** (${blueprints.map((b) => b.cameraPlan?.aspectRatio || '9:16').join(' · ')}) into your **Clip Vault** and **Autopilot Campaign Queue**.`
            : `Directed **"${firstBp?.title || topic}"** (${firstBp?.stylePreset?.label || 'Director'} • ${firstBp?.cameraPlan?.aspectRatio || '9:16'}) with keywords \`${(firstBp?.keywords || []).slice(0, 5).join(', ')}\` and saved it directly to your **Clip Vault** and **Autopilot Studio** (/autopilot/studio).`,
          actions: [
            { type: 'ui_panel', panel: 'studio', label: 'Open Clip Vault & Studio' },
            ...(isExternalClient
              ? []
              : [{ type: 'link', href: '/autopilot/studio', label: 'Open Autopilot Avatar Studio' }]),
          ],
        },
      ]);
    } else if (act.type === 'personality_brief') {
      handleAvatarSharePersonalityProgress(act.categoryId);
    } else if (act.type === 'personality_ask_question') {
      handleAvatarAskPersonalityQuestion(act.categoryId);
    } else if (act.type === 'host_app_action') {
      if (typeof onInvokeHostAction !== 'function') {
        notify({ message: 'Host app action bridge is not active on this view.', tone: 'info' });
        return;
      }
      if (act.requiresApproval && fromAuto) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'maya',
            text: `Ready to run host action **${act.name}** (${act.label || 'Confirm'}). Click below to approve.`,
            actions: [{ ...act, requiresApproval: false, autoExecute: false, label: `Approve: ${act.label || act.name}` }],
          },
        ]);
        return;
      }
      (async () => {
        const res = await onInvokeHostAction(act.name, act.params || {});
        embedTrackerRef.current?.track('maya_host_action_invoked', {
          actionName: act.name,
          ok: Boolean(res?.ok),
        });
        if (act.name === 'capture_lead' && res?.ok) {
          embedTrackerRef.current?.track('maya_lead_captured', { detail: 'host_action' });
        }
        setMessages((prev) => [
          ...prev,
          {
            role: 'maya',
            text: res?.ok
              ? `Executed host action **${act.name}** successfully.`
              : `Host action **${act.name}** failed: ${res?.error || 'Rejected by host app.'}`,
            actions: [],
          },
        ]);
      })();
    } else if (act.type === 'orchestrate_apps' || act.type === 'digital_admin') {
      const goalText = act.goal || act.directive || 'Execute cohesive multi-app task';
      const explicitIds = act.appIds || act.targetApps;
      (async () => {
        const res = await orchestrateMultiAppGoal({
          goal: goalText,
          appIds: explicitIds,
          userTier: passport?.tier || 'Explorer',
          isAdmin: String(passport?.tier || '').toLowerCase() === 'admin',
          context: typeof window !== 'undefined' ? `Route: ${window.location.pathname}` : undefined,
        });
        const receiptActions = Array.isArray(res.appsUsed)
          ? res.appsUsed.map((id) => {
              const app = findEcosystemApp(id);
              return {
                type: 'open_app',
                appId: id,
                label: `Open ${app?.name || id}`,
              };
            })
          : [];
        setMessages((prev) => [
          ...prev,
          {
            role: 'maya',
            text: res.cohesiveBriefing,
            orchestration: res,
            actions: receiptActions,
          },
        ]);
      })();
    } else if (act.type === 'admin_integration') {
      (async () => {
        const res = await executeAdminIntegration({
          connectorId: act.connectorId,
          operation: act.operation,
          workspaceMode: act.workspaceMode || loadAdminWorkspaceMode(),
          approved: Boolean(act.approved) && !fromAuto,
          params: act.params || {},
        });
        setMessages((prev) => [
          ...prev,
          {
            role: 'maya',
            text: res.summary,
            integrationReceipt: {
              ...res,
              originalParams: act.params || {},
            },
            actions: [],
          },
        ]);
      })();
    } else if (act.type === 'ui_setting' && act.settings) {
      const s = act.settings;
      if (s.avatarId) {
        const presetAvatar = MAYA_AVATAR_PRESETS.find(
          (a) => a.id === s.avatarId || a.name.toLowerCase().includes(String(s.avatarId).toLowerCase())
        );
        handleAvatarChange(presetAvatar ? presetAvatar.id : s.avatarId);
      }
      if (s.personaId && MAYA_PERSONAS.some((p) => p.id === s.personaId)) {
        setPersonaId(s.personaId);
      }
      if (s.workflowMode && MAYA_WORKFLOWS.some((w) => w.id === s.workflowMode)) {
        setWorkflowMode(s.workflowMode);
      }
      if (s.themeId) {
        const presetTheme = MAYA_COLOR_THEMES.find(
          (t) => t.id === s.themeId || t.name.toLowerCase().includes(String(s.themeId).toLowerCase())
        );
        if (presetTheme) handleSelectThemePreset(presetTheme);
      }
      if (s.language && SUPPORTED_LANGUAGES.some((l) => l.code === s.language)) {
        setLanguage(s.language);
      }
      if (s.framing && FRAMING_ORDER.includes(s.framing)) {
        setFraming(s.framing);
      }
    }
  };
  executeActionRef.current = executeAction;

  const sendMessage = async (overrideText, { bypassPauseCheck = false } = {}) => {
    const clean = (overrideText ?? input).trim();
    const cameraFrame = visionActive ? captureVisionFrame(visionVideoRef.current, 640) : undefined;
    if (!clean && !cameraFrame && attachments.length === 0) return;

    const currentAttachments = [...attachments];
    const userDisplayText = clean || (cameraFrame ? '[Shared Live Vision Frame]' : '[Attached Files]');

    if (textPaused && !bypassPauseCheck) {
      setQueuedMessages((prev) => [
        ...prev,
        { text: userDisplayText, rawText: clean, cameraFrame, attachments: currentAttachments },
      ]);
      setInput('');
      setAttachments([]);
      setEngineBadge('TEXT PAUSED • 0 AI COMPUTE');
      return;
    }

    analytics.trackIntent('maya_query', {
      appId: appId || effectiveConfig.appId || 'sentaient',
      query: userDisplayText,
      personaId,
      workflowMode,
      vision: Boolean(cameraFrame),
    });
    onEmitBridgeEvent?.('maya:query', {
      query: String(userDisplayText || '').slice(0, 120),
      personaId,
      workflowMode,
      vision: Boolean(cameraFrame),
    });
    embedTrackerRef.current?.track('maya_query', {
      avatarId: avatarUrl,
      workflowMode,
      language: features.translation ? language : 'en-US',
      voiceUsed: !voicePaused,
      visionUsed: Boolean(cameraFrame),
      hasImage: Boolean(cameraFrame || currentAttachments.length > 0),
      promptLength: clean.length,
    });

    if (activeTurnAbortRef.current) {
      try {
        activeTurnAbortRef.current.abort('superseded');
      } catch {
        // ignore
      }
    }
    const turnController = new AbortController();
    activeTurnAbortRef.current = turnController;

    const compactCamFrame = cameraFrame ? await compressImageDataUrl(cameraFrame, 840, 0.72) : undefined;
    const compactImageAtts = await Promise.all(
      currentAttachments.map(async (att) => {
        if (String(att?.mimeType || '').startsWith('image/') && att?.dataUri) {
          return {
            name: att.name || 'Screenshot',
            mimeType: att.mimeType,
            dataUrl: await compressImageDataUrl(att.dataUri, 840, 0.74),
          };
        }
        return null;
      })
    );
    const savedImageAtts = compactImageAtts.filter(Boolean).slice(0, 2);
    const nextHistory = [
      ...messages,
      {
        role: 'user',
        text: userDisplayText,
        ...(compactCamFrame ? { imageDataUri: compactCamFrame } : {}),
        ...(savedImageAtts.length > 0 ? { attachments: savedImageAtts } : {}),
      },
    ];
    setMessages(nextHistory);
    setInput('');
    setAttachments([]);
    setIsThinking(true);
    setEmotion('thinking');
    setGesture('thinking');

    const activeKnowledge = isExternalClient
      ? effectiveConfig.knowledgeBase
      : knowledgeBase;
    let nextPersState = loadPersonalityEvaluation();
    if (features.personalityEvaluation && clean) {
      const analyzed = analyzeConversationTurn(nextPersState, clean);
      if (analyzed.nextState !== nextPersState) {
        nextPersState = savePersonalityEvaluation(analyzed.nextState);
        setPersonalityState(nextPersState);
      }
    }
    const activeAvatarForTurn = getMayaAvatarPreset(avatarUrl);
    const activeIdentityForTurn = parseAvatarIdentity(activeAvatarForTurn);
    if (clean) {
      const detectedLoops = extractCommitmentsFromText(clean);
      if (detectedLoops.length > 0) {
        let nextFlow = loadFlowState();
        for (const loop of detectedLoops.slice(0, 2)) {
          nextFlow = addCommitment(nextFlow, loop);
        }
        setFlowState(nextFlow);
      }
    }
    const result = await sendMayaTurn(
      {
        message: clean || 'Analyze the visual context cleanly.',
        history: messages.slice(-10).map((m) => ({ role: m.role, text: m.text })),
        appId: appId || effectiveConfig.appId || 'sentaient',
        hostContext: {
          ...(hostContext && typeof hostContext === 'object' ? hostContext : {}),
          connectedAppsSummary: buildSafeConnectionsContextForMaya(connectionsState).summary,
          flowContext: buildSafeFlowContextForMaya(flowState).summary,
        },
        hostActions,
        worldPersonContext: activeWorldCall?.person
          ? compileWorldPersonSystemPrompt(activeWorldCall.person, activeWorldCall.world)
          : undefined,
        personaId,
        avatarIdentity: {
          id: activeAvatarForTurn?.id || avatarUrl,
          name: activeIdentityForTurn.fullName,
          role: activeIdentityForTurn.roleTitle,
          category: activeIdentityForTurn.bucket,
        },
        workflowMode: !features.languageLearning && workflowMode === 'language_tutor' ? 'concierge' : workflowMode,
        responseStyle,
        language: features.translation ? language : 'en-US',
        cefrLevel: features.languageLearning ? cefrLevel : 'B1',
        memories: features.memory ? memories : [],
        personalityContext: features.personalityEvaluation
          ? buildPersonalityContextForAvatar(nextPersState)
          : '',
        knowledgeBase: activeKnowledge,
        cameraImageUri: features.vision ? cameraFrame : undefined,
        attachments: features.attachments ? currentAttachments : [],
        currentPath: typeof window !== 'undefined' ? window.location.pathname : '/',
        passportCredits: passport?.credits || 250,
        userTier: isExternalClient ? 'Explorer' : (passport?.tier || 'Explorer'),
        isAdmin: !isExternalClient && String(passport?.tier || '').toLowerCase() === 'admin',
        features,
        siteConfig: isExternalClient
          ? {
              isExternalClient: true,
              appId: appId || effectiveConfig.appId || null,
              siteName: effectiveConfig.siteName,
              specializedRole: effectiveConfig.specializedRole,
              roleTitle: effectiveConfig.roleTitle,
              roleInstructions: effectiveConfig.roleInstructions,
              calendlyUrl: effectiveConfig.calendlyUrl,
            }
          : {
              isExternalClient: false,
              appId: appId || effectiveConfig.appId || 'sentaient',
              siteName: effectiveConfig.siteName,
              roleTitle: effectiveConfig.roleTitle,
              roleInstructions: effectiveConfig.roleInstructions,
            },
      },
      { signal: turnController.signal }
    );

    if (activeTurnAbortRef.current === turnController) {
      activeTurnAbortRef.current = null;
    }
    setIsThinking(false);

    if (result?.cancelled || turnController.signal.aborted) {
      setEmotion('neutral');
      setGesture('idle');
      return;
    }

    if (result?.mode === 'gemini') {
      const ms = result.latencyMs ? ` • ${result.latencyMs}ms` : '';
      setEngineBadge(`${String(result.modelUsed || 'gemini-3-flash').toUpperCase()}${ms}`);
      analytics.trackIntent('maya_turn_completed', {
        appId: appId || effectiveConfig.appId || 'sentaient',
        route: typeof window !== 'undefined' ? window.location.pathname : '/',
        passportTier: isExternalClient ? 'Explorer' : passport?.tier || 'Explorer',
        isFirstPartyApp: !isExternalClient,
        latencyMs: result.latencyMs || 0,
      });
    } else {
      setEngineBadge('OFFLINE ROUTER');
    }
    onEmitBridgeEvent?.('maya:turn-completed', {
      latencyMs: result?.latencyMs || 0,
      mode: result?.mode || 'offline',
      modelUsed: result?.modelUsed || 'offline-router',
      emotion: result?.emotion || 'happy',
      actionsCount: Array.isArray(result?.actions) ? result.actions.length : 0,
      success: true,
    });
    embedTrackerRef.current?.track('maya_turn_completed', {
      avatarId: activeAvatarForTurn?.id || avatarUrl,
      workflowMode: !features.languageLearning && workflowMode === 'language_tutor' ? 'concierge' : workflowMode,
      language: features.translation ? language : 'en-US',
      latencyMs: result?.latencyMs || 0,
      modelUsed: result?.modelUsed || 'offline',
      mode: result?.mode || 'offline',
      voiceUsed: !voicePaused,
      visionUsed: Boolean(cameraFrame),
      isFallback: result?.mode !== 'gemini',
    });

    if (result?.emotion) setEmotion(result.emotion);
    else setEmotion('happy');
    if (result?.gesture) setGesture(result.gesture);
    else setGesture('nod');

    if (Array.isArray(result?.memoryUpdates) && result.memoryUpdates.length > 0) {
      setMemories(loadMayaMemories());
    }
    if (Array.isArray(result?.personalityUpdates) && result.personalityUpdates.length > 0) {
      let updatedPers = loadPersonalityEvaluation();
      for (const obs of result.personalityUpdates) {
        updatedPers = recordConversationObservation(updatedPers, obs);
      }
      setPersonalityState(savePersonalityEvaluation(updatedPers));
    }

    const actions = features.ecosystemOrchestrator
      ? reconcileMayaActions({
          reply: result.reply,
          userMessage: clean,
          history: messages.slice(-6),
          actions: Array.isArray(result?.actions) ? result.actions : [],
        })
      : Array.isArray(result?.actions)
      ? result.actions
      : [];
    setMessages((prev) => [
      ...prev,
      {
        role: 'maya',
        text: result.reply,
        actions,
      },
    ]);

    speakText(result.spokenText || result.reply);

    const autoAct = actions.find(
      (a) =>
        a.autoExecute &&
        [
          'fly',
          'hub',
          'tour',
          'sandbox',
          'link',
          'open_app',
          'ui_panel',
          'ui_setting',
          'orchestrate_apps',
          'digital_admin',
          'admin_integration',
        ].includes(a.type)
    );
    if (autoAct) {
      const delayMs = autoAct.type === 'ui_setting' || autoAct.type === 'ui_panel' ? 250 : 750;
      window.setTimeout(() => {
        executeActionRef.current?.(autoAct, { fromAuto: true });
      }, delayMs);
    }
  };
  sendMessageRef.current = sendMessage;

  const handleResumeAndFlushQueue = () => {
    updateModality({ textPaused: false });
    setEngineBadge('GEMINI 3 FLASH');
    if (queuedMessages.length === 0) return;
    const combined = queuedMessages.map((q) => q.text).join('\n\n');
    setQueuedMessages([]);
    sendMessage(combined, { bypassPauseCheck: true });
  };

  const executeHabitNow = async (habit, { trigger = 'manual' } = {}) => {
    if (!habit || runningHabitRef.current) return;
    runningHabitRef.current = true;
    setRunningHabitId(habit.id);
    const activeAvatarForHabit = getMayaAvatarPreset(avatarUrl);
    const activeIdentityForHabit = parseAvatarIdentity(activeAvatarForHabit);
    if (habit.expressionId) setEmotion(habit.expressionId);
    if (habit.bodyPoseId) setBodyPose(habit.bodyPoseId);

    const userId = passport?.email || passport?.id || 'local_default';
    let replyText = '';
    let status = 'success';
    let appsContacted = Array.isArray(habit.targetApps) ? habit.targetApps : [];
    const extAppIds = Array.isArray(habit.connectedAppIds) ? habit.connectedAppIds : [];
    const externalSnapshots = [];

    try {
      if (extAppIds.length > 0) {
        const latestConns = loadConnectedAppsState();
        for (const extId of extAppIds.slice(0, 5)) {
          try {
            const extRes = await executeConnectedAppAction({
              appId: extId,
              state: latestConns,
            });
            if (extRes?.summary) {
              externalSnapshots.push(`• ${extRes.summary}`);
              appsContacted = Array.from(new Set([...appsContacted, extId]));
            }
          } catch {}
        }
      }

      if (habit.actionType === 'content_creator') {
        const bp = generateDirectedBlueprint(habit.prompt || habit.title, {
          avatarName: activeIdentityForHabit.fullName || 'Maya',
          tone: habit.tone || 'energetic',
        });
        saveBlueprintToClipVaultAndAutopilot(bp, { source: 'maya_habit' });
        replyText = `🎬 Habit **${habit.title}** drafted a new content blueprint and queued it into your Autopilot Clip Vault:\n\n**${bp?.title || habit.title}**\n${bp?.hook || bp?.summary || habit.prompt}`;
        appsContacted = Array.from(new Set([...appsContacted, 'autopilot', 'maya']));
      } else if (habit.actionType === 'ecosystem_pulse' && appsContacted.length > 0) {
        try {
          const pulse = await orchestrateMultiAppGoal({
            goal: habit.prompt || habit.title,
            appIds: appsContacted,
            userTier: isExternalClient ? 'Explorer' : (passport?.tier || 'Explorer'),
            isAdmin: !isExternalClient && String(passport?.tier || '').toLowerCase() === 'admin',
            context: { sourceApp: appId || effectiveConfig.appId || 'sentaient', habitId: habit.id },
          });
          if (pulse?.ok && pulse?.cohesiveBriefing) {
            replyText = `⚡ **${habit.title}**\n\n${pulse.cohesiveBriefing}`;
          }
        } catch {}
      }

      if (!replyText) {
        const snapshotPrefix = externalSnapshots.length > 0
          ? `[CONNECTED APP SNAPSHOTS]\n${externalSnapshots.join('\n')}\n\n`
          : '';
        const result = await sendMayaTurn({
          message: `[SCHEDULED HABIT: ${habit.title} | Tone: ${habit.tone || 'warm'}]\n${snapshotPrefix}${habit.prompt}`,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          appId: appId || effectiveConfig.appId || 'sentaient',
          hostContext: {
            ...(hostContext && typeof hostContext === 'object' ? hostContext : {}),
            connectedAppsSummary: buildSafeConnectionsContextForMaya(connectionsState).summary,
          },
          hostActions,
          personaId,
          avatarIdentity: {
            id: activeAvatarForHabit?.id || avatarUrl,
            name: activeIdentityForHabit.fullName,
            role: activeIdentityForHabit.roleTitle,
            category: activeIdentityForHabit.bucket,
          },
          workflowMode: 'concierge',
          responseStyle,
          language: features.translation ? language : 'en-US',
          memories: features.memory ? memories : [],
          knowledgeBase: isExternalClient ? effectiveConfig.knowledgeBase : knowledgeBase,
          userTier: isExternalClient ? 'Explorer' : (passport?.tier || 'Explorer'),
          isAdmin: !isExternalClient && String(passport?.tier || '').toLowerCase() === 'admin',
          features,
        });
        replyText = `${habit.icon || '✨'} **${habit.title}**\n\n${result?.reply || 'Habit completed cleanly.'}`;
      }
      if (externalSnapshots.length > 0 && !replyText.includes(externalSnapshots[0])) {
        replyText = `${replyText}\n\n**Connected App Data:**\n${externalSnapshots.join('\n')}`;
      }
    } catch {
      status = 'error';
      replyText = `${habit.icon || '⚠️'} **${habit.title}** ran into a temporary issue. I will retry on the next scheduled cycle.`;
    } finally {
      setMessages((prev) => [
        ...prev,
        {
          role: 'maya',
          text: replyText,
          isHabitResult: true,
          habitId: habit.id,
          habitTitle: habit.title,
        },
      ]);

      if (habit.speakAloud && !voicePaused) {
        speakText(replyText.replace(/[*#`]/g, ''), true);
      }

      if (
        habit.notifyBrowser &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        try {
          new window.Notification(`Maya Habit · ${habit.title}`, {
            body: replyText.replace(/[*#`]/g, '').slice(0, 140),
          });
        } catch {}
      }

      const nextState = recordHabitRun(loadHabitsState(), habit.id, {
        trigger,
        status,
        summary: replyText.replace(/[*#`]/g, '').slice(0, 420),
        appsContacted,
      });
      setHabitsState(nextState);
      const latestLog = nextState.runHistory?.[0];
      logHabitRunToCloud({ userId, habit, runEntry: latestLog });

      embedTrackerRef.current?.track('maya_habit_executed', {
        habitId: habit.id,
        actionType: habit.actionType,
        frequency: habit.schedule?.frequency,
        trigger,
        status,
      });

      runningHabitRef.current = false;
      setRunningHabitId(null);
    }
  };
  executeHabitNowRef.current = executeHabitNow;

  const handleCopyMessage = (idx, text) => {
    try {
      navigator.clipboard?.writeText?.(text);
      setCopiedMsgIdx(idx);
      window.setTimeout(() => {
        setCopiedMsgIdx((cur) => (cur === idx ? null : cur));
      }, 1400);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const toggleVision = async () => {
    if (visionActive) {
      visionStreamRef.current?.getTracks?.().forEach((t) => t.stop());
      visionStreamRef.current = null;
      setVisionActive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      visionStreamRef.current = stream;
      setVisionActive(true);
      window.setTimeout(() => {
        if (visionVideoRef.current) {
          visionVideoRef.current.srcObject = stream;
          visionVideoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'maya', text: 'Camera access was declined or unavailable on this device.' },
      ]);
    }
  };

  const toggleSingleMic = async () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.lang = language || 'en-US';
      rec.interimResults = false;
      recognitionRef.current = rec;
      setIsListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript;
        setIsListening(false);
        if (transcript) sendMessage(transcript);
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      rec.start();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsListening(false);
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        try {
          setIsThinking(true);
          const transcript = await transcribeAudioBlob(blob, language);
          setIsThinking(false);
          if (transcript) sendMessage(transcript);
        } catch {
          setIsThinking(false);
        }
      };
      setIsListening(true);
      recorder.start();
    } catch {
      setIsListening(false);
    }
  };

  const toggleDuplexCall = async () => {
    if (duplexActive) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
      try {
        duplexMicStreamRef.current?.getTracks?.().forEach((t) => t.stop());
      } catch {
        // ignore
      }
      try {
        duplexAudioCtxRef.current?.close?.();
      } catch {
        // ignore
      }
      setDuplexActive(false);
      setIsListening(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      duplexMicStreamRef.current = stream;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      duplexAudioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      duplexAnalyserRef.current = analyser;
    } catch {
      // Continue with SpeechRecognition
    }
    embedTrackerRef.current?.track('maya_voice_call_started', {
      avatarId: avatarUrl,
      workflowMode,
      voiceUsed: true,
    });

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setDuplexActive(false);
      toggleSingleMic();
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = language || 'en-US';
    recognitionRef.current = rec;
    setDuplexActive(true);
    setIsListening(true);

    rec.onresult = (ev) => {
      const last = ev.results?.[ev.results.length - 1];
      const transcript = last?.[0]?.transcript?.trim();
      if (!transcript) return;
      sharedMayaVoicePlayer.stop();
      setIsSpeaking(false);
      sendMessage(transcript);
    };
    rec.onend = () => {
      if (recognitionRef.current === rec) {
        try {
          rec.start();
        } catch {
          setDuplexActive(false);
          setIsListening(false);
        }
      }
    };
    rec.start();
  };

  const handleFileAttach = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    files.forEach((file) => {
      if (file.size > 4 * 1024 * 1024) return;
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev.slice(-2),
          { name: file.name, mimeType: file.type || 'application/octet-stream', dataUri: String(reader.result) },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleKnowledgeFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 512 * 1024) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '').trim();
      if (text) {
        setKnowledgeBase(
          saveKnowledgeEntry({
            title: file.name.replace(/\.[^.]+$/, ''),
            category: 'Document',
            content: text.slice(0, 4000),
            enabled: true,
          })
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const cycleFraming = () => {
    setFraming((prev) => FRAMING_ORDER[(FRAMING_ORDER.indexOf(prev) + 1) % FRAMING_ORDER.length]);
  };

  const visibleWorkflows = MAYA_WORKFLOWS.filter((wf) => {
    if (!features.languageLearning && wf.id === 'language_tutor') return false;
    if (features.fourVoiceCouncil === false && wf.id === 'council') return false;
    if (!features.workflows) {
      return features.fourVoiceCouncil && (wf.id === 'concierge' || wf.id === 'council');
    }
    return true;
  });
  const visiblePersonas = MAYA_PERSONAS.filter(
    (p) => features.languageLearning || p.id !== 'language_tutor'
  );
  const activePersona = visiblePersonas.find((p) => p.id === personaId) || visiblePersonas[0] || MAYA_PERSONAS[0];
  const lastMayaReply = [...messages].reverse().find((m) => m.role === 'maya' && m.text)?.text || '';
  const filteredKb = knowledgeBase.filter((k) => {
    const q = kbSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      k.title.toLowerCase().includes(q) ||
      k.category.toLowerCase().includes(q) ||
      k.content.toLowerCase().includes(q)
    );
  });

  const isLightTheme = Boolean(theme?.isLight);
  const activeNavBtnStyle = { backgroundColor: theme.primary, color: getContrastText(theme.primary) };
  const inactiveNavBtnCls = isLightTheme
    ? 'bg-slate-900/5 text-slate-700 hover:bg-slate-900/10'
    : 'bg-white/5 text-slate-300 hover:bg-white/15';

  const handleCloseWidget = () => {
    onClose?.();
    if (embedded && typeof window !== 'undefined' && window.parent && window.parent !== window) {
      const refCandidate = parentOrigin || document.referrer || '';
      if (refCandidate && /^https?:\/\//i.test(refCandidate)) {
        try {
          const targetOrigin = new URL(refCandidate).origin;
          window.parent.postMessage({ type: 'maya:close', channelToken }, targetOrigin);
        } catch {}
      }
    }
  };

  const conciergeNode = (
    <div
      onClick={
        !embedded && !isMiniView
          ? (e) => {
              if (e.target === e.currentTarget) handleCloseWidget();
            }
          : undefined
      }
      style={
        embedded
          ? { padding: 0 }
          : isMiniView
            ? { padding: '16px 16px 20px 16px' }
            : { padding: `${layout.outerPadding}px` }
      }
      className={
        embedded
          ? 'fixed inset-0 z-[120] flex flex-col bg-transparent'
          : isMiniView
            ? 'fixed inset-0 z-[9992] pointer-events-none flex items-end justify-end'
            : isFullExpanded
              ? 'fixed inset-0 z-[9996] flex items-center justify-center bg-[#02050d] transition-colors duration-200'
              : 'fixed inset-0 z-[9996] flex items-end justify-center sm:justify-end bg-[#02050d]/[0.92] backdrop-blur-2xl transition-colors duration-200'
      }
    >
      <div
        data-testid={isMiniView ? 'maya-mini-window' : 'maya-modal-window'}
        data-window-mode={activeViewMode}
        data-tint-exempt={isMiniView ? 'ask-maya-window' : undefined}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: embedded ? '100%' : `${layout.modalWidth}px`,
          height: embedded ? '100%' : `${layout.modalHeight}px`,
          maxWidth: isMiniView ? 'calc(100vw - 24px)' : '100%',
          maxHeight: isMiniView ? 'calc(100dvh - 36px)' : '100%',
          backgroundColor: theme.surface,
          borderColor: hexToRgba(theme.primary, isMiniView ? 0.52 : 0.45),
          color: isLightTheme ? '#0f172a' : '#ffffff',
        }}
        className={`relative pointer-events-auto flex flex-col ${embedded ? 'rounded-xl' : 'rounded-2xl'} border ${
          isMiniView ? 'shadow-[0_24px_70px_rgba(2,6,23,0.75)]' : 'shadow-2xl'
        } overflow-hidden ${
          isResizing ? 'select-none transition-none' : 'transition-[width,height] duration-150'
        }`}
      >
        {!embedded && !isMiniView && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag horizontally to widen avatar and chat window"
            title="Drag horizontally to widen avatar & chat (double-click to reset)"
            onPointerDown={startModalHorizontalResize}
            onDoubleClick={resetHorizontalResize}
            className="hidden sm:flex items-center justify-center absolute top-0 bottom-0 left-0 w-2.5 z-30 cursor-ew-resize group touch-none hover:bg-cyan-400/10 transition-colors"
          >
            <div
              className={`w-1 rounded-full transition-all ${
                isResizing
                  ? 'h-24 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]'
                  : 'h-12 bg-white/25 group-hover:h-20 group-hover:bg-cyan-400'
              }`}
            />
          </div>
        )}
        {/* Top Bar */}
        <div
          style={{
            backgroundColor: hexToRgba(theme.primary, isLightTheme ? 0.1 : 0.14),
            borderColor: isLightTheme ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255, 255, 255, 0.1)',
          }}
          className={`shrink-0 px-3 sm:px-3.5 py-2 border-b flex items-center justify-between gap-2 ${
            layout.compactHeader ? 'flex-wrap' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: isLightTheme ? theme.primary : theme.accent }} />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold leading-tight truncate">
                {isExternalClient ? effectiveConfig.siteName : `${activePersona.name} • sentAIent AI`}
              </div>
              <div
                style={{ color: isLightTheme ? theme.primary : hexToRgba(theme.accent, 0.9) }}
                className="text-[9px] font-mono truncate"
              >
                {isExternalClient
                  ? `${effectiveConfig.roleTitle}${features.voice ? ` • ${voiceBadge}` : ''}`
                  : `${engineBadge}${features.voice ? ` • ${voiceBadge}` : ''}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isExternalClient && features.leadCapture && sanitizeUrl(effectiveConfig.calendlyUrl, { allowRelative: false, allowHttpLocalhost: false }) && (
              <a
                href={sanitizeUrl(effectiveConfig.calendlyUrl, { allowRelative: false, allowHttpLocalhost: false })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => embedTrackerRef.current?.track('maya_demo_clicked', { detail: 'calendly_header' })}
                style={{ backgroundColor: theme.primary, color: getContrastText(theme.primary) }}
                className="px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 hover:brightness-110 shrink-0"
              >
                <Calendar className="w-3 h-3" /> Book Demo
              </a>
            )}
            {features.voice && (
            <button
              type="button"
              onClick={handleToggleVoicePaused}
              title={
                voicePaused
                  ? 'Unpause Audio (Enable Gemini Voice)'
                  : 'Pause Audio (Text-Only, 0 Voice Credits)'
              }
              className={`p-1.5 rounded-lg cursor-pointer transition ${
                voicePaused
                  ? isLightTheme
                    ? 'bg-amber-100 text-amber-950 border border-amber-500/70 hover:bg-amber-200/80'
                    : 'bg-amber-500/25 text-amber-400 border border-amber-400/40'
                  : isLightTheme
                  ? 'bg-sky-100 text-sky-900 border border-sky-400/60 hover:bg-sky-200/80'
                  : 'bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500/25'
              }`}
            >
              {voicePaused ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            )}

            {!isMiniView && (features.contentStudio !== false || features.conversationHistory !== false) && (
            <button
              type="button"
              data-testid="widget-content-studio-btn"
              onClick={() => togglePanel('studio')}
              title="Conversation History & Content Creation Studio (Publish to Social, Web, Blog, Email & SMS)"
              style={activePanel === 'studio' ? activeNavBtnStyle : undefined}
              className={`relative p-1.5 rounded-lg cursor-pointer transition inline-flex items-center gap-0.5 ${
                activePanel === 'studio' ? '' : inactiveNavBtnCls
              }`}
            >
              <History className="w-3.5 h-3.5" />
              {promisingContentCount > 0 && (
                <span
                  data-testid="widget-content-studio-badge"
                  className="px-1 rounded-full bg-rose-500 text-white text-[9px] font-mono font-bold leading-tight"
                >
                  {promisingContentCount}
                </span>
              )}
            </button>
            )}

            {!isMiniView && (
            <button
              type="button"
              data-testid="maya-sports-network-btn"
              onClick={() => setShowSportsNetworkDrawer(true)}
              title="Maya Sports Broadcast Network — Scheduled Week Summaries, Upcoming Analytics & Live Injury Wire"
              className="relative px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition inline-flex items-center gap-1 border bg-sky-500/15 border-sky-400/35 text-sky-200 hover:bg-sky-500/30 hover:text-white"
            >
              <Tv className="w-3 h-3" />
              <span>Sports TV</span>
            </button>
            )}

            {!isMiniView && (
            <button
              type="button"
              data-testid="maya-worlds-btn"
              onClick={() => togglePanel('worlds')}
              title="Maya Worlds — Call specialists, mentors, friends & UGC cast anytime"
              style={activePanel === 'worlds' ? activeNavBtnStyle : undefined}
              className={`relative px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition inline-flex items-center gap-1 border ${
                activePanel === 'worlds'
                  ? 'border-cyan-300/60 shadow'
                  : activeWorldCall?.person
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30'
                    : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/30 hover:text-white'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>{activeWorldCall?.person ? 'On Call' : 'Worlds'}</span>
              {worldsPeopleCount > 0 && !activeWorldCall?.person && (
                <span
                  data-testid="maya-worlds-badge"
                  className="px-1 rounded-full bg-cyan-400 text-slate-950 text-[9px] font-mono font-bold leading-tight"
                >
                  {worldsPeopleCount}
                </span>
              )}
            </button>
            )}

            {!isMiniView && (
            <button
              type="button"
              data-testid="maya-flow-btn"
              onClick={() => togglePanel('flow')}
              title="Maya Flow — Today Digest, Approvals, Triggers, Recipes, Missions, Memory, Inbound & Privacy"
              style={activePanel === 'flow' ? activeNavBtnStyle : undefined}
              className={`relative px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition inline-flex items-center gap-1 border ${
                activePanel === 'flow'
                  ? 'border-amber-300/60 shadow'
                  : flowPaused
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/30'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-200 hover:bg-amber-500/30 hover:text-white'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{flowPaused ? 'Paused' : 'Flow'}</span>
              {pendingApprovalsCount > 0 && (
                <span
                  data-testid="maya-flow-badge"
                  className="px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-mono font-bold leading-tight"
                >
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
            )}

            {!isMiniView && (
            <button
              type="button"
              data-testid="maya-connections-btn"
              onClick={() => togglePanel('connections')}
              title="Connected Apps & Financial Institutions (50 Apps)"
              style={activePanel === 'connections' ? activeNavBtnStyle : undefined}
              className={`relative px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition inline-flex items-center gap-1 border ${
                activePanel === 'connections'
                  ? 'border-emerald-300/60 shadow'
                  : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/30 hover:text-white'
              }`}
            >
              <Plug className="w-3 h-3" />
              <span>Apps</span>
              {connectedAppsCount > 0 && (
                <span
                  data-testid="maya-connections-badge"
                  className="px-1 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-mono font-bold leading-tight"
                >
                  {connectedAppsCount}
                </span>
              )}
            </button>
            )}

            {!isMiniView && (
            <button
              type="button"
              data-testid="maya-habits-btn"
              onClick={() => togglePanel('habits')}
              title="Maya Habits — Scheduled Proactive Rituals & Flow Automations"
              style={activePanel === 'habits' ? activeNavBtnStyle : undefined}
              className={`relative px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition inline-flex items-center gap-1 border ${
                activePanel === 'habits'
                  ? 'border-violet-300/60 shadow'
                  : 'bg-violet-500/15 border-violet-400/35 text-violet-200 hover:bg-violet-500/30 hover:text-white'
              }`}
            >
              <CalendarClock className="w-3 h-3" />
              <span>Habits</span>
              {activeHabitsCount > 0 && (
                <span
                  data-testid="maya-habits-badge"
                  className="px-1 rounded-full bg-cyan-500 text-slate-950 text-[9px] font-mono font-bold leading-tight"
                >
                  {activeHabitsCount}
                </span>
              )}
            </button>
            )}

            {!isMiniView && (
            <button
              type="button"
              data-testid="maya-mi-amor-btn"
              onClick={() => togglePanel('mi_amor')}
              title="Open Mi Amor — Romantic Dating & Couples 3D Playground"
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition border ${
                activePanel === 'mi_amor'
                  ? 'bg-gradient-to-r from-rose-500 to-amber-400 border-amber-300/60 text-[#220713] shadow'
                  : 'bg-rose-500/15 border-rose-400/35 text-rose-200 hover:bg-rose-500/30 hover:text-white'
              }`}
            >
              💖 Mi Amor
            </button>
            )}

            <div className="relative">
              {showHeaderMoreMenu && (
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowHeaderMoreMenu(false)}
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                data-testid="maya-header-more-btn"
                aria-expanded={showHeaderMoreMenu}
                onClick={() => setShowHeaderMoreMenu((v) => !v)}
                title="More Tools (Theme, Knowledge Base, Pronunciation, Memory, Personality, 3D/Lite, Clip Studio)"
                className={`p-1.5 rounded-lg cursor-pointer transition ${
                  showHeaderMoreMenu ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40' : inactiveNavBtnCls
                }`}
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>

              {showHeaderMoreMenu && (
                <div
                  data-testid="maya-header-more-menu"
                  className={`absolute right-0 top-full mt-1.5 z-50 w-56 rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl space-y-0.5 text-xs ${
                    isLightTheme
                      ? 'bg-white/95 border-slate-200 text-slate-900'
                      : 'bg-slate-950/95 border-cyan-400/35 text-slate-200'
                  }`}
                >
                  {isMiniView && (features.contentStudio !== false || features.conversationHistory !== false) && (
                    <button
                      type="button"
                      data-testid="widget-content-studio-menu-btn"
                      onClick={() => { setShowHeaderMoreMenu(false); togglePanel('studio'); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <History className="w-3.5 h-3.5 text-sky-300" />
                        <span>History & Studio</span>
                      </span>
                      {promisingContentCount > 0 && (
                        <span className="px-1.5 rounded-full bg-rose-500 text-white text-[9px] font-mono font-bold">
                          {promisingContentCount}
                        </span>
                      )}
                    </button>
                  )}
                  {isMiniView && (
                    <button
                      type="button"
                      data-testid="maya-mi-amor-menu-btn"
                      onClick={() => { setShowHeaderMoreMenu(false); togglePanel('mi_amor'); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    >
                      <span className="text-sm leading-none">💖</span>
                      <span>Mi Amor Playground</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="maya-flow-menu-btn"
                    onClick={() => { setShowHeaderMoreMenu(false); togglePanel('flow'); }}
                    className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Maya Flow Command</span>
                    </span>
                    {pendingApprovalsCount > 0 && (
                      <span className="px-1.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-mono font-bold">
                        {pendingApprovalsCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    data-testid="maya-connections-menu-btn"
                    onClick={() => { setShowHeaderMoreMenu(false); togglePanel('connections'); }}
                    className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Plug className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Connected Apps (50)</span>
                    </span>
                    {connectedAppsCount > 0 && (
                      <span className="px-1.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-mono font-bold">
                        {connectedAppsCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    data-testid="maya-habits-menu-btn"
                    onClick={() => { setShowHeaderMoreMenu(false); togglePanel('habits'); }}
                    className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <CalendarClock className="w-3.5 h-3.5 text-violet-300" />
                      <span>Maya Habits (Flow)</span>
                    </span>
                    {activeHabitsCount > 0 && (
                      <span className="px-1.5 rounded-full bg-cyan-500 text-slate-950 text-[9px] font-mono font-bold">
                        {activeHabitsCount}
                      </span>
                    )}
                  </button>
                  {features.themePicker && (
                    <button
                      type="button"
                      onClick={() => { setShowHeaderMoreMenu(false); togglePanel('theme'); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Color Theme</span>
                    </button>
                  )}
                  {features.knowledgeBase && (
                    <button
                      type="button"
                      onClick={() => { setShowHeaderMoreMenu(false); togglePanel('kb'); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Knowledge Base</span>
                    </button>
                  )}
                  {features.pronunciation && (
                    <button
                      type="button"
                      onClick={() => { setShowHeaderMoreMenu(false); togglePanel('pronunciation'); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    >
                      <AudioLines className="w-3.5 h-3.5 text-indigo-300" />
                      <span>Pronunciation Lexicon</span>
                    </button>
                  )}
                  {features.memory && (
                    <button
                      type="button"
                      onClick={() => { setShowHeaderMoreMenu(false); togglePanel('memories'); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                    >
                      <Brain className="w-3.5 h-3.5 text-purple-300" />
                      <span>Companion Memory</span>
                    </button>
                  )}
                  {features.personalityEvaluation && (
                    <button
                      type="button"
                      onClick={() => { setShowHeaderMoreMenu(false); togglePanel('personality'); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-amber-300" />
                        <span>Personality Quiz</span>
                      </span>
                      {personalityReport.overallPercent > 0 && (
                        <span className="text-[10px] font-mono text-amber-300">{personalityReport.overallPercent}%</span>
                      )}
                    </button>
                  )}
                  {features.clipRecorder && (
                    <button
                      type="button"
                      onClick={() => { setShowHeaderMoreMenu(false); handleOpenClipStudio(); }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Clapperboard className="w-3.5 h-3.5 text-pink-400" />
                        <span>Clip Studio</span>
                      </span>
                      {!hasClipAccess && <Lock className="w-3 h-3 text-amber-300" />}
                    </button>
                  )}
                  {(features.avatarPicker || features.livePhotorealistic || features.personas || features.translation || features.languageLearning || features.voice) && (
                    <button
                      type="button"
                      data-testid="maya-stage-toggle-btn"
                      onClick={() => {
                        setShowHeaderMoreMenu(false);
                        if (isMiniView) {
                          setMini3dOptIn((prev) => {
                            const next = !prev;
                            if (next) setCompactMode(false);
                            onEmitBridgeEvent?.('maya:stage-visible', { visible: next && Boolean(isOpen) });
                            return next;
                          });
                        } else {
                          setCompactMode((prev) => {
                            const next = !prev;
                            onEmitBridgeEvent?.('maya:stage-visible', { visible: !next && Boolean(isOpen) });
                            return next;
                          });
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 cursor-pointer border-t border-white/10 mt-1 pt-2"
                    >
                      <span>{isStagePausedForGpu ? 'Enable 3D Stage' : 'Switch to GPU-Lite'}</span>
                      <span className="text-[10px] font-mono text-cyan-300">{isStagePausedForGpu ? 'Lite' : '3D'}</span>
                    </button>
                  )}
                  {(isVerifiedAdmin || (!isExternalClient && features.passportTierSwitcher)) && (
                    <div className="px-2 pt-1.5 pb-0.5 border-t border-white/10 mt-1">
                      <div className="text-[9px] font-mono uppercase text-amber-300/80 mb-1">Admin QA Tier</div>
                      <select
                        data-testid="maya-admin-tier-switcher"
                        aria-label="Passport Access Tier"
                        value={
                          ['Free', 'Explorer', 'Pro', 'Premium', 'Enterprise', 'Institutional', 'Admin'].includes(passport?.tier)
                            ? passport.tier
                            : 'Explorer'
                        }
                        onChange={(e) => setPassportTier?.(e.target.value)}
                        className="w-full px-2 py-1 rounded-lg text-[10px] font-mono font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40 outline-none cursor-pointer"
                      >
                        {['Free', 'Explorer', 'Pro', 'Premium', 'Enterprise', 'Institutional', 'Admin'].map((t) => (
                          <option key={t} value={t} className="bg-[#070d1b] text-white">{t}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {!isVerifiedAdmin && isLocalhostOrigin && (
                    <button
                      type="button"
                      data-testid="maya-header-local-admin-btn"
                      onClick={() => {
                        setShowHeaderMoreMenu(false);
                        enableLocalAdminMode?.(true);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl text-left text-[11px] font-mono font-bold text-amber-200 hover:bg-amber-500/15 cursor-pointer border-t border-white/10 mt-1"
                    >
                      Enable Admin QA
                    </button>
                  )}
                </div>
              )}
            </div>

            {(features.avatarPicker || features.livePhotorealistic || features.personas || features.translation || features.languageLearning || features.voice) && (
            <button
              type="button"
              onClick={() => togglePanel('settings')}
              title="Avatar, Personas, Voice & Translation Settings"
              style={activePanel === 'settings' ? activeNavBtnStyle : undefined}
              className={`p-1.5 rounded-lg cursor-pointer transition ${
                activePanel === 'settings' ? '' : inactiveNavBtnCls
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
            )}

            {!embedded && (
            <WidgetTintHeaderControl widgetId="maya" icon="droplet" />
            )}

            {!embedded && (
            <div
              data-testid="maya-view-mode-switcher"
              className={`inline-flex items-center rounded-lg border p-0.5 gap-0.5 ${
                isLightTheme ? 'border-slate-300/70 bg-slate-900/5' : 'border-white/15 bg-black/25'
              }`}
            >
              <button
                type="button"
                data-testid="maya-view-mini-btn"
                onClick={() => handleSelectViewMode('mini')}
                title="Mini Floating Window"
                aria-label="Mini Floating Window"
                aria-pressed={activeViewMode === 'mini'}
                style={activeViewMode === 'mini' ? activeNavBtnStyle : undefined}
                className={`p-1 rounded-md cursor-pointer transition ${
                  activeViewMode === 'mini' ? '' : inactiveNavBtnCls
                }`}
              >
                <Minimize2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                data-testid="maya-view-standard-btn"
                onClick={() => handleSelectViewMode('standard')}
                title="Standard Split View"
                aria-label="Standard Split View"
                aria-pressed={activeViewMode === 'standard'}
                style={activeViewMode === 'standard' ? activeNavBtnStyle : undefined}
                className={`p-1 rounded-md cursor-pointer transition ${
                  activeViewMode === 'standard' ? '' : inactiveNavBtnCls
                }`}
              >
                <Columns2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                data-testid="maya-view-expanded-btn"
                onClick={() => handleSelectViewMode('expanded')}
                title="Fullscreen Stage"
                aria-label="Fullscreen Stage"
                aria-pressed={activeViewMode === 'expanded'}
                style={activeViewMode === 'expanded' ? activeNavBtnStyle : undefined}
                className={`p-1 rounded-md cursor-pointer transition ${
                  activeViewMode === 'expanded' ? '' : inactiveNavBtnCls
                }`}
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            </div>
            )}

            <button onClick={handleCloseWidget} aria-label="Close Maya Concierge" className={`p-1.5 rounded-lg cursor-pointer ${inactiveNavBtnCls}`}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Adaptive Body: Split 2-column on wide/landscape screens, Stacked on portrait/compact */}
        <div className={`flex-1 min-h-0 flex ${layout.useSplitLayout && !isStagePausedForGpu ? 'flex-row' : 'flex-col'} overflow-hidden`}>
          {/* Embedded 3D VRM Maya Avatar Stage */}
          {isStagePausedForGpu ? (
            <div
              data-testid="maya-gpu-lite-banner"
              className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between gap-2 text-[10px] font-mono ${
                isLightTheme
                  ? 'border-slate-200 bg-slate-100 text-slate-800'
                  : 'border-white/10 bg-black/35 text-cyan-200'
              }`}
            >
              <span className="truncate">
                ⚡ GPU-Lite Mode • {isSpeaking ? 'Speaking (Audio Ducking Active)' : '0 WebGL Overhead'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCompactMode(false);
                  if (isMiniView) setMini3dOptIn(true);
                  onEmitBridgeEvent?.('maya:stage-visible', { visible: true });
                }}
                className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/40 text-white cursor-pointer shrink-0"
              >
                Enable 3D Avatar
              </button>
            </div>
          ) : layout.hideStageForTinyHeight ? (
            <div
              className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between gap-2 text-[10px] font-mono ${
                isLightTheme
                  ? 'border-slate-200 bg-slate-100 text-slate-800'
                  : 'border-white/10 bg-black/30 text-cyan-200'
              }`}
            >
              <span>Avatar Stage paused to fit drawer on compact height</span>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/40 text-white cursor-pointer shrink-0"
              >
                Show Chat & Avatar
              </button>
            </div>
          ) : (
            <div
              ref={stageContainerRef}
              style={
                layout.useSplitLayout
                  ? { width: `${layout.stageWidth}px` }
                  : undefined
              }
              className={`relative flex flex-col shrink-0 overflow-hidden ${
                layout.useSplitLayout
                  ? `h-full border-r ${isLightTheme ? 'border-slate-200' : 'border-white/10'}`
                  : `w-full border-b ${isLightTheme ? 'border-slate-200' : 'border-white/10'}`
              }`}
            >
              {!isMiniView && !(activePanel === 'mi_amor' && !isStagePausedForGpu && !layout.hideStageForTinyHeight) && features.avatarPicker && workflowMode !== 'council' && (
                <ProminentAvatarSwitcherBar
                  avatarUrl={avatarUrl}
                  presets={MAYA_AVATAR_PRESETS}
                  selectedPreset={getMayaAvatarPreset(avatarUrl)}
                  isLightTheme={isLightTheme}
                  onSelectAvatar={handleAvatarChange}
                  isOpen={showProminentAvatarDrawer}
                  onToggleOpen={() => {
                    setShowProminentAvatarDrawer((v) => {
                      const next = !v;
                      if (next) setActivePanel('none');
                      return next;
                    });
                  }}
                  renderDrawerExternally={true}
                />
              )}
              <div
                style={
                  layout.useSplitLayout
                    ? undefined
                    : {
                        height: `${
                          activePanel === 'mi_amor'
                            ? Math.max(layout.stageHeight, 320)
                            : layout.stageHeight
                        }px`,
                      }
                }
                className={layout.useSplitLayout ? 'relative flex-1 min-h-0 w-full overflow-hidden' : 'relative w-full overflow-hidden'}
              >
                {!layout.useSplitLayout && activePanel !== 'mi_amor' && (activePanel !== 'none' || showProminentAvatarDrawer) && (
                  <div className="pointer-events-none absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full bg-slate-950/75 border border-cyan-400/35 text-[9px] font-mono uppercase tracking-wider text-cyan-200 backdrop-blur-sm">
                    Live Preview
                  </div>
                )}
                {activePanel === 'mi_amor' ? (
                  <Suspense
                    fallback={
                      <div className="flex h-full items-center justify-center bg-[#12040b] text-xs text-rose-200">
                        Loading Mi Amor Split-Level Stage…
                      </div>
                    }
                  >
                    <MiAmorSplitStage
                      ageVerified={miAmorStageState.ageVerified}
                      userAvatarUrl={miAmorStageState.userAvatarUrl || avatarUrl}
                      userName={miAmorStageState.userName || 'You'}
                      partnerAvatarUrl={miAmorStageState.partnerAvatarUrl || avatarUrl}
                      partnerName={miAmorStageState.partnerName || 'Alex'}
                      activeExpression={miAmorStageState.activeExpression}
                      activeGesture={miAmorStageState.activeGesture}
                      dualView={miAmorStageOverrides.dualView ?? miAmorStageState.dualView}
                      stage3dEnabled={miAmorStageOverrides.stage3dEnabled ?? miAmorStageState.stage3dEnabled}
                      backdropId={miAmorStageOverrides.backdropId ?? miAmorStageState.backdropId}
                      activeBurst={miAmorStageState.activeBurst}
                      onToggleDualView={() =>
                        setMiAmorStageOverrides((prev) => ({
                          ...prev,
                          dualView: !(prev.dualView ?? miAmorStageState.dualView),
                        }))
                      }
                      onToggleStage3d={() =>
                        setMiAmorStageOverrides((prev) => ({
                          ...prev,
                          stage3dEnabled: !(prev.stage3dEnabled ?? miAmorStageState.stage3dEnabled),
                        }))
                      }
                      onChangeBackdrop={(nextId) =>
                        setMiAmorStageOverrides((prev) => ({ ...prev, backdropId: nextId }))
                      }
                      onChangeUserAvatar={(nextAv) =>
                        setMiAmorStageOverrides((prev) => ({ ...prev, userAvatarUrl: nextAv }))
                      }
                      onChangePartnerAvatar={(nextAv) =>
                        setMiAmorStageOverrides((prev) => ({ ...prev, partnerAvatarUrl: nextAv }))
                      }
                      onExitMiAmor={() => setActivePanel('none')}
                      className="w-full h-full"
                    />
                  </Suspense>
                ) : workflowMode === 'council' ? (
                <FourVoiceCouncilStage
                  councilAvatars={councilAvatars}
                  activeSeat={activeCouncilSeat}
                  onSelectSeat={handleSelectCouncilSeat}
                  onChangeAvatar={handleChangeCouncilAvatar}
                  avatarRenderMode={avatarRenderMode}
                  framing={framing}
                  theme={theme}
                  isSpeaking={isSpeaking && !audioPlaybackPaused}
                  isListening={isListening}
                  isThinking={isThinking}
                  emotion={emotion}
                  gesture={gesture}
                  audioAnalyser={audioAnalyser}
                  lipSyncEnabled={lipSyncEnabled}
                  lipSyncIntensity={lipSyncIntensity}
                />
              ) : avatarRenderMode === 'photorealistic' ? (() => {
                const activePreset = getMayaAvatarPreset(
      workflowMode === 'council' ? councilAvatars[activeCouncilSeat] || avatarUrl : avatarUrl
    );
                if (liveSession?.mode === 'live_stream' && liveSession.sessionUrl) {
                  return (
                    <iframe
                      src={liveSession.sessionUrl}
                      title={activePreset?.name || 'Enterprise Live Video Avatar'}
                      allow="camera; microphone; autoplay; encrypted-media"
                      className="w-full h-full border-none"
                    />
                  );
                }
                return (
                  <div className="w-full h-full bg-gradient-to-b from-slate-900 via-slate-950 to-black flex flex-col items-center justify-center p-4 text-center">
                    <div
                      className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full p-0.5 transition-transform duration-150 ${
                        isSpeaking && !audioPlaybackPaused
                          ? 'scale-105 bg-gradient-to-tr from-amber-400 to-cyan-400 shadow-[0_0_28px_rgba(251,191,36,0.4)]'
                          : 'bg-gradient-to-tr from-amber-500/40 to-slate-600'
                      }`}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-slate-950 flex items-center justify-center">
                        {activePreset?.thumbnailUrl ? (
                          <img
                            src={activePreset.thumbnailUrl}
                            alt={activePreset.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <Sparkles className="w-10 h-10 text-amber-300" />
                        )}
                      </div>
                    </div>
                    <div className="mt-2 text-xs font-bold text-white truncate max-w-[90%]">
                      {activePreset?.name || 'Maya Executive'}
                    </div>
                    <div className="text-[10px] text-amber-300/90 truncate max-w-[90%]">
                      {liveSession?.message || activePreset?.subtitle}
                    </div>
                  </div>
                );
              })() : (
              <MayaAvatarStage
                avatarUrl={avatarUrl}
                framing={framing}
                onChangeFraming={setFraming}
                lightingPreset={lightingPreset}
                onChangeLightingPreset={(nextPreset) => updateModality({ lightingPreset: nextPreset })}
                bodyPose={bodyPose}
                onChangeBodyPose={(nextPose) => {
                  setBodyPose(nextPose);
                  setSavedRigPose(null);
                }}
                expressionIntensity={expressionIntensity}
                savedRigPose={savedRigPose}
                rigHandleRef={stageRigHandleRef}
                onRequestSaveScene={() => {
                  setShowProminentAvatarDrawer(false);
                  setActivePanel('settings');
                }}
                theme={theme}
                customization={avatarCustomization}
                isSpeaking={isSpeaking && !audioPlaybackPaused}
                isListening={isListening}
                isThinking={isThinking}
                emotion={emotion}
                onEmotionChange={setEmotion}
                showExpressionBar={features.expressionControls !== false}
                onExpressionClick={(exprId) => {
                  if (!compositedRecorderRef.current) return;
                  const hit = CLIP_EMOJI_PALETTE.find((e) => e.expressionId === exprId);
                  if (hit) handleStampClipEmoji(hit);
                }}
                gesture={gesture}
                onTriggerGesture={setGesture}
                audioAnalyser={audioAnalyser}
                lipSyncEnabled={lipSyncEnabled}
                lipSyncIntensity={lipSyncIntensity}
                className="w-full h-full"
              />
              )}

              {/* Live Clip Recording Badge + Floating Emojis + Subtitles + Reaction Strip */}
              {isRecordingClip && (
                <>
                  <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-600/90 border border-rose-300/60 text-white text-[10px] font-mono font-bold shadow-lg">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    <span>REC {recordingElapsedSec.toFixed(1)}s</span>
                  </div>
                  <div className="absolute top-9 right-2 z-20 flex items-center gap-0.5 p-1 rounded-xl bg-black/75 border border-pink-400/40 backdrop-blur-md">
                    {['🔥', '✨', '💡', '🚀', '👏', '❤️'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => handleStampClipEmoji({ emoji: em, label: em })}
                        title={`Stamp ${em} on Clip Timeline`}
                        className="w-6 h-6 rounded hover:bg-pink-500/35 text-xs flex items-center justify-center cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                  {liveFloatingEmojis.map((pop) => (
                    <div
                      key={pop.id}
                      style={{ left: `${pop.xPct}%`, top: `${pop.yPct}%` }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 text-3xl animate-bounce drop-shadow"
                    >
                      {pop.emoji}
                    </div>
                  ))}
                  {activeLiveSubtitle && (
                    <div className="pointer-events-none absolute bottom-3 left-2 right-2 z-20 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-cyan-400/40 text-white text-[11px] font-bold text-center backdrop-blur-md">
                      {activeLiveSubtitle}
                    </div>
                  )}
                </>
              )}

              {capturedClipBanner && !isRecordingClip && (
                <div className="pointer-events-auto absolute bottom-3 left-2 right-2 z-30 px-2.5 py-1.5 rounded-xl bg-slate-950/95 border border-emerald-400/50 text-white text-[10px] flex flex-wrap items-center justify-between gap-1.5 shadow-xl backdrop-blur-md">
                  <span className="font-mono font-bold text-emerald-300">Live Clip Saved</span>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={handleOpenClipStudio}
                      className="px-2 py-0.5 rounded bg-pink-500/25 hover:bg-pink-500/40 border border-pink-400/50 text-pink-200 font-bold cursor-pointer"
                    >
                      Edit in Clip Studio
                    </button>
                    {clipRawVideoBlob && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!requireClipStudioAccess()) return;
                          triggerBlobDownload(clipRawVideoBlob, `${clipProject.id || 'maya_live_clip'}.webm`);
                        }}
                        className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/50 text-emerald-100 font-bold cursor-pointer"
                      >
                        Download .WEBM
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!requireClipStudioAccess()) return;
                        exportClipToSocialPlatform({
                          platformId: 'icebreaker',
                          project: clipProject,
                          videoBlob: clipRawVideoBlob,
                        });
                      }}
                      className="px-2 py-0.5 rounded bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/50 text-cyan-200 font-bold cursor-pointer"
                    >
                      ❄️ Icebreaker
                    </button>
                    <button
                      type="button"
                      aria-label="Dismiss captured clip bar"
                      onClick={() => setCapturedClipBanner(false)}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {showRecordModeMenu && !isRecordingClip && features.clipRecorder && (
                <div className="pointer-events-auto absolute bottom-2 right-2 z-40 w-52 rounded-xl bg-slate-950/95 border border-cyan-400/40 p-1.5 shadow-2xl backdrop-blur-xl space-y-1">
                  <div className="text-[9px] font-mono uppercase text-slate-400 px-1.5">
                    Recorder Mode
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleRecordClip({ origin: 'live-stage' })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-rose-600/25 hover:bg-rose-600/45 border border-rose-400/50 text-left text-[11px] font-bold text-rose-100 cursor-pointer flex items-center justify-between"
                  >
                    <span>🔴 Record Live Now</span>
                    <span className="text-[9px] font-mono text-rose-300">Stage</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenClipStudio}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-pink-600/25 hover:bg-pink-600/45 border border-pink-400/50 text-left text-[11px] font-bold text-pink-100 cursor-pointer flex items-center justify-between"
                  >
                    <span>🎬 Open Clip Studio</span>
                    <span className="text-[9px] font-mono text-pink-300">Editor</span>
                  </button>
                </div>
              )}

              {/* Live Camera PIP */}
              {features.vision && visionActive && (
                <div className="absolute top-2 right-2 w-20 h-14 rounded-lg overflow-hidden border border-emerald-400/60 shadow-lg bg-black">
                  <video ref={visionVideoRef} muted playsInline className="w-full h-full object-cover" />
                </div>
              )}
              </div>

              {/* Docked Footer Controls BELOW 3D Stage Viewport */}
              {activePanel === 'mi_amor' ? null : workflowMode === 'council' ? (
                <div
                  className={`shrink-0 px-2 py-1.5 border-t flex items-center justify-end gap-1 flex-wrap ${
                    isLightTheme ? 'bg-slate-100/95 border-slate-200' : 'bg-slate-950/95 border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setShowCouncilPicker((v) => !v)}
                    title="Choose the 4 Council Avatars"
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer transition ${
                      showCouncilPicker
                        ? 'bg-cyan-400 text-slate-950 border-white shadow'
                        : 'bg-slate-900 hover:bg-slate-800 border-white/20 text-cyan-200'
                    }`}
                  >
                    <Users className="w-2.5 h-2.5" /> Choose 4 Avatars
                  </button>
                  <button
                    type="button"
                    onClick={cycleFraming}
                    title="Cycle Camera Framing (Face / Portrait / Full)"
                    className="px-2 py-0.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-white/20 text-[10px] font-mono text-cyan-200 cursor-pointer"
                  >
                    {framing.toUpperCase()}
                  </button>

                  {features.clipRecorder && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (isRecordingClip) {
                            handleToggleRecordClip({ origin: 'live-stage' });
                          } else if (!hasClipAccess) {
                            requireClipStudioAccess();
                          } else {
                            setShowRecordModeMenu((v) => !v);
                          }
                        }}
                        title={
                          isRecordingClip
                            ? 'Stop live recording'
                            : hasClipAccess
                            ? 'Choose Record Live or Open Clip Studio'
                            : 'Clip Recording requires Maya Premium, Enterprise, or Admin'
                        }
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isRecordingClip
                            ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
                            : hasClipAccess
                            ? 'bg-slate-900 hover:bg-slate-800 border-rose-400/40 text-rose-300'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/35 text-amber-200/85'
                        }`}
                      >
                        {hasClipAccess || isRecordingClip ? <Video className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                        {isRecordingClip ? 'STOP REC' : 'REC'}
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenClipStudio}
                        title={
                          hasClipAccess
                            ? 'Open Clip Studio full timeline & choreography editor'
                            : 'Clip Studio requires Maya Premium, Enterprise, or Admin'
                        }
                        className={`px-2 py-0.5 rounded-full bg-slate-900 hover:bg-slate-800 border text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer ${
                          hasClipAccess ? 'border-pink-400/40 text-pink-200' : 'border-amber-400/35 text-amber-200/85'
                        }`}
                      >
                        {hasClipAccess ? <Clapperboard className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                        STUDIO
                      </button>
                    </>
                  )}
                  {features.studioLink && (
                    <a
                      href="/maya/index.html"
                      onClick={() => embedTrackerRef.current?.track('maya_studio_link_clicked', { detail: 'compact_footer' })}
                      className="px-2 py-0.5 rounded-full border border-indigo-400/50 bg-indigo-600/85 hover:bg-indigo-500 text-white text-[10px] font-mono font-semibold inline-flex items-center gap-1 shrink-0 transition"
                      title="Open Full Maya Studio"
                    >
                      STUDIO <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
              ) : (
                <div
                  className={`shrink-0 px-2 py-1.5 border-t flex items-center justify-between gap-1 ${
                    isLightTheme ? 'bg-slate-100/95 border-slate-200' : 'bg-slate-950/95 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-1 flex-wrap min-w-0">
                    {(features.livePhotorealistic !== false || isVerifiedAdmin || !isExternalClient) && (
                      <button
                        type="button"
                        data-testid="maya-render-mode-toggle"
                        onClick={handleToggleLiveRenderMode}
                        title={
                          hasPhotorealistic
                            ? 'Toggle Option 2 (Enhanced 3D Default) vs Option 1 (Live Photorealistic Streaming)'
                            : 'Option 1 Live Streaming requires Premium or Enterprise (using Option 2 Enhanced 3D Default)'
                        }
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-mono inline-flex items-center gap-1 cursor-pointer ${
                          avatarRenderMode === 'photorealistic'
                            ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
                            : hasPhotorealistic
                            ? 'bg-slate-900 hover:bg-slate-800 border-amber-400/40 text-amber-200'
                            : 'bg-slate-900 hover:bg-slate-800 border-white/15 text-slate-300'
                        }`}
                      >
                        {!hasPhotorealistic && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                        {avatarRenderMode === 'photorealistic' ? 'LIVE HD' : '3D • LIVE'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => togglePanel('wardrobe')}
                      title="Customize Body, Face, Hair, Outfits & Seasonal/Sports Gear"
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer ${
                        activePanel === 'wardrobe'
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-slate-900 hover:bg-slate-800 border-cyan-400/40 text-cyan-200'
                      }`}
                    >
                      <Palette className="w-2.5 h-2.5" />
                      Wardrobe
                    </button>
                    {features.clipRecorder && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isRecordingClip) {
                            handleToggleRecordClip({ origin: 'live-stage' });
                          } else if (!hasClipAccess) {
                            requireClipStudioAccess();
                          } else {
                            setShowRecordModeMenu((v) => !v);
                          }
                        }}
                        title={
                          isRecordingClip
                            ? 'Stop live recording'
                            : hasClipAccess
                            ? 'Record Live or Open Clip Studio'
                            : 'Clip Recording requires Maya Premium, Enterprise, or Admin'
                        }
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isRecordingClip
                            ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
                            : hasClipAccess
                            ? 'bg-slate-900 hover:bg-slate-800 border-rose-400/40 text-rose-300'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/35 text-amber-200/85'
                        }`}
                      >
                        {hasClipAccess || isRecordingClip ? <Video className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                        {isRecordingClip ? 'STOP' : 'REC / Studio'}
                      </button>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-900 border border-white/10 text-[9px] font-mono text-emerald-300">
                      {voicePaused && textPaused
                        ? 'PAUSED'
                        : audioPlaybackPaused
                        ? 'PAUSED'
                        : isThinking
                        ? 'THINKING…'
                        : isSpeaking
                        ? 'SPEAKING'
                        : duplexActive
                        ? 'DUPLEX'
                        : 'READY'}
                    </span>
                  </div>

                  {features.studioLink && (
                    <a
                      href="/maya/index.html"
                      onClick={() => embedTrackerRef.current?.track('maya_studio_link_clicked', { detail: 'stage_footer' })}
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold inline-flex items-center gap-1 shrink-0 transition ${
                        isLightTheme
                          ? 'bg-indigo-700 hover:bg-indigo-800 border-indigo-800 text-white shadow-md'
                          : 'bg-indigo-600/80 hover:bg-indigo-500 border-indigo-400/50 text-white shadow-sm'
                      }`}
                      title="Open Full Maya Studio"
                    >
                      Studio <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {layout.useSplitLayout && !layout.hideStageForTinyHeight && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Drag horizontally to resize avatar width"
              title="Drag to widen or narrow avatar window (double-click to reset)"
              onPointerDown={startStageSplitterResize}
              onDoubleClick={resetHorizontalResize}
              className="hidden sm:flex w-2 shrink-0 cursor-ew-resize group items-center justify-center hover:bg-cyan-400/15 transition-colors touch-none"
            >
              <div
                className={`w-1 rounded-full transition-all ${
                  isResizing
                    ? 'h-20 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                    : 'h-10 bg-white/25 group-hover:h-16 group-hover:bg-cyan-400'
                }`}
              />
            </div>
          )}

          {/* Right / Bottom Interactive Column */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Dedicated Audio & Text Pause / Compute Control Bar */}
            {activePanel !== 'mi_amor' && features.voice && (
            <MayaMediaControlsBar
              voicePaused={voicePaused}
              textPaused={textPaused}
              textFeedHidden={textFeedHidden}
              lipSyncEnabled={lipSyncEnabled}
              lipSyncIntensity={lipSyncIntensity}
              audioPlaybackPaused={audioPlaybackPaused}
              isSpeaking={isSpeaking}
              isSynthesizingVoice={isSynthesizingVoice}
              isPanelOpen={activePanel === 'media'}
              isLightTheme={isLightTheme}
              onToggleVoicePaused={handleToggleVoicePaused}
              onToggleLipSync={handleToggleLipSync}
              onChangeLipSyncIntensity={handleChangeLipSyncIntensity}
              onPausePlayback={handlePausePlayback}
              onResumePlayback={handleResumePlayback}
              onStopAudioNow={handleStopAudioNow}
              onToggleTextPaused={handleToggleTextPaused}
              onToggleMediaPanel={() => togglePanel('media')}
            />
            )}

        {/* Agentic Workflow Pills + Multilingual Translation Switcher */}
        {activePanel !== 'mi_amor' && (features.workflows || features.fourVoiceCouncil || features.translation) && (
        <div
          className={`shrink-0 px-3 py-1.5 border-b flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
            isLightTheme ? 'border-slate-900/10 bg-slate-900/[0.04]' : 'border-white/10 bg-black/25'
          }`}
        >
          {(features.workflows || features.fourVoiceCouncil) && visibleWorkflows.map((wf) => (
            <button
              key={wf.id}
              type="button"
              onClick={() => {
                setWorkflowMode(wf.id);
                embedTrackerRef.current?.track('maya_workflow_changed', { workflowMode: wf.id });
                if (wf.id === 'council') {
                  const p = getMayaAvatarPreset(councilAvatars[activeCouncilSeat]);
                  if (p?.defaultVoice) setVoiceName(p.defaultVoice);
                }
              }}
              title={wf.hint}
              style={
                workflowMode === wf.id
                  ? { backgroundColor: theme.primary, color: getContrastText(theme.primary) }
                  : undefined
              }
              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap cursor-pointer transition ${
                workflowMode === wf.id
                  ? 'shadow'
                  : isLightTheme
                  ? 'bg-slate-900/5 text-slate-700 hover:bg-slate-900/10'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {wf.label}
            </button>
          ))}
          <div
            data-testid="maya-widget-text-size-control"
            role="group"
            aria-label="Chat Text Size"
            className={`ml-auto inline-flex items-center rounded-full border p-0.5 text-[9px] font-mono shrink-0 ${
              isLightTheme ? 'bg-white border-slate-300' : 'bg-black/40 border-white/15'
            }`}
          >
            {(['xs', 'sm', 'md']).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => updateChatTextSize(sz)}
                title={`Chat text size: ${sz === 'xs' ? 'Compact' : sz === 'sm' ? 'Standard' : 'Large'}`}
                className={`px-1.5 py-0.5 rounded-full cursor-pointer transition ${
                  chatTextSize === sz
                    ? isLightTheme
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'bg-cyan-500/30 text-cyan-200 font-bold'
                    : isLightTheme
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sz === 'xs' ? 'S' : sz === 'sm' ? 'M' : 'L'}
              </button>
            ))}
          </div>
          {features.translation && (
            <div className="inline-flex items-center gap-1 shrink-0">
              <Globe className={`w-3 h-3 ${isLightTheme ? 'text-indigo-700' : 'text-cyan-300'}`} />
              <select
                value={language}
                aria-label="Conversation & Translation Language"
                title="Live Multilingual Translation & Voice Language"
                onChange={(e) => {
                  const nextLang = e.target.value;
                  setLanguage(nextLang);
                  embedTrackerRef.current?.track('maya_language_changed', { language: nextLang });
                }}
                className={`border rounded-full px-2 py-0.5 text-[10px] font-medium cursor-pointer outline-none ${
                  isLightTheme
                    ? 'bg-white border-slate-300 text-slate-900'
                    : 'bg-black/50 border-white/15 text-cyan-100'
                }`}
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className={isLightTheme ? 'bg-white text-slate-900' : 'bg-[#070d1b] text-white'}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        )}

        {/* Inline 4-Voice Council Roster Strip & 4-Avatar Picker */}
        {workflowMode === 'council' && (
          <>
            <div
              className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-scrollbar ${
                isLightTheme ? 'border-slate-200 bg-cyan-50/75' : 'border-white/10 bg-[#0b1530]/80'
              }`}
            >
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {COUNCIL_SEATS.map((seat, idx) => {
                  const preset = getMayaAvatarPreset(councilAvatars[idx]);
                  const shortName = (preset?.name || 'Avatar').split('—')[0].split('(')[0].trim();
                  const isAct = activeCouncilSeat === idx;
                  return (
                    <button
                      key={seat.id}
                      type="button"
                      onClick={() => handleSelectCouncilSeat(idx)}
                      title={`${seat.role}: ${preset?.name || 'Avatar'}`}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap border transition cursor-pointer ${
                        isAct
                          ? isLightTheme
                            ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                            : 'bg-white/15 text-white border-cyan-400/70 font-semibold'
                          : isLightTheme
                          ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          : 'bg-black/30 text-slate-300 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: seat.accent }}
                      />
                      <span className="font-mono uppercase opacity-75">{seat.role}:</span>
                      <span>{shortName}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setShowCouncilPicker((v) => !v)}
                className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold cursor-pointer transition ${
                  showCouncilPicker
                    ? 'bg-cyan-400 text-slate-950 border-white shadow-sm'
                    : isLightTheme
                    ? 'bg-white border-slate-300 text-indigo-700 hover:bg-indigo-50'
                    : 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-400/40 text-cyan-200'
                }`}
              >
                <Users className="w-3 h-3" />
                {showCouncilPicker ? 'Hide Picker' : 'Choose 4 Avatars'}
              </button>
            </div>
            {showCouncilPicker && (
              <CouncilRosterPicker
                councilAvatars={councilAvatars}
                activeSeat={activeCouncilSeat}
                onSelectSeat={handleSelectCouncilSeat}
                onChangeAvatar={handleChangeCouncilAvatar}
                onRandomize={handleRandomizeCouncil}
                onReset={handleResetCouncil}
                onClose={() => setShowCouncilPicker(false)}
                isLightTheme={isLightTheme}
                compact={layout.singleColDrawer}
              />
            )}
          </>
        )}

        {/* Inline 13-Language CEFR Tutor Controls ONLY when languageLearning is explicitly enabled */}
        {features.languageLearning && workflowMode === 'language_tutor' && (
          <div
            className={`shrink-0 px-3 py-1.5 border-b flex items-center gap-2 text-[11px] ${
              isLightTheme ? 'border-slate-200 bg-indigo-50/90' : 'border-white/10 bg-indigo-950/35'
            }`}
          >
            <span
              className={`text-[10px] font-mono uppercase shrink-0 font-semibold ${
                isLightTheme ? 'text-indigo-800' : 'text-cyan-300'
              }`}
            >
              Tutor:
            </span>
            <select
              value={language}
              aria-label="Tutor Target Language"
              onChange={(e) => {
                const nextLang = e.target.value;
                setLanguage(nextLang);
                embedTrackerRef.current?.track('maya_language_changed', { language: nextLang, detail: 'tutor' });
              }}
              className={`flex-1 border rounded-md px-2 py-0.5 text-[11px] ${
                isLightTheme
                  ? 'bg-white border-slate-300 text-slate-900'
                  : 'bg-black/50 border-white/15 text-white'
              }`}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <select
              value={cefrLevel}
              aria-label="Tutor CEFR Proficiency Level"
              onChange={(e) => setCefrLevel(e.target.value)}
              className={`border rounded-md px-2 py-0.5 text-[11px] font-mono ${
                isLightTheme
                  ? 'bg-white border-slate-300 text-indigo-800 font-semibold'
                  : 'bg-black/50 border-white/15 text-cyan-200'
              }`}
            >
              {CEFR_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  CEFR {lvl}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Main Flex Body: Docked Avatar Picker / Active Management Studio OR Messages Feed */}
        {showProminentAvatarDrawer && features.avatarPicker ? (
          <ProminentAvatarDrawerPanel
            avatarUrl={avatarUrl}
            presets={MAYA_AVATAR_PRESETS}
            isLightTheme={isLightTheme}
            onSelectAvatar={handleAvatarChange}
            onClose={() => setShowProminentAvatarDrawer(false)}
          />
        ) : activePanel === 'media' ? (
          <MayaMediaControlsDrawer
            voicePaused={voicePaused}
            textPaused={textPaused}
            textFeedHidden={textFeedHidden}
            textScrollPaused={textScrollPaused}
            autoPauseOnHidden={autoPauseOnHidden}
            lipSyncEnabled={lipSyncEnabled}
            lipSyncIntensity={lipSyncIntensity}
            audioPlaybackPaused={audioPlaybackPaused}
            isSpeaking={isSpeaking}
            isSynthesizingVoice={isSynthesizingVoice}
            ttsCallsSaved={ttsCallsSaved}
            queuedCount={queuedMessages.length}
            hasLastMayaReply={Boolean(lastMayaReply)}
            singleColumn={layout.singleColDrawer}
            onApplyModePreset={handleApplyModePreset}
            onToggleVoicePaused={handleToggleVoicePaused}
            onToggleLipSync={handleToggleLipSync}
            onChangeLipSyncIntensity={handleChangeLipSyncIntensity}
            onPausePlayback={handlePausePlayback}
            onResumePlayback={handleResumePlayback}
            onStopAudioNow={handleStopAudioNow}
            onSpeakLastReply={() => {
              if (lastMayaReply) speakText(lastMayaReply, true);
            }}
            onToggleTextPaused={handleToggleTextPaused}
            onUpdateModality={updateModality}
            onResumeAndFlushQueue={handleResumeAndFlushQueue}
            onClearQueue={() => setQueuedMessages([])}
            onClose={() => setActivePanel('none')}
          />
        ) : activePanel === 'studio' ? (
          <Suspense fallback={null}>
            <MayaContentStudioPanel
            initialTab={studioInitialTab}
            initialSelectedIndices={studioInitialIndices}
            activeConversationId={activeWidgetConvId}
            activeMessages={messages}
            siteName={effectiveConfig.siteName || 'sentAIent'}
            avatarName={getMayaAvatarPreset(avatarUrl)?.name?.split('—')[0]?.trim() || 'Maya AI'}
            avatarUrl={avatarUrl}
            avatarCustomization={avatarCustomization}
            onChangeAvatarUrl={handleAvatarChange}
            onChangeAvatarCustomization={(nextCust) => {
              setAvatarCustomization(nextCust);
              saveAvatarCustomizationForId(avatarUrl, nextCust);
            }}
            onTriggerExpression={(exp) => setEmotion(exp)}
            onTriggerMovement={(mov) => setGesture(mov)}
            onPreviewSpeak={(txt) => speakText(txt, true)}
            isExternalClient={isExternalClient}
            siteHistoryAllowed={features.conversationHistory !== false}
            historyEnabled={historyEnabled}
            onToggleHistoryEnabled={(next) => {
              setWidgetConversationHistoryEnabled(next);
              setHistoryEnabled(next);
            }}
            onSelectConversation={(convId) => {
              const target = getWidgetConversation(convId);
              if (target) {
                setActiveWidgetConvId(target.id);
                setActiveWidgetConversationId(target.id);
                setMessages(
                  (target.messages || []).map((m) => ({
                    role: m.role === 'user' ? 'user' : 'maya',
                    text: m.content || m.text || '',
                    ...(m.imageDataUri ? { imageDataUri: m.imageDataUri } : {}),
                    ...(Array.isArray(m.attachments) ? { attachments: m.attachments } : {}),
                    timestamp: m.timestamp,
                    actions: [],
                  }))
                );
              }
            }}
            onNewConversation={() => {
              setActiveWidgetConvId(`wconv_${Date.now()}`);
              const preset = getMayaAvatarPreset(avatarUrl);
              const introTpl = getEffectiveIntroTemplate(avatarUrl, studioProfilesState);
              setMessages([
                {
                  role: 'maya',
                  text: buildDynamicIntroMessage({
                    avatarPreset: preset,
                    effectiveConfig,
                    customIntroTemplate: introTpl,
                  }),
                  actions: [],
                },
              ]);
            }}
            onOpenClipStudioWithScript={
              features.clipRecorder
                ? (script, title) => {
                    const preset = getMayaAvatarPreset(avatarUrl);
                    updateClipProject(
                      createClipProject({
                        ...clipProject,
                        title,
                        script,
                        baseScript: script,
                        avatarUrl,
                        avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
                      })
                    );
                    setShowClipStudioModal(true);
                  }
                : undefined
            }
            onOpenClipStudioWithBlueprint={
              features.clipRecorder
                ? (blueprint) => {
                    const preset = getMayaAvatarPreset(avatarUrl);
                    updateClipProject(
                      compileBlueprintToClipProject(blueprint, {
                        avatarUrl,
                        avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
                      })
                    );
                    setShowClipStudioModal(true);
                  }
                : undefined
            }
            onOpenClipStudioProject={
              features.clipRecorder
                ? (proj, blob, url) => {
                    const preset = getMayaAvatarPreset(avatarUrl);
                    updateClipProject(
                      createClipProject({
                        ...clipProject,
                        ...proj,
                        avatarUrl: proj.avatarUrl || avatarUrl,
                        avatarName: proj.avatarName || preset?.name?.split('—')[0]?.trim() || 'Maya',
                      })
                    );
                    if (blob) setClipRawVideoBlob(blob);
                    if (url) setClipRawVideoUrl(url);
                    setActivePanel('none');
                    setShowClipStudioModal(true);
                  }
                : undefined
            }
            onClose={() => setActivePanel('none')}
          />
          </Suspense>
        ) : activePanel === 'wardrobe' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 border-b border-white/10 bg-[#0b1328] text-white space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase text-cyan-300">
                Body, Face &amp; Wardrobe Customizer
              </span>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
              >
                <Check className="w-3 h-3" /> Done
              </button>
            </div>
            <Suspense fallback={null}>
              <MayaWardrobeCustomizerPanel
                value={avatarCustomization}
                defaultProfile={getMayaAvatarPreset(avatarUrl)?.defaultCustomization}
                onChange={(nextCust) => {
                  setAvatarCustomization(nextCust);
                  saveAvatarCustomizationForId(avatarUrl, nextCust);
                }}
                compact
              />
            </Suspense>
          </div>
        ) : activePanel === 'theme' ? (
          <Suspense fallback={null}>
            <MayaThemePickerPanel
              theme={theme}
              singleColumn={layout.singleColDrawer}
              onSelectPreset={handleSelectThemePreset}
              onUpdateCustomColor={handleUpdateCustomColor}
              onResetTheme={handleResetTheme}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        ) : activePanel === 'kb' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 border-b border-white/10 bg-[#0b1328] text-white space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[10px] font-mono uppercase text-cyan-300">
                Knowledge Base ({knowledgeBase.filter((k) => k.enabled).length}/{knowledgeBase.length} Active)
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={kbFileInputRef}
                  type="file"
                  accept=".txt,.md,.json,.csv"
                  onChange={handleKnowledgeFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => kbFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                >
                  <Upload className="w-3 h-3" /> Import File
                </button>
                <button
                  type="button"
                  onClick={() => setKnowledgeBase(resetKnowledgeBase())}
                  title="Reset Defaults"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
                >
                  <Check className="w-3 h-3" /> Done
                </button>
              </div>
            </div>

            <div className="space-y-1.5 bg-black/35 p-2 rounded-xl border border-white/10">
              <div className="flex gap-1.5 flex-wrap sm:flex-nowrap">
                <input
                  value={kbTitle}
                  onChange={(e) => setKbTitle(e.target.value)}
                  placeholder="Entry title (e.g. Founder Bio, Pricing FAQ)"
                  className="flex-1 min-w-[140px] bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white"
                />
                <select
                  value={kbCategory}
                  onChange={(e) => setKbCategory(e.target.value)}
                  className="bg-black/50 border border-white/15 rounded-lg px-1.5 py-1 text-[11px] text-white"
                >
                  <option value="Company">Company</option>
                  <option value="People">People</option>
                  <option value="Product">Product</option>
                  <option value="FAQ">FAQ</option>
                </select>
              </div>
              <div className="flex gap-1.5">
                <textarea
                  rows={2}
                  value={kbContent}
                  onChange={(e) => setKbContent(e.target.value)}
                  placeholder="Exact facts Maya should know & reference..."
                  className="flex-1 bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white resize-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!kbTitle.trim() || !kbContent.trim()) return;
                    setKnowledgeBase(
                      saveKnowledgeEntry({ title: kbTitle, category: kbCategory, content: kbContent, enabled: true })
                    );
                    setKbTitle('');
                    setKbContent('');
                  }}
                  className="px-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-semibold cursor-pointer self-stretch"
                >
                  Add
                </button>
              </div>
            </div>

            <input
              value={kbSearch}
              onChange={(e) => setKbSearch(e.target.value)}
              placeholder="Filter knowledge entries..."
              className="w-full bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-white"
            />

            <div className="space-y-1.5">
              {filteredKb.map((k) => (
                <div
                  key={k.id}
                  className={`p-2 rounded-lg border text-[11px] space-y-1 ${
                    k.enabled ? 'bg-white/[0.06] border-white/15' : 'bg-white/[0.02] border-white/5 opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setKnowledgeBase(toggleKnowledgeEntry(k.id))}
                      className="text-left font-semibold text-white hover:text-cyan-300 truncate cursor-pointer"
                    >
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 mr-1.5">
                        {k.category}
                      </span>
                      {k.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => setKnowledgeBase(deleteKnowledgeEntry(k.id))}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-300 line-clamp-2">{k.content}</p>
                </div>
              ))}
            </div>
          </div>
        ) : activePanel === 'pronunciation' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 border-b border-white/10 bg-[#0b1328] text-white space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[10px] font-mono uppercase text-emerald-300">
                Pronunciation Lexicon ({pronunciations.filter((p) => p.enabled).length} Active)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPronunciations(resetPronunciations())}
                  className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Defaults
                </button>
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
                >
                  <Check className="w-3 h-3" /> Done
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 bg-black/35 p-2 rounded-xl border border-white/10">
              <input
                value={pronTerm}
                onChange={(e) => setPronTerm(e.target.value)}
                placeholder="Word / Name (e.g. sentAIent)"
                className="sm:col-span-4 bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white"
              />
              <input
                value={pronSpoken}
                onChange={(e) => setPronSpoken(e.target.value)}
                placeholder="Speak as (e.g. sentient)"
                className="sm:col-span-4 bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white"
              />
              <select
                value={pronCategory}
                onChange={(e) => setPronCategory(e.target.value)}
                className="sm:col-span-2 bg-black/50 border border-white/15 rounded-lg px-1 py-1 text-[10px] text-white"
              >
                <option value="Company">Co.</option>
                <option value="Person">Name</option>
                <option value="Product">App</option>
                <option value="Acronym">Acronym</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!pronTerm.trim() || !pronSpoken.trim()) return;
                  setPronunciations(
                    savePronunciationRule({
                      term: pronTerm,
                      spoken: pronSpoken,
                      category: pronCategory,
                      enabled: true,
                    })
                  );
                  setPronTerm('');
                  setPronSpoken('');
                }}
                className="sm:col-span-2 py-1 sm:py-0 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold cursor-pointer"
              >
                Save
              </button>
            </div>

            {/* Live Pronunciation Tester */}
            <div className="flex gap-1.5 flex-wrap sm:flex-nowrap">
              <input
                value={pronTestSentence}
                onChange={(e) => setPronTestSentence(e.target.value)}
                placeholder="Test sentence with company or person names..."
                className="flex-1 min-w-[160px] bg-black/45 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white"
              />
              <button
                type="button"
                onClick={() => speakText(pronTestSentence, true)}
                className="px-2.5 py-1 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Play className="w-3 h-3" /> Test Voice
              </button>
            </div>

            <div className="space-y-1">
              {pronunciations.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                    r.enabled ? 'bg-white/5 border-white/10' : 'bg-white/[0.02] border-white/5 opacity-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPronunciations(togglePronunciationRule(r.id))}
                    className="flex items-center gap-1.5 text-left truncate cursor-pointer"
                  >
                    <span className="text-[9px] font-mono uppercase px-1 rounded bg-white/10 text-slate-300">
                      {r.category}
                    </span>
                    <span className="font-mono text-white font-semibold">{r.term}</span>
                    <span className="text-slate-400">→</span>
                    <span className="text-emerald-300 font-medium">{r.spoken}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakText(r.term, true)}
                      title={`Test speaking ${r.term}`}
                      className="p-1 text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPronunciations(deletePronunciationRule(r.id))}
                      className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activePanel === 'settings' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 border-b border-white/10 bg-[#0b1328] text-white space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase text-cyan-300">
                Avatar, Persona, Voice & Language Settings
              </span>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
              >
                <Check className="w-3 h-3" /> Done
              </button>
            </div>

            {features.avatarPicker && (
            <>
            <div className="space-y-1 block">
              <span className="text-[10px] font-mono uppercase text-slate-400">Avatar Model</span>
              {(() => {
                const selectedPreset = getMayaAvatarPreset(avatarUrl);
                const fullText = selectedPreset ? `${selectedPreset.name} — ${selectedPreset.subtitle}` : 'Custom Avatar';
                return (
                  <div className="relative w-full bg-black/50 hover:bg-black/65 border border-white/15 rounded-lg transition">
                    <div
                      aria-hidden="true"
                      className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs text-white leading-snug"
                    >
                      <span className="whitespace-normal break-words">{fullText}</span>
                      <span className="text-[10px] text-cyan-300 shrink-0">▾</span>
                    </div>
                    <select
                      value={avatarUrl}
                      aria-label="Avatar Model"
                      onChange={(e) => handleAvatarChange(e.target.value)}
                      title={fullText}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-[#070d1b] text-xs text-white"
                    >
                      <optgroup label="Professional & Enterprise Suite" className="bg-[#070d1b] text-amber-300">
                        {MAYA_AVATAR_PRESETS.filter((av) => av.category === 'professional' || av.enterpriseRecommended).map((av) => (
                          <option key={av.id} value={av.id}>
                            {av.name} — {av.subtitle}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Everyday People & Active (20)" className="bg-[#070d1b] text-emerald-300">
                        {MAYA_AVATAR_PRESETS.filter((av) => av.category === 'lifestyle').map((av) => (
                          <option key={av.id} value={av.id}>
                            {av.name} — {av.subtitle}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Robots & Androids" className="bg-[#070d1b] text-cyan-300">
                        {MAYA_AVATAR_PRESETS.filter((av) => (av.styleCategory || av.category) === 'robot').map((av) => (
                          <option key={av.id} value={av.id}>
                            {av.name} — {av.subtitle}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Mythic, Nature & Celestial Species" className="bg-[#070d1b] text-rose-300">
                        {MAYA_AVATAR_PRESETS.filter((av) => (av.styleCategory || av.category) === 'species').map((av) => (
                          <option key={av.id} value={av.id}>
                            {av.name} — {av.subtitle}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Anime / VRM Companions" className="bg-[#070d1b] text-purple-300">
                        {MAYA_AVATAR_PRESETS.filter((av) => (av.styleCategory || av.category) === 'anime').map((av) => (
                          <option key={av.id} value={av.id}>
                            {av.name} — {av.subtitle}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="AI Cores & Classical Art" className="bg-[#070d1b] text-indigo-300">
                        {MAYA_AVATAR_PRESETS.filter((av) => ['ai', 'hologram-orb', 'sculpture'].includes(av.styleCategory || av.category)).map((av) => (
                          <option key={av.id} value={av.id}>
                            {av.name} — {av.subtitle}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                );
              })()}
            </div>

            {/* Visual Avatar Gallery (Executives, Lifestyle & Creative) + Custom Twin Upload */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { id: 'pro', label: 'Executives (11)' },
                    { id: 'lifestyle', label: 'Everyday & Active (20)' },
                    { id: 'robot', label: 'Robots (4)' },
                    { id: 'species', label: 'Species (4)' },
                    { id: 'anime', label: 'Anime (7)' },
                    { id: 'ai', label: 'AI & Art (3)' },
                  ].map((rt) => (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => setRosterGalleryTab(rt.id)}
                      className={`px-2 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                        rosterGalleryTab === rt.id
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-white/[0.04] border-white/15 text-slate-300 hover:border-cyan-400/40'
                      }`}
                    >
                      {rt.label}
                    </button>
                  ))}
                </div>
                <label className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 text-cyan-200 font-semibold cursor-pointer inline-flex items-center gap-1">
                  <Upload className="w-2.5 h-2.5" />
                  <span>Load Custom .GLB/.VRM</span>
                  <input
                    type="file"
                    accept=".glb,.vrm"
                    onChange={handleCustomDigitalTwinUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {(() => {
                const filteredGallery = MAYA_AVATAR_PRESETS.filter((av) => {
                  const isPro = av.category === 'professional' || av.enterpriseRecommended;
                  const sc = av.styleCategory || av.category;
                  if (rosterGalleryTab === 'pro') return isPro;
                  if (rosterGalleryTab === 'lifestyle') return av.category === 'lifestyle';
                  if (rosterGalleryTab === 'robot') return sc === 'robot';
                  if (rosterGalleryTab === 'species') return sc === 'species';
                  if (rosterGalleryTab === 'anime') return sc === 'anime';
                  return sc === 'ai' || sc === 'hologram-orb' || sc === 'sculpture';
                });
                return (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                      {filteredGallery.map((av) => (
                        <div
                          key={av.id}
                          className={`relative p-1.5 rounded-xl border text-left transition flex flex-col gap-1 ${
                            avatarUrl === av.id
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-white/[0.04] border-white/10 hover:border-amber-400/40 text-slate-300'
                          }`}
                        >
                          <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-900 border border-white/10">
                            <button
                              type="button"
                              onClick={() => handleAvatarChange(av.id)}
                              className="w-full h-full block cursor-pointer"
                              aria-label={`Select ${av.name}`}
                            >
                              {av.thumbnailUrl ? (
                                <img
                                  src={av.thumbnailUrl}
                                  alt={av.name}
                                  loading="lazy"
                                  className="w-full h-full object-cover object-top"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Sparkles className="w-5 h-5 text-amber-300" />
                                </div>
                              )}
                            </button>
                            <button
                              type="button"
                              data-testid="avatar-zoom-btn"
                              aria-label={`Enlarge preview of ${av.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSettingsLightboxId(av.id);
                              }}
                              className="absolute top-1 right-1 w-6 h-6 rounded-md bg-slate-950/75 hover:bg-cyan-400 hover:text-slate-950 border border-white/25 text-white flex items-center justify-center cursor-pointer"
                            >
                              <ZoomIn className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAvatarChange(av.id)}
                            className="text-left min-w-0 cursor-pointer"
                          >
                            <div className="text-[10px] font-bold leading-snug truncate">{av.name}</div>
                            <div className="text-[9px] text-amber-300/85 leading-snug truncate">
                              {av.enterpriseDomain || av.badge || av.subtitle}
                            </div>
                          </button>
                        </div>
                      ))}
                    </div>
                    <AvatarThumbnailPreviewModal
                      presets={filteredGallery}
                      previewId={settingsLightboxId}
                      activeId={avatarUrl}
                      onChangePreviewId={setSettingsLightboxId}
                      onSelectAvatar={(id) => handleAvatarChange(id)}
                    />
                  </>
                );
              })()}
            </div>
            </>
            )}

            {/* Enterprise Live Video Streaming Config (Simli / HeyGen / Tavus BYOK) */}
            {features.livePhotorealistic && (
            <div className="p-2 rounded-lg bg-white/[0.04] border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase text-amber-300">
                  Live Photorealistic Video Layer
                </span>
                <button
                  type="button"
                  onClick={handleToggleLiveRenderMode}
                  className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {!hasPhotorealistic && <Lock className="w-2.5 h-2.5" />}
                  {avatarRenderMode === 'photorealistic'
                    ? 'Switch to 3D Default'
                    : hasPhotorealistic
                    ? 'Open Live HD'
                    : 'Premium / Enterprise'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <select
                  value={liveAvatarCfg.provider}
                  onChange={(e) => setLiveAvatarCfg(saveWebsiteLiveAvatarConfig({ provider: e.target.value }))}
                  className="bg-black/50 border border-white/15 rounded px-2 py-1 text-[11px] text-white"
                >
                  {WEBSITE_LIVE_AVATAR_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.latency})
                    </option>
                  ))}
                </select>
                <input
                  value={liveAvatarCfg.faceId}
                  onChange={(e) => setLiveAvatarCfg(saveWebsiteLiveAvatarConfig({ faceId: e.target.value }))}
                  placeholder="Face / Replica ID"
                  className="bg-black/50 border border-white/15 rounded px-2 py-1 text-[11px] text-white"
                />
                <input
                  type="password"
                  value={liveAvatarCfg.byokApiKey}
                  onChange={(e) => setLiveAvatarCfg(saveWebsiteLiveAvatarConfig({ byokApiKey: e.target.value }))}
                  placeholder="Optional BYOK Key"
                  className="bg-black/50 border border-white/15 rounded px-2 py-1 text-[11px] text-white"
                />
              </div>
            </div>
            )}

            {(features.personas || features.voice) && (
            <div className={`grid ${layout.singleColDrawer || !features.personas || !features.voice ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
              {features.personas && (
              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Persona</span>
                <select
                  value={personaId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPersonaId(id);
                    const p = visiblePersonas.find((x) => x.id === id);
                    if (p?.defaultVoice) setVoiceName(p.defaultVoice);
                  }}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  {visiblePersonas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.role}
                    </option>
                  ))}
                </select>
              </label>
              )}

              {features.voice && (
              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Gemini Neural Voice</span>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  <optgroup label="Female Voices" className="bg-[#070d1b] text-pink-300">
                    {MAYA_VOICES.filter((v) => v.gender === 'female').map((v) => (
                      <option key={v.id} value={v.id} className="bg-[#070d1b] text-white">
                        {v.label} — {v.tone.split('(')[0].trim()}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Male Voices" className="bg-[#070d1b] text-cyan-300">
                    {MAYA_VOICES.filter((v) => v.gender === 'male').map((v) => (
                      <option key={v.id} value={v.id} className="bg-[#070d1b] text-white">
                        {v.label} — {v.tone.split('(')[0].trim()}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
              )}
            </div>
            )}

            <div className={`grid ${layout.singleColDrawer ? 'grid-cols-1' : features.languageLearning && features.translation ? 'grid-cols-3' : features.translation || features.languageLearning ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Style</span>
                <select
                  value={responseStyle}
                  onChange={(e) => setResponseStyle(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  {RESPONSE_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              {features.translation && (
              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Language &amp; Translation (13)</span>
                <select
                  value={language}
                  onChange={(e) => {
                    const nextLang = e.target.value;
                    setLanguage(nextLang);
                    embedTrackerRef.current?.track('maya_language_changed', { language: nextLang, detail: 'settings' });
                  }}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              )}

              {features.languageLearning && (
              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">CEFR Level</span>
                <select
                  value={cefrLevel}
                  onChange={(e) => setCefrLevel(e.target.value)}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  {CEFR_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </label>
              )}
            </div>

            {features.voice && (
            <label className="flex items-center justify-between gap-3 py-1 text-[11px] text-slate-300 cursor-pointer select-none">
              <span>Allow browser fallback voice if Gemini TTS is unreachable</span>
              <span className="relative inline-flex items-center shrink-0">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label="Allow browser fallback voice if Gemini TTS is unreachable"
                  checked={allowBrowserFallback}
                  onChange={(e) => setAllowBrowserFallback(e.target.checked)}
                  className="sr-only peer"
                />
                <span className="w-9 h-5 bg-slate-700 rounded-full peer peer-checked:bg-indigo-500 transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
              </span>
            </label>
            )}

            <label className="flex items-center justify-between gap-3 py-1 text-[11px] text-slate-300 cursor-pointer select-none">
              <span>Enable 3D avatar lip-sync while speaking</span>
              <span className="relative inline-flex items-center shrink-0">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label="Enable 3D avatar lip-sync while speaking"
                  data-testid="maya-settings-lipsync-toggle"
                  checked={lipSyncEnabled}
                  onChange={(e) => updateModality({ lipSyncEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <span className="w-9 h-5 bg-slate-700 rounded-full peer peer-checked:bg-cyan-500 transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
              </span>
            </label>

            <div className={`flex items-center justify-between gap-2 pt-1 ${!lipSyncEnabled ? 'opacity-45 pointer-events-none' : ''}`}>
              <span className="text-[11px] text-slate-400">Lip-Sync Intensity</span>
              <div data-testid="maya-settings-lipsync-intensity" className="inline-flex items-center gap-1">
                {[
                  { id: 'subtle', label: 'Subtle' },
                  { id: 'balanced', label: 'Balanced' },
                  { id: 'expressive', label: 'Expressive' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!lipSyncEnabled}
                    onClick={() => handleChangeLipSyncIntensity(opt.id)}
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer transition ${
                      lipSyncIntensity === opt.id
                        ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100 font-bold'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <MayaSettingsStudioSections
              avatarUrl={avatarUrl}
              selectedPreset={getMayaAvatarPreset(avatarUrl)}
              effectiveConfig={effectiveConfig}
              bodyPose={bodyPose}
              onChangeBodyPose={(nextPose) => {
                setBodyPose(nextPose);
                setSavedRigPose(null);
                stageRigHandleRef.current?.clearManualPose?.();
                setStudioProfilesState(updateStudioPreferences({ defaultBodyPoseId: nextPose }));
              }}
              emotion={emotion}
              onChangeEmotion={setEmotion}
              expressionIntensity={expressionIntensity}
              onChangeExpressionIntensity={(val) => {
                setExpressionIntensity(val);
                setStudioProfilesState(updateStudioPreferences({ expressionIntensity: val }));
              }}
              voiceRate={voiceRate}
              onChangeVoiceRate={(val) => {
                setVoiceRate(val);
                setStudioProfilesState(updateStudioPreferences({ voiceRate: val }));
              }}
              voicePitch={voicePitch}
              onChangeVoicePitch={(val) => {
                setVoicePitch(val);
                setStudioProfilesState(updateStudioPreferences({ voicePitch: val }));
              }}
              introTemplate={getEffectiveIntroTemplate(avatarUrl, studioProfilesState)}
              onSaveIntroTemplate={(tpl) => {
                const next = saveCustomIntroTemplate(avatarUrl, tpl);
                setStudioProfilesState(next);
                const preset = getMayaAvatarPreset(avatarUrl);
                const rendered = buildDynamicIntroMessage({
                  avatarPreset: preset,
                  effectiveConfig,
                  customIntroTemplate: tpl,
                });
                setMessages((prev) =>
                  prev.some((m) => m.role === 'user')
                    ? prev
                    : [{ role: 'maya', text: rendered, actions: [] }]
                );
              }}
              autoSpeakIntro={Boolean(studioProfilesState.autoSpeakIntro)}
              onToggleAutoSpeakIntro={(nextVal) =>
                setStudioProfilesState(updateStudioPreferences({ autoSpeakIntro: nextVal }))
              }
              onTestSpeakText={(txt) => speakText(txt, true, { fastStart: true })}
              profilesState={studioProfilesState}
              onCaptureProfile={({ name, scope, introMessageTemplate }) => {
                const rigPoseSnapshot = stageRigHandleRef.current?.capturePoseSnapshot?.() || savedRigPose || null;
                const next = saveStudioProfile(
                  {
                    name,
                    scope,
                    avatarUrl,
                    bodyPoseId: bodyPose,
                    rigPoseSnapshot,
                    expressionId: emotion,
                    expressionIntensity,
                    introMessageTemplate,
                    autoSpeakIntro: Boolean(studioProfilesState.autoSpeakIntro),
                    voiceName,
                    voiceRate,
                    voicePitch,
                    responseStyle,
                    framing,
                    lightingPreset,
                    wardrobeSnapshot: avatarCustomization,
                  },
                  {
                    makeDefault: true,
                    avatarUrlForDefault: scope === 'avatar' ? avatarUrl : null,
                  }
                );
                setStudioProfilesState(next);
              }}
              onApplyProfile={(prof) => applyStudioProfileToRuntime(prof, avatarUrl)}
              onSetDefaultProfile={(id, targetAv) =>
                setStudioProfilesState(setDefaultStudioProfile(id, targetAv))
              }
              onDuplicateProfile={(id) =>
                setStudioProfilesState(duplicateStudioProfile(id))
              }
              onDeleteProfile={(id) =>
                setStudioProfilesState(deleteStudioProfile(id))
              }
              onExportProfiles={() => {
                const jsonStr = exportStudioProfilesJson(studioProfilesState);
                triggerBlobDownload(
                  new Blob([jsonStr], { type: 'application/json' }),
                  'maya-studio-scenes.json'
                );
              }}
              onImportProfiles={(rawJson) => {
                setStudioProfilesState(importStudioProfilesJson(rawJson));
              }}
              onResetPose={() => {
                setBodyPose('relaxed_natural');
                setSavedRigPose(null);
                stageRigHandleRef.current?.clearManualPose?.();
                setStudioProfilesState(updateStudioPreferences({ defaultBodyPoseId: 'relaxed_natural' }));
              }}
            />
          </div>
        ) : activePanel === 'memories' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 border-b border-white/10 bg-[#0b1328] text-white space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase text-indigo-300">
                Long-Term Memory ({memories.length})
              </span>
              <div className="flex items-center gap-2">
                {memories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMemories(clearMayaMemories())}
                    className="text-[10px] text-rose-300 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
                >
                  <Check className="w-3 h-3" /> Done
                </button>
              </div>
            </div>
            <div className="flex gap-1.5">
              <input
                value={newMemoryText}
                onChange={(e) => setNewMemoryText(e.target.value)}
                placeholder="Teach Maya a fact (e.g. I invest in multifamily real estate)"
                className="flex-1 min-w-0 bg-black/50 border border-white/15 rounded-lg px-2.5 py-1 text-[11px] text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newMemoryText.trim()) return;
                  setMemories(saveMayaMemory({ category: 'preference', content: newMemoryText }));
                  setNewMemoryText('');
                }}
                className="px-2.5 py-1 rounded-lg bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer shrink-0"
              >
                Save
              </button>
            </div>
            {memories.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                Maya automatically saves important context you share here across sessions.
              </p>
            ) : (
              <div className="space-y-1">
                {memories.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 bg-white/5 px-2.5 py-1 rounded-lg text-[11px]"
                  >
                    <span className="text-slate-200 truncate">{m.content}</span>
                    <button
                      type="button"
                      onClick={() => setMemories(deleteMayaMemory(m.id))}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activePanel === 'mi_amor' ? (
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            <Suspense fallback={<div className="p-4 text-xs text-rose-200">Loading Mi Amor…</div>}>
              <MiAmorPlaygroundWorkspace
                embedded={true}
                activeAvatarUrl={avatarUrl}
                stageInExternalPane={!isStagePausedForGpu && !layout.hideStageForTinyHeight}
                onStageStateChange={setMiAmorStageState}
                stageOverrides={miAmorStageOverrides}
                onClose={() => setActivePanel('none')}
              />
            </Suspense>
          </div>
        ) : activePanel === 'worlds' ? (
          <Suspense fallback={<div className="p-4 text-xs text-cyan-200">Loading Maya Worlds…</div>}>
            <MayaWorldsPanel
              worldsState={worldsState}
              onStateChange={setWorldsState}
              activeCallPersonId={activeWorldCall?.person?.id || null}
              onCallPerson={(world, person) => {
                setActiveWorldCall({ world, person });
                const updated = saveMayaWorldsState(recordWorldCall(worldsState, world.id, person.id));
                setWorldsState(updated);
                if (person.avatarUrl) {
                  setAvatarUrl(person.avatarUrl);
                  saveSelectedAvatar(person.avatarUrl);
                }
                if (person.voiceName) setVoiceName(person.voiceName);
                if (person.defaultExpression) setEmotion(person.defaultExpression);
                if (person.defaultPose) setGesture(person.defaultPose);
                setMessages((prev) => [
                  ...prev,
                  {
                    role: 'maya',
                    text: `**[On Call: ${person.name} — ${person.roleTitle}${person.companyName ? ` @ ${person.companyName}` : ''}]**\n${person.greeting}`,
                    actions: [],
                  },
                ]);
                setActivePanel('none');
                window.setTimeout(() => speakText(person.greeting, true, { fastStart: true }), 120);
              }}
              onStartRoundtable={({ world, people, prompt }) => {
                setActivePanel('none');
                setActiveWorldCall(null);
                sendMessage(prompt);
              }}
              onCastInAutopilot={(payload) => {
                stageWorldCastForAutopilot(payload);
                if (typeof window !== 'undefined') {
                  const qs = new URLSearchParams({
                    from: 'maya_world',
                    worldId: payload.worldId || '',
                    personId: payload.personId || '',
                  });
                  window.open(`/autopilot/studio?${qs.toString()}`, '_blank', 'noopener,noreferrer');
                }
              }}
              onPreviewVoice={(sampleText, person) => {
                speakText(sampleText, true, {
                  fastStart: true,
                  voiceStylePromptOverride: compileWorldPersonVoicePrompt(person),
                });
              }}
              isLightTheme={isLightTheme}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        ) : activePanel === 'flow' ? (
          <Suspense fallback={<div className="p-4 text-xs text-amber-200">Loading Maya Flow…</div>}>
            <MayaFlowPanel
              flowState={flowState}
              habitsState={habitsState}
              connectionsState={connectionsState}
              onStateChange={setFlowState}
              onSpeakBriefing={(script) => speakText(script, true)}
              onSendToChat={(txt) => {
                setMessages((prev) => [...prev, { role: 'maya', text: txt }]);
                setActivePanel('none');
              }}
              onApproveAndExecute={(item) =>
                executeConnectedAppAction({
                  appId: item.appId,
                  operation: item.operation,
                  approved: true,
                  params: { body: item.draftText },
                  state: connectionsState,
                })
              }
              onPreviewVoice={(sampleText, person) => {
                speakText(sampleText, true, {
                  fastStart: true,
                  voiceStylePromptOverride: compileWorldPersonVoicePrompt(person),
                });
              }}
              isLightTheme={isLightTheme}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        ) : activePanel === 'connections' ? (
          <Suspense fallback={<div className="p-4 text-xs text-emerald-200">Loading Connected Apps…</div>}>
            <MayaConnectionsPanel
              connectionsState={connectionsState}
              onStateChange={setConnectionsState}
              userId={passport?.email || passport?.id || 'local_default'}
              isLightTheme={isLightTheme}
              onSendToChat={(txt) => {
                setMessages((prev) => [...prev, { role: 'maya', text: txt }]);
                setActivePanel('none');
              }}
              onCreateHabitForApp={(spec) => {
                setPendingHabitDraft({
                  icon: spec.icon || '✨',
                  title: `${spec.shortName} Daily Pulse`,
                  prompt: spec.habitStarterPrompt || `Deliver a concise briefing from ${spec.name}.`,
                  actionType: spec.category === 'investing' || spec.category === 'banking' ? 'ecosystem_pulse' : 'digital_admin',
                  connectedAppIds: [spec.id],
                });
                setActivePanel('habits');
              }}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        ) : activePanel === 'habits' ? (
          <Suspense fallback={<div className="p-4 text-xs text-violet-200">Loading Maya Habits…</div>}>
            <MayaHabitsPanel
              habitsState={habitsState}
              onStateChange={setHabitsState}
              onRunHabitNow={(habit) => executeHabitNow(habit, { trigger: 'manual' })}
              runningHabitId={runningHabitId}
              connectedApps={habitEligibleApps}
              onOpenConnections={() => setActivePanel('connections')}
              initialDraft={pendingHabitDraft}
              onConsumeInitialDraft={() => setPendingHabitDraft(null)}
              userId={passport?.email || passport?.id || 'local_default'}
              onPreviewVoice={(sampleText, person) => {
                speakText(sampleText, true, {
                  fastStart: true,
                  voiceStylePromptOverride: compileWorldPersonVoicePrompt(person),
                });
              }}
              isLightTheme={isLightTheme}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        ) : activePanel === 'personality' ? (
          <Suspense fallback={null}>
            <MayaPersonalityPanel
              personalityState={personalityState}
              onStateChange={setPersonalityState}
              onAvatarShareProgress={handleAvatarSharePersonalityProgress}
              onAvatarAskNextQuestion={handleAvatarAskPersonalityQuestion}
              onClose={() => setActivePanel('none')}
            />
          </Suspense>
        ) : textFeedHidden ? (
          <div
            className={`flex-1 min-h-[120px] p-4 flex flex-col items-center justify-center text-center gap-2 ${
              isLightTheme ? 'bg-slate-100' : 'bg-black/20'
            }`}
          >
            <MessageSquareOff
              className={`w-5 h-5 ${isLightTheme ? 'text-indigo-700' : 'text-indigo-300/70'}`}
            />
            <div className={`text-xs font-semibold ${isLightTheme ? 'text-slate-900' : 'text-slate-200'}`}>
              Text transcript paused &amp; hidden
            </div>
            <p className={`text-[11px] max-w-xs ${isLightTheme ? 'text-slate-600' : 'text-slate-400'}`}>
              Focusing on voice &amp; avatar. {voicePaused ? 'Audio is also paused.' : 'Audio responses remain active.'}
            </p>
            <button
              type="button"
              onClick={() => updateModality({ textFeedHidden: false })}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold cursor-pointer ${
                isLightTheme
                  ? 'bg-indigo-100 hover:bg-indigo-200 border-indigo-400/60 text-indigo-900'
                  : 'bg-indigo-500/25 hover:bg-indigo-500/40 border-indigo-400/35 text-indigo-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Show Text Feed
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-[140px]">
            {activeWorldCall?.person && (
              <div
                data-testid="maya-active-world-call-bar"
                className="px-3 py-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 space-y-2 text-[11px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-emerald-200 truncate">
                      On Call: {activeWorldCall.person.name} · {activeWorldCall.person.roleTitle}
                    </div>
                    <div className="text-[10px] text-emerald-100/80 truncate">
                      {activeWorldCall.world?.name}{activeWorldCall.person.companyName ? ` • ${activeWorldCall.person.companyName}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="maya-live-tune-toggle-btn"
                      onClick={() => setShowLiveTuneBar((v) => !v)}
                      className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                        showLiveTuneBar
                          ? 'bg-violet-500 text-white border-violet-300'
                          : 'bg-violet-500/25 border-violet-400/45 text-violet-100'
                      }`}
                    >
                      ✨ Tune
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const payload = buildAutopilotCastPayloadFromWorldPerson(
                          activeWorldCall.person,
                          activeWorldCall.world
                        );
                        stageWorldCastForAutopilot(payload);
                        if (typeof window !== 'undefined') {
                          window.open(`/autopilot/studio?from=maya_world&worldId=${encodeURIComponent(payload.worldId || '')}&personId=${encodeURIComponent(payload.personId || '')}`, '_blank', 'noopener,noreferrer');
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-cyan-500/25 border border-cyan-400/45 text-cyan-100 text-[10px] font-bold cursor-pointer"
                    >
                      Cast in Autopilot
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePanel('worlds')}
                      className="px-2 py-1 rounded-lg bg-white/10 text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Worlds
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveWorldCall(null);
                        setShowLiveTuneBar(false);
                        setLiveTuneDiff(null);
                      }}
                      className="px-2 py-1 rounded-lg bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[10px] font-bold cursor-pointer"
                    >
                      End Call
                    </button>
                  </div>
                </div>
                {showLiveTuneBar && (
                  <div data-testid="maya-live-tune-bar" className="pt-2 border-t border-emerald-400/25 space-y-1.5">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const txt = liveTuneInput.trim();
                        if (!txt || liveTuneBusy) return;
                        setLiveTuneBusy(true);
                        try {
                          const res = await architectPersonalityWithAI({
                            mode: 'refine',
                            description: txt,
                            existingPerson: activeWorldCall.person,
                          });
                          if (res?.person) {
                            const updatedState = saveMayaWorldsState(
                              updatePersonInWorld(worldsState, activeWorldCall.world.id, activeWorldCall.person.id, res.person)
                            );
                            setWorldsState(updatedState);
                            setActiveWorldCall({ ...activeWorldCall, person: res.person });
                            if (res.person.defaultExpression) setEmotion(res.person.defaultExpression);
                            if (res.person.defaultPose) setGesture(res.person.defaultPose);
                            setLiveTuneDiff(res.diffSummary || ['Updated personality']);
                            setLiveTuneInput('');
                          }
                        } finally {
                          setLiveTuneBusy(false);
                        }
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        data-testid="maya-live-tune-input"
                        value={liveTuneInput}
                        onChange={(e) => setLiveTuneInput(e.target.value)}
                        placeholder="Describe a live tweak (e.g. warmer, simpler analogies, more direct)..."
                        className="flex-1 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-violet-400/40 text-[11px] text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={liveTuneBusy || !liveTuneInput.trim()}
                        className="px-2.5 py-1 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white text-[10px] font-extrabold cursor-pointer"
                      >
                        {liveTuneBusy ? '…' : 'Apply'}
                      </button>
                    </form>
                    <div className="flex flex-wrap gap-1">
                      {QUICK_PERSONALITY_TWEAK_CHIPS.slice(0, 6).map((chip) => (
                        <button
                          key={chip.id}
                          type="button"
                          disabled={liveTuneBusy}
                          onClick={async () => {
                            setLiveTuneBusy(true);
                            try {
                              const res = await architectPersonalityWithAI({
                                mode: 'refine',
                                description: chip.prompt,
                                existingPerson: activeWorldCall.person,
                              });
                              if (res?.person) {
                                const updatedState = saveMayaWorldsState(
                                  updatePersonInWorld(worldsState, activeWorldCall.world.id, activeWorldCall.person.id, res.person)
                                );
                                setWorldsState(updatedState);
                                setActiveWorldCall({ ...activeWorldCall, person: res.person });
                                setLiveTuneDiff(res.diffSummary || ['Updated']);
                              }
                            } finally {
                              setLiveTuneBusy(false);
                            }
                          }}
                          className="px-1.5 py-0.5 rounded-full bg-white/10 hover:bg-violet-500/30 text-[9px] text-violet-100 cursor-pointer"
                        >
                          + {chip.label}
                        </button>
                      ))}
                    </div>
                    {liveTuneDiff && (
                      <div className="text-[10px] text-emerald-200 font-semibold">
                        ✓ Updated live: {liveTuneDiff.slice(0, 3).join(' • ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {textPaused && (
              <div
                className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-[11px] ${
                  isLightTheme
                    ? 'bg-rose-100 border-rose-300 text-rose-900'
                    : 'bg-rose-500/15 border-rose-400/35'
                }`}
              >
                <div className="min-w-0">
                  <div className={`font-semibold ${isLightTheme ? 'text-rose-900' : 'text-rose-200'}`}>
                    Text AI Paused — 0 AI credits used
                  </div>
                  <div className={`text-[10px] ${isLightTheme ? 'text-rose-800' : 'text-rose-200/80'}`}>
                    {queuedMessages.length > 0
                      ? `${queuedMessages.length} draft(s) queued locally`
                      : 'New messages queue locally without LLM compute'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={queuedMessages.length > 0 ? handleResumeAndFlushQueue : handleToggleTextPaused}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px] shrink-0 cursor-pointer"
                >
                  {queuedMessages.length > 0 ? `Resume & Send (${queuedMessages.length})` : 'Unpause Text'}
                </button>
              </div>
            )}

            {(() => {
              const curAv = getMayaAvatarPreset(avatarUrl);
              const curId = parseAvatarIdentity(curAv);
              return (
                <MayaDailyBriefingBanner
                  isOpen={isOpen}
                  isExternalClient={isExternalClient}
                  isLightTheme={isLightTheme}
                  language={language}
                  accentColor={theme?.accentHex || '#22D3EE'}
                  activeAvatarName={curId.fullName}
                  activeAvatarRole={curId.roleTitle}
                  onPlayBriefing={handlePlayDailyBriefing}
                  onOpenApp={(briefing) => {
                    if (briefing?.brandId) {
                      handleExplainApp(briefing.brandId);
                    }
                  }}
                />
              );
            })()}

            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  style={
                    m.role === 'user'
                      ? { backgroundColor: theme.userBubble, color: getContrastText(theme.userBubble) }
                      : isLightTheme
                      ? { backgroundColor: 'rgba(15, 23, 42, 0.06)', borderColor: 'rgba(15, 23, 42, 0.12)', color: '#0f172a' }
                      : undefined
                  }
                  className={`max-w-[92%] px-3 py-2 rounded-xl leading-relaxed ${chatTextSizeClass} ${
                    m.role === 'user'
                      ? 'font-semibold shadow-sm'
                      : isLightTheme
                      ? 'border'
                      : 'bg-white/[0.06] border border-white/10 text-slate-200'
                  }`}
                >
                  <MayaRichMessageContent
                    text={m.text}
                    attachments={m.attachments}
                    imageDataUri={m.imageDataUri}
                    isLightTheme={isLightTheme}
                    onClipVisual={() => {
                      const pair = idx > 0 && messages[idx - 1]?.role === 'user' ? [idx - 1, idx] : [idx];
                      setStudioInitialIndices(pair);
                      setStudioInitialTab('video_studio');
                      setActivePanel('studio');
                    }}
                  />
                </div>
                {m.role !== 'user' && m.text && (
                  <div className="flex items-center gap-2 mt-1 pl-1 flex-wrap">
                    {features.voice && (
                    <button
                      type="button"
                      onClick={() => speakText(m.text, true)}
                      title="Speak this reply now with Gemini Voice"
                      style={{ color: isLightTheme ? theme.primary : theme.accent }}
                      className="inline-flex items-center gap-1 text-[10px] hover:opacity-80 cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5" /> Speak
                    </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(idx, m.text)}
                      title="Copy text"
                      className={`inline-flex items-center gap-1 text-[10px] cursor-pointer ${
                        isLightTheme ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {copiedMsgIdx === idx ? <Check className="w-2.5 h-2.5 text-emerald-500" /> : <Copy className="w-2.5 h-2.5" />}
                      {copiedMsgIdx === idx ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      data-testid={`maya-turn-video-btn-${idx}`}
                      onClick={() => {
                        const pair = idx > 0 && messages[idx - 1]?.role === 'user' ? [idx - 1, idx] : [idx];
                        setStudioInitialIndices(pair);
                        setStudioInitialTab('video_studio');
                        setActivePanel('studio');
                      }}
                      title="Auto-edit this turn & visuals into a social video"
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer ${
                        isLightTheme ? 'text-indigo-700 hover:text-indigo-900' : 'text-cyan-300 hover:text-cyan-100'
                      }`}
                    >
                      <Film className="w-2.5 h-2.5" /> Video
                    </button>
                  </div>
                )}
                {idx === 0 && hostContext && (hostContext.route || hostContext.entitySummary) && (
                  <div
                    data-testid="maya-host-context-pill"
                    className="mt-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-400/30 text-[10px] font-mono text-cyan-200 flex items-center gap-1.5"
                  >
                    <Compass className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      Context: {hostContext.route || hostContext.entityType}
                      {hostContext.entitySummary ? ` — ${hostContext.entitySummary}` : ''}
                    </span>
                  </div>
                )}
                {idx === 0 && Array.isArray(effectiveConfig.quickPrompts) && effectiveConfig.quickPrompts.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 w-full" data-testid="maya-app-quick-prompts">
                    {effectiveConfig.quickPrompts.map((qp) => (
                      <button
                        key={qp}
                        type="button"
                        onClick={() => sendMessage(qp)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium text-left cursor-pointer transition ${
                          isLightTheme
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-900 hover:bg-indigo-100'
                            : 'bg-white/[0.05] border-white/15 text-cyan-100 hover:bg-white/[0.12]'
                        }`}
                      >
                        ✨ {qp}
                      </button>
                    ))}
                  </div>
                )}
                {idx === 0 && !isExternalClient && features.ecosystemOrchestrator && (
                  <div
                    className={`mt-2 p-2.5 rounded-xl border space-y-1.5 w-full ${
                      isLightTheme
                        ? 'bg-slate-900/[0.04] border-slate-900/12'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <div>
                      <div
                        style={{ color: isLightTheme ? theme.primary : theme.accent }}
                        className="text-[10px] font-mono font-bold uppercase tracking-wider"
                      >
                        Explore sentAIent&apos;s technology
                      </div>
                      <div className={`text-[10px] ${isLightTheme ? 'text-slate-600' : 'text-slate-400'}`}>
                        Tap any app for Maya&apos;s quick overview of features &amp; benefits:
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(showAllExploreApps
                        ? Object.values(APP_FEATURE_BRIEFINGS)
                        : FEATURED_EXPLORE_APP_IDS.map((id) => APP_FEATURE_BRIEFINGS[id]).filter(Boolean)
                      ).map((appItem) => (
                        <button
                          key={appItem.id}
                          type="button"
                          onClick={() => handleExplainApp(appItem.id)}
                          style={{
                            backgroundColor: hexToRgba(theme.accent, isLightTheme ? 0.14 : 0.16),
                            borderColor: hexToRgba(theme.accent, 0.38),
                            color: isLightTheme ? '#0f172a' : theme.accent,
                          }}
                          className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:brightness-110"
                        >
                          <Sparkles className="w-3 h-3" /> {appItem.shortLabel}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setShowAllExploreApps((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono cursor-pointer transition ${
                          isLightTheme
                            ? 'bg-slate-900/5 border-slate-900/15 text-slate-700 hover:bg-slate-900/10'
                            : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {showAllExploreApps ? 'Show Fewer' : '+ All 14 Apps'}
                      </button>
                      <a
                        href="/pricing#stack-builder"
                        style={{
                          backgroundColor: hexToRgba(theme.primary, isLightTheme ? 0.14 : 0.25),
                          borderColor: hexToRgba(theme.primary, 0.4),
                          color: isLightTheme ? theme.primary : '#e2e8f0',
                        }}
                        className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 hover:brightness-110"
                      >
                        Recommend a Stack <ArrowRight className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}
                {m.orchestration && m.orchestration.authorized && Array.isArray(m.orchestration.steps) && (
                  <div className="mt-1.5 p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 w-full space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase text-cyan-300 font-bold">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        Multi-App Execution Receipt ({m.orchestration.appsUsed?.join(' -> ')})
                      </span>
                      <span>{m.orchestration.source}</span>
                    </div>
                    <div className="space-y-1">
                      {m.orchestration.steps.map((step) => (
                        <div
                          key={`${step.stepNumber}-${step.appId}`}
                          className="text-[11px] bg-black/30 border border-white/10 rounded-lg px-2 py-1.5 flex items-start justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-white">
                              {step.stepNumber}. {step.appName} — {step.action}
                            </div>
                            <div className="text-slate-300 text-[10px]">{step.summary}</div>
                          </div>
                          {step.appUrl && (
                            <a
                              href={step.appUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-cyan-300 hover:underline shrink-0 inline-flex items-center gap-0.5"
                            >
                              Open <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {m.integrationReceipt && (
                  <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 w-full space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase">
                      <span className="font-bold text-emerald-300">
                        {m.integrationReceipt.connectorId} • {m.integrationReceipt.operation}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                        {m.integrationReceipt.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {m.integrationReceipt.data && (
                      <pre className="text-[10px] bg-black/35 border border-white/10 rounded-lg p-2 text-slate-200 overflow-x-auto max-h-28">
                        {JSON.stringify(m.integrationReceipt.data, null, 2)}
                      </pre>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {m.integrationReceipt.status === 'approval_required' && (
                        <button
                          type="button"
                          onClick={() =>
                            executeAction({
                              type: 'admin_integration',
                              connectorId: m.integrationReceipt.connectorId,
                              operation: m.integrationReceipt.operation,
                              params: m.integrationReceipt.originalParams || m.integrationReceipt.preview || {},
                              approved: true,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                        >
                          Approve &amp; Execute Now
                        </button>
                      )}
                      {m.integrationReceipt.artifacts?.icsContent && (
                        <button
                          type="button"
                          onClick={() => {
                            const blob = new Blob([m.integrationReceipt.artifacts.icsContent], { type: 'text/calendar;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'maya-invite.ics';
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold cursor-pointer"
                        >
                          Download .ICS Invite
                        </button>
                      )}
                      {m.integrationReceipt.artifacts?.googleCalendarUrl && (
                        <a
                          href={m.integrationReceipt.artifacts.googleCalendarUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          Add to Google Calendar <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                      {m.integrationReceipt.artifacts?.mailtoUrl && (
                        <a
                          href={m.integrationReceipt.artifacts.mailtoUrl}
                          className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          Open in Mail App <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                      {m.integrationReceipt.artifacts?.liquidUrl && (
                        <a
                          href={m.integrationReceipt.artifacts.liquidUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          Open in Liquid <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-1.5 space-y-1">
                    {m.actions.some((a) => ['fly', 'hub', 'tour', 'sandbox', 'open_app', 'explain_app'].includes(a.type)) && (
                      <div
                        className={`text-[10px] font-mono uppercase tracking-wider ${
                          isLightTheme ? 'text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        Explore sentAIent&apos;s technology
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {m.actions.map((act, aIdx) =>
                        act.type === 'link' ? (
                          <a
                            key={aIdx}
                            href={act.href}
                            style={{
                              backgroundColor: hexToRgba(theme.primary, isLightTheme ? 0.14 : 0.25),
                              borderColor: hexToRgba(theme.primary, 0.4),
                              color: isLightTheme ? theme.primary : '#e2e8f0',
                            }}
                            className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 hover:brightness-110"
                          >
                            {act.label}
                            {act.autoExecute && (
                              <span
                                className={`ml-1 px-1.5 py-0.2 rounded text-[9px] font-mono uppercase ${
                                  isLightTheme
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-400/50'
                                    : 'bg-emerald-400/20 text-emerald-300'
                                }`}
                              >
                                Executing…
                              </span>
                            )}
                            <ArrowRight className="w-3 h-3" />
                          </a>
                        ) : (
                          <button
                            key={aIdx}
                            onClick={() => executeAction(act)}
                            style={{
                              backgroundColor: hexToRgba(theme.accent, isLightTheme ? 0.14 : 0.18),
                              borderColor: hexToRgba(theme.accent, 0.4),
                              color: isLightTheme ? '#0f172a' : theme.accent,
                            }}
                            className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:brightness-110"
                          >
                            <Compass className="w-3 h-3" /> {act.label}
                            {act.autoExecute && (
                              <span
                                className={`ml-1 px-1.5 py-0.2 rounded text-[9px] font-mono uppercase ${
                                  isLightTheme
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-400/50'
                                    : 'bg-emerald-400/20 text-emerald-300'
                                }`}
                              >
                                Executing…
                              </span>
                            )}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {isThinking && (
              <div className="flex items-start">
                <div
                  className={`px-3 py-2 rounded-xl border text-xs font-mono flex items-center gap-2 ${
                    isLightTheme
                      ? 'bg-slate-100 border-slate-300 text-indigo-800'
                      : 'bg-white/[0.06] border-white/10 text-cyan-300'
                  }`}
                >
                  <span className="animate-pulse">Maya is responding…</span>
                  <button
                    type="button"
                    onClick={handleAbortActiveTurn}
                    title="Stop Text Generation Now"
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] cursor-pointer ${
                      isLightTheme
                        ? 'bg-rose-100 hover:bg-rose-200 border-rose-400/60 text-rose-900'
                        : 'bg-rose-500/25 hover:bg-rose-500/40 border-rose-400/40 text-rose-200'
                    }`}
                  >
                    <Square className="w-2.5 h-2.5" /> Stop
                  </button>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Pending Attachments Preview */}
        {activePanel !== 'mi_amor' && attachments.length > 0 && (
          <div
            className={`px-3 py-1.5 border-t flex flex-wrap gap-1.5 ${
              isLightTheme ? 'border-slate-200 bg-slate-100' : 'border-white/10 bg-black/40'
            }`}
          >
            {attachments.map((att, i) => (
              <span
                key={i}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] ${
                  isLightTheme
                    ? 'bg-indigo-100 border-indigo-300 text-indigo-900'
                    : 'bg-indigo-500/20 border-indigo-400/30 text-indigo-200'
                }`}
              >
                {att.name}
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                  className={`cursor-pointer ${isLightTheme ? 'hover:text-slate-950' : 'hover:text-white'}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

            {/* Multimodal Composer Bar */}
            {activePanel !== 'mi_amor' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className={`shrink-0 border-t flex items-center ${
                isLightTheme
                  ? 'border-slate-200 bg-white/95 shadow-[0_-2px_10px_rgba(15,23,42,0.06)]'
                  : 'border-white/10 bg-black/35'
              } ${layout.compactComposer ? 'p-2 gap-1' : 'p-2.5 gap-1.5'}`}
            >
              {features.attachments && (
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,application/pdf,text/*,.json,.md,.csv"
                onChange={handleFileAttach}
                className="hidden"
              />
              )}

              {features.voice && (
              <>
              <button
                type="button"
                onClick={toggleDuplexCall}
                title={duplexActive ? 'End Hands-Free Voice Call' : 'Start Interruptible Voice Call'}
                className={`${layout.compactComposer ? 'p-1.5' : 'p-2'} rounded-xl cursor-pointer transition shrink-0 ${
                  duplexActive
                    ? isLightTheme
                      ? 'bg-emerald-600 text-white animate-pulse'
                      : 'bg-emerald-500 text-slate-950 animate-pulse'
                    : isLightTheme
                    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-emerald-700'
                    : 'bg-white/10 hover:bg-white/20 text-emerald-300'
                }`}
              >
                {duplexActive ? <PhoneOff className="w-4 h-4" /> : <PhoneCall className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={toggleSingleMic}
                title={isListening ? 'Stop Listening' : 'Voice Command (Push-to-Talk)'}
                className={`${layout.compactComposer ? 'p-1.5' : 'p-2'} rounded-xl cursor-pointer transition shrink-0 ${
                  isListening && !duplexActive
                    ? isLightTheme
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-rose-500 text-white animate-pulse'
                    : isLightTheme
                    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-indigo-700'
                    : 'bg-white/10 hover:bg-white/20 text-indigo-300'
                }`}
              >
                {isListening && !duplexActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              </>
              )}

              {features.vision && (
              <button
                type="button"
                onClick={toggleVision}
                title={visionActive ? 'Turn Off Camera Vision' : 'Share Live Camera with Gemini'}
                className={`${layout.compactComposer ? 'p-1.5' : 'p-2'} rounded-xl cursor-pointer transition shrink-0 ${
                  visionActive
                    ? isLightTheme
                      ? 'bg-sky-600 text-white'
                      : 'bg-cyan-500 text-slate-950'
                    : isLightTheme
                    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-sky-700'
                    : 'bg-white/10 hover:bg-white/20 text-cyan-300'
                }`}
              >
                {visionActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              </button>
              )}

              {features.attachments && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach Image, PDF, or Text"
                className={`${layout.compactComposer ? 'p-1.5' : 'p-2'} rounded-xl cursor-pointer shrink-0 ${
                  isLightTheme
                    ? 'bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-slate-700'
                    : 'bg-white/10 hover:bg-white/20 text-slate-300'
                }`}
              >
                <Paperclip className="w-4 h-4" />
              </button>
              )}

              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  textPaused
                    ? 'Text paused — type to queue draft (0 AI compute)…'
                    : voicePaused
                    ? 'Text-only mode (voice paused, 0 TTS credits)…'
                    : duplexActive
                    ? 'Hands-free call active…'
                    : 'Ask Maya anything…'
                }
                className={`flex-1 min-w-0 border rounded-xl px-2.5 sm:px-3 py-2 text-xs outline-none ${
                  isLightTheme
                    ? 'bg-slate-100 border-slate-300 text-slate-900 placeholder-slate-500 focus:bg-white focus:border-indigo-500'
                    : 'bg-white/5 border-white/10 text-white placeholder-slate-400'
                }`}
              />

              <button
                type="submit"
                disabled={isThinking}
                title={textPaused ? 'Queue draft while text AI is paused' : 'Send message to Maya'}
                style={
                  !textPaused
                    ? { backgroundColor: theme.primary, color: getContrastText(theme.primary) }
                    : undefined
                }
                className={`${layout.compactComposer ? 'p-1.5' : 'p-2'} rounded-xl disabled:opacity-50 cursor-pointer hover:brightness-110 shrink-0 ${
                  textPaused ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : ''
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            )}
          </div>
        </div>
      </div>

      {features.clipRecorder && showClipStudioModal && (
        <Suspense fallback={null}>
          <MayaClipStudioModal
            isOpen={showClipStudioModal}
            onClose={() => setShowClipStudioModal(false)}
            canUseClipStudio={hasClipAccess}
            userTier={passport?.tier || 'Explorer'}
            onOpenPassport={() => {
              setShowClipStudioModal(false);
              onOpenPassport?.();
            }}
            project={clipProject}
            onChangeProject={updateClipProject}
            rawVideoUrl={clipRawVideoUrl}
            rawVideoBlob={clipRawVideoBlob}
            isRecordingLive={isRecordingClip}
            recordingElapsedSec={recordingElapsedSec}
            onStartLiveRecord={() => handleToggleRecordClip({ action: 'start', preserveChoreography: true, origin: 'clip-studio' })}
            onStopLiveRecord={() => handleToggleRecordClip({ action: 'stop', origin: 'clip-studio' })}
            onSpeakScriptAndRecord={handleSpeakScriptAndRecord}
            onTriggerExpression={(exprId) => {
              setEmotion(exprId);
              window.setTimeout(() => setEmotion('neutral'), 2200);
            }}
            onTriggerMovement={(movId) => {
              setGesture(movId);
              window.setTimeout(() => setGesture('idle'), 2400);
            }}
            defaultScript={
              [...messages].reverse().find((m) => m.role === 'maya')?.text ||
              "Hey, quick one for you — just wanted to hop on here real fast and share what I've been up to. Let me know what you think!"
            }
          />
        </Suspense>
      )}
      {showSportsNetworkDrawer && (
        <Suspense fallback={null}>
          <MayaSportsNetworkDrawer
            isOpen={showSportsNetworkDrawer}
            onClose={() => setShowSportsNetworkDrawer(false)}
          />
        </Suspense>
      )}
      <WidgetTintOverlay
        effectiveTint={effectiveWindowTint}
        roundedClass={isFullExpanded ? '' : 'rounded-2xl'}
        testId="maya-window-tint-overlay"
      />
    </div>
  );

  return !embedded && typeof document !== 'undefined'
    ? createPortal(conciergeNode, document.body)
    : conciergeNode;
}
