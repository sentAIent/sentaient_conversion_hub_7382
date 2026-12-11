
"use client";

import { Settings, Sparkles, LogOut, Bot, Headphones, BarChart3, ShieldCheck, Brain, Flame, Megaphone } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";

type MayaHeaderProps = {
  isSpeaking: boolean;
  openSettings: () => void;
  openContentStudio?: () => void;
  promisingContentCount?: number;
  toggleSoundscape?: () => void;
  openAnalytics?: () => void;
  openAdmin?: () => void;
  blindSpotMode?: boolean;
  toggleBlindSpotMode?: () => void;
  debateMode?: boolean;
  toggleDebateMode?: () => void;
};

const MayaHeader = ({ isSpeaking, openSettings, openContentStudio, promisingContentCount = 0, toggleSoundscape, openAnalytics, openAdmin, blindSpotMode, toggleBlindSpotMode, debateMode, toggleDebateMode }: MayaHeaderProps) => {
  const auth = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await auth.signOut();
    router.push("/login");
  };

  return (
    <header className="bg-black/40 backdrop-blur-md border-b border-cyan-400/30 p-4 flex items-center justify-between shadow-lg shadow-cyan-500/10">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-teal-500 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/50 animate-pulse">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-white font-bold text-xl md:text-2xl">
            Maya Assistant
          </h1>
          <p className="text-cyan-300 text-xs md:text-sm">
            Your personal conversational AI
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {isSpeaking && (
          <div className="hidden md:flex items-center gap-2 bg-emerald-500/20 px-3 py-1 rounded-lg border border-emerald-400/30">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-emerald-300 text-sm font-medium">
              Speaking
            </span>
          </div>
        )}
        {openContentStudio && (
          <button
            type="button"
            onClick={openContentStudio}
            data-testid="maya-content-studio-btn"
            title="Content Creation Studio: Auto-Flagged Conversations & Multi-Channel Publisher"
            className="relative p-2 bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 hover:from-cyan-500/35 hover:to-emerald-500/35 rounded-lg transition-all duration-300 shadow-lg shadow-cyan-500/20 border border-cyan-400/40 text-cyan-200 flex items-center gap-1.5 font-mono text-xs font-semibold"
          >
            <Megaphone className="w-4 h-4 text-cyan-300" />
            <span className="hidden sm:inline">Content Studio</span>
            {promisingContentCount > 0 && (
              <span
                data-testid="maya-content-studio-badge"
                className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold animate-pulse"
              >
                {promisingContentCount}
              </span>
            )}
          </button>
        )}
        {toggleBlindSpotMode && (
          <button
            onClick={toggleBlindSpotMode}
            title="Blind Spot Mode: Psychologist & Personal Growth"
            className={`p-2 rounded-lg transition-all duration-300 shadow-lg border flex items-center gap-1.5 font-mono text-xs font-semibold ${
              blindSpotMode 
                ? 'bg-rose-500/40 border-rose-400 shadow-rose-500/40 text-rose-200' 
                : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400/30 text-rose-300 shadow-rose-500/10'
            }`}
          >
            <Brain className={`w-5 h-5 ${blindSpotMode ? 'text-rose-200 animate-pulse' : 'text-rose-300'}`} />
            <span className="hidden sm:inline">Blind Spot</span>
          </button>
        )}
        {toggleDebateMode && (
          <button
            onClick={toggleDebateMode}
            title="Debate Mode: Devil's Advocate & Critical Thinking"
            className={`p-2 rounded-lg transition-all duration-300 shadow-lg border flex items-center gap-1.5 font-mono text-xs font-semibold ${
              debateMode 
                ? 'bg-orange-500/40 border-orange-400 shadow-orange-500/40 text-orange-200' 
                : 'bg-orange-500/10 hover:bg-orange-500/20 border-orange-400/30 text-orange-300 shadow-orange-500/10'
            }`}
          >
            <Flame className={`w-5 h-5 ${debateMode ? 'text-orange-200 animate-pulse' : 'text-orange-300'}`} />
            <span className="hidden sm:inline">Debate Mode</span>
          </button>
        )}
        {openAdmin && (
          <button
            onClick={openAdmin}
            title="Admin AI Usage & Telemetry Dashboard"
            className="p-2 bg-amber-500/20 hover:bg-amber-500/40 rounded-lg transition-all duration-300 shadow-lg shadow-amber-500/20 border border-amber-400/30 text-amber-300 flex items-center gap-1.5 font-mono text-xs font-semibold"
          >
            <ShieldCheck className="w-5 h-5 text-amber-300" />
            <span className="hidden sm:inline">Admin</span>
          </button>
        )}
        {openAnalytics && (
          <button
            onClick={openAnalytics}
            title="Companion Analytics & Insights"
            className="p-2 bg-cyan-500/20 hover:bg-cyan-500/40 rounded-lg transition-all duration-300 shadow-lg shadow-cyan-500/20 border border-cyan-400/30 text-cyan-300 flex items-center gap-1.5 font-mono text-xs font-semibold"
          >
            <BarChart3 className="w-5 h-5 text-cyan-300" />
            <span className="hidden sm:inline">Analytics</span>
          </button>
        )}
        {toggleSoundscape && (
          <button
            onClick={toggleSoundscape}
            title="Mindwave Ambient Soundscapes & Binaural Beats"
            className="p-2 bg-purple-500/20 hover:bg-purple-500/40 rounded-lg transition-all duration-300 shadow-lg shadow-purple-500/20 border border-purple-400/30 text-purple-300 flex items-center gap-1.5 font-mono text-xs font-semibold"
          >
            <Headphones className="w-5 h-5 text-purple-300" />
            <span className="hidden sm:inline">Soundscapes</span>
          </button>
        )}
        <Link href="/dashboard" className="p-2 bg-cyan-500/20 hover:bg-cyan-500/40 rounded-lg transition-all duration-300 shadow-lg shadow-cyan-500/20" aria-label="Go to Dashboard">
          <Bot className="w-5 h-5 md:w-6 md:h-6 text-cyan-300" />
        </Link>
        <button
          onClick={openSettings}
          className="p-2 bg-cyan-500/20 hover:bg-cyan-500/40 rounded-lg transition-all duration-300 shadow-lg shadow-cyan-500/20"
          aria-label="Open settings"
        >
          <Settings className="w-5 h-5 md:w-6 md:h-6 text-cyan-300" />
        </button>
        <button
          onClick={handleLogout}
          className="p-2 bg-rose-500/20 hover:bg-rose-500/40 rounded-lg transition-all duration-300 shadow-lg shadow-rose-500/20"
          aria-label="Logout"
        >
          <LogOut className="w-5 h-5 md:w-6 md:h-6 text-rose-300" />
        </button>
      </div>
    </header>
  );
};

export default MayaHeader;
