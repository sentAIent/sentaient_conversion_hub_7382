import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CalendarDays, Sparkles, X } from 'lucide-react';
import { dismissAutopilotCheckin } from '../../services/autopilotPlannerApi';
import { useAutopilotAccess } from '../../utils/autopilotAccess';
import { getAuthHeaders } from '../../utils/authToken';

const DISMISSED_CHECKIN_KEY = 'sentaient_dismissed_checkin_id_v1';

export default function AutopilotCheckinBanner({ className = '' }) {
  const { isAdmin } = useAutopilotAccess();
  const [checkin, setCheckin] = useState(null);
  const [topRec, setTopRec] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCheckin() {
      let dismissedId = null;
      try {
        dismissedId = localStorage.getItem(DISMISSED_CHECKIN_KEY);
      } catch {
        // Ignore
      }

      try {
        const snapRes = await fetch('/data/autopilot-planner-snapshot.json', { cache: 'no-store' });
        if (snapRes.ok && active) {
          const snap = await snapRes.json();
          if (snap?.recommendations?.[0]) setTopRec(snap.recommendations[0]);
          if (snap?.latestCheckin && snap.latestCheckin.id !== dismissedId && snap.latestCheckin.status === 'pending') {
            setCheckin(snap.latestCheckin);
          }
        }
      } catch {
        // Snapshot optional before first check-in run
      }

      try {
        const headers = await getAuthHeaders();
        const apiRes = await fetch('/api/autopilot-planner', { headers });
        if (apiRes.ok && active) {
          const apiData = await apiRes.json();
          const pending = (apiData?.checkins || []).find((c) => c.status === 'pending' && c.id !== dismissedId);
          if (pending) {
            setCheckin({
              id: pending.id,
              horizon: pending.horizon || 'week',
              title: pending.title,
              summary: pending.summary,
              status: pending.status,
            });
          }
        }
      } catch {
        // Ignore when offline
      }
    }

    loadCheckin();
    return () => {
      active = false;
    };
  }, []);

  if (dismissed || !checkin) return null;

  const handleDismiss = async () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISSED_CHECKIN_KEY, checkin.id);
    } catch {
      // Ignore
    }
    if (isAdmin) {
      await dismissAutopilotCheckin(checkin.id, 'dismissed').catch(() => {});
    }
  };

  return (
    <div
      className={`rounded-2xl bg-gradient-to-r from-cyan-950/90 via-slate-900/95 to-indigo-950/90 border border-cyan-400/50 p-4 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center shrink-0">
          <BellRing className="w-5 h-5 text-cyan-300" />
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-mono font-bold uppercase text-cyan-200">
              Proactive Autopilot Check-In Ready
            </span>
            {topRec && (
              <span className="text-[11px] font-mono text-emerald-300">
                Top Pick: {topRec.brandName} ({topRec.potentialScore}/99)
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-white">{checkin.title}</p>
          <p className="text-xs text-slate-300">{checkin.summary}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          to={`/autopilot/planner?checkin=${encodeURIComponent(checkin.id)}&horizon=${encodeURIComponent(checkin.horizon || 'week')}`}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 transition shadow-md"
        >
          <CalendarDays className="w-4 h-4" />
          Open Planner &amp; Calendar
          <Sparkles className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss check-in banner"
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
