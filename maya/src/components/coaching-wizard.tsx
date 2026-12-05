"use client";

import React, { useState, useEffect } from 'react';
import { Sun, Moon, Wind, Check, ChevronRight, X } from 'lucide-react';
import { cn } from "@/lib/utils";

type CoachingWizardProps = {
  onComplete: (sessionType: 'morning' | 'evening' | 'breathing', logData: any) => void;
  onClose: () => void;
  type?: 'morning' | 'evening' | 'breathing' | null;
};

export function CoachingWizard({ onComplete, onClose, type = null }: CoachingWizardProps) {
  const [sessionType, setSessionType] = useState<'morning' | 'evening' | 'breathing' | null>(type);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");

  // Breathing state
  const [breathePhase, setBreathePhase] = useState<'inhale' | 'hold1' | 'exhale' | 'hold2'>('inhale');
  const [breatheCount, setBreatheCount] = useState(4);
  const [cycles, setCycles] = useState(0);
  const MAX_CYCLES = 5;

  const MORNING_QUESTIONS = [
    "What is your #1 intention for today?",
    "What is one challenge you anticipate, and how will you handle it?",
    "What are you grateful for this morning?"
  ];

  const EVENING_QUESTIONS = [
    "What went well today?",
    "What is one thing you learned or could improve?",
    "What can you let go of before you sleep?"
  ];

  useEffect(() => {
    if (sessionType !== 'breathing') return;

    if (cycles >= MAX_CYCLES) {
      setTimeout(() => {
        onComplete('breathing', { completed: true, cycles });
      }, 1000);
      return;
    }

    const timer = setInterval(() => {
      setBreatheCount((prev) => {
        if (prev <= 1) {
          // Transition phases
          setBreathePhase((phase) => {
            switch (phase) {
              case 'inhale': return 'hold1';
              case 'hold1': return 'exhale';
              case 'exhale': return 'hold2';
              case 'hold2':
                setCycles(c => c + 1);
                return 'inhale';
            }
          });
          return 4; // 4 seconds per phase
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [sessionType, breathePhase, breatheCount, cycles, onComplete]);

  const handleNextStep = () => {
    const questions = sessionType === 'morning' ? MORNING_QUESTIONS : EVENING_QUESTIONS;
    
    setAnswers([...answers, currentAnswer]);
    setCurrentAnswer("");

    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      // Completed
      onComplete(sessionType!, { answers: [...answers, currentAnswer] });
    }
  };

  const renderSelection = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-white mb-6 text-center">Choose a Coaching Journey</h2>
      <button 
        onClick={() => setSessionType('morning')}
        className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 border border-amber-500/30 rounded-xl transition-all"
      >
        <div className="flex items-center gap-3">
          <Sun className="w-6 h-6 text-amber-400" />
          <div className="text-left">
            <h3 className="font-bold text-amber-100">Morning Intentions</h3>
            <p className="text-xs text-amber-200/70">Start your day with clarity</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-amber-400/50" />
      </button>

      <button 
        onClick={() => setSessionType('evening')}
        className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 hover:from-indigo-500/20 hover:to-purple-500/20 border border-indigo-500/30 rounded-xl transition-all"
      >
        <div className="flex items-center gap-3">
          <Moon className="w-6 h-6 text-indigo-400" />
          <div className="text-left">
            <h3 className="font-bold text-indigo-100">Evening Reflection</h3>
            <p className="text-xs text-indigo-200/70">Unwind and process your day</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-indigo-400/50" />
      </button>

      <button 
        onClick={() => setSessionType('breathing')}
        className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 hover:from-emerald-500/20 hover:to-teal-500/20 border border-emerald-500/30 rounded-xl transition-all"
      >
        <div className="flex items-center gap-3">
          <Wind className="w-6 h-6 text-emerald-400" />
          <div className="text-left">
            <h3 className="font-bold text-emerald-100">Box Breathing</h3>
            <p className="text-xs text-emerald-200/70">Regulate your nervous system</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-emerald-400/50" />
      </button>
    </div>
  );

  const renderQuestions = () => {
    const questions = sessionType === 'morning' ? MORNING_QUESTIONS : EVENING_QUESTIONS;
    const isLast = step === questions.length - 1;

    return (
      <div className="flex flex-col h-full animate-fadeIn">
        <div className="mb-8">
          <div className="flex gap-2 mb-4">
            {questions.map((_, i) => (
              <div 
                key={i} 
                className={cn(
                  "h-1 flex-1 rounded-full transition-all duration-500",
                  i <= step ? "bg-cyan-400" : "bg-slate-700"
                )}
              />
            ))}
          </div>
          <h2 className="text-xl font-bold text-white leading-relaxed">
            {questions[step]}
          </h2>
        </div>

        <textarea
          value={currentAnswer}
          onChange={(e) => setCurrentAnswer(e.target.value)}
          placeholder="Type your reflection here..."
          className="flex-1 w-full bg-slate-900/50 border border-cyan-400/30 rounded-xl p-4 text-white focus:outline-none focus:border-cyan-400 resize-none transition-colors"
        />

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleNextStep}
            disabled={!currentAnswer.trim()}
            className="flex items-center gap-2 px-6 py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:hover:bg-cyan-500 text-slate-950 font-bold rounded-xl transition-all"
          >
            {isLast ? "Complete" : "Next"} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  const renderBreathing = () => {
    if (cycles >= MAX_CYCLES) {
      return (
        <div className="flex flex-col items-center justify-center h-full animate-fadeIn">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-4">
            <Check className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Session Complete</h2>
          <p className="text-emerald-200/70 text-center">Your nervous system is reset.</p>
        </div>
      );
    }

    const scale = breathePhase === 'inhale' ? 1.5 : breathePhase === 'exhale' ? 0.75 : breathePhase === 'hold1' ? 1.5 : 0.75;
    
    let instruction = "";
    switch (breathePhase) {
      case 'inhale': instruction = "Breathe In"; break;
      case 'hold1': instruction = "Hold"; break;
      case 'exhale': instruction = "Breathe Out"; break;
      case 'hold2': instruction = "Hold"; break;
    }

    return (
      <div className="flex flex-col items-center justify-center h-full relative">
        <h3 className="absolute top-0 text-emerald-400 font-mono tracking-widest uppercase">Box Breathing</h3>
        
        <div className="relative w-64 h-64 flex items-center justify-center">
          {/* Animated Circle */}
          <div 
            className="absolute bg-emerald-500/20 rounded-full transition-all ease-linear"
            style={{ 
              width: '100%', 
              height: '100%', 
              transform: `scale(${scale})`,
              transitionDuration: breathePhase === 'inhale' || breathePhase === 'exhale' ? '4000ms' : '0ms'
            }}
          />
          {/* Core */}
          <div className="z-10 flex flex-col items-center justify-center text-emerald-300">
            <span className="text-2xl font-bold mb-1">{instruction}</span>
            <span className="text-4xl font-mono">{breatheCount}</span>
          </div>
        </div>

        <p className="absolute bottom-0 text-slate-400 text-sm">
          Cycle {cycles + 1} of {MAX_CYCLES}
        </p>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl relative p-6 min-h-[400px] flex flex-col">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {!sessionType && renderSelection()}
        {(sessionType === 'morning' || sessionType === 'evening') && renderQuestions()}
        {sessionType === 'breathing' && renderBreathing()}
      </div>
    </div>
  );
}
