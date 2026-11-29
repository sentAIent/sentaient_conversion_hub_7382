/**
 * Pure Technical Analysis Indicator Calculations
 * Used by TradingViewProStudio and verified via automated unit tests.
 */

export function calculateEMA(data, period) {
  if (!data || data.length < period) return [];
  const k = 2 / (period + 1);
  let ema = data[0].close;
  const result = [];
  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      ema = data[i].close;
    } else {
      ema = data[i].close * k + ema * (1 - k);
    }
    if (i >= period - 1) {
      result.push({ time: data[i].time, value: parseFloat(ema.toFixed(2)) });
    }
  }
  return result;
}

export function calculateSMA(data, period) {
  if (!data || data.length < period) return [];
  const result = [];
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i].close;
    if (i >= period) {
      sum -= data[i - period].close;
    }
    if (i >= period - 1) {
      result.push({ time: data[i].time, value: parseFloat((sum / period).toFixed(2)) });
    }
  }
  return result;
}

export function calculateBollingerBands(data, period = 20, mult = 2) {
  if (!data || data.length < period) return { upper: [], middle: [], lower: [] };
  const middle = calculateSMA(data, period);
  const upper = [];
  const lower = [];

  for (let i = period - 1; i < data.length; i++) {
    const slice = data.slice(i - period + 1, i + 1);
    const mean = middle.find((m) => m.time === data[i].time)?.value || data[i].close;
    const variance = slice.reduce((acc, curr) => acc + Math.pow(curr.close - mean, 2), 0) / period;
    const stdDev = Math.sqrt(variance);
    upper.push({ time: data[i].time, value: parseFloat((mean + mult * stdDev).toFixed(2)) });
    lower.push({ time: data[i].time, value: parseFloat((mean - mult * stdDev).toFixed(2)) });
  }
  return { upper, middle, lower };
}

export function calculateRSI(data, period = 14) {
  if (!data || data.length <= period) return [];
  const result = [];
  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = data[i].close - data[i - 1].close;
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < data.length; i++) {
    const diff = data[i].close - data[i - 1].close;
    if (diff >= 0) {
      avgGain = (avgGain * (period - 1) + diff) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgGain = (avgGain * (period - 1)) / period;
      avgLoss = (avgLoss * (period - 1) + Math.abs(diff)) / period;
    }
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    const rsi = 100 - 100 / (1 + rs);
    result.push({ time: data[i].time, value: parseFloat(rsi.toFixed(2)) });
  }
  return result;
}

export function calculateMACD(data, fast = 12, slow = 26, signalPeriod = 9) {
  if (!data || data.length < slow + signalPeriod) return { macd: [], signal: [], hist: [] };
  const emaFast = calculateEMA(data, fast);
  const emaSlow = calculateEMA(data, slow);

  const macdLine = [];
  const slowMap = new Map(emaSlow.map((d) => [d.time, d.value]));

  for (const pt of emaFast) {
    if (slowMap.has(pt.time)) {
      macdLine.push({ time: pt.time, value: parseFloat((pt.value - slowMap.get(pt.time)).toFixed(2)) });
    }
  }

  const k = 2 / (signalPeriod + 1);
  let signalEma = macdLine[0]?.value || 0;
  const signal = [];
  const hist = [];

  for (let i = 0; i < macdLine.length; i++) {
    signalEma = macdLine[i].value * k + signalEma * (1 - k);
    if (i >= signalPeriod - 1) {
      const sigVal = parseFloat(signalEma.toFixed(2));
      const histVal = parseFloat((macdLine[i].value - sigVal).toFixed(2));
      signal.push({ time: macdLine[i].time, value: sigVal });
      hist.push({
        time: macdLine[i].time,
        value: histVal,
        color: histVal >= 0 ? '#10b981' : '#ef4444',
      });
    }
  }

  return { macd: macdLine.slice(signalPeriod - 1), signal, hist };
}

export function calculateVWAP(data) {
  if (!data || data.length === 0) return [];
  let cumVol = 0;
  let cumVolPrice = 0;
  const result = [];

  for (const d of data) {
    const vol = d.volume || 1000;
    const typical = (d.high + d.low + d.close) / 3;
    cumVol += vol;
    cumVolPrice += typical * vol;
    result.push({ time: d.time, value: parseFloat((cumVolPrice / cumVol).toFixed(2)) });
  }
  return result;
}

export function calculateHeikinAshi(data) {
  if (!data || data.length === 0) return [];
  const ha = [];
  let prevHaOpen = data[0].open;
  let prevHaClose = (data[0].open + data[0].high + data[0].low + data[0].close) / 4;

  for (let i = 0; i < data.length; i++) {
    const d = data[i];
    const haClose = (d.open + d.high + d.low + d.close) / 4;
    const haOpen = i === 0 ? d.open : (prevHaOpen + prevHaClose) / 2;
    const haHigh = Math.max(d.high, haOpen, haClose);
    const haLow = Math.min(d.low, haOpen, haClose);

    ha.push({
      time: d.time,
      open: parseFloat(haOpen.toFixed(2)),
      high: parseFloat(haHigh.toFixed(2)),
      low: parseFloat(haLow.toFixed(2)),
      close: parseFloat(haClose.toFixed(2)),
      volume: d.volume,
    });

    prevHaOpen = haOpen;
    prevHaClose = haClose;
  }
  return ha;
}
