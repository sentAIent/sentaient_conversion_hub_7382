import React, { useState, useEffect } from 'react';
import { SoundEngine } from './SoundEngine';

export function triggerTransitSkip() {
  if (typeof window !== 'undefined' && window.activeTransit && window.activeTransit.skip) {
    // Trigger visual flash
    if (window.triggerTransitFlash) {
      window.triggerTransitFlash();
    }
    SoundEngine.playTransitSkipFlash?.();
    SoundEngine.triggerHaptic?.('heavy', 100);
    window.activeTransit.skip();
    if (window.showBanner) {
      window.showBanner('⏩ TRANSIT FAST-FORWARD: ARRIVING AT DESTINATION TERMINAL!');
    }
  }
}

export function TransitSkipController() {
  const [activeTransit, setActiveTransit] = useState(null);
  const [isFlashing, setIsFlashing] = useState(false);

  useEffect(() => {
    window.triggerTransitFlash = () => {
      setIsFlashing(true);
      setTimeout(() => {
        setIsFlashing(false);
      }, 550);
    };

    const interval = setInterval(() => {
      if (typeof window !== 'undefined') {
        if (window.activeTransit && window.activeTransit.isActive) {
          setActiveTransit({ ...window.activeTransit });
        } else {
          setActiveTransit(null);
        }
      }
    }, 150);

    return () => clearInterval(interval);
  }, []);

  // Keyboard shortcut: Press Space or Enter to skip transit when active
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if ((e.code === 'Space' || e.key === 'Enter') && activeTransit) {
        e.preventDefault();
        triggerTransitSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTransit]);

  return (
    <>
      {/* 1. Full-Screen Optical Whiteout / Frost Flash Transition Overlay */}
      {isFlashing && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'radial-gradient(circle, #ffffff 30%, #e0f2fe 80%, #bae6fd 100%)',
          zIndex: 999999,
          pointerEvents: 'none',
          animation: 'transitFlashAnim 0.55s ease-out forwards',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            color: '#0369a1',
            fontFamily: 'monospace',
            fontWeight: 900,
            fontSize: '22px',
            letterSpacing: '2px',
            textShadow: '0 0 20px rgba(255,255,255,0.9)'
          }}>
            ⚡ FAST-FORWARD TO ARRIVAL ⚡
          </div>
        </div>
      )}

      {/* 2. Prominent Floating Skip Transit Button */}
      {activeTransit && (
        <div style={{
          position: 'fixed',
          top: '28px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 99995,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px'
        }}>
          <button
            onClick={triggerTransitSkip}
            style={{
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              border: '2px solid #38bdf8',
              borderRadius: '24px',
              padding: '10px 24px',
              color: '#ffffff',
              fontFamily: 'monospace',
              fontSize: '13px',
              fontWeight: 900,
              letterSpacing: '0.08em',
              cursor: 'pointer',
              boxShadow: '0 8px 30px rgba(2, 132, 199, 0.6), 0 0 20px rgba(56, 189, 248, 0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              transition: 'transform 0.15s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
          >
            <span style={{ fontSize: '16px' }}>⏩</span>
            <span>SKIP TRANSIT [SPACE]</span>
            <span style={{
              background: 'rgba(255,255,255,0.25)',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '10px'
            }}>
              {activeTransit.label || 'FAST-FORWARD'}
            </span>
          </button>
          <div style={{
            fontSize: '10px',
            color: '#cbd5e1',
            fontFamily: 'monospace',
            textShadow: '0 1px 4px rgba(0,0,0,0.8)'
          }}>
            Press [Space] to flash to the final stopping & unloading sequence
          </div>
        </div>
      )}

      <style>{`
        @keyframes transitFlashAnim {
          0% { opacity: 0; }
          25% { opacity: 1; }
          75% { opacity: 0.85; }
          100% { opacity: 0; }
        }
      `}</style>
    </>
  );
}
