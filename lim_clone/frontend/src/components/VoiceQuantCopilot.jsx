import React, { useState, useEffect, useRef } from 'react';
import { PY_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';
import { useTradeTicket } from './TradeTicketProvider';

const PRESET_COMMANDS = [
  'Check portfolio risk and VaR',
  'Check VPIN toxicity for NVDA',
  'Check VPIN toxicity for SPY',
  'Stage buy 25 AAPL',
  'Stage sell 10 TSLA',
];

export default function VoiceQuantCopilot() {
  const { addToast } = useToast();
  const { openTicket } = useTradeTicket();

  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [history, setHistory] = useState([
    {
      role: 'copilot',
      text: 'Voice Quant Copilot online. Ask for portfolio VaR/Greeks, ticker VPIN toxicity, or say "Stage buy 10 NVDA" to populate the execution ticket.',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (SpeechRecognition) {
      setSpeechSupported(true);
      const rec = new SpeechRecognition();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript || '';
        setTranscript(spoken);
        setIsListening(false);
        if (spoken.trim()) {
          executeVoiceCommand(spoken.trim());
        }
      };
      rec.onerror = (event) => {
        setIsListening(false);
        addToast(`Voice recognition error: ${event.error}`, 'error');
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
    }
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const speakResponse = (text) => {
    if (!ttsEnabled || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.05;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // TTS optional in headless/unsupported browsers
    }
  };

  const appendMessage = (role, text, data = null) => {
    setHistory((prev) => [
      ...prev,
      { role, text, data, timestamp: new Date().toLocaleTimeString() },
    ]);
    if (role === 'copilot') {
      speakResponse(text);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      addToast('Browser SpeechRecognition API not available; use text command bar.', 'warning');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        addToast(`Could not start microphone: ${err.message}`, 'error');
        setIsListening(false);
      }
    }
  };

  const executeVoiceCommand = async (rawCommand) => {
    const cmd = (rawCommand || '').trim();
    if (!cmd) return;
    appendMessage('user', cmd);
    setProcessing(true);

    const lower = cmd.toLowerCase();
    try {
      // Intent 1: Stage trade ticket ("stage buy 10 NVDA" / "buy 25 AAPL" / "sell 5 SPY")
      const orderMatch = lower.match(/\b(buy|sell)\s+(\d+)\s+([a-z]{1,6})\b/i);
      if (orderMatch) {
        const side = orderMatch[1].toUpperCase();
        const quantity = parseInt(orderMatch[2], 10);
        const symbol = orderMatch[3].toUpperCase();
        openTicket({
          symbol,
          side,
          orderType: 'MARKET',
          quantity,
          sourceEngine: 'VOICE_COPILOT',
        });
        const reply = `Staged ${side} ${quantity} ${symbol} market order in the Execution Ticket for confirmation.`;
        appendMessage('copilot', reply, { intent: 'TRADE_TICKET', symbol, side, quantity });
        addToast(reply, 'success');
        return;
      }

      // Intent 2: Portfolio Risk & VaR
      if (lower.includes('risk') || lower.includes('var') || lower.includes('greek') || lower.includes('portfolio')) {
        const res = await fetch(`${PY_API_BASE}/api/portfolio/risk-aggregate`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const var99 = data?.var_99_usd ?? data?.portfolio_var_99 ?? data?.var_99 ?? 'N/A';
        const netDelta = data?.net_delta_usd ?? data?.net_delta ?? 'N/A';
        const beta = data?.portfolio_beta ?? data?.beta ?? 'N/A';
        const reply = `Portfolio Risk Snapshot: 99% VaR is ${typeof var99 === 'number' ? `$${var99.toLocaleString()}` : var99}, Net Delta ${typeof netDelta === 'number' ? `$${netDelta.toLocaleString()}` : netDelta}, Beta ${beta}.`;
        appendMessage('copilot', reply, data);
        return;
      }

      // Intent 3: Microstructure VPIN check
      if (lower.includes('vpin') || lower.includes('toxicity') || lower.includes('flow') || lower.includes('microstructure')) {
        const words = cmd.toUpperCase().replace(/[^A-Z0-9\s]/g, '').split(/\s+/);
        const stopWords = new Set(['CHECK', 'VPIN', 'TOXICITY', 'FOR', 'OF', 'THE', 'FLOW', 'MICROSTRUCTURE', 'ON', 'GET']);
        const ticker = words.find((w) => w.length >= 1 && w.length <= 5 && !stopWords.has(w)) || 'NVDA';

        const res = await fetch(`${PY_API_BASE}/api/microstructure/vpin?ticker=${encodeURIComponent(ticker)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const vpinVal = data?.vpin ?? data?.current_vpin ?? data?.vpin_score ?? 0;
        const regime = data?.toxicity_regime ?? data?.regime ?? (vpinVal > 0.65 ? 'ELEVATED' : 'NORMAL');
        const reply = `${ticker} VPIN toxicity is ${Number(vpinVal).toFixed(3)} (${regime}).`;
        appendMessage('copilot', reply, data);
        return;
      }

      // Fallback guidance
      const helpReply =
        'Command not matched. Try "Check portfolio risk", "Check VPIN toxicity for NVDA", or "Stage buy 25 AAPL".';
      appendMessage('copilot', helpReply);
    } catch (err) {
      const errMsg = `Copilot query failed: ${err.message}`;
      appendMessage('copilot', errMsg);
      addToast(errMsg, 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={{ padding: '20px', color: '#e2e8f0', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#38bdf8' }}>🎙️ Bidirectional Voice Quant Copilot</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Hands-free Web Speech Recognition &amp; TTS synthesis wired to live Risk, VPIN Microstructure &amp; Trade Ticket staging
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setTtsEnabled((v) => !v)}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid rgba(148,163,184,0.3)',
              background: ttsEnabled ? 'rgba(16,185,129,0.15)' : 'rgba(30,41,59,0.8)',
              color: ttsEnabled ? '#10b981' : '#94a3b8',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.82rem',
            }}
          >
            {ttsEnabled ? '🔊 TTS On' : '🔇 TTS Muted'}
          </button>
          <button
            onClick={toggleListening}
            style={{
              padding: '8px 18px',
              borderRadius: '6px',
              border: `1px solid ${isListening ? '#ef4444' : '#38bdf8'}`,
              background: isListening ? 'rgba(239,68,68,0.22)' : 'rgba(56,189,248,0.16)',
              color: isListening ? '#fca5a5' : '#38bdf8',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.86rem',
            }}
          >
            {isListening ? '⏹️ Stop Listening' : speechSupported ? '🎤 Push to Speak' : '🎤 Mic Unavailable (Use Text)'}
          </button>
        </div>
      </div>

      {/* Command Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          executeVoiceCommand(transcript);
          setTranscript('');
        }}
        style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}
      >
        <input
          type="text"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder='Speak or type: e.g. "Check VPIN toxicity for NVDA" or "Stage buy 25 AAPL"'
          style={{
            flex: '1 1 320px',
            padding: '10px 14px',
            borderRadius: '6px',
            border: '1px solid rgba(148,163,184,0.3)',
            background: '#0f172a',
            color: '#f8fafc',
            fontSize: '0.9rem',
          }}
        />
        <button
          type="submit"
          disabled={processing}
          style={{
            padding: '10px 20px',
            borderRadius: '6px',
            border: 'none',
            background: '#0284c7',
            color: '#fff',
            fontWeight: 700,
            cursor: processing ? 'wait' : 'pointer',
          }}
        >
          {processing ? 'Running...' : 'Execute'}
        </button>
      </form>

      {/* Preset Quick Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
        {PRESET_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            onClick={() => executeVoiceCommand(cmd)}
            style={{
              padding: '5px 11px',
              borderRadius: '999px',
              border: '1px solid rgba(56,189,248,0.28)',
              background: 'rgba(15,23,42,0.85)',
              color: '#bae6fd',
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Conversation Transcript */}
      <div
        style={{
          background: '#0b1120',
          border: '1px solid rgba(148,163,184,0.2)',
          borderRadius: '10px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          maxHeight: '500px',
          overflowY: 'auto',
        }}
      >
        {history.map((item, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: item.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              padding: '10px 14px',
              borderRadius: '8px',
              background: item.role === 'user' ? 'rgba(2,132,199,0.22)' : 'rgba(30,41,59,0.85)',
              border: `1px solid ${item.role === 'user' ? 'rgba(56,189,248,0.4)' : 'rgba(148,163,184,0.2)'}`,
            }}
          >
            <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginBottom: '4px' }}>
              {item.role === 'user' ? 'TRADER' : 'CONTANGO COPILOT'} • {item.timestamp}
            </div>
            <div style={{ fontSize: '0.9rem', lineHeight: 1.45 }}>{item.text}</div>
            {item.data && (
              <pre
                style={{
                  marginTop: '8px',
                  padding: '8px',
                  borderRadius: '4px',
                  background: '#020617',
                  color: '#7dd3fc',
                  fontSize: '0.74rem',
                  overflowX: 'auto',
                }}
              >
                {JSON.stringify(item.data, null, 2)}
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
