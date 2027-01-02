
"use client";

import { useState } from "react";
import { Settings, Sparkles, LogOut, Bot, Headphones, BarChart3, ShieldCheck, Brain, Flame, Megaphone, CalendarClock, Plug, ChevronDown, LayoutGrid, Minimize2, Globe, Tv } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import Link from "next/link";

type MayaHeaderProps = {
  isSpeaking: boolean;
  openSettings: () => void;
  openContentStudio?: () => void;
  promisingContentCount?: number;
  openHabits?: () => void;
  activeHabitsCount?: number;
  openConnections?: () => void;
  connectedAppsCount?: number;
  openFlow?: () => void;
  pendingApprovalsCount?: number;
  flowPaused?: boolean;
  openWorlds?: () => void;
  worldsPeopleCount?: number;
  activeWorldCallName?: string | null;
  openSportsNetwork?: () => void;
  sportsAlertsCount?: number;
  toggleSoundscape?: () => void;
  openAnalytics?: () => void;
  openAdmin?: () => void;
  blindSpotMode?: boolean;
  toggleBlindSpotMode?: () => void;
  debateMode?: boolean;
  toggleDebateMode?: () => void;
  onMinimizeToLotus?: () => void;
  onOpenWebConcierge?: () => void;
};

const MayaHeader = ({ isSpeaking, openSettings, openContentStudio, promisingContentCount = 0, openHabits, activeHabitsCount = 0, openConnections, connectedAppsCount = 0, openFlow, pendingApprovalsCount = 0, flowPaused = false, openWorlds, worldsPeopleCount = 0, activeWorldCallName = null, openSportsNetwork, sportsAlertsCount = 0, toggleSoundscape, openAnalytics, openAdmin, blindSpotMode, toggleBlindSpotMode, debateMode, toggleDebateMode, onMinimizeToLotus, onOpenWebConcierge }: MayaHeaderProps) => {
  const auth = useAuth();
  const router = useRouter();
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const hasWorkspaceItems = Boolean(toggleBlindSpotMode || toggleDebateMode || toggleSoundscape || openAnalytics || openAdmin || onOpenWebConcierge);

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

        {openSportsNetwork && (
          <button
            type="button"
            onClick={openSportsNetwork}
            data-testid="maya-studio-sports-network-btn"
            title="Maya Sports Broadcast Network — Scheduled Week Summaries, Upcoming Analytics & Live Injury Wire"
            className="relative px-2.5 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 rounded-lg transition-colors border border-sky-400/35 text-sky-200 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Tv className="w-3.5 h-3.5 text-sky-300" />
            <span className="hidden sm:inline">Sports TV</span>
            {sportsAlertsCount > 0 && (
              <span
                data-testid="maya-studio-sports-network-badge"
                className="px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold"
              >
                {sportsAlertsCount}
              </span>
            )}
          </button>
        )}

        {openWorlds && (
          <button
            type="button"
            onClick={openWorlds}
            data-testid="maya-studio-worlds-btn"
            title="Maya Worlds — Call specialists, mentors, friends & UGC talent anytime"
            className={`relative px-2.5 py-1.5 rounded-lg transition-colors border flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              activeWorldCallName
                ? "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200"
                : "bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/35 text-cyan-200"
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{activeWorldCallName ? "On Call" : "Worlds"}</span>
            {worldsPeopleCount > 0 && !activeWorldCallName && (
              <span
                data-testid="maya-studio-worlds-badge"
                className="px-1.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold"
              >
                {worldsPeopleCount}
              </span>
            )}
          </button>
        )}

        {openFlow && (
          <button
            type="button"
            onClick={openFlow}
            data-testid="maya-studio-flow-btn"
            title="Maya Flow Command Center"
            className={`relative px-2.5 py-1.5 rounded-lg transition-colors border flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              flowPaused
                ? "bg-rose-500/15 hover:bg-rose-500/25 border-rose-400/40 text-rose-200"
                : "bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/35 text-amber-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{flowPaused ? "Paused" : "Flow"}</span>
            {pendingApprovalsCount > 0 && (
              <span
                data-testid="maya-studio-flow-badge"
                className="px-1.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold"
              >
                {pendingApprovalsCount}
              </span>
            )}
          </button>
        )}

        {openConnections && (
          <button
            type="button"
            onClick={openConnections}
            data-testid="maya-studio-connections-btn"
            title="Connected Apps & Financial Institutions (50 Apps)"
            className="relative px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 rounded-lg transition-colors border border-emerald-400/35 text-emerald-200 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Plug className="w-3.5 h-3.5 text-emerald-300" />
            <span className="hidden sm:inline">Apps</span>
            {connectedAppsCount > 0 && (
              <span
                data-testid="maya-studio-connections-badge"
                className="px-1.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-bold"
              >
                {connectedAppsCount}
              </span>
            )}
          </button>
        )}

        {openHabits && (
          <button
            type="button"
            onClick={openHabits}
            data-testid="maya-studio-habits-btn"
            title="Maya Habits: Scheduled Proactive Rituals & Flow Automations"
            className="relative px-2.5 py-1.5 bg-violet-500/15 hover:bg-violet-500/25 rounded-lg transition-colors border border-violet-400/35 text-violet-200 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5 text-violet-300" />
            <span className="hidden sm:inline">Habits</span>
            {activeHabitsCount > 0 && (
              <span
                data-testid="maya-studio-habits-badge"
                className="px-1.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-bold"
              >
                {activeHabitsCount}
              </span>
            )}
          </button>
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
                {onOpenWebConcierge && (
                  <button
                    type="button"
                    data-testid="maya-header-web-embed-btn"
                    onClick={() => {
                      setShowWorkspaceMenu(false);
                      onOpenWebConcierge();
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left text-xs text-cyan-200 hover:bg-cyan-500/15 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Globe className="w-4 h-4 text-cyan-300" />
                    <span>Web Embed &amp; Placement</span>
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
        {onMinimizeToLotus && (
          <button
            type="button"
            data-testid="maya-app-minimize-lotus-btn"
            onClick={onMinimizeToLotus}
            className="p-2 bg-white/5 hover:bg-purple-500/20 border border-white/10 rounded-lg transition-colors cursor-pointer"
            aria-label="Minimize Maya to side lotus logo"
            title="Minimize to Maya Lotus"
          >
            <Minimize2 className="w-4 h-4 text-purple-300" />
          </button>
        )}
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
