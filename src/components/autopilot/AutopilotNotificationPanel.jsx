import React, { useState } from 'react';
import { Bell, CheckCircle2, Lock, Mail, MessageSquare, Send, Smartphone } from 'lucide-react';
import {
  saveAutopilotNotificationPrefs,
  triggerProactiveCheckin,
} from '../../services/autopilotPlannerApi';
import {
  getStoredPushToken,
  scheduleAutopilotMobileReminder,
} from '../../services/pushNotifications';
import { useAutopilotAccess } from '../../utils/autopilotAccess';
import AutopilotDailyReportSettings from './AutopilotDailyReportSettings';

export default function AutopilotNotificationPanel({
  prefs,
  onChangePrefs,
  channelsReady = {},
  topRecommendations = [],
  trailingSummary = '',
  isAdmin: isAdminProp,
}) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [reminderStatus, setReminderStatus] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [deliveryReport, setDeliveryReport] = useState(null);

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    setStatusMessage(null);
    const res = await saveAutopilotNotificationPrefs({
      ...prefs,
      fcmToken: getStoredPushToken(),
    });
    setSaving(false);
    setStatusMessage(
      res.ok
        ? 'Notification preferences saved.'
        : res.error || 'Could not save preferences cleanly.'
    );
  };

  const handleEnableDeviceReminders = async () => {
    const res = await scheduleAutopilotMobileReminder({
      route: `/autopilot/planner?horizon=${prefs.defaultHorizon || 'week'}`,
    });
    setReminderStatus(
      res.scheduled
        ? `Enabled (${res.mode})`
        : res.error || `Mode: ${res.mode}`
    );
  };

  const handleSendCheckinNow = async () => {
    if (!isAdmin) return;
    setSending(true);
    setDeliveryReport(null);
    const activeChannels = [];
    if (prefs.emailEnabled) activeChannels.push('email');
    if (prefs.smsEnabled) activeChannels.push('sms');
    if (prefs.mobilePushEnabled || prefs.inAppEnabled) activeChannels.push('mobile');

    const res = await triggerProactiveCheckin({
      horizon: prefs.defaultHorizon || 'week',
      channels: activeChannels,
      email: prefs.email,
      phone: prefs.phone,
      fcmToken: getStoredPushToken(),
      topRecommendations,
      trailingSummary,
    });
    setSending(false);
    if (res.ok) {
      setDeliveryReport(res.data?.delivery || {});
    } else {
      setStatusMessage(res.error || 'Proactive check-in dispatch failed.');
    }
  };

  return (
    <>
    <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
            <Bell className="w-4 h-4" /> Proactive Check-In Notifications
          </div>
          <h2 className="text-lg font-extrabold text-white mt-0.5">
            Email, SMS &amp; Mobile App Push Alerts
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
          <span
            className={`px-2 py-0.5 rounded-full border ${
              channelsReady.email
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            Email {channelsReady.email ? 'Ready' : 'Needs Key'}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full border ${
              channelsReady.sms
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            SMS {channelsReady.sms ? 'Ready' : 'Needs Twilio'}
          </span>
          <span className="px-2 py-0.5 rounded-full border bg-cyan-500/15 border-cyan-400/40 text-cyan-300">
            In-App + Mobile Push {channelsReady.mobilePush ? 'FCM Ready' : 'Banner + Local Ready'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="space-y-1 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300 font-semibold">
            <Mail className="w-3.5 h-3.5 text-cyan-300" /> Email Address
          </span>
          <input
            type="email"
            disabled={!isAdmin}
            value={isAdmin ? prefs.email || '' : ''}
            onChange={(e) => onChangePrefs({ ...prefs, email: e.target.value })}
            placeholder={isAdmin ? 'you@sentaient.com' : 'Admin Only (Protected)'}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300 font-semibold">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-300" /> SMS Phone (E.164)
          </span>
          <input
            type="tel"
            disabled={!isAdmin}
            value={isAdmin ? prefs.phone || '' : ''}
            onChange={(e) => onChangePrefs({ ...prefs, phone: e.target.value })}
            placeholder={isAdmin ? '+14155551234' : 'Admin Only (Protected)'}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-slate-300 font-semibold block">Default Plan Horizon</span>
          <select
            disabled={!isAdmin}
            value={prefs.defaultHorizon || 'week'}
            onChange={(e) => onChangePrefs({ ...prefs, defaultHorizon: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
          >
            <option value="day">Next Day (24h)</option>
            <option value="week">Next Week (7d)</option>
            <option value="month">Next Month (30d)</option>
          </select>
        </label>

        <label className="space-y-1 text-xs">
          <span className="text-slate-300 font-semibold block">Check-In Cadence</span>
          <select
            disabled={!isAdmin}
            value={prefs.cadence || 'daily_morning'}
            onChange={(e) => onChangePrefs({ ...prefs, cadence: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400 disabled:opacity-55 disabled:cursor-not-allowed"
          >
            <option value="daily_morning">Daily Morning (7:30 AM PT)</option>
            <option value="twice_daily">Twice Daily</option>
            <option value="weekly_sunday">Weekly Sunday Reset</option>
            <option value="manual">Manual Only</option>
          </select>
        </label>
      </div>

      {!isAdmin && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 text-xs text-amber-200 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>SentAIent owner notification settings and proactive dispatches are locked to Admin accounts.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
        {[
          ['emailEnabled', 'Email Prompt'],
          ['smsEnabled', 'SMS Text Prompt'],
          ['mobilePushEnabled', 'Mobile App Push'],
          ['inAppEnabled', 'In-App Check-In Banner'],
        ].map(([key, label]) => (
          <label key={key} className={`inline-flex items-center gap-2 ${isAdmin ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}>
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={Boolean(prefs[key])}
              onChange={(e) => onChangePrefs({ ...prefs, [key]: e.target.checked })}
              className="rounded border-slate-600 bg-slate-950 text-cyan-400 focus:ring-0"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleSave}
          disabled={!isAdmin || saving}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
        >
          {!isAdmin && <Lock className="w-3.5 h-3.5" />}
          {saving ? 'Saving...' : isAdmin ? 'Save Preferences' : 'Admin Only — Preferences Locked'}
        </button>

        <button
          type="button"
          onClick={handleEnableDeviceReminders}
          disabled={!isAdmin}
          className="px-4 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-xs font-bold text-indigo-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Smartphone className="w-3.5 h-3.5" />
          Enable Mobile / Browser Reminders
        </button>

        <button
          type="button"
          onClick={handleSendCheckinNow}
          disabled={!isAdmin || sending}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isAdmin ? <Send className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          {sending ? 'Dispatching...' : isAdmin ? 'Send Proactive Check-In Now' : 'Admin Only — Alerts Locked'}
        </button>
      </div>

      {(statusMessage || reminderStatus) && (
        <div className="text-xs text-cyan-200 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{statusMessage || reminderStatus}</span>
        </div>
      )}

      {deliveryReport && (
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          {Object.entries(deliveryReport).map(([ch, info]) => (
            <div key={ch} className="rounded-lg bg-slate-900 border border-slate-800 p-2">
              <div className="font-mono font-bold uppercase text-cyan-300">{ch}</div>
              <div className="text-white font-semibold mt-0.5">{info?.status || 'unknown'}</div>
              {info?.detail && <div className="text-slate-400 mt-0.5">{info.detail}</div>}
            </div>
          ))}
        </div>
      )}
    </section>

    <div className="mt-4">
      <AutopilotDailyReportSettings />
    </div>
    </>
  );
}
