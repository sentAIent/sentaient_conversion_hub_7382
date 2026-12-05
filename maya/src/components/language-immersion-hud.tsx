'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Globe2,
  Volume2,
  Mic,
  Square,
  CheckCircle2,
  X,
  BookOpen,
  RotateCcw,
  GraduationCap,
  MessageSquare,
  Bell,
  AudioWaveform,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getTextDirection } from '@/lib/i18n-rtl';
import {
  IMMERSION_LANGUAGES,
  LANGUAGE_SCENARIOS,
  evaluatePronunciationAccuracy,
  getDueSrsCards,
  recordPracticeResult,
  reviewSrsCard,
  type CEFRLevel,
  type ImmersionLanguage,
  type PronunciationScoreResult,
  type SrsCard,
} from '@/lib/language-immersion';
import {
  getCurriculumTrack,
  loadTrackProgress,
  recordLessonOutcome,
  type SupportedLangPairCode,
} from '@/lib/language-curriculum';
import {
  translateDirectMessage,
  type TranslationRegister,
  type TranslationResult,
} from '@/lib/translation-engine';
import {
  VI_EN_MINIMAL_PAIRS,
  analyzeVoicePhonetics,
  classifyVietnameseLearnerError,
  type AcousticVoiceMetrics,
  type ViEnDiagnosticResult,
} from '@/lib/vi-to-en-tutor';
import {
  clearDmRoom,
  getLocalizedDmRoom,
  postDmMessage,
  type LocalizedDmMessage,
} from '@/lib/dm-room-store';
import {
  diagnoseContrastiveError,
  type ContrastiveDiagnosticResult,
} from '@/lib/contrastive-diagnostics';
import {
  getPlacementQuestions,
  scorePlacementTest,
  type PlacementResult,
} from '@/lib/cefr-placement';
import {
  SCRIPT_DRILLS,
  TONE_CONTOURS,
  scoreToneContourMatch,
} from '@/lib/tone-and-script-trainer';
import { scheduleDueSrsReminder } from '@/lib/study-reminders';
import {
  dubLocalizedMessage,
  startRoleplaySession,
  submitRoleplayTurn,
  type RoleplaySessionState,
} from '@/lib/roleplay-dialogue';
import {
  alignPhonemeTokens,
  type PhonemeAlignmentResult,
} from '@/lib/phoneme-alignment';
import {
  getStoriesForTrack,
  scoreStoryChoice,
} from '@/lib/interactive-stories';
import ScriptWritingPad from './script-writing-pad';
import {
  IELTS_12_MONTH_ROADMAP,
  IELTS_SPEAKING_PROMPTS,
  gradeIeltsSpeakingTurn,
  gradeIeltsWritingTask,
  gradeIeltsWritingWithAI,
  type IeltsBandBreakdown,
  type IeltsWritingFeedback,
  type IeltsAiSemanticFeedback,
} from '@/lib/ielts-engine';
import {
  IELTS_LISTENING_TESTS,
  IELTS_READING_TESTS,
  IELTS_TASK1_PROMPTS,
  IELTS_TASK2_PROMPTS,
  computeCompositeIeltsBand,
  scoreIeltsListening,
  scoreIeltsReading,
} from '@/lib/ielts-mock-exams';
import {
  buildDailyStudyPlan,
  seedBand7LexiconIntoSrs,
} from '@/lib/daily-study-loop';
import {
  evaluateShadowingRhythm,
  type ShadowingRhythmResult,
} from '@/lib/shadowing-rhythm';
import {
  READING_STRATEGY_LESSONS,
  WRITING_CRAFT_LESSONS,
  MULTILANG_READ_WRITE_MODULES,
  analyzeWritingCraft,
  evaluateWritingCraftDrill,
  type WritingCraftAnalysis,
} from '@/lib/reading-writing-curriculum';
import {
  loadIeltsMockHistory,
  loadIeltsMockHistoryFromSupabase,
  saveIeltsMockAttempt,
  type IeltsMockAttemptRecord,
} from '@/lib/supabase-language-sync';
import {
  computePitchContourComparison,
  ARTICULATION_GUIDES,
} from '@/lib/pronunciation-xray';
import { extractEssayFromImageDataUrl } from '@/lib/ocr-and-strokes';
import { useSupabase } from './supabase-provider';

interface LanguageImmersionHudProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeakPhrase?: (text: string, voiceName?: string) => Promise<void>;
}

const CEFR_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export default function LanguageImmersionHud({
  isOpen,
  onClose,
  onSpeakPhrase,
}: LanguageImmersionHudProps) {
  const { user } = useSupabase();
  const [selectedLang, setSelectedLang] = useState<ImmersionLanguage>(IMMERSION_LANGUAGES[0]);
  const [cefrLevel, setCefrLevel] = useState<CEFRLevel>('B1');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('default');
  const [activeTab, setActiveTab] = useState<'path' | 'readwrite' | 'ielts' | 'stories' | 'practice' | 'tones' | 'srs' | 'dm'>('path');
  const [rwLessonAnswers, setRwLessonAnswers] = useState<Record<string, number>>({});
  const [craftDrills, setCraftDrills] = useState<Record<string, string>>({});
  const [craftDrillResults, setCraftDrillResults] = useState<Record<string, ReturnType<typeof evaluateWritingCraftDrill>>>({});
  const [selectedMultilangIdx, setSelectedMultilangIdx] = useState(0);
  const [multilangChoice, setMultilangChoice] = useState<Record<string, number>>({});
  const [multilangWriting, setMultilangWriting] = useState<Record<string, string>>({});
  const [multilangSubmitted, setMultilangSubmitted] = useState<Record<string, boolean>>({});
  const [craftAnalysis, setCraftAnalysis] = useState<WritingCraftAnalysis | null>(null);
  const [selectedListeningIdx, setSelectedListeningIdx] = useState(0);
  const [selectedReadingIdx, setSelectedReadingIdx] = useState(0);
  const [ieltsTaskType, setIeltsTaskType] = useState<'task1' | 'task2'>('task2');
  const [selectedTask1Idx, setSelectedTask1Idx] = useState(0);
  const [selectedTask2Idx, setSelectedTask2Idx] = useState(0);
  const [ieltsSpeakingInput, setIeltsSpeakingInput] = useState('');
  const [ieltsWritingInput, setIeltsWritingInput] = useState('');
  const [ieltsSpeakingGrade, setIeltsSpeakingGrade] = useState<IeltsBandBreakdown | null>(null);
  const [ieltsWritingGrade, setIeltsWritingGrade] = useState<IeltsWritingFeedback | null>(null);
  const [aiWritingFeedback, setAiWritingFeedback] = useState<IeltsAiSemanticFeedback | null>(null);
  const [aiGradingBusy, setAiGradingBusy] = useState(false);
  const [timedExamActive, setTimedExamActive] = useState(false);
  const [examSecondsLeft, setExamSecondsLeft] = useState(45 * 60);
  const [singlePlayUsed, setSinglePlayUsed] = useState<Record<string, boolean>>({});
  const [ieltsHistory, setIeltsHistory] = useState<IeltsMockAttemptRecord[]>([]);
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [listeningScore, setListeningScore] = useState<ReturnType<typeof scoreIeltsListening> | null>(null);
  const [readingAnswers, setReadingAnswers] = useState<Record<string, string>>({});
  const [readingScore, setReadingScore] = useState<ReturnType<typeof scoreIeltsReading> | null>(null);
  const [seededCount, setSeededCount] = useState<number | null>(null);
  const [rhythmResult, setRhythmResult] = useState<ShadowingRhythmResult | null>(null);
  const speechStartRef = useRef<number>(Date.now());
  const [storyFeedback, setStoryFeedback] = useState<Record<string, { correct: boolean; xpEarned: number }>>({});
  const [alignmentResult, setAlignmentResult] = useState<PhonemeAlignmentResult | null>(null);
  const [activeGlyphIndex, setActiveGlyphIndex] = useState(0);
  const [slowShadowing, setSlowShadowing] = useState(false);
  const [showPlacementQuiz, setShowPlacementQuiz] = useState(false);
  const [placementAnswers, setPlacementAnswers] = useState<Record<number, number>>({});
  const [placementResult, setPlacementResult] = useState<PlacementResult | null>(null);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [universalDiag, setUniversalDiag] = useState<ContrastiveDiagnosticResult | null>(null);
  const [toneMatchFeedback, setToneMatchFeedback] = useState<Record<string, { accuracy: number; feedback: string }>>({});
  const [roleplaySession, setRoleplaySession] = useState<RoleplaySessionState | null>(null);
  const [roleplayInput, setRoleplayInput] = useState('');
  const [roleplayBusy, setRoleplayBusy] = useState(false);
  const [nativeLang, setNativeLang] = useState<SupportedLangPairCode>('en');
  const [targetTrackLang, setTargetTrackLang] = useState<SupportedLangPairCode>('vi');
  const [dmInput, setDmInput] = useState('');
  const [dmRegister, setDmRegister] = useState<TranslationRegister>('casual');
  const [dmPreview, setDmPreview] = useState<TranslationResult | null>(null);
  const [dmThread, setDmThread] = useState<LocalizedDmMessage[]>([]);
  const [dmActiveSpeaker, setDmActiveSpeaker] = useState<'A' | 'B'>('A');
  const [showOriginalDm, setShowOriginalDm] = useState(true);
  const [lessonInputs, setLessonInputs] = useState<Record<string, string>>({});
  const [lessonFeedback, setLessonFeedback] = useState<Record<string, { score: number; repeat: boolean }>>({});
  const [acousticMetrics, setAcousticMetrics] = useState<AcousticVoiceMetrics | null>(null);
  const [viEnSentence, setViEnSentence] = useState('');
  const [viEnDiagnosis, setViEnDiagnosis] = useState<ViEnDiagnosticResult | null>(null);
  const [spokenInput, setSpokenInput] = useState('');
  const [scoreResult, setScoreResult] = useState<PronunciationScoreResult | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [dueCards, setDueCards] = useState<SrsCard[]>([]);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      setDueCards(getDueSrsCards(selectedLang.code));
      setIeltsHistory(loadIeltsMockHistory());
      if (user?.id && user.id !== 'local-demo-user') {
        loadIeltsMockHistoryFromSupabase(user.id).then((cloudHistory) => {
          if (cloudHistory.length > 0) setIeltsHistory(cloudHistory);
        });
      }
    }
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
    };
  }, [isOpen, selectedLang.code]);

  useEffect(() => {
    if (!timedExamActive || examSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setExamSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timedExamActive, examSecondsLeft]);

  if (!isOpen) return null;

  const activeScenario = LANGUAGE_SCENARIOS.find((s) => s.id === selectedScenarioId);
  const scenarioLocalized = activeScenario?.phrases[selectedLang.code];
  const targetPhrase = scenarioLocalized?.phrase || selectedLang.samplePhrase;
  const targetPhonetic = scenarioLocalized?.phonetic || selectedLang.samplePhonetic;
  const targetTranslation = scenarioLocalized?.translation || selectedLang.sampleTranslation;

  const gradeTranscript = (transcript: string) => {
    const trimmed = transcript.trim();
    if (!trimmed) return;
    const result = evaluatePronunciationAccuracy(targetPhrase, trimmed);
    setScoreResult(result);
    setAlignmentResult(
      alignPhonemeTokens(
        targetPhrase,
        trimmed,
        acousticMetrics ? acousticMetrics.finalConsonantDetected : true
      )
    );
    setRhythmResult(
      evaluateShadowingRhythm({
        spokenTranscript: trimmed,
        elapsedMs: Math.max(1200, Date.now() - speechStartRef.current),
      })
    );
    recordPracticeResult(selectedLang.code, result);
    setDueCards(getDueSrsCards(selectedLang.code));
  };

  const handleToggleMic = () => {
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsListening(false);
      return;
    }

    const SpeechRec =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

    if (!SpeechRec) {
      // Fallback: grade whatever the learner typed into the practice input
      if (spokenInput.trim()) {
        gradeTranscript(spokenInput);
      }
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = selectedLang.bcp47;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        setSpokenInput(transcript);
        gradeTranscript(transcript);
        setIsListening(false);
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      speechStartRef.current = Date.now();
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleSpeakWithCadence = async (text: string, voiceName?: string) => {
    if (slowShadowing && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = selectedLang.bcp47;
        utt.rate = 0.75;
        window.speechSynthesis.speak(utt);
        return;
      } catch {}
    }
    await onSpeakPhrase?.(text, voiceName);
  };

  const handleReviewCard = (cardId: string, quality: number) => {
    reviewSrsCard(cardId, selectedLang.code, quality);
    setDueCards(getDueSrsCards(selectedLang.code));
  };

  const activeTrack =
    getCurriculumTrack(nativeLang, targetTrackLang) ||
    getCurriculumTrack('en', 'vi');
  const trackProgress = activeTrack ? loadTrackProgress(activeTrack.id) : null;

  const handleTranslateDm = async () => {
    if (!dmInput.trim()) return;
    const senderLang = dmActiveSpeaker === 'A' ? nativeLang : targetTrackLang;
    const viewerLang = dmActiveSpeaker === 'A' ? targetTrackLang : nativeLang;
    const posted = await postDmMessage({
      roomId: `room_${nativeLang}_${targetTrackLang}`,
      senderId: dmActiveSpeaker === 'A' ? 'speaker-a' : 'speaker-b',
      senderName: dmActiveSpeaker === 'A' ? `User (${nativeLang.toUpperCase()})` : `Partner (${targetTrackLang.toUpperCase()})`,
      senderLang,
      recipientLang: viewerLang,
      text: dmInput,
      register: dmRegister,
    });
    setDmPreview(posted.translation);
    const updated = await getLocalizedDmRoom(`room_${nativeLang}_${targetTrackLang}`, targetTrackLang, dmRegister);
    setDmThread(updated);
    setDmInput('');
  };

  const handleSampleAcoustics = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      const timeBuf = new Float32Array(analyser.fftSize);
      const freqBuf = new Uint8Array(analyser.frequencyBinCount);
      setTimeout(() => {
        analyser.getFloatTimeDomainData(timeBuf);
        analyser.getByteFrequencyData(freqBuf);
        setAcousticMetrics(analyzeVoicePhonetics(timeBuf, freqBuf, ctx.sampleRate));
        stream.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
      }, 350);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-blue-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-blue-500/20 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/15 border border-blue-400/30 text-blue-400">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                Foreign Language Tutor &amp; SRS Trainer
              </h2>
              <p className="text-xs text-slate-400">
                CEFR {cefrLevel} • Live speech recognition ({selectedLang.bcp47}) • SM-2 Spaced Repetition
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Selection Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-3 border-b border-slate-800 bg-slate-950/40">
          {IMMERSION_LANGUAGES.map((lang) => {
            const isSel = selectedLang.code === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => {
                  setSelectedLang(lang);
                  setScoreResult(null);
                  setSpokenInput('');
                }}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer',
                  isSel
                    ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                    : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
                )}
              >
                <span>{lang.flag}</span>
                <span>{lang.name}</span>
              </button>
            );
          })}
        </div>

        {/* Controls Bar: CEFR + Scenario + Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-1">
            {CEFR_LEVELS.map((lvl) => (
              <button
                key={lvl}
                onClick={() => setCefrLevel(lvl)}
                className={cn(
                  'px-2 py-0.5 rounded text-[11px] font-mono transition-colors cursor-pointer',
                  cefrLevel === lvl
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                )}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedScenarioId}
              onChange={(e) => {
                setSelectedScenarioId(e.target.value);
                setScoreResult(null);
              }}
              className="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded-lg px-2.5 py-1"
            >
              <option value="default">Core Fluency Phrase</option>
              {LANGUAGE_SCENARIOS.filter((s) => s.phrases[selectedLang.code]).map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.cefrLevel}] {s.title}
                </option>
              ))}
            </select>

            <button
              onClick={() => setActiveTab('path')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'path'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Path</span>
            </button>

            <button
              onClick={() => setActiveTab('readwrite')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'readwrite'
                  ? 'bg-violet-500/20 text-violet-300 border-violet-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <span>Read/Write</span>
            </button>

            <button
              onClick={() => setActiveTab('ielts')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'ielts'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <span>IELTS 7.0</span>
            </button>

            <button
              onClick={() => setActiveTab('stories')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'stories'
                  ? 'bg-pink-500/20 text-pink-300 border-pink-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Stories</span>
            </button>

            <button
              onClick={() => setActiveTab('practice')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'practice'
                  ? 'bg-blue-500/20 text-blue-300 border-blue-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Drill</span>
            </button>

            <button
              onClick={() => setActiveTab('tones')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'tones'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <AudioWaveform className="w-3.5 h-3.5" />
              <span>Tones/Script</span>
            </button>

            <button
              onClick={() => setActiveTab('srs')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'srs'
                  ? 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>SRS ({dueCards.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('dm')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer',
                activeTab === 'dm'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Auto-DM</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div
          dir={getTextDirection(selectedLang.code)}
          className="p-5 space-y-4 overflow-y-auto"
        >
          {activeTab === 'path' && activeTrack ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400">I speak:</span>
                  <select
                    value={nativeLang}
                    onChange={(e) => {
                      const nextNative = e.target.value as SupportedLangPairCode;
                      setNativeLang(nextNative);
                      const nextTarget: SupportedLangPairCode =
                        nextNative !== 'en'
                          ? 'en'
                          : targetTrackLang === 'en'
                          ? 'vi'
                          : targetTrackLang;
                      setTargetTrackLang(nextTarget);
                      const matched = IMMERSION_LANGUAGES.find((l) => l.code === nextTarget);
                      if (matched) setSelectedLang(matched);
                    }}
                    className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    <option value="en">🇺🇸 English (EN)</option>
                    <option value="es">🇪🇸 Español (ES)</option>
                    <option value="fr">🇫🇷 Français (FR)</option>
                    <option value="ja">🇯🇵 日本語 (JA)</option>
                    <option value="ko">🇰🇷 한국어 (KO)</option>
                    <option value="zh">🇨🇳 中文 (ZH)</option>
                    <option value="de">🇩🇪 Deutsch (DE)</option>
                    <option value="it">🇮🇹 Italiano (IT)</option>
                    <option value="pt">🇧🇷 Português (PT)</option>
                    <option value="ar">🇦🇪 العربية (AR)</option>
                    <option value="hi">🇮🇳 हिन्दी (HI)</option>
                    <option value="vi">🇻🇳 Tiếng Việt (VI)</option>
                    <option value="ru">🇷🇺 Русский (RU)</option>
                  </select>
                  <span className="text-slate-400">→ Learning:</span>
                  <select
                    value={targetTrackLang}
                    onChange={(e) => {
                      const nextTarget = e.target.value as SupportedLangPairCode;
                      setTargetTrackLang(nextTarget);
                      const matched = IMMERSION_LANGUAGES.find((l) => l.code === nextTarget);
                      if (matched) setSelectedLang(matched);
                    }}
                    className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {nativeLang === 'en' ? (
                      <>
                        <option value="es">🇪🇸 Español (ES)</option>
                        <option value="fr">🇫🇷 Français (FR)</option>
                        <option value="ja">🇯🇵 日本語 (JA)</option>
                        <option value="ko">🇰🇷 한국어 (KO)</option>
                        <option value="zh">🇨🇳 中文 (ZH)</option>
                        <option value="de">🇩🇪 Deutsch (DE)</option>
                        <option value="it">🇮🇹 Italiano (IT)</option>
                        <option value="pt">🇧🇷 Português (PT)</option>
                        <option value="ar">🇦🇪 العربية (AR)</option>
                        <option value="hi">🇮🇳 हिन्दी (HI)</option>
                        <option value="vi">🇻🇳 Tiếng Việt (VI)</option>
                        <option value="ru">🇷🇺 Русский (RU)</option>
                      </>
                    ) : (
                      <option value="en">🇺🇸 English (EN)</option>
                    )}
                  </select>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-300">
                  <span>{trackProgress?.xp || 0} XP • CEFR {placementResult?.estimatedCefr || trackProgress?.estimatedCefr || 'A1'}</span>
                  <button
                    onClick={() => setShowPlacementQuiz((v) => !v)}
                    className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[11px] cursor-pointer"
                  >
                    {showPlacementQuiz ? 'Hide Test' : 'Placement Test'}
                  </button>
                  <button
                    onClick={async () => {
                      const res = await scheduleDueSrsReminder(targetTrackLang, trackProgress?.streakDays || 1);
                      setReminderStatus(res.message);
                    }}
                    className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[11px] flex items-center gap-1 cursor-pointer"
                    title="Schedule daily streak & SRS reminder"
                  >
                    <Bell className="w-3 h-3" />
                    Remind
                  </button>
                </div>
              </div>

              {reminderStatus && (
                <div className="p-2 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-[11px] text-indigo-200">
                  {reminderStatus}
                </div>
              )}

              {showPlacementQuiz && (
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-2.5">
                  <div className="text-xs font-bold text-cyan-300">
                    Adaptive CEFR Placement Test ({activeTrack.id.toUpperCase()})
                  </div>
                  {getPlacementQuestions(activeTrack.id).map((q, qIdx) => (
                    <div key={q.id} className="space-y-1">
                      <div className="text-[11px] text-slate-200 font-medium">
                        [{q.level}] {q.prompt}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {q.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            onClick={() => setPlacementAnswers((p) => ({ ...p, [qIdx]: optIdx }))}
                            className={cn(
                              'px-2.5 py-1 rounded text-[11px] border cursor-pointer',
                              placementAnswers[qIdx] === optIdx
                                ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                                : 'bg-slate-900 text-slate-300 border-slate-700'
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const qs = getPlacementQuestions(activeTrack.id);
                      const arr = qs.map((_, i) => placementAnswers[i] ?? -1);
                      const res = scorePlacementTest(activeTrack.id, arr);
                      setPlacementResult(res);
                      setCefrLevel(res.estimatedCefr);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Grade Placement
                  </button>
                  {placementResult && (
                    <div className="text-xs text-emerald-300 font-mono">
                      Score: {placementResult.score}/{placementResult.total} → Placed at CEFR {placementResult.estimatedCefr} (Unit {placementResult.recommendedUnitNumber})
                    </div>
                  )}
                </div>
              )}

              <div className="p-3 rounded-xl bg-blue-950/20 border border-blue-500/20 space-y-1">
                <div className="text-[10px] font-mono uppercase text-blue-300 font-bold">
                  Contrastive Focus ({activeTrack.title}):
                </div>
                {activeTrack.contrastiveFocus.map((tip, i) => (
                  <p key={i} className="text-xs text-slate-300">• {tip}</p>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-slate-950/80 border border-cyan-500/25 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-cyan-300 font-bold">
                    Today&apos;s 15-Min Guided Study Plan
                  </span>
                  <button
                    onClick={() => {
                      const added = seedBand7LexiconIntoSrs(targetTrackLang);
                      setSeededCount(added);
                      setDueCards(getDueSrsCards(selectedLang.code));
                    }}
                    className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-semibold cursor-pointer"
                  >
                    {seededCount ? `Seeded ${seededCount} AWL Cards ✓` : 'Seed Band 7.0 AWL Deck'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {buildDailyStudyPlan({ nativeLang, targetLang: targetTrackLang }).steps.map((s) => (
                    <button
                      key={s.stepNumber}
                      onClick={() => setActiveTab(s.actionTab)}
                      className="text-left p-2 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 cursor-pointer"
                    >
                      <div className="text-[10px] font-mono text-emerald-300">
                        Step {s.stepNumber} • {s.minutes}m
                      </div>
                      <div className="text-xs font-semibold text-white truncate">{s.title}</div>
                    </button>
                  ))}
                </div>
              </div>

              {activeTrack.id !== 'vi->en' && (
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="text-[10px] font-mono uppercase text-cyan-300 font-bold">
                    Universal L1→L2 Contrastive Checker ({activeTrack.id.toUpperCase()})
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={viEnSentence}
                      onChange={(e) => setViEnSentence(e.target.value)}
                      placeholder="Enter a sentence to check for L1→L2 transfer traps..."
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      onClick={() => setUniversalDiag(diagnoseContrastiveError(activeTrack.id, viEnSentence))}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Check
                    </button>
                  </div>
                  {universalDiag && (
                    <div className="text-xs space-y-1">
                      <div className="text-emerald-300">{universalDiag.summary}</div>
                      {!universalDiag.isClean && (
                        <div className="text-cyan-300 font-semibold">Suggested: {universalDiag.correctedSentence}</div>
                      )}
                      {universalDiag.issues.map((iss, i) => (
                        <div key={i} className="text-[11px] text-amber-200">• {iss.explanation}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTrack.id === 'vi->en' && (
                <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-500/30 space-y-3">
                  <div className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
                    Kiểm tra lỗi giao thoa Việt → Anh &amp; Luyện âm cuối (/s, θ, ʃ, t/)
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={viEnSentence}
                      onChange={(e) => setViEnSentence(e.target.value)}
                      placeholder="Nhập câu tiếng Anh (vd: Yesterday I work with two book)..."
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      onClick={() => setViEnDiagnosis(classifyVietnameseLearnerError(viEnSentence))}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Chẩn đoán
                    </button>
                  </div>
                  {viEnDiagnosis && (
                    <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
                      <div className="text-emerald-300 font-semibold">{viEnDiagnosis.encouragementVi}</div>
                      {!viEnDiagnosis.isClean && (
                        <div className="text-cyan-300">
                          Câu chuẩn: <span className="font-bold">{viEnDiagnosis.correctedSentence}</span>
                        </div>
                      )}
                      {viEnDiagnosis.issues.map((iss, idx) => (
                        <div key={idx} className="text-[11px] text-amber-200">
                          • <span className="line-through text-rose-300">{iss.matchedText}</span> →{' '}
                          <span className="text-emerald-300 font-semibold">{iss.suggestion}</span>: {iss.explanationVi}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {VI_EN_MINIMAL_PAIRS.slice(0, 4).map((pair) => (
                      <div key={pair.id} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-cyan-300">{pair.wordA} vs {pair.wordB}</span>
                          <button
                            onClick={() => onSpeakPhrase?.(pair.exampleSentence, 'Algenib')}
                            className="text-blue-300 hover:text-blue-200 font-mono cursor-pointer"
                          >
                            🔊 Nghe
                          </button>
                        </div>
                        <div className="text-[10px] text-slate-400">{pair.ipaA} / {pair.ipaB}</div>
                        <div className="text-[11px] text-slate-300">{pair.viHint}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTrack.units.map((unit) => (
                <div key={unit.id} className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Unit {unit.unitNumber}: {unit.title}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono">
                      {unit.cefrLevel}
                    </span>
                  </div>
                  {unit.lessons.map((lesson) => (
                    <div key={lesson.id} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{lesson.title}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              const session = startRoleplaySession({
                                trackId: activeTrack.id,
                                nativeLang,
                                targetLang: targetTrackLang,
                                cefrLevel: unit.cefrLevel,
                                scenarioTitle: lesson.title,
                              });
                              setRoleplaySession(session);
                              handleSpeakWithCadence(session.turns[0].text);
                            }}
                            className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[11px] cursor-pointer"
                          >
                            Roleplay
                          </button>
                          <button
                            onClick={() => {
                              const ex = lesson.exercises[0];
                              if (ex) {
                                handleSpeakWithCadence(ex.targetL2);
                                recordLessonOutcome(activeTrack.id, lesson.id, 90);
                              }
                            }}
                            className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] cursor-pointer"
                          >
                            Practice +{lesson.xpReward} XP
                          </button>
                        </div>
                      </div>
                      {lesson.exercises[0] && (
                        <div className="text-[11px] text-slate-400 space-y-1.5">
                          <div>{lesson.exercises[0].promptL1}</div>
                          <div className="text-cyan-300 font-medium">{lesson.exercises[0].targetL2}</div>
                          <div className="text-amber-200/80 italic">{lesson.exercises[0].contrastiveTip}</div>
                          <div className="flex items-center gap-1.5 pt-1">
                            <input
                              type="text"
                              value={lessonInputs[lesson.id] || ''}
                              onChange={(e) =>
                                setLessonInputs((prev) => ({ ...prev, [lesson.id]: e.target.value }))
                              }
                              placeholder="Type your translation to test mastery..."
                              className="flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-white"
                            />
                            <button
                              onClick={() => {
                                const attempt = lessonInputs[lesson.id] || '';
                                if (!attempt.trim()) return;
                                const grade = evaluatePronunciationAccuracy(lesson.exercises[0].targetL2, attempt);
                                const outcome = recordLessonOutcome(activeTrack.id, lesson.id, grade.accuracyScore);
                                setLessonFeedback((prev) => ({
                                  ...prev,
                                  [lesson.id]: {
                                    score: grade.accuracyScore,
                                    repeat: outcome.shouldRepeatContrastiveDrill,
                                  },
                                }));
                              }}
                              className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 font-semibold cursor-pointer"
                            >
                              Check
                            </button>
                          </div>
                          {lessonFeedback[lesson.id] && (
                            <div className="text-[11px] font-mono text-emerald-300">
                              Score: {lessonFeedback[lesson.id].score}%{' '}
                              {lessonFeedback[lesson.id].repeat ? '• Review recommended' : '• Mastery unlocked!'}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}
              {roleplaySession && (
                <div className="p-3.5 rounded-xl bg-indigo-950/30 border border-indigo-500/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-300">
                      Multi-Turn Roleplay: {roleplaySession.scenarioTitle} ({roleplaySession.cefrLevel})
                    </span>
                    <button
                      onClick={() => setRoleplaySession(null)}
                      className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {roleplaySession.turns.map((turn) => (
                      <div key={turn.id} className="p-2 rounded-lg bg-slate-950/70 text-xs space-y-0.5">
                        <div className="font-mono text-[10px] text-cyan-300 uppercase">
                          {turn.speaker === 'tutor' ? 'Maya Tutor' : 'You'}
                        </div>
                        <div className="text-white">{turn.text}</div>
                        {turn.diagnostic && !turn.diagnostic.isClean && (
                          <div className="text-[11px] text-amber-300">
                            Tip: {turn.diagnostic.correctedSentence}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={roleplayInput}
                      onChange={(e) => setRoleplayInput(e.target.value)}
                      placeholder="Reply in target language..."
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      disabled={roleplayBusy || !roleplayInput.trim()}
                      onClick={async () => {
                        setRoleplayBusy(true);
                        const next = await submitRoleplayTurn(roleplaySession, roleplayInput);
                        setRoleplaySession(next);
                        setRoleplayInput('');
                        setRoleplayBusy(false);
                        const last = next.turns[next.turns.length - 1];
                        if (last?.speaker === 'tutor') handleSpeakWithCadence(last.text);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      {roleplayBusy ? '...' : 'Send'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'readwrite' ? (
            <div className="space-y-4">
              <div className="text-xs font-bold text-violet-300">
                Comprehensive Reading Strategies ({READING_STRATEGY_LESSONS.length} Modules • A2→C1)
              </div>
              {READING_STRATEGY_LESSONS.map((lesson) => {
                const chosen = rwLessonAnswers[lesson.id];
                const answered = chosen !== undefined;
                const correct = chosen === lesson.correctIndex;
                return (
                  <div key={lesson.id} className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{lesson.strategyName}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-violet-500/20 text-violet-300">
                        {lesson.level}
                      </span>
                    </div>
                    <p className="text-[11px] text-cyan-300 italic">{lesson.keyRule}</p>
                    <p className="text-xs text-slate-300 bg-slate-900/90 p-2 rounded">{lesson.miniPassage}</p>
                    <div className="text-xs font-medium text-white">{lesson.question}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {lesson.options.map((opt, idx) => (
                        <button
                          key={idx}
                          onClick={() => setRwLessonAnswers((p) => ({ ...p, [lesson.id]: idx }))}
                          className={cn(
                            'px-2.5 py-1 rounded text-[11px] border cursor-pointer',
                            chosen === idx ? 'bg-violet-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 border-slate-700'
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {answered && (
                      <div className={cn('text-[11px]', correct ? 'text-emerald-300' : 'text-amber-300')}>
                        {correct ? 'Correct! ' : 'Review distractor: '}
                        {lesson.distractorExplanation}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="text-xs font-bold text-indigo-300 pt-2">
                Academic &amp; Professional Writing Craft ({WRITING_CRAFT_LESSONS.length} Interactive Drills)
              </div>
              {WRITING_CRAFT_LESSONS.map((w) => {
                const drillRes = craftDrillResults[w.id];
                return (
                  <div key={w.id} className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{w.craftTopic}</span>
                      <span className="font-mono text-[10px] text-indigo-300">{w.level}</span>
                    </div>
                    <p className="text-[11px] text-slate-300">{w.ruleExplanation}</p>
                    <div className="text-[11px] text-rose-300/90">Weak: {w.weakExample}</div>
                    <div className="text-[11px] text-emerald-300">Band 7.0+: {w.band7Example}</div>
                    <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
                      <div className="text-[11px] text-cyan-300 font-medium">Drill: {w.drillPrompt}</div>
                      <textarea
                        rows={2}
                        value={craftDrills[w.id] || ''}
                        onChange={(e) => setCraftDrills((p) => ({ ...p, [w.id]: e.target.value }))}
                        placeholder="Write your upgraded sentence here..."
                        className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-[11px] text-white"
                      />
                      <button
                        onClick={() =>
                          setCraftDrillResults((p) => ({
                            ...p,
                            [w.id]: evaluateWritingCraftDrill(w.id, craftDrills[w.id] || ''),
                          }))
                        }
                        className="px-2.5 py-1 rounded bg-indigo-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Check Craft
                      </button>
                      {drillRes && (
                        <div className={cn('text-[11px]', drillRes.passed ? 'text-emerald-300' : 'text-amber-300')}>
                          {drillRes.feedback}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Multi-Language Reading & Writing Studio */}
              <div className="p-3 rounded-xl bg-slate-950/75 border border-cyan-500/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-cyan-300">
                    Multi-Language Read &amp; Write Studio (ES / FR / JA / KO / ZH / VI)
                  </div>
                  <div className="flex gap-1">
                    {MULTILANG_READ_WRITE_MODULES.map((m, idx) => (
                      <button
                        key={m.langCode}
                        onClick={() => setSelectedMultilangIdx(idx)}
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-mono uppercase cursor-pointer',
                          selectedMultilangIdx === idx ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                        )}
                      >
                        {m.langCode}
                      </button>
                    ))}
                  </div>
                </div>
                {(() => {
                  const mod = MULTILANG_READ_WRITE_MODULES[selectedMultilangIdx];
                  const chosen = multilangChoice[mod.langCode];
                  const isCorrect = chosen === mod.correctIndex;
                  return (
                    <div className="space-y-2 text-xs">
                      <div className="text-[11px] text-slate-400">
                        {mod.languageName} • CEFR {mod.level}
                      </div>
                      <p className="p-2 rounded bg-slate-900/90 text-slate-200 leading-relaxed">{mod.passage}</p>
                      <div className="font-medium text-white">{mod.question}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {mod.options.map((opt, idx) => (
                          <button
                            key={idx}
                            onClick={() => setMultilangChoice((p) => ({ ...p, [mod.langCode]: idx }))}
                            className={cn(
                              'px-2 py-1 rounded text-[11px] border cursor-pointer',
                              chosen === idx ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 border-slate-700'
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      {chosen !== undefined && (
                        <div className={cn('text-[11px]', isCorrect ? 'text-emerald-300' : 'text-amber-300')}>
                          {isCorrect ? 'Correct comprehension!' : `Correct answer: ${mod.options[mod.correctIndex]}`}
                        </div>
                      )}
                      <div className="pt-1 border-t border-slate-800 space-y-1.5">
                        <div className="text-[11px] text-indigo-300">Write: {mod.writingPrompt}</div>
                        <textarea
                          rows={2}
                          value={multilangWriting[mod.langCode] || ''}
                          onChange={(e) => setMultilangWriting((p) => ({ ...p, [mod.langCode]: e.target.value }))}
                          placeholder={`Compose your ${mod.languageName} response...`}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-[11px] text-white"
                        />
                        <button
                          onClick={() => setMultilangSubmitted((p) => ({ ...p, [mod.langCode]: true }))}
                          className="px-2.5 py-1 rounded bg-cyan-500 text-slate-950 text-[11px] font-bold cursor-pointer"
                        >
                          Compare with Model
                        </button>
                        {multilangSubmitted[mod.langCode] && (
                          <div className="text-[11px] text-emerald-300">Model: {mod.sampleResponse}</div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : activeTab === 'ielts' ? (
            <div className="space-y-4">
              {/* Timed Exam & 4-Skill Composite Band Tracker */}
              {(() => {
                const composite = computeCompositeIeltsBand({
                  listening: listeningScore?.estimatedBand,
                  reading: readingScore?.estimatedBand,
                  writing: ieltsWritingGrade?.overallBand,
                  speaking: ieltsSpeakingGrade?.overallBand,
                });
                const mins = Math.floor(examSecondsLeft / 60);
                const secs = String(examSecondsLeft % 60).padStart(2, '0');
                return (
                  <div className="p-3 rounded-xl bg-slate-950/85 border border-cyan-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-cyan-300">
                        4-Skill Composite Band: {composite.completedSkills > 0 ? composite.overallBand.toFixed(1) : '--'} ({composite.completedSkills}/4 scored)
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Saved Mocks: {ieltsHistory.length > 0 ? ieltsHistory.slice(0, 3).map((h) => `Band ${h.compositeBand}`).join(' • ') : 'None yet'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          if (!timedExamActive) {
                            setExamSecondsLeft(45 * 60);
                            setSinglePlayUsed({});
                          }
                          setTimedExamActive((v) => !v);
                        }}
                        className={cn(
                          'px-2.5 py-1 rounded text-[11px] font-mono cursor-pointer',
                          timedExamActive ? 'bg-rose-500 text-white font-bold' : 'bg-slate-800 text-cyan-300'
                        )}
                      >
                        {timedExamActive ? `⏱ ${mins}:${secs} (Stop)` : '⏱ Start 45m Timed Mock'}
                      </button>
                      <button
                        disabled={composite.completedSkills === 0}
                        onClick={async () => {
                          const updated = await saveIeltsMockAttempt(user?.id || 'local-demo-user', {
                            id: `ielts-${Date.now()}`,
                            compositeBand: composite.overallBand,
                            listening: listeningScore?.estimatedBand,
                            reading: readingScore?.estimatedBand,
                            writing: ieltsWritingGrade?.overallBand,
                            speaking: ieltsSpeakingGrade?.overallBand,
                            createdAt: new Date().toISOString(),
                          });
                          setIeltsHistory(updated);
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-500 disabled:opacity-40 text-slate-950 text-[11px] font-bold cursor-pointer"
                      >
                        Save Mock
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/30 space-y-2">
                <div className="text-xs font-bold text-emerald-300">
                  12-Month IELTS Band 7.0 Accelerator (48-Week Roadmap)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto">
                  {IELTS_12_MONTH_ROADMAP.map((m) => (
                    <div key={m.month} className="p-2 rounded-lg bg-slate-950/75 border border-slate-800 text-[10px] space-y-0.5">
                      <div className="font-mono text-cyan-300 font-bold">M{m.month} • Band {m.bandTarget}</div>
                      <div className="text-white font-semibold truncate">{m.focusTitle}</div>
                      <div className="text-slate-400">{m.cumulativeWordFamilies} words</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2">
                <div className="text-xs font-bold text-cyan-300">
                  Speaking Mock ({IELTS_SPEAKING_PROMPTS[1].topic}): {IELTS_SPEAKING_PROMPTS[1].prompt}
                </div>
                <textarea
                  rows={2}
                  value={ieltsSpeakingInput}
                  onChange={(e) => setIeltsSpeakingInput(e.target.value)}
                  placeholder="Speak or type your Part 2/3 response..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white"
                />
                <button
                  onClick={() =>
                    setIeltsSpeakingGrade(
                      gradeIeltsSpeakingTurn({
                        part: 2,
                        transcript: ieltsSpeakingInput,
                        finalConsonantDetected: acousticMetrics?.finalConsonantDetected,
                      })
                    )
                  }
                  className="px-3 py-1 rounded bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Score IELTS Speaking
                </button>
                {ieltsSpeakingGrade && (
                  <div className="text-xs space-y-1 pt-1">
                    <div className="font-mono text-emerald-300 font-bold">
                      Overall Band: {ieltsSpeakingGrade.overallBand} (FC {ieltsSpeakingGrade.fluencyCoherence} • LR {ieltsSpeakingGrade.lexicalResource} • GRA {ieltsSpeakingGrade.grammaticalRangeAccuracy} • P {ieltsSpeakingGrade.pronunciation})
                    </div>
                    {ieltsSpeakingGrade.upgrades.map((u, i) => (
                      <div key={i} className="text-[11px] text-amber-200">• {u}</div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-indigo-300">
                    Academic Writing ({ieltsTaskType === 'task1' ? 'Task 1 • 150+ words' : 'Task 2 • 250+ words'})
                  </div>
                  <div className="flex gap-1">
                    {(['task1', 'task2'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          setIeltsTaskType(t);
                          setAiWritingFeedback(null);
                        }}
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-mono uppercase cursor-pointer',
                          ieltsTaskType === t ? 'bg-indigo-500 text-white font-bold' : 'bg-slate-800 text-slate-300'
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                {ieltsTaskType === 'task1' ? (
                  <div className="space-y-2 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800">
                    <div className="flex flex-wrap gap-1">
                      {IELTS_TASK1_PROMPTS.map((p, idx) => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedTask1Idx(idx)}
                          className={cn(
                            'px-2 py-0.5 rounded text-[10px] cursor-pointer',
                            selectedTask1Idx === idx ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                          )}
                        >
                          Chart {idx + 1}
                        </button>
                      ))}
                    </div>
                    <div className="text-[11px] font-semibold text-cyan-300">{IELTS_TASK1_PROMPTS[selectedTask1Idx].title}</div>
                    <p className="text-[11px] text-slate-300">{IELTS_TASK1_PROMPTS[selectedTask1Idx].prompt}</p>
                    <svg viewBox="0 0 280 95" className="w-full max-w-sm h-24 bg-slate-950/80 rounded p-1">
                      {IELTS_TASK1_PROMPTS[selectedTask1Idx].series.map((s, idx) => {
                        const maxVal = Math.max(
                          ...IELTS_TASK1_PROMPTS[selectedTask1Idx].series.flatMap((x) => [x.baseline, x.month12]),
                          10
                        );
                        const h1 = (s.baseline / maxVal) * 58;
                        const h2 = (s.month12 / maxVal) * 58;
                        const x = 18 + idx * 66;
                        return (
                          <g key={s.label}>
                            <rect x={x} y={70 - h1} width={16} height={h1} fill="#64748b" rx={2} />
                            <rect x={x + 20} y={70 - h2} width={16} height={h2} fill="#22d3ee" rx={2} />
                            <text x={x + 18} y={84} textAnchor="middle" fill="#cbd5e1" fontSize="9">{s.label}</text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                ) : (
                  <div className="space-y-1.5 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800">
                    <div className="flex flex-wrap gap-1">
                      {IELTS_TASK2_PROMPTS.map((p, idx) => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedTask2Idx(idx)}
                          className={cn(
                            'px-2 py-0.5 rounded text-[10px] cursor-pointer',
                            selectedTask2Idx === idx ? 'bg-indigo-500 text-white font-bold' : 'bg-slate-800 text-slate-300'
                          )}
                        >
                          {p.topic}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-300">{IELTS_TASK2_PROMPTS[selectedTask2Idx].prompt}</p>
                  </div>
                )}
                <textarea
                  rows={3}
                  value={ieltsWritingInput}
                  onChange={(e) => setIeltsWritingInput(e.target.value)}
                  placeholder={`Paste your IELTS ${ieltsTaskType.toUpperCase()} response for 4-criteria + PEEL structural analysis...`}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setIeltsWritingGrade(
                        gradeIeltsWritingTask({ taskType: ieltsTaskType, essay: ieltsWritingInput })
                      );
                      setCraftAnalysis(analyzeWritingCraft(ieltsWritingInput));
                    }}
                    className="px-3 py-1 rounded bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Score IELTS Writing &amp; Structure
                  </button>
                  <button
                    disabled={aiGradingBusy || !ieltsWritingInput.trim()}
                    onClick={async () => {
                      setAiGradingBusy(true);
                      const activePrompt =
                        ieltsTaskType === 'task1'
                          ? IELTS_TASK1_PROMPTS[selectedTask1Idx].prompt
                          : IELTS_TASK2_PROMPTS[selectedTask2Idx].prompt;
                      const res = await gradeIeltsWritingWithAI({
                        taskType: ieltsTaskType,
                        prompt: activePrompt,
                        essay: ieltsWritingInput,
                      });
                      setIeltsWritingGrade(res.heuristic);
                      setCraftAnalysis(analyzeWritingCraft(ieltsWritingInput));
                      setAiWritingFeedback(res);
                      setAiGradingBusy(false);
                    }}
                    className="px-3 py-1 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    {aiGradingBusy ? 'Analyzing...' : '✨ AI Semantic Grade & Band 8.0 Rewrite'}
                  </button>
                  <label className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-semibold cursor-pointer">
                    📷 Photo-to-Essay OCR
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = async () => {
                          if (typeof reader.result === 'string') {
                            const ocr = await extractEssayFromImageDataUrl(reader.result);
                            setIeltsWritingInput(ocr.text);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
                {ieltsWritingGrade && (
                  <div className="text-xs space-y-1 pt-1">
                    <div className="font-mono text-emerald-300 font-bold">
                      Writing Band: {ieltsWritingGrade.overallBand} ({ieltsWritingGrade.wordCount} words • {craftAnalysis?.paragraphCount || 1} paragraphs)
                    </div>
                    {ieltsWritingGrade.upgrades.map((u, i) => (
                      <div key={i} className="text-[11px] text-amber-200">• {u}</div>
                    ))}
                    {craftAnalysis?.actionableFixes.map((f, i) => (
                      <div key={`craft-${i}`} className="text-[11px] text-cyan-200">• Structure: {f}</div>
                    ))}
                    {aiWritingFeedback && (
                      <div className="mt-2 p-2.5 rounded-lg bg-slate-900/90 border border-cyan-500/30 space-y-1.5 text-[11px]">
                        <div className="font-bold text-cyan-300">
                          Semantic Examiner ({aiWritingFeedback.mode === 'ai' ? 'AI' : 'Offline Rubric'}): {aiWritingFeedback.semanticRelevance}
                        </div>
                        {aiWritingFeedback.lineCorrections.map((c, idx) => (
                          <div key={idx} className="text-slate-300">
                            <span className="text-rose-300 line-through">{c.original}</span> →{' '}
                            <span className="text-emerald-300 font-medium">{c.improved}</span> ({c.reason})
                          </div>
                        ))}
                        {aiWritingFeedback.band8Rewrite && (
                          <div className="text-emerald-200 pt-1 border-t border-slate-800">
                            <span className="font-bold">Band 8.0 Model Upgrade:</span> {aiWritingFeedback.band8Rewrite}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Multi-Section Listening Practice */}
              <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {IELTS_LISTENING_TESTS.map((lt, idx) => (
                      <button
                        key={lt.id}
                        onClick={() => {
                          setSelectedListeningIdx(idx);
                          setListeningScore(null);
                        }}
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer',
                          selectedListeningIdx === idx ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                        )}
                      >
                        Sec {lt.section}
                      </button>
                    ))}
                    <span className="text-xs font-bold text-amber-300">{IELTS_LISTENING_TESTS[selectedListeningIdx].title}</span>
                  </div>
                  <button
                    disabled={timedExamActive && singlePlayUsed[IELTS_LISTENING_TESTS[selectedListeningIdx].id]}
                    onClick={async () => {
                      const lt = IELTS_LISTENING_TESTS[selectedListeningIdx];
                      if (timedExamActive) {
                        setSinglePlayUsed((p) => ({ ...p, [lt.id]: true }));
                      }
                      if (lt.dialogueLines && lt.dialogueLines.length > 0) {
                        for (let i = 0; i < lt.dialogueLines.length; i++) {
                          const voice = i % 2 === 0 ? 'Algenib' : 'Puck';
                          await handleSpeakWithCadence(lt.dialogueLines[i].text, voice);
                        }
                      } else {
                        await handleSpeakWithCadence(lt.audioScript);
                      }
                    }}
                    className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-200 text-[11px] cursor-pointer disabled:opacity-40"
                  >
                    {timedExamActive && singlePlayUsed[IELTS_LISTENING_TESTS[selectedListeningIdx].id]
                      ? '🔒 Played (Exam Mode)'
                      : '🔊 Play Audio'}
                  </button>
                </div>
                {IELTS_LISTENING_TESTS[selectedListeningIdx].questions.map((q) => (
                  <div key={q.id} className="text-[11px] space-y-1">
                    <div className="text-slate-300">{q.prompt}</div>
                    {q.type === 'mcq' && q.options ? (
                      <div className="flex gap-1.5">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            onClick={() => setListeningAnswers((p) => ({ ...p, [q.id]: opt }))}
                            className={cn(
                              'px-2 py-0.5 rounded border cursor-pointer',
                              listeningAnswers[q.id] === opt ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 border-slate-700'
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <input
                        value={listeningAnswers[q.id] || ''}
                        onChange={(e) => setListeningAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="Type exact answer from audio..."
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                      />
                    )}
                  </div>
                ))}
                <button
                  onClick={() => setListeningScore(scoreIeltsListening(IELTS_LISTENING_TESTS[selectedListeningIdx].id, listeningAnswers))}
                  className="px-3 py-1 rounded bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Grade Listening
                </button>
                {listeningScore && (
                  <div className="text-xs font-mono text-emerald-300">
                    Listening: {listeningScore.correct}/{listeningScore.total} → Band {listeningScore.estimatedBand}
                  </div>
                )}
              </div>

              {/* Multi-Passage Academic Reading + Task 1 Chart */}
              <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {IELTS_READING_TESTS.map((rt, idx) => (
                    <button
                      key={rt.id}
                      onClick={() => {
                        setSelectedReadingIdx(idx);
                        setReadingScore(null);
                      }}
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer',
                        selectedReadingIdx === idx ? 'bg-pink-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                      )}
                    >
                      Pass {rt.passageNumber}
                    </button>
                  ))}
                  <span className="text-xs font-bold text-pink-300">{IELTS_READING_TESTS[selectedReadingIdx].title}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{IELTS_READING_TESTS[selectedReadingIdx].passage}</p>
                {IELTS_READING_TESTS[selectedReadingIdx].questions.map((q) => (
                  <div key={q.id} className="text-[11px] space-y-1">
                    <div className="text-slate-200">{q.statement}</div>
                    {q.type === 'gap' ? (
                      <input
                        value={readingAnswers[q.id] || ''}
                        onChange={(e) => setReadingAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="Type exact word/number from passage..."
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                      />
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {(q.options || ['TRUE', 'FALSE', 'NOT GIVEN']).map((opt) => (
                          <button
                            key={opt}
                            onClick={() => setReadingAnswers((p) => ({ ...p, [q.id]: opt }))}
                            className={cn(
                              'px-2 py-0.5 rounded border text-[10px] cursor-pointer',
                              readingAnswers[q.id] === opt ? 'bg-pink-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 border-slate-700'
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <button
                  onClick={() => setReadingScore(scoreIeltsReading(IELTS_READING_TESTS[selectedReadingIdx].id, readingAnswers))}
                  className="px-3 py-1 rounded bg-pink-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Grade Reading
                </button>
                {readingScore && (
                  <div className="text-xs font-mono text-emerald-300">
                    Reading: {readingScore.correct}/{readingScore.total} → Band {readingScore.estimatedBand}
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'stories' && activeTrack ? (
            <div className="space-y-3">
              <div className="text-xs text-slate-300 font-semibold">
                Interactive Audio Stories ({activeTrack.id.toUpperCase()})
              </div>
              {getStoriesForTrack(activeTrack.id).map((story) => (
                <div key={story.id} className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-pink-300">{story.title}</span>
                    <span className="px-2 py-0.5 rounded bg-pink-500/15 text-pink-200 font-mono text-[10px]">
                      {story.cefrLevel} • +{story.xpReward} XP
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {story.lines.map((line, i) => (
                      <div key={i} className="p-2 rounded-lg bg-slate-900/90 text-xs space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-cyan-300">{line.speaker}</span>
                          <button
                            onClick={() => handleSpeakWithCadence(line.text)}
                            className="text-[11px] text-blue-300 cursor-pointer"
                          >
                            🔊 Listen
                          </button>
                        </div>
                        <div className="text-white font-medium">{line.text}</div>
                        <div className="text-[11px] text-slate-400 italic">{line.translation}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs font-medium text-slate-200">{story.question}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {story.options.map((opt, idx) => (
                      <button
                        key={idx}
                        onClick={() => setStoryFeedback((p) => ({ ...p, [story.id]: scoreStoryChoice(story.id, idx) }))}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {storyFeedback[story.id] && (
                    <div
                      className={cn(
                        'text-xs font-mono',
                        storyFeedback[story.id].correct ? 'text-emerald-300' : 'text-amber-300'
                      )}
                    >
                      {storyFeedback[story.id].correct
                        ? `Correct! +${storyFeedback[story.id].xpEarned} XP`
                        : `Not quite — review the dialogue above (+${storyFeedback[story.id].xpEarned} XP)`}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : activeTab === 'tones' ? (
            <div className="space-y-4">
              <div className="text-xs text-slate-300 font-semibold">
                Tone Contours (Vietnamese 6 Tones &amp; Mandarin 4 Tones)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TONE_CONTOURS.map((tone) => (
                  <div key={tone.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-300">{tone.name}</span>
                      <span className="text-xs font-mono text-white">{tone.exampleWord} ({tone.gloss})</span>
                    </div>
                    <div className="flex items-end gap-1 h-6">
                      {tone.normalizedCurve.map((pt, i) => (
                        <div
                          key={i}
                          style={{ height: `${pt * 20}%` }}
                          className="flex-1 rounded-t bg-gradient-to-t from-cyan-600 to-cyan-300"
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-slate-400">{tone.coachingTip}</p>
                      <button
                        onClick={async () => {
                          const fallbackHz = tone.normalizedCurve.map((v) => 110 + v * 32);
                          if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
                            try {
                              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                              const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                              const ctx = new AudioCtx();
                              const src = ctx.createMediaStreamSource(stream);
                              const analyser = ctx.createAnalyser();
                              analyser.fftSize = 1024;
                              src.connect(analyser);
                              const buf = new Float32Array(analyser.fftSize);
                              const samplesHz: number[] = [];
                              for (let s = 0; s < 5; s++) {
                                await new Promise((r) => setTimeout(r, 140));
                                analyser.getFloatTimeDomainData(buf);
                                const m = analyzeVoicePhonetics(buf, undefined, ctx.sampleRate);
                                if (m.pitchContourHz > 0) samplesHz.push(m.pitchContourHz);
                              }
                              stream.getTracks().forEach((t) => t.stop());
                              ctx.close().catch(() => {});
                              setToneMatchFeedback((p) => ({
                                ...p,
                                [tone.id]: scoreToneContourMatch(
                                  tone.normalizedCurve,
                                  samplesHz.length >= 2 ? samplesHz : fallbackHz
                                ),
                              }));
                              return;
                            } catch {}
                          }
                          setToneMatchFeedback((p) => ({
                            ...p,
                            [tone.id]: scoreToneContourMatch(tone.normalizedCurve, fallbackHz),
                          }));
                        }}
                        className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono shrink-0 cursor-pointer"
                      >
                        Live Pitch
                      </button>
                    </div>
                    {toneMatchFeedback[tone.id] && (
                      <div className="text-[10px] font-mono text-emerald-300">
                        Contour Match: {toneMatchFeedback[tone.id].accuracy}% — {toneMatchFeedback[tone.id].feedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="text-xs text-slate-300 font-semibold pt-1">
                Script Mastery (Cyrillic &amp; Hanzi)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SCRIPT_DRILLS.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => setActiveGlyphIndex(idx)}
                    className={cn(
                      'p-2.5 rounded-xl bg-slate-950/70 border space-y-1 cursor-pointer',
                      activeGlyphIndex === idx ? 'border-cyan-400' : 'border-slate-800'
                    )}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white text-sm">{item.glyph}</span>
                      <span className="font-mono text-cyan-300">{item.transliteration}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">{item.trapNote}</div>
                  </div>
                ))}
              </div>
              {SCRIPT_DRILLS[activeGlyphIndex] && (
                <ScriptWritingPad
                  targetGlyph={SCRIPT_DRILLS[activeGlyphIndex].glyph}
                  transliteration={SCRIPT_DRILLS[activeGlyphIndex].transliteration}
                />
              )}
            </div>
          ) : activeTab === 'dm' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  Live Auto-Translated DM Room ({nativeLang.toUpperCase()} ↔ {targetTrackLang.toUpperCase()})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setDmActiveSpeaker('A')}
                    className={cn(
                      'px-2 py-0.5 rounded text-[11px] cursor-pointer',
                      dmActiveSpeaker === 'A' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                    )}
                  >
                    Speak as {nativeLang.toUpperCase()}
                  </button>
                  <button
                    onClick={() => setDmActiveSpeaker('B')}
                    className={cn(
                      'px-2 py-0.5 rounded text-[11px] cursor-pointer',
                      dmActiveSpeaker === 'B' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                    )}
                  >
                    Speak as {targetTrackLang.toUpperCase()}
                  </button>
                  <button
                    onClick={() => setShowOriginalDm((v) => !v)}
                    className="px-2 py-0.5 rounded text-[11px] bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    {showOriginalDm ? 'Hide Original' : 'Show Original'}
                  </button>
                  <button
                    onClick={() => {
                      clearDmRoom(`room_${nativeLang}_${targetTrackLang}`);
                      setDmThread([]);
                      setDmPreview(null);
                    }}
                    className="px-2 py-0.5 rounded text-[11px] bg-rose-500/20 text-rose-300 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={dmRegister}
                  onChange={(e) => setDmRegister(e.target.value as TranslationRegister)}
                  className="bg-slate-800 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-2"
                >
                  <option value="casual">Casual DM</option>
                  <option value="formal">Formal</option>
                  <option value="business">Enterprise Business</option>
                </select>
                <input
                  type="text"
                  value={dmInput}
                  onChange={(e) => setDmInput(e.target.value)}
                  placeholder={`Send message as ${dmActiveSpeaker === 'A' ? nativeLang.toUpperCase() : targetTrackLang.toUpperCase()}...`}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={handleTranslateDm}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Send &amp; Auto-Translate
                </button>
              </div>
              {dmThread.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {dmThread.map((m) => (
                    <div key={m.messageId} className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
                        <span>{m.senderName}</span>
                        <div className="flex items-center gap-2">
                          <span>{m.translation.sourceLang.toUpperCase()} → {m.translation.targetLang.toUpperCase()}</span>
                          <button
                            onClick={() =>
                              dubLocalizedMessage({
                                messageId: m.messageId,
                                senderId: m.senderId,
                                senderLang: m.senderLang,
                                recipientLang: m.translation.targetLang,
                                text: m.text,
                                register: m.register,
                                onSpeakPhrase: handleSpeakWithCadence,
                              })
                            }
                            className="text-emerald-300 hover:text-emerald-200 cursor-pointer"
                            title="Dub translated message aloud"
                          >
                            🔊 Dub
                          </button>
                        </div>
                      </div>
                      <div className="text-xs font-semibold text-white">{m.translation.translatedText}</div>
                      {showOriginalDm && (
                        <div className="text-[11px] text-slate-400 italic">Original: {m.text}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {dmPreview && dmThread.length === 0 && (
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-cyan-300">
                    Detected: {dmPreview.sourceLang.toUpperCase()} → {dmPreview.targetLang.toUpperCase()} ({dmPreview.register})
                  </div>
                  <div className="text-sm font-semibold text-white">{dmPreview.translatedText}</div>
                </div>
              )}
            </div>
          ) : activeTab === 'srs' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase text-indigo-300 font-bold">
                  Due Vocabulary &amp; Pronunciation Cards ({dueCards.length})
                </h3>
              </div>
              {dueCards.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                  All caught up! Practice phrases below to automatically schedule missed words into your SM-2 review deck.
                </div>
              ) : (
                dueCards.slice(0, 6).map((card) => (
                  <div
                    key={card.id}
                    className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{card.term}</div>
                      <div className="text-[11px] text-slate-400">
                        Interval: {card.intervalDays}d • Ease: {card.easeFactor}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleReviewCard(card.id, 1)}
                        className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 text-xs cursor-pointer"
                      >
                        Again
                      </button>
                      <button
                        onClick={() => handleReviewCard(card.id, 4)}
                        className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 text-xs cursor-pointer"
                      >
                        Good
                      </button>
                      <button
                        onClick={() => handleReviewCard(card.id, 5)}
                        className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 text-xs cursor-pointer"
                      >
                        Easy
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase text-blue-400 font-bold">
                    Target ({selectedLang.nativeName} • CEFR {activeScenario?.cefrLevel || cefrLevel}):
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSlowShadowing((v) => !v)}
                      className={cn(
                        'px-2 py-1 rounded-md text-[11px] font-mono border cursor-pointer',
                        slowShadowing
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      )}
                    >
                      {slowShadowing ? '0.75× Slow' : '1.0× Native'}
                    </button>
                    <button
                      onClick={() => handleSpeakWithCadence(targetPhrase, selectedLang.recommendedVoice)}
                      className="px-2.5 py-1 rounded-md bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/30 text-blue-300 text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Listen
                    </button>
                  </div>
                </div>

                <p className="text-base font-bold text-white tracking-wide">{targetPhrase}</p>

                <div className="p-2 rounded-lg bg-blue-950/20 border border-blue-500/20 space-y-1">
                  <span className="text-[9px] font-mono text-blue-300/80 uppercase">
                    Phonetic Pronunciation:
                  </span>
                  <p className="text-xs text-blue-200 font-mono tracking-wide">{targetPhonetic}</p>
                </div>

                <div className="text-xs text-slate-400 italic">
                  Meaning: &ldquo;{targetTranslation}&rdquo;
                </div>
              </div>

              {/* Live Speech Recognition + Typed Check */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleToggleMic}
                    className={cn(
                      'px-4 py-2.5 rounded-xl text-white text-xs font-bold transition-all shadow-lg flex items-center gap-2 cursor-pointer',
                      isListening
                        ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-600/30'
                    )}
                  >
                    {isListening ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {isListening ? 'Stop Listening' : `Speak in ${selectedLang.name}`}
                  </button>

                  <input
                    type="text"
                    value={spokenInput}
                    onChange={(e) => setSpokenInput(e.target.value)}
                    placeholder={`Or type what you said in ${selectedLang.name}...`}
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />

                  <button
                    onClick={() => gradeTranscript(spokenInput)}
                    disabled={!spokenInput.trim()}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-cyan-300 cursor-pointer"
                  >
                    Grade
                  </button>
                  <button
                    onClick={handleSampleAcoustics}
                    className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-xs font-semibold text-emerald-300 cursor-pointer"
                    title="Analyze vocal pitch (F0) & final consonant /s, t, sh/ release"
                  >
                    Tone/Consonant Check
                  </button>
                </div>
                {acousticMetrics && (
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-cyan-300">Pitch F0: {acousticMetrics.pitchContourHz} Hz</span>
                    <span className="text-slate-300">
                      High-Freq /s,ʃ,t/: {Math.round(acousticMetrics.highFreqConsonantRatio * 100)}%
                    </span>
                    <span
                      className={
                        acousticMetrics.finalConsonantDetected ? 'text-emerald-300 font-bold' : 'text-amber-300'
                      }
                    >
                      {acousticMetrics.finalConsonantDetected
                        ? 'Final Consonant Released ✓'
                        : 'Soften/Articulate Ending'}
                    </span>
                  </div>
                )}

                {/* Visual Pitch-Contour & Articulation X-Ray */}
                {(() => {
                  const contour = computePitchContourComparison(targetPhrase, spokenInput || targetPhrase);
                  const toPoints = (vals: number[]) =>
                    vals
                      .map((v, i) => `${Math.round((i / Math.max(1, vals.length - 1)) * 220 + 10)},${Math.round(70 - (v / 100) * 55)}`)
                      .join(' ');
                  return (
                    <div className="p-3 rounded-xl bg-slate-950/75 border border-cyan-500/25 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-cyan-300">Pitch-Contour Overlay (Native vs Learner)</span>
                        <span className="font-mono text-emerald-300">{contour.alignmentScore}% Match</span>
                      </div>
                      <svg viewBox="0 0 240 76" className="w-full h-16 bg-slate-900/90 rounded">
                        <polyline fill="none" stroke="#22d3ee" strokeWidth="2.5" points={toPoints(contour.nativeCurve)} />
                        {spokenInput.trim() && (
                          <polyline fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="4 2" points={toPoints(contour.learnerCurve)} />
                        )}
                      </svg>
                      <div className="text-[11px] text-slate-300">{contour.stressFeedback}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
                        {ARTICULATION_GUIDES.slice(0, 2).map((g) => (
                          <div key={g.phoneme} className="p-2 rounded bg-slate-900/80 text-[10px] space-y-0.5">
                            <div className="font-bold text-indigo-300">{g.phoneme} — {g.label}</div>
                            <div className="text-slate-300">Tongue: {g.tonguePosition}</div>
                            <div className="text-amber-300/90">Tip: {g.commonMistake}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {scoreResult && (
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-2 animate-in slide-in-from-bottom-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Pronunciation &amp; Word Accuracy
                    </span>
                    <span className="text-lg font-bold text-emerald-400 font-mono">
                      {scoreResult.accuracyScore}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{scoreResult.phoneticTip}</p>
                  {rhythmResult && (
                    <div className="text-[11px] font-mono text-cyan-300">
                      Pace: {rhythmResult.spokenWpm} WPM ({rhythmResult.paceBand}) — {rhythmResult.feedback}
                    </div>
                  )}
                  {alignmentResult && alignmentResult.tokens.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {alignmentResult.tokens.map((tok, idx) => (
                        <span
                          key={`${tok.word}-${idx}`}
                          title={tok.phonemeHint ? `Focus: ${tok.phonemeHint}` : undefined}
                          className={cn(
                            'px-2 py-0.5 rounded text-[11px] font-mono border',
                            tok.status === 'matched'
                              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                              : tok.status === 'missing_ending'
                              ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                              : 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                          )}
                        >
                          {tok.word}
                          {tok.phonemeHint && tok.status !== 'matched' ? ` (${tok.phonemeHint})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                  {scoreResult.missedWords.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-amber-300 font-mono uppercase">
                        Added to SRS review:
                      </span>
                      {scoreResult.missedWords.slice(0, 6).map((w, i) => (
                        <span
                          key={`${w}-${i}`}
                          className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-[11px] text-amber-200"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => {
                      setScoreResult(null);
                      setSpokenInput('');
                    }}
                    className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 pt-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
