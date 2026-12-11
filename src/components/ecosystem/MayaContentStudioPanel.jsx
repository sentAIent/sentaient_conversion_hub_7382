import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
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
  Trash2,
  Video,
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

function normalizeWidgetMessagesToCanonical(messages = []) {
  return (messages || []).map((m) => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: String(m.text || m.content || ''),
    timestamp: m.timestamp,
  }));
}

export default function MayaContentStudioPanel({
  activeConversationId,
  activeMessages = [],
  siteName = 'sentAIent',
  websiteUrl = 'https://sentaient.com',
  avatarName = 'Maya AI',
  avatarUrl = '/avatars/vrm1-sample.vrm',
  siteHistoryAllowed = true,
  historyEnabled = true,
  onToggleHistoryEnabled,
  onSelectConversation,
  onNewConversation,
  onOpenClipStudioWithScript,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('notifications');
  const [studioState, setStudioState] = useState(() => loadContentStudioState());
  const [storedConvs, setStoredConvs] = useState(() => getWidgetConversations());
  const [searchQuery, setSearchQuery] = useState('');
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
      </div>
    </div>
  );
}
