'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Search, 
  HelpCircle, 
  Download, 
  AlertOctagon, 
  ArrowRight, 
  ArrowLeft, 
  Check, 
  X 
} from 'lucide-react';
import Link from 'next/link';

interface TourStep {
  title: string;
  badge: string;
  description: string;
  icon: React.ElementType;
  tip: string;
  linkText: string;
  linkHref: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Command Palette: Global Search (Cmd + K)',
    badge: 'Step 1 of 4',
    description: 'Instantly find any statistical model, player projection, or glossary definition by pressing Cmd+K (or Ctrl+K) from any screen.',
    icon: Search,
    tip: 'Try pressing Cmd+K anytime to jump straight to our 228 routes without clicking.',
    linkText: 'Open Search',
    linkHref: '#cmd-k',
  },
  {
    title: 'On-Hover Statistical Dictionary',
    badge: 'Step 2 of 4',
    description: 'Every advanced acronym (aDOT, WOPR, tRACR, EPA, Copula, Brier Score, PSI) includes an interactive floating card with beginner intuition and formulas.',
    icon: HelpCircle,
    tip: 'Hover over any underlined term across our screens to see how it creates your betting edge.',
    linkText: 'Explore Dictionary',
    linkHref: '/dictionary',
  },
  {
    title: '1-Click DFS & Pick\'em Dispatcher',
    badge: 'Step 3 of 4',
    description: 'Generate 150-max tournament portfolios for DraftKings and FanDuel in 1 click, or build correlated higher/lower slips for Underdog and PrizePicks.',
    icon: Download,
    tip: 'Use our Chrome Extension companion for zero-download auto-injection directly into contest lobbies.',
    linkText: 'Visit Integrations',
    linkHref: '/integrations',
  },
  {
    title: 'Sunday Kickoff Inactive War Room',
    badge: 'Step 4 of 4',
    description: 'When official NFL inactives drop 90 minutes before kickoff, our quantitative cascade model automatically routes vacated touches to backups with 1-click swaps.',
    icon: AlertOctagon,
    tip: 'Keeps your season-long leagues and DFS lineups 100% active before kickoff.',
    linkText: 'Enter War Room',
    linkHref: '/inactive-war-room',
  },
];

export default function ProductTourModal() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);

  useEffect(() => {
    // Check if user has seen tour
    if (typeof window !== 'undefined') {
      const seen = localStorage.getItem('fq_tour_completed');
      if (!seen) {
        // Show after brief delay
        const timer = setTimeout(() => setIsOpen(true), 1200);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleComplete = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('fq_tour_completed', 'true');
    }
    setIsOpen(false);
  };

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];
  const Icon = step.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 font-sans">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 text-slate-100 shadow-2xl relative">
        
        {/* Close Button */}
        <button
          onClick={handleComplete}
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Step Badge & Header */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-[11px] font-mono font-bold">
              {step.badge}
            </span>
            <span className="text-xs text-slate-400 font-mono">Welcome to Fantasy Quant</span>
          </div>

          <div className="flex items-center gap-3 mt-3">
            <div className="p-3 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
              <Icon className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-white tracking-tight">
              {step.title}
            </h2>
          </div>
        </div>

        {/* Description & Pro Tip */}
        <div className="space-y-4 text-sm leading-relaxed text-slate-300">
          <p>{step.description}</p>
          <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 text-xs text-cyan-300 font-mono">
            <strong>Pro Tip:</strong> {step.tip}
          </div>
        </div>

        {/* Step Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-2">
          {TOUR_STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === currentStep ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStep === 0}
            className={`flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-white transition-colors ${
              currentStep === 0 && 'opacity-0 pointer-events-none'
            }`}
          >
            <ArrowLeft className="w-4 h-4" /> Previous
          </button>

          <div className="flex items-center gap-3">
            {step.linkHref === '#cmd-k' ? (
              <button
                type="button"
                onClick={() => {
                  handleComplete();
                  setTimeout(() => {
                    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
                  }, 50);
                }}
                className="text-xs text-slate-400 hover:text-cyan-400 font-mono underline"
              >
                {step.linkText}
              </button>
            ) : (
              <Link
                href={step.linkHref}
                onClick={handleComplete}
                className="text-xs text-slate-400 hover:text-cyan-400 font-mono underline"
              >
                {step.linkText}
              </Link>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="py-2.5 px-5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
            >
              {currentStep === TOUR_STEPS.length - 1 ? (
                <>
                  <Check className="w-4 h-4" /> Get Started
                </>
              ) : (
                <>
                  Next <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
