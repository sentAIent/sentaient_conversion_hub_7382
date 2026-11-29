import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEMA,
  calculateSMA,
  calculateBollingerBands,
  calculateRSI,
  calculateMACD,
  calculateVWAP,
  calculateHeikinAshi,
} from '../src/utils/indicators.js';

function makeTrendingBars(count = 60, startPrice = 100, step = 1) {
  const bars = [];
  for (let i = 0; i < count; i++) {
    const close = startPrice + i * step;
    bars.push({
      time: 1700000000 + i * 86400,
      open: close - 0.5,
      high: close + 1.0,
      low: close - 1.0,
      close,
      volume: 10000 + i * 100,
    });
  }
  return bars;
}

test('calculateSMA computes exact moving averages without NaN', () => {
  const bars = makeTrendingBars(30, 100, 1);
  const sma = calculateSMA(bars, 5);
  assert.equal(sma.length, 26);
  // First 5 closes: 100, 101, 102, 103, 104 => mean = 102
  assert.equal(sma[0].value, 102);
  // Last 5 closes: 125, 126, 127, 128, 129 => mean = 127
  assert.equal(sma[sma.length - 1].value, 127);
  for (const pt of sma) {
    assert.ok(Number.isFinite(pt.value), 'SMA point must be finite');
  }
});

test('calculateEMA tracks trend cleanly', () => {
  const bars = makeTrendingBars(40, 100, 1);
  const ema = calculateEMA(bars, 20);
  assert.equal(ema.length, 21);
  assert.ok(ema[ema.length - 1].value > ema[0].value);
  assert.ok(ema[ema.length - 1].value < bars[bars.length - 1].close);
});

test('calculateBollingerBands maintains upper > middle > lower invariant', () => {
  const bars = makeTrendingBars(40, 100, 1.5);
  const bb = calculateBollingerBands(bars, 20, 2);
  assert.equal(bb.upper.length, 21);
  assert.equal(bb.lower.length, 21);
  for (let i = 0; i < bb.upper.length; i++) {
    assert.ok(bb.upper[i].value > bb.middle[i].value);
    assert.ok(bb.middle[i].value > bb.lower[i].value);
  }
});

test('calculateRSI remains bounded within [0, 100]', () => {
  const bars = makeTrendingBars(40, 100, 1);
  const rsi = calculateRSI(bars, 14);
  assert.ok(rsi.length > 0);
  for (const pt of rsi) {
    assert.ok(pt.value >= 0 && pt.value <= 100);
  }
  // Strictly uptrending series should have high RSI (> 70)
  assert.ok(rsi[rsi.length - 1].value > 70);
});

test('calculateMACD produces aligned macd, signal, and histogram series', () => {
  const bars = makeTrendingBars(60, 100, 0.8);
  const { macd, signal, hist } = calculateMACD(bars, 12, 26, 9);
  assert.ok(macd.length > 0);
  assert.equal(macd.length, signal.length);
  assert.equal(signal.length, hist.length);
  for (let i = 0; i < hist.length; i++) {
    assert.ok(Math.abs((macd[i].value - signal[i].value) - hist[i].value) < 0.05);
  }
});

test('calculateVWAP stays bounded between min low and max high', () => {
  const bars = makeTrendingBars(25, 100, 1);
  const vwap = calculateVWAP(bars);
  assert.equal(vwap.length, 25);
  const minLow = Math.min(...bars.map((b) => b.low));
  const maxHigh = Math.max(...bars.map((b) => b.high));
  for (const pt of vwap) {
    assert.ok(pt.value >= minLow && pt.value <= maxHigh);
  }
});

test('calculateHeikinAshi satisfies haHigh >= max(haOpen, haClose) and haLow <= min(haOpen, haClose)', () => {
  const bars = makeTrendingBars(20, 100, 1);
  const ha = calculateHeikinAshi(bars);
  assert.equal(ha.length, 20);
  for (const bar of ha) {
    assert.ok(bar.high >= Math.max(bar.open, bar.close));
    assert.ok(bar.low <= Math.min(bar.open, bar.close));
  }
});
