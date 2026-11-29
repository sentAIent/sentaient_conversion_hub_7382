import React, { useState, useEffect } from 'react';

// Apple App Store Guideline 5.1.2(i) Compliant Prior AI Disclosure & Consent
export function AIConsentModal() {
  const [hasConsented, setHasConsented] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      const consent = window.localStorage.getItem('snowboard_ai_consent');
      if (!consent) {
        setHasConsented(false);
      }
    }
  }, []);

  const handleAccept = () => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('snowboard_ai_consent', 'granted');
    }
    setHasConsented(true);
    if (window.setNotification) {
      window.setNotification("✅ AI Coach & Telemetry Features Enabled");
    }
  };

  const handleDecline = () => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('snowboard_ai_consent', 'declined');
    }
    setHasConsented(true);
    if (window.setNotification) {
      window.setNotification("ℹ️ AI Features Disabled. Using Local Rule-Based Coach.");
    }
  };

  if (hasConsented) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(10, 15, 30, 0.85)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100000,
      padding: '20px'
    }}>
      <div style={{
        background: '#0f172a',
        border: '1px solid #38bdf8',
        borderRadius: '16px',
        maxWidth: '480px',
        width: '100%',
        padding: '24px',
        color: '#f8fafc',
        boxShadow: '0 20px 40px rgba(0,0,0,0.8)'
      }}>
        <div style={{ fontSize: '18px', fontWeight: 900, color: '#38bdf8', marginBottom: '12px' }}>
          🤖 AI Alpine Coaching & Data Disclosure
        </div>
        <p style={{ fontSize: '13px', lineHeight: '1.6', color: '#cbd5e1', marginBottom: '14px' }}>
          Snowboarder's Paradise features an interactive AI Mountain Coach that analyzes your carve telemetry, jump velocity, and line choice to deliver customized coaching commentary.
        </p>
        <p style={{ fontSize: '12px', lineHeight: '1.5', color: '#94a3b8', marginBottom: '20px' }}>
          In compliance with <strong>Apple Guideline 5.1.2(i)</strong>, your ride telemetry is anonymized and never shared with advertisers. You may decline to disable remote AI coaching and use local rule-based physics coaching instead.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={handleDecline}
            style={{
              background: 'transparent',
              border: '1px solid #475569',
              color: '#94a3b8',
              padding: '10px 18px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Decline (Local Only)
          </button>
          <button
            onClick={handleAccept}
            style={{
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              border: 'none',
              color: '#ffffff',
              padding: '10px 22px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 900,
              cursor: 'pointer',
              boxShadow: '0 0 15px rgba(56, 189, 248, 0.4)'
            }}
          >
            Accept & Enable
          </button>
        </div>
      </div>
    </div>
  );
}
