import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { GO_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';
import { mobileBridge } from '../services/mobileBridge';

const TradeTicketContext = createContext({
  openTicket: () => {},
  closeTicket: () => {},
});

export const useTradeTicket = () => useContext(TradeTicketContext);

export function TradeTicketProvider({ children }) {
  const { addToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [role, setRole] = useState('TRADER');
  const [jwtLocked, setJwtLocked] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? window.localStorage.getItem('sentaient_jwt') : null;
    if (!token || token.startsWith('e2e_')) return;
    fetch(`${GO_API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((claims) => {
        if (claims?.role) {
          setRole(claims.role);
          setJwtLocked(true);
        }
      })
      .catch(() => {});
  }, []);
  const [ticket, setTicket] = useState({
    symbol: 'AAPL',
    side: 'BUY',
    orderType: 'MARKET',
    quantity: 100,
    limitPrice: 0,
    sourceEngine: 'MANUAL_TERMINAL',
    venue: 'SMART_ORDER_ROUTER',
  });

  const openTicket = useCallback((initial = {}) => {
    setTicket((prev) => ({
      ...prev,
      symbol: initial.symbol || prev.symbol || 'AAPL',
      side: initial.side || 'BUY',
      orderType: initial.orderType || 'MARKET',
      quantity: initial.quantity || 100,
      limitPrice: initial.limitPrice || 0,
      sourceEngine: initial.sourceEngine || 'TERMINAL_STAGE',
      venue: initial.venue || 'SMART_ORDER_ROUTER',
    }));
    setIsOpen(true);
  }, []);

  const closeTicket = useCallback(() => setIsOpen(false), []);

  const handleDispatch = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const bio = await mobileBridge.verifyBiometrics(`Authorize ${ticket.side} ${ticket.quantity} ${ticket.symbol}`);
      if (!bio.success) {
        addToast('Biometric authorization cancelled', 'warning');
        setSubmitting(false);
        return;
      }

      const res = await fetch(`${GO_API_BASE}/api/trade/ticket`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': role,
        },
        body: JSON.stringify({
          symbol: ticket.symbol,
          side: ticket.side,
          order_type: ticket.orderType,
          quantity: Number(ticket.quantity),
          limit_price: Number(ticket.limitPrice) || 0,
          source_engine: ticket.sourceEngine,
          venue: ticket.venue,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        mobileBridge.triggerHaptic('ERROR');
        addToast(json.error || 'Order rejected by pre-trade risk gate', 'error');
      } else {
        mobileBridge.triggerHaptic('FILL');
        addToast(`Order routed (${json.event_id}): ${json.side} ${json.quantity} ${json.symbol}`, 'success');
        setIsOpen(false);
      }
    } catch (err) {
      addToast(`Execution error: ${err.message}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TradeTicketContext.Provider value={{ openTicket, closeTicket }}>
      {children}

      {isOpen && (
        <div
          onClick={closeTicket}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.7)',
            backdropFilter: 'blur(4px)',
            zIndex: 9990,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '400px',
              maxWidth: '100vw',
              height: '100%',
              background: '#0f172a',
              borderLeft: '1px solid #334155',
              padding: '24px',
              color: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              overflowY: 'auto',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '16px', fontWeight: '800', color: '#f8fafc' }}>🎫 Unified OMS Trade Ticket</div>
                <div style={{ fontSize: '11px', color: '#38bdf8' }}>Source: {ticket.sourceEngine}</div>
              </div>
              <button onClick={closeTicket} style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}>✕</button>
            </div>

            <form onSubmit={handleDispatch} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Symbol</label>
                  <input
                    value={ticket.symbol}
                    onChange={(e) => setTicket({ ...ticket, symbol: e.target.value.toUpperCase() })}
                    style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '6px', padding: '8px', color: '#f8fafc', fontWeight: '700', fontFamily: 'monospace' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Side</label>
                  <select
                    value={ticket.side}
                    onChange={(e) => setTicket({ ...ticket, side: e.target.value })}
                    style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '6px', padding: '8px', color: ticket.side === 'BUY' ? '#10b981' : '#ef4444', fontWeight: '700' }}
                  >
                    <option value="BUY">BUY</option>
                    <option value="SELL">SELL</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Order Type</label>
                  <select
                    value={ticket.orderType}
                    onChange={(e) => setTicket({ ...ticket, orderType: e.target.value })}
                    style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '6px', padding: '8px', color: '#f8fafc' }}
                  >
                    <option value="MARKET">MARKET</option>
                    <option value="LIMIT">LIMIT</option>
                    <option value="STOP_LIMIT">STOP_LIMIT</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={ticket.quantity}
                    onChange={(e) => setTicket({ ...ticket, quantity: e.target.value })}
                    style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '6px', padding: '8px', color: '#f8fafc', fontFamily: 'monospace' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Routing Venue (SOR)</label>
                  <select
                    value={ticket.venue}
                    onChange={(e) => setTicket({ ...ticket, venue: e.target.value })}
                    style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '6px', padding: '8px', color: '#38bdf8', fontSize: '12px' }}
                  >
                    <option value="SMART_ORDER_ROUTER">Smart Order Router</option>
                    <option value="ALPACA">Alpaca Securities</option>
                    <option value="IBKR">Interactive Brokers</option>
                    <option value="TRADOVATE">Tradovate Futures</option>
                    <option value="HYPERLIQUID">Hyperliquid DEX</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>RBAC Desk Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '6px', padding: '8px', color: role === 'ANALYST' ? '#f59e0b' : '#10b981', fontSize: '12px' }}
                  >
                    <option value="TRADER">TRADER (Exec)</option>
                    <option value="RISK_OFFICER">RISK_OFFICER</option>
                    <option value="ANALYST">ANALYST (Read-Only)</option>
                  </select>
                </div>
              </div>

              {ticket.orderType !== 'MARKET' && (
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Limit Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={ticket.limitPrice}
                    onChange={(e) => setTicket({ ...ticket, limitPrice: e.target.value })}
                    style={{ width: '100%', background: '#090d16', border: '1px solid #334155', borderRadius: '6px', padding: '8px', color: '#f8fafc', fontFamily: 'monospace' }}
                  />
                </div>
              )}

              {/* Pre-Trade Risk Gate Box */}
              <div style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', padding: '12px', fontSize: '11px', color: '#94a3b8' }}>
                <div style={{ fontWeight: '700', color: '#10b981', marginBottom: '6px' }}>🛡️ Pre-Trade Risk & WORM Compliance Gate</div>
                <div>• Drawdown Cutoff Check: Enforced (&lt; 2.50% max daily)</div>
                <div>• RBAC Verification: {role === 'ANALYST' ? 'Will block (Read-Only)' : 'Authorized'}</div>
                <div>• SEC Rule 611 / MiFID II Microsecond WORM Proof: Enabled</div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  background: ticket.side === 'BUY' ? '#059669' : '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '800',
                  cursor: submitting ? 'wait' : 'pointer',
                }}
              >
                {submitting ? 'Routing Order...' : `🚀 Dispatch ${ticket.side} ${ticket.quantity} ${ticket.symbol}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </TradeTicketContext.Provider>
  );
}
