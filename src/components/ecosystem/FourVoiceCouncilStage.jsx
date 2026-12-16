import React from 'react';
import { Check, RotateCcw, Shuffle, Sparkles, Users } from 'lucide-react';
import MayaAvatarStage from './MayaAvatarStage';
import { MAYA_AVATAR_PRESETS, getMayaAvatarPreset } from '../../services/mayaEngine';

export const COUNCIL_AVATARS_STORAGE_KEY = 'sentaient_maya_council_avatars_v1';

export const COUNCIL_SEATS = [
  {
    id: 'visionary',
    role: 'Visionary',
    accent: '#38BDF8',
    defaultAvatarId: '/avatars/enterprise/business-male-ceo.glb',
  },
  {
    id: 'realist',
    role: 'Realist',
    accent: '#10B981',
    defaultAvatarId: '/avatars/enterprise/business-female-02.glb',
  },
  {
    id: 'contrarian',
    role: 'Contrarian',
    accent: '#F59E0B',
    defaultAvatarId: '/avatars/enterprise/business-male-02.glb',
  },
  {
    id: 'advocate',
    role: 'User Advocate',
    accent: '#C084FC',
    defaultAvatarId: '/avatars/enterprise/business-female-04.glb',
  },
];

const VALID_AVATAR_IDS = new Set(MAYA_AVATAR_PRESETS.map((av) => av.id));

export function normalizeCouncilAvatars(rawIds) {
  const arr = Array.isArray(rawIds) ? rawIds : [];
  return COUNCIL_SEATS.map((seat, idx) => {
    const candidate = String(arr[idx] || '').trim();
    if (!candidate) return seat.defaultAvatarId;
    if (VALID_AVATAR_IDS.has(candidate)) return candidate;
    const canonical = getMayaAvatarPreset(candidate);
    return canonical && VALID_AVATAR_IDS.has(canonical.id) ? canonical.id : seat.defaultAvatarId;
  });
}

export function randomizeCouncilAvatars() {
  const pool = [...MAYA_AVATAR_PRESETS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return COUNCIL_SEATS.map((_, idx) => pool[idx % pool.length].id);
}

export function parseCouncilSpeechSegments(rawText) {
  const input = String(rawText || '').trim();
  if (!input) return [];

  const headingRx =
    /(?:^|\n|\s{2,})(?:[-•*#>]|\d+\.)*\s*(?:[^\w\n]{0,6})?\**\s*(?:the\s+)?(visionary|realist|contrarian(?:\s*\([^)]*\))?|user\s+advocate)\b(?:\s*\([^)]*\))?\**\s*[:—-]\**\s*/gi;

  const matches = [];
  let m;
  while ((m = headingRx.exec(input)) !== null) {
    const key = String(m[1] || '').toLowerCase().trim();
    let seatIdx = 0;
    let role = 'Visionary';
    if (key.startsWith('realist')) {
      seatIdx = 1;
      role = 'Realist';
    } else if (key.startsWith('contrarian')) {
      seatIdx = 2;
      role = 'Contrarian';
    } else if (key.startsWith('user')) {
      seatIdx = 3;
      role = 'User Advocate';
    }
    matches.push({ seatIdx, role, index: m.index, end: m.index + m[0].length });
  }

  if (matches.length < 2) return [];
  const distinctSeats = new Set(matches.map((item) => item.seatIdx));
  if (distinctSeats.size < 2) return [];

  const segments = [];
  for (let i = 0; i < matches.length; i += 1) {
    const curr = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].index : input.length;
    const cleanBody = input
      .slice(curr.end, nextStart)
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_`#>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanBody) {
      segments.push({ seatIdx: curr.seatIdx, role: curr.role, text: cleanBody });
    }
  }
  return segments;
}

export function loadCouncilAvatars() {
  const defaults = COUNCIL_SEATS.map((s) => s.defaultAvatarId);
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(COUNCIL_AVATARS_STORAGE_KEY);
    if (!raw) return defaults;
    return normalizeCouncilAvatars(JSON.parse(raw));
  } catch {
    return defaults;
  }
}

export function saveCouncilAvatars(ids) {
  const normalized = normalizeCouncilAvatars(ids);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COUNCIL_AVATARS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage quota errors
    }
  }
  return normalized;
}

function getShortAvatarName(preset) {
  if (!preset?.name) return 'Avatar';
  return preset.name.split('—')[0].split('(')[0].trim();
}

function AvatarGroupedOptions() {
  const pro = MAYA_AVATAR_PRESETS.filter((av) => av.category === 'professional' || av.enterpriseRecommended);
  const life = MAYA_AVATAR_PRESETS.filter((av) => av.category === 'lifestyle');
  const std = MAYA_AVATAR_PRESETS.filter(
    (av) => !av.enterpriseRecommended && av.category !== 'professional' && av.category !== 'lifestyle'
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

export function CouncilRosterPicker({
  councilAvatars,
  activeSeat = 0,
  onSelectSeat,
  onChangeAvatar,
  onRandomize,
  onReset,
  onClose,
  isLightTheme = false,
  compact = false,
}) {
  const seats = normalizeCouncilAvatars(councilAvatars);

  return (
    <div
      className={`shrink-0 px-3 py-2.5 border-b space-y-2 ${
        isLightTheme
          ? 'border-slate-200 bg-slate-100/95 text-slate-900'
          : 'border-white/10 bg-[#091126]/95 text-white'
      }`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-semibold">
          <Users className="w-3.5 h-3.5" />
          4-Voice Council Roster
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[10px] font-semibold cursor-pointer transition"
            title="Pick 4 distinct random avatars"
          >
            <Shuffle className="w-3 h-3 text-cyan-300" />
            Randomize 4
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] text-slate-300 cursor-pointer transition"
            title="Reset to default Executive Council"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-semibold cursor-pointer transition"
          >
            <Check className="w-3 h-3" />
            Done
          </button>
        </div>
      </div>

      <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-1.5`}>
        {COUNCIL_SEATS.map((seat, idx) => {
          const seatAvatarId = seats[idx];
          const preset = getMayaAvatarPreset(seatAvatarId);
          const isActive = activeSeat === idx;
          return (
            <div
              key={seat.id}
              onClick={() => onSelectSeat?.(idx)}
              className={`flex items-center gap-2 p-1.5 rounded-xl border transition cursor-pointer ${
                isActive
                  ? isLightTheme
                    ? 'bg-sky-50 border-sky-400'
                    : 'bg-white/10 border-cyan-400/60'
                  : isLightTheme
                  ? 'bg-white border-slate-200 hover:border-slate-300'
                  : 'bg-black/35 border-white/10 hover:border-white/25'
              }`}
            >
              {preset?.thumbnailUrl ? (
                <img
                  src={preset.thumbnailUrl}
                  alt={preset.name}
                  className="w-8 h-8 rounded-full object-cover object-top border shrink-0"
                  style={{ borderColor: seat.accent }}
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center border shrink-0 bg-slate-900"
                  style={{ borderColor: seat.accent }}
                >
                  <Sparkles className="w-4 h-4" style={{ color: seat.accent }} />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seat.accent }}
                  />
                  <span className="text-[10px] font-mono uppercase font-bold tracking-wide truncate">
                    {seat.role}
                  </span>
                </div>
                <select
                  value={seatAvatarId}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onChangeAvatar?.(idx, e.target.value)}
                  aria-label={`Select avatar for ${seat.role}`}
                  className={`w-full rounded-lg border px-1.5 py-0.5 text-[11px] font-medium cursor-pointer outline-none ${
                    isLightTheme
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#070d1b] border-white/15 text-slate-100'
                  }`}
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

export default function FourVoiceCouncilStage({
  councilAvatars,
  activeSeat = 0,
  onSelectSeat,
  onChangeAvatar,
  avatarRenderMode = '3d',
  framing = 'face',
  theme = null,
  isSpeaking = false,
  isListening = false,
  isThinking = false,
  emotion = 'happy',
  gesture = 'idle',
  audioAnalyser = null,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
}) {
  const seats = normalizeCouncilAvatars(councilAvatars);

  return (
    <div className="grid grid-cols-2 grid-rows-2 w-full h-full gap-[1px] bg-white/15">
      {COUNCIL_SEATS.map((seat, idx) => {
        const seatAvatarId = seats[idx];
        const preset = getMayaAvatarPreset(seatAvatarId);
        const isActive = activeSeat === idx;
        const seatSpeaking = Boolean(isSpeaking && isActive);

        return (
          <div
            key={seat.id}
            data-testid={`council-quadrant-${idx}`}
            onClick={() => onSelectSeat?.(idx)}
            style={
              isActive
                ? { boxShadow: `inset 0 0 0 1.5px ${seat.accent}` }
                : undefined
            }
            className="relative w-full h-full min-w-0 min-h-0 overflow-hidden bg-[#060b18] group cursor-pointer"
          >
            {avatarRenderMode === 'photorealistic' ? (
              <div className="w-full h-full bg-gradient-to-b from-slate-900 via-slate-950 to-black flex flex-col items-center justify-center p-2 text-center">
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 transition-transform duration-150 ${
                    seatSpeaking ? 'scale-105 shadow-[0_0_18px_rgba(56,189,248,0.45)]' : ''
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
                      <Sparkles className="w-6 h-6" style={{ color: seat.accent }} />
                    )}
                  </div>
                </div>
                <div className="mt-1 text-[10px] font-bold text-white truncate max-w-full px-1">
                  {getShortAvatarName(preset)}
                </div>
              </div>
            ) : (
              <MayaAvatarStage
                avatarUrl={seatAvatarId}
                framing={framing}
                theme={theme}
                isSpeaking={seatSpeaking}
                isListening={Boolean(isListening && isActive)}
                isThinking={isThinking}
                emotion={isActive ? emotion : 'neutral'}
                showExpressionBar={false}
                gesture={isActive ? gesture : 'idle'}
                audioAnalyser={isActive ? audioAnalyser : null}
                lipSyncEnabled={lipSyncEnabled}
                lipSyncIntensity={lipSyncIntensity}
                className="w-full h-full"
              />
            )}

            {/* Top-left Role Badge */}
            <div className="pointer-events-none absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/75 border border-white/15 backdrop-blur-md max-w-[calc(100%-12px)]">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: seat.accent }}
              />
              <span className="text-[9px] font-mono font-bold uppercase tracking-wide text-white truncate">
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
              className="absolute bottom-1.5 left-1.5 z-10 max-w-[calc(100%-12px)] rounded-md bg-black/75 hover:bg-black/90 border border-white/20 backdrop-blur-md transition"
            >
              <div
                aria-hidden="true"
                className="px-1.5 py-0.5 flex items-center gap-1 text-[10px] font-medium text-slate-100 truncate"
              >
                <span className="truncate">{getShortAvatarName(preset)}</span>
                <span className="text-[9px] text-cyan-300 shrink-0">▾</span>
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
