'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Film,
  Globe,
  History,
  Mail,
  MessageSquare,
  Pin,
  Rocket,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Message } from '@/lib/types';
import {
  clearAllStoredConversations,
  deleteStoredConversation,
  getStoredConversations,
  setConversationHistoryEnabled,
  togglePinConversation,
  type StoredConversation,
} from '@/lib/conversation-store';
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
  restoreContentFlag,
  type CatalogedConversation,
  type ContentGoalId,
  type ContentStudioState,
  type PublishChannelId,
} from '@/lib/content-creation-studio';
import { CLIP_SCRIPT_TONES, createClipProject, type ClipScriptToneId } from '@/lib/avatar-clip-studio';
import { enqueueAutopilotAvatarCampaign, stageClipForAutopilot } from '@/lib/clip-studio-library';
import { recordConversationPublishedChannel } from '@/lib/conversation-store';
import { useToast } from '@/hooks/use-toast';

export type ContentStudioTab = 'notifications' | 'catalog' | 'publisher';

interface ContentCreationStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: ContentStudioTab;
  initialConversationId?: string | null;
  activeConversation?: StoredConversation | null;
  historyEnabled: boolean;
  onToggleHistoryEnabled: (enabled: boolean) => void;
  onSelectConversationInChat: (conversationId: string) => void;
  onAfterClearHistory?: () => void;
  onOpenClipStudioWithScript: (script: string, title: string) => void;
  onOpenBasicExportModal?: () => void;
  avatarName?: string;
  avatarUrl?: string;
}

const CHANNEL_TABS: Array<{ id: PublishChannelId; label: string; icon: React.ReactNode }> = [
  { id: 'social', label: 'Social Media', icon: <Share2 className="w-3.5 h-3.5" /> },
  { id: 'website', label: 'Website Embed', icon: <Globe className="w-3.5 h-3.5" /> },
  { id: 'blog', label: 'Blog Post', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'email', label: 'Email', icon: <Mail className="w-3.5 h-3.5" /> },
  { id: 'sms', label: 'SMS / Text', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  { id: 'video', label: 'Avatar Video', icon: <Video className="w-3.5 h-3.5" /> },
];

export default function ContentCreationStudioModal({
  isOpen,
  onClose,
  initialTab = 'notifications',
  initialConversationId = null,
  activeConversation = null,
  historyEnabled,
  onToggleHistoryEnabled,
  onSelectConversationInChat,
  onAfterClearHistory,
  onOpenClipStudioWithScript,
  onOpenBasicExportModal,
  avatarName = 'Maya AI',
  avatarUrl = '/avatars/avatar-sample-a.vrm',
}: ContentCreationStudioModalProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<ContentStudioTab>(initialTab);
  const [studioState, setStudioState] = useState<ContentStudioState>(() => loadContentStudioState());
  const [storedConversations, setStoredConversations] = useState<StoredConversation[]>([]);

  // Catalog filters
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'promising' | 'pinned' | ContentGoalId>('all');
  const [catalogSort, setCatalogSort] = useState<'score' | 'recent'>('score');

  // Publisher controls
  const [selectedConvId, setSelectedConvId] = useState<string>('');
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [goal, setGoal] = useState<ContentGoalId>('promote_business');
  const [toneId, setToneId] = useState<ClipScriptToneId>('original');
  const [brandName, setBrandName] = useState('sentAIent');
  const [websiteUrl, setWebsiteUrl] = useState('https://sentaient.com');
  const [ctaText, setCtaText] = useState('');
  const [channelTab, setChannelTab] = useState<PublishChannelId>('social');
  const [selectedSocialPlatform, setSelectedSocialPlatform] = useState<string>('x');
  const [blogFormat, setBlogFormat] = useState<'markdown' | 'html'>('markdown');
  const [emailFormat, setEmailFormat] = useState<'plain' | 'html'>('plain');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editedSocialText, setEditedSocialText] = useState<string>('');
  const [editedSmsText, setEditedSmsText] = useState<string>('');

  const refreshData = React.useCallback(() => {
    setStoredConversations(getStoredConversations());
    setStudioState(loadContentStudioState());
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    refreshData();
    setActiveTab(initialTab);
    if (initialConversationId) {
      setSelectedConvId(initialConversationId);
    }
  }, [isOpen, initialTab, initialConversationId, refreshData]);

  // Merge active in-memory conversation in case history is currently paused/disabled
  const allAvailableConversations = useMemo(() => {
    const list = [...storedConversations];
    if (
      activeConversation &&
      activeConversation.messages &&
      activeConversation.messages.length > 0 &&
      !list.some((c) => c.id === activeConversation.id)
    ) {
      list.unshift(activeConversation);
    }
    return list;
  }, [storedConversations, activeConversation]);

  const catalog = useMemo(
    () => catalogConversationsForStudio(allAvailableConversations, studioState),
    [allAvailableConversations, studioState]
  );

  // Pick a default conversation for Publisher
  useEffect(() => {
    if (!isOpen) return;
    if (selectedConvId && allAvailableConversations.some((c) => c.id === selectedConvId)) return;
    const preferred =
      catalog.promisingCatalog[0]?.conversation.id ||
      allAvailableConversations[0]?.id ||
      '';
    setSelectedConvId(preferred);
  }, [isOpen, selectedConvId, allAvailableConversations, catalog.promisingCatalog]);

  const selectedCatalogItem: CatalogedConversation | null = useMemo(() => {
    if (!selectedConvId) return catalog.allCataloged[0] || null;
    return (
      catalog.allCataloged.find((item) => item.conversation.id === selectedConvId) ||
      catalog.allCataloged[0] ||
      null
    );
  }, [catalog.allCataloged, selectedConvId]);

  const selectedConv = selectedCatalogItem?.conversation || null;

  // Reset turn selection & goal default when switching conversation
  useEffect(() => {
    if (!selectedConv) return;
    setSelectedIndices((selectedConv.messages || []).map((_, idx) => idx));
    if (selectedCatalogItem?.review?.primaryGoal) {
      setGoal(selectedCatalogItem.review.primaryGoal);
    }
  }, [selectedConv?.id]);

  const publishPkg = useMemo(() => {
    if (!selectedConv) return null;
    return buildMultiChannelPublishPackage(selectedConv, {
      selectedIndices,
      goal,
      toneId,
      brandName,
      ctaText: ctaText || undefined,
      websiteUrl,
      avatarName,
    });
  }, [selectedConv, selectedIndices, goal, toneId, brandName, ctaText, websiteUrl, avatarName]);

  useEffect(() => {
    if (!publishPkg) return;
    setEditedSocialText(publishPkg.social.posts[selectedSocialPlatform] || '');
  }, [publishPkg, selectedSocialPlatform]);

  useEffect(() => {
    if (!publishPkg) return;
    setEditedSmsText(publishPkg.sms.message);
  }, [publishPkg]);

  const filteredCatalog = useMemo(() => {
    const term = catalogSearch.trim().toLowerCase();
    let list = catalog.allCataloged.filter((item) => {
      if (catalogFilter === 'promising' && !item.review.isPromising) return false;
      if (catalogFilter === 'pinned' && !item.conversation.pinned) return false;
      if (
        catalogFilter !== 'all' &&
        catalogFilter !== 'promising' &&
        catalogFilter !== 'pinned' &&
        item.review.primaryGoal !== catalogFilter
      ) {
        return false;
      }
      if (!term) return true;
      const inTitle = (item.conversation.title || '').toLowerCase().includes(term);
      const inSuggested = item.review.suggestedTitle.toLowerCase().includes(term);
      const inMsgs = (item.conversation.messages || []).some((m: Message) =>
        (m.content || '').toLowerCase().includes(term)
      );
      return inTitle || inSuggested || inMsgs;
    });

    list = [...list].sort((a, b) => {
      if (catalogSort === 'score') {
        return b.review.overallScore - a.review.overallScore;
      }
      return (
        new Date(b.conversation.updatedAt || b.conversation.createdAt).getTime() -
        new Date(a.conversation.updatedAt || a.conversation.createdAt).getTime()
      );
    });
    return list;
  }, [catalog.allCataloged, catalogFilter, catalogSearch, catalogSort]);

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
      toast({ title: 'Copied to Clipboard', description: `${label} is ready to paste.` });
    } catch {
      toast({ title: 'Copy Failed', description: 'Please select and copy manually.' });
    }
  };

  const handleDownloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const markChannelPublished = (channelLabel: string) => {
    if (!selectedConv) return;
    recordStudioPublishedChannel(selectedConv.id, channelLabel);
    recordConversationPublishedChannel(selectedConv.id, channelLabel, goal);
    refreshData();
  };

  const handleDirectSocialPublish = async () => {
    if (!publishPkg) return;
    const platform = SOCIAL_PUBLISH_PLATFORMS.find((p) => p.id === selectedSocialPlatform) || SOCIAL_PUBLISH_PLATFORMS[0];
    const url = buildDirectPublishUrl(platform.id, publishPkg);

    if (platform.id === 'icebreaker' && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(
          'icebreaker_pending_avatar_clip_v1',
          JSON.stringify({
            title: publishPkg.title,
            caption: editedSocialText,
            createdAt: new Date().toISOString(),
          })
        );
      } catch {}
    }

    if (platform.directMode === 'copy-open') {
      await handleCopy(editedSocialText, `social-${platform.id}`, `${platform.name} caption`);
    }

    markChannelPublished(platform.shortLabel);
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    toast({
      title: `Ready to Post on ${platform.name}`,
      description:
        platform.directMode === 'copy-open'
          ? 'Caption copied cleanly and composer opened in a new tab.'
          : 'Pre-filled post composer opened in a new tab.',
    });
  };

  const handleOpenInPublisher = (item: CatalogedConversation) => {
    setSelectedConvId(item.conversation.id);
    markContentReviewed(item.conversation.id);
    setStudioState(loadContentStudioState());
    setActiveTab('publisher');
  };

  const handleStageInAutopilot = (targetPkg = publishPkg, conv = selectedConv) => {
    if (!targetPkg || !conv) return;
    const project = createClipProject({
      title: targetPkg.videoScript.title,
      script: targetPkg.videoScript.script,
      baseScript: targetPkg.videoScript.script,
      scriptTone: targetPkg.toneId,
      avatarName,
      avatarUrl,
      durationSec: targetPkg.videoScript.estimatedSeconds,
    });
    stageClipForAutopilot({
      project,
      brand: targetPkg.brandName,
      campaignTitle: targetPkg.title,
      channelId: 'social_short',
    });
    enqueueAutopilotAvatarCampaign({
      status: 'draft',
      title: targetPkg.title,
      brand: targetPkg.brandName,
      avatarName,
      avatarUrl,
      roleId: 'spokesperson',
      channelId: 'social_short',
      aspectRatio: '9:16',
      script: targetPkg.videoScript.script,
      emailSubject: targetPkg.email.subject,
      shareUrl: targetPkg.websiteUrl,
      hasVideoBlob: false,
      projectSnapshot: project,
    });
    markChannelPublished('Autopilot');
    toast({
      title: 'Staged in Autopilot Studio',
      description: `"${targetPkg.title}" is queued for avatar video production in /autopilot/studio.`,
    });
  };

  const handleSendToClipStudio = (targetPkg = publishPkg) => {
    if (!targetPkg) return;
    markChannelPublished('Clip Studio');
    onClose();
    onOpenClipStudioWithScript(targetPkg.videoScript.script, targetPkg.videoScript.title);
  };

  const toggleHistorySwitch = () => {
    const next = !historyEnabled;
    setConversationHistoryEnabled(next);
    onToggleHistoryEnabled(next);
    toast({
      title: next ? 'Conversation History Enabled' : 'Conversation History Paused',
      description: next
        ? 'All new conversations and turns will automatically save for search and content creation.'
        : 'Incognito mode active: new sessions stay in memory only and will not save to history.',
    });
  };

  const renderScoreBadge = (review: CatalogedConversation['review']) => {
    const colorClass =
      review.tier === 'viral_gold'
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
        : review.tier === 'promising'
        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
        : review.tier === 'useful'
        ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
        : 'bg-slate-800 text-slate-400 border-slate-700';

    const label =
      review.tier === 'viral_gold'
        ? 'Viral Gold'
        : review.tier === 'promising'
        ? 'Promising'
        : review.tier === 'useful'
        ? 'Useful'
        : 'Casual';

    return (
      <span className={cn('px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold', colorClass)}>
        ★ {review.overallScore}/100 • {label}
      </span>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[1060px] max-h-[90vh] flex flex-col bg-slate-950 border border-cyan-400/30 text-white shadow-2xl p-0 overflow-hidden">
        {/* Studio Header */}
        <DialogHeader className="px-5 py-4 border-b border-cyan-400/20 bg-gradient-to-r from-slate-950 via-cyan-950/30 to-slate-950 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="text-lg sm:text-xl font-bold flex items-center gap-2 text-cyan-200 font-mono">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                Content Creation Studio
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-xs mt-0.5">
                Auto-reviews every avatar conversation, flags promising insights, and publishes directly to Social, Website, Blog, Email, SMS & Video.
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleHistorySwitch}
                data-testid="studio-history-toggle"
                className={cn(
                  'px-3 py-1.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-1.5 transition-all',
                  historyEnabled
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25'
                )}
              >
                <History className="w-3.5 h-3.5" />
                History: {historyEnabled ? 'ON' : 'OFF (Paused)'}
              </button>

              {storedConversations.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Clear all saved conversation history? This cannot be undone.')) {
                      clearAllStoredConversations();
                      refreshData();
                      onAfterClearHistory?.();
                      toast({ title: 'History Cleared', description: 'All saved conversations were removed.' });
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-mono flex items-center gap-1"
                  title="Clear all saved conversations"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Primary Studio Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-3">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border transition-all',
                activeTab === 'notifications'
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-sm shadow-cyan-500/20'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
              )}
            >
              <Bell className="w-3.5 h-3.5 text-amber-300" />
              Flagged &amp; Promising
              {catalog.unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                  {catalog.unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border transition-all',
                activeTab === 'catalog'
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
              )}
            >
              <History className="w-3.5 h-3.5" />
              All Convos ({catalog.allCataloged.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('publisher')}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border transition-all',
                activeTab === 'publisher'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
              )}
            >
              <Send className="w-3.5 h-3.5" />
              Multi-Channel Publisher
            </button>
          </div>
        </DialogHeader>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          {!historyEnabled && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs flex items-center justify-between gap-2">
              <span>
                <strong>History Recording is OFF.</strong> New messages stay in temporary memory and will not be saved after you close this tab.
              </span>
              <button
                type="button"
                onClick={toggleHistorySwitch}
                className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 font-mono font-bold text-[11px] shrink-0"
              >
                Re-enable History
              </button>
            </div>
          )}

          {/* TAB 1: FLAGGED & PROMISING NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 rounded-xl p-3">
                <div className="text-xs text-slate-300">
                  <span className="text-cyan-300 font-bold">{catalog.promisingCatalog.length}</span> promising conversation
                  {catalog.promisingCatalog.length === 1 ? '' : 's'} auto-cataloged •{' '}
                  <span className="text-rose-300 font-bold">{catalog.unreadCount}</span> new flagged alert
                  {catalog.unreadCount === 1 ? '' : 's'}
                </div>
                {catalog.flaggedNotifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      catalog.flaggedNotifications.forEach((item) => markContentReviewed(item.conversation.id));
                      refreshData();
                      toast({ title: 'Alerts Marked Reviewed', description: 'All promising conversations remain available in your catalog.' });
                    }}
                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200"
                  >
                    Mark All Reviewed
                  </button>
                )}
              </div>

              {catalog.promisingCatalog.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 space-y-3">
                  <Sparkles className="w-10 h-10 mx-auto text-cyan-400/70" />
                  <h3 className="text-base font-bold text-white font-mono">No Flagged Conversations Yet</h3>
                  <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
                    As users or clients ask substantive questions about your product, strategy, onboarding, or ROI, our review algorithm automatically scores them (65+/100) and flags standout moments right here.
                  </p>
                  {catalog.allCataloged.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-mono font-bold hover:bg-cyan-500/30"
                    >
                      Browse All {catalog.allCataloged.length} Conversations →
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5">
                  {catalog.promisingCatalog.map((item) => {
                    const goalMeta =
                      CONTENT_GOALS.find((g) => g.id === item.review.primaryGoal) || CONTENT_GOALS[0];
                    const quickPkg = buildMultiChannelPublishPackage(item.conversation, {
                      goal: item.review.primaryGoal,
                      toneId,
                      brandName,
                      websiteUrl,
                      avatarName,
                    });

                    return (
                      <div
                        key={item.conversation.id}
                        className={cn(
                          'rounded-2xl border p-4 space-y-3 transition-all',
                          item.isUnreadFlag
                            ? 'bg-gradient-to-br from-cyan-950/50 via-slate-900 to-slate-950 border-cyan-400/50 shadow-lg shadow-cyan-500/10'
                            : 'bg-slate-900/70 border-slate-800'
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.isUnreadFlag && (
                                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/40 text-[10px] font-mono font-bold">
                                  NEW FLAG
                                </span>
                              )}
                              {renderScoreBadge(item.review)}
                              <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-400/30 text-[10px] font-mono">
                                {goalMeta.badge} {goalMeta.shortLabel}
                              </span>
                            </div>
                            <h4 className="text-sm sm:text-base font-bold text-white">{item.review.suggestedTitle}</h4>
                            <p className="text-[11px] text-cyan-300/90 font-mono">{item.review.flagReason}</p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!item.isReviewed && (
                              <button
                                type="button"
                                onClick={() => {
                                  markContentReviewed(item.conversation.id);
                                  refreshData();
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-emerald-300 flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                Reviewed
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                dismissContentFlag(item.conversation.id);
                                refreshData();
                              }}
                              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-300"
                              title="Dismiss flag"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Sub-score mini bars */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10px] font-mono">
                          {[
                            ['Educational', item.review.dimensions.educationalValue],
                            ['Business ROI', item.review.dimensions.businessPromoImpact],
                            ['Hook', item.review.dimensions.hookStrength],
                            ['Quotability', item.review.dimensions.quotability],
                            ['Depth', item.review.dimensions.depthClarity],
                          ].map(([label, score]) => (
                            <div key={String(label)} className="bg-slate-950/80 border border-slate-800 rounded-lg p-1.5">
                              <div className="flex justify-between text-slate-400 mb-1">
                                <span>{label}</span>
                                <span className="text-cyan-300 font-bold">{score}</span>
                              </div>
                              <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                                  style={{ width: `${score}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Best Quote */}
                        <div className="bg-slate-950/70 border-l-2 border-cyan-400 rounded-r-xl px-3 py-2 text-xs text-cyan-100 italic">
                          &ldquo;{item.review.bestQuote}&rdquo;
                        </div>

                        {/* Takeaways */}
                        {item.review.keyTakeaways.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.review.keyTakeaways.slice(0, 3).map((t, i) => (
                              <span
                                key={i}
                                className="text-[11px] bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-300"
                              >
                                • {t.length > 88 ? `${t.slice(0, 85)}...` : t}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* 1-Click Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400">
                            <span>Best fit:</span>
                            {item.review.recommendedChannels.slice(0, 4).map((ch) => (
                              <span key={ch} className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 uppercase">
                                {ch}
                              </span>
                            ))}
                            {item.publishedChannels.length > 0 && (
                              <span className="text-emerald-400 ml-1">
                                • Published: {item.publishedChannels.join(', ')}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenInPublisher(item)}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-bold font-mono flex items-center gap-1.5 shadow-md shadow-cyan-500/20"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              Draft &amp; Publish
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSendToClipStudio(quickPkg)}
                              className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 text-xs font-mono font-bold flex items-center gap-1.5"
                            >
                              <Film className="w-3.5 h-3.5" />
                              Avatar Video
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStageInAutopilot(quickPkg, item.conversation)}
                              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-mono font-bold flex items-center gap-1.5"
                            >
                              <Rocket className="w-3.5 h-3.5" />
                              Autopilot
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ALL CONVERSATIONS CATALOG */}
          {activeTab === 'catalog' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search all historical conversations by topic or quote..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-cyan-400/30 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                  />
                </div>
                <select
                  value={catalogSort}
                  onChange={(e) => setCatalogSort(e.target.value as 'score' | 'recent')}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 font-mono"
                >
                  <option value="score">Sort: Highest Content Score</option>
                  <option value="recent">Sort: Most Recent</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `All (${catalog.allCataloged.length})` },
                  { id: 'promising', label: `Promising (${catalog.promisingCatalog.length})` },
                  { id: 'pinned', label: 'Pinned' },
                  ...CONTENT_GOALS.map((g) => ({
                    id: g.id,
                    label: `${g.shortLabel} (${catalog.categoryCounts[g.id] || 0})`,
                  })),
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCatalogFilter(f.id as typeof catalogFilter)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors',
                      catalogFilter === f.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredCatalog.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs font-mono border border-dashed border-slate-800 rounded-2xl">
                  No conversations match this filter yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredCatalog.map((item) => {
                    const conv = item.conversation;
                    return (
                      <div
                        key={conv.id}
                        className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-400/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {conv.pinned && <Pin className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />}
                            <span className="text-sm font-bold text-white truncate">
                              {conv.title || item.review.suggestedTitle}
                            </span>
                            {renderScoreBadge(item.review)}
                            {item.isDismissed && (
                              <button
                                type="button"
                                onClick={() => {
                                  restoreContentFlag(conv.id);
                                  refreshData();
                                }}
                                className="text-[10px] font-mono text-amber-300 underline"
                              >
                                Restore Flag
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 line-clamp-1">{item.review.bestQuote}</p>
                          <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-500">
                            <span>{conv.messages?.length || 0} messages</span>
                            <span>{new Date(conv.updatedAt || conv.createdAt).toLocaleString()}</span>
                            {item.publishedChannels.length > 0 && (
                              <span className="text-emerald-400">
                                Published: {item.publishedChannels.join(', ')}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              togglePinConversation(conv.id);
                              refreshData();
                            }}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                            title={conv.pinned ? 'Unpin' : 'Pin'}
                          >
                            <Pin className={cn('w-3.5 h-3.5', conv.pinned && 'fill-amber-400 text-amber-400')} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectConversationInChat(conv.id);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200"
                          >
                            Open Chat
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenInPublisher(item)}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-mono font-bold text-cyan-200 flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            Publish
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete "${conv.title}"?`)) {
                                deleteStoredConversation(conv.id);
                                refreshData();
                              }
                            }}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                            title="Delete conversation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DIRECT MULTI-CHANNEL PUBLISHER */}
          {activeTab === 'publisher' && (
            !selectedConv || !publishPkg ? (
              <div className="text-center py-12 text-slate-400 text-xs font-mono border border-dashed border-slate-800 rounded-2xl">
                Start a conversation with Maya first, then open Content Creation Studio to transform and publish it across channels.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left Config Column */}
                <div className="lg:col-span-4 space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5">
                  <div>
                    <label className="text-[11px] font-mono text-cyan-300 font-bold block mb-1">
                      Source Conversation
                    </label>
                    <select
                      value={selectedConv.id}
                      onChange={(e) => setSelectedConvId(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      {catalog.allCataloged.map((item) => (
                        <option key={item.conversation.id} value={item.conversation.id}>
                          [★{item.review.overallScore}] {item.conversation.title || item.review.suggestedTitle}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-mono text-slate-400 block mb-1">Content Goal</label>
                      <select
                        value={goal}
                        onChange={(e) => setGoal(e.target.value as ContentGoalId)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                      >
                        {CONTENT_GOALS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-mono text-slate-400 block mb-1">Tone Preset</label>
                      <select
                        value={toneId}
                        onChange={(e) => setToneId(e.target.value as ClipScriptToneId)}
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                      >
                        {CLIP_SCRIPT_TONES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.emoji} {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-mono text-slate-400 block mb-1">Brand / Company</label>
                      <input
                        type="text"
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-mono text-slate-400 block mb-1">Target Link URL</label>
                      <input
                        type="text"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">Custom CTA (Optional)</label>
                    <input
                      type="text"
                      value={ctaText}
                      onChange={(e) => setCtaText(e.target.value)}
                      placeholder={CONTENT_GOALS.find((g) => g.id === goal)?.defaultCta}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-600"
                    />
                  </div>

                  {/* Turn Selection */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-mono text-cyan-300 font-bold">
                        Turns Included ({selectedIndices.length}/{selectedConv.messages.length})
                      </label>
                      <div className="flex gap-1.5 text-[10px] font-mono">
                        <button
                          type="button"
                          onClick={() => setSelectedIndices(selectedConv.messages.map((_, i) => i))}
                          className="text-cyan-400 hover:underline"
                        >
                          All
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedIndices(
                              selectedConv.messages
                                .map((m, i) => (m.role === 'assistant' ? i : -1))
                                .filter((i) => i !== -1)
                            )
                          }
                          className="text-purple-300 hover:underline"
                        >
                          Avatar Only
                        </button>
                      </div>
                    </div>
                    <div className="max-h-[190px] overflow-y-auto space-y-1.5 pr-1">
                      {selectedConv.messages.map((msg, idx) => {
                        const checked = selectedIndices.includes(idx);
                        return (
                          <label
                            key={idx}
                            className={cn(
                              'flex items-start gap-2 p-2 rounded-lg border text-[11px] cursor-pointer transition-colors',
                              checked
                                ? 'bg-cyan-950/30 border-cyan-400/40 text-slate-200'
                                : 'bg-slate-950/50 border-slate-800 text-slate-500'
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedIndices((prev) =>
                                  prev.includes(idx)
                                    ? prev.filter((i) => i !== idx)
                                    : [...prev, idx].sort((a, b) => a - b)
                                )
                              }
                              className="mt-0.5 accent-cyan-400"
                            />
                            <span className="line-clamp-2">
                              <strong className={msg.role === 'user' ? 'text-teal-300' : 'text-cyan-300'}>
                                {msg.role === 'user' ? 'User:' : 'Avatar:'}
                              </strong>{' '}
                              {msg.content}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Channel Studio Column */}
                <div className="lg:col-span-8 flex flex-col bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-3.5">
                  <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
                    {CHANNEL_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setChannelTab(tab.id)}
                        className={cn(
                          'px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition-all',
                          channelTab === tab.id
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        )}
                      >
                        {tab.icon}
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* SOCIAL MEDIA CHANNEL */}
                  {channelTab === 'social' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {SOCIAL_PUBLISH_PLATFORMS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedSocialPlatform(p.id)}
                            className={cn(
                              'px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors',
                              selectedSocialPlatform === p.id
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                            )}
                          >
                            {p.shortLabel}
                          </button>
                        ))}
                      </div>

                      <textarea
                        value={editedSocialText}
                        onChange={(e) => setEditedSocialText(e.target.value)}
                        rows={8}
                        className="w-full p-3 rounded-xl bg-slate-950 border border-cyan-400/30 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-cyan-400"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                        <span>
                          {editedSocialText.length} characters •{' '}
                          {SOCIAL_PUBLISH_PLATFORMS.find((p) => p.id === selectedSocialPlatform)?.hint}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(editedSocialText, 'social-copy', 'Social post')}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
                          >
                            {copiedKey === 'social-copy' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            Copy Post
                          </button>
                          <button
                            type="button"
                            onClick={handleDirectSocialPublish}
                            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Post Directly to {SOCIAL_PUBLISH_PLATFORMS.find((p) => p.id === selectedSocialPlatform)?.shortLabel}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* WEBSITE EMBED CHANNEL */}
                  {channelTab === 'website' && (
                    <div className="space-y-3">
                      <div className="text-xs text-slate-400">
                        Paste this responsive Q&amp;A / Insight block + SEO <code className="text-cyan-300">FAQPage</code> JSON-LD directly onto your homepage, landing page, or help center.
                      </div>
                      <pre className="max-h-[250px] overflow-auto p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-cyan-200 font-mono whitespace-pre-wrap">
                        {publishPkg.website.embedSnippet}
                      </pre>
                      <div className="flex flex-wrap gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            markChannelPublished('Website FAQ Schema');
                            handleCopy(publishPkg.website.faqJsonLd, 'web-jsonld', 'FAQPage JSON-LD schema');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 flex items-center gap-1.5"
                        >
                          <FileCode2 className="w-3.5 h-3.5" />
                          Copy JSON-LD Schema
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markChannelPublished('Website Embed');
                            handleCopy(publishPkg.website.embedSnippet, 'web-embed', 'Website HTML Embed');
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-mono font-bold text-cyan-200 flex items-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy HTML Embed
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markChannelPublished('Website HTML');
                            handleDownloadFile(publishPkg.website.embedSnippet, `${publishPkg.blog.slug}-embed.html`, 'text/html');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-mono font-bold text-emerald-200 flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download .HTML
                        </button>
                      </div>
                    </div>
                  )}

                  {/* BLOG POST CHANNEL */}
                  {channelTab === 'blog' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] font-mono text-slate-400">
                          Slug: <span className="text-cyan-300">/{publishPkg.blog.slug}</span>
                        </div>
                        <div className="flex gap-1.5">
                          {(['markdown', 'html'] as const).map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => setBlogFormat(fmt)}
                              className={cn(
                                'px-2.5 py-1 rounded-lg text-[11px] font-mono uppercase border',
                                blogFormat === fmt
                                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                                  : 'bg-slate-950 border-slate-800 text-slate-400'
                              )}
                            >
                              {fmt}
                            </button>
                          ))}
                        </div>
                      </div>
                      <pre className="max-h-[250px] overflow-auto p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-200 font-mono whitespace-pre-wrap">
                        {blogFormat === 'markdown' ? publishPkg.blog.markdown : publishPkg.blog.html}
                      </pre>
                      <div className="flex flex-wrap gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            markChannelPublished('Blog');
                            handleCopy(
                              blogFormat === 'markdown' ? publishPkg.blog.markdown : publishPkg.blog.html,
                              'blog-copy',
                              `Blog ${blogFormat.toUpperCase()}`
                            );
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-mono font-bold text-cyan-200 flex items-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy {blogFormat === 'markdown' ? 'Markdown' : 'HTML'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markChannelPublished('Blog');
                            const isMd = blogFormat === 'markdown';
                            handleDownloadFile(
                              isMd ? publishPkg.blog.markdown : publishPkg.blog.html,
                              `${publishPkg.blog.slug}.${isMd ? 'md' : 'html'}`,
                              isMd ? 'text/markdown' : 'text/html'
                            );
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-mono font-bold text-emerald-200 flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download .{blogFormat === 'markdown' ? 'MD' : 'HTML'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* EMAIL CHANNEL */}
                  {channelTab === 'email' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs">
                        <div>
                          <span className="text-slate-400 font-mono">Subject: </span>
                          <span className="text-white font-semibold">{publishPkg.email.subject}</span>
                        </div>
                        <div className="flex gap-1.5">
                          {(['plain', 'html'] as const).map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => setEmailFormat(fmt)}
                              className={cn(
                                'px-2.5 py-0.5 rounded text-[11px] font-mono uppercase border',
                                emailFormat === fmt
                                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                                  : 'bg-slate-900 border-slate-800 text-slate-400'
                              )}
                            >
                              {fmt}
                            </button>
                          ))}
                        </div>
                      </div>
                      <pre className="max-h-[220px] overflow-auto p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-200 font-mono whitespace-pre-wrap">
                        {emailFormat === 'plain' ? publishPkg.email.plainText : publishPkg.email.html}
                      </pre>
                      <div className="flex flex-wrap gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            markChannelPublished('Email');
                            handleCopy(
                              emailFormat === 'plain' ? publishPkg.email.plainText : publishPkg.email.html,
                              'email-copy',
                              `Email ${emailFormat.toUpperCase()}`
                            );
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 flex items-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy {emailFormat === 'plain' ? 'Text' : 'HTML'}
                        </button>
                        <a
                          href={publishPkg.email.mailtoUrl}
                          onClick={() => markChannelPublished('Email')}
                          className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 text-xs font-mono font-bold flex items-center gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          Open in Email App
                        </a>
                      </div>
                    </div>
                  )}

                  {/* SMS CHANNEL */}
                  {channelTab === 'sms' && (
                    <div className="space-y-3">
                      <textarea
                        value={editedSmsText}
                        onChange={(e) => setEditedSmsText(e.target.value)}
                        rows={5}
                        className="w-full p-3 rounded-xl bg-slate-950 border border-cyan-400/30 text-xs text-white focus:outline-none focus:border-cyan-400"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <span className={editedSmsText.length > 320 ? 'text-amber-300' : 'text-emerald-300'}>
                          {editedSmsText.length} / 320 chars ({editedSmsText.length <= 160 ? '1 segment' : '2 segments'})
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              markChannelPublished('SMS');
                              handleCopy(editedSmsText, 'sms-copy', 'SMS text');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Copy SMS
                          </button>
                          <a
                            href={`sms:?&body=${encodeURIComponent(editedSmsText)}`}
                            onClick={() => markChannelPublished('SMS')}
                            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold flex items-center gap-1.5"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Send via SMS App
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* AVATAR VIDEO / CLIP STUDIO / AUTOPILOT CHANNEL */}
                  {channelTab === 'video' && (
                    <div className="space-y-3">
                      <div className="text-xs text-slate-400">
                        Compiled spoken script (~{publishPkg.videoScript.estimatedSeconds}s) ready for live 3D avatar recording in Clip Studio or automated campaign queuing in Autopilot.
                      </div>
                      <pre className="p-3.5 rounded-xl bg-slate-950 border border-purple-400/30 text-xs text-purple-100 whitespace-pre-wrap leading-relaxed">
                        {publishPkg.videoScript.script}
                      </pre>
                      <div className="flex flex-wrap gap-2 justify-end">
                        {onOpenBasicExportModal && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenBasicExportModal();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 flex items-center gap-1.5"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Export .WEBM / .WAV
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStageInAutopilot(publishPkg, selectedConv)}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-mono font-bold text-amber-200 flex items-center gap-1.5"
                        >
                          <Rocket className="w-3.5 h-3.5" />
                          Queue in Autopilot
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendToClipStudio(publishPkg)}
                          className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 text-white text-xs font-mono font-bold flex items-center gap-1.5"
                        >
                          <Film className="w-3.5 h-3.5" />
                          Open in Clip Studio
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {selectedCatalogItem?.publishedChannels.length
                          ? `Published to: ${selectedCatalogItem.publishedChannels.join(', ')}`
                          : 'Ready to distribute across any channel'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
