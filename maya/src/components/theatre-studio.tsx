'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Upload,
  BookOpen,
  Users,
  Mic,
  Volume2,
  Check,
  Sparkles,
  Settings,
  ChevronRight,
  Maximize2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  parseScriptText,
  extractUniqueCharacters,
  autoAssignCast,
  CURATED_THEATRE_SCENES,
  type ScriptLine,
  type CastMember,
  type TheatreScene,
} from '@/lib/theatre-engine';
import { AVATAR_PRESET_OPTIONS } from '@/lib/avatar-presets';

interface TheatreStudioProps {
  onSpeakLine?: (text: string, voiceName: string, avatarUrl: string) => Promise<void>;
  onStopSpeaking?: () => void;
  onSelectAvatar?: (avatarUrl: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function TheatreStudio({
  onSpeakLine,
  onStopSpeaking,
  onSelectAvatar,
  isOpen,
  onClose,
}: TheatreStudioProps) {
  const [activeScene, setActiveScene] = useState<TheatreScene>(CURATED_THEATRE_SCENES[0]);
  const [lines, setLines] = useState<ScriptLine[]>([]);
  const [cast, setCast] = useState<Record<string, CastMember>>({});
  const [currentLineIndex, setCurrentLineIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isWaitingForUser, setIsWaitingForUser] = useState<boolean>(false);
  const [showCastModal, setShowCastModal] = useState<boolean>(false);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [customText, setCustomText] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Initialize scene
  useEffect(() => {
    if (activeScene) {
      const parsed = parseScriptText(activeScene.rawText);
      setLines(parsed);
      const chars = extractUniqueCharacters(parsed).map((c) => c.name);
      const assigned = autoAssignCast(chars, userRole || undefined);
      setCast(assigned);
      setCurrentLineIndex(0);
      setIsPlaying(false);
      setIsWaitingForUser(false);
    }
  }, [activeScene, userRole]);

  // Auto-scroll to active line
  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentLineIndex]);

  // Playback execution loop
  useEffect(() => {
    let active = true;

    async function executeCurrentLine() {
      if (!isPlaying || currentLineIndex >= lines.length || isWaitingForUser) return;

      const line = lines[currentLineIndex];
      const speakerCast = cast[line.speaker] || cast['Narrator'];

      // If this line belongs to the user, halt and wait for user cue
      if (speakerCast?.isUser) {
        setIsWaitingForUser(true);
        return;
      }

      // Switch avatar in 3D viewport if assigned
      if (speakerCast?.avatarId && onSelectAvatar) {
        onSelectAvatar(speakerCast.avatarId);
      }

      // Deliver speech
      if (onSpeakLine) {
        try {
          await onSpeakLine(line.text, speakerCast?.voiceName || 'Algenib', speakerCast?.avatarId || '');
        } catch (e) {
          console.warn('Theatre speech error:', e);
        }
      } else {
        // Fallback simulate speech duration based on word count
        const wordCount = line.text.split(' ').length;
        const duration = Math.max(1200, (wordCount / (2.5 * playbackSpeed)) * 1000);
        await new Promise((r) => setTimeout(r, duration));
      }

      if (!active || !isPlayingRef.current) return;

      // Advance to next line
      if (currentLineIndex + 1 < lines.length) {
        setCurrentLineIndex((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    }

    executeCurrentLine();

    return () => {
      active = false;
    };
  }, [isPlaying, currentLineIndex, isWaitingForUser, lines, cast, playbackSpeed, onSpeakLine, onSelectAvatar]);

  const handleUserFinishedLine = () => {
    setIsWaitingForUser(false);
    if (currentLineIndex + 1 < lines.length) {
      setCurrentLineIndex((prev) => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      onStopSpeaking?.();
    } else {
      if (currentLineIndex >= lines.length - 1) {
        setCurrentLineIndex(0);
      }
      setIsPlaying(true);
      setIsWaitingForUser(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const newScene: TheatreScene = {
          id: `custom-${Date.now()}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          description: `Custom uploaded script (${file.name})`,
          rawText: content,
          roles: [],
        };
        setActiveScene(newScene);
        setShowUploadModal(false);
      }
    };
    reader.readAsText(file);
  };

  const handleCustomTextSubmit = () => {
    if (!customText.trim()) return;
    const newScene: TheatreScene = {
      id: `custom-${Date.now()}`,
      title: customTitle.trim() || 'Custom Script / Book Excerpt',
      description: 'Pasted custom screenplay or novel dialogue',
      rawText: customText,
      roles: [],
    };
    setActiveScene(newScene);
    setShowUploadModal(false);
    setCustomText('');
    setCustomTitle('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-xl animate-fadeIn font-sans">
      <div className="relative w-full max-w-5xl h-[90vh] bg-slate-900/95 border border-cyan-400/30 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        
        {/* Top Header */}
        <div className="p-4 sm:px-6 bg-slate-950/90 border-b border-cyan-400/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-md shadow-cyan-500/30">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Multi-Voice Theatre Studio
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  Audiobook &amp; Script Reader
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Act out novels and screenplays with separate 3D avatars, or read a part interactively!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Scene Selector */}
            <select
              value={activeScene.id}
              onChange={(e) => {
                const found = CURATED_THEATRE_SCENES.find((s) => s.id === e.target.value);
                if (found) setActiveScene(found);
              }}
              className="bg-slate-800/80 border border-cyan-400/30 text-xs text-cyan-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            >
              {CURATED_THEATRE_SCENES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            {/* Cast Button */}
            <button
              onClick={() => setShowCastModal(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-cyan-300 border border-cyan-400/30 flex items-center gap-1.5 transition-all"
              title="Assign 3D avatars and voices to each character"
            >
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">Cast Matrix</span>
            </button>

            {/* Upload Button */}
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-600 hover:from-cyan-400 hover:to-teal-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-500/20 transition-all"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Script</span>
            </button>

            {/* Close Button */}
            <button
              onClick={() => {
                setIsPlaying(false);
                onStopSpeaking?.();
                onClose();
              }}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* User Role Banner (If User Selected a Role) */}
        {userRole && (
          <div className="bg-gradient-to-r from-cyan-950/70 via-teal-900/50 to-slate-950 px-6 py-2 border-b border-cyan-400/20 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-cyan-300">
              <Mic className="w-4 h-4 text-cyan-400 animate-pulse" />
              <span>
                <strong>Your Role:</strong> You are reading <strong>{userRole}</strong>. The AI will speak all other parts and pause when it's your cue!
              </span>
            </div>
            <button
              onClick={() => setUserRole(null)}
              className="text-[11px] font-mono text-slate-400 hover:text-cyan-200 underline"
            >
              Switch to AI Table Read (All Roles)
            </button>
          </div>
        )}

        {/* Script Teleprompter View */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-4 bg-slate-950/60 custom-scrollbar">
          {lines.map((line, idx) => {
            const isCurrent = idx === currentLineIndex;
            const speakerCast = cast[line.speaker] || cast['Narrator'];
            const isUserLine = speakerCast?.isUser;

            return (
              <div
                key={line.id}
                ref={isCurrent ? activeLineRef : null}
                onClick={() => {
                  setCurrentLineIndex(idx);
                  setIsWaitingForUser(isUserLine || false);
                }}
                className={cn(
                  "p-4 rounded-2xl border transition-all duration-300 cursor-pointer select-none",
                  isCurrent
                    ? isUserLine
                      ? "bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-slate-900 border-amber-400/50 shadow-lg shadow-amber-500/20 scale-[1.01]"
                      : "bg-gradient-to-r from-cyan-500/20 via-teal-500/10 to-slate-900 border-cyan-400/60 shadow-xl shadow-cyan-500/20 scale-[1.01]"
                    : "bg-slate-900/50 border-slate-800/80 hover:border-slate-700/80 opacity-70 hover:opacity-100"
                )}
              >
                <div className="flex items-center justify-between mb-1.5 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-[11px]",
                        isUserLine
                          ? "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                          : "bg-cyan-500/20 text-cyan-300 border border-cyan-400/30"
                      )}
                    >
                      {isUserLine ? `👤 You (${line.speaker})` : line.speaker}
                    </span>
                    {!isUserLine && speakerCast && (
                      <span className="text-[10px] text-slate-400">
                        {speakerCast.avatarName} • {speakerCast.voiceName}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500">
                    Line {idx + 1} of {lines.length}
                  </span>
                </div>

                {line.stageDirection && (
                  <p className="text-xs italic text-slate-400 font-serif mb-1">
                    ({line.stageDirection})
                  </p>
                )}

                <p
                  className={cn(
                    "text-sm sm:text-base leading-relaxed",
                    isCurrent ? "text-white font-medium" : "text-slate-300"
                  )}
                >
                  {line.text}
                </p>
              </div>
            );
          })}
        </div>

        {/* User Turn / Cue Floating Callout */}
        {isWaitingForUser && (
          <div className="p-4 bg-gradient-to-r from-amber-950/90 via-orange-950/80 to-slate-950 border-t border-amber-400/40 flex items-center justify-between gap-4 animate-bounce-subtle">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 font-bold text-lg">
                🎤
              </div>
              <div>
                <p className="text-xs font-mono text-amber-300 font-bold uppercase tracking-wider">
                  Your Cue! Read Your Line Out Loud
                </p>
                <p className="text-xs text-slate-300 font-serif italic">
                  &ldquo;{lines[currentLineIndex]?.text}&rdquo;
                </p>
              </div>
            </div>

            <button
              onClick={handleUserFinishedLine}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/30 active:scale-95 transition-all shrink-0"
            >
              <span>Done (Next Line)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Bottom Playback & Speed Bar */}
        <div className="p-4 bg-slate-950/95 border-t border-cyan-400/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (currentLineIndex > 0) {
                  setCurrentLineIndex((prev) => prev - 1);
                  setIsWaitingForUser(false);
                }
              }}
              disabled={currentLineIndex === 0}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-all"
              title="Previous Line"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={togglePlay}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-teal-500 hover:from-cyan-300 hover:to-teal-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg shadow-cyan-500/30 active:scale-95 transition-all"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950" />}
              <span>{isPlaying ? 'Pause Read' : 'Play Table Read'}</span>
            </button>

            <button
              onClick={() => {
                if (currentLineIndex + 1 < lines.length) {
                  setCurrentLineIndex((prev) => prev + 1);
                  setIsWaitingForUser(false);
                }
              }}
              disabled={currentLineIndex >= lines.length - 1}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-all"
              title="Next Line"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Progress Indicator */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-400">
            <span>
              {currentLineIndex + 1} / {lines.length} Lines
            </span>
            <div className="w-28 bg-slate-800 h-1.5 rounded-full overflow-hidden border border-cyan-400/20">
              <div
                className="bg-gradient-to-r from-cyan-400 to-teal-400 h-full transition-all duration-300"
                style={{ width: `${((currentLineIndex + 1) / Math.max(1, lines.length)) * 100}%` }}
              />
            </div>
          </div>

          {/* Speed & Role Controls */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-slate-400 hidden md:inline">Speed:</span>
            {[0.8, 1.0, 1.25].map((s) => (
              <button
                key={s}
                onClick={() => setPlaybackSpeed(s)}
                className={cn(
                  "px-2 py-1 rounded-lg text-xs font-mono transition-all",
                  playbackSpeed === s
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 font-bold"
                    : "text-slate-400 hover:text-white"
                )}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Cast Matrix Modal */}
        {showCastModal && (
          <div className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-md p-6 flex flex-col justify-between animate-fadeIn">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-cyan-400/20 mb-4">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-base font-bold text-white">Cast Assignment Matrix</h3>
                </div>
                <button
                  onClick={() => setShowCastModal(false)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                {Object.values(cast).map((member) => (
                  <div
                    key={member.characterName}
                    className="p-3 bg-slate-900 border border-cyan-400/20 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <span className="font-bold text-sm text-cyan-300">{member.characterName}</span>
                      <p className="text-xs text-slate-400">
                        {member.isUser ? 'Assigned to You (Read Out Loud)' : `Voice: ${member.voiceName}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Play as User Toggle */}
                      <button
                        onClick={() => {
                          const nextIsUser = !member.isUser;
                          setUserRole(nextIsUser ? member.characterName : null);
                          setCast((prev) => ({
                            ...prev,
                            [member.characterName]: { ...member, isUser: nextIsUser },
                          }));
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-mono flex items-center gap-1.5 border transition-all",
                          member.isUser
                            ? "bg-amber-400/20 text-amber-300 border-amber-400/50 font-bold"
                            : "bg-slate-800 text-slate-400 border-slate-700 hover:text-cyan-200"
                        )}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>{member.isUser ? "You're Reading" : "Read as Me"}</span>
                      </button>

                      {/* Avatar Selector */}
                      {!member.isUser && (
                        <select
                          value={member.avatarId}
                          onChange={(e) => {
                            const preset = AVATAR_PRESET_OPTIONS.find((p) => p.id === e.target.value);
                            if (preset) {
                              setCast((prev) => ({
                                ...prev,
                                [member.characterName]: {
                                  ...member,
                                  avatarId: preset.id,
                                  avatarName: preset.name,
                                  voiceName: preset.defaultVoice || member.voiceName,
                                },
                              }));
                            }
                          }}
                          className="bg-slate-800 text-xs text-slate-200 rounded-xl px-2.5 py-1.5 border border-cyan-400/30"
                        >
                          {AVATAR_PRESET_OPTIONS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-cyan-400/20 flex justify-end">
              <button
                onClick={() => setShowCastModal(false)}
                className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
              >
                Apply Cast Settings
              </button>
            </div>
          </div>
        )}

        {/* Upload Custom Script Modal */}
        {showUploadModal && (
          <div className="absolute inset-0 z-20 bg-slate-950/95 backdrop-blur-md p-6 flex flex-col justify-between animate-fadeIn">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-cyan-400/20 mb-4">
                <div className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-base font-bold text-white">Import Script, Novel, or Screenplay</h3>
                </div>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-cyan-300 mb-1">Upload File (.txt, .md, .pdf):</label>
                  <input
                    type="file"
                    accept=".txt,.md,.pdf,.json"
                    onChange={handleFileUpload}
                    className="block w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-cyan-500/20 file:text-cyan-300 hover:file:bg-cyan-500/30 cursor-pointer"
                  />
                </div>

                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-slate-800"></div>
                  <span className="flex-shrink mx-4 text-xs text-slate-500 font-mono">OR PASTE TEXT BELOW</span>
                  <div className="flex-grow border-t border-slate-800"></div>
                </div>

                <div>
                  <input
                    type="text"
                    placeholder="Script Title (e.g. Hamlet Act 1, Project Apollo...)"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full bg-slate-900 border border-cyan-400/30 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 mb-2 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  />
                  <textarea
                    rows={8}
                    placeholder="Paste screenplay dialogue or novel excerpt here... Format:&#10;SPEAKER: Dialogue line&#10;OR&#10;ROMEO&#10;Soft! What light through yonder window breaks?"
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    className="w-full bg-slate-900 border border-cyan-400/30 rounded-2xl p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-cyan-400/20 flex justify-end gap-3">
              <button
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCustomTextSubmit}
                disabled={!customText.trim()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-500 hover:from-cyan-300 hover:to-teal-400 text-slate-950 font-bold text-xs disabled:opacity-40"
              >
                Parse &amp; Load Stage
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
