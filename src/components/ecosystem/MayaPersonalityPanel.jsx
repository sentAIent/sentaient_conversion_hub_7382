import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Download,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  PERSONALITY_CATEGORIES,
  computePersonalityReport,
  exportPersonalityReportMarkdown,
  getQuestionsForCategory,
  recordQuizAnswer,
  resetPersonalityEvaluation,
  savePersonalityEvaluation,
} from '../../services/mayaPersonalityEvaluation';

const LIKERT_OPTIONS = [
  { value: 1, shortLabel: '1', label: 'Strongly Disagree' },
  { value: 2, shortLabel: '2', label: 'Disagree' },
  { value: 3, shortLabel: '3', label: 'Neutral' },
  { value: 4, shortLabel: '4', label: 'Agree' },
  { value: 5, shortLabel: '5', label: 'Strongly Agree' },
];

export default function MayaPersonalityPanel({
  personalityState,
  onStateChange,
  onAvatarShareProgress,
  onAvatarAskNextQuestion,
  onClose,
}) {
  const report = useMemo(() => computePersonalityReport(personalityState), [personalityState]);
  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'quiz' | 'profile'
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    () => report.nextRecommendedCategory?.categoryId || PERSONALITY_CATEGORIES[0].id
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const activeCategory =
    PERSONALITY_CATEGORIES.find((c) => c.id === selectedCategoryId) || PERSONALITY_CATEGORIES[0];
  const categoryQuestions = useMemo(
    () => getQuestionsForCategory(activeCategory.id),
    [activeCategory.id]
  );
  const activeCategoryReport =
    report.categories.find((c) => c.categoryId === activeCategory.id) || report.categories[0];

  const startOrResumeCategoryBurst = (catId) => {
    const qs = getQuestionsForCategory(catId);
    const firstUnansweredIdx = qs.findIndex((q) => !personalityState.answers[q.id]);
    setSelectedCategoryId(catId);
    setQuestionIndex(firstUnansweredIdx >= 0 ? firstUnansweredIdx : 0);
    setActiveTab('quiz');
  };

  const handleSelectLikert = (questionId, value) => {
    const next = savePersonalityEvaluation(
      recordQuizAnswer(personalityState, questionId, value, 'quiz')
    );
    onStateChange?.(next);
    if (questionIndex < categoryQuestions.length - 1) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      const firstUnansweredAfter = categoryQuestions.findIndex(
        (q, idx) => idx !== questionIndex && !next.answers[q.id]
      );
      if (firstUnansweredAfter >= 0) {
        setQuestionIndex(firstUnansweredAfter);
      } else {
        setQuestionIndex(categoryQuestions.length); // triggers burst complete card
      }
    }
  };

  const handleDownloadReport = () => {
    const md = exportPersonalityReportMarkdown(personalityState);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maya-personality-evaluation-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    const fresh = resetPersonalityEvaluation();
    onStateChange?.(fresh);
    setConfirmReset(false);
    setQuestionIndex(0);
    setActiveTab('categories');
  };

  const isBurstCompleteView = activeTab === 'quiz' && questionIndex >= categoryQuestions.length;
  const currentQuestion = !isBurstCompleteView ? categoryQuestions[questionIndex] : null;
  const currentSavedAnswer = currentQuestion ? personalityState.answers[currentQuestion.id]?.value : undefined;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 border-b border-white/10 bg-[#0b1328] space-y-2.5 text-slate-100 text-xs">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            Personality Evaluation ({report.answeredQuestions}/{report.totalQuestions})
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Personality Evaluation"
          className="text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Overall Goal Progress Card */}
      <div className="p-2.5 rounded-xl bg-black/45 border border-white/15 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-white">
            Goal Progress: {report.overallPercent}% ({report.completedCategories}/8 categories done)
          </span>
          <span className="text-[10px] font-mono text-cyan-300">
            {report.overallConfidence}% Confidence
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${Math.max(4, report.overallPercent)}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-300">
          <span>Convo turns analyzed: {report.conversationTurnsAnalyzed}</span>
          <span>
            Archetype: <strong className="text-amber-300">{report.archetype.name}</strong> ({report.cognitiveStyleCode})
          </span>
        </div>

        {/* Avatar Dissemination Triggers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => onAvatarShareProgress?.()}
            className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Volume2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>Have Avatar Share Progress</span>
          </button>
          <button
            type="button"
            onClick={() => onAvatarAskNextQuestion?.(selectedCategoryId)}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <MessageSquare className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Continue in Convo</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1.5">
        {[
          { id: 'categories', label: '8 Category Bursts' },
          { id: 'quiz', label: 'Active Quiz' },
          { id: 'profile', label: 'Comprehensive Profile' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition border ${
              activeTab === tab.id
                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: 8 Short-Burst Categories */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {report.categories.map((cat) => (
            <div
              key={cat.categoryId}
              className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10 hover:border-cyan-400/35 transition flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-1.5">
                  <span className="text-xs font-bold text-white leading-tight">{cat.title}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono shrink-0 ${
                      cat.status === 'completed'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : cat.status === 'in_progress'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {cat.answeredCount}/{cat.totalCount}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">{cat.subtitle}</p>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${cat.percentComplete}%`,
                      backgroundColor: cat.accentColor,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[10px] font-mono text-slate-300">
                  {cat.combinedScore !== null ? `Score: ${cat.combinedScore}/100` : 'Unassessed'}
                  {cat.conversationTurnCount > 0 ? ` • ${cat.conversationTurnCount} convo cues` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => startOrResumeCategoryBurst(cat.categoryId)}
                  className="px-2 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-semibold cursor-pointer shrink-0"
                >
                  {cat.status === 'completed'
                    ? 'Review'
                    : cat.status === 'in_progress'
                    ? 'Resume Burst'
                    : 'Start 6-Q Burst'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Short-Burst Question Card */}
      {activeTab === 'quiz' && (
        <div className="p-3 rounded-xl bg-black/50 border border-white/15 space-y-3">
          {isBurstCompleteView ? (
            <div className="space-y-2.5 text-center py-2">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-white">
                {activeCategory.title} Complete! ({activeCategoryReport.answeredCount}/{activeCategoryReport.totalCount})
              </div>
              <p className="text-xs text-slate-300">
                Category Score: <strong className="text-cyan-300">{activeCategoryReport.combinedScore ?? 50}/100</strong> ({activeCategoryReport.band}). Overall goal progress is now <strong>{report.answeredQuestions}/{report.totalQuestions} ({report.overallPercent}%)</strong>.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onAvatarShareProgress?.(activeCategory.id)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear Avatar Breakdown
                </button>
                {report.nextRecommendedCategory && (
                  <button
                    type="button"
                    onClick={() => startOrResumeCategoryBurst(report.nextRecommendedCategory.categoryId)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold cursor-pointer"
                  >
                    Next Burst: {report.nextRecommendedCategory.shortTitle}
                  </button>
                )}
              </div>
            </div>
          ) : currentQuestion ? (
            <>
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                <span className="text-cyan-300 font-semibold">{activeCategory.title}</span>
                <span>
                  Question {questionIndex + 1} of {categoryQuestions.length} • Total {report.answeredQuestions}/{report.totalQuestions}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round(((questionIndex + 1) / categoryQuestions.length) * 100)}%`,
                    backgroundColor: activeCategory.accentColor,
                  }}
                />
              </div>
              <div className="text-xs font-medium text-white leading-relaxed">
                "{currentQuestion.prompt}"
              </div>
              <div className="text-[10px] text-slate-400">Facet: {currentQuestion.facet}</div>

              <div className="grid grid-cols-5 gap-1.5">
                {LIKERT_OPTIONS.map((opt) => {
                  const selected = currentSavedAnswer === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectLikert(currentQuestion.id, opt.value)}
                      className={`p-2 rounded-lg border text-center cursor-pointer transition flex flex-col items-center gap-0.5 ${
                        selected
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-bold'
                          : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-200'
                      }`}
                    >
                      <span className="text-xs font-bold">{opt.shortLabel}</span>
                      <span className="text-[9px] leading-tight opacity-85">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={questionIndex === 0}
                  onClick={() => setQuestionIndex((prev) => Math.max(0, prev - 1))}
                  className="px-2 py-1 rounded bg-white/10 hover:bg-white/15 disabled:opacity-40 text-[10px] text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3 h-3" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => onAvatarAskNextQuestion?.(activeCategory.id)}
                  className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-[10px] font-semibold cursor-pointer"
                >
                  Ask This in Convo Instead
                </button>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Tab 3: Comprehensive Profile */}
      {activeTab === 'profile' && (
        <div className="space-y-2.5">
          <div className="p-2.5 rounded-xl bg-black/45 border border-white/15 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-amber-300">{report.archetype.name}</div>
                <div className="text-[10px] text-slate-300">{report.archetype.tagline}</div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-[10px] font-mono text-indigo-100">
                {report.cognitiveStyleCode}
              </span>
            </div>
            <p className="text-[11px] text-slate-200 leading-relaxed">{report.archetype.summary}</p>
          </div>

          <div className="space-y-1.5">
            {report.categories.map((cat) => (
              <div key={cat.categoryId} className="p-2 rounded-lg bg-white/[0.04] border border-white/10 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-white">{cat.title}</span>
                  <span className="font-mono text-cyan-300">
                    {cat.combinedScore !== null ? `${cat.combinedScore}/100 (${cat.band})` : 'Unassessed'}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${cat.combinedScore ?? 0}%`,
                      backgroundColor: cat.accentColor,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[9px] text-slate-400">
                  <span>Quiz: {cat.answeredCount}/6 ({cat.quizScore ?? '—'})</span>
                  <span>Convo cues: {cat.conversationTurnCount} ({cat.conversationScore ?? '—'})</span>
                </div>
              </div>
            ))}
          </div>

          {report.mayaAdaptationTips.length > 0 && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 space-y-1">
              <div className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
                How Maya Adapts to Your Profile
              </div>
              <ul className="space-y-0.5 text-[11px] text-slate-200 list-disc list-inside">
                {report.mayaAdaptationTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleDownloadReport}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" /> Export Markdown Report
            </button>
            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 rounded bg-white/10 text-slate-200 text-[10px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-2 py-1 rounded bg-white/10 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-[10px] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
