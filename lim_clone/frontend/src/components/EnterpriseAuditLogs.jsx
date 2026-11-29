import React, { useState, useEffect } from 'react';
import { GO_API_BASE } from '../config/api';

export default function EnterpriseAuditLogs() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch(`${GO_API_BASE}/api/audit/worm-logs`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch WORM audit logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
    const interval = setInterval(fetchAuditLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const events = data?.events || [];

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(events, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `WORM_AUDIT_LOG_${new Date().toISOString().slice(0,10)}.json`);
    dlAnchorElem.click();
  };

  return (
    <div style={{ padding: '24px', color: '#e2e8f0', background: '#0a0d14', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🛡️</span>
            <h1 style={{ fontSize: '22px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
              WORM Regulatory Trade Audit & Microsecond Clock Trail
            </h1>
            <span style={{ padding: '4px 10px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', fontSize: '11px', fontWeight: '600', letterSpacing: '0.05em', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              SEC RULE 611 / MIFID II RTS 25
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0 0 0' }}>
            Write-Once-Read-Many tamper-evident immutable order and execution ledger with microsecond-precision timestamps.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={handleExportJSON}
            style={{
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            📥 Export Regulatory WORM JSON
          </button>
        </div>
      </div>

      {/* Audit Log Table */}
      <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#f8fafc', margin: 0 }}>
            📜 Immutable Microsecond Execution Ledger ({events.length} Records)
          </h2>
          <span style={{ fontSize: '11px', color: '#64748b' }}>Clock Sync: PTP IEEE 1588 Microsecond Standard</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#1e293b', color: '#94a3b8' }}>
                <th style={{ padding: '10px' }}>Event ID</th>
                <th style={{ padding: '10px' }}>UTC Timestamp (µs)</th>
                <th style={{ padding: '10px' }}>Broker Venue</th>
                <th style={{ padding: '10px' }}>Symbol</th>
                <th style={{ padding: '10px' }}>Side</th>
                <th style={{ padding: '10px' }}>Quantity</th>
                <th style={{ padding: '10px' }}>Execution Price</th>
                <th style={{ padding: '10px' }}>Routing Venue</th>
                <th style={{ padding: '10px' }}>Compliance Proof</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: '10px', color: '#38bdf8', fontFamily: 'monospace', fontWeight: '700' }}>
                    {ev.event_id}
                  </td>
                  <td style={{ padding: '10px', color: '#cbd5e1', fontFamily: 'monospace', fontSize: '11px' }}>
                    {ev.time_formatted?.substring(11, 26)}
                  </td>
                  <td style={{ padding: '10px', color: '#f8fafc', fontWeight: '600' }}>
                    {ev.broker}
                  </td>
                  <td style={{ padding: '10px', fontWeight: '700', color: '#f8fafc', fontFamily: 'monospace' }}>
                    {ev.symbol}
                  </td>
                  <td style={{ padding: '10px', fontWeight: '700', color: ev.side.includes('BUY') ? '#10b981' : '#ef4444' }}>
                    {ev.side}
                  </td>
                  <td style={{ padding: '10px', fontFamily: 'monospace', color: '#f8fafc' }}>
                    {ev.quantity}
                  </td>
                  <td style={{ padding: '10px', fontFamily: 'monospace', color: '#10b981', fontWeight: '700' }}>
                    ${ev.price}
                  </td>
                  <td style={{ padding: '10px', color: '#94a3b8', fontSize: '11px' }}>
                    {ev.execution_venue}
                  </td>
                  <td style={{ padding: '10px' }}>
                    <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', fontWeight: '700', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                      ✓ {ev.compliance_tag}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
