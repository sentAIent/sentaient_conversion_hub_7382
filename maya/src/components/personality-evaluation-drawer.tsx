"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  ChevronLeft,
  Download,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import {
  PERSONALITY_CATEGORIES,
  PERSONALITY_CHANGE_EVENT,
  computePersonalityReport,
  exportPersonalityReportMarkdown,
  getQuestionsForCategory,
  loadPersonalityEvaluation,
  recordQuizAnswer,
  resetPersonalityEvaluation,
  savePersonalityEvaluation,
  type LikertValue,
  type PersonalityCategoryId,
  type PersonalityEvaluationState,
} from "@/lib/personality-evaluation";
import { cn } from "@/lib/utils";

const LIKERT_OPTIONS: Array<{ value: LikertValue; shortLabel: string; label: string }> = [
  { value: 1, shortLabel: "1", label: "Strongly Disagree" },
  { value: 2, shortLabel: "2", label: "Disagree" },
  { value: 3, shortLabel: "3", label: "Neutral" },
  { value: 4, shortLabel: "4", label: "Agree" },
  { value: 5, shortLabel: "5", label: "Strongly Agree" },
];

export interface PersonalityEvaluationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeakProgress?: (focusCategoryId?: PersonalityCategoryId) => void;
  onContinueInConvo?: (categoryId?: PersonalityCategoryId) => void;
}

export default function PersonalityEvaluationDrawer({
  isOpen,
  onClose,
  onSpeakProgress,
  onContinueInConvo,
}: PersonalityEvaluationDrawerProps) {
  const [persState, setPersState] = useState<PersonalityEvaluationState>(() =>
    loadPersonalityEvaluation()
  );
  const report = useMemo(() => computePersonalityReport(persState), [persState]);
  const [activeTab, setActiveTab] = useState<"categories" | "quiz" | "profile">("categories");
  const [selectedCategoryId, setSelectedCategoryId] = useState<PersonalityCategoryId>(
    () => report.nextRecommendedCategory?.categoryId || PERSONALITY_CATEGORIES[0].id
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const refresh = () => setPersState(loadPersonalityEvaluation());
    window.addEventListener(PERSONALITY_CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PERSONALITY_CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!isOpen) return null;

  const activeCategory =
    PERSONALITY_CATEGORIES.find((c) => c.id === selectedCategoryId) || PERSONALITY_CATEGORIES[0];
  const categoryQuestions = getQuestionsForCategory(activeCategory.id);
  const activeCategoryReport =
    report.categories.find((c) => c.categoryId === activeCategory.id) || report.categories[0];

  const startOrResumeCategoryBurst = (catId: PersonalityCategoryId) => {
    const qs = getQuestionsForCategory(catId);
    const firstUnansweredIdx = qs.findIndex((q) => !persState.answers[q.id]);
    setSelectedCategoryId(catId);
    setQuestionIndex(firstUnansweredIdx >= 0 ? firstUnansweredIdx : 0);
    setActiveTab("quiz");
  };

  const handleSelectLikert = (questionId: string, value: LikertValue) => {
    const next = savePersonalityEvaluation(recordQuizAnswer(persState, questionId, value, "quiz"));
    setPersState(next);
    if (questionIndex < categoryQuestions.length - 1) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      const remainingIdx = categoryQuestions.findIndex(
        (q, idx) => idx !== questionIndex && !next.answers[q.id]
      );
      setQuestionIndex(remainingIdx >= 0 ? remainingIdx : categoryQuestions.length);
    }
  };

  const handleDownloadReport = () => {
    const md = exportPersonalityReportMarkdown(persState);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `maya-personality-evaluation-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    const fresh = resetPersonalityEvaluation();
    setPersState(fresh);
    setConfirmReset(false);
    setQuestionIndex(0);
    setActiveTab("categories");
  };

  const isBurstCompleteView = activeTab === "quiz" && questionIndex >= categoryQuestions.length;
  const currentQuestion = !isBurstCompleteView ? categoryQuestions[questionIndex] : null;
  const currentSavedAnswer = currentQuestion
    ? persState.answers[currentQuestion.id]?.value
    : undefined;

  return (
    <div className="fixed right-4 top-20 bottom-24 w-[460px] max-w-[94vw] z-50 bg-slate-950/95 backdrop-blur-xl border border-cyan-500/30 rounded-2xl shadow-2xl text-slate-100 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20 bg-gradient-to-r from-slate-900 via-cyan-950/30 to-slate-900 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              <span>Personality Evaluation</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">
                {report.answeredQuestions}/{report.totalQuestions}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400 leading-tight">
              Ongoing Conversation Analysis + 8 Short-Burst Quizzes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Close Personality Evaluation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {/* Overall Goal Progress Card */}
        <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">
              Goal Progress: {report.overallPercent}% ({report.completedCategories}/8 categories done)
            </span>
            <span className="text-[11px] font-mono text-cyan-300">
              {report.overallConfidence}% Confidence
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(4, report.overallPercent)}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>Convo turns analyzed: {report.conversationTurnsAnalyzed}</span>
            <span>
              Archetype: <strong className="text-amber-300">{report.archetype.name}</strong> ({report.cognitiveStyleCode})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onSpeakProgress?.()}
              className="px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <Volume2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>Have Avatar Share Progress</span>
            </button>
            <button
              type="button"
              onClick={() => onContinueInConvo?.(selectedCategoryId)}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Assess Me in Convo</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1.5">
          {[
            { id: "categories" as const, label: "8 Category Bursts" },
            { id: "quiz" as const, label: "Active Quiz" },
            { id: "profile" as const, label: "Comprehensive Profile" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer",
                activeTab === tab.id
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-slate-800/70 text-slate-300 hover:bg-slate-800"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Category Burst Cards */}
        {activeTab === "categories" && (
          <div className="grid grid-cols-1 gap-2">
            {report.categories.map((cat) => (
              <div
                key={cat.categoryId}
                className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 hover:border-cyan-400/40 transition flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{cat.title}</div>
                    <div className="text-[11px] text-slate-400 leading-snug">{cat.subtitle}</div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-mono shrink-0 border",
                      cat.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                        : cat.status === "in_progress"
                        ? "bg-amber-500/20 text-amber-300 border-amber-400/30"
                        : "bg-slate-800 text-slate-300 border-slate-700"
                    )}
                  >
                    {cat.answeredCount}/{cat.totalCount}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${cat.percentComplete}%`, backgroundColor: cat.accentColor }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-300">
                    {cat.combinedScore !== null ? `Score: ${cat.combinedScore}/100 (${cat.band})` : "Unassessed"}
                    {cat.conversationTurnCount > 0 ? ` • ${cat.conversationTurnCount} convo cues` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => startOrResumeCategoryBurst(cat.categoryId)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                  >
                    {cat.status === "completed"
                      ? "Review"
                      : cat.status === "in_progress"
                      ? "Resume Burst"
                      : "Start 6-Q Burst"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Short-Burst Question Card */}
        {activeTab === "quiz" && (
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
            {isBurstCompleteView ? (
              <div className="space-y-3 text-center py-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-bold text-white">
                  {activeCategory.title} Complete! ({activeCategoryReport.answeredCount}/
                  {activeCategoryReport.totalCount})
                </div>
                <p className="text-xs text-slate-300">
                  Category Score:{" "}
                  <strong className="text-cyan-300">
                    {activeCategoryReport.combinedScore ?? 50}/100
                  </strong>{" "}
                  ({activeCategoryReport.band}). Overall progress:{" "}
                  <strong>
                    {report.answeredQuestions}/{report.totalQuestions} ({report.overallPercent}%)
                  </strong>
                  .
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSpeakProgress?.(activeCategory.id)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Hear Avatar Breakdown
                  </button>
                  {report.nextRecommendedCategory && (
                    <button
                      type="button"
                      onClick={() =>
                        startOrResumeCategoryBurst(report.nextRecommendedCategory!.categoryId)
                      }
                      className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold cursor-pointer"
                    >
                      Next Burst: {report.nextRecommendedCategory.shortTitle}
                    </button>
                  )}
                </div>
              </div>
            ) : currentQuestion ? (
              <>
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span className="text-cyan-300 font-semibold">{activeCategory.title}</span>
                  <span>
                    Q{questionIndex + 1}/{categoryQuestions.length} • Total {report.answeredQuestions}/
                    {report.totalQuestions}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.round(((questionIndex + 1) / categoryQuestions.length) * 100)}%`,
                      backgroundColor: activeCategory.accentColor,
                    }}
                  />
                </div>
                <p className="text-sm font-medium text-white leading-relaxed">
                  &ldquo;{currentQuestion.prompt}&rdquo;
                </p>
                <div className="text-[11px] text-slate-400">Facet: {currentQuestion.facet}</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {LIKERT_OPTIONS.map((opt) => {
                    const selected = currentSavedAnswer === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelectLikert(currentQuestion.id, opt.value)}
                        className={cn(
                          "p-2 rounded-lg border text-center cursor-pointer transition flex flex-col items-center gap-0.5",
                          selected
                            ? "bg-cyan-500 text-slate-950 border-cyan-300 font-bold"
                            : "bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-slate-200"
                        )}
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
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Back
                  </button>
                  <button
                    type="button"
                    onClick={() => onContinueInConvo?.(activeCategory.id)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> Answer in Convo Instead
                  </button>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* Tab 3: Comprehensive Profile */}
        {activeTab === "profile" && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-amber-300">{report.archetype.name}</div>
                  <div className="text-xs text-slate-300">{report.archetype.tagline}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-indigo-500/25 border border-indigo-400/40 text-xs font-mono text-indigo-100">
                  {report.cognitiveStyleCode}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{report.archetype.summary}</p>
            </div>

            <div className="space-y-2">
              {report.categories.map((cat) => (
                <div
                  key={cat.categoryId}
                  className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{cat.title}</span>
                    <span className="font-mono text-cyan-300">
                      {cat.combinedScore !== null ? `${cat.combinedScore}/100 (${cat.band})` : "Unassessed"}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${cat.combinedScore ?? 0}%`,
                        backgroundColor: cat.accentColor,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>
                      Quiz: {cat.answeredCount}/6 ({cat.quizScore ?? "—"})
                    </span>
                    <span>
                      Convo cues: {cat.conversationTurnCount} ({cat.conversationScore ?? "—"})
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {report.mayaAdaptationTips.length > 0 && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-emerald-300 font-bold">
                  How Maya Adapts to Your Style
                </div>
                <ul className="space-y-1 text-xs text-slate-200 list-disc list-inside">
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
                className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export Markdown Report
              </button>
              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
