'use client';

import React, { useState } from 'react';
import { BookOpen, Sparkles, X, Send, HelpCircle, Layers, Check, Brain, Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  SAMPLE_STUDY_TOPICS,
  evaluateSocraticAnswer,
  generateTopicFlashcards,
  type StudyTopic,
  type SocraticTurnResponse,
  type StudyFlashcard,
} from '@/lib/socratic-tutor';

interface SocraticTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeak?: (text: string) => void;
}

export default function SocraticTutorModal({
  isOpen,
  onClose,
  onSpeak,
}: SocraticTutorModalProps) {
  const [activeTab, setActiveTab] = useState<'socratic' | 'flashcards'>('socratic');
  const [selectedTopic, setSelectedTopic] = useState<StudyTopic>(SAMPLE_STUDY_TOPICS[0]);
  const [studentInput, setStudentInput] = useState('');
  const [socraticTurns, setSocraticTurns] = useState<{ student: string; tutor: SocraticTurnResponse }[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [flashcards, setFlashcards] = useState<StudyFlashcard[]>(generateTopicFlashcards(SAMPLE_STUDY_TOPICS[0]));

  if (!isOpen) return null;

  const handleSelectTopic = (top: StudyTopic) => {
    setSelectedTopic(top);
    setSocraticTurns([]);
    setShowHint(false);
    setFlashcards(generateTopicFlashcards(top));
  };

  const handleSendAnswer = () => {
    if (!studentInput.trim()) return;
    const response = evaluateSocraticAnswer(selectedTopic, studentInput, socraticTurns.length);
    setSocraticTurns((prev) => [...prev, { student: studentInput, tutor: response }]);
    setStudentInput('');
    setShowHint(false);

    if (onSpeak) {
      onSpeak(response.questionOrStatement);
    }
  };

  const toggleFlashcardMastery = (cardId: string) => {
    setFlashcards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, mastered: !c.mastered } : c))
    );
  };

  const latestTurn = socraticTurns.length > 0 ? socraticTurns[socraticTurns.length - 1].tutor : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-5xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Interactive Socratic Tutor & Holographic Study Partner</h2>
              <p className="text-xs text-zinc-400">Diagnostic guided inquiry, 3D anatomical/tensor models, & spaced-repetition</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex border-b border-zinc-800 bg-zinc-900/30 px-6 gap-4">
          <button
            onClick={() => setActiveTab('socratic')}
            className={cn(
              'py-3 text-xs font-semibold border-b-2 transition flex items-center gap-2',
              activeTab === 'socratic' ? 'border-teal-500 text-teal-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'
            )}
          >
            <Brain className="w-4 h-4" /> Socratic Guided Dialogue
          </button>
          <button
            onClick={() => setActiveTab('flashcards')}
            className={cn(
              'py-3 text-xs font-semibold border-b-2 transition flex items-center gap-2',
              activeTab === 'flashcards' ? 'border-teal-500 text-teal-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'
            )}
          >
            <Layers className="w-4 h-4" /> Spaced-Repetition Deck ({flashcards.filter((f) => f.mastered).length}/{flashcards.length})
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'socratic' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Topics Column */}
              <div className="lg:col-span-5 space-y-4">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">
                  Curated Study Subjects
                </span>
                <div className="space-y-2">
                  {SAMPLE_STUDY_TOPICS.map((top) => (
                    <button
                      key={top.id}
                      onClick={() => handleSelectTopic(top)}
                      className={cn(
                        'w-full p-3 rounded-xl border text-left transition',
                        selectedTopic.id === top.id
                          ? 'bg-teal-500/10 border-teal-500/40 text-white'
                          : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      )}
                    >
                      <div className="font-bold text-xs text-white">{top.title}</div>
                      <div className="text-[10px] text-zinc-400 mt-1 line-clamp-2">{top.summary}</div>
                    </button>
                  ))}
                </div>

                {/* 3D Holographic Indicator */}
                {selectedTopic.holographic3DModelId && (
                  <div className="p-4 bg-zinc-900 border border-teal-500/30 rounded-xl space-y-2">
                    <span className="text-[10px] uppercase font-bold text-teal-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> 3D Holographic Spatial Object Attached
                    </span>
                    <div className="p-3 bg-zinc-950 rounded-lg text-center border border-zinc-800">
                      <span className="text-xs font-mono text-zinc-200">model_id: {selectedTopic.holographic3DModelId}</span>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Three.js viewport auto-rotates in sync with Maya gestures</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Socratic Dialogue Viewport */}
              <div className="lg:col-span-7 flex flex-col h-[420px] bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800 text-xs">
                  <span className="font-semibold text-white">Socratic Inquiry Session</span>
                  <span className="text-[10px] text-teal-400 font-mono">
                    Mastery: {latestTurn ? latestTurn.masteryLevelPct : 40}%
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1 text-xs">
                  {/* Opening Question */}
                  <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl text-teal-100">
                    <span className="text-[10px] font-bold uppercase text-teal-300 block mb-1">Maya Socratic Question:</span>
                    <p className="leading-relaxed">
                      We are exploring {selectedTopic.title}. In your own words, what problem is {selectedTopic.coreConcepts[0]} designed to solve?
                    </p>
                  </div>

                  {socraticTurns.map((turn, i) => (
                    <div key={i} className="space-y-2">
                      <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-200 ml-6">
                        <span className="text-[10px] text-zinc-500 uppercase block font-bold">Your Explanation:</span>
                        <p>{turn.student}</p>
                      </div>
                      <div className="p-3 bg-zinc-950 border border-teal-500/30 rounded-xl text-zinc-100 mr-6">
                        <span className="text-[10px] text-teal-300 uppercase block font-bold">Maya Follow-up:</span>
                        <p className="leading-relaxed">{turn.tutor.questionOrStatement}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Hint Bar */}
                {latestTurn && (
                  <div className="py-2 flex items-center justify-between text-xs border-t border-zinc-800/80">
                    <button
                      onClick={() => setShowHint(!showHint)}
                      className="text-teal-400 hover:text-teal-300 flex items-center gap-1.5"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {showHint ? 'Hide Hint' : 'Request Socratic Hint'}
                    </button>
                    {showHint && <span className="text-[11px] text-zinc-300 italic">{latestTurn.hintAvailable}</span>}
                  </div>
                )}

                {/* Input Field */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                  <input
                    type="text"
                    value={studentInput}
                    onChange={(e) => setStudentInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendAnswer()}
                    placeholder="Type your explanation or hypothesis..."
                    className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-teal-500"
                  />
                  <button
                    onClick={handleSendAnswer}
                    className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" /> Submit
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Spaced Repetition Flashcards */
            <div className="max-w-2xl mx-auto space-y-4">
              {flashcards.map((card) => (
                <div
                  key={card.id}
                  className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <span className="text-[10px] uppercase font-bold text-teal-400">{card.concept}</span>
                    <h4 className="font-semibold text-white">{card.frontQuestion}</h4>
                    <p className="text-zinc-400 text-[11px]">{card.backAnswer}</p>
                  </div>
                  <button
                    onClick={() => toggleFlashcardMastery(card.id)}
                    className={cn(
                      'p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-medium',
                      card.mastered
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                    )}
                  >
                    <Check className="w-4 h-4" />
                    {card.mastered ? 'Mastered' : 'Mark Learned'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
