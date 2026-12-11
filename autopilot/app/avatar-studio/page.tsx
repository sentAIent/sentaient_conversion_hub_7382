'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AVATAR_TALENT_ROLES,
  CLIP_CHANNEL_PROFILES,
  buildChannelExportPackage,
  consumeAutopilotPendingClip,
  deleteAutopilotCampaignItem,
  enqueueAutopilotAvatarCampaign,
  estimateScriptMetrics,
  generateAbHookVariants,
  getChannelProfileById,
  getTalentRoleById,
  hydrateScriptTemplate,
  loadAutopilotCampaignQueue,
  peekAutopilotPendingClip,
  searchScriptLibrary,
  stageClipForAutopilot,
  updateAutopilotCampaignStatus,
  type AvatarTalentRoleId,
  type ClipChannelId,
  type ClipScriptCategoryId,
} from '@/lib/clip-studio-library';
import { CLIP_SCRIPT_CATEGORIES } from '@/lib/clip-studio-library';
import toast from 'react-hot-toast';

export default function AutopilotAvatarStudioPage() {
  const [roleId, setRoleId] = useState<AvatarTalentRoleId>('spokesperson');
  const [channelId, setChannelId] = useState<ClipChannelId>('social_short');
  const [categoryId, setCategoryId] = useState<ClipScriptCategoryId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('sentAIent');
  const [product, setProduct] = useState('AI Avatar Studio');
  const [recipient, setRecipient] = useState('');
  const [title, setTitle] = useState('AI Avatar Campaign Video');
  const [script, setScript] = useState(
    '[wave, happy] Hey! Quick launch update — spin up spokespeople, UGC creators, and celebratory avatar videos in seconds and ship across every channel!'
  );
  const [cta, setCta] = useState('Launch Live Studio');
  const [queue, setQueue] = useState<any[]>([]);

  useEffect(() => {
    if (peekAutopilotPendingClip()) {
      const pending = consumeAutopilotPendingClip();
      if (pending?.project) {
        setTitle(pending.project.title || 'Staged Avatar Clip');
        setScript(pending.project.script || '');
        if (pending.roleId) setRoleId(pending.roleId);
        if (pending.channelId) setChannelId(pending.channelId);
        if (pending.brand) setBrand(pending.brand);
      }
    }
    setQueue(loadAutopilotCampaignQueue());
  }, []);

  const matches = useMemo(
    () => searchScriptLibrary({ query, categoryId, roleId: 'all', channelId: 'all' }),
    [query, categoryId]
  );

  const activeRole = getTalentRoleById(roleId);
  const activeChannel = getChannelProfileById(channelId);
  const metrics = useMemo(() => estimateScriptMetrics(script, 1), [script]);
  const abHooks = useMemo(
    () => generateAbHookVariants(script, roleId, { brand, product, recipient }),
    [script, roleId, brand, product, recipient]
  );
  const pkg = useMemo(
    () =>
      buildChannelExportPackage(
        {
          title,
          script,
          avatarName: 'Maya',
          senderName: brand,
          recipientName: recipient || undefined,
          durationSec: metrics.estimatedSec || 12,
          aspectRatio: activeChannel.aspectRatio,
          brandName: brand,
          ctaBannerText: cta,
        },
        'https://sentaient.com/clip',
        channelId
      ),
    [title, script, brand, recipient, metrics.estimatedSec, activeChannel.aspectRatio, cta, channelId]
  );

  const handleQueue = () => {
    const updated = enqueueAutopilotAvatarCampaign({
      status: 'scheduled',
      title,
      brand,
      avatarName: 'Maya',
      avatarUrl: '/avatars/vrm1-sample.vrm',
      roleId,
      channelId,
      aspectRatio: activeChannel.aspectRatio,
      script,
      emailSubject: pkg.emailSubject,
      shareUrl: 'https://sentaient.com/clip',
      hasVideoBlob: false,
      projectSnapshot: {
        title,
        script,
        avatarRole: roleId,
        channelId,
        brandName: brand,
        ctaBannerText: cta,
      },
    });
    setQueue(updated);
    toast.success(`Queued "${title}" in Autopilot!`);
  };

  const handleRenderInMaya = () => {
    stageClipForAutopilot({
      project: {
        title,
        script,
        avatarRole: roleId,
        channelId,
        brandName: brand,
        recipientName: recipient || undefined,
        ctaBannerText: cta,
        showLowerThird: true,
        showCtaBanner: true,
        showProgressBar: true,
      },
      roleId,
      channelId,
      brand,
      campaignTitle: title,
    });
    if (typeof window !== 'undefined') {
      window.open('/maya/?autopilotClip=1', '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 text-white space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#60a9ff]">AI Avatar Video Studio</h1>
            <p className="text-sm text-gray-300 mt-1">
              Cast AI spokespeople, UGC creators, influencers, and milestone hosts with 64+ ready scripts &amp; Autopilot scheduling.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRenderInMaya}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-xs font-bold"
            >
              🎬 Render in 3D Maya Studio
            </button>
            <Link
              href="/studio"
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
            >
              ← Content Studio
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-300">
              64+ Scenario Scripts ({matches.length})
            </h2>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sales, ads, baby, graduation, holiday, sms..."
              className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-white"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-white"
            >
              <option value="all" className="bg-slate-900">All 12 Scenarios</option>
              {CLIP_SCRIPT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900">
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
              {matches.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setTitle(tpl.title);
                    setRoleId(tpl.roleId);
                    setChannelId(tpl.recommendedChannels[0] || 'social_short');
                    setScript(hydrateScriptTemplate(tpl.script, { brand, product, recipient, cta }));
                    setCta(tpl.defaultCta);
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-black/25 hover:bg-white/10 border border-white/10 text-xs"
                >
                  <div className="font-bold text-white">{tpl.title}</div>
                  <div className="text-[11px] text-gray-400">
                    {getTalentRoleById(tpl.roleId).label} • {tpl.aspectRatio}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value as AvatarTalentRoleId)}
                  className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-amber-200"
                >
                  {AVATAR_TALENT_ROLES.map((r) => (
                    <option key={r.id} value={r.id} className="bg-slate-900">
                      {r.emoji} {r.label}
                    </option>
                  ))}
                </select>
                <select
                  value={channelId}
                  onChange={(e) => setChannelId(e.target.value as ClipChannelId)}
                  className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-cyan-200"
                >
                  {CLIP_CHANNEL_PROFILES.map((ch) => (
                    <option key={ch.id} value={ch.id} className="bg-slate-900">
                      {ch.emoji} {ch.label} ({ch.aspectRatio})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Brand"
                  className="px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/10 text-xs"
                />
                <input
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  placeholder="Product"
                  className="px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/10 text-xs"
                />
                <input
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="Recipient"
                  className="px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/10 text-xs"
                />
              </div>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                rows={4}
                className="w-full p-3 rounded-xl bg-black/30 border border-white/10 text-xs text-white"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-emerald-300 font-mono">
                  {metrics.wordCount}w • ~{metrics.estimatedSec}s • Hook {metrics.hookScore}/99
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {abHooks.map((hv) => (
                    <button
                      key={hv.id}
                      type="button"
                      onClick={() => setScript(hv.script)}
                      className="px-2 py-1 rounded bg-pink-500/20 border border-pink-400/40 text-[10px] font-bold"
                    >
                      {hv.badge}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleQueue}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
                >
                  🚀 Queue Campaign ({activeRole.label})
                </button>
                <button
                  type="button"
                  onClick={handleRenderInMaya}
                  className="px-4 py-2 rounded-xl bg-cyan-500/25 border border-cyan-400 text-cyan-100 font-bold text-xs"
                >
                  Speak &amp; Record in 3D Stage
                </button>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
              <h3 className="text-xs font-mono uppercase text-amber-300">
                Autopilot Avatar Campaign Queue ({queue.length})
              </h3>
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/30 border border-white/10 text-xs"
                >
                  <div>
                    <div className="font-bold">{item.title}</div>
                    <div className="text-[11px] text-gray-400">
                      {getTalentRoleById(item.roleId).label} • {getChannelProfileById(item.channelId).label}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={item.status}
                      onChange={(e) => setQueue(updateAutopilotCampaignStatus(item.id, e.target.value as any))}
                      className="px-2 py-1 rounded bg-slate-900 border border-white/10 text-[11px]"
                    >
                      <option value="draft">Draft</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="published">Published</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setQueue(deleteAutopilotCampaignItem(item.id))}
                      className="text-rose-400 text-xs font-bold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
