
"use client";

import { useState } from "react";
import { Settings, Sparkles, LogOut, Bot, Headphones, BarChart3, ShieldCheck, Brain, Flame, Megaphone, ChevronDown, LayoutGrid } from "lucide-react";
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
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const hasWorkspaceItems = Boolean(toggleBlindSpotMode || toggleDebateMode || toggleSoundscape || openAnalytics || openAdmin);

  const handleLogout = async () => {
    await auth.signOut();
    router.push("/login");
  };

  return (
    <header className="relative z-30 bg-black/50 backdrop-blur-md border-b border-cyan-400/25 px-4 py-2.5 flex items-center justify-between shadow-lg shadow-cyan-500/5">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 bg-gradient-to-br from-cyan-400 to-teal-500 rounded-xl flex items-center justify-center shadow-md shadow-cyan-500/30 shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-white font-bold text-base md:text-lg leading-tight truncate">
            Maya Assistant
          </h1>
          <p className="text-cyan-300/80 text-[11px] leading-tight truncate">
            Conversational 3D AI Studio
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {isSpeaking && (
          <div className="hidden md:flex items-center gap-1.5 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-400/35">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-emerald-300 text-[11px] font-medium">Speaking</span>
          </div>
        )}

        {openContentStudio && (
          <button
            type="button"
            onClick={openContentStudio}
            data-testid="maya-content-studio-btn"
            title="Content Creation Studio: Auto-Flagged Conversations & Multi-Channel Publisher"
            className="relative px-2.5 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 rounded-lg transition-colors border border-cyan-400/35 text-cyan-200 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Studio</span>
            {promisingContentCount > 0 && (
              <span
                data-testid="maya-content-studio-badge"
                className="px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold"
              >
                {promisingContentCount}
              </span>
            )}
          </button>
        )}

        {hasWorkspaceItems && (
          <div className="relative">
            {showWorkspaceMenu && (
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowWorkspaceMenu(false)}
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              data-testid="maya-header-workspace-btn"
              onClick={() => setShowWorkspaceMenu((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                showWorkspaceMenu || blindSpotMode || debateMode
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Workspace</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {showWorkspaceMenu && (
              <div className="absolute right-0 top-full mt-2 z-30 w-56 rounded-2xl border border-cyan-400/30 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl space-y-0.5">
                {toggleBlindSpotMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowWorkspaceMenu(false);
                      toggleBlindSpotMode();
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                      blindSpotMode ? 'bg-rose-500/25 text-rose-200 font-semibold' : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <Brain className="w-4 h-4 text-rose-300" />
                    <span>Blind Spot Mode</span>
                  </button>
                )}
                {toggleDebateMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowWorkspaceMenu(false);
                      toggleDebateMode();
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                      debateMode ? 'bg-orange-500/25 text-orange-200 font-semibold' : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <Flame className="w-4 h-4 text-orange-300" />
                    <span>Debate Mode</span>
                  </button>
                )}
                {toggleSoundscape && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowWorkspaceMenu(false);
                      toggleSoundscape();
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left text-xs text-slate-200 hover:bg-white/5 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Headphones className="w-4 h-4 text-purple-300" />
                    <span>Soundscapes</span>
                  </button>
                )}
                {openAnalytics && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowWorkspaceMenu(false);
                      openAnalytics();
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left text-xs text-slate-200 hover:bg-white/5 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <BarChart3 className="w-4 h-4 text-cyan-300" />
                    <span>Analytics</span>
                  </button>
                )}
                {openAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowWorkspaceMenu(false);
                      openAdmin();
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left text-xs text-amber-200 hover:bg-amber-500/10 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-amber-300" />
                    <span>Admin Telemetry</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <Link
          href="/dashboard"
          className="p-2 bg-white/5 hover:bg-cyan-500/20 border border-white/10 rounded-lg transition-colors"
          aria-label="Go to Dashboard"
          title="Dashboard"
        >
          <Bot className="w-4 h-4 text-cyan-300" />
        </Link>
        <button
          onClick={openSettings}
          className="p-2 bg-white/5 hover:bg-cyan-500/20 border border-white/10 rounded-lg transition-colors cursor-pointer"
          aria-label="Open settings"
          title="Settings"
        >
          <Settings className="w-4 h-4 text-cyan-300" />
        </button>
        <button
          onClick={handleLogout}
          className="p-2 bg-white/5 hover:bg-rose-500/20 border border-white/10 rounded-lg transition-colors cursor-pointer"
          aria-label="Logout"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4 text-rose-300" />
        </button>
      </div>
    </header>
  );
};

export default MayaHeader;
