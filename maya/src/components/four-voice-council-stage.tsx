'use client';

import React from 'react';
import { Check, RotateCcw, Shuffle, Sparkles, Users } from 'lucide-react';
import VrmMaya, { type AvatarGesture } from './vrm-maya';
import type { MayaMood } from '@/lib/types';
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from '@/lib/avatar-presets';
import { COUNCIL_SEATS, normalizeCouncilAvatars } from '@/lib/council-avatars';

function getShortAvatarName(preset?: { name?: string }) {
  if (!preset?.name) return 'Avatar';
  return preset.name.split('—')[0].split('(')[0].trim();
}

function AvatarGroupedOptions() {
  const pro = AVATAR_PRESET_OPTIONS.filter((av) => av.styleCategory === 'professional');
  const life = AVATAR_PRESET_OPTIONS.filter((av) => av.styleCategory === 'lifestyle');
  const std = AVATAR_PRESET_OPTIONS.filter(
    (av) => av.styleCategory !== 'professional' && av.styleCategory !== 'lifestyle'
  );
  return (
    <>
      <optgroup label="Professional & Enterprise Suite" className="bg-[#070d1b] text-amber-300">
        {pro.map((av) => (
          <option key={av.id} value={av.id} className="bg-[#070d1b] text-white">
            {av.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Everyday, Sports & Lifestyle Humans" className="bg-[#070d1b] text-emerald-300">
        {life.map((av) => (
          <option key={av.id} value={av.id} className="bg-[#070d1b] text-white">
            {av.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Standard & Creative Avatars" className="bg-[#070d1b] text-cyan-300">
        {std.map((av) => (
          <option key={av.id} value={av.id} className="bg-[#070d1b] text-white">
            {av.name}
          </option>
        ))}
      </optgroup>
    </>
  );
}

interface MayaCouncilRosterPickerProps {
  councilAvatars: string[];
  activeSeat?: number;
  onSelectSeat?: (idx: number) => void;
  onChangeAvatar?: (idx: number, avatarId: string) => void;
  onRandomize?: () => void;
  onReset?: () => void;
  onClose?: () => void;
}

export function MayaCouncilRosterPicker({
  councilAvatars,
  activeSeat = 0,
  onSelectSeat,
  onChangeAvatar,
  onRandomize,
  onReset,
  onClose,
}: MayaCouncilRosterPickerProps) {
  const seats = normalizeCouncilAvatars(councilAvatars);

  return (
    <div className="w-[94%] max-w-2xl bg-slate-950/95 backdrop-blur-xl border border-cyan-400/35 rounded-2xl p-3.5 shadow-2xl shadow-cyan-500/20 space-y-2.5 text-white">
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-cyan-400/15 pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-cyan-300 font-bold">
          <Users className="w-3.5 h-3.5" />
          4-Voice Council Roster (4 Equal Windows)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold cursor-pointer transition"
            title="Pick 4 distinct random avatars"
          >
            <Shuffle className="w-3 h-3 text-cyan-300" />
            Randomize 4
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-300 cursor-pointer transition"
            title="Reset to default Executive Council"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer transition"
          >
            <Check className="w-3 h-3" />
            Done
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {COUNCIL_SEATS.map((seat, idx) => {
          const seatAvatarId = seats[idx];
          const preset = getAvatarPresetById(seatAvatarId);
          const isActive = activeSeat === idx;
          return (
            <div
              key={seat.id}
              onClick={() => onSelectSeat?.(idx)}
              className={`flex items-center gap-2.5 p-2 rounded-xl border transition cursor-pointer ${
                isActive
                  ? 'bg-white/10 border-cyan-400/70'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
              }`}
            >
              {preset?.thumbnailUrl ? (
                <img
                  src={preset.thumbnailUrl}
                  alt={preset.name}
                  className="w-9 h-9 rounded-full object-cover object-top border-2 shrink-0"
                  style={{ borderColor: seat.accent }}
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center border-2 shrink-0 bg-slate-950"
                  style={{ borderColor: seat.accent }}
                >
                  <Sparkles className="w-4 h-4" style={{ color: seat.accent }} />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seat.accent }}
                  />
                  <span className="text-[10px] font-mono uppercase font-bold tracking-wide text-slate-200 truncate">
                    Window {idx + 1} · {seat.role}
                  </span>
                </div>
                <select
                  value={seatAvatarId}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onChangeAvatar?.(idx, e.target.value)}
                  aria-label={`Select avatar for ${seat.role}`}
                  className="w-full rounded-lg border border-slate-700 bg-[#070d1b] text-slate-100 px-2 py-1 text-[11px] font-medium cursor-pointer outline-none"
                >
                  <AvatarGroupedOptions />
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface FourVoiceCouncilStageProps {
  councilAvatars: string[];
  activeSeat?: number;
  onSelectSeat?: (idx: number) => void;
  onChangeAvatar?: (idx: number, avatarId: string) => void;
  avatarRenderMode?: '3d' | 'photorealistic';
  backdropId?: 'boardroom' | 'hologram' | 'zen' | 'cyberpunk' | 'library';
  mayaMood: MayaMood;
  isSpeaking: boolean;
  audioAnalyser?: AnalyserNode | null;
  lipSyncEnabled?: boolean;
  lipSyncIntensity?: 'subtle' | 'balanced' | 'expressive';
  activeGesture?: AvatarGesture;
  conversationTurnCount?: number;
  onOpenSettings?: () => void;
}

export default function FourVoiceCouncilStage({
  councilAvatars,
  activeSeat = 0,
  onSelectSeat,
  onChangeAvatar,
  avatarRenderMode = '3d',
  backdropId,
  mayaMood,
  isSpeaking,
  audioAnalyser,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  activeGesture = 'idle',
  conversationTurnCount,
  onOpenSettings,
}: FourVoiceCouncilStageProps) {
  const seats = normalizeCouncilAvatars(councilAvatars);

  return (
    <div className="grid grid-cols-2 grid-rows-2 w-full h-full gap-[2px] bg-slate-800/80">
      {COUNCIL_SEATS.map((seat, idx) => {
        const seatAvatarId = seats[idx];
        const preset = getAvatarPresetById(seatAvatarId);
        const isActive = activeSeat === idx;
        const seatSpeaking = Boolean(isSpeaking && isActive);

        return (
          <div
            key={seat.id}
            data-testid={`council-quadrant-${idx}`}
            onClick={() => onSelectSeat?.(idx)}
            style={
              isActive
                ? { boxShadow: `inset 0 0 0 2px ${seat.accent}` }
                : undefined
            }
            className="relative w-full h-full min-w-0 min-h-0 overflow-hidden bg-[#060b18] group cursor-pointer"
          >
            {avatarRenderMode === 'photorealistic' ? (
              <div className="w-full h-full bg-gradient-to-b from-slate-900 via-slate-950 to-black flex flex-col items-center justify-center p-3 text-center">
                <div
                  className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full p-0.5 transition-transform duration-150 ${
                    seatSpeaking ? 'scale-105 shadow-[0_0_24px_rgba(56,189,248,0.45)]' : ''
                  }`}
                  style={{ backgroundColor: seat.accent }}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-slate-950 flex items-center justify-center">
                    {preset?.thumbnailUrl ? (
                      <img
                        src={preset.thumbnailUrl}
                        alt={preset.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <Sparkles className="w-8 h-8" style={{ color: seat.accent }} />
                    )}
                  </div>
                </div>
                <div className="mt-1.5 text-xs font-bold text-white truncate max-w-full px-2">
                  {getShortAvatarName(preset)}
                </div>
              </div>
            ) : (
              <VrmMaya
                mayaUrl={seatAvatarId}
                emotion={(isActive ? mayaMood : 'neutral') as any}
                isSpeaking={seatSpeaking}
                audioAnalyser={isActive ? audioAnalyser : null}
                lipSyncEnabled={lipSyncEnabled}
                lipSyncIntensity={lipSyncIntensity}
                userTier="ultra"
                showWatermarkForTiers={[]}
                compact={true}
                backdropId={backdropId}
                lowPowerMode={true}
                conversationTurnCount={conversationTurnCount}
                activeGesture={isActive ? activeGesture : 'idle'}
                onOpenSettings={onOpenSettings}
              />
            )}

            {/* Top-left Role Badge */}
            <div className="pointer-events-none absolute top-2 left-2 z-10 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/75 border border-white/15 backdrop-blur-md max-w-[calc(100%-16px)]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: seat.accent }}
              />
              <span className="text-[10px] font-mono font-bold uppercase tracking-wide text-white truncate">
                {seat.role}
              </span>
              {seatSpeaking && (
                <span
                  className="w-1.5 h-1.5 rounded-full animate-ping shrink-0"
                  style={{ backgroundColor: seat.accent }}
                />
              )}
            </div>

            {/* Bottom-left Compact Avatar Switcher */}
            <div
              onClick={(e) => e.stopPropagation()}
              title={`Choose avatar for ${seat.role}`}
              className="absolute bottom-2 left-2 z-20 max-w-[calc(100%-16px)] rounded-lg bg-black/80 hover:bg-black/95 border border-white/25 backdrop-blur-md transition"
            >
              <div
                aria-hidden="true"
                className="px-2 py-1 flex items-center gap-1 text-[11px] font-medium text-slate-100 truncate"
              >
                <span className="truncate">{getShortAvatarName(preset)}</span>
                <span className="text-[10px] text-cyan-300 shrink-0">▾</span>
              </div>
              <select
                value={seatAvatarId}
                aria-label={`Choose avatar for ${seat.role}`}
                onChange={(e) => onChangeAvatar?.(idx, e.target.value)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-[#070d1b] text-white text-xs"
              >
                <AvatarGroupedOptions />
              </select>
            </div>
          </div>
        );
      })}
    </div>
  );
}
