import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

if (typeof window !== 'undefined') {
  window.mountainCredits = 4250;
  window.resortPassTier = 'Epic Global Alpine Pass';
  window.earnCredits = (amount, reason) => {
    window.mountainCredits = (window.mountainCredits || 0) + amount;
    soundEngine.playCashRegister();
    if (window.setNotification) {
      window.setNotification(`💵 +$${amount} CREDITS: ${reason} (Balance: $${window.mountainCredits})`);
    }
  };
}

export function ResortEconomyPass() {
  return null; // Logic in HUD & global state
}

export function ResortEconomyHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [credits, setCredits] = useState(4250);
  const [passTier, setPassTier] = useState('Epic Global Alpine Pass');

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'p' || e.key === 'P') {
        setIsOpen(prev => {
          const next = !prev;
          if (next) soundEngine.playRFIDBeep();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const buyGear = (name, cost) => {
    if (credits >= cost) {
      const nextBal = credits - cost;
      setCredits(nextBal);
      if (typeof window !== 'undefined') window.mountainCredits = nextBal;
      soundEngine.playCashRegister();
      if (window.setNotification) {
        window.setNotification(`🛒 PURCHASED: ${name} (-$${cost})`);
      }
    } else {
      if (window.setNotification) {
        window.setNotification("⚠️ INSUFFICIENT FUNDS: Complete SAR rescues or win competitions");
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      zIndex: 999999,
      background: 'rgba(15, 23, 42, 0.96)',
      border: '2px solid #38bdf8',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '460px',
      boxShadow: '0 0 40px rgba(56, 189, 248, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#38bdf8', letterSpacing: '1px' }}>
          💳 CONTINENTAL RESORT PASS & OUTFITTER [P]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      {/* RFID Season Pass Card */}
      <div style={{
        marginTop: '12px',
        background: 'linear-gradient(135deg, #0284c7, #0369a1)',
        borderRadius: '10px',
        padding: '14px 18px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 0 20px rgba(56, 189, 248, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '11px', color: '#bae6fd' }}>RFID ALL-CONTINENT ACCESS</div>
          <div style={{ fontSize: '14px', fontWeight: 900, color: '#fff' }}>{passTier}</div>
          <div style={{ fontSize: '10px', color: '#e0f2fe', marginTop: '2px' }}>STATUS: UNLIMITED ALL LIFTS & HELI ACCESS</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', color: '#bae6fd' }}>BALANCE</div>
          <div style={{ fontSize: '18px', fontWeight: 900, color: '#fef08a' }}>${credits}</div>
        </div>
      </div>

      {/* Base Alpine Outfitter Store */}
      <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#94a3b8' }}>ALPINE OUTFITTER PRO SHOP</div>

        {[
          { name: 'Fluoro Race Wax Bar (+25% Glide Speed)', cost: 350 },
          { name: 'Mohair Splitboard Climbing Skins', cost: 750 },
          { name: 'Mammut Barryvox S Carbon Search Probe', cost: 1200 },
          { name: 'Exotic Paulownia Board Shaping Blank', cost: 2400 },
        ].map((item, idx) => (
          <div key={idx} style={{
            background: '#1e293b',
            borderRadius: '8px',
            padding: '8px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px'
          }}>
            <div>
              <div style={{ color: '#f8fafc', fontWeight: 700 }}>{item.name}</div>
              <div style={{ color: '#f59e0b' }}>${item.cost} Credits</div>
            </div>
            <button
              onClick={() => buyGear(item.name, item.cost)}
              style={{
                background: credits >= item.cost ? '#0284c7' : '#475569',
                border: 'none',
                color: '#fff',
                padding: '5px 12px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 800,
                cursor: credits >= item.cost ? 'pointer' : 'default'
              }}
            >
              PURCHASE
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
