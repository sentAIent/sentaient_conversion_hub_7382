'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Mail,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  DiscrepancyCategory,
  DiscrepancyReportRecord,
  DiscrepancyStatus,
  UserFollowupNotification,
} from '@/lib/quant/discrepancyResolutionEngine';

interface OpenFeedbackDetail {
  category?: DiscrepancyCategory;
  playerName?: string;
  gameId?: string;
  teamClaimedWrong?: string;
  description?: string;
}

const CATEGORY_OPTIONS: Array<{ value: DiscrepancyCategory; label: string }> = [
  { value: 'ROSTER_TEAM_MISMATCH', label: 'Roster / Team Mismatch' },
  { value: 'INJURY_STATUS_ERROR', label: 'Injury Status Error' },
  { value: 'DEPTH_CHART_STARTER', label: 'Depth Chart Starter' },
  { value: 'ODDS_LINE_DISCREPANCY', label: 'Odds / Line Discrepancy' },
  { value: 'PROJECTION_ANOMALY', label: 'Projection Anomaly' },
  { value: 'GENERAL_FEEDBACK', label: 'General Feedback' },
];

const STATUS_BADGE_STYLES: Record<DiscrepancyStatus, string> = {
  AUTO_RESOLVED: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  VERIFIED_ACCURATE: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  ESCALATED_TO_ADMIN: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  INVESTIGATING: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
};

function getOrCreateSessionToken(): string {
  if (typeof window === 'undefined') return 'ssr-session';
  const key = 'fq_feedback_session_token';
  try {
    const existing = window.localStorage.getItem(key);
    if (existing && existing.length >= 6) return existing;
    const created = `fq-sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return `fq-sess-${Date.now().toString(36)}`;
  }
}

export function DiscrepancyFeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'submit' | 'inbox'>('submit');
  const [sessionToken, setSessionToken] = useState<string>('');
  const [category, setCategory] = useState<DiscrepancyCategory>('ROSTER_TEAM_MISMATCH');
  const [playerName, setPlayerName] = useState('');
  const [teamClaimedWrong, setTeamClaimedWrong] = useState('');
  const [gameId, setGameId] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestReceipt, setLatestReceipt] = useState<DiscrepancyReportRecord | null>(null);
  const [notifications, setNotifications] = useState<UserFollowupNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchInbox = useCallback(async (token: string) => {
    if (!token) return;
    try {
      const res = await fetch(
        `/api/feedback/discrepancy?sessionToken=${encodeURIComponent(token)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      const json = (await res.json()) as {
        notifications?: UserFollowupNotification[];
        unreadCount?: number;
      };
      if (Array.isArray(json.notifications)) {
        setNotifications(json.notifications);
        setUnreadCount(typeof json.unreadCount === 'number' ? json.unreadCount : 0);
      }
    } catch {
      // Non-blocking background sync
    }
  }, []);

  useEffect(() => {
    const tok = getOrCreateSessionToken();
    setSessionToken(tok);
    fetchInbox(tok);
  }, [fetchInbox]);

  useEffect(() => {
    function handleOpenEvent(ev: Event) {
      const custom = ev as CustomEvent<OpenFeedbackDetail | undefined>;
      const detail = custom.detail || {};
      if (detail.category) setCategory(detail.category);
      if (detail.playerName !== undefined) setPlayerName(detail.playerName);
      if (detail.teamClaimedWrong !== undefined) setTeamClaimedWrong(detail.teamClaimedWrong);
      if (detail.gameId !== undefined) setGameId(detail.gameId);
      if (detail.description !== undefined) setDescription(detail.description);
      setActiveTab('submit');
      setErrorMsg(null);
      setOpen(true);
    }

    window.addEventListener('fq:open-feedback', handleOpenEvent);
    return () => window.removeEventListener('fq:open-feedback', handleOpenEvent);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (description.trim().length < 6) {
      setErrorMsg('Please describe the player, line, or feedback (minimum 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const tok = sessionToken || getOrCreateSessionToken();
      const res = await fetch('/api/feedback/discrepancy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionToken: tok,
          pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
          category,
          playerName: playerName.trim() || undefined,
          teamClaimedWrong: teamClaimedWrong.trim() || undefined,
          gameId: gameId.trim() || undefined,
          userEmail: userEmail.trim() || undefined,
          description: description.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        report?: DiscrepancyReportRecord;
        notification?: UserFollowupNotification;
      };
      if (!res.ok || !json.report) {
        setErrorMsg(json.error || 'Could not process discrepancy report.');
        return;
      }
      setLatestReceipt(json.report);
      if (json.notification) {
        setNotifications((prev) => [json.notification!, ...prev]);
        setUnreadCount((c) => c + 1);
      }
      setDescription('');
      setPlayerName('');
      setTeamClaimedWrong('');
    } catch {
      setErrorMsg('Network error submitting report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkRead(notificationId: string) {
    try {
      const res = await fetch('/api/feedback/discrepancy', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notificationId,
          sessionToken: sessionToken || getOrCreateSessionToken(),
        }),
      });
      if (!res.ok) return;
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore transient error
    }
  }

  return (
    <>
      {/* Unobtrusive bottom-left floating trigger */}
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          fetchInbox(sessionToken || getOrCreateSessionToken());
        }}
        aria-label="Report Data Issue or Submit Feedback"
        className="fixed bottom-20 md:bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-cyan-500/40 bg-slate-950/95 px-3.5 py-2 text-xs font-mono font-semibold text-cyan-200 shadow-lg shadow-cyan-950/40 backdrop-blur hover:border-cyan-400 hover:bg-slate-900 transition-all"
      >
        <ShieldCheck size={14} className="text-emerald-400" />
        <span>Report Data Issue</span>
        {unreadCount > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-black text-slate-950">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="FantasyQuant Autonomous Data Integrity & Feedback"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-5 py-4 backdrop-blur">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={18} className="text-emerald-400" />
                <div>
                  <h2 className="text-sm font-black text-white">
                    Zero-Error Data Integrity &amp; Feedback
                  </h2>
                  <p className="text-[11px] font-mono text-slate-400">
                    Autonomous Live Investigation · Self-Healing Patch · Automated Follow-Up
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close feedback modal"
                className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex border-b border-slate-800 bg-slate-950/60 px-5 pt-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('submit')}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-mono transition-colors ${
                  activeTab === 'submit'
                    ? 'border-cyan-400 text-cyan-300 font-bold'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <MessageSquarePlus size={13} /> Report Discrepancy / Feedback
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('inbox');
                  fetchInbox(sessionToken || getOrCreateSessionToken());
                }}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-mono transition-colors ${
                  activeTab === 'inbox'
                    ? 'border-emerald-400 text-emerald-300 font-bold'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Bell size={13} /> My Follow-Up Inbox
                {unreadCount > 0 && (
                  <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            <div className="p-5 space-y-5">
              {activeTab === 'submit' ? (
                <>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                        Issue Category
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORY_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setCategory(opt.value)}
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-mono transition-colors ${
                              category === opt.value
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 font-bold'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-mono text-slate-400 mb-1">
                          Player Name (Optional)
                        </label>
                        <input
                          type="text"
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          placeholder="e.g. Joe Mixon"
                          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono text-slate-400 mb-1">
                          Team Listed (Optional)
                        </label>
                        <input
                          type="text"
                          value={teamClaimedWrong}
                          onChange={(e) => setTeamClaimedWrong(e.target.value)}
                          placeholder="e.g. HOU"
                          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono text-slate-400 mb-1">
                          Email for Follow-Up (Optional)
                        </label>
                        <input
                          type="email"
                          value={userEmail}
                          onChange={(e) => setUserEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
                        What looks off or needs updating?
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="e.g. Joe Mixon is listed on the Texans, but he is on the Seahawks practice squad."
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                      />
                    </div>

                    {errorMsg && (
                      <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
                        <AlertCircle size={14} /> {errorMsg}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-mono text-slate-400">
                        {gameId ? `Game context: ${gameId}` : 'Slate-wide live audit ready'}
                      </span>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-mono font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            Autonomously Investigating...
                          </>
                        ) : (
                          <>
                            <Send size={13} /> Investigate &amp; Auto-Resolve
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {latestReceipt && (
                    <div className="rounded-xl border border-slate-700 bg-slate-950/90 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-white">
                          <ClipboardCheck size={14} className="text-emerald-400" />
                          Autonomous Resolution Receipt · {latestReceipt.reportId}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold ${STATUS_BADGE_STYLES[latestReceipt.status]}`}
                        >
                          {latestReceipt.status}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono uppercase text-slate-400">
                          Verification Audit Trace
                        </div>
                        {latestReceipt.investigationLog.map((step) => (
                          <div
                            key={step.stepNumber}
                            className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-[11px]"
                          >
                            <div className="font-mono text-cyan-300 font-semibold">
                              Step {step.stepNumber} · {step.source}
                            </div>
                            <div className="text-slate-300 mt-0.5">{step.finding}</div>
                          </div>
                        ))}
                      </div>

                      {latestReceipt.resolutionAction && (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-3 py-2 text-xs text-emerald-200">
                          <span className="font-bold">Resolution:</span>{' '}
                          {latestReceipt.resolutionAction}
                        </div>
                      )}

                      <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Mail size={11} /> Automated Follow-Up Message
                          </span>
                          <span className="text-emerald-300">
                            {latestReceipt.followupDeliveryStatus}
                          </span>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-xs text-slate-200 leading-relaxed">
                          {latestReceipt.followupMessage}
                        </pre>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  {notifications.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center text-xs font-mono text-slate-400">
                      No follow-up messages yet. Submit any roster or line discrepancy and our autonomous engine will investigate and post your resolution update here.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.notificationId}
                        className={`rounded-xl border p-4 space-y-2 ${
                          n.read
                            ? 'border-slate-800 bg-slate-950/60'
                            : 'border-emerald-500/40 bg-emerald-950/15'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {!n.read && (
                              <span className="h-2 w-2 rounded-full bg-emerald-400" />
                            )}
                            <span className="text-xs font-bold text-white">{n.title}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold ${STATUS_BADGE_STYLES[n.statusBadge]}`}
                            >
                              {n.statusBadge}
                            </span>
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => handleMarkRead(n.notificationId)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-mono text-slate-300 hover:text-white"
                              >
                                <CheckCircle2 size={10} /> Mark Read
                              </button>
                            )}
                          </div>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-xs text-slate-300 leading-relaxed">
                          {n.body}
                        </pre>
                        <div className="text-[10px] font-mono text-slate-500">
                          Ticket {n.reportId} · {new Date(n.createdAt).toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
