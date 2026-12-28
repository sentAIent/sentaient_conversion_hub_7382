import React, { Suspense, lazy, useState } from 'react';
import { Heart, Palette, UserRound, X } from 'lucide-react';
import MiAmorGiftVfxOverlay from './MiAmorGiftVfxOverlay';
import {
  MI_AMOR_EXPRESSIONS,
  MI_AMOR_GESTURES,
} from '../../services/mayaAvatarControls';
import { MAYA_AVATAR_PRESETS } from '../../services/mayaEngine';

const MayaAvatarStage = lazy(() => import('../ecosystem/MayaAvatarStage'));

export const MI_AMOR_BACKDROPS = [
  {
    id: 'candlelit_velvet',
    label: 'Candlelit Velvet',
    emoji: '🕯️',
    topBg: 'linear-gradient(180deg, #340d20 0%, #14050c 100%)',
    bottomBg: 'linear-gradient(180deg, #3a0f24 0%, #12040b 100%)',
    lightingPreset: 'studio',
    theme: { primary: '#f43f5e', accent: '#fbbf24', stageTop: '#2b0d1b', stageBottom: '#12050c' },
  },
  {
    id: 'moonlit_rooftop',
    label: 'Moonlit Rooftop',
    emoji: '🌙',
    topBg: 'linear-gradient(180deg, #171a3a 0%, #090b1a 100%)',
    bottomBg: 'linear-gradient(180deg, #1d1e46 0%, #080a16 100%)',
    lightingPreset: 'noir',
    theme: { primary: '#818cf8', accent: '#f472b6', stageTop: '#171a3a', stageBottom: '#090b1a' },
  },
  {
    id: 'parisian_sunset',
    label: 'Parisian Sunset',
    emoji: '🌅',
    topBg: 'linear-gradient(180deg, #4a1c28 0%, #1d0a12 100%)',
    bottomBg: 'linear-gradient(180deg, #522026 0%, #1a0910 100%)',
    lightingPreset: 'daylight',
    theme: { primary: '#fb7185', accent: '#fdba74', stageTop: '#4a1c28', stageBottom: '#1d0a12' },
  },
  {
    id: 'starlight_ocean',
    label: 'Starlight Ocean',
    emoji: '🌊',
    topBg: 'linear-gradient(180deg, #0d2438 0%, #050e18 100%)',
    bottomBg: 'linear-gradient(180deg, #102a42 0%, #040c16 100%)',
    lightingPreset: 'studio',
    theme: { primary: '#38bdf8', accent: '#f472b6', stageTop: '#0d2438', stageBottom: '#050e18' },
  },
  {
    id: 'rose_garden',
    label: 'Rose Garden',
    emoji: '🌹',
    topBg: 'linear-gradient(180deg, #2d1224 0%, #11060e 100%)',
    bottomBg: 'linear-gradient(180deg, #1f241e 0%, #0e0a12 100%)',
    lightingPreset: 'daylight',
    theme: { primary: '#ec4899', accent: '#a7f3d0', stageTop: '#2d1224', stageBottom: '#11060e' },
  },
];

export function resolveMiAmorBackdrop(backdropId) {
  return MI_AMOR_BACKDROPS.find((b) => b.id === backdropId) || MI_AMOR_BACKDROPS[0];
}

function SlotAvatarPickerOverlay({
  slotLabel,
  selectedAvatarUrl,
  onSelect,
  onClose,
}) {
  return (
    <div
      data-testid={`mi-amor-picker-overlay-${slotLabel.toLowerCase()}`}
      className="absolute inset-0 z-30 flex flex-col bg-[#14050c]/95 backdrop-blur-md p-2.5 overflow-hidden"
    >
      <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-rose-400/25">
        <span className="text-[11px] font-bold text-amber-200">
          Choose {slotLabel} Avatar ({MAYA_AVATAR_PRESETS.length})
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-white/15 bg-white/5 p-1 text-rose-100 hover:text-white cursor-pointer"
          aria-label={`Close ${slotLabel} avatar picker`}
        >
          <X className="w-3 h-3" />
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-1.5 pr-1">
        {MAYA_AVATAR_PRESETS.map((av) => {
          const isSelected = av.id === selectedAvatarUrl;
          return (
            <button
              key={av.id}
              type="button"
              onClick={() => {
                onSelect?.(av.id);
                onClose?.();
              }}
              className={`group flex flex-col items-center gap-1 rounded-xl border p-1.5 text-center transition cursor-pointer ${
                isSelected
                  ? 'border-amber-300 bg-rose-500/30 shadow'
                  : 'border-white/10 bg-white/5 hover:border-rose-400/50 hover:bg-rose-500/15'
              }`}
            >
              <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-slate-950 shrink-0">
                {av.thumbnailUrl ? (
                  <img
                    src={av.thumbnailUrl}
                    alt={av.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-rose-200">
                    <UserRound className="w-4 h-4" />
                  </div>
                )}
              </div>
              <span className="text-[9.5px] font-medium text-white leading-tight line-clamp-1 w-full">
                {String(av.name || '').split('—')[0].trim()}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function MiAmorSplitStage({
  userAvatarUrl = '/avatars/everyday/everyday-barista.glb',
  userName = 'You',
  partnerAvatarUrl = '/avatars/everyday/everyday-barista.glb',
  partnerName = 'Alex',
  activeExpression = 'blushing',
  activeGesture = 'relaxed_natural',
  dualView = true,
  onToggleDualView = null,
  stage3dEnabled = true,
  onToggleStage3d = null,
  onChangeUserAvatar = null,
  onChangePartnerAvatar = null,
  backdropId = 'candlelit_velvet',
  onChangeBackdrop = null,
  activeBurst = null,
  ageVerified = true,
  onExitMiAmor = null,
  className = '',
}) {
  const [pickingSlot, setPickingSlot] = useState(null); // null | 'top' | 'bottom'
  const exprMeta = MI_AMOR_EXPRESSIONS.find((e) => e.id === activeExpression) || null;
  const gestureMeta = MI_AMOR_GESTURES.find((g) => g.id === activeGesture) || null;
  const backdrop = resolveMiAmorBackdrop(backdropId);

  return (
    <div
      data-testid="mi-amor-split-stage"
      data-backdrop={backdrop.id}
      className={`flex flex-col w-full h-full overflow-hidden bg-[#12040b] text-rose-50 ${className}`}
    >
      {/* Compact Romantic Top Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 border-b border-rose-400/25 bg-[#1d0712]/95 backdrop-blur-md">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-rose-500 to-amber-400 text-[11px] shadow">
            💖
          </span>
          <span className="text-[11px] font-bold tracking-tight text-white truncate">
            Mi Amor
          </span>
          <span className="hidden sm:inline-flex items-center rounded-full border border-rose-300/30 bg-rose-500/15 px-2 py-0.5 text-[9.5px] font-semibold text-rose-100 truncate">
            {dualView ? `Top/Bottom · ${userName} & ${partnerName}` : 'Solo Spotlight'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onChangeBackdrop && (
            <label className="inline-flex items-center gap-1 rounded-md border border-rose-400/30 bg-white/5 px-1.5 py-0.5 text-[10px] text-rose-100">
              <Palette className="w-2.5 h-2.5 text-amber-300 shrink-0" />
              <select
                data-testid="mi-amor-backdrop-select"
                aria-label="Romantic room backdrop"
                value={backdrop.id}
                onChange={(e) => onChangeBackdrop(e.target.value)}
                className="bg-transparent text-[10px] font-medium text-rose-100 outline-none cursor-pointer max-w-[104px]"
              >
                {MI_AMOR_BACKDROPS.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#1d0712] text-white">
                    {b.emoji} {b.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {onToggleDualView && (
            <button
              type="button"
              data-testid="mi-amor-toggle-dual"
              onClick={onToggleDualView}
              className="rounded-md border border-rose-400/35 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-rose-100 hover:bg-rose-500/25 transition cursor-pointer"
              title={dualView ? 'Switch to Solo Avatar' : 'Switch to Split-Level Dual Avatars'}
            >
              {dualView ? 'Split Dual' : 'Solo'}
            </button>
          )}
          {onToggleStage3d && (
            <button
              type="button"
              data-testid="mi-amor-toggle-3d"
              onClick={onToggleStage3d}
              className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-rose-100/85 hover:text-white transition cursor-pointer"
              title={stage3dEnabled ? 'Switch to Lite Emoji Stage' : 'Enable 3D Avatars'}
            >
              {stage3dEnabled ? '3D On' : 'Lite'}
            </button>
          )}
          {onExitMiAmor && (
            <button
              type="button"
              data-testid="mi-amor-stage-exit"
              onClick={onExitMiAmor}
              className="rounded-md border border-white/15 bg-white/5 p-1 text-rose-100/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title="Back to Maya Assistant"
              aria-label="Back to Maya Assistant"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Age Gate Locked Placeholder */}
      {!ageVerified ? (
        <div
          data-testid="mi-amor-stage-locked"
          className="flex-1 min-h-0 flex flex-col items-center justify-center p-6 text-center"
          style={{
            background: 'radial-gradient(circle at top, #420f24 0%, #16060e 70%, #0a0307 100%)',
          }}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/90 to-amber-400/90 text-2xl shadow-lg">
            <Heart className="w-6 h-6 text-[#1f0612] fill-current" />
          </div>
          <h3 className="text-sm font-bold text-white">Split-Level 3D Room Ready</h3>
          <p className="mt-1.5 max-w-[240px] text-[11px] leading-relaxed text-rose-100/75">
            Confirm you are 18+ in the panel to unlock the live top &amp; bottom avatar stage.
          </p>
        </div>
      ) : (
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          <MiAmorGiftVfxOverlay activeBurst={activeBurst} />

          {/* Top Avatar Slot */}
          <div
            data-testid="mi-amor-stage-top"
            style={{ background: backdrop.topBg }}
            className="relative flex-1 min-h-0 w-full overflow-hidden"
          >
            <div className="absolute left-2 top-2 z-20 flex items-center gap-1">
              <span className="pointer-events-none rounded-full border border-amber-300/35 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur-sm">
                Top · {userName}
              </span>
              {onChangeUserAvatar && (
                <button
                  type="button"
                  data-testid="mi-amor-pick-top-avatar"
                  onClick={() => setPickingSlot((s) => (s === 'top' ? null : 'top'))}
                  className="rounded-full border border-amber-300/40 bg-black/65 px-2 py-0.5 text-[9.5px] font-semibold text-amber-100 hover:bg-amber-400/25 backdrop-blur-sm transition cursor-pointer"
                >
                  Switch
                </button>
              )}
            </div>
            <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full border border-rose-300/25 bg-black/55 px-2 py-0.5 text-[9.5px] font-medium text-rose-100/90 backdrop-blur-sm">
              {exprMeta?.emoji || '🥰'} {exprMeta?.label || activeExpression}
            </span>

            {pickingSlot === 'top' && onChangeUserAvatar && (
              <SlotAvatarPickerOverlay
                slotLabel="Top"
                selectedAvatarUrl={userAvatarUrl}
                onSelect={onChangeUserAvatar}
                onClose={() => setPickingSlot(null)}
              />
            )}

            {stage3dEnabled ? (
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-xs text-rose-200/70">
                    Loading {userName}…
                  </div>
                }
              >
                <MayaAvatarStage
                  avatarUrl={userAvatarUrl}
                  emotion={activeExpression}
                  bodyPose={activeGesture}
                  framing="portrait"
                  lightingPreset={backdrop.lightingPreset}
                  theme={backdrop.theme}
                  showExpressionBar={false}
                  showStageControls={false}
                  className="w-full h-full"
                />
              </Suspense>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1.5 text-center p-4">
                <span className="text-5xl">{exprMeta?.emoji || '🥰'}</span>
                <span className="text-xs font-semibold text-amber-200">{userName}</span>
                <span className="text-[10px] text-rose-100/75">
                  Lite Stage · {exprMeta?.label || activeExpression} + {gestureMeta?.shortLabel || activeGesture}
                </span>
              </div>
            )}
          </div>

          {/* Horizontal Split-Level Divider */}
          {dualView && (
            <div className="relative h-[2px] shrink-0 bg-gradient-to-r from-rose-500/40 via-amber-300/75 to-pink-500/40 z-20">
              <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full border border-amber-300/60 bg-[#1d0712] text-[10px] shadow">
                💞
              </span>
            </div>
          )}

          {/* Bottom Avatar Slot */}
          {dualView && (
            <div
              data-testid="mi-amor-stage-bottom"
              style={{ background: backdrop.bottomBg }}
              className="relative flex-1 min-h-0 w-full overflow-hidden"
            >
              <div className="absolute left-2 top-2 z-20 flex items-center gap-1">
                <span className="pointer-events-none rounded-full border border-rose-300/35 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-rose-200 backdrop-blur-sm">
                  Bottom · {partnerName}
                </span>
                {onChangePartnerAvatar && (
                  <button
                    type="button"
                    data-testid="mi-amor-pick-bottom-avatar"
                    onClick={() => setPickingSlot((s) => (s === 'bottom' ? null : 'bottom'))}
                    className="rounded-full border border-rose-300/40 bg-black/65 px-2 py-0.5 text-[9.5px] font-semibold text-rose-100 hover:bg-rose-500/25 backdrop-blur-sm transition cursor-pointer"
                  >
                    Switch
                  </button>
                )}
              </div>
              <span className="pointer-events-none absolute right-2 top-2 z-10 rounded-full border border-amber-300/25 bg-black/55 px-2 py-0.5 text-[9.5px] font-medium text-amber-100/90 backdrop-blur-sm">
                {gestureMeta?.icon || '🫶'} {gestureMeta?.shortLabel || gestureMeta?.label || activeGesture}
              </span>

              {pickingSlot === 'bottom' && onChangePartnerAvatar && (
                <SlotAvatarPickerOverlay
                  slotLabel="Bottom"
                  selectedAvatarUrl={partnerAvatarUrl}
                  onSelect={onChangePartnerAvatar}
                  onClose={() => setPickingSlot(null)}
                />
              )}

              {stage3dEnabled ? (
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center text-xs text-rose-200/70">
                      Loading {partnerName}…
                    </div>
                  }
                >
                  <MayaAvatarStage
                    avatarUrl={partnerAvatarUrl}
                    emotion={activeExpression}
                    bodyPose={activeGesture}
                    framing="portrait"
                    lightingPreset={backdrop.lightingPreset}
                    theme={backdrop.theme}
                    showExpressionBar={false}
                    showStageControls={false}
                    className="w-full h-full"
                  />
                </Suspense>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 text-center p-4">
                  <span className="text-5xl">{gestureMeta?.icon || '🫶'}</span>
                  <span className="text-xs font-semibold text-rose-200">{partnerName}</span>
                  <span className="text-[10px] text-rose-100/75">
                    Lite Stage · {gestureMeta?.label || activeGesture}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Compact Bottom Status Strip */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-2.5 py-1 border-t border-rose-400/20 bg-[#18060f]/95 text-[10px] text-rose-100/80">
        <span className="truncate">
          {backdrop.emoji} {backdrop.label} · {exprMeta?.emoji || '🥰'} {exprMeta?.label || activeExpression}
        </span>
        <span className="text-amber-200/85 truncate">
          {gestureMeta?.icon || '🫶'} {gestureMeta?.shortLabel || gestureMeta?.label || activeGesture}
        </span>
      </div>
    </div>
  );
}
