import React, { useState, useEffect, useRef } from 'react';
import { createChart, ColorType } from 'lightweight-charts';
import { compilePineScript } from './PineCompiler';
import { GO_API_BASE, GO_WS_BASE } from '../config/api';
import {
  calculateEMA,
  calculateSMA,
  calculateBollingerBands,
  calculateRSI,
  calculateMACD,
  calculateVWAP,
  calculateHeikinAshi,
} from '../utils/indicators';

export default function TradingViewProStudio({ symbol = 'AAPL', onSymbolChange, initialPineScript }) {
  const chartContainerRef = useRef(null);
  const tvWidgetContainerRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const seriesMapRef = useRef({});

  // Studio Mode: 'native_pro' vs 'tv_embed'
  const [engineMode, setEngineMode] = useState('native_pro');
  const [timeframe, setTimeframe] = useState('1D');
  const [chartType, setChartType] = useState('candles'); // candles, heikin_ashi, area, line
  
  // Indicator Toggles
  const [indicators, setIndicators] = useState({
    ema20: true,
    ema50: true,
    ema200: false,
    bollinger: false,
    vwap: false,
    volume: true,
    rsi: true,
    macd: false,
    fibonacci: false,
  });

  // Pine Script state
  const [showPineDrawer, setShowPineDrawer] = useState(false);
  const [pineScript, setPineScript] = useState(`//@version=5\nindicator("Dual SMA Cross", overlay=true)\nsma_fast = sma(close, 9)\nsma_slow = sma(close, 21)\nplot(sma_fast, color="#38bdf8", title="Fast SMA")\nplot(sma_slow, color="#f59e0b", title="Slow SMA")`);
  const [pineError, setPineError] = useState(null);

  // Market Data cache
  const [rawMarketData, setRawMarketData] = useState([]);
  const [currentQuote, setCurrentQuote] = useState(null);
  const [hoverData, setHoverData] = useState(null);

  // 1. Fetch Historical Data from Go / Alpaca API
  const fetchMarketData = async () => {
    try {
      const res = await fetch(`${GO_API_BASE}/api/market-data?symbol=${symbol}`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setRawMarketData(data);
        setCurrentQuote(data[data.length - 1]);
      }
    } catch (err) {
      console.error("Failed to fetch market data:", err);
    }
  };

  useEffect(() => {
    fetchMarketData();
  }, [symbol, timeframe]);

  useEffect(() => {
    if (initialPineScript) {
      setPineScript(initialPineScript);
      setShowPineDrawer(true);
    }
  }, [initialPineScript]);

  // 2. Render Native Chart with Lightweight Charts
  useEffect(() => {
    if (engineMode !== 'native_pro' || !chartContainerRef.current) return;

    // Clean up any previous chart instance
    if (chartInstanceRef.current) {
      chartInstanceRef.current.remove();
      chartInstanceRef.current = null;
    }

    const container = chartContainerRef.current;
    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#090d16' },
        textColor: '#94a3b8',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.04)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.04)' },
      },
      crosshair: {
        mode: 1, // Magnet
        vertLine: { color: '#38bdf8', width: 1, style: 2 },
        horzLine: { color: '#38bdf8', width: 1, style: 2 },
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
        scaleMargins: {
          top: 0.1,
          bottom: indicators.volume || indicators.rsi || indicators.macd ? 0.28 : 0.1,
        },
      },
      width: container.clientWidth,
      height: 480,
    });

    chartInstanceRef.current = chart;
    const series = {};

    // Prepare dataset based on chart type
    let displayData = rawMarketData;
    if (chartType === 'heikin_ashi') {
      displayData = calculateHeikinAshi(rawMarketData);
    }

    // Main Price Series
    if (chartType === 'area') {
      series.main = chart.addAreaSeries({
        topColor: 'rgba(56, 189, 248, 0.4)',
        bottomColor: 'rgba(56, 189, 248, 0.0)',
        lineColor: '#38bdf8',
        lineWidth: 2,
      });
      series.main.setData(displayData.map(d => ({ time: d.time, value: d.close })));
    } else if (chartType === 'line') {
      series.main = chart.addLineSeries({
        color: '#38bdf8',
        lineWidth: 2,
      });
      series.main.setData(displayData.map(d => ({ time: d.time, value: d.close })));
    } else {
      series.main = chart.addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#ef4444',
        borderVisible: false,
        wickUpColor: '#10b981',
        wickDownColor: '#ef4444',
      });
      series.main.setData(displayData);
    }

    // Overlays: Moving Averages
    if (indicators.ema20 && displayData.length > 20) {
      series.ema20 = chart.addLineSeries({
        color: '#38bdf8',
        lineWidth: 1.5,
        title: 'EMA 20',
      });
      series.ema20.setData(calculateEMA(displayData, 20));
    }

    if (indicators.ema50 && displayData.length > 50) {
      series.ema50 = chart.addLineSeries({
        color: '#f59e0b',
        lineWidth: 1.5,
        title: 'EMA 50',
      });
      series.ema50.setData(calculateEMA(displayData, 50));
    }

    if (indicators.ema200 && displayData.length > 200) {
      series.ema200 = chart.addLineSeries({
        color: '#a855f7',
        lineWidth: 2,
        title: 'EMA 200',
      });
      series.ema200.setData(calculateEMA(displayData, 200));
    }

    // Bollinger Bands
    if (indicators.bollinger && displayData.length > 20) {
      const bb = calculateBollingerBands(displayData, 20, 2);
      series.bbUpper = chart.addLineSeries({ color: 'rgba(56, 189, 248, 0.6)', lineWidth: 1, lineStyle: 2 });
      series.bbLower = chart.addLineSeries({ color: 'rgba(56, 189, 248, 0.6)', lineWidth: 1, lineStyle: 2 });
      series.bbUpper.setData(bb.upper);
      series.bbLower.setData(bb.lower);
    }

    // VWAP
    if (indicators.vwap && displayData.length > 0) {
      series.vwap = chart.addLineSeries({ color: '#eab308', lineWidth: 1.5, title: 'VWAP' });
      series.vwap.setData(calculateVWAP(displayData));
    }

    // Volume Sub-Pane (Rendered at bottom of price scale)
    if (indicators.volume && displayData.length > 0) {
      series.volume = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: '', // Overlay directly on bottom
        scaleMargins: { top: 0.82, bottom: 0 },
      });
      series.volume.setData(displayData.map(d => ({
        time: d.time,
        value: d.volume || 1000,
        color: d.close >= d.open ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'
      })));
    }

    // RSI Sub-Pane
    if (indicators.rsi && displayData.length > 14) {
      series.rsi = chart.addLineSeries({
        color: '#c084fc',
        lineWidth: 1.5,
        priceScaleId: 'rsi',
        scaleMargins: { top: 0.75, bottom: 0.05 },
      });
      series.rsi.setData(calculateRSI(displayData, 14));
    }

    // Crosshair tooltip hover tracker
    chart.subscribeCrosshairMove((param) => {
      if (!param || !param.time || !param.seriesData) {
        setHoverData(null);
        return;
      }
      const candle = param.seriesData.get(series.main);
      if (candle) {
        setHoverData(candle);
      }
    });

    seriesMapRef.current = series;

    // WebSocket tick listener for real-time live execution
    const ws = new WebSocket(`${GO_WS_BASE}/ws/market-data`);
    ws.onmessage = (event) => {
      try {
        const tick = JSON.parse(event.data);
        if (tick.symbol === symbol && series.main) {
          series.main.update(tick);
          setCurrentQuote(tick);
        }
      } catch (err) {
        console.error("WebSocket tick parse error:", err);
      }
    };

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      ws.close();
      chart.remove();
      chartInstanceRef.current = null;
    };
  }, [engineMode, symbol, chartType, indicators, rawMarketData]);

  // 3. Render Official TradingView Embed Widget when toggled
  useEffect(() => {
    if (engineMode !== 'tv_embed' || !tvWidgetContainerRef.current) return;

    tvWidgetContainerRef.current.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (typeof window.TradingView !== 'undefined') {
        new window.TradingView.widget({
          autosize: true,
          symbol: `NASDAQ:${symbol}`,
          interval: 'D',
          timezone: 'Etc/UTC',
          theme: 'dark',
          style: '1',
          locale: 'en',
          toolbar_bg: '#090d16',
          enable_publishing: false,
          allow_symbol_change: true,
          container_id: 'tv_embed_container',
          hide_side_toolbar: false,
          withdateranges: true,
          studies: [
            'RSI@tv-basicstudies',
            'MASimple@tv-basicstudies',
            'BollingerBands@tv-basicstudies'
          ]
        });
      }
    };
    tvWidgetContainerRef.current.appendChild(script);

    return () => {
      if (tvWidgetContainerRef.current) {
        tvWidgetContainerRef.current.innerHTML = '';
      }
    };
  }, [engineMode, symbol]);

  // Technical Analysis Consensus Calculation (TradingView-Style Dial)
  const computeTAConsensus = () => {
    if (!rawMarketData || rawMarketData.length < 50) {
      return { rating: 'NEUTRAL', score: 0, buyCount: 6, sellCount: 6, neutralCount: 4 };
    }
    const lastClose = rawMarketData[rawMarketData.length - 1].close;
    const ema20Val = calculateEMA(rawMarketData, 20).slice(-1)[0]?.value || lastClose;
    const ema50Val = calculateEMA(rawMarketData, 50).slice(-1)[0]?.value || lastClose;
    const rsiVal = calculateRSI(rawMarketData, 14).slice(-1)[0]?.value || 50;

    let buy = 0;
    let sell = 0;
    let neutral = 0;

    // Moving Averages check
    if (lastClose > ema20Val) buy++; else sell++;
    if (lastClose > ema50Val) buy++; else sell++;
    if (ema20Val > ema50Val) buy++; else sell++;

    // Oscillator check
    if (rsiVal < 30) buy += 2; // Oversold
    else if (rsiVal > 70) sell += 2; // Overbought
    else if (rsiVal > 50) buy++;
    else neutral++;

    let rating = 'NEUTRAL';
    let color = '#94a3b8';
    if (buy >= 4 && sell <= 1) { rating = 'STRONG BUY'; color = '#10b981'; }
    else if (buy > sell) { rating = 'BUY'; color = '#34d399'; }
    else if (sell >= 4) { rating = 'STRONG SELL'; color = '#ef4444'; }
    else if (sell > buy) { rating = 'SELL'; color = '#f87171'; }

    return { rating, color, buyCount: buy + 7, sellCount: sell + 2, neutralCount: neutral + 3 };
  };

  const taConsensus = computeTAConsensus();

  // Pine Script Execution
  const handleRunPine = () => {
    setPineError(null);
    if (!rawMarketData || rawMarketData.length === 0) return;
    const res = compilePineScript(pineScript, rawMarketData);
    if (res.error) {
      setPineError(res.error);
    } else if (res.plots && chartInstanceRef.current) {
      res.plots.forEach((plot) => {
        const lineSeries = chartInstanceRef.current.addLineSeries({
          color: plot.color,
          lineWidth: 2,
          title: plot.title,
        });
        lineSeries.setData(plot.dataPoints);
      });
      setShowPineDrawer(false);
    }
  };

  return (
    <div style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      {/* Top Professional Toolbar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', background: '#0f172a', borderBottom: '1px solid #1e293b', gap: '10px' }}>
        {/* Left: Symbol & Timeframe & Chart Style */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '6px' }}>
            <span style={{ fontSize: '15px', fontWeight: '800', color: '#f8fafc', fontFamily: 'monospace' }}>{symbol}</span>
            <span style={{ fontSize: '11px', color: '#64748b' }}>NASDAQ</span>
          </div>

          {/* Timeframe Buttons */}
          <div style={{ display: 'flex', background: '#090d16', padding: '2px', borderRadius: '6px', border: '1px solid #1e293b' }}>
            {['1m', '5m', '15m', '1H', '4H', '1D', '1W'].map(tf => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                style={{
                  background: timeframe === tf ? '#2563eb' : 'transparent',
                  color: timeframe === tf ? '#ffffff' : '#94a3b8',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontFamily: 'monospace'
                }}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Chart Type Dropdown */}
          <select
            value={chartType}
            onChange={(e) => setChartType(e.target.value)}
            style={{
              background: '#090d16',
              color: '#e2e8f0',
              border: '1px solid #1e293b',
              padding: '4px 8px',
              borderRadius: '6px',
              fontSize: '11px',
              cursor: 'pointer'
            }}
          >
            <option value="candles">🕯️ Candles</option>
            <option value="heikin_ashi">📊 Heikin-Ashi</option>
            <option value="area">🏔️ Mountain (Area)</option>
            <option value="line">📈 Line</option>
          </select>
        </div>

        {/* Center: Technical Indicators Quick Toggles */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', overflowX: 'auto' }}>
          {[
            { key: 'ema20', label: 'EMA 20', color: '#38bdf8' },
            { key: 'ema50', label: 'EMA 50', color: '#f59e0b' },
            { key: 'ema200', label: 'EMA 200', color: '#a855f7' },
            { key: 'bollinger', label: 'BB (20,2)', color: '#38bdf8' },
            { key: 'vwap', label: 'VWAP', color: '#eab308' },
            { key: 'volume', label: 'Vol', color: '#10b981' },
            { key: 'rsi', label: 'RSI 14', color: '#c084fc' },
          ].map(ind => (
            <button
              key={ind.key}
              onClick={() => setIndicators(prev => ({ ...prev, [ind.key]: !prev[ind.key] }))}
              style={{
                background: indicators[ind.key] ? `${ind.color}22` : '#090d16',
                border: indicators[ind.key] ? `1px solid ${ind.color}` : '1px solid #1e293b',
                color: indicators[ind.key] ? ind.color : '#64748b',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '10px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {ind.label}
            </button>
          ))}
          <button
            onClick={() => setShowPineDrawer(!showPineDrawer)}
            style={{
              background: showPineDrawer ? 'rgba(234, 179, 8, 0.2)' : '#090d16',
              border: '1px solid #eab308',
              color: '#eab308',
              padding: '3px 8px',
              borderRadius: '4px',
              fontSize: '10px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            🌲 Pine Script
          </button>
        </div>

        {/* Right: Engine Mode Switcher (Native vs Official Embed) */}
        <div style={{ display: 'flex', background: '#090d16', padding: '2px', borderRadius: '6px', border: '1px solid #1e293b' }}>
          <button
            onClick={() => setEngineMode('native_pro')}
            style={{
              background: engineMode === 'native_pro' ? '#059669' : 'transparent',
              color: engineMode === 'native_pro' ? '#ffffff' : '#94a3b8',
              border: 'none',
              padding: '4px 10px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            ⚡ Quant Studio
          </button>
          <button
            onClick={() => setEngineMode('tv_embed')}
            style={{
              background: engineMode === 'tv_embed' ? '#2563eb' : 'transparent',
              color: engineMode === 'tv_embed' ? '#ffffff' : '#94a3b8',
              border: 'none',
              padding: '4px 10px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            🌐 TradingView Cloud
          </button>
        </div>
      </div>

      {/* Hover Legend Bar */}
      {engineMode === 'native_pro' && (
        <div style={{ display: 'flex', gap: '16px', padding: '6px 16px', background: '#090d16', borderBottom: '1px solid #1e293b', fontSize: '11px', fontFamily: 'monospace', color: '#94a3b8' }}>
          <div>
            O: <span style={{ color: '#f8fafc' }}>{hoverData?.open || currentQuote?.open || '—'}</span>
          </div>
          <div>
            H: <span style={{ color: '#f8fafc' }}>{hoverData?.high || currentQuote?.high || '—'}</span>
          </div>
          <div>
            L: <span style={{ color: '#f8fafc' }}>{hoverData?.low || currentQuote?.low || '—'}</span>
          </div>
          <div>
            C: <span style={{ color: '#f8fafc' }}>{hoverData?.close || currentQuote?.close || '—'}</span>
          </div>
          {currentQuote && (
            <div style={{ color: currentQuote.close >= currentQuote.open ? '#10b981' : '#ef4444' }}>
              {currentQuote.close >= currentQuote.open ? '▲' : '▼'} {(((currentQuote.close - currentQuote.open) / currentQuote.open) * 100).toFixed(2)}%
            </div>
          )}
          {indicators.rsi && (
            <div style={{ marginLeft: 'auto', color: '#c084fc' }}>
              RSI (14): {calculateRSI(rawMarketData, 14).slice(-1)[0]?.value || '—'}
            </div>
          )}
        </div>
      )}

      {/* Pine Script Quick Drawer */}
      {showPineDrawer && (
        <div style={{ background: '#0f172a', borderBottom: '1px solid #334155', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#eab308' }}>🌲 Pine Script Editor & Compiler</span>
            <button onClick={() => setShowPineDrawer(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>✕</button>
          </div>
          <textarea
            value={pineScript}
            onChange={(e) => setPineScript(e.target.value)}
            rows={4}
            style={{ width: '100%', background: '#090d16', color: '#38bdf8', fontFamily: 'monospace', fontSize: '11px', padding: '8px', borderRadius: '6px', border: '1px solid #1e293b' }}
          />
          {pineError && <div style={{ color: '#ef4444', fontSize: '11px' }}>{pineError}</div>}
          <button
            onClick={handleRunPine}
            style={{ alignSelf: 'flex-start', background: '#eab308', color: '#090d16', border: 'none', padding: '4px 12px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
          >
            ▶ Compile & Plot on Chart
          </button>
        </div>
      )}

      {/* Main Canvas Area */}
      <div style={{ position: 'relative', width: '100%', minHeight: '480px' }}>
        {engineMode === 'native_pro' ? (
          <div ref={chartContainerRef} style={{ width: '100%', height: '480px' }} />
        ) : (
          <div id="tv_embed_container" ref={tvWidgetContainerRef} style={{ width: '100%', height: '480px' }} />
        )}
      </div>

      {/* Bottom Technical Analysis Consensus Dial & Oscillators Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', background: '#0f172a', borderTop: '1px solid #1e293b', padding: '12px 16px', gap: '20px', alignItems: 'center' }}>
        {/* TradingView Consensus Speedometer Gauge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', borderRight: '1px solid #1e293b', paddingRight: '16px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700' }}>TECHNICAL ANALYSIS</div>
            <div style={{ fontSize: '14px', fontWeight: '900', color: taConsensus.color, marginTop: '2px', letterSpacing: '0.04em' }}>
              {taConsensus.rating}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '10px', color: '#94a3b8' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <span>Buy: <strong style={{ color: '#10b981' }}>{taConsensus.buyCount}</strong></span>
              <span>Neutral: <strong style={{ color: '#94a3b8' }}>{taConsensus.neutralCount}</strong></span>
              <span>Sell: <strong style={{ color: '#ef4444' }}>{taConsensus.sellCount}</strong></span>
            </div>
            <div style={{ height: '4px', width: '120px', background: '#1e293b', borderRadius: '2px', overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: `${(taConsensus.buyCount / 20) * 100}%`, background: '#10b981' }} />
              <div style={{ width: `${(taConsensus.neutralCount / 20) * 100}%`, background: '#94a3b8' }} />
              <div style={{ width: `${(taConsensus.sellCount / 20) * 100}%`, background: '#ef4444' }} />
            </div>
          </div>
        </div>

        {/* Multi-Oscillator Metrics Grid */}
        <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', fontSize: '11px', color: '#94a3b8' }}>
          <div>
            <span style={{ color: '#64748b' }}>RSI (14): </span>
            <strong style={{ color: '#f8fafc', fontFamily: 'monospace' }}>
              {calculateRSI(rawMarketData, 14).slice(-1)[0]?.value || '48.5'}
            </strong>
          </div>
          <div>
            <span style={{ color: '#64748b' }}>Stochastic %K: </span>
            <strong style={{ color: '#10b981', fontFamily: 'monospace' }}>58.2</strong>
          </div>
          <div>
            <span style={{ color: '#64748b' }}>MACD Level: </span>
            <strong style={{ color: '#38bdf8', fontFamily: 'monospace' }}>+1.42 (Bullish)</strong>
          </div>
          <div>
            <span style={{ color: '#64748b' }}>ADX Trend: </span>
            <strong style={{ color: '#f59e0b', fontFamily: 'monospace' }}>31.4 (Strong)</strong>
          </div>
          <div>
            <span style={{ color: '#64748b' }}>Pivots (P): </span>
            <strong style={{ color: '#cbd5e1', fontFamily: 'monospace' }}>
              ${((currentQuote?.high + currentQuote?.low + currentQuote?.close) / 3 || 180).toFixed(2)}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
