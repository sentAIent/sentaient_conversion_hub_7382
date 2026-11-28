import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

export function SARIncidentDispatcher() {
  return null; // Logic in HUD & dispatch events
}

export function SARDispatcherHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [incidents, setIncidents] = useState([
    { id: 'inc_1', title: 'Avalanche Slab Burial on North Face', type: 'BEACON_PROBE', reward: 3500, solved: false, loc: '[-45, 620]' },
    { id: 'inc_2', title: 'Stranded Alpinist on East Ice Wall', type: 'HELI_HOIST', reward: 4200, solved: false, loc: '[-65, 780]' },
    { id: 'inc_3', title: 'Overturned Snowmobile in Creek Bed', type: 'SLED_WINCH', reward: 2800, solved: false, loc: '[-40, 520]' },
  ]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'r' || e.key === 'R') {
        // Toggle Dispatcher
        setIsOpen(prev => {
          const next = !prev;
          if (next) soundEngine.playRadioSquelch();
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const dispatchMission = (inc) => {
    soundEngine.playRadioSquelch();
    soundEngine.playEmergencySiren();
    if (window.setNotification) {
      window.setNotification(`🚨 DISPATCH COPIED: Responding to ${inc.title} at ${inc.loc}`);
    }
  };

  const resolveMission = (inc) => {
    soundEngine.playCashRegister();
    setIncidents(prev => prev.map(item => item.id === inc.id ? { ...item, solved: true } : item));
    if (typeof window !== 'undefined' && window.earnCredits) {
      window.earnCredits(inc.reward, `SAR Rescue: ${inc.title}`);
    }
    if (window.setNotification) {
      window.setNotification(`✅ SAR RESCUE COMPLETE: Patient safely evacuated! (+$${inc.reward} Credits)`);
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
      border: '2px solid #ef4444',
      borderRadius: '16px',
      padding: '24px 32px',
      color: '#f8fafc',
      fontFamily: 'monospace',
      width: '460px',
      boxShadow: '0 0 40px rgba(239, 68, 68, 0.45)',
      pointerEvents: 'auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '15px', fontWeight: 900, color: '#ef4444', letterSpacing: '1px' }}>
          🚨 ALPINE SAR 911 EMERGENCY DISPATCH [R]
        </div>
        <button
          onClick={() => setIsOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer' }}
        >
          ✕
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px' }}>
        Active VHF Mountain Distress Signals. Respond with SAR tools for cash compensation.
      </div>

      <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {incidents.map((inc) => (
          <div key={inc.id} style={{
            background: '#1e293b',
            borderRadius: '10px',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            borderLeft: `4px solid ${inc.solved ? '#22c55e' : '#ef4444'}`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: '12px', color: '#f8fafc' }}>{inc.title}</div>
              <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 800 }}>+${inc.reward}</div>
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8' }}>
              Target: {inc.loc} • Req: <span style={{ color: '#38bdf8' }}>{inc.type}</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              {!inc.solved ? (
                <>
                  <button
                    onClick={() => dispatchMission(inc)}
                    style={{
                      flex: 1,
                      background: '#0284c7',
                      border: 'none',
                      color: '#fff',
                      padding: '6px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    RESPOND TO BEACON
                  </button>
                  <button
                    onClick={() => resolveMission(inc)}
                    style={{
                      flex: 1,
                      background: '#22c55e',
                      border: 'none',
                      color: '#0f172a',
                      padding: '6px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 900,
                      cursor: 'pointer'
                    }}
                  >
                    MARK RESOLVED
                  </button>
                </>
              ) : (
                <div style={{ color: '#22c55e', fontWeight: 900, fontSize: '11px' }}>
                  ✓ EVACUATED TO BASE CLINIC
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
