import React, { useMemo, useState } from 'react';
import { Wind, CloudRain, Droplets, Thermometer, Navigation, Calendar, Snowflake } from 'lucide-react';

export interface HourlyForecastItem {
  time: string;
  date?: string;
  hourLabel: string;
  tempC: number;
  tempF: number;
  feelsLikeC?: number;
  feelsLikeF?: number;
  humidity: number;
  windSpeedKnots: number;
  windGustKnots: number;
  windDirectionDeg: number;
  precipProb: number;
  rainMm?: number;
  rainIn?: number;
  snowfallCm?: number;
  snowfallIn?: number;
  cloudCoverPct?: number;
  pressureHpa?: number;
  uvIndex?: number;
  conditionText?: string;
  icon?: string;
}

export interface DailyForecastItem {
  date: string;
  dayLabel: string;
  tempMaxC: number;
  tempMaxF: number;
  tempMinC: number;
  tempMinF: number;
  windMaxKnots: number;
  gustMaxKnots: number;
  windDirDominant: number;
  precipSumMm: number;
  precipProbMax: number;
  weatherCode: number;
}

export interface MonthlyClimateNormal {
  month: string;
  monthIndex: number;
  meanTempC: number;
  meanTempF: number;
  avgHighC: number;
  avgHighF: number;
  avgLowC: number;
  avgLowF: number;
  precipMm: number;
}

interface HourlyViewProps {
  items: HourlyForecastItem[];
  unit: 'knots' | 'mph' | 'kmh';
  tempUnit: 'C' | 'F';
  convertSpeed: (kts: number) => string;
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
}

export const HourlyForecastView: React.FC<HourlyViewProps> = ({
  items,
  unit,
  tempUnit,
  convertSpeed,
  selectedDate,
  onSelectDate,
}) => {
  const [internalDate, setInternalDate] = useState<string | null>(null);

  const dayGroups = useMemo(() => {
    const map = new Map<string, HourlyForecastItem[]>();
    for (const item of items || []) {
      const dateKey = item.date || (item.time?.includes('T') ? item.time.slice(0, 10) : 'Today');
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(item);
    }
    const entries: Array<{
      date: string;
      dayLabel: string;
      shortLabel: string;
      hours: HourlyForecastItem[];
      maxF: number;
      minF: number;
      maxC: number;
      minC: number;
      peakWindKts: number;
      peakGustKts: number;
      rainIn: number;
      rainMm: number;
      snowIn: number;
      snowCm: number;
      precipProbMax: number;
      icon: string;
    }> = [];
    let idx = 0;
    for (const [date, dayHours] of map.entries()) {
      if (idx >= 11) break;
      const dt = new Date(`${date}T12:00:00`);
      const valid = !isNaN(dt.getTime());
      const dayLabel =
        idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : valid ? dt.toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric' }) : `Day +${idx}`;
      const shortLabel =
        idx === 0 ? 'Today' : idx === 1 ? 'Tom' : valid ? dt.toLocaleDateString([], { weekday: 'short', day: 'numeric' }) : `+${idx}d`;
      const maxF = Math.max(...dayHours.map((h) => h.tempF));
      const minF = Math.min(...dayHours.map((h) => h.tempF));
      const maxC = Math.max(...dayHours.map((h) => h.tempC));
      const minC = Math.min(...dayHours.map((h) => h.tempC));
      const peakWindKts = Math.max(...dayHours.map((h) => h.windSpeedKnots));
      const peakGustKts = Math.max(...dayHours.map((h) => h.windGustKnots));
      const rainIn = +dayHours.reduce((s, h) => s + (h.rainIn || 0), 0).toFixed(2);
      const rainMm = +dayHours.reduce((s, h) => s + (h.rainMm || 0), 0).toFixed(1);
      const snowIn = +dayHours.reduce((s, h) => s + (h.snowfallIn || 0), 0).toFixed(1);
      const snowCm = +dayHours.reduce((s, h) => s + (h.snowfallCm || 0), 0).toFixed(1);
      const precipProbMax = Math.max(...dayHours.map((h) => h.precipProb || 0));
      const icon = snowIn > 0 ? '❄️' : rainIn > 0.1 || rainMm > 2 ? '🌧️' : rainIn > 0 || rainMm > 0 ? '🌦️' : dayHours.some((h) => (h.cloudCoverPct ?? 40) < 35) ? '⛅' : '☁️';
      entries.push({
        date,
        dayLabel,
        shortLabel,
        hours: dayHours,
        maxF,
        minF,
        maxC,
        minC,
        peakWindKts,
        peakGustKts,
        rainIn,
        rainMm,
        snowIn,
        snowCm,
        precipProbMax,
        icon,
      });
      idx += 1;
    }
    return entries;
  }, [items]);

  if (!items || items.length === 0 || dayGroups.length === 0) {
    return <div className="text-gray-400 text-center py-6">No hourly telemetry available.</div>;
  }

  const activeDate =
    (selectedDate && dayGroups.some((g) => g.date === selectedDate) && selectedDate) ||
    (internalDate && dayGroups.some((g) => g.date === internalDate) && internalDate) ||
    dayGroups[0].date;
  const activeDay = dayGroups.find((g) => g.date === activeDate) || dayGroups[0];
  const isMetric = tempUnit === 'C' || unit === 'kmh';

  const selectDate = (date: string) => {
    setInternalDate(date);
    onSelectDate?.(date);
  };

  return (
    <div className="space-y-2.5">
      {/* Today through +10D Selector Strip */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
        {dayGroups.map((g) => {
          const active = g.date === activeDay.date;
          const hi = tempUnit === 'F' ? `${Math.round(g.maxF)}°` : `${Math.round(g.maxC)}°`;
          const lo = tempUnit === 'F' ? `${Math.round(g.minF)}°` : `${Math.round(g.minC)}°`;
          return (
            <button
              key={g.date}
              type="button"
              onClick={() => selectDate(g.date)}
              className={`p-1.5 rounded-lg border text-left transition-colors ${
                active
                  ? 'bg-sky-950 border-sky-400 text-white shadow-[0_0_8px_rgba(56,189,248,0.3)]'
                  : 'bg-neutral-900/70 border-white/10 text-gray-300 hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className={active ? 'text-sky-300' : 'text-gray-200'}>{g.shortLabel}</span>
                <span>{g.icon}</span>
              </div>
              <div className="text-[9px] text-gray-400 flex items-center justify-between mt-0.5">
                <span>{hi}/{lo}</span>
                <span className={g.precipProbMax >= 40 ? 'text-cyan-300 font-bold' : ''}>{g.precipProbMax}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Totals Summary */}
      <div className="p-2 rounded-lg bg-sky-950/35 border border-sky-500/30 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div className="font-bold text-sky-300">
          {activeDay.dayLabel} ({activeDay.date})
        </div>
        <div className="flex flex-wrap items-center gap-3 text-gray-300">
          <span>Wind Peak: <strong className="text-white">{convertSpeed(activeDay.peakWindKts)}</strong> (G{convertSpeed(activeDay.peakGustKts)})</span>
          <span>Rain: <strong className="text-blue-300">{isMetric ? `${activeDay.rainMm}mm` : `${activeDay.rainIn}"`}</strong></span>
          <span>Snow: <strong className="text-cyan-300">{isMetric ? `${activeDay.snowCm}cm` : `${activeDay.snowIn}"`}</strong></span>
        </div>
      </div>

      <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
        <div className="flex justify-between items-center text-[10px] text-gray-400 px-1 font-bold">
          <span>TIME // TEMP &amp; COND</span>
          <span>WIND VECTOR &amp; GUSTS</span>
          <span>RAIN / SNOW / CLOUDS</span>
        </div>
        {activeDay.hours.map((item, idx) => {
          const temp = tempUnit === 'F' ? `${item.tempF}°F` : `${item.tempC}°C`;
          const feels =
            typeof item.feelsLikeF === 'number' && typeof item.feelsLikeC === 'number'
              ? tempUnit === 'F'
                ? `${Math.round(item.feelsLikeF)}°`
                : `${Math.round(item.feelsLikeC)}°`
              : null;
          const rainLabel = isMetric
            ? (item.rainMm || 0) > 0 ? `${item.rainMm}mm` : ''
            : (item.rainIn || 0) > 0 ? `${item.rainIn}"` : '';
          const snowLabel = isMetric
            ? (item.snowfallCm || 0) > 0 ? `${item.snowfallCm}cm` : ''
            : (item.snowfallIn || 0) > 0 ? `${item.snowfallIn}"` : '';

          return (
            <div
              key={`${item.time}-${idx}`}
              className={`flex items-center justify-between p-2 rounded-lg border transition-colors text-xs ${
                (item.rainIn || 0) > 0 || (item.snowfallIn || 0) > 0
                  ? 'bg-sky-950/30 border-sky-500/30'
                  : 'bg-neutral-900/60 border-white/5 hover:border-sky-500/30'
              }`}
            >
              <div className="min-w-[110px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sky-400 text-[11px]">{item.hourLabel}</span>
                  {item.icon && <span>{item.icon}</span>}
                  <span className="font-bold text-white">{temp}</span>
                  {feels && <span className="text-[10px] text-gray-400">FL {feels}</span>}
                </div>
                {item.conditionText && (
                  <div className="text-[9px] text-gray-400 truncate">{item.conditionText}</div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <div
                  className="w-4 h-4 flex items-center justify-center text-sky-300"
                  style={{ transform: `rotate(${item.windDirectionDeg}deg)` }}
                  title={`${item.windDirectionDeg}°`}
                >
                  <Navigation size={12} className="fill-sky-400" />
                </div>
                <span className="text-gray-200 text-[11px]">{convertSpeed(item.windSpeedKnots)}</span>
                {item.windGustKnots > item.windSpeedKnots * 1.15 && (
                  <span className="text-amber-400 text-[10px] font-bold">G{convertSpeed(item.windGustKnots)}</span>
                )}
              </div>

              <div className="text-right text-[10px] min-w-[85px]">
                <div className="flex items-center justify-end gap-1.5">
                  {snowLabel ? (
                    <span className="text-cyan-300 font-bold flex items-center gap-0.5"><Snowflake size={10} />{snowLabel}</span>
                  ) : rainLabel ? (
                    <span className="text-blue-300 font-bold">{rainLabel}</span>
                  ) : (
                    <span className="text-cyan-400 flex items-center gap-0.5"><CloudRain size={10} />{item.precipProb}%</span>
                  )}
                  <span className="text-gray-400 flex items-center gap-0.5">
                    <Droplets size={10} />
                    {item.humidity}%
                  </span>
                </div>
                {typeof item.cloudCoverPct === 'number' && (
                  <div className="text-[9px] text-gray-500">Clouds {item.cloudCoverPct}%</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface DailyViewProps {
  items: DailyForecastItem[];
  tempUnit: 'C' | 'F';
  convertSpeed: (kts: number) => string;
  onSelectDay?: (date: string) => void;
}

export const DailyForecastView: React.FC<DailyViewProps> = ({ items, tempUnit, convertSpeed, onSelectDay }) => {
  if (!items || items.length === 0) {
    return <div className="text-gray-400 text-center py-6">No daily forecast available.</div>;
  }

  return (
    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
      {items.map((day, idx) => {
        const maxT = tempUnit === 'F' ? `${day.tempMaxF}°F` : `${day.tempMaxC}°C`;
        const minT = tempUnit === 'F' ? `${day.tempMinF}°F` : `${day.tempMinC}°C`;
        const clickable = Boolean(onSelectDay && idx < 11);
        return (
          <div
            key={idx}
            onClick={() => clickable && onSelectDay?.(day.date)}
            className={`p-2.5 rounded-lg bg-neutral-900/60 border border-white/5 hover:border-amber-500/40 transition-colors flex items-center justify-between text-xs ${clickable ? 'cursor-pointer' : ''}`}
          >
            <div className="w-28">
              <div className="font-bold text-white text-[11px] flex items-center gap-1">
                <span>{day.dayLabel}</span>
                {clickable && <span className="text-[9px] text-sky-400 font-normal">24h →</span>}
              </div>
              <div className="text-[10px] text-gray-500">{day.date}</div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-300">{maxT}</span>
              <span className="text-gray-500 text-[10px]">/</span>
              <span className="text-sky-300">{minT}</span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px]">
              <Wind size={12} className="text-sky-400" />
              <span className="text-gray-300">{convertSpeed(day.windMaxKnots)}</span>
              <span className="text-amber-400 text-[10px]">G{convertSpeed(day.gustMaxKnots)}</span>
            </div>

            <div className="flex items-center gap-1 text-cyan-400 text-[10px] min-w-[50px] justify-end">
              <CloudRain size={11} />
              <span>{day.precipProbMax}% ({day.precipSumMm}mm)</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface MonthlyClimateViewProps {
  normals: MonthlyClimateNormal[];
  tempUnit: 'C' | 'F';
}

export const MonthlyClimateView: React.FC<MonthlyClimateViewProps> = ({ normals, tempUnit }) => {
  if (!normals || normals.length === 0) {
    return <div className="text-gray-400 text-center py-6">No climate normals available.</div>;
  }

  const currentMonthIdx = new Date().getMonth();

  return (
    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
      <div className="bg-sky-950/40 border border-sky-500/30 rounded-lg p-2 text-[11px] text-sky-300 flex items-center gap-2">
        <Calendar size={14} className="shrink-0" />
        <span>30-Year Climatological Average Temperatures & Seasonal Baseline</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {normals.map((m, idx) => {
          const isCurrent = idx === currentMonthIdx;
          const high = tempUnit === 'F' ? `${m.avgHighF}°F` : `${m.avgHighC}°C`;
          const low = tempUnit === 'F' ? `${m.avgLowF}°F` : `${m.avgLowC}°C`;
          const mean = tempUnit === 'F' ? `${m.meanTempF}°F` : `${m.meanTempC}°C`;

          return (
            <div
              key={idx}
              className={`p-2.5 rounded-lg border text-xs transition-colors ${
                isCurrent
                  ? 'bg-sky-950/70 border-sky-400 shadow-[0_0_12px_rgba(14,165,233,0.3)]'
                  : 'bg-neutral-900/60 border-white/5'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`font-bold text-xs ${isCurrent ? 'text-sky-300' : 'text-gray-300'}`}>
                  {m.month} {isCurrent && <span className="text-[9px] uppercase px-1 bg-sky-600 rounded text-white ml-1">Current</span>}
                </span>
                <span className="text-[10px] text-gray-400">{m.precipMm} mm/mo</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <div className="text-gray-400 text-[10px]">High: <span className="text-amber-400 font-bold">{high}</span></div>
                <div className="text-gray-400 text-[10px]">Low: <span className="text-sky-400 font-bold">{low}</span></div>
              </div>
              <div className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                <Thermometer size={10} />
                <span>Mean: <strong className="text-white">{mean}</strong></span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
