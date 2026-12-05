"use client";

import { useState, useEffect, useCallback } from "react";
import { Sparkles, BrainCircuit, ShieldCheck, ArrowRight, ArrowLeft, Video } from "lucide-react";
import { cn } from "@/lib/utils";

interface OnboardingFlowProps {
  onComplete: () => void;
  onBack?: () => void;
}

export default function OnboardingFlow({ onComplete, onBack }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: "Welcome to Maya",
      description: "Experience the next evolution of interactive AI. Your personal 3D avatar companion awaits.",
      icon: <Sparkles className="w-16 h-16 text-cyan-400 mb-6" />,
      bg: "bg-gradient-to-br from-slate-950 via-cyan-950 to-slate-900",
    },
    {
      title: "The Blind Spot",
      description: "Activate our revolutionary psychological persona mode. Engage in deep, uninhibited conversations that uncover your cognitive blind spots.",
      icon: <BrainCircuit className="w-16 h-16 text-teal-400 mb-6" />,
      bg: "bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900",
    },
    {
      title: "Voice & Vision",
      description: "Talk naturally. Share your camera to let your avatar see the world through your eyes with lightning-fast latency.",
      icon: <Video className="w-16 h-16 text-indigo-400 mb-6" />,
      bg: "bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900",
    },
    {
      title: "Privacy First",
      description: "Your data is yours. Experience uncompromising security with edge-caching and fully local processing options.",
      icon: <ShieldCheck className="w-16 h-16 text-emerald-400 mb-6" />,
      bg: "bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900",
    }
  ];

  const currentStep = steps[step];

  const handleBack = useCallback(() => {
    if (step > 0) {
      setStep(s => s - 1);
    } else if (onBack) {
      onBack();
    } else if (typeof window !== "undefined") {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "/";
      }
    }
  }, [step, onBack]);

  const handleNext = useCallback(() => {
    if (step < steps.length - 1) {
      setStep(s => s + 1);
    } else {
      onComplete();
    }
  }, [step, steps.length, onComplete]);

  // Keyboard accessibility: Left arrow for back, Right arrow/Enter for next
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        handleBack();
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "Escape") {
        handleBack();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleBack, handleNext]);

  return (
    <div className={cn("fixed inset-0 flex flex-col items-center justify-center p-6 transition-colors duration-1000 select-none", currentStep.bg)}>
      
      {/* Top Navigation Bar: Back & Skip */}
      <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-20 pointer-events-auto">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Go back"
          className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wide uppercase text-gray-300 hover:text-white bg-black/40 hover:bg-black/70 border border-white/10 hover:border-cyan-400/50 backdrop-blur-md transition-all duration-200 cursor-pointer shadow-lg hover:shadow-cyan-500/20 active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400" />
          <span>{step > 0 ? "Previous" : "Back"}</span>
        </button>

        <button
          type="button"
          onClick={onComplete}
          aria-label="Skip beginning guide"
          className="text-xs font-semibold tracking-wider uppercase text-gray-400 hover:text-white px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 transition-all cursor-pointer active:scale-95"
        >
          Skip
        </button>
      </div>

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.08)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-md w-full bg-black/40 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl flex flex-col items-center text-center relative z-10 transform transition-all duration-500 hover:scale-[1.01]">
        
        {/* Animated Icon */}
        <div className="animate-bounce-slow">
          {currentStep.icon}
        </div>

        <h1 className="text-3xl font-bold text-white mb-4 tracking-tight">
          {currentStep.title}
        </h1>
        
        <p className="text-gray-300 mb-8 text-base sm:text-lg leading-relaxed min-h-[5rem] flex items-center justify-center">
          {currentStep.description}
        </p>

        {/* Step Indicator Dots (Clickable for quick jumping) */}
        <div className="flex gap-2.5 mb-8 items-center" role="tablist" aria-label="Onboarding steps">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === step}
              aria-label={`Jump to step ${i + 1}`}
              onClick={() => setStep(i)}
              className={cn(
                "h-2.5 rounded-full transition-all duration-500 cursor-pointer",
                i === step ? "w-8 bg-cyan-400 shadow-md shadow-cyan-500/50" : "w-2.5 bg-white/20 hover:bg-white/40"
              )}
            />
          ))}
        </div>

        {/* Action Button Row with Both Back & Next Buttons */}
        <div className="flex items-center gap-3 w-full">
          <button
            type="button"
            onClick={handleBack}
            aria-label={step > 0 ? "Previous step" : "Go back"}
            className="flex-1 py-3.5 rounded-xl font-bold text-gray-200 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label={step === steps.length - 1 ? "Meet Your Avatar" : "Next step"}
            className="flex-[1.4] py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 border border-white/20 flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-cyan-500/30 cursor-pointer active:scale-95"
          >
            <span>{step === steps.length - 1 ? "Meet Maya" : "Next"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}
