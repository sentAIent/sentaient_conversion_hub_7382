'use client';

import React, { useState, useEffect } from 'react';
import { Wind, Flame, Bell, AlertTriangle, CheckCircle2 } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { enablePushLineAlerts } from '@/lib/mobile/pushLineAlerts';

interface SharpWeatherAlert {
  id: string;
  matchup: string;
  kickoff: string;
  publicTicketPct: number;
  sharpMoneyPct: number;
  openingLine: string;
  currentLine: string;
  isReverseLineMovement: boolean;
  weather: {
    tempF: number;
    windMph: number;
    crosswindMph: number;
    isDome: boolean;
    impactNote: string;
  };
  injuryHeadline: string;
  quantEdgeVerdict: string;
}

export default function SharpWeatherRadarPage() {
  const [feed, setFeed] = useState<SharpWeatherAlert[]>([]);
  const [pushStatus, setPushStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/sharp-weather-radar')
      .then((r) => r.json())
      .then((json) => setFeed(json.feed || []));
  }, []);

  const handleEnablePush = async () => {
    const res = await enablePushLineAlerts();
    setPushStatus(res.message);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                UNIFIED RLM STEAM + DOPPLER WEATHER + INJURY FEED
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Live Injury, Stadium Weather &amp; Sharp Steam Radar
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Combines public ticket% vs. institutional money% (<QuantTooltip term="RLM" />), stadium wind/temperature vectors, and live injury cascades.
            </p>
          </div>

          <button
            type="button"
            onClick={handleEnablePush}
            className="py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-2 shrink-0"
          >
            <Bell className="w-4 h-4" /> Enable iOS/Android &amp; Web Push Line Alerts
          </button>
        </div>

        {pushStatus && (
          <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {pushStatus}
          </div>
        )}

        <div className="space-y-6">
          {feed.map((item) => (
            <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="text-lg font-extrabold text-white flex items-center gap-2">
                    {item.matchup}
                    <span className="text-xs font-mono text-slate-400">{item.kickoff}</span>
                    {item.isReverseLineMovement && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold border border-amber-500/40">
                        RLM SHARP STEAM
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-cyan-400 mt-1">
                    Open: {item.openingLine} → Current: {item.currentLine}
                  </div>
                </div>

                <div className="flex gap-3 font-mono text-xs">
                  <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
                    Tickets: <span className="text-white font-bold">{item.publicTicketPct}%</span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-emerald-500/30 text-emerald-400 font-bold">
                    Sharp $: {item.sharpMoneyPct}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                  <div className="font-bold text-cyan-400 flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5" />
                    {item.weather.isDome
                      ? `Dome (${item.weather.tempF}°F · 0 mph)`
                      : `${item.weather.tempF}°F · ${item.weather.windMph} mph Wind (${item.weather.crosswindMph} mph Cross)`}
                  </div>
                  <p className="text-slate-400">{item.weather.impactNote}</p>
                </div>

                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                  <div className="font-bold text-red-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Active Injury Impact
                  </div>
                  <p className="text-slate-300">{item.injuryHeadline}</p>
                </div>

                <div className="p-3.5 bg-emerald-950/20 rounded-xl border border-emerald-500/30 space-y-1">
                  <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" /> Quant Verdict
                  </div>
                  <p className="text-white font-bold font-mono">{item.quantEdgeVerdict}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
