import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, ExternalLink, Sparkles } from 'lucide-react';

function toDayKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toIsoWeekKey(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function toMonthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function parseUtcDayKey(key) {
  const [y, m, d] = String(key || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(Date.UTC(y, m - 1, d));
}

function getWeekDays(anchorDate) {
  const day = anchorDate.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), anchorDate.getUTCDate() + mondayOffset)
  );
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + i));
    return { key: toDayKey(dt), date: dt };
  });
}

function getMonthCells(anchorDate) {
  const year = anchorDate.getUTCFullYear();
  const month = anchorDate.getUTCMonth();
  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const startDow = firstOfMonth.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [];

  for (let i = 0; i < startDow; i += 1) {
    cells.push(null);
  }
  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const dt = new Date(Date.UTC(year, month, dayNum));
    cells.push({ key: toDayKey(dt), dayNum, date: dt });
  }
  return cells;
}

const BRAND_COLORS = {
  sentaient: 'bg-cyan-400',
  icebreaker: 'bg-orange-400',
  mindwave: 'bg-indigo-400',
  maya: 'bg-fuchsia-400',
  interstellar: 'bg-sky-400',
  sphinx: 'bg-emerald-400',
  legaleagle: 'bg-amber-400',
};

export default function AutopilotCalendarView({
  calendar = { byDay: {}, byWeek: {}, byMonth: {} },
  plannedSlots = [],
  onQuickPlanDay,
}) {
  const [viewMode, setViewMode] = useState('month');
  const [anchorDateKey, setAnchorDateKey] = useState(() => toDayKey(new Date()));

  const anchorDate = useMemo(() => parseUtcDayKey(anchorDateKey), [anchorDateKey]);
  const weekKey = useMemo(() => toIsoWeekKey(anchorDate), [anchorDate]);
  const monthKey = useMemo(() => toMonthKey(anchorDate), [anchorDate]);

  const plannedByDay = useMemo(() => {
    const map = {};
    for (const slot of plannedSlots || []) {
      if (!slot?.date) continue;
      if (!map[slot.date]) map[slot.date] = [];
      map[slot.date].push(slot);
    }
    return map;
  }, [plannedSlots]);

  const activeBucket =
    viewMode === 'day'
      ? calendar.byDay?.[anchorDateKey]
      : viewMode === 'week'
      ? calendar.byWeek?.[weekKey]
      : calendar.byMonth?.[monthKey];

  const handleShift = (delta) => {
    const next = new Date(anchorDate);
    if (viewMode === 'day') next.setUTCDate(next.getUTCDate() + delta);
    else if (viewMode === 'week') next.setUTCDate(next.getUTCDate() + delta * 7);
    else next.setUTCMonth(next.getUTCMonth() + delta);
    setAnchorDateKey(toDayKey(next));
  };

  const monthLabel = anchorDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const periodHeading =
    viewMode === 'day' ? anchorDateKey : viewMode === 'week' ? `Week ${weekKey}` : monthLabel;

  const dayBucket = calendar.byDay?.[anchorDateKey];
  const dayPlanned = plannedByDay[anchorDateKey] || [];
  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const monthCells = useMemo(() => getMonthCells(anchorDate), [anchorDate]);

  return (
    <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
            <Calendar className="w-4 h-4" /> Historical &amp; Upcoming Calendar
          </div>
          <h2 className="text-lg font-extrabold text-white mt-0.5">{periodHeading}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-950 border border-slate-800 p-1">
            {['day', 'week', 'month'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer transition ${
                  viewMode === mode
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-950 border border-slate-800 p-1">
            <button
              type="button"
              onClick={() => handleShift(-1)}
              aria-label="Previous period"
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDateKey(toDayKey(new Date()))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-cyan-300 hover:bg-slate-800 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleShift(1)}
              aria-label="Next period"
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        {activeBucket ? (
          <>
            <p className="text-xs text-slate-200">{activeBucket.topFocusSummary}</p>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                {activeBucket.liveCount} Live
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                Avg Score {activeBucket.avgScore}/100
              </span>
              {(activeBucket.platforms || []).slice(0, 5).map((p) => (
                <span key={p} className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 uppercase">
                  {p}
                </span>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <p className="text-xs text-slate-400">
              No Autopilot runs logged for {periodHeading}. Select dates with dots or queue your highest-potential plan.
            </p>
            {onQuickPlanDay && (
              <button
                type="button"
                onClick={() => onQuickPlanDay(anchorDateKey)}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-bold text-cyan-200 flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Plan for {anchorDateKey}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="space-y-2">
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono text-slate-400 uppercase">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty_${idx}`} className="min-h-[76px] rounded-xl bg-slate-950/30" />;
              }
              const b = calendar.byDay?.[cell.key];
              const planned = plannedByDay[cell.key] || [];
              const isSelected = cell.key === anchorDateKey;
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setAnchorDateKey(cell.key)}
                  className={`min-h-[76px] rounded-xl p-2 text-left border transition cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{cell.dayNum}</span>
                    {b && (
                      <span
                        className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                          b.liveCount > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {b.count}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 mt-1">
                    {(b?.brands || []).slice(0, 4).map((br) => (
                      <span
                        key={br.id}
                        title={`${br.name} (${br.count})`}
                        className={`w-2 h-2 rounded-full ${BRAND_COLORS[br.id] || 'bg-cyan-300'}`}
                      />
                    ))}
                    {planned.length > 0 && (
                      <span className="text-[9px] font-mono text-amber-300">+{planned.length}p</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
          {weekDays.map(({ key, date }) => {
            const b = calendar.byDay?.[key];
            const planned = plannedByDay[key] || [];
            const isSelected = key === anchorDateKey;
            return (
              <div
                key={key}
                onClick={() => setAnchorDateKey(key)}
                className={`rounded-xl p-2.5 border space-y-2 cursor-pointer transition ${
                  isSelected
                    ? 'bg-cyan-500/10 border-cyan-400'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-200">
                    {date.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric', timeZone: 'UTC' })}
                  </span>
                  {b && (
                    <span className="text-[10px] font-mono text-emerald-300">{b.liveCount} live</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {(b?.runs || []).slice(0, 4).map((r) => (
                    <div key={r.id} className="rounded-lg bg-slate-900 border border-slate-800 p-1.5 text-[10px]">
                      <div className="font-bold text-white truncate">{r.brandName}</div>
                      <div className="text-cyan-300 truncate">{r.formatLabel}</div>
                      <div className="text-slate-400">{r.overallStatus}</div>
                    </div>
                  ))}
                  {planned.map((slot) => (
                    <div key={`${slot.date}_${slot.slotNumber}`} className="rounded-lg bg-amber-500/10 border border-amber-400/30 p-1.5 text-[10px]">
                      <div className="font-bold text-amber-200 truncate">Planned: {slot.brandName}</div>
                      <div className="text-amber-300/80 truncate">{slot.formatLabel}</div>
                    </div>
                  ))}
                  {!b && planned.length === 0 && (
                    <div className="text-[10px] text-slate-600 italic">Open slot</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Day Drilldown (shown in Day view AND beneath Week/Month selection) */}
      <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-mono uppercase text-slate-300">
            Activity &amp; Planned Slots for <span className="text-cyan-300 font-bold">{anchorDateKey}</span>
          </div>
          {dayBucket && (
            <span className="text-xs text-slate-400">
              {dayBucket.count} run{dayBucket.count === 1 ? '' : 's'} ({dayBucket.liveCount} live)
            </span>
          )}
        </div>

        {dayBucket?.runs?.length > 0 || dayPlanned.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {(dayBucket?.runs || []).map((run) => (
              <div key={run.id} className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">
                    {run.brandName} • <span className="text-cyan-300">{run.formatLabel}</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      run.overallStatus === 'published'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : run.overallStatus === 'partial'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {run.overallStatus} • {run.score}/100
                  </span>
                </div>
                <p className="text-xs text-slate-300 line-clamp-2">&ldquo;{run.hook}&rdquo;</p>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                  {run.avatarName && <span>Host: {run.avatarName.split('—')[0].trim()}</span>}
                  {run.platforms?.length > 0 && <span>• Channels: {run.platforms.join(', ')}</span>}
                </div>
                {run.publishedLinks?.some((l) => l.url) && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {run.publishedLinks
                      .filter((l) => l.url)
                      .map((l, i) => (
                        <a
                          key={i}
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-mono hover:underline"
                        >
                          {l.platform} <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                  </div>
                )}
              </div>
            ))}

            {dayPlanned.map((slot) => (
              <div
                key={`plan_${slot.date}_${slot.slotNumber}`}
                className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-3 space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-amber-200">
                    Planned #{slot.slotNumber} • {slot.brandName}
                  </span>
                  <span className="text-[10px] font-mono text-amber-300">{slot.timeUtc} UTC</span>
                </div>
                <div className="text-xs text-white">{slot.formatLabel}</div>
                <div className="text-[11px] text-slate-300">&ldquo;{slot.suggestedHook}&rdquo;</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            No historical runs or queued slots on {anchorDateKey}. Click &ldquo;Plan Next Content&rdquo; above to fill this date.
          </p>
        )}
      </div>
    </section>
  );
}
