'use client';

import React, { useState, useEffect } from 'react';
import { Bell, Send, Plus, CheckCircle2 } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';

interface AlertBotRule {
  id: string;
  name: string;
  channel: 'discord' | 'telegram' | 'sms';
  triggerType: 'INACTIVE_DOWNGRADE' | 'EV_THRESHOLD' | 'RLM_STEAM';
  thresholdPct?: number;
  webhookTarget: string;
  enabled: boolean;
  lastTriggeredAt: string | null;
}

interface AlertHistoryItem {
  id: string;
  time: string;
  channel: string;
  message: string;
  status: string;
}

export default function AlertBotsPage() {
  const [rules, setRules] = useState<AlertBotRule[]>([]);
  const [history, setHistory] = useState<AlertHistoryItem[]>([]);
  const [name, setName] = useState('Custom Sharp Alert');
  const [channel, setChannel] = useState<'discord' | 'telegram' | 'sms'>('discord');
  const [triggerType, setTriggerType] = useState<'INACTIVE_DOWNGRADE' | 'EV_THRESHOLD' | 'RLM_STEAM'>('EV_THRESHOLD');
  const [thresholdPct, setThresholdPct] = useState(5.5);
  const [webhookTarget, setWebhookTarget] = useState('https://discord.com/api/webhooks/demo/custom');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadRules = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/alert-bots')
      .then((r) => {
        if (!r.ok) throw new Error(`Alert bots error (${r.status})`);
        return r.json();
      })
      .then((json) => {
        setRules(json.rules || []);
        setHistory(json.history || []);
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load alert bot rules.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadRules();
  }, []);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/alert-bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', name, channel, triggerType, thresholdPct, webhookTarget }),
      });
      if (!res.ok) throw new Error('Failed to create alert rule');
      const json = await res.json();
      setRules(json.rules || []);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to create alert rule.');
    }
  };

  const handleToggle = async (id: string) => {
    try {
      const res = await fetch('/api/alert-bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', id }),
      });
      if (!res.ok) throw new Error('Failed to toggle rule');
      const json = await res.json();
      setRules(json.rules || []);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to toggle rule.');
    }
  };

  const handleTestDispatch = async (id: string) => {
    try {
      const res = await fetch('/api/alert-bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_dispatch', id }),
      });
      if (!res.ok) throw new Error('Failed to test dispatch');
      const json = await res.json();
      setRules(json.rules || []);
      setHistory(json.history || []);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to dispatch test webhook.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="border-b border-slate-800 pb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-xs font-semibold rounded bg-purple-500/10 text-purple-400 border border-purple-500/30">
              AUTOMATED WEBHOOK DISPATCHER
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Discord / Telegram / SMS Sharp Alert Bot Builder
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure custom rules to fire sub-second alerts when starters are downgraded, props cross +EV thresholds, or RLM steam hits.
          </p>
        </div>

        {loading && <QuantLoadingSkeleton rows={2} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadRules} />}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleCreateRule} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-purple-400" /> New Alert Rule
            </h2>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Rule Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'discord' | 'telegram' | 'sms')}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-white"
                >
                  <option value="discord">Discord Webhook</option>
                  <option value="telegram">Telegram Bot</option>
                  <option value="sms">SMS Alert</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Trigger</label>
                <select
                  value={triggerType}
                  onChange={(e) => setTriggerType(e.target.value as 'INACTIVE_DOWNGRADE' | 'EV_THRESHOLD' | 'RLM_STEAM')}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-white"
                >
                  <option value="EV_THRESHOLD">+EV Threshold</option>
                  <option value="INACTIVE_DOWNGRADE">Inactive Alert</option>
                  <option value="RLM_STEAM">RLM Steam</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Min +EV Edge: {thresholdPct}%</label>
              <input
                type="range"
                min={2}
                max={12}
                step={0.5}
                value={thresholdPct}
                onChange={(e) => setThresholdPct(Number(e.target.value))}
                className="w-full accent-purple-500"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Webhook / Destination</label>
              <input
                type="text"
                value={webhookTarget}
                onChange={(e) => setWebhookTarget(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl transition-all"
            >
              Save Alert Rule
            </button>
          </form>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-cyan-400" /> Active Bot Rules
              </h2>
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-white text-sm flex items-center gap-2">
                      {r.name}
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-cyan-400">
                        {r.channel}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono mt-0.5">
                      {r.triggerType} {r.thresholdPct ? `(>= ${r.thresholdPct}% EV)` : ''} · Target: {r.webhookTarget}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(r.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        r.enabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {r.enabled ? 'ENABLED' : 'PAUSED'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestDispatch(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> Test
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Recent Dispatch Log</h3>
              {history.map((h) => (
                <div key={h.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs flex justify-between gap-2">
                  <div>
                    <span className="font-mono text-slate-500 mr-2">{h.time}</span>
                    <span className="text-slate-200">{h.message}</span>
                  </div>
                  <span className="text-emerald-400 font-mono font-bold shrink-0 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {h.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
