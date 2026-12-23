import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  CalendarRange,
  Check,
  CheckCircle2,
  Clock,
  Film,
  Flame,
  Globe,
  Layers,
  Loader2,
  Palette,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import Header from '../components/ui/Header';
import AutopilotCalendarView from '../components/autopilot/AutopilotCalendarView';
import AutopilotNotificationPanel from '../components/autopilot/AutopilotNotificationPanel';
import AutopilotCheckinBanner from '../components/autopilot/AutopilotCheckinBanner';
import AutopilotRulesManager from '../components/autopilot/AutopilotRulesManager';
import AutopilotBrandStudio from '../components/autopilot/AutopilotBrandStudio';
import AutopilotAccountsRouting from '../components/autopilot/AutopilotAccountsRouting';
import AutopilotScheduleSettings from '../components/autopilot/AutopilotScheduleSettings';
import AutopilotResultsLab from '../components/autopilot/AutopilotResultsLab';
import AutopilotTranslatorStudio from '../components/autopilot/AutopilotTranslatorStudio';
import {
  buildClientHorizonSchedule,
  loadPlannerState,
  saveAutopilotPlan,
} from '../services/autopilotPlannerApi';

function TrailingFocusCard({ title, badge, summary }) {
  if (!summary) return null;
  const maxBrand = Math.max(1, ...(summary.brandBreakdown || []).map((b) => b.count || 0));

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <span className="text-[10px] font-mono uppercase text-cyan-300">{badge}</span>
          <h3 className="text-base font-extrabold text-white">{title}</h3>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
            {summary.livePublished} Live
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">
            {summary.totalRuns} Runs
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">{summary.focusSummary}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono uppercase text-slate-400">App / Brand Mix</div>
          {(summary.brandBreakdown || []).slice(0, 5).map((b) => (
            <div key={b.id} className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-slate-200">
                <span>{b.label}</span>
                <span className="font-mono text-slate-400">
                  {b.liveCount} live / {b.count}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                  style={{ width: `${Math.min(100, Math.round((b.count / maxBrand) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <div className="text-[10px] font-mono uppercase text-slate-400">
            Under-Covered High-Potential Apps
          </div>
          {(summary.underCoveredBrands || []).slice(0, 4).length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {summary.underCoveredBrands.slice(0, 5).map((u) => (
                <span
                  key={u.id}
                  className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] text-amber-200 font-semibold"
                >
                  {u.name} {u.weight >= 2 ? '• 2x' : ''}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-emerald-300">All 7 SentAIent apps covered.</p>
          )}
          {summary.topFormat && (
            <div className="pt-2 text-[11px] text-slate-400">
              Leading Format:{' '}
              <span className="text-cyan-300 font-semibold">{summary.topFormat.label}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AutopilotPlannerPage() {
  const [searchParams] = useSearchParams();
  const initialHorizon = searchParams.get('horizon');
  const checkinParam = searchParams.get('checkin');
  const isPreviewParam =
    searchParams.get('preview') === '1' ||
    searchParams.get('preview') === 'true' ||
    searchParams.get('mobile_app') === 'android';
  const initialTab = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState(() =>
    ['planner', 'calendar', 'results', 'rules', 'brands', 'translator', 'notifications'].includes(initialTab)
      ? initialTab
      : 'planner'
  );
  const [loading, setLoading] = useState(true);
  const [snapshot, setSnapshot] = useState(null);
  const [evalReport, setEvalReport] = useState(null);
  const [rulesConfig, setRulesConfig] = useState({
    variableDefinitions: [],
    rules: [],
    suggestionTemplates: [],
    brandProfiles: {},
  });
  const [approvalQueue, setApprovalQueue] = useState([]);
  const [savedPlans, setSavedPlans] = useState([]);
  const [channelsReady, setChannelsReady] = useState({});
  const [prefs, setPrefs] = useState({
    email: '',
    phone: '',
    emailEnabled: true,
    smsEnabled: true,
    mobilePushEnabled: true,
    inAppEnabled: true,
    defaultHorizon: 'week',
    cadence: 'daily_morning',
  });

  const [horizon, setHorizon] = useState(() =>
    ['day', 'week', 'month', 'custom'].includes(initialHorizon) ? initialHorizon : 'week'
  );
  const [customDays, setCustomDays] = useState(14);
  const [selectedOptionIds, setSelectedOptionIds] = useState([]);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planStatusMsg, setPlanStatusMsg] = useState(null);

  const refreshState = async () => {
    const state = await loadPlannerState();
    setSnapshot(state.snapshot);
    setEvalReport(state.evalReport);
    setRulesConfig(state.rulesConfig || { variableDefinitions: [], rules: [], suggestionTemplates: [], brandProfiles: {} });
    setApprovalQueue(state.approvalQueue || []);
    setSavedPlans(state.plans || []);
    setPrefs(state.prefs);
    setChannelsReady(state.channelsReady || {});
    return state;
  };

  useEffect(() => {
    let active = true;
    loadPlannerState()
      .then((state) => {
        if (!active) return;
        setSnapshot(state.snapshot);
        setEvalReport(state.evalReport);
        setRulesConfig(state.rulesConfig || { variableDefinitions: [], rules: [], suggestionTemplates: [], brandProfiles: {} });
        setApprovalQueue(state.approvalQueue || []);
        setSavedPlans(state.plans || []);
        setPrefs(state.prefs);
        setChannelsReady(state.channelsReady || {});
        if (!initialHorizon && state.prefs?.defaultHorizon) {
          setHorizon(state.prefs.defaultHorizon);
        }
        const topIds = (state.snapshot?.recommendations || []).slice(0, 4).map((r) => r.id);
        setSelectedOptionIds(topIds);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialHorizon]);

  const recommendations = snapshot?.recommendations || [];

  const selectedOptions = useMemo(() => {
    const chosen = recommendations.filter((r) => selectedOptionIds.includes(r.id));
    return chosen.length > 0 ? chosen : recommendations.slice(0, 4);
  }, [recommendations, selectedOptionIds]);

  const draftSchedule = useMemo(
    () =>
      buildClientHorizonSchedule({
        selectedOptions,
        horizon,
        customDays,
      }),
    [selectedOptions, horizon, customDays]
  );

  const activeApprovedSlots = useMemo(() => {
    return savedPlans[0]?.schedule_slots || draftSchedule.slots;
  }, [savedPlans, draftSchedule.slots]);

  const toggleOption = (id) => {
    setSelectedOptionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSavePlan = async () => {
    if (!draftSchedule.slots.length) return;
    setSavingPlan(true);
    setPlanStatusMsg(null);
    const labelMap = {
      day: 'Next Day (24h)',
      week: 'Next Week (7d)',
      month: 'Next Month (30d)',
      custom: `Custom (${customDays}d)`,
    };
    const res = await saveAutopilotPlan({
      horizon,
      daysCount: draftSchedule.daysCount,
      title: `Autopilot ${labelMap[horizon]} Plan • ${selectedOptions.length} Focus Tracks`,
      selectedOptions,
      scheduleSlots: draftSchedule.slots,
      checkinId: checkinParam || snapshot?.latestCheckin?.id || null,
    });
    setSavingPlan(false);
    if (res.ok) {
      setSavedPlans((prev) => [res.plan, ...prev]);
      setPlanStatusMsg(
        `Approved & saved ${res.plan.title} (${draftSchedule.slots.length} scheduled slots).`
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#050814] text-white flex flex-col">
      <Header />

      <main className="flex-1 pt-20 pb-14 px-4 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto space-y-6">
        {/* Hero Bar */}
        <div className="rounded-2xl bg-gradient-to-r from-slate-900/95 via-indigo-950/85 to-cyan-950/80 border border-cyan-500/40 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-2xl">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/45 text-[10px] font-mono font-bold text-cyan-200 uppercase">
                Autopilot Proactive Check-In &amp; Content Planner
              </span>
              {checkinParam && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-[10px] font-mono text-emerald-200">
                  Opened from Notification • {checkinParam}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Highest-Potential Content Plan &amp; Historical Calendar
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Review trailing week &amp; month focus, pick from pre-ranked highest-potential SentAIent content options, and lock in your plan for the next Day, Week, Month, or custom window.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/autopilot/studio"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 transition"
            >
              <Film className="w-4 h-4" /> Open Avatar Video Studio
            </Link>
            <Link
              to="/autopilot"
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200"
            >
              ← Autopilot Hub
            </Link>
          </div>
        </div>

        <AutopilotCheckinBanner />

        {isPreviewParam && (
          <div className="rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900/95 to-cyan-950/80 border border-indigo-400/45 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono uppercase font-bold text-indigo-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Interactive Preview Mode • Zero AI / LLM Processing
              </div>
              <p className="text-xs text-slate-300">
                Explore the full Autopilot Studio planner, calendar, rules, placements, and schedule interface freely. Live AI/LLM generation and external social publishing require an active subscription.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <Link to="/autopilot/privacy" className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 hover:border-cyan-400/50">
                Privacy
              </Link>
              <Link to="/account-deletion" className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 hover:border-rose-400/50">
                Delete Account
              </Link>
            </div>
          </div>
        )}

        {/* Command Dashboard Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-2">
          {[
            { id: 'planner', label: 'Planner & Focus', icon: Flame },
            { id: 'calendar', label: 'Historical Calendar', icon: Calendar },
            { id: 'results', label: 'Posts, Evals & Approvals', icon: BarChart3 },
            { id: 'rules', label: 'Rules & Conditions', icon: ShieldCheck },
            { id: 'brands', label: 'Theme, Logos & Brand Data', icon: Palette },
            { id: 'accounts', label: 'Accounts & Routing', icon: Share2 },
            { id: 'settings', label: 'Schedule & Settings', icon: SlidersHorizontal },
            { id: 'translator', label: 'Translate & Dub (24 Langs)', icon: Globe },
            { id: 'notifications', label: 'Email / SMS / Push', icon: Bell },
          ].map((tab) => {
            const TabIcon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 border-cyan-300 shadow'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'rules' && rulesConfig.rules?.length > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-cyan-300'}`}>
                    {rulesConfig.rules.filter((r) => r.enabled).length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-12 flex items-center justify-center gap-3 text-sm text-cyan-200">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading Autopilot trailing focus, ranked picks, rules, brand studio, and calendar history...
          </div>
        ) : (
          <>
            {activeTab === 'planner' && (
              <>
            {/* Section 1: Select Horizon + Pre-Determined Highest-Potential Content Options */}
            <section className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 sm:p-5 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-amber-300 uppercase">
                    <Flame className="w-4 h-4" /> 1. Choose Plan Length &amp; Top Ranked Content Options
                  </div>
                  <h2 className="text-lg font-extrabold text-white mt-0.5">
                    Pre-Determined Highest-Potential Next Content
                  </h2>
                </div>

                {/* Horizon Selector (Day / Week / Month / Custom) */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'day', label: 'Next Day (1d)' },
                    { id: 'week', label: 'Next Week (7d)' },
                    { id: 'month', label: 'Next Month (30d)' },
                    { id: 'custom', label: 'Custom Length' },
                  ].map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHorizon(h.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        horizon === h.id
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-lg'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400/50'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                  {horizon === 'custom' && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={customDays}
                        onChange={(e) => setCustomDays(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                        className="w-14 bg-transparent text-white font-mono text-center focus:outline-none"
                      />
                      <span className="text-slate-400">days</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Ranked Options Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {recommendations.map((rec, idx) => {
                  const isSelected = selectedOptionIds.includes(rec.id);
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => toggleOption(rec.id)}
                      className={`rounded-2xl p-4 text-left border transition cursor-pointer flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'bg-cyan-500/15 border-cyan-400 shadow-lg'
                          : 'bg-slate-950/85 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono font-bold text-slate-300">
                              #{idx + 1}
                            </span>
                            <span className="text-sm font-extrabold text-white">{rec.brandName}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-mono font-bold text-emerald-300">
                              {rec.potentialScore}/99 Potential
                            </span>
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                                isSelected
                                  ? 'bg-cyan-400 border-cyan-300 text-slate-950'
                                  : 'bg-slate-900 border-slate-700 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>

                        <div className="text-xs font-semibold text-cyan-300">
                          {rec.formatLabel} • Presenter: {rec.avatarName}
                        </div>

                        <p className="text-xs text-slate-200">&ldquo;{rec.suggestedHook}&rdquo;</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(rec.reasons || []).map((reason, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Plan Preview & Approve Bar */}
              <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-mono text-emerald-300 uppercase">
                      <CalendarRange className="w-4 h-4" /> Generated Schedule Preview ({draftSchedule.daysCount}{' '}
                      {draftSchedule.daysCount === 1 ? 'Day' : 'Days'} • {draftSchedule.slots.length} Slots)
                    </div>
                    <p className="text-xs text-slate-400">
                      Cycles your {selectedOptions.length} selected high-potential content picks across{' '}
                      {draftSchedule.slotsPerDay} slot{draftSchedule.slotsPerDay === 1 ? '' : 's'}/day.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSavePlan}
                      disabled={savingPlan || !draftSchedule.slots.length}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 transition cursor-pointer disabled:opacity-60 shadow-lg"
                    >
                      <Sparkles className="w-4 h-4" />
                      {savingPlan ? 'Saving Plan...' : 'Approve & Lock Content Plan'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {planStatusMsg && (
                  <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{planStatusMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
                  {draftSchedule.slots.slice(0, 12).map((slot) => (
                    <div
                      key={`${slot.date}_${slot.slotNumber}`}
                      className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
                        <span>{slot.date}</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {slot.timeUtc} UTC
                        </span>
                      </div>
                      <div className="font-bold text-white truncate">{slot.brandName}</div>
                      <div className="text-[11px] text-slate-300 truncate">{slot.formatLabel}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Section 2: Trailing 7-Day & Trailing 30-Day Summarized Focus */}
            <section className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase px-1">
                <TrendingUp className="w-4 h-4" /> 2. Historical Focus Summary (Trailing Week &amp; Trailing Month)
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <TrailingFocusCard
                  title="Trailing 7 Days (Last Week)"
                  badge="WEEKLY FOCUS SUMMARY"
                  summary={snapshot?.trailing7d}
                />
                <TrailingFocusCard
                  title="Trailing 30 Days (Last Month)"
                  badge="MONTHLY FOCUS SUMMARY"
                  summary={snapshot?.trailing30d}
                />
              </div>
            </section>

              <AutopilotCalendarView
              calendar={snapshot?.calendar}
              plannedSlots={activeApprovedSlots}
              onQuickPlanDay={() => {
                setActiveTab('planner');
                setHorizon('day');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* Saved Approved Plans History */}
            {savedPlans.length > 0 && (
              <section className="rounded-2xl bg-slate-900/85 border border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-300 uppercase">
                  <Layers className="w-4 h-4 text-cyan-300" /> Approved Plans History
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {savedPlans.slice(0, 6).map((p) => (
                    <div key={p.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1 text-xs">
                      <div className="font-bold text-white truncate">{p.title}</div>
                      <div className="text-[11px] font-mono text-cyan-300 uppercase">
                        {p.horizon} • {p.days_count}d • {(p.schedule_slots || []).length} slots
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
              </>
            )}

            {activeTab === 'calendar' && (
              <AutopilotCalendarView
                calendar={snapshot?.calendar}
                plannedSlots={activeApprovedSlots}
                onQuickPlanDay={() => {
                  setActiveTab('planner');
                  setHorizon('day');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'results' && (
              <AutopilotResultsLab
                snapshot={snapshot}
                evalReport={evalReport}
                savedPlans={savedPlans}
                approvalQueue={approvalQueue}
                onRefreshApprovalQueue={refreshState}
              />
            )}

            {activeTab === 'rules' && (
              <AutopilotRulesManager
                rules={rulesConfig.rules || []}
                variableDefinitions={rulesConfig.variableDefinitions || []}
                suggestionTemplates={rulesConfig.suggestionTemplates || []}
                brandProfiles={rulesConfig.brandProfiles || {}}
                onUpdateRules={(nextRules) =>
                  setRulesConfig((prev) => ({ ...prev, rules: nextRules }))
                }
              />
            )}

            {activeTab === 'brands' && (
              <AutopilotBrandStudio
                brandProfiles={rulesConfig.brandProfiles || {}}
                onSaveBrandProfile={(updated) =>
                  setRulesConfig((prev) => ({
                    ...prev,
                    brandProfiles: { ...(prev.brandProfiles || {}), [updated.id]: updated },
                  }))
                }
              />
            )}

            {activeTab === 'accounts' && <AutopilotAccountsRouting />}

            {activeTab === 'settings' && <AutopilotScheduleSettings />}

            {activeTab === 'translator' && <AutopilotTranslatorStudio />}

            {activeTab === 'notifications' && (
              <AutopilotNotificationPanel
                prefs={prefs}
                onChangePrefs={setPrefs}
                channelsReady={channelsReady}
                topRecommendations={recommendations.slice(0, 3)}
                trailingSummary={snapshot?.trailing7d?.focusSummary || ''}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
