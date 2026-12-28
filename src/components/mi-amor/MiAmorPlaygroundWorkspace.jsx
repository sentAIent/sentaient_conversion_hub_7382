import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Heart,
  Sparkles,
  Gift,
  ShoppingBag,
  Users,
  Camera,
  ShieldCheck,
  Settings,
  X,
  ExternalLink,
  Copy,
  Check,
  Calendar,
  Send,
  Plus,
  Trash2,
  Coins,
  DollarSign,
  Ban,
  Flag,
  Play,
  RotateCcw,
} from 'lucide-react';
import MiAmorGiftVfxOverlay from './MiAmorGiftVfxOverlay';
import MiAmorSplitStage from './MiAmorSplitStage';
import {
  DEFAULT_MI_AMOR_BACKDROP_ID,
  loadSavedBackdropId,
  resolveRoomCodeFromState,
  saveBackdropId,
  syncMiAmorRoom,
} from '../../services/miAmorSync';
import {
  MI_AMOR_CASH_PACKS,
  MI_AMOR_CURRENCY,
  MI_AMOR_GIFT_VFX_TYPES,
} from '../../services/miAmorCatalog';
import {
  adminDeleteCatalogItem,
  adminUpsertCatalogItem,
  claimDailyGoldReward,
  creditVirtualCashPack,
  exchangeCashForGold,
  getMiAmorCatalog,
  grantEngagementGold,
  isItemOwned,
  loadMiAmorState,
  purchaseCatalogItem,
  saveCustomAvatarToSlot,
  sendGiftFromInventory,
} from '../../services/miAmorStore';
import {
  COUPLE_QUIZ_BANK,
  LOVE_LANGUAGES,
  LOVE_NOTE_CLIP_SCRIPTS,
  addCoupleMilestone,
  analyzePhotosForAvatarLikeness,
  answerCoupleQuiz,
  blockProfile,
  buildIcebreakerMeetupUrl,
  getDiscoveryFeed,
  likeProfile,
  loadRelationshipsState,
  pairPartner,
  passProfile,
  reportProfile,
  saveRelationshipsState,
  sendSharedRoomMessage,
  submitCoupleCheckIn,
  verifyAge18Plus,
} from '../../services/miAmorRelationships';
import {
  MI_AMOR_EXPRESSIONS,
  MI_AMOR_GESTURES,
} from '../../services/mayaAvatarControls';

const MayaAvatarStage = lazy(() => import('../ecosystem/MayaAvatarStage'));

const TABS = [
  { id: 'playground', label: 'Playground', icon: Heart },
  { id: 'singles', label: 'Singles Spark', icon: Sparkles },
  { id: 'couples', label: 'Couples', icon: Users },
  { id: 'store', label: 'Store & Wallet', icon: ShoppingBag },
  { id: 'photo_avatar', label: 'Photo Avatar', icon: Camera },
  { id: 'admin', label: 'Admin', icon: Settings },
];

const MI_AMOR_THEME = {
  primary: '#f43f5e',
  accent: '#fbbf24',
  stageTop: '#2b0d1b',
  stageBottom: '#12050c',
};

function formatDaysUntil(dateStr) {
  const target = new Date(`${dateStr}T00:00:00Z`).getTime();
  const now = new Date().setUTCHours(0, 0, 0, 0);
  if (!Number.isFinite(target)) return '';
  const diff = Math.round((target - now) / 86400000);
  if (diff === 0) return 'Today!';
  if (diff > 0) return `In ${diff} day${diff === 1 ? '' : 's'}`;
  return `${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} ago`;
}

export default function MiAmorPlaygroundWorkspace({
  embedded = false,
  onClose = null,
  activeAvatarUrl = '/avatars/everyday/everyday-barista.glb',
  initialInviteCode = '',
  onSpeakScript = null,
  stageInExternalPane = false,
  onStageStateChange = null,
  stageOverrides = null,
}) {
  const [storeState, setStoreState] = useState(() => loadMiAmorState());
  const [relState, setRelState] = useState(() => loadRelationshipsState());
  const [activeTab, setActiveTab] = useState('playground');
  const [toast, setToast] = useState(null);

  // Playground state
  const [dualView, setDualView] = useState(true);
  const [activeExpression, setActiveExpression] = useState('blushing');
  const [activeGesture, setActiveGesture] = useState('relaxed_natural');
  const [activeBurst, setActiveBurst] = useState(null);
  const [roomMessageDraft, setRoomMessageDraft] = useState('');
  const [roomPartnerAvatar, setRoomPartnerAvatar] = useState(
    () => relState.couples.partner?.avatarId || activeAvatarUrl
  );
  const [roomPartnerName, setRoomPartnerName] = useState(
    () => relState.couples.partner?.displayName || 'Alex'
  );
  const [stage3dEnabled, setStage3dEnabled] = useState(true);
  const [backdropId, setBackdropId] = useState(() => loadSavedBackdropId());
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'syncing' | 'synced'
  const [giftNoteDraft, setGiftNoteDraft] = useState('');

  // Singles state
  const [reportingProfile, setReportingProfile] = useState(null);
  const [reportReason, setReportReason] = useState('inappropriate_behavior');
  const [reportDetails, setReportDetails] = useState('');

  // Couples state
  const [inviteInput, setInviteInput] = useState(initialInviteCode);
  const [partnerNameInput, setPartnerNameInput] = useState(relState.couples.partner?.displayName || '');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [checkInMood, setCheckInMood] = useState('Feeling close');
  const [checkInNote, setCheckInNote] = useState('');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDate, setMilestoneDate] = useState('');
  const [milestoneEmoji, setMilestoneEmoji] = useState('🥂');

  // Store state
  const [storeCategory, setStoreCategory] = useState('all');
  const [storeFilter, setStoreFilter] = useState('all');
  const [storeCurrency, setStoreCurrency] = useState('all');
  const [exchangeCashInput, setExchangeCashInput] = useState('1');

  // Photo Avatar state
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoAvatarName, setPhotoAvatarName] = useState('My Custom Look');
  const [analyzingPhotos, setAnalyzingPhotos] = useState(false);
  const [analyzedPreview, setAnalyzedPreview] = useState(null);

  // Admin state
  const [adminDraft, setAdminDraft] = useState({
    id: '',
    kind: 'gift',
    name: '',
    emoji: '💝',
    goldPrice: '100',
    cashPrice: '0',
    availability: 'free',
    vfx: 'hearts',
    description: '',
    mediaUrl: '',
  });

  const catalog = useMemo(() => getMiAmorCatalog(storeState), [storeState]);
  const discoveryFeed = useMemo(() => getDiscoveryFeed(relState), [relState]);
  const topDiscovery = discoveryFeed[0] || null;

  useEffect(() => {
    if (initialInviteCode) {
      setInviteInput(initialInviteCode);
      setActiveTab('couples');
    }
  }, [initialInviteCode]);

  const handleChangeBackdrop = (nextBackdropId) => {
    const saved = saveBackdropId(nextBackdropId || DEFAULT_MI_AMOR_BACKDROP_ID);
    setBackdropId(saved);
  };

  const handleChangeUserAvatar = (nextAvatarId) => {
    if (!nextAvatarId) return;
    const nextRel = {
      ...relState,
      userProfile: {
        ...relState.userProfile,
        avatarId: nextAvatarId,
      },
    };
    setRelState(saveRelationshipsState(nextRel));
  };

  const handleChangePartnerAvatar = (nextAvatarId) => {
    if (!nextAvatarId) return;
    setRoomPartnerAvatar(nextAvatarId);
    if (relState.couples?.partner) {
      const nextRel = {
        ...relState,
        couples: {
          ...relState.couples,
          partner: {
            ...relState.couples.partner,
            avatarId: nextAvatarId,
          },
        },
      };
      setRelState(saveRelationshipsState(nextRel));
    }
  };

  const handleSyncRoom = async (silent = false) => {
    setSyncStatus('syncing');
    const roomCode = resolveRoomCodeFromState(relState);
    const res = await syncMiAmorRoom({
      roomCode,
      snapshot: {
        userName: relState.userProfile.displayName || 'You',
        userAvatarId: relState.userProfile.avatarId || activeAvatarUrl,
        partnerName: roomPartnerName || 'Alex',
        partnerAvatarId: roomPartnerAvatar || activeAvatarUrl,
        backdropId,
        dualView,
        sharedMessages: relState.couples.sharedMessages || [],
        keepsakes: [
          ...(storeState.keepsakes?.sentGifts || []),
          ...(storeState.keepsakes?.receivedGifts || []),
        ],
        checkIns: relState.couples.checkIns || [],
        updatedAt: new Date().toISOString(),
      },
    });
    if (res.ok && res.room) {
      setSyncStatus('synced');
      if (res.room.backdropId) setBackdropId(saveBackdropId(res.room.backdropId));
      if (Array.isArray(res.room.sharedMessages) && res.room.sharedMessages.length > 0) {
        const mergedRel = {
          ...relState,
          couples: {
            ...relState.couples,
            sharedMessages: res.room.sharedMessages,
          },
        };
        setRelState(saveRelationshipsState(mergedRel));
      }
      if (!silent) {
        showToast(`Room synced (${res.storage === 'supabase' ? 'Cloud' : 'Relay'}) · ${roomCode}`, 'emerald');
      }
    } else {
      setSyncStatus('local');
      if (!silent) {
        showToast('Saved locally — cloud room sync activates automatically when connected.', 'amber');
      }
    }
  };

  useEffect(() => {
    if (typeof stageOverrides?.dualView === 'boolean') {
      setDualView(stageOverrides.dualView);
    }
  }, [stageOverrides?.dualView]);

  useEffect(() => {
    if (typeof stageOverrides?.stage3dEnabled === 'boolean') {
      setStage3dEnabled(stageOverrides.stage3dEnabled);
    }
  }, [stageOverrides?.stage3dEnabled]);

  useEffect(() => {
    if (typeof stageOverrides?.backdropId === 'string' && stageOverrides.backdropId) {
      setBackdropId(saveBackdropId(stageOverrides.backdropId));
    }
  }, [stageOverrides?.backdropId]);

  useEffect(() => {
    if (typeof stageOverrides?.userAvatarUrl === 'string' && stageOverrides.userAvatarUrl) {
      handleChangeUserAvatar(stageOverrides.userAvatarUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageOverrides?.userAvatarUrl]);

  useEffect(() => {
    if (typeof stageOverrides?.partnerAvatarUrl === 'string' && stageOverrides.partnerAvatarUrl) {
      handleChangePartnerAvatar(stageOverrides.partnerAvatarUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageOverrides?.partnerAvatarUrl]);

  useEffect(() => {
    if (typeof onStageStateChange !== 'function') return;
    onStageStateChange({
      ageVerified: Boolean(relState.ageVerified18Plus),
      userAvatarUrl: relState.userProfile.avatarId || activeAvatarUrl,
      userName: relState.userProfile.displayName || 'You',
      partnerAvatarUrl: roomPartnerAvatar || activeAvatarUrl,
      partnerName: roomPartnerName || 'Alex',
      activeExpression,
      activeGesture,
      dualView,
      stage3dEnabled,
      backdropId,
      activeBurst,
    });
  }, [
    onStageStateChange,
    relState.ageVerified18Plus,
    relState.userProfile.avatarId,
    relState.userProfile.displayName,
    activeAvatarUrl,
    roomPartnerAvatar,
    roomPartnerName,
    activeExpression,
    activeGesture,
    dualView,
    stage3dEnabled,
    backdropId,
    activeBurst,
  ]);

  const useStandaloneSplitShell = !embedded && !stageInExternalPane;
  const stageMovedToSide = stageInExternalPane || useStandaloneSplitShell;

  const showToast = (msg, tone = 'rose') => {
    setToast({ msg, tone, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2700 ? null : prev));
    }, 2800);
  };

  const triggerGiftBurst = (gift, label) => {
    setActiveBurst({
      vfx: gift?.vfx || 'hearts',
      emoji: gift?.emoji || '🌹',
      label: label || `${gift?.name || 'Gift'} sent!`,
      nonce: Date.now() + Math.random(),
    });
  };

  const handleClaimDaily = () => {
    const res = claimDailyGoldReward(storeState);
    if (!res.ok) {
      showToast('Already claimed today’s Gold reward — come back tomorrow!', 'amber');
      return;
    }
    setStoreState(res.state);
    showToast(`Claimed +${res.rewardGold} Gold (Day ${res.streak} streak)!`, 'amber');
  };

  const handleBuyItem = (itemId, preferredCurrency = 'auto') => {
    const res = purchaseCatalogItem(storeState, itemId, preferredCurrency);
    if (!res.ok) {
      const msgMap = {
        already_owned: 'You already own this item!',
        insufficient_gold: 'Not enough Virtual Gold. Claim daily rewards or exchange Cash.',
        insufficient_cash: 'Not enough Virtual Cash. Top up via Stripe Checkout packs below.',
        max_slots_reached: `Maximum ${MI_AMOR_CURRENCY.MAX_AVATAR_SLOTS} avatar slots unlocked.`,
      };
      showToast(msgMap[res.reason] || 'Unable to complete purchase.', 'amber');
      return;
    }
    setStoreState(res.state);
    showToast(`Unlocked ${res.item.name}!`, 'emerald');
  };

  const handleTopUpCashPack = async (pack) => {
    try {
      const res = await fetch('/api/stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productKey: pack.stripeProductId,
          successUrl: `${window.location.origin}/mi-amor?topup=${pack.id}`,
          cancelUrl: `${window.location.origin}/mi-amor`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.url && !String(data.url).includes('mock')) {
          window.open(data.url, '_blank', 'noopener,noreferrer');
          return;
        }
      }
    } catch {
      // Local sandbox preview fallback
    }
    const credited = creditVirtualCashPack(
      storeState,
      pack.cashAmount,
      pack.bonusGold,
      `${pack.name} (Local Preview)`
    );
    setStoreState(credited.state);
    showToast(`Preview credit: +$${pack.cashAmount.toFixed(2)} Cash & +${pack.bonusGold} Gold!`, 'amber');
  };

  const handleExchangeCash = () => {
    const res = exchangeCashForGold(storeState, Number(exchangeCashInput));
    if (!res.ok) {
      showToast('Enter a valid Cash amount within your balance.', 'amber');
      return;
    }
    setStoreState(res.state);
    showToast(`Converted Cash → +${res.goldGained} Gold!`, 'amber');
  };

  const handleSendGift = (giftId) => {
    const res = sendGiftFromInventory(storeState, giftId, {
      fromName: relState.userProfile.displayName || 'You',
      toName: roomPartnerName || 'Partner',
      note: giftNoteDraft.trim(),
    });
    if (!res.ok) {
      showToast(
        res.reason === 'insufficient_gold'
          ? 'Not enough Gold for that gift!'
          : res.reason === 'insufficient_cash'
          ? 'Top up Virtual Cash in Store & Wallet to send this gift.'
          : 'Could not send gift.',
        'amber'
      );
      return;
    }
    setStoreState(res.state);
    setGiftNoteDraft('');
    triggerGiftBurst(res.gift, `${res.gift.name} sent to ${roomPartnerName}!`);
    setRelState(
      sendSharedRoomMessage(
        relState,
        `Sent ${res.gift.emoji} ${res.gift.name}${giftNoteDraft.trim() ? `: "${giftNoteDraft.trim()}"` : ''}`,
        'you'
      )
    );
  };

  const handleSelectExpression = (expr) => {
    const owned = isItemOwned(storeState, `expr_${expr.id}`);
    if (!owned && (expr.goldPrice > 0 || expr.cashPrice > 0)) {
      handleBuyItem(`expr_${expr.id}`);
      return;
    }
    setActiveExpression(expr.id);
    showToast(`Expression stacked: ${expr.emoji} ${expr.label}`);
  };

  const handleSelectGesture = (gesture) => {
    const owned = isItemOwned(storeState, `gesture_${gesture.id}`);
    if (!owned && (gesture.goldPrice > 0 || gesture.cashPrice > 0)) {
      handleBuyItem(`gesture_${gesture.id}`);
      return;
    }
    setActiveGesture(gesture.id);
    showToast(`Gesture stacked: ${gesture.icon} ${gesture.label}`);
  };

  const handleLikeProfile = (profileId, isSuperSpark = false) => {
    let nextStore = storeState;
    if (isSuperSpark) {
      if (storeState.wallet.gold < MI_AMOR_CURRENCY.SUPER_SPARK_GOLD_COST) {
        showToast(`Super Spark costs ${MI_AMOR_CURRENCY.SUPER_SPARK_GOLD_COST} Gold.`, 'amber');
        return;
      }
      nextStore = {
        ...storeState,
        wallet: {
          ...storeState.wallet,
          gold: storeState.wallet.gold - MI_AMOR_CURRENCY.SUPER_SPARK_GOLD_COST,
        },
        transactions: [
          {
            id: `ss_${Date.now()}`,
            type: 'purchase',
            currency: 'gold',
            amount: -MI_AMOR_CURRENCY.SUPER_SPARK_GOLD_COST,
            label: 'Super Spark Boost',
            createdAt: new Date().toISOString(),
          },
          ...storeState.transactions,
        ],
      };
      setStoreState(nextStore);
    }
    const res = likeProfile(relState, profileId, { isSuperSpark });
    setRelState(res.state);
    if (res.isMutualMatch) {
      triggerGiftBurst({ vfx: 'hearts', emoji: '💘', name: 'Mutual Match' }, `It's a Match with ${res.profile.displayName}! (${res.compatibility}%)`);
      showToast(`Matched with ${res.profile.displayName} (${res.compatibility}% compatibility)!`, 'emerald');
    } else {
      showToast(`Sent a ${isSuperSpark ? 'Super Spark' : 'Like'} to ${res.profile.displayName}!`);
    }
  };

  const handleConfirmReport = () => {
    if (!reportingProfile) return;
    const res = reportProfile(relState, reportingProfile.id || reportingProfile.profileId, reportReason, reportDetails);
    setRelState(res.state);
    fetch('/api/mi-amor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'safety_report',
        targetId: reportingProfile.id || reportingProfile.profileId,
        reason: reportReason,
        details: reportDetails,
      }),
    }).catch(() => {});
    setReportingProfile(null);
    setReportDetails('');
    showToast('Profile blocked & moderation report logged.', 'amber');
  };

  const handleCoupleCheckIn = (e) => {
    e.preventDefault();
    const res = submitCoupleCheckIn(relState, { mood: checkInMood, appreciation: checkInNote });
    setRelState(res.state);
    setCheckInNote('');
    if (res.isFirstToday) {
      const reward = grantEngagementGold(
        storeState,
        MI_AMOR_CURRENCY.COUPLE_CHECKIN_GOLD,
        `Daily Couple Check-In (Day ${res.streakDays} streak)`
      );
      setStoreState(reward.state);
      triggerGiftBurst({ vfx: 'sparkles', emoji: '💞' }, `Check-In Complete · +${MI_AMOR_CURRENCY.COUPLE_CHECKIN_GOLD} Gold!`);
      showToast(`Couple streak Day ${res.streakDays}! Earned +${MI_AMOR_CURRENCY.COUPLE_CHECKIN_GOLD} Gold.`, 'amber');
    } else {
      showToast('Shared your mood update with your partner!');
    }
  };

  const handleAnalyzePhotos = async () => {
    if (photoFiles.length === 0) {
      showToast('Select 1–5 photos to analyze your likeness palette.', 'amber');
      return;
    }
    setAnalyzingPhotos(true);
    try {
      const profile = await analyzePhotosForAvatarLikeness(photoFiles, {
        name: photoAvatarName,
        baseAvatarId: activeAvatarUrl,
      });
      setAnalyzedPreview(profile);
      showToast(`Analyzed ${profile.sourcePhotoCount} photo(s) locally via Canvas!`, 'emerald');
    } finally {
      setAnalyzingPhotos(false);
    }
  };

  const handleSaveCustomAvatar = () => {
    if (!analyzedPreview) return;
    const res = saveCustomAvatarToSlot(storeState, analyzedPreview);
    if (!res.ok) {
      showToast('All avatar slots are full. Unlock a New Avatar Slot ($3.99 Cash) in Store!', 'amber');
      return;
    }
    setStoreState(res.state);
    showToast(`Saved "${analyzedPreview.name}" into your custom slot!`, 'emerald');
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    const res = adminUpsertCatalogItem(storeState, {
      ...adminDraft,
      id: adminDraft.id || undefined,
      goldPrice: Number(adminDraft.goldPrice) || 0,
      cashPrice: Number(adminDraft.cashPrice) || 0,
    });
    if (!res.ok) {
      showToast('Item name is required.', 'amber');
      return;
    }
    setStoreState(res.state);
    fetch('/api/mi-amor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin_upsert_item', item: res.item }),
    }).catch(() => {});
    setAdminDraft({
      id: '',
      kind: 'gift',
      name: '',
      emoji: '💝',
      goldPrice: '100',
      cashPrice: '0',
      availability: 'free',
      vfx: 'hearts',
      description: '',
      mediaUrl: '',
    });
    showToast(`Saved "${res.item.name}" to Mi Amor catalog!`, 'emerald');
  };

  const handleAdminDelete = (itemId) => {
    const res = adminDeleteCatalogItem(storeState, itemId);
    setStoreState(res.state);
    fetch('/api/mi-amor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin_delete_item', itemId }),
    }).catch(() => {});
    showToast('Removed item from catalog.', 'amber');
  };

  const filteredStoreItems = useMemo(() => {
    return catalog.all.filter((item) => {
      if (storeCategory !== 'all' && item.kind !== storeCategory) return false;
      const owned = isItemOwned(storeState, item.id);
      if (storeFilter === 'owned' && !owned) return false;
      if (storeFilter === 'buyable' && owned && item.kind !== 'gift' && item.kind !== 'avatar') return false;
      if (storeCurrency === 'gold' && item.goldPrice <= 0 && item.availability !== 'free') return false;
      if (storeCurrency === 'cash' && item.cashPrice <= 0) return false;
      return true;
    });
  }, [catalog.all, storeCategory, storeFilter, storeCurrency, storeState]);

  const enterDateRoom = (name, avatarId) => {
    setRoomPartnerName(name);
    setRoomPartnerAvatar(avatarId);
    setDualView(true);
    setActiveTab('playground');
    triggerGiftBurst({ vfx: 'sparkles', emoji: '✨' }, `Entered shared 3D room with ${name}`);
  };

  // Mandatory 18+ Age Verification Gate
  if (!relState.ageVerified18Plus) {
    return (
      <div
        data-testid="mi-amor-age-gate"
        className={`flex items-center justify-center p-6 ${embedded ? 'h-full' : 'min-h-screen'}`}
        style={{
          background: 'radial-gradient(circle at top, #4a1026 0%, #16060e 70%, #090307 100%)',
        }}
      >
        <div className="w-full max-w-md rounded-3xl border border-rose-400/35 bg-[#220915]/90 p-7 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-400 text-2xl shadow-lg">
            💖
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Welcome to Mi Amor</h1>
          <p className="mt-2 text-sm text-rose-100/80">
            Our romantic 3D avatar playground for singles seeking real sparks and couples staying connected every day.
          </p>
          <div className="mt-5 rounded-2xl border border-amber-300/25 bg-black/30 p-3 text-left text-xs text-rose-100/85 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-amber-200">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Trust, Safety & Age Confirmation
            </div>
            <p>Mi Amor is strictly for adults <strong>18+</strong>. Always be respectful — block and report tools are one tap away in every profile and room.</p>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              data-testid="mi-amor-confirm-18"
              onClick={() => setRelState(verifyAge18Plus(relState, true))}
              className="w-full rounded-xl bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 px-4 py-3 text-sm font-bold text-[#1f0612] shadow-lg transition hover:brightness-110 cursor-pointer"
            >
              I am 18 or older — Enter Mi Amor
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs text-rose-100/75 hover:text-white cursor-pointer"
              >
                Return to Maya Assistant
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="mi-amor-workspace"
      className={`flex flex-col text-rose-50 ${embedded ? 'h-full max-h-full overflow-hidden' : 'min-h-screen lg:h-screen lg:overflow-hidden'}`}
      style={{
        background: 'linear-gradient(160deg, #270b18 0%, #15060d 55%, #0d0409 100%)',
      }}
    >
      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-400/20 bg-[#1d0712]/90 px-3 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-400 text-lg shadow">
            💖
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-bold tracking-tight text-white">Mi Amor</h2>
              <span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-200">
                {relState.mode === 'couples' ? 'Couples' : relState.mode === 'singles' ? 'Singles' : 'Singles + Couples'}
              </span>
            </div>
            <p className="truncate text-[10px] text-rose-200/70">
              Romantic 3D Dating & Couples Sanctuary
            </p>
          </div>
        </div>

        {/* Dual Currency Wallet Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            data-testid="mi-amor-gold-balance"
            className="flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200"
          >
            <Coins className="h-3.5 w-3.5" />
            <span>{storeState.wallet.gold}</span>
            <span className="hidden sm:inline font-normal text-amber-200/80">Gold</span>
          </div>
          <div
            data-testid="mi-amor-cash-balance"
            className="flex items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-400/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200"
          >
            <DollarSign className="h-3.5 w-3.5" />
            <span>{storeState.wallet.cash.toFixed(2)}</span>
            <span className="hidden sm:inline font-normal text-emerald-200/80">Cash</span>
          </div>
          <button
            type="button"
            data-testid="mi-amor-claim-daily"
            onClick={handleClaimDaily}
            className="rounded-full bg-gradient-to-r from-amber-400 to-rose-400 px-2.5 py-1 text-[11px] font-bold text-[#210712] hover:brightness-110 cursor-pointer"
          >
            Daily +Gold
          </button>
          <button
            type="button"
            data-testid="mi-amor-sync-btn"
            onClick={() => handleSyncRoom(false)}
            disabled={syncStatus === 'syncing'}
            className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition cursor-pointer ${
              syncStatus === 'synced'
                ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200'
                : 'border-rose-300/35 bg-white/5 text-rose-100 hover:bg-white/10'
            }`}
            title="Sync shared room notes, keepsakes, avatars & backdrop across devices"
          >
            {syncStatus === 'syncing' ? 'Syncing…' : syncStatus === 'synced' ? 'Synced' : 'Sync Room'}
          </button>
          {embedded && (
            <a
              href="/mi-amor"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-100/80 hover:text-white"
              title="Open full-screen Mi Amor"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-100/80 hover:text-white cursor-pointer"
              title="Close Mi Amor"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-1 overflow-x-auto border-b border-rose-400/15 bg-[#190610]/80 px-3 py-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`mi-amor-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-rose-500/90 to-pink-500/90 text-white shadow'
                  : 'text-rose-200/75 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toast && (
        <div
          className={`mx-3 mt-2 rounded-xl border px-3 py-1.5 text-xs font-medium ${
            toast.tone === 'emerald'
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
              : toast.tone === 'amber'
              ? 'border-amber-400/40 bg-amber-500/15 text-amber-100'
              : 'border-rose-400/40 bg-rose-500/20 text-rose-100'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Main Content */}
      <div className={useStandaloneSplitShell ? 'flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden' : 'flex-1 min-h-0 flex flex-col overflow-hidden'}>
        {useStandaloneSplitShell && (
          <div className="shrink-0 h-[440px] lg:h-auto lg:w-[42%] lg:min-w-[380px] lg:max-w-[540px] border-b lg:border-b-0 lg:border-r border-rose-400/20 overflow-hidden">
            <MiAmorSplitStage
              ageVerified={Boolean(relState.ageVerified18Plus)}
              userAvatarUrl={relState.userProfile.avatarId || activeAvatarUrl}
              userName={relState.userProfile.displayName || 'You'}
              partnerAvatarUrl={roomPartnerAvatar || activeAvatarUrl}
              partnerName={roomPartnerName || 'Alex'}
              activeExpression={activeExpression}
              activeGesture={activeGesture}
              dualView={dualView}
              stage3dEnabled={stage3dEnabled}
              backdropId={backdropId}
              activeBurst={activeBurst}
              onToggleDualView={() => setDualView((v) => !v)}
              onToggleStage3d={() => setStage3dEnabled((v) => !v)}
              onChangeBackdrop={handleChangeBackdrop}
              onChangeUserAvatar={handleChangeUserAvatar}
              onChangePartnerAvatar={handleChangePartnerAvatar}
              className="w-full h-full"
            />
          </div>
        )}

      <div className={`flex-1 min-w-0 overflow-y-auto ${stageMovedToSide ? 'p-4' : 'p-3'} space-y-3`}>
        {/* TAB 1: PLAYGROUND & SHARED 3D ROOM */}
        {activeTab === 'playground' && (
          <div className={`flex flex-col gap-3 ${stageMovedToSide ? 'min-h-full' : ''}`}>
            {!stageMovedToSide && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white">Room:</span>
                    <span className="rounded-full border border-rose-300/30 bg-rose-500/15 px-2.5 py-0.5 text-rose-100">
                      {dualView ? `You & ${roomPartnerName}` : 'Solo Spotlight'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDualView((v) => !v)}
                      className="rounded-lg border border-rose-400/30 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-rose-100 hover:bg-rose-500/20 cursor-pointer"
                    >
                      {dualView ? 'Switch to Solo View' : 'Dual Couples View'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage3dEnabled((v) => !v)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-rose-100/80 hover:text-white cursor-pointer"
                    >
                      {stage3dEnabled ? '3D On' : 'Lite View'}
                    </button>
                  </div>
                </div>

                {/* Inline 3D Stage Fallback (used only when no external split pane is available) */}
                <div className="relative overflow-hidden rounded-2xl border border-rose-400/30 bg-[#12040b] shadow-xl h-[420px]">
                  <MiAmorSplitStage
                    ageVerified={Boolean(relState.ageVerified18Plus)}
                    userAvatarUrl={relState.userProfile.avatarId || activeAvatarUrl}
                    userName={relState.userProfile.displayName || 'You'}
                    partnerAvatarUrl={roomPartnerAvatar || activeAvatarUrl}
                    partnerName={roomPartnerName || 'Alex'}
                    activeExpression={activeExpression}
                    activeGesture={activeGesture}
                    dualView={dualView}
                    stage3dEnabled={stage3dEnabled}
                    backdropId={backdropId}
                    activeBurst={activeBurst}
                    onToggleDualView={() => setDualView((v) => !v)}
                    onToggleStage3d={() => setStage3dEnabled((v) => !v)}
                    onChangeBackdrop={handleChangeBackdrop}
                    onChangeUserAvatar={handleChangeUserAvatar}
                    onChangePartnerAvatar={handleChangePartnerAvatar}
                    className="w-full h-full"
                  />
                </div>
              </>
            )}

            {/* Expanded Shared Room Notes + Keepsake Shelf (Prominent when stage is in left window) */}
            <div className={`grid gap-3 ${stageMovedToSide ? 'grid-cols-1 xl:grid-cols-2 order-first' : 'md:grid-cols-2'}`}>
              <div
                data-testid="mi-amor-notes-panel"
                className={`rounded-2xl border border-rose-400/25 bg-black/30 p-3.5 flex flex-col ${
                  stageMovedToSide ? 'min-h-[260px]' : 'min-h-[180px]'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-rose-100 flex items-center gap-1.5">
                    <Heart className="h-3.5 w-3.5 text-rose-400" />
                    Shared Room Notes
                  </h3>
                  <span className="text-[10px] text-amber-200/80">
                    {relState.couples.sharedMessages.length} notes · {dualView ? `You & ${roomPartnerName}` : 'Solo'}
                  </span>
                </div>
                <div className={`flex-1 space-y-2 overflow-y-auto mb-2.5 pr-1 ${stageMovedToSide ? 'min-h-[160px] max-h-[320px]' : 'max-h-28'}`}>
                  {relState.couples.sharedMessages.slice(0, stageMovedToSide ? 30 : 8).map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        m.from === 'you'
                          ? 'bg-rose-500/25 border border-rose-400/25 text-white ml-4'
                          : 'bg-white/10 border border-white/10 text-rose-100 mr-4'
                      }`}
                    >
                      <span className="font-bold text-amber-200">{m.senderName}: </span>
                      <span>{m.text}</span>
                    </div>
                  ))}
                </div>
                <div className="mb-2 flex flex-wrap gap-1">
                  {['Thinking of you 💕', 'Date night tonight? ✨', 'Love your energy 🌹'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setRoomMessageDraft(chip)}
                      className="rounded-full border border-rose-400/25 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-100/90 hover:bg-rose-500/25 cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!roomMessageDraft.trim()) return;
                    setRelState(sendSharedRoomMessage(relState, roomMessageDraft, 'you'));
                    setRoomMessageDraft('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    data-testid="mi-amor-note-input"
                    value={roomMessageDraft}
                    onChange={(e) => setRoomMessageDraft(e.target.value)}
                    placeholder="Write a sweet note for your shared room…"
                    className="flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    data-testid="mi-amor-note-send"
                    className="rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>

              <div
                data-testid="mi-amor-keepsake-panel"
                className={`rounded-2xl border border-rose-400/25 bg-black/30 p-3.5 flex flex-col ${
                  stageMovedToSide ? 'min-h-[260px]' : 'min-h-[180px]'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                    <Gift className="h-3.5 w-3.5 text-amber-300" />
                    Keepsake Shelf (Replay VFX)
                  </h3>
                  <span className="text-[10px] text-rose-200/70">
                    {storeState.keepsakes.sentGifts.length + storeState.keepsakes.receivedGifts.length} saved
                  </span>
                </div>
                <div className={`flex-1 space-y-1.5 overflow-y-auto pr-1 ${stageMovedToSide ? 'min-h-[180px] max-h-[340px]' : 'max-h-40'}`}>
                  {[...storeState.keepsakes.sentGifts, ...storeState.keepsakes.receivedGifts]
                    .slice(0, stageMovedToSide ? 24 : 10)
                    .map((ks) => (
                      <div
                        key={ks.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <span className="mr-1.5">{ks.emoji}</span>
                          <span className="font-semibold text-white">{ks.giftName}</span>
                          <p className="truncate text-[10px] text-rose-200/70">
                            {ks.fromName} → {ks.toName}
                            {ks.note ? ` · "${ks.note}"` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            triggerGiftBurst({ vfx: ks.vfx, emoji: ks.emoji, name: ks.giftName }, `Replayed ${ks.giftName}!`)
                          }
                          className="shrink-0 rounded-lg bg-rose-500/25 px-2 py-1 text-[10px] font-semibold text-rose-100 hover:bg-rose-500/40 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3 inline mr-0.5" />
                          Replay
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Stackable Expressions Bar (30) */}
            <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-rose-100">
                  Facial Expressions ({MI_AMOR_EXPRESSIONS.length}: 20 standard · 10 premium)
                </span>
                <span className="text-amber-200/80">Active: {activeExpression}</span>
              </div>
              <div className={stageMovedToSide ? 'flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1' : 'flex gap-1.5 overflow-x-auto pb-1'}>
                {MI_AMOR_EXPRESSIONS.map((expr) => {
                  const owned = isItemOwned(storeState, `expr_${expr.id}`);
                  const isActive = activeExpression === expr.id;
                  return (
                    <button
                      key={expr.id}
                      type="button"
                      onClick={() => handleSelectExpression(expr)}
                      className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                        isActive
                          ? 'border-amber-300 bg-rose-500/40 text-white shadow'
                          : 'border-white/10 bg-white/5 text-rose-100/85 hover:border-rose-400/40'
                      }`}
                    >
                      <span>{expr.emoji}</span>
                      <span>{expr.label}</span>
                      {!owned && expr.cashPrice > 0 && (
                        <span className="text-[9px] text-emerald-300">${expr.cashPrice}</span>
                      )}
                      {!owned && expr.goldPrice > 0 && (
                        <span className="text-[9px] text-amber-300">{expr.goldPrice}G</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stackable Gestures Bar (24) */}
            <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-rose-100">
                  Gestures & Poses ({MI_AMOR_GESTURES.length}: 10 free · 14 unlockable)
                </span>
                <span className="text-amber-200/80">Active: {activeGesture}</span>
              </div>
              <div className={stageMovedToSide ? 'flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1' : 'flex gap-1.5 overflow-x-auto pb-1'}>
                {MI_AMOR_GESTURES.map((g) => {
                  const owned = isItemOwned(storeState, `gesture_${g.id}`);
                  const isActive = activeGesture === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleSelectGesture(g)}
                      className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                        isActive
                          ? 'border-amber-300 bg-pink-500/40 text-white shadow'
                          : 'border-white/10 bg-white/5 text-rose-100/85 hover:border-rose-400/40'
                      }`}
                    >
                      <span>{g.icon}</span>
                      <span>{g.shortLabel || g.label}</span>
                      {!owned && g.cashPrice > 0 && (
                        <span className="text-[9px] text-emerald-300">${g.cashPrice}</span>
                      )}
                      {!owned && g.goldPrice > 0 && (
                        <span className="text-[9px] text-amber-300">{g.goldPrice}G</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Animated Gift Send Bar */}
            <div className="rounded-2xl border border-amber-300/25 bg-black/30 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="flex items-center gap-1.5 font-semibold text-amber-200">
                  <Gift className="h-3.5 w-3.5" />
                  Send Animated Gift ({catalog.gifts.length} collectibles)
                </span>
                <input
                  type="text"
                  value={giftNoteDraft}
                  onChange={(e) => setGiftNoteDraft(e.target.value)}
                  placeholder="Optional love note…"
                  className="min-w-[180px] flex-1 max-w-xs rounded-lg border border-white/15 bg-black/40 px-2.5 py-1 text-[11px] text-white placeholder:text-rose-200/45 focus:border-rose-400 focus:outline-none"
                />
              </div>
              <div className={stageMovedToSide ? 'flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1' : 'flex gap-1.5 overflow-x-auto pb-1'}>
                {catalog.gifts.slice(0, stageMovedToSide ? 24 : 14).map((g) => {
                  const qty = storeState.inventory.giftQuantities[g.id] || 0;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      data-testid={`mi-amor-send-${g.id}`}
                      onClick={() => handleSendGift(g.id)}
                      className="flex shrink-0 flex-col items-center rounded-xl border border-rose-400/25 bg-rose-500/10 px-2.5 py-1.5 text-[10px] hover:bg-rose-500/25 cursor-pointer"
                    >
                      <span className="text-lg">{g.emoji}</span>
                      <span className="font-medium text-white max-w-[78px] truncate">{g.name}</span>
                      <span className="text-[9px] text-amber-200">
                        {qty > 0 ? `Owned: ${qty}` : g.goldPrice > 0 ? `${g.goldPrice}G` : `$${g.cashPrice}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SINGLES "SPARK" */}
        {activeTab === 'singles' && (
          <div className="space-y-4">
            {topDiscovery ? (
              <div className="rounded-3xl border border-rose-400/35 bg-gradient-to-br from-[#340d20] to-[#1a0710] p-4 shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-white">
                        {topDiscovery.displayName}, {topDiscovery.age}
                      </h3>
                      <span
                        data-testid="mi-amor-compat-badge"
                        className="rounded-full bg-gradient-to-r from-amber-400 to-rose-400 px-2.5 py-0.5 text-[11px] font-bold text-[#220713]"
                      >
                        {topDiscovery.compatibility}% Match
                      </span>
                    </div>
                    <p className="text-xs text-rose-200/80">
                      {topDiscovery.occupation} · {topDiscovery.location}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-200">
                      <ShieldCheck className="h-3 w-3" />
                      {topDiscovery.isAiWingman ? 'AI Wingman Assistant' : topDiscovery.verifiedLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="mi-amor-block-btn"
                      onClick={() => {
                        setRelState(blockProfile(relState, topDiscovery.id));
                        showToast(`Blocked ${topDiscovery.displayName}.`, 'amber');
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-200/75 hover:text-amber-200 cursor-pointer"
                      title="Block profile"
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid="mi-amor-report-btn"
                      onClick={() => setReportingProfile(topDiscovery)}
                      className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-200/75 hover:text-rose-300 cursor-pointer"
                      title="Report profile"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm text-rose-50/90">{topDiscovery.bio}</p>
                <div className="mt-3 rounded-2xl border border-rose-300/20 bg-black/30 p-3">
                  <p className="text-[11px] font-semibold text-amber-200">{topDiscovery.promptQuestion}</p>
                  <p className="mt-0.5 text-xs text-rose-100/90">{topDiscovery.promptAnswer}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-rose-400/35 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-rose-100">
                    Love Language: {topDiscovery.loveLanguage}
                  </span>
                  {topDiscovery.interests.map((interest) => (
                    <span
                      key={interest}
                      className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-rose-100/80"
                    >
                      {interest}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setRelState(passProfile(relState, topDiscovery.id))}
                    className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-rose-100 hover:bg-white/10 cursor-pointer"
                  >
                    Pass
                  </button>
                  <button
                    type="button"
                    data-testid="mi-amor-like-btn"
                    onClick={() => handleLikeProfile(topDiscovery.id, false)}
                    className="flex-1 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                  >
                    ♥ Like
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLikeProfile(topDiscovery.id, true)}
                    className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 py-2.5 text-xs font-bold text-[#220713] hover:brightness-110 cursor-pointer"
                  >
                    ✨ Super Spark ({MI_AMOR_CURRENCY.SUPER_SPARK_GOLD_COST}G)
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-6 text-center text-sm text-rose-200">
                You have explored all active profiles for now. Reset passes or check your matches below!
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...relState, singles: { ...relState.singles, passedIds: [] } };
                    setRelState(saveRelationshipsState(next));
                  }}
                  className="ml-3 rounded-lg bg-rose-500 px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                >
                  Refresh Feed
                </button>
              </div>
            )}

            {/* Mutual Matches */}
            <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3">
              <h3 className="mb-2 text-xs font-bold text-amber-200">
                Your Matches ({relState.singles.matches.length})
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {relState.singles.matches.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        {m.displayName} · <span className="text-amber-300">{m.compatibility}%</span>
                      </p>
                      <p className="truncate text-[10px] text-rose-200/70">
                        {m.occupation} · {m.location}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => enterDateRoom(m.displayName, m.avatarId)}
                        className="rounded-lg bg-rose-500 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-rose-400 cursor-pointer"
                      >
                        3D Room
                      </button>
                      <a
                        href={buildIcebreakerMeetupUrl(m.displayName, m.location)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-amber-300/35 bg-amber-400/15 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-400/25"
                      >
                        IRL Date
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {reportingProfile && (
              <div className="rounded-2xl border border-rose-400/50 bg-[#2a0a16] p-4 space-y-2">
                <h4 className="text-xs font-bold text-white">Report {reportingProfile.displayName}</h4>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="inappropriate_behavior">Inappropriate behavior</option>
                  <option value="harassment">Harassment or spam</option>
                  <option value="fake_profile">Impersonation / fake profile</option>
                  <option value="safety_concern">Safety concern</option>
                </select>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Optional details for our moderation team…"
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportingProfile(null)}
                    className="rounded-lg border border-white/15 px-3 py-1 text-xs text-rose-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    data-testid="mi-amor-submit-report"
                    onClick={handleConfirmReport}
                    className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold text-white cursor-pointer"
                  >
                    Block & Submit Report
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: COUPLES SANCTUARY ("TOGETHER") */}
        {activeTab === 'couples' && (
          <div className="space-y-3">
            {/* Pairing Card */}
            <div className="rounded-2xl border border-rose-400/30 bg-gradient-to-r from-[#340d20] to-[#200814] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {relState.userProfile.displayName || 'You'} & {relState.couples.partner?.displayName || 'Partner'}
                  </h3>
                  <p className="text-xs text-amber-200">
                    🔥 {relState.couples.streakDays}-day connection streak
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/mi-amor?invite=${relState.couples.inviteCode}`;
                    navigator.clipboard?.writeText(url).catch(() => {});
                    setCopiedInvite(true);
                    setTimeout(() => setCopiedInvite(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-[11px] font-semibold text-amber-200 cursor-pointer"
                >
                  {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedInvite ? 'Copied Link!' : relState.couples.inviteCode}
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={partnerNameInput}
                  onChange={(e) => setPartnerNameInput(e.target.value)}
                  placeholder="Partner name"
                  className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                  placeholder="Invite code (MIAMOR-…)"
                  className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = pairPartner(relState, {
                      partnerName: partnerNameInput || 'My Partner',
                      inviteCode: inviteInput,
                    });
                    setRelState(res.state);
                    setRoomPartnerName(res.state.couples.partner.displayName);
                    showToast(`Paired with ${res.state.couples.partner.displayName}!`, 'emerald');
                  }}
                  className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer"
                >
                  Save Partner Setup
                </button>
              </div>
            </div>

            {/* Daily Check-In */}
            <form
              onSubmit={handleCoupleCheckIn}
              className="rounded-2xl border border-rose-400/20 bg-black/25 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white">Daily Couple Check-In</h4>
                <span className="text-[10px] text-amber-200">+{MI_AMOR_CURRENCY.COUPLE_CHECKIN_GOLD} Gold daily</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <select
                  value={checkInMood}
                  onChange={(e) => setCheckInMood(e.target.value)}
                  className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                >
                  <option>Feeling close</option>
                  <option>Grateful & happy</option>
                  <option>Missing you</option>
                  <option>Need a hug</option>
                  <option>Excited for date night</option>
                </select>
                <input
                  type="text"
                  value={checkInNote}
                  onChange={(e) => setCheckInNote(e.target.value)}
                  placeholder="Share one thing you appreciate today…"
                  className="sm:col-span-2 rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                data-testid="mi-amor-checkin-btn"
                className="rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-4 py-1.5 text-xs font-bold text-[#220713] cursor-pointer"
              >
                Complete Check-In (+{MI_AMOR_CURRENCY.COUPLE_CHECKIN_GOLD} Gold)
              </button>
            </form>

            {/* Milestones + Quiz */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3.5 space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-amber-200">
                  <Calendar className="h-3.5 w-3.5" />
                  Milestones Countdown
                </h4>
                <div className="space-y-1.5">
                  {relState.couples.milestones.map((ms) => (
                    <div
                      key={ms.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
                    >
                      <span>
                        <span className="mr-1.5">{ms.emoji}</span>
                        <span className="font-semibold text-white">{ms.title}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-amber-200">{formatDaysUntil(ms.date)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={milestoneTitle}
                    onChange={(e) => setMilestoneTitle(e.target.value)}
                    placeholder="Add milestone…"
                    className="flex-1 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-white"
                  />
                  <input
                    type="date"
                    value={milestoneDate}
                    onChange={(e) => setMilestoneDate(e.target.value)}
                    className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = addCoupleMilestone(relState, {
                        title: milestoneTitle,
                        date: milestoneDate,
                        emoji: milestoneEmoji,
                      });
                      if (res.ok) {
                        setRelState(res.state);
                        setMilestoneTitle('');
                        setMilestoneDate('');
                      }
                    }}
                    className="rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3.5 space-y-2">
                <h4 className="text-xs font-bold text-rose-200">
                  How Well Do You Know Me? (+{MI_AMOR_CURRENCY.COUPLE_QUIZ_GOLD} Gold)
                </h4>
                <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                  {COUPLE_QUIZ_BANK.slice(0, 2).map((q) => {
                    const answered = relState.couples.quizAnswers.find((a) => a.questionId === q.id);
                    return (
                      <div key={q.id} className="space-y-1">
                        <p className="text-[11px] font-semibold text-white">{q.prompt}</p>
                        <div className="grid gap-1">
                          {q.options.map((opt, idx) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                const res = answerCoupleQuiz(relState, { questionId: q.id, choiceIndex: idx });
                                setRelState(res.state);
                                if (res.isFirstAnswer) {
                                  const reward = grantEngagementGold(
                                    storeState,
                                    MI_AMOR_CURRENCY.COUPLE_QUIZ_GOLD,
                                    `Couple Quiz: ${q.id}`
                                  );
                                  setStoreState(reward.state);
                                  showToast(`Quiz answered! +${MI_AMOR_CURRENCY.COUPLE_QUIZ_GOLD} Gold earned!`, 'amber');
                                }
                              }}
                              className={`rounded-lg border px-2.5 py-1 text-left text-[10px] transition cursor-pointer ${
                                answered?.choiceIndex === idx
                                  ? 'border-amber-300 bg-rose-500/35 text-white font-semibold'
                                  : 'border-white/10 bg-white/5 text-rose-100/80 hover:border-rose-400/40'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Love Note Clip Scripts */}
            <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3.5 space-y-2">
              <h4 className="text-xs font-bold text-amber-200">
                Curated Love-Note Clip Scripts (Load into Room or Speak)
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {LOVE_NOTE_CLIP_SCRIPTS.map((s) => (
                  <div key={s.id} className="rounded-xl border border-white/10 bg-white/5 p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{s.title}</span>
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[9px] text-rose-200">
                        {s.tone}
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-100/80 line-clamp-2">{s.script}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveExpression(s.expression);
                        setActiveGesture(s.gesture);
                        setActiveTab('playground');
                        if (onSpeakScript) onSpeakScript(s.script);
                        const reward = grantEngagementGold(
                          storeState,
                          MI_AMOR_CURRENCY.LOVE_NOTE_GOLD,
                          `Love Note: ${s.title}`,
                          `lovenote_${s.id}_${new Date().toISOString().slice(0, 10)}`
                        );
                        setStoreState(reward.state);
                        triggerGiftBurst({ vfx: 'roses', emoji: '💌' }, `Loaded "${s.title}"!`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/30 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-rose-500/50 cursor-pointer"
                    >
                      <Play className="h-3 w-3" />
                      Load in Room
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STORE & WALLET */}
        {activeTab === 'store' && (
          <div className="space-y-3">
            {/* Cash Top-Up Packs (Stripe Checkout / Native IAP) */}
            <div className="rounded-2xl border border-amber-300/30 bg-gradient-to-r from-[#310d1e] to-[#1a0710] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-amber-200">Virtual Cash Top-Up Packs (Stripe Checkout)</h3>
                  <p className="text-[10px] text-rose-200/75">1 Gold ≈ $0.01 · 1 Cash ≈ $1.00 · Convert Cash → {MI_AMOR_CURRENCY.CASH_TO_GOLD_RATE} Gold each</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={exchangeCashInput}
                    onChange={(e) => setExchangeCashInput(e.target.value)}
                    className="w-16 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-white"
                  />
                  <button
                    type="button"
                    onClick={handleExchangeCash}
                    className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-[#220713] cursor-pointer"
                  >
                    Cash → Gold
                  </button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                {MI_AMOR_CASH_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleTopUpCashPack(pack)}
                    className="rounded-xl border border-amber-300/30 bg-black/30 p-2.5 text-left hover:bg-amber-400/15 transition cursor-pointer"
                  >
                    <span className="rounded-full bg-rose-500/25 px-2 py-0.5 text-[9px] font-bold text-rose-200">
                      {pack.badge}
                    </span>
                    <p className="mt-1 text-xs font-bold text-white">{pack.name}</p>
                    <p className="text-[11px] text-emerald-300 font-semibold">${pack.cashAmount} Cash + {pack.bonusGold}G</p>
                    <p className="mt-1 text-[10px] text-amber-200">${pack.priceUsd.toFixed(2)} USD</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Store Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1">
                {['all', 'expression', 'gesture', 'gift', 'avatar'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setStoreCategory(c)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                      storeCategory === c ? 'bg-rose-500 text-white' : 'bg-white/5 text-rose-200/80'
                    }`}
                  >
                    {c === 'avatar' ? 'Avatars' : `${c}${c === 'all' ? '' : 's'}`}
                  </button>
                ))}
              </div>
              <select
                value={storeFilter}
                onChange={(e) => setStoreFilter(e.target.value)}
                className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-white"
              >
                <option value="all">Filter: All</option>
                <option value="owned">Owned</option>
                <option value="buyable">Buyable</option>
              </select>
              <select
                data-testid="mi-amor-currency-filter"
                value={storeCurrency}
                onChange={(e) => setStoreCurrency(e.target.value)}
                className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-white"
              >
                <option value="all">Currency: Gold & Cash</option>
                <option value="gold">Virtual Gold Only</option>
                <option value="cash">Virtual Cash Only</option>
              </select>
            </div>

            {/* Catalog Grid */}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStoreItems.map((item) => {
                const owned = isItemOwned(storeState, item.id);
                const qty = storeState.inventory.giftQuantities[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-rose-400/20 bg-black/30 p-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-2xl">{item.emoji}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] uppercase text-rose-200">
                          {item.rarity || item.availability || item.kind}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-xs font-bold text-white">{item.name}</h4>
                      <p className="mt-0.5 text-[10px] text-rose-200/70 line-clamp-2">{item.description}</p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold">
                        {item.goldPrice > 0 ? (
                          <span className="text-amber-300">{item.goldPrice} Gold</span>
                        ) : item.cashPrice > 0 ? (
                          <span className="text-emerald-300">${item.cashPrice.toFixed(2)} Cash</span>
                        ) : (
                          <span className="text-rose-200">Free</span>
                        )}
                      </span>
                      {item.kind === 'gift' ? (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => handleBuyItem(item.id)}
                            className="rounded-lg bg-amber-400/90 px-2.5 py-1 text-[10px] font-bold text-[#220713] cursor-pointer"
                          >
                            Buy {qty > 0 ? `(${qty})` : ''}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendGift(item.id)}
                            className="rounded-lg bg-rose-500 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                          >
                            Send
                          </button>
                        </div>
                      ) : owned && item.kind !== 'avatar' ? (
                        <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
                          Owned
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuyItem(item.id)}
                          className="rounded-lg bg-rose-500 px-3 py-1 text-[10px] font-bold text-white hover:bg-rose-400 cursor-pointer"
                        >
                          Unlock
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Transaction Ledger */}
            <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3">
              <h4 className="mb-2 text-xs font-bold text-rose-200">Recent Wallet Activity</h4>
              <div className="max-h-36 space-y-1 overflow-y-auto text-[11px]">
                {storeState.transactions.slice(0, 15).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between border-b border-white/5 py-1">
                    <span className="text-rose-100/90">{tx.label}</span>
                    <span className={tx.amount >= 0 ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                      {tx.amount >= 0 ? '+' : ''}
                      {tx.currency === 'cash' ? `$${tx.amount.toFixed(2)}` : `${tx.amount}G`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PHOTO AVATAR CREATOR (3-5 PHOTOS) */}
        {activeTab === 'photo_avatar' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-rose-400/30 bg-black/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">Photo-to-Avatar Likeness Creator</h3>
                  <p className="text-xs text-rose-200/75">
                    Upload 3–5 photos to extract real dominant skin, hair, eye & lighting tones locally via HTML5 Canvas.
                  </p>
                </div>
                <span className="rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-[11px] font-semibold text-amber-200">
                  Slots: {storeState.inventory.customAvatars.length} / {storeState.inventory.avatarSlotsTotal}
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={photoAvatarName}
                  onChange={(e) => setPhotoAvatarName(e.target.value)}
                  placeholder="Name your custom avatar"
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                />
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setPhotoFiles(Array.from(e.target.files || []).slice(0, 5))}
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-rose-100 file:mr-2 file:rounded-lg file:border-0 file:bg-rose-500 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAnalyzePhotos}
                  disabled={analyzingPhotos}
                  className="rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-4 py-2 text-xs font-bold text-[#220713] cursor-pointer"
                >
                  {analyzingPhotos ? 'Analyzing Pixels…' : `Analyze ${photoFiles.length || ''} Photo(s)`}
                </button>
                <button
                  type="button"
                  onClick={() => handleBuyItem('slot_extra_avatar')}
                  className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 cursor-pointer"
                >
                  + Unlock Extra Slot ($3.99 Cash)
                </button>
              </div>

              {analyzedPreview && (
                <div className="rounded-2xl border border-amber-300/35 bg-[#240a16] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{analyzedPreview.name} — Extracted Palette</span>
                    <span className="text-[10px] text-amber-200">{analyzedPreview.lightingMood}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                    <div className="rounded-xl bg-black/30 p-2">
                      <div className="mx-auto h-8 w-8 rounded-full border border-white/30" style={{ backgroundColor: analyzedPreview.skinToneHex }} />
                      <p className="mt-1 text-rose-100">Skin {analyzedPreview.skinToneHex}</p>
                    </div>
                    <div className="rounded-xl bg-black/30 p-2">
                      <div className="mx-auto h-8 w-8 rounded-full border border-white/30" style={{ backgroundColor: analyzedPreview.hairToneHex }} />
                      <p className="mt-1 text-rose-100">Hair {analyzedPreview.hairToneHex}</p>
                    </div>
                    <div className="rounded-xl bg-black/30 p-2">
                      <div className="mx-auto h-8 w-8 rounded-full border border-white/30" style={{ backgroundColor: analyzedPreview.eyeWarmthHex }} />
                      <p className="mt-1 text-rose-100">Eyes {analyzedPreview.eyeWarmthHex}</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-rose-200/75">{analyzedPreview.note}</p>
                  <button
                    type="button"
                    onClick={handleSaveCustomAvatar}
                    className="rounded-xl bg-rose-500 px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Save to Custom Avatar Slot
                  </button>
                </div>
              )}

              {storeState.inventory.customAvatars.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-amber-200">Saved Custom Avatars</h4>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {storeState.inventory.customAvatars.map((ca) => (
                      <div key={ca.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="h-5 w-5 rounded-full border border-white/30" style={{ backgroundColor: ca.skinToneHex }} />
                          <div>
                            <p className="font-semibold text-white">{ca.name}</p>
                            <p className="text-[10px] text-rose-200/70">{ca.lightingMood}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-amber-200">{ca.sourcePhotoCount} photo(s)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: ADMIN CATALOG & SAFETY DASHBOARD */}
        {activeTab === 'admin' && (
          <div className="space-y-3">
            <form
              onSubmit={handleAdminSubmit}
              className="rounded-2xl border border-rose-400/30 bg-black/30 p-4 space-y-2.5"
            >
              <h3 className="text-xs font-bold text-amber-200">Admin Catalog Dashboard — Add / Edit Item</h3>
              <div className="grid gap-2 sm:grid-cols-4">
                <select
                  value={adminDraft.kind}
                  onChange={(e) => setAdminDraft({ ...adminDraft, kind: e.target.value })}
                  className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-xs text-white"
                >
                  <option value="gift">Gift</option>
                  <option value="expression">Expression</option>
                  <option value="gesture">Gesture</option>
                  <option value="avatar">Avatar Slot</option>
                </select>
                <input
                  type="text"
                  data-testid="mi-amor-admin-name"
                  value={adminDraft.name}
                  onChange={(e) => setAdminDraft({ ...adminDraft, name: e.target.value })}
                  placeholder="Item name"
                  className="sm:col-span-2 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={adminDraft.emoji}
                  onChange={(e) => setAdminDraft({ ...adminDraft, emoji: e.target.value })}
                  placeholder="Emoji"
                  className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  value={adminDraft.goldPrice}
                  onChange={(e) => setAdminDraft({ ...adminDraft, goldPrice: e.target.value })}
                  placeholder="Gold price"
                  className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  step="0.01"
                  value={adminDraft.cashPrice}
                  onChange={(e) => setAdminDraft({ ...adminDraft, cashPrice: e.target.value })}
                  placeholder="Cash price"
                  className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                />
                <select
                  value={adminDraft.availability}
                  onChange={(e) => setAdminDraft({ ...adminDraft, availability: e.target.value })}
                  className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-xs text-white"
                >
                  <option value="free">Free / Gold</option>
                  <option value="premium">Premium Cash</option>
                  <option value="lifetime">Lifetime</option>
                </select>
                <select
                  value={adminDraft.vfx}
                  onChange={(e) => setAdminDraft({ ...adminDraft, vfx: e.target.value })}
                  className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-xs text-white"
                >
                  {MI_AMOR_GIFT_VFX_TYPES.map((v) => (
                    <option key={v} value={v}>VFX: {v}</option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={adminDraft.description}
                onChange={(e) => setAdminDraft({ ...adminDraft, description: e.target.value })}
                placeholder="Description"
                className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                data-testid="mi-amor-admin-save"
                className="rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 px-4 py-1.5 text-xs font-bold text-[#220713] cursor-pointer"
              >
                Save Catalog Item
              </button>
            </form>

            <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3">
              <h4 className="mb-2 text-xs font-bold text-white">
                Custom & Recent Catalog Items ({storeState.adminOverrides.customItems.length} custom · {catalog.all.length} total)
              </h4>
              <div className="max-h-48 space-y-1 overflow-y-auto text-[11px]">
                {[...storeState.adminOverrides.customItems, ...catalog.gifts.slice(0, 8)].map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5"
                  >
                    <span>
                      <span className="mr-1.5">{item.emoji}</span>
                      <span className="font-semibold text-white">{item.name}</span>
                      <span className="ml-2 text-rose-200/70">
                        {item.goldPrice > 0 ? `${item.goldPrice}G` : `$${Number(item.cashPrice || 0).toFixed(2)}`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdminDelete(item.id)}
                      className="text-rose-300 hover:text-rose-100 cursor-pointer"
                      title="Delete item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-rose-400/20 bg-black/25 p-3">
              <h4 className="mb-1 text-xs font-bold text-rose-200">
                Trust & Safety Log ({relState.safety.blockedIds.length} blocked · {relState.safety.reports.length} events)
              </h4>
              {relState.safety.reports.length === 0 ? (
                <p className="text-[11px] text-rose-200/60">No moderation events logged.</p>
              ) : (
                <div className="space-y-1 text-[11px]">
                  {relState.safety.reports.slice(0, 8).map((r) => (
                    <div key={r.id} className="rounded-lg bg-white/5 px-2.5 py-1">
                      <span className="font-bold text-amber-200 uppercase">{r.type}</span> · {r.targetId} · {r.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
