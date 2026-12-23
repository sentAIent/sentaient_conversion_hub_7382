import React, { useEffect, useState } from 'react';
import { Play, ExternalLink, Sparkles, X } from 'lucide-react';

export default function MayaDailyBriefingBanner({
  isOpen = false,
  isExternalClient = false,
  isLightTheme = false,
  language = 'en-US',
  accentColor = '#22D3EE',
  activeAvatarName = '',
  activeAvatarRole = '',
  onPlayBriefing,
  onOpenApp,
}) {
  const [briefing, setBriefing] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isOpen || isExternalClient) return undefined;
    let active = true;

    fetch('/data/latest-maya-briefing.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !data.hook || !data.script) return;
        setBriefing(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isOpen, isExternalClient]);

  const userLangBase = String(language || 'en-US').split('-')[0].toLowerCase();
  const rawLocalized = briefing?.locales?.[userLangBase];
  const resolvedBriefing =
    rawLocalized && rawLocalized.hook && rawLocalized.script ? { ...briefing, ...rawLocalized } : briefing;
  const briefingLangBase = String(resolvedBriefing?.lang || 'en').split('-')[0].toLowerCase();

  if (!resolvedBriefing || dismissed || isExternalClient || briefingLangBase !== userLangBase) {
    return null;
  }

  return (
    <div
      data-testid="maya-daily-briefing-banner"
      style={{
        borderColor: isLightTheme ? 'rgba(15, 23, 42, 0.14)' : `${accentColor}44`,
      }}
      className={`rounded-xl border p-2.5 space-y-1.5 backdrop-blur-md transition-all ${
        isLightTheme
          ? 'bg-sky-50/90 text-slate-900'
          : 'bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-cyan-950/50 text-slate-100'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
          <span
            className="text-[10px] font-mono uppercase tracking-wider font-bold truncate"
            style={{ color: isLightTheme ? '#0369a1' : accentColor }}
          >
            Today&apos;s Maya Briefing • {briefing.brandName} ({Math.round(briefing.durationSec || 15)}s)
          </span>
        </div>
        <button
          type="button"
          aria-label="Dismiss daily briefing"
          onClick={() => setDismissed(true)}
          className={`p-0.5 rounded-md transition-colors cursor-pointer ${
            isLightTheme ? 'text-slate-500 hover:bg-slate-200/70' : 'text-slate-400 hover:bg-white/10'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="text-xs font-semibold leading-snug line-clamp-2">{briefing.hook}</div>
      {(activeAvatarName || briefing.avatarName) && (
        <div className={`text-[10px] ${isLightTheme ? 'text-slate-600' : 'text-slate-400'}`}>
          Presented by {activeAvatarName || briefing.avatarName}
          {activeAvatarRole ? ` • ${activeAvatarRole}` : ''}
        </div>
      )}

      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            const speakerName = activeAvatarName || resolvedBriefing.avatarName;
            const speakerRole = activeAvatarRole || resolvedBriefing.avatarRole || '';
            const adaptedScript =
              speakerName && resolvedBriefing.script
                ? resolvedBriefing.script.replace(
                    /^I am\s+(?:Richard Thorne|Marcus Sterling|Julian Vance|Claire Beaumont|Elena Rostova)(?:,\s*[^.]{1,50})?\./i,
                    speakerRole
                      ? `I am ${speakerName}, ${speakerRole} with SentAIent.`
                      : `I am ${speakerName} with SentAIent.`
                  )
                : resolvedBriefing.script;
            onPlayBriefing?.({
              ...resolvedBriefing,
              avatarName: speakerName,
              avatarRole: speakerRole,
              script: adaptedScript,
            });
          }}
          style={{ backgroundColor: accentColor }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-950 hover:brightness-110 transition-all cursor-pointer"
        >
          <Play className="w-3 h-3 fill-current" /> Play Briefing
        </button>
        {briefing.webAppHandoffUrl && (
          <button
            type="button"
            onClick={() => onOpenApp?.(briefing)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              isLightTheme
                ? 'border-slate-300 text-slate-800 hover:bg-slate-100'
                : 'border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            Open {briefing.brandName} <ExternalLink className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}
