import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, Copy, Download, FileText, Pause, Play, Send, Share2, Smile, Sparkles, Subtitles } from 'lucide-react';
import MayaAvatarStage from '../components/ecosystem/MayaAvatarStage';
import {
  CLIP_EMOJI_PALETTE,
  SOCIAL_EXPORT_PLATFORMS,
  buildShareableClipUrl,
  decodeShareableClipPayload,
  exportClipToSocialPlatform,
  exportSubtitlesToSrt,
  getActiveActionAtTime,
  getActiveEmojisAtTime,
  getActiveSubtitleAtTime,
  triggerBlobDownload,
} from '../services/mayaClipStudio';
import { getMayaAvatarPreset, resolveVoiceForAvatar, sharedMayaVoicePlayer } from '../services/mayaEngine';

export default function SharedClipPage() {
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioAnalyser, setAudioAnalyser] = useState(null);
  const [emotion, setEmotion] = useState('happy');
  const [gesture, setGesture] = useState('idle');
  const [liveReactions, setLiveReactions] = useState([]);
  const [copied, setCopied] = useState(false);
  const [socialNotice, setSocialNotice] = useState('');
  const lastTriggeredEmojiIdsRef = useRef(new Set());

  const { project, recipientName } = useMemo(() => {
    if (typeof window === 'undefined') return { project: null, recipientName: '' };
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('c') || params.get('clip') || '';
    const decoded = decodeShareableClipPayload(raw);
    const to = params.get('to') || decoded?.recipientName || '';
    return { project: decoded, recipientName: to };
  }, []);

  const preset = useMemo(() => getMayaAvatarPreset(project?.avatarUrl), [project?.avatarUrl]);
  const safeDur = Math.max(0.5, project?.durationSec || 6);
  const safeTrimStart = Math.max(0, Math.min(safeDur - 0.5, project?.trimStartSec ?? 0));
  const safeTrimEnd = Math.max(safeTrimStart + 0.5, Math.min(safeDur, project?.trimEndSec ?? safeDur));

  useEffect(() => {
    if (!isPlaying || !project) return undefined;
    const speed = Math.max(0.5, Math.min(2, project.playbackRate ?? 1));
    const anchorSec = playheadSec < safeTrimStart || playheadSec >= safeTrimEnd ? safeTrimStart : playheadSec;
    const startMs = performance.now();
    let raf = 0;

    const tick = () => {
      const nextT = anchorSec + ((performance.now() - startMs) / 1000) * speed;
      if (nextT >= safeTrimEnd) {
        setPlayheadSec(safeTrimStart);
        setIsPlaying(false);
        setEmotion('neutral');
        setGesture('idle');
        lastTriggeredEmojiIdsRef.current.clear();
        return;
      }
      setPlayheadSec(nextT);
      const actionNow = getActiveActionAtTime(project.actions, nextT);
      if (actionNow) {
        setEmotion(actionNow.expression || 'happy');
        setGesture(actionNow.movement || 'idle');
      } else {
        setGesture('idle');
      }
      const emojisNow = getActiveEmojisAtTime(project.emojis, nextT);
      for (const item of emojisNow) {
        if (item.event.expressionId && !lastTriggeredEmojiIdsRef.current.has(item.event.id)) {
          lastTriggeredEmojiIdsRef.current.add(item.event.id);
          setEmotion(item.event.expressionId);
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, project, safeDur]);

  const activeSub = useMemo(
    () => (project?.showSubtitles ? getActiveSubtitleAtTime(project.subtitles, playheadSec) : null),
    [project, playheadSec]
  );

  const activeEmojis = useMemo(
    () => (project?.showEmojis ? getActiveEmojisAtTime(project.emojis, playheadSec) : []),
    [project, playheadSec]
  );

  const handlePlayClip = async () => {
    if (!project) return;
    if (isPlaying) {
      sharedMayaVoicePlayer.stop();
      setIsPlaying(false);
      setIsSpeaking(false);
      return;
    }

    lastTriggeredEmojiIdsRef.current.clear();
    setPlayheadSec(0);
    setIsPlaying(true);

    const spokenText =
      project.audioSegments?.map((a) => a.text).filter(Boolean).join('. ') ||
      project.subtitles?.map((s) => s.text).filter(Boolean).join(' ') ||
      project.title;

    if (spokenText.trim()) {
      const voiceName = resolveVoiceForAvatar(preset, project.voiceName);
      await sharedMayaVoicePlayer.speak(spokenText, {
        voiceName,
        voiceStylePrompt: preset?.voiceStylePrompt || '',
        gender: preset?.gender || 'female',
        allowBrowserFallback: true,
        onAnalyser: (an) => setAudioAnalyser(an),
        onStart: ({ analyser }) => {
          setIsSpeaking(true);
          if (analyser) setAudioAnalyser(analyser);
        },
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  };

  const handleTapReaction = (item) => {
    if (item.expressionId) {
      setEmotion(item.expressionId);
      window.setTimeout(() => setEmotion('neutral'), 1800);
    }
    const id = `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setLiveReactions((prev) => [
      ...prev,
      { id, emoji: item.emoji, xPct: 20 + Math.random() * 60, yPct: 20 + Math.random() * 50 },
    ]);
    window.setTimeout(() => {
      setLiveReactions((prev) => prev.filter((r) => r.id !== id));
    }, 1500);
  };

  if (!project) {
    return (
      <div className="min-h-screen bg-[#050814] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-slate-900/90 border border-white/10 p-6 text-center space-y-4">
          <Clapperboard className="w-10 h-10 text-cyan-400 mx-auto" />
          <h1 className="text-lg font-bold">Shared Avatar Clip Not Found</h1>
          <p className="text-xs text-slate-400">
            This clip link appears incomplete or expired. Open the Ask Maya Concierge on sentAIent to record and share a new 3D avatar clip.
          </p>
          <Link
            to="/landing"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold"
          >
            Open sentAIent
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#040712] via-[#091124] to-[#050814] text-white p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-3xl rounded-2xl bg-slate-900/90 border border-cyan-400/35 shadow-2xl shadow-cyan-500/15 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono text-cyan-300 uppercase flex items-center gap-2">
              <span>Clip from {project.senderName}</span>
              {recipientName ? (
                <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 normal-case">
                  For {recipientName}
                </span>
              ) : null}
            </div>
            <h1 className="text-base font-bold text-white">{project.title}</h1>
            <p className="text-[11px] text-slate-400 font-mono">
              {project.avatarName} • Voice: {project.voiceName} • {safeDur.toFixed(1)}s
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const url = buildShareableClipUrl(project);
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {}
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-cyan-300" />
              {copied ? 'Link Copied' : 'Copy Link'}
            </button>
            <Link
              to="/landing"
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 text-xs font-bold flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Send Reply Clip
            </Link>
          </div>
        </div>

        {/* 3D Interactive Avatar Stage */}
        <div className="relative h-80 sm:h-96 bg-slate-950 overflow-hidden">
          <MayaAvatarStage
            avatarUrl={project.avatarUrl}
            framing="face"
            isSpeaking={isSpeaking}
            emotion={emotion}
            gesture={gesture}
            onEmotionChange={setEmotion}
            audioAnalyser={audioAnalyser}
            className="w-full h-full"
          />

          {/* Scheduled Clip Emojis */}
          {activeEmojis.map((item) => (
            <div
              key={item.event.id}
              style={{
                left: `${item.event.xPct}%`,
                top: `${item.event.yPct}%`,
                opacity: item.opacity,
                transform: `translate(-50%, calc(-50% + ${item.offsetY}px)) scale(${item.scale})`,
              }}
              className="pointer-events-none absolute z-20 text-4xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] select-none"
            >
              {item.event.emoji}
            </div>
          ))}

          {/* Viewer Tap Reactions */}
          {liveReactions.map((rx) => (
            <div
              key={rx.id}
              style={{ left: `${rx.xPct}%`, top: `${rx.yPct}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 text-4xl animate-bounce"
            >
              {rx.emoji}
            </div>
          ))}

          {/* Top Retention Progress Bar */}
          {project.showProgressBar && (
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-white/15 z-30">
              <div
                style={{ width: `${Math.min(100, Math.round((playheadSec / safeDur) * 100))}%` }}
                className="h-full bg-gradient-to-r from-cyan-400 to-pink-500 transition-[width] duration-75"
              />
            </div>
          )}

          {/* Brand Watermark Badge */}
          {project.brandName && (
            <div className="pointer-events-none absolute top-3 right-3 z-20 px-2.5 py-1 rounded-lg bg-slate-950/75 border border-cyan-400/40 text-white text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-md">
              {project.brandName}
            </div>
          )}

          {/* Broadcast Lower-Third Card */}
          {project.showLowerThird && (project.lowerThirdTitle || project.lowerThirdSubtitle) && (
            <div className="pointer-events-none absolute bottom-16 left-3 z-20 max-w-[65%] px-3 py-1.5 rounded-xl bg-slate-950/85 border-l-4 border-cyan-400 shadow-xl backdrop-blur-md">
              <div className="text-xs font-extrabold text-white truncate">
                {project.lowerThirdTitle || project.avatarName}
              </div>
              {project.lowerThirdSubtitle && (
                <div className="text-[11px] font-semibold text-cyan-300 truncate">
                  {project.lowerThirdSubtitle}
                </div>
              )}
            </div>
          )}

          {/* CTA Action Pill */}
          {project.showCtaBanner && project.ctaBannerText && (
            <div className="pointer-events-none absolute bottom-16 right-3 z-20 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 text-[11px] font-extrabold shadow-xl">
              ▶ {project.ctaBannerText}
            </div>
          )}

          {/* Kinetic Subtitle Overlay */}
          {activeSub && (
            <div
              className={`pointer-events-none absolute left-4 right-4 z-20 px-4 py-2 rounded-xl bg-slate-950/85 border border-cyan-400/40 text-center backdrop-blur-md ${
                project.subtitlePosition === 'top'
                  ? 'top-12'
                  : project.subtitlePosition === 'middle'
                  ? 'top-1/2 -translate-y-1/2'
                  : 'bottom-4'
              }`}
            >
              <div
                style={{ fontSize: `${Math.round(15 * (project.subtitleScale ?? 1))}px` }}
                className="font-extrabold"
              >
                {activeSub.words.map((w, idx) => (
                  <span
                    key={idx}
                    className={`inline-block mx-0.5 px-1 rounded ${
                      project.subtitleStyle === 'kinetic' && idx === activeSub.activeWordIdx
                        ? 'bg-yellow-400/25 text-yellow-300'
                        : 'text-white'
                    }`}
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Transport, Clickable Reaction Strip & Timeline Summary */}
        <div className="p-4 space-y-3 bg-slate-950/80 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayClip}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlaying ? 'Stop Clip' : 'Play Clip'}
              </button>
              <span className="font-mono text-xs text-cyan-200">
                {playheadSec.toFixed(1)}s / {safeDur.toFixed(1)}s
              </span>
            </div>

            {project.subtitles.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const srt = exportSubtitlesToSrt(project.subtitles);
                  triggerBlobDownload(new Blob([srt], { type: 'text/plain;charset=utf-8' }), `${project.id}.srt`);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                Download .SRT
              </button>
            )}
          </div>

          {/* Viewer Tap Emoji Bar */}
          <div className="flex flex-wrap items-center gap-1 pt-1">
            <span className="text-[10px] font-mono text-slate-400 mr-1">REACT LIVE:</span>
            {CLIP_EMOJI_PALETTE.slice(0, 12).map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleTapReaction(item)}
                title={item.label}
                className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-pink-500/25 border border-slate-700 text-sm flex items-center justify-center cursor-pointer"
              >
                {item.emoji}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-400 pt-1">
            <span className="flex items-center gap-1">
              <Subtitles className="w-3.5 h-3.5 text-amber-300" /> {project.subtitles.length} subtitle cues
            </span>
            <span className="flex items-center gap-1">
              <Smile className="w-3.5 h-3.5 text-pink-300" /> {project.emojis.length} emoji events
            </span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-violet-300" /> {project.actions?.length || 0} choreographed actions
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                <Share2 className="w-3 h-3 text-cyan-300" />
                Export & Share to Social Platforms
              </span>
              {socialNotice ? <span className="text-[10px] font-mono text-emerald-300">{socialNotice}</span> : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SOCIAL_EXPORT_PLATFORMS.filter((p) =>
                ['icebreaker', 'tiktok', 'instagram', 'youtube', 'x', 'linkedin', 'whatsapp', 'telegram'].includes(p.id)
              ).map((plat) => (
                <button
                  key={plat.id}
                  type="button"
                  onClick={async () => {
                    const res = await exportClipToSocialPlatform({
                      platformId: plat.id,
                      project,
                    });
                    setSocialNotice(
                      res.handedOffToIcebreaker
                        ? 'Handed off clip to Icebreaker composer!'
                        : res.copied
                        ? `Caption + 3D link copied for ${plat.name}!`
                        : `Opened ${plat.name} export.`
                    );
                    window.setTimeout(() => setSocialNotice(''), 3500);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition ${
                    plat.id === 'icebreaker'
                      ? 'bg-gradient-to-r from-cyan-500/25 to-indigo-500/25 border-cyan-400/50 text-cyan-200 hover:brightness-110'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400/50'
                  }`}
                >
                  {plat.id === 'icebreaker' ? '❄️ Post to Icebreaker' : plat.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
