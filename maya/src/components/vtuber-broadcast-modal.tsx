'use client';

import React, { useState } from 'react';
import { Radio, Users, Sparkles, X, Share2, Send, CheckCircle2, AlertCircle, Video, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  PLATFORM_LIMITS,
  SAMPLE_STREAM_COMMENTS,
  formatPostForPlatform,
  publishToMultiplePlatforms,
  handleSuperchatCelebration,
  type SocialPlatform,
  type StreamChatComment,
  type StreamTelemetry,
} from '@/lib/vtuber-streamer';

interface VTuberBroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeak?: (text: string) => void;
}

export default function VTuberBroadcastModal({
  isOpen,
  onClose,
  onSpeak,
}: VTuberBroadcastModalProps) {
  const [activeTab, setActiveTab] = useState<'stream' | 'social'>('stream');
  const [telemetry, setTelemetry] = useState<StreamTelemetry>({
    isLive: true,
    streamDurationSeconds: 1420,
    currentViewers: 1240,
    peakViewers: 1890,
    fps: 60,
    bitrateKbps: 6000,
    virtualCamActive: true,
    transparentBackground: false,
    totalDonationsUSD: 145,
  });

  const [chatLog, setChatLog] = useState<StreamChatComment[]>(SAMPLE_STREAM_COMMENTS);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([
    'x',
    'linkedin',
    'tiktok',
    'instagram',
    'facebook',
  ]);
  const [postDraft, setPostDraft] = useState(
    'Maya AI is now streaming live 24/7 with zero latency! Real-time audience dialogue, dynamic 3D physics, and autonomous intelligence.'
  );
  const [hashtags, setHashtags] = useState('MayaAI, TechNews, VirtualCreator');
  const [publishSuccess, setPublishSuccess] = useState(false);
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(null);

  if (!isOpen) return null;

  const togglePlatform = (plat: SocialPlatform) => {
    setSelectedPlatforms((prev) =>
      prev.includes(plat) ? prev.filter((p) => p !== plat) : [...prev, plat]
    );
  };

  const handlePublishAll = () => {
    const tags = hashtags.split(',').map((t) => t.trim()).filter(Boolean);
    publishToMultiplePlatforms(
      {
        title: 'Maya Live Broadcast Update',
        rawContent: postDraft,
        platforms: selectedPlatforms,
        hashtags: tags,
      },
      selectedPlatforms
    );
    setPublishSuccess(true);
    setTimeout(() => setPublishSuccess(false), 3000);
  };

  const triggerSuperchatTest = () => {
    const newSuperchat: StreamChatComment = {
      id: `sc_${Date.now()}`,
      timestamp: Date.now(),
      username: 'StarLord_99',
      badge: 'subscriber',
      message: 'Keep innovating Maya! Best virtual streamer on the web! 🔥',
      isSuperchat: true,
      superchatAmount: 25,
      superchatCurrency: '$',
    };
    setChatLog((prev) => [...prev, newSuperchat]);
    setTelemetry((prev) => ({
      ...prev,
      totalDonationsUSD: prev.totalDonationsUSD + 25,
    }));

    const celebration = handleSuperchatCelebration(newSuperchat);
    setCelebrationBanner(celebration.vocalResponse);
    if (onSpeak) onSpeak(celebration.vocalResponse);
    setTimeout(() => setCelebrationBanner(null), 5000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-5xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-white">Autonomous VTuber & Social Publisher</h2>
                {telemetry.isLive && (
                  <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase bg-rose-600 text-white rounded-md">
                    LIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400">OBS virtual cam broadcast + cross-post to Instagram, Facebook, TikTok, X, & LinkedIn</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-zinc-800 bg-zinc-900/30 px-6 gap-4">
          <button
            onClick={() => setActiveTab('stream')}
            className={cn(
              'py-3 text-xs font-semibold border-b-2 transition flex items-center gap-2',
              activeTab === 'stream'
                ? 'border-rose-500 text-rose-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            )}
          >
            <Radio className="w-4 h-4" /> Stream Telemetry & Live Chat
          </button>
          <button
            onClick={() => setActiveTab('social')}
            className={cn(
              'py-3 text-xs font-semibold border-b-2 transition flex items-center gap-2',
              activeTab === 'social'
                ? 'border-rose-500 text-rose-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            )}
          >
            <Share2 className="w-4 h-4" /> 5-Platform Auto-Poster
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'stream' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Telemetry Status Gauges */}
              <div className="lg:col-span-7 space-y-6">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                    <span className="text-[10px] uppercase font-semibold text-zinc-500 block">Live Viewers</span>
                    <span className="text-2xl font-bold text-white flex items-center gap-1.5 mt-1">
                      <Users className="w-4 h-4 text-rose-400" /> {telemetry.currentViewers.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-zinc-400 mt-1 block">Peak: {telemetry.peakViewers.toLocaleString()}</span>
                  </div>

                  <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                    <span className="text-[10px] uppercase font-semibold text-zinc-500 block">Stream Output</span>
                    <span className="text-xl font-bold text-emerald-400 mt-1 block">{telemetry.fps} FPS</span>
                    <span className="text-[10px] text-zinc-400 mt-1 block">{telemetry.bitrateKbps} Kbps 1080p</span>
                  </div>

                  <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl">
                    <span className="text-[10px] uppercase font-semibold text-zinc-500 block">Superchat Pool</span>
                    <span className="text-2xl font-bold text-amber-400 mt-1 block">${telemetry.totalDonationsUSD}</span>
                    <span className="text-[10px] text-zinc-400 mt-1 block">Live Tip Revenue</span>
                  </div>
                </div>

                {/* Celebration Alert Banner */}
                {celebrationBanner && (
                  <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-3 animate-bounce">
                    <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wide">Superchat Celebration Active!</h4>
                      <p className="text-xs text-amber-100 mt-0.5">{celebrationBanner}</p>
                    </div>
                  </div>
                )}

                {/* Virtual Camera Controls */}
                <div className="p-5 bg-zinc-900/40 border border-zinc-800 rounded-xl space-y-4">
                  <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <Video className="w-4 h-4 text-rose-400" /> OBS Virtual Camera Pipeline
                  </h3>
                  <div className="flex items-center justify-between text-xs text-zinc-300 pt-1">
                    <span>Alpha Channel Transparent Output</span>
                    <input
                      type="checkbox"
                      checked={telemetry.transparentBackground}
                      onChange={(e) =>
                        setTelemetry({ ...telemetry, transparentBackground: e.target.checked })
                      }
                      className="rounded accent-rose-500"
                    />
                  </div>
                  <button
                    onClick={triggerSuperchatTest}
                    className="w-full py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-amber-300 font-medium text-xs rounded-xl transition flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" /> Simulate $25 Superchat Trigger
                  </button>
                </div>
              </div>

              {/* Live Chat Column */}
              <div className="lg:col-span-5 p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl flex flex-col h-[380px]">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800 text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-rose-400" /> Live Chat Stream
                  </span>
                  <span className="text-[10px] text-zinc-500">Autonomous Parser</span>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 py-3 pr-1 text-xs">
                  {chatLog.map((chat) => (
                    <div
                      key={chat.id}
                      className={cn(
                        'p-2.5 rounded-xl border',
                        chat.isSuperchat
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                          : 'bg-zinc-900/70 border-zinc-800/80 text-zinc-300'
                      )}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-bold text-white flex items-center gap-1">
                          {chat.username}
                          {chat.badge && (
                            <span className="px-1 py-0.2 bg-zinc-800 text-[9px] rounded text-zinc-400 uppercase">
                              {chat.badge}
                            </span>
                          )}
                        </span>
                        {chat.isSuperchat && (
                          <span className="font-bold text-amber-400">
                            {chat.superchatCurrency}
                            {chat.superchatAmount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed">{chat.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Multi-Platform Social Publisher Tab */
            <div className="space-y-6 max-w-3xl mx-auto">
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Post Content (Auto-Formatted for Each Platform)
                </label>
                <textarea
                  value={postDraft}
                  onChange={(e) => setPostDraft(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Target Social Platforms
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(Object.keys(PLATFORM_LIMITS) as SocialPlatform[]).map((plat) => {
                    const isSelected = selectedPlatforms.includes(plat);
                    const formatted = formatPostForPlatform(postDraft, plat, hashtags.split(','));
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => togglePlatform(plat)}
                        className={cn(
                          'p-3 rounded-xl border text-left transition flex flex-col justify-between',
                          isSelected
                            ? 'bg-rose-500/10 border-rose-500/40 text-white'
                            : 'bg-zinc-900/60 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase">{plat}</span>
                          <span className={cn('w-2 h-2 rounded-full', isSelected ? 'bg-rose-500' : 'bg-zinc-700')} />
                        </div>
                        <span className="text-[10px] text-zinc-400 mt-2">
                          {formatted.characterCount} / {PLATFORM_LIMITS[plat].maxChars}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Hashtags (Comma Separated)
                </label>
                <input
                  type="text"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-rose-500"
                />
              </div>

              <button
                onClick={handlePublishAll}
                disabled={selectedPlatforms.length === 0}
                className="w-full py-3 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-rose-900/20"
              >
                <Share2 className="w-4 h-4" />
                {publishSuccess
                  ? 'Successfully Published Across All 5 Channels!'
                  : `Publish Broadcast to All ${selectedPlatforms.length} Selected Platforms`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
