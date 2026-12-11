import React, { useState, useEffect } from 'react';
import { GO_API_BASE } from '../config/api';
import { useToast } from './ToastProvider';

export default function AutonomousExecutionHub() {
  const { addToast } = useToast();
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alertBanner, setAlertBanner] = useState(null);
  const [confirmKill, setConfirmKill] = useState(false);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${GO_API_BASE}/api/autonomous/status`);
      const json = await res.json();
      setState(json);
    } catch (err) {
      console.error("Failed to fetch autonomous status:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 4000);
    return () => clearInterval(interval);
  }, []);

  const sendHeartbeat = async () => {
    try {
      await fetch(`${GO_API_BASE}/api/autonomous/heartbeat`, { method: 'POST' });
      setAlertBanner("Heartbeat acknowledged: client-to-engine connection verified (<15s timeout renewed)");
      setTimeout(() => setAlertBanner(null), 4000);
      fetchStatus();
    } catch (err) {
      console.error("Heartbeat error:", err);
    }
  };

  const toggleDeadMan = async () => {
    try {
      await fetch(`${GO_API_BASE}/api/autonomous/toggle-deadman`, { method: 'POST' });
      fetchStatus();
    } catch (err) {
      console.error("Toggle deadman error:", err);
    }
  };

  const triggerKillSwitch = async () => {
    if (!confirmKill) {
      setConfirmKill(true);
      addToast('Click CONFIRM KILL-SWITCH within 5s to disarm autonomous trading', 'warning');
      setTimeout(() => setConfirmKill(false), 5000);
      return;
    }
    setConfirmKill(false);
    try {
      const res = await fetch(`${GO_API_BASE}/api/autonomous/kill-switch`, { method: 'POST' });
      const json = await res.json();
      setAlertBanner(`CIRCUIT BREAKER TRIGGERED: ${json.message}`);
      addToast(json.message, 'error');
      fetchStatus();
    } catch (err) {
      console.error("Kill switch error:", err);
    }
  };

  const reArmDesk = async () => {
    try {
      const res = await fetch(`${GO_API_BASE}/api/autonomous/arm`, {
        method: 'POST',
        headers: { 'X-User-Role': 'TRADER' },
      });
      const json = await res.json();
      addToast(json.message || 'Autonomous Execution Desk ARMED', 'success');
      fetchStatus();
    } catch (err) {
      addToast(`Re-arm failed: ${err.message}`, 'error');
    }
  };

  const triggerReconcileNow = async () => {
    try {
      const res = await fetch(`${GO_API_BASE}/api/autonomous/reconcile-now`, { method: 'POST' });
      const json = await res.json();
      addToast(`Reconciled with brokers (Run #${json.reconciliation_runs})`, 'success');
      fetchStatus();
    } catch (err) {
      console.error("Reconcile error:", err);
    }
  };

  const isActive = state?.is_autonomous_active;
  const isDeadMan = state?.dead_man_switch_enabled;
  const brokers = state?.brokers || [];

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🤖</span>
            <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              Autonomous Execution Engine & Failsafe Supervisor
            </h1>
            <span style={{ padding: '4px 10px', borderRadius: '12px', background: isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', color: isActive ? '#10b981' : '#ef4444', fontSize: '11px', fontWeight: '600', letterSpacing: '0.05em', border: `1px solid ${isActive ? '#10b981' : '#ef4444'}44` }}>
              {isActive ? '● AUTONOMOUS ENGINE ARMED' : '■ SYSTEM HALTED'}
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Asynchronous durable state machine, 5s broker reconciliation daemon, multi-broker smart order routing, and hardware kill-switches.
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={sendHeartbeat}
            style={{
              background: '#0f172a',
              color: '#38bdf8',
              border: '1px solid #334155',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            💓 Send Heartbeat Ping
          </button>
          <button
            onClick={toggleDeadMan}
            style={{
              background: isDeadMan ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
              color: isDeadMan ? '#10b981' : '#ef4444',
              border: `1px solid ${isDeadMan ? '#10b981' : '#ef4444'}`,
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            🛡️ Dead-Man Switch: {isDeadMan ? 'ENABLED (15s)' : 'DISABLED'}
          </button>
          <button
            onClick={triggerReconcileNow}
            style={{
              background: '#0f172a',
              color: '#10b981',
              border: '1px solid #334155',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            🔄 Reconcile Now
          </button>
          <button
            onClick={reArmDesk}
            style={{
              background: isActive ? '#064e3b' : '#059669',
              color: '#ffffff',
              border: '1px solid #10b981',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            ⚡ Re-Arm Desk
          </button>
          <button
            onClick={triggerKillSwitch}
            style={{
              background: confirmKill ? '#991b1b' : '#dc2626',
              color: '#ffffff',
              border: confirmKill ? '2px solid #fbbf24' : 'none',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)'
            }}
          >
            {confirmKill ? '⚠️ CONFIRM KILL-SWITCH' : '🛑 EMERGENCY KILL-SWITCH'}
          </button>
        </div>
      </div>

      {alertBanner && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#f87171', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', fontSize: '13px', fontWeight: '600' }}>
          ⚠️ {alertBanner}
        </div>
      )}

      {/* Engine Status Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>DAILY DRAWDOWN SHIELD</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: state?.current_daily_drawdown_pct < 1.5 ? '#10b981' : '#f59e0b', marginTop: '4px', fontFamily: 'monospace' }}>
            {state?.current_daily_drawdown_pct}% / {state?.max_daily_drawdown_cutoff_pct}%
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Auto-locks desk if drawdown &gt; {state?.max_daily_drawdown_cutoff_pct}%</div>
        </div>

        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>5-SECOND RECONCILIATION DAEMON</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#38bdf8', marginTop: '4px', fontFamily: 'monospace' }}>
            SYNC ACTIVE
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Last: {state?.last_reconciliation_time?.substring(11, 19)} UTC</div>
        </div>

        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>WORKING ALGO ORDERS</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#f8fafc', marginTop: '4px', fontFamily: 'monospace' }}>
            {state?.active_orders_count || 0} Child Orders
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Active in market book</div>
        </div>

        <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>DESK STATUS</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: isActive ? '#10b981' : '#ef4444', marginTop: '4px' }}>
            {isActive ? 'NOMINAL' : 'DISARMED'}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Fail-safe armed</div>
        </div>
      </div>

      {/* Multi-Broker Smart Order Router (SOR) Gateway */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: '0 0 16px 0' }}>
          🌐 Multi-Broker Gateway & Liquidity Venue Routing Matrix
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          {brokers.map((b) => (
            <div key={b.broker_id} style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', padding: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '800', color: '#f8fafc' }}>{b.name}</span>
                <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: b.status === 'CONNECTED' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.2)', color: b.status === 'CONNECTED' ? '#10b981' : '#38bdf8', fontWeight: '700' }}>
                  {b.status}
                </span>
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px' }}>
                {b.asset_classes}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748b', borderTop: '1px solid #1e293b', paddingTop: '6px' }}>
                <span>Latency: <strong style={{ color: '#10b981' }}>{b.ping_latency_ms} ms</strong></span>
                <span>{b.protocol}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
