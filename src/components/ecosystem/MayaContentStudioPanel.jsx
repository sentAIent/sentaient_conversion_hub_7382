import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  Clapperboard,
  Copy,
  Download,
  ExternalLink,
  Film,
  FolderSearch,
  Globe,
  History,
  Mail,
  MessageSquare,
  Pin,
  Plus,
  Rocket,
  Search,
  Send,
  Share2,
  Sparkles,
  Tag,
  Trash2,
  Video,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { notify } from '../../utils/notify';
import {
  clearAllWidgetConversations,
  deleteWidgetConversation,
  getWidgetConversations,
  setWidgetConversationHistoryEnabled,
  togglePinWidgetConversation,
  recordWidgetPublishedChannel,
} from '../../services/mayaConversationHistory';
import {
  CONTENT_GOALS,
  SOCIAL_PUBLISH_PLATFORMS,
  buildDirectPublishUrl,
  buildMultiChannelPublishPackage,
  catalogConversationsForStudio,
  dismissContentFlag,
  loadContentStudioState,
  markContentReviewed,
  recordStudioPublishedChannel,
} from '../../services/mayaContentCreationStudio';
import {
  CLIP_SCRIPT_TONES,
  createClipProject,
} from '../../services/mayaClipStudio';
import {
  enqueueAutopilotAvatarCampaign,
  stageClipForAutopilot,
} from '../../services/clipStudioLibrary';
import {
  DIRECTOR_STYLE_PRESETS,
  compileBlueprintToClipProject,
  deleteSmartPlaylist,
  detectContentGapsFromConversations,
  evaluateSmartPlaylist,
  generateDirectedBlueprint,
  generateDirectedSeries,
  loadSmartPlaylists,
  saveBlueprintToClipVaultAndAutopilot,
  saveSmartPlaylist,
  searchUnifiedContentVault,
  syncBlueprintPronunciations,
  updateClipCatalogMetadata,
} from '../../services/mayaClipCatalogDirector';
import MayaConvoVideoStudio from './MayaConvoVideoStudio';

function normalizeWidgetMessagesToCanonical(messages = []) {
  return (messages || []).map((m) => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: String(m.text || m.content || ''),
    ...(m.imageDataUri ? { imageDataUri: m.imageDataUri } : {}),
    ...(Array.isArray(m.attachments) ? { attachments: m.attachments } : {}),
    timestamp: m.timestamp,
  }));
}

export default function MayaContentStudioPanel({
  initialTab = 'notifications',
  initialSelectedIndices = null,
  activeConversationId,
  activeMessages = [],
  siteName = 'sentAIent',
  websiteUrl = 'https://sentaient.com',
  avatarName = 'Maya AI',
  avatarUrl = '/avatars/vrm1-sample.vrm',
  avatarCustomization = null,
  onChangeAvatarUrl,
  onChangeAvatarCustomization,
  onTriggerExpression,
  onTriggerMovement,
  onPreviewSpeak,
  siteHistoryAllowed = true,
  historyEnabled = true,
  isExternalClient = false,
  onToggleHistoryEnabled,
  onSelectConversation,
  onNewConversation,
  onOpenClipStudioWithScript,
  onOpenClipStudioWithBlueprint,
  onOpenClipStudioProject,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'notifications');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [studioState, setStudioState] = useState(() => loadContentStudioState());
  const [storedConvs, setStoredConvs] = useState(() => getWidgetConversations());
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultQuery, setVaultQuery] = useState('');
  const [vaultFacet, setVaultFacet] = useState('all');
  const [vaultRevision, setVaultRevision] = useState(0);
  const [directorStyle, setDirectorStyle] = useState('friendly_explainer');
  const [directorTone, setDirectorTone] = useState('casual');
  const [directorTopicOverride, setDirectorTopicOverride] = useState('');
  const [activeBlueprint, setActiveBlueprint] = useState(null);
  const [activeSeries, setActiveSeries] = useState([]);
  const [showDirectorPanel, setShowDirectorPanel] = useState(false);
  const [playlists, setPlaylists] = useState(() => loadSmartPlaylists());
  const [editingKwItemId, setEditingKwItemId] = useState(null);
  const [newKwInput, setNewKwInput] = useState('');
  const [selectedConvId, setSelectedConvId] = useState('');
  const [goal, setGoal] = useState('promote_business');
  const [toneId, setToneId] = useState('original');
  const [brandName, setBrandName] = useState(siteName || 'sentAIent');
  const [targetUrl, setTargetUrl] = useState(websiteUrl || 'https://sentaient.com');
  const [ctaText, setCtaText] = useState('');
  const [channelTab, setChannelTab] = useState('social');
  const [socialPlatform, setSocialPlatform] = useState('x');
  const [copiedKey, setCopiedKey] = useState(null);
  const [editedSocialText, setEditedSocialText] = useState('');
  const [editedSmsText, setEditedSmsText] = useState('');

  const refreshData = () => {
    setStoredConvs(getWidgetConversations());
    setStudioState(loadContentStudioState());
    setPlaylists(loadSmartPlaylists());
    setVaultRevision((r) => r + 1);
  };

  useEffect(() => {
    refreshData();
  }, [activeConversationId, activeMessages.length]);

  const allAvailableConvs = useMemo(() => {
    const normalized = storedConvs.map((c) => ({
      ...c,
      messages: normalizeWidgetMessagesToCanonical(c.messages),
    }));
    const activeCanon = normalizeWidgetMessagesToCanonical(activeMessages);
    if (
      activeCanon.length > 0 &&
      !normalized.some((c) => c.id === (activeConversationId || 'widget_active_session'))
    ) {
      normalized.unshift({
        id: activeConversationId || 'widget_active_session',
        title: activeCanon.find((m) => m.role === 'user')?.content?.slice(0, 48) || 'Current Session',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: activeCanon,
      });
    }
    return normalized;
  }, [storedConvs, activeConversationId, activeMessages]);

  const catalog = useMemo(
    () => catalogConversationsForStudio(allAvailableConvs, studioState),
    [allAvailableConvs, studioState]
  );

  const vaultSearch = useMemo(
    () =>
      searchUnifiedContentVault(
        vaultQuery,
        {
          conversations: allAvailableConvs,
          includeTemplates: true,
        },
        { sourceType: vaultFacet }
      ),
    [vaultQuery, allAvailableConvs, vaultFacet, vaultRevision]
  );

  const contentGaps = useMemo(
    () => detectContentGapsFromConversations(allAvailableConvs),
    [allAvailableConvs, vaultRevision]
  );

  const handleLaunchDirector = (topic, opts = {}) => {
    const clean = String(topic || vaultQuery || 'Product Capabilities').trim();
    const style = opts.style || directorStyle;
    const tone = opts.tone || directorTone;
    setDirectorTopicOverride(clean);
    setShowDirectorPanel(true);
    if (opts.series) {
      const series = generateDirectedSeries(clean, { toneId: tone, brandName });
      setActiveSeries(series);
      setActiveBlueprint(series[0] || null);
      notify({ message: `3-Part Mini-Series ready for "${clean}"`, tone: 'success' });
    } else {
      const bp = generateDirectedBlueprint(clean, {
        stylePreset: style,
        toneId: tone,
        brandName,
      });
      setActiveSeries([]);
      setActiveBlueprint(bp);
    }
  };

  const handleLoadBlueprintOrItem = (bpOrItem) => {
    if (bpOrItem && bpOrItem.beats) {
      if (onOpenClipStudioWithBlueprint) {
        onOpenClipStudioWithBlueprint(bpOrItem);
        return;
      }
      if (onOpenClipStudioWithScript) {
        const proj = compileBlueprintToClipProject(bpOrItem, { avatarName, avatarUrl });
        onOpenClipStudioWithScript(proj.script, proj.title);
      }
      return;
    }
    if (bpOrItem?.rawClip && onOpenClipStudioWithBlueprint) {
      const bpBase = generateDirectedBlueprint(bpOrItem.rawClip.title, {
        stylePreset: directorStyle,
        toneId: bpOrItem.rawClip.scriptTone || 'casual',
        brandName,
      });
      onOpenClipStudioWithBlueprint({
        ...bpBase,
        title: bpOrItem.rawClip.title,
        script: bpOrItem.rawClip.script,
        cleanSpokenScript: bpOrItem.rawClip.script,
        keywords: bpOrItem.keywords || bpBase.keywords,
        terminology: bpOrItem.terminology || bpBase.terminology,
        oneLiner: bpOrItem.oneLiner || bpBase.oneLiner,
        synopsis: bpOrItem.synopsis || bpBase.synopsis,
        takeaways: bpOrItem.takeaways || bpBase.takeaways,
        cameraPlan: {
          ...bpBase.cameraPlan,
          aspectRatio: bpOrItem.rawClip.aspectRatio || bpBase.cameraPlan.aspectRatio,
          openingFraming: bpOrItem.rawClip.cameraFraming || bpBase.cameraPlan.openingFraming,
        },
        choreographyPlan: {
          ...bpBase.choreographyPlan,
          actionCues: bpOrItem.rawClip.actions?.length ? bpOrItem.rawClip.actions : bpBase.choreographyPlan.actionCues,
          emojiEvents: bpOrItem.rawClip.emojis?.length ? bpOrItem.rawClip.emojis : bpBase.choreographyPlan.emojiEvents,
        },
      });
      return;
    }
    if (onOpenClipStudioWithScript && bpOrItem) {
      onOpenClipStudioWithScript(bpOrItem.script, bpOrItem.title);
    }
  };

  const handleSaveDirected = (bps) => {
    const list = Array.isArray(bps) ? bps : [bps];
    list.filter(Boolean).forEach((bp) => {
      saveBlueprintToClipVaultAndAutopilot(bp, {
        brandName,
        websiteUrl: targetUrl,
        avatarName,
        avatarUrl,
      });
    });
    setVaultRevision((r) => r + 1);
    notify({
      message: isExternalClient
        ? `Saved ${list.length > 1 ? `${list.length}-part series` : `"${list[0]?.title}"`} to Clip Vault!`
        : `Saved ${list.length > 1 ? `${list.length}-part series` : `"${list[0]?.title}"`} to Clip Vault & Autopilot!`,
      tone: 'success',
    });
  };

  useEffect(() => {
    if (selectedConvId && allAvailableConvs.some((c) => c.id === selectedConvId)) return;
    const pref = catalog.promisingCatalog[0]?.conversation.id || allAvailableConvs[0]?.id || '';
    setSelectedConvId(pref);
  }, [selectedConvId, allAvailableConvs, catalog.promisingCatalog]);

  const selectedItem = useMemo(
    () => catalog.allCataloged.find((item) => item.conversation.id === selectedConvId) || catalog.allCataloged[0] || null,
    [catalog.allCataloged, selectedConvId]
  );

  const selectedConv = selectedItem?.conversation || null;

  useEffect(() => {
    if (selectedItem?.review?.primaryGoal) {
      setGoal(selectedItem.review.primaryGoal);
    }
  }, [selectedConv?.id]);

  const publishPkg = useMemo(() => {
    if (!selectedConv) return null;
    return buildMultiChannelPublishPackage(selectedConv, {
      goal,
      toneId,
      brandName,
      ctaText: ctaText || undefined,
      websiteUrl: targetUrl,
      avatarName,
    });
  }, [selectedConv, goal, toneId, brandName, ctaText, targetUrl, avatarName]);

  useEffect(() => {
    if (!publishPkg) return;
    setEditedSocialText(publishPkg.social.posts[socialPlatform] || '');
  }, [publishPkg, socialPlatform]);

  useEffect(() => {
    if (!publishPkg) return;
    setEditedSmsText(publishPkg.sms.message);
  }, [publishPkg]);

  const filteredConvs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog.allCataloged;
    return catalog.allCataloged.filter(
      (item) =>
        (item.conversation.title || '').toLowerCase().includes(q) ||
        item.review.suggestedTitle.toLowerCase().includes(q) ||
        (item.conversation.messages || []).some((m) => (m.content || '').toLowerCase().includes(q))
    );
  }, [catalog.allCataloged, searchQuery]);

  const handleCopy = async (text, key, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
      notify({ message: `${label} copied to clipboard`, tone: 'success' });
    } catch {
      notify({ message: 'Clipboard copy unavailable — select and copy manually', tone: 'error' });
    }
  };

  const handleDownload = (text, filename, mimeType) => {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const recordChannel = (convId, ch) => {
    recordStudioPublishedChannel(convId, ch);
    recordWidgetPublishedChannel(convId, ch, goal);
    refreshData();
  };

  const handleStageAutopilot = (pkg = publishPkg, conv = selectedConv) => {
    if (!pkg || !conv) return;
    const project = createClipProject({
      title: pkg.videoScript.title,
      script: pkg.videoScript.script,
      baseScript: pkg.videoScript.script,
      scriptTone: pkg.toneId,
      avatarName,
      avatarUrl,
      durationSec: pkg.videoScript.estimatedSeconds,
    });
    stageClipForAutopilot({
      project,
      brand: pkg.brandName,
      campaignTitle: pkg.title,
      channelId: 'social_short',
    });
    enqueueAutopilotAvatarCampaign({
      status: 'draft',
      title: pkg.title,
      brand: pkg.brandName,
      avatarName,
      avatarUrl,
      roleId: 'spokesperson',
      channelId: 'social_short',
      aspectRatio: '9:16',
      script: pkg.videoScript.script,
      emailSubject: pkg.email.subject,
      shareUrl: pkg.websiteUrl,
      hasVideoBlob: false,
      projectSnapshot: project,
    });
    recordChannel(conv.id, 'Autopilot');
    notify({ message: `Staged "${pkg.title}" in Autopilot Studio!`, tone: 'success' });
  };

  return (
    <div
      data-testid="widget-content-studio-panel"
      className="flex-1 min-h-0 flex flex-col overflow-hidden border-b border-white/10 bg-[#0b1328] text-white text-xs"
    >
      {/* Header Bar */}
      <div className="px-3 py-2.5 border-b border-cyan-400/20 bg-slate-950/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="font-mono font-bold text-cyan-200 text-xs">History &amp; Content Studio</span>
        </div>

        <div className="flex items-center gap-1.5">
          {siteHistoryAllowed ? (
            <button
              type="button"
              data-testid="widget-history-toggle"
              onClick={() => {
                const next = !historyEnabled;
                setWidgetConversationHistoryEnabled(next);
                onToggleHistoryEnabled?.(next);
                notify({
                  message: next
                    ? 'Conversation history enabled'
                    : 'History paused — new messages stay temporary',
                  tone: 'info',
                });
              }}
              className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold cursor-pointer ${
                historyEnabled
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
              }`}
            >
              History: {historyEnabled ? 'ON' : 'OFF'}
            </button>
          ) : (
            <span className="px-2 py-0.5 rounded-md border border-slate-700 bg-slate-900 text-slate-400 text-[10px] font-mono">
              History Disabled by Site
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold cursor-pointer"
          >
            <Check className="w-3 h-3" /> Done
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-3 py-2 border-b border-white/10 bg-slate-950/40 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('notifications')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'notifications'
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Bell className="w-3 h-3 text-amber-300" />
          Flagged
          {catalog.unreadCount > 0 && (
            <span className="px-1.5 rounded-full bg-rose-500 text-white text-[9px]">{catalog.unreadCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'history'
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <History className="w-3 h-3" />
          Convos ({catalog.allCataloged.length})
        </button>

        <button
          type="button"
          data-testid="widget-studio-tab-vault"
          onClick={() => setActiveTab('vault')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'vault'
              ? 'bg-purple-500/25 border-purple-400 text-purple-200'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <FolderSearch className="w-3 h-3 text-purple-300" />
          Clip Vault ({vaultSearch.items.length})
        </button>

        <button
          type="button"
          data-testid="widget-studio-tab-video"
          onClick={() => setActiveTab('video_studio')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'video_studio'
              ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Clapperboard className="w-3 h-3 text-fuchsia-300" />
          Video &amp; Remix
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('publisher')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'publisher'
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Send className="w-3 h-3" />
          Publish
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {activeTab === 'notifications' && (
          catalog.promisingCatalog.length === 0 ? (
            <div className="text-center py-8 px-3 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 space-y-2">
              <Sparkles className="w-7 h-7 mx-auto text-cyan-400/70" />
              <div className="font-mono font-bold text-white">No Flagged Content Yet</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Substantive Q&amp;A sessions are automatically scored and flagged here so you can publish directly to Social, Website, Blog, Email &amp; SMS.
              </p>
            </div>
          ) : (
            catalog.promisingCatalog.map((item) => {
              const quickPkg = buildMultiChannelPublishPackage(item.conversation, {
                goal: item.review.primaryGoal,
                toneId,
                brandName,
                websiteUrl: targetUrl,
                avatarName,
              });
              return (
                <div
                  key={item.conversation.id}
                  className={`rounded-xl border p-3 space-y-2 ${
                    item.isUnreadFlag ? 'bg-cyan-950/35 border-cyan-400/50' : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.isUnreadFlag && (
                          <span className="px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-300 border border-rose-400/40 text-[9px] font-mono font-bold">
                            FLAGGED
                          </span>
                        )}
                        <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[9px] font-mono font-bold">
                          ★ {item.review.overallScore}/100
                        </span>
                      </div>
                      <div className="font-bold text-white truncate">{item.review.suggestedTitle}</div>
                      <div className="text-[10px] text-cyan-300 font-mono">{item.review.flagReason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        dismissContentFlag(item.conversation.id);
                        refreshData();
                      }}
                      className="p-1 text-slate-400 hover:text-rose-300 cursor-pointer"
                      title="Dismiss flag"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-[11px] text-cyan-100 italic bg-slate-950/70 border-l-2 border-cyan-400 px-2.5 py-1.5 rounded-r">
                    &ldquo;{item.review.bestQuote}&rdquo;
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(item.conversation.id);
                        markContentReviewed(item.conversation.id);
                        refreshData();
                        setActiveTab('publisher');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      Publish Multi-Channel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(item.conversation.id);
                        markContentReviewed(item.conversation.id);
                        refreshData();
                        setActiveTab('video_studio');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-fuchsia-500/25 border border-fuchsia-400/40 text-fuchsia-200 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Clapperboard className="w-3 h-3" />
                      Video &amp; Remix
                    </button>
                    {onOpenClipStudioWithScript && (
                      <button
                        type="button"
                        onClick={() => {
                          recordChannel(item.conversation.id, 'Clip Studio');
                          onClose();
                          onOpenClipStudioWithScript(quickPkg.videoScript.script, quickPkg.videoScript.title);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-purple-500/25 border border-purple-400/40 text-purple-200 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        <Film className="w-3 h-3" />
                        Clip Studio
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleStageAutopilot(quickPkg, item.conversation)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Rocket className="w-3 h-3" />
                      Autopilot
                    </button>
                  </div>
                </div>
              );
            })
          )
        )}

        {activeTab === 'history' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-cyan-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search conversation history..."
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-[11px] text-white"
                />
              </div>
              {onNewConversation && (
                <button
                  type="button"
                  onClick={() => {
                    onNewConversation();
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  New
                </button>
              )}
              {storedConvs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearAllWidgetConversations();
                    refreshData();
                    notify({ message: 'Widget history cleared', tone: 'info' });
                  }}
                  className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 cursor-pointer"
                  title="Clear all saved conversations"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {filteredConvs.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-[11px] font-mono">
                No conversations saved yet.
              </div>
            ) : (
              filteredConvs.map((item) => (
                <div
                  key={item.conversation.id}
                  className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5">
                      {item.conversation.pinned && <Pin className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
                      <span className="font-bold text-white truncate">
                        {item.conversation.title || item.review.suggestedTitle}
                      </span>
                      <span className="text-[9px] font-mono px-1.5 rounded bg-slate-800 text-cyan-300">
                        ★{item.review.overallScore}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          togglePinWidgetConversation(item.conversation.id);
                          refreshData();
                        }}
                        className="p-1 text-slate-400 hover:text-amber-300 cursor-pointer"
                        title="Pin conversation"
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                      {onSelectConversation && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectConversation(item.conversation.id);
                            onClose();
                          }}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-slate-200 cursor-pointer"
                        >
                          Load
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedConvId(item.conversation.id);
                          setActiveTab('video_studio');
                        }}
                        className="px-2 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-400/40 text-[10px] font-mono font-bold text-fuchsia-200 cursor-pointer"
                      >
                        Video
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedConvId(item.conversation.id);
                          setActiveTab('publisher');
                        }}
                        className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-mono font-bold text-cyan-200 cursor-pointer"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteWidgetConversation(item.conversation.id);
                          refreshData();
                        }}
                        className="p-1 text-slate-400 hover:text-rose-300 cursor-pointer"
                        title="Delete conversation"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 line-clamp-1">{item.review.bestQuote}</div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'vault' && (
          <div className="space-y-3">
            {/* Search & Filters */}
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-purple-500/25 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-purple-300 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    data-testid="widget-vault-search-input"
                    value={vaultQuery}
                    onChange={(e) => setVaultQuery(e.target.value)}
                    placeholder="Search keyword or term (ROI, CAPEX, SaaS...)"
                    className="w-full pl-8 pr-6 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                  />
                  {vaultQuery && (
                    <button
                      type="button"
                      onClick={() => setVaultQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  data-testid="widget-vault-open-director-btn"
                  onClick={() => handleLaunchDirector(vaultQuery || directorTopicOverride || 'Product Capabilities')}
                  className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Wand2 className="w-3 h-3" /> Direct Script
                </button>
                {vaultQuery.trim().length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = saveSmartPlaylist(vaultQuery.trim().slice(0, 28), vaultQuery.trim());
                      setPlaylists(next);
                      notify({ message: `Saved smart playlist "${vaultQuery.trim()}"`, tone: 'success' });
                    }}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-cyan-300 text-[10px] font-mono cursor-pointer"
                  >
                    + Playlist
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'recorded_clip', label: 'Clips' },
                  { id: 'autopilot_campaign', label: 'Autopilot' },
                  { id: 'flagged_conversation', label: 'Convos' },
                  { id: 'script_template', label: 'Templates' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setVaultFacet(f.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                      vaultFacet === f.id
                        ? 'bg-purple-500/25 border-purple-400 text-purple-200 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {vaultSearch.matchedTerminology.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {vaultSearch.matchedTerminology.map((t) => (
                    <span
                      key={t.term}
                      className="px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-400/30 text-[9px] font-mono text-purple-200"
                    >
                      {t.term}: {t.definition.slice(0, 42)}…
                    </span>
                  ))}
                </div>
              )}

              {vaultSearch.allKnownTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <Tag className="w-3 h-3 text-slate-500" />
                  {vaultSearch.allKnownTags.slice(0, 10).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setVaultQuery(tag)}
                      className="px-1.5 py-0.2 rounded bg-slate-950 border border-slate-800 text-[9px] font-mono text-slate-300 hover:border-purple-400/50 cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Smart Living Playlists */}
            {playlists.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {playlists.map((pl) => {
                  const count = evaluateSmartPlaylist(pl, {
                    conversations: allAvailableConvs,
                  }).items.length;
                  return (
                    <div
                      key={pl.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setVaultQuery(pl.query);
                          setVaultFacet('all');
                        }}
                        className="text-cyan-200 hover:text-white cursor-pointer"
                      >
                        {pl.name} ({count})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlaylists(deleteSmartPlaylist(pl.id))}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Gap Radar */}
            {contentGaps.length > 0 && (
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-1.5">
                <div className="text-[10px] font-mono font-bold text-amber-300">
                  Gap Radar ({contentGaps.length} unfilmed topics from conversations)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {contentGaps.slice(0, 3).map((gap) => (
                    <button
                      key={gap.topic}
                      type="button"
                      onClick={() => {
                        setVaultQuery(gap.topic);
                        handleLaunchDirector(gap.topic);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-950 border border-amber-400/30 text-[10px] font-mono text-amber-100 cursor-pointer"
                    >
                      &ldquo;{gap.topic}&rdquo; • Auto-Direct →
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Zero-Gap AI Director Workbench */}
            {(vaultSearch.hasGap || showDirectorPanel || activeBlueprint) && (
              <div
                data-testid="widget-zero-gap-director-panel"
                className="p-3 rounded-xl bg-gradient-to-br from-purple-950/60 via-slate-900 to-cyan-950/40 border border-purple-400/40 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-purple-200 flex items-center gap-1.5">
                    <Clapperboard className="w-3.5 h-3.5 text-purple-300" />
                    {vaultSearch.hasGap
                      ? `Zero-Gap Director — No clip for "${vaultQuery}"`
                      : `AI Director — "${directorTopicOverride || vaultQuery || 'Spotlight'}"`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDirectorPanel(false);
                      setActiveBlueprint(null);
                      setActiveSeries([]);
                    }}
                    className="text-[10px] font-mono text-slate-400 hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <select
                    value={directorStyle}
                    onChange={(e) => setDirectorStyle(e.target.value)}
                    className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] text-white"
                  >
                    {DIRECTOR_STYLE_PRESETS.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label} ({st.aspectRatio})
                      </option>
                    ))}
                  </select>
                  <select
                    value={directorTone}
                    onChange={(e) => setDirectorTone(e.target.value)}
                    className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] text-white"
                  >
                    {CLIP_SCRIPT_TONES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleLaunchDirector(directorTopicOverride || vaultQuery || 'Product Showcase')}
                    className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[10px] font-mono font-bold cursor-pointer"
                  >
                    Direct Single Video
                  </button>
                  <button
                    type="button"
                    data-testid="widget-director-series-btn"
                    onClick={() => handleLaunchDirector(directorTopicOverride || vaultQuery || 'Product Showcase', { series: true })}
                    className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-mono font-bold cursor-pointer"
                  >
                    3-Part Mini-Series
                  </button>
                </div>

                {activeSeries.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1">
                    {activeSeries.map((part, idx) => (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => setActiveBlueprint(part)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                          activeBlueprint?.id === part.id
                            ? 'bg-cyan-500/25 border-cyan-400 text-white font-bold'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        Pt {idx + 1} ({part.cameraPlan.aspectRatio})
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleSaveDirected(activeSeries)}
                      className="ml-auto px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-mono font-bold cursor-pointer"
                    >
                      {isExternalClient ? 'Save All 3' : 'Save All 3 to Autopilot'}
                    </button>
                  </div>
                )}

                {(() => {
                  const previewBp =
                    activeBlueprint ||
                    (vaultQuery.trim().length > 1
                      ? generateDirectedBlueprint(vaultQuery.trim(), {
                          stylePreset: directorStyle,
                          toneId: directorTone,
                          brandName,
                        })
                      : null);
                  if (!previewBp) return null;
                  return (
                    <div className="p-2.5 rounded-lg bg-slate-950/90 border border-purple-500/30 space-y-2">
                      <div className="font-bold text-white text-xs">{previewBp.title}</div>
                      <p className="text-[11px] text-cyan-200">{previewBp.oneLiner}</p>
                      <div className="text-[10px] text-slate-300 font-mono">
                        Cam: {previewBp.cameraPlan.shotProgression} • Wardrobe: {previewBp.castingPlan.recommendedOutfitLabel}
                      </div>
                      <div className="space-y-1 max-h-28 overflow-y-auto">
                        {previewBp.beats.map((b, i) => (
                          <div key={b.label + i} className="p-1.5 rounded bg-slate-900 border border-slate-800 text-[10px]">
                            <span className="font-mono text-purple-300">
                              [{b.startSec}s {b.label} | {b.expression}/{b.movement}]
                            </span>{' '}
                            <span className="text-slate-200">{b.spokenText}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const added = syncBlueprintPronunciations(previewBp.pronunciationRules);
                            notify({ message: `Synced ${added} pronunciation rules!`, tone: 'success' });
                          }}
                          className="px-2 py-1 rounded bg-slate-800 text-emerald-300 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" /> Sync Pronunciations
                        </button>
                        <button
                          type="button"
                          data-testid="widget-director-save-btn"
                          onClick={() => handleSaveDirected(previewBp)}
                          className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Rocket className="w-3 h-3" />
                          {isExternalClient ? 'Save to Clip Vault' : 'Save to Autopilot'}
                        </button>
                        <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(item.conversation.id);
                        markContentReviewed(item.conversation.id);
                        refreshData();
                        setActiveTab('video_studio');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-fuchsia-500/25 border border-fuchsia-400/40 text-fuchsia-200 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Clapperboard className="w-3 h-3" />
                      Video &amp; Remix
                    </button>
                    {onOpenClipStudioWithScript && (
                          <button
                            type="button"
                            onClick={() => handleLoadBlueprintOrItem(previewBp)}
                            className="ml-auto px-2.5 py-1 rounded bg-gradient-to-r from-purple-500 to-cyan-500 text-white text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Film className="w-3 h-3" /> Load in Clip Studio
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Matching Vault Items */}
            <div className="space-y-2">
              {vaultSearch.items.map((item) => (
                <div
                  key={item.id}
                  data-testid="widget-vault-result-card"
                  className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-200 text-[9px] font-mono uppercase">
                          {item.sourceType}
                        </span>
                        <span className="font-bold text-white text-[11px] truncate">{item.title}</span>
                        {item.aspectRatio && (
                          <span className="px-1 rounded bg-slate-800 text-slate-300 text-[9px] font-mono">
                            {item.aspectRatio}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-cyan-100 line-clamp-1">{item.oneLiner}</p>
                      <p className="text-[10px] text-slate-400 line-clamp-2">{item.synopsis}</p>
                    </div>
                  </div>

                  {editingKwItemId === item.id && item.rawClip && (
                    <div className="flex items-center gap-1.5">
                      <input
                        value={newKwInput}
                        onChange={(e) => setNewKwInput(e.target.value)}
                        placeholder="Add keyword..."
                        className="flex-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[10px] text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const kw = newKwInput.trim().toLowerCase();
                          if (!kw) return;
                          updateClipCatalogMetadata(item.rawClip.id, {
                            keywords: Array.from(new Set([...(item.keywords || []), kw])),
                          });
                          setEditingKwItemId(null);
                          setNewKwInput('');
                          setVaultRevision((r) => r + 1);
                          notify({ message: `Added keyword "${kw}"`, tone: 'success' });
                        }}
                        className="px-2 py-1 rounded bg-cyan-500 text-slate-950 text-[10px] font-mono font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                    <div className="flex flex-wrap gap-1">
                      {item.keywords.slice(0, 6).map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => setVaultQuery(kw)}
                          className="px-1.5 py-0.2 rounded bg-slate-950 border border-slate-800 text-[9px] font-mono text-slate-300 cursor-pointer"
                        >
                          #{kw}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      {item.sourceType === 'recorded_clip' && item.rawClip && (
                        <button
                          type="button"
                          onClick={() => setEditingKwItemId(editingKwItemId === item.id ? null : item.id)}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-[9px] font-mono text-slate-200 cursor-pointer"
                        >
                          +Tag
                        </button>
                      )}
                      <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(item.conversation.id);
                        markContentReviewed(item.conversation.id);
                        refreshData();
                        setActiveTab('video_studio');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-fuchsia-500/25 border border-fuchsia-400/40 text-fuchsia-200 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Clapperboard className="w-3 h-3" />
                      Video &amp; Remix
                    </button>
                    {onOpenClipStudioWithScript && (
                        <button
                          type="button"
                          onClick={() => handleLoadBlueprintOrItem(item)}
                          className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px] font-mono font-bold cursor-pointer"
                        >
                          Load
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const bpLike = generateDirectedBlueprint(item.title, {
                            stylePreset: directorStyle,
                            toneId: directorTone,
                            brandName,
                          });
                          bpLike.script = item.script;
                          bpLike.cleanSpokenScript = item.script;
                          bpLike.oneLiner = item.oneLiner;
                          bpLike.synopsis = item.synopsis;
                          bpLike.keywords = item.keywords;
                          bpLike.terminology = item.terminology;
                          handleSaveDirected(bpLike);
                        }}
                        className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10px] font-mono font-bold cursor-pointer"
                      >
                        {isExternalClient ? 'Save Vault' : 'Autopilot'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'publisher' && (
          !selectedConv || !publishPkg ? (
            <div className="text-center py-8 text-slate-400 font-mono text-[11px]">
              Chat with {avatarName} first to generate multi-channel content.
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={selectedConv.id}
                  onChange={(e) => setSelectedConvId(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                >
                  {catalog.allCataloged.map((item) => (
                    <option key={item.conversation.id} value={item.conversation.id}>
                      [★{item.review.overallScore}] {item.conversation.title || item.review.suggestedTitle}
                    </option>
                  ))}
                </select>
                <select
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                >
                  {CONTENT_GOALS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.shortLabel}
                    </option>
                  ))}
                </select>
                <select
                  value={toneId}
                  onChange={(e) => setToneId(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                >
                  {CLIP_SCRIPT_TONES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.emoji} {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Brand name"
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                />
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  placeholder="Custom CTA (optional)"
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                />
              </div>

              {/* Channel Pills */}
              <div className="flex flex-wrap gap-1 border-b border-white/10 pb-2">
                {[
                  ['social', 'Social', Share2],
                  ['website', 'Website', Globe],
                  ['blog', 'Blog', BookOpen],
                  ['email', 'Email', Mail],
                  ['sms', 'SMS', MessageSquare],
                  ['video', 'Video', Video],
                ].map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setChannelTab(id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 border cursor-pointer ${
                      channelTab === id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                  </button>
                ))}
              </div>

              {channelTab === 'social' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {SOCIAL_PUBLISH_PLATFORMS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSocialPlatform(p.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                          socialPlatform === p.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {p.shortLabel}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={editedSocialText}
                    onChange={(e) => setEditedSocialText(e.target.value)}
                    rows={5}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-cyan-400/30 text-[11px] text-white"
                  />
                  <div className="flex flex-wrap gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => handleCopy(editedSocialText, 'w-soc', 'Social post')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedKey === 'w-soc' ? 'Copied!' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        recordChannel(selectedConv.id, socialPlatform);
                        const url = buildDirectPublishUrl(socialPlatform, publishPkg);
                        window.open(url, '_blank', 'noopener,noreferrer');
                      }}
                      className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Post Directly
                    </button>
                  </div>
                </div>
              )}

              {channelTab === 'website' && (
                <div className="space-y-2">
                  <pre className="max-h-36 overflow-auto p-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-cyan-200 font-mono whitespace-pre-wrap">
                    {publishPkg.website.embedSnippet}
                  </pre>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        recordChannel(selectedConv.id, 'Website');
                        handleCopy(publishPkg.website.embedSnippet, 'w-web', 'Website embed HTML');
                      }}
                      className="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy HTML + FAQ Schema
                    </button>
                  </div>
                </div>
              )}

              {channelTab === 'blog' && (
                <div className="space-y-2">
                  <pre className="max-h-36 overflow-auto p-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-slate-200 font-mono whitespace-pre-wrap">
                    {publishPkg.blog.markdown}
                  </pre>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        recordChannel(selectedConv.id, 'Blog');
                        handleCopy(publishPkg.blog.markdown, 'w-blog', 'Blog Markdown');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy .MD
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        recordChannel(selectedConv.id, 'Blog');
                        handleDownload(publishPkg.blog.markdown, `${publishPkg.blog.slug}.md`, 'text/markdown');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" /> Download .MD
                    </button>
                  </div>
                </div>
              )}

              {channelTab === 'email' && (
                <div className="space-y-2">
                  <div className="text-[11px] bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <strong className="text-cyan-300">Subject:</strong> {publishPkg.email.subject}
                  </div>
                  <pre className="max-h-32 overflow-auto p-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-slate-200 font-mono whitespace-pre-wrap">
                    {publishPkg.email.plainText}
                  </pre>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        recordChannel(selectedConv.id, 'Email');
                        handleCopy(publishPkg.email.plainText, 'w-email', 'Email body');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                    <a
                      href={publishPkg.email.mailtoUrl}
                      onClick={() => recordChannel(selectedConv.id, 'Email')}
                      className="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 font-mono font-bold text-[10px] flex items-center gap-1"
                    >
                      <Mail className="w-3 h-3" /> Open Email App
                    </a>
                  </div>
                </div>
              )}

              {channelTab === 'sms' && (
                <div className="space-y-2">
                  <textarea
                    value={editedSmsText}
                    onChange={(e) => setEditedSmsText(e.target.value)}
                    rows={3}
                    className="w-full p-2 rounded-lg bg-slate-950 border border-cyan-400/30 text-[11px] text-white"
                  />
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-emerald-300">{editedSmsText.length}/320 chars</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          recordChannel(selectedConv.id, 'SMS');
                          handleCopy(editedSmsText, 'w-sms', 'SMS text');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
                      >
                        Copy SMS
                      </button>
                      <a
                        href={`sms:?&body=${encodeURIComponent(editedSmsText)}`}
                        onClick={() => recordChannel(selectedConv.id, 'SMS')}
                        className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                      >
                        Send SMS
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {channelTab === 'video' && (
                <div className="space-y-2">
                  <pre className="p-2.5 rounded-lg bg-slate-950 border border-purple-400/30 text-[11px] text-purple-100 whitespace-pre-wrap">
                    {publishPkg.videoScript.script}
                  </pre>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleStageAutopilot(publishPkg, selectedConv)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Rocket className="w-3 h-3" /> Autopilot
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(item.conversation.id);
                        markContentReviewed(item.conversation.id);
                        refreshData();
                        setActiveTab('video_studio');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-fuchsia-500/25 border border-fuchsia-400/40 text-fuchsia-200 font-mono font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Clapperboard className="w-3 h-3" />
                      Video &amp; Remix
                    </button>
                    {onOpenClipStudioWithScript && (
                      <button
                        type="button"
                        onClick={() => {
                          recordChannel(selectedConv.id, 'Clip Studio');
                          onClose();
                          onOpenClipStudioWithScript(publishPkg.videoScript.script, publishPkg.videoScript.title);
                        }}
                        className="px-3 py-1 rounded-lg bg-purple-500 text-white text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Film className="w-3 h-3" /> Clip Studio
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        )}
        {activeTab === 'video_studio' && (
          <MayaConvoVideoStudio
            conversations={allAvailableConvs}
            selectedConvId={selectedConvId || activeConversationId || allAvailableConvs[0]?.id || ''}
            onSelectConvId={(id) => setSelectedConvId(id)}
            initialSelectedIndices={initialSelectedIndices}
            brandName={brandName}
            isExternalClient={isExternalClient}
            avatarUrl={avatarUrl}
            avatarCustomization={avatarCustomization}
            onChangeAvatarUrl={onChangeAvatarUrl}
            onChangeAvatarCustomization={onChangeAvatarCustomization}
            onTriggerExpression={onTriggerExpression}
            onTriggerMovement={onTriggerMovement}
            onPreviewSpeak={onPreviewSpeak}
            onRecordedPublish={(convId, ch) => {
              if (convId) recordChannel(convId, ch);
            }}
            onOpenInCapCutTimeline={
              onOpenClipStudioProject
                ? (proj, blob, url) => {
                    onClose?.();
                    onOpenClipStudioProject(proj, blob, url);
                  }
                : undefined
            }
            compact
          />
        )}

      </div>
    </div>
  );
}
