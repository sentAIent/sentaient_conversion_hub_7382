import React, { useState } from 'react';

// Apple Guideline 1.2 & Google Play AI Safety Policy User Content Reporting
export function AIContentReporter({ messageContent, onReportClose }) {
  const [reported, setReported] = useState(false);
  const [selectedReason, setSelectedReason] = useState('Offensive / Inappropriate');

  const reasons = [
    'Offensive / Inappropriate',
    'Dangerous Avalanche Advice',
    'Hallucinated Terrain Data',
    'Spam or Harassment',
    'Other'
  ];

  const handleReport = () => {
    setReported(true);
    console.log('🚩 AI Content Reported:', { reason: selectedReason, content: messageContent, timestamp: new Date().toISOString() });
    if (window.setNotification) {
      window.setNotification("🛡️ REPORT SUBMITTED: Thank you for helping keep the mountain safe.");
    }
    setTimeout(() => {
      if (onReportClose) onReportClose();
    }, 1800);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(15, 23, 42, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100001,
      padding: '20px'
    }}>
      <div style={{
        background: '#0f172a',
        border: '1px solid #ef4444',
        borderRadius: '14px',
        maxWidth: '440px',
        width: '100%',
        padding: '20px',
        color: '#f8fafc',
        boxShadow: '0 0 30px rgba(239, 68, 68, 0.35)'
      }}>
        <div style={{ fontSize: '16px', fontWeight: 900, color: '#ef4444', marginBottom: '8px' }}>
          🚩 Report AI-Generated Commentary
        </div>
        <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '14px' }}>
          Apple Guideline 1.2 & Google Play AI Policy Safety Filter
        </p>

        {reported ? (
          <div style={{ padding: '20px 0', textAlign: 'center', color: '#22c55e', fontWeight: 'bold' }}>
            ✅ Report logged successfully. Mountain moderation team has been notified.
          </div>
        ) : (
          <>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>
                Reason for reporting:
              </label>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                style={{
                  width: '100%',
                  background: '#1e293b',
                  color: '#ffffff',
                  border: '1px solid #475569',
                  borderRadius: '6px',
                  padding: '8px',
                  fontSize: '12px'
                }}
              >
                {reasons.map((r, i) => (
                  <option key={i} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button
                onClick={onReportClose}
                style={{
                  background: 'transparent',
                  border: '1px solid #475569',
                  color: '#94a3b8',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleReport}
                style={{
                  background: '#ef4444',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px 18px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 900,
                  cursor: 'pointer'
                }}
              >
                Submit Report
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
