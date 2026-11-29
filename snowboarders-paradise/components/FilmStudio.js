import React, { useState, useEffect, useRef } from 'react';
import { SoundEngine } from './SoundEngine';

export const COLOR_LUTS = [
  { id: 'ART_OF_FLIGHT', name: 'The Art of Flight (Teal & Orange)', filter: 'contrast(1.3) saturate(1.4) hue-rotate(-8deg)', flareColor: '#38bdf8' },
  { id: 'RED_BULL', name: 'Red Bull Media House (Alpine Daylight)', filter: 'contrast(1.2) saturate(1.25) brightness(1.05)', flareColor: '#ef4444' },
  { id: 'ALPINE_NOIR', name: 'Monochrome Alpine Noir (High Key)', filter: 'grayscale(1.0) contrast(1.6)', flareColor: '#ffffff' },
  { id: 'ALPENGLOW', name: 'Golden Hour Sunburst (Amber Haze)', filter: 'sepia(0.35) contrast(1.15) saturate(1.3) brightness(1.08)', flareColor: '#f59e0b' },
];

export const DRONE_MODES = [
  { id: 'GIMBAL_LOW', name: 'Gimbal Low-Angle Chase', desc: 'Ultra-smooth follow right above board edge' },
  { id: 'FPV_CHASE', name: 'FPV Acrobatic Chaser', desc: 'High-speed banking drone dive down chutes' },
  { id: 'CABLE_CAM', name: 'Cable-Cam Wire Traverse', desc: 'Linear wire slider tracking big hits and rails' },
  { id: 'BULLET_TIME', name: '360° Bullet-Time Freeze', desc: 'Matrix freeze-frame orbit revolution mid-air' },
];

export function FilmStudioHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [isCinematicActive, setIsCinematicActive] = useState(false);
  const [activeLUT, setActiveLUT] = useState(COLOR_LUTS[0]);
  const [activeDroneMode, setActiveDroneMode] = useState(DRONE_MODES[0]);
  const [filmTitle, setFilmTitle] = useState('THE ART OF FLIGHT II');
  const [premiereResult, setPremiereResult] = useState(null);

  // Keyboard shortcut listener for 'Shift + V'
  useEffect(() => {
    window.toggleFilmStudio = () => setIsOpen((prev) => !prev);
    const handleKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if ((e.key === 'v' || e.key === 'V') && e.shiftKey) {
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      delete window.toggleFilmStudio;
    };
  }, []);

  const toggleCinematicMode = () => {
    const next = !isCinematicActive;
    setIsCinematicActive(next);
    if (typeof window !== 'undefined') {
      window.isCinemaActive = next;
      window.cinemaLUT = next ? activeLUT.filter : null;
      window.cinemaMode = next ? activeDroneMode.id : null;
    }
    if (typeof document !== 'undefined') {
      const canvas = document.querySelector('canvas');
      if (canvas) {
        canvas.style.filter = next ? (activeLUT.filter || '') : (window.currentSnowboardEra ? window.currentSnowboardEra.filter : 'none');
      }
    }
    if (next) {
      SoundEngine.triggerHaptic('medium', 120);
    }
  };

  const handleSelectLUT = (lut) => {
    setActiveLUT(lut);
    if (typeof window !== 'undefined' && isCinematicActive) {
      window.cinemaLUT = lut.filter;
      if (typeof document !== 'undefined') {
        const canvas = document.querySelector('canvas');
        if (canvas) canvas.style.filter = lut.filter || 'none';
      }
    }
  };

  const handleSelectDrone = (dm) => {
    setActiveDroneMode(dm);
    if (typeof window !== 'undefined') {
      window.cinemaMode = dm.id;
      if (window.replayCameraMode) {
        window.replayCameraMode = dm.id === 'BULLET_TIME' ? 'BULLET_TIME' : 'DRONE_ORBIT';
      }
    }
  };

  const handlePremiereExport = () => {
    const rating = Math.random() < 0.35 ? 5 : 4;
    const payout = rating === 5 ? 10000 : 5000;
    if (typeof window !== 'undefined') {
      window.alpineCash = (window.alpineCash || 0) + payout;
    }
    SoundEngine.playCashRegister();
    SoundEngine.playCrowdCheer(3.5);
    SoundEngine.triggerHaptic('heavy', 300);

    setPremiereResult({
      rating,
      payout,
      sponsor: rating === 5 ? 'RED BULL MEDIA HOUSE' : 'BURTON SNOWBOARDS',
      review: rating === 5
        ? '"Mind-blowing cinematography, textbook 1080 stomps, and insane spine descents. Instant classic!"'
        : '"Clean lines, solid rail tech, and incredible drone angles. Great video segment."'
    });
  };

  return (
    <>
      {/* 1. Anamorphic 2.39:1 Widescreen Letterbox Overlays when Cinema Mode is active */}
      {isCinematicActive && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: 'none',
          zIndex: 99995,
          filter: activeLUT.filter
        }}>
          {/* Top Letterbox Bar */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '10vh', background: '#000000' }} />
          {/* Bottom Letterbox Bar */}
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '10vh', background: '#000000' }} />

          {/* Anamorphic Horizontal Blue Streak Flare */}
          <div style={{
            position: 'absolute',
            top: '48%',
            left: '10%',
            right: '10%',
            height: '2px',
            background: `linear-gradient(90deg, transparent, ${activeLUT.flareColor}, transparent)`,
            opacity: 0.65,
            boxShadow: `0 0 15px ${activeLUT.flareColor}`
          }} />

          {/* Recording Status Stamp */}
          <div style={{
            position: 'absolute',
            top: '12vh',
            right: '32px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#ef4444',
            fontFamily: 'monospace',
            fontSize: '12px',
            fontWeight: 900,
            letterSpacing: '1px'
          }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '5px', background: '#ef4444', animation: 'blink 1s infinite' }} />
            <span>8K CINEMA RAW [120 FPS]</span>
          </div>
        </div>
      )}

      {/* 2. Interactive Film Studio Settings Modal */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 99999,
          background: 'rgba(15, 23, 42, 0.96)',
          border: '2px solid #38bdf8',
          borderRadius: '20px',
          padding: '24px',
          width: '580px',
          maxWidth: '92vw',
          color: '#ffffff',
          boxShadow: '0 0 40px rgba(56, 189, 248, 0.5)',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ fontSize: '17px', fontWeight: 900, color: '#38bdf8' }}>
              🎬 CINEMA 8K PRO DRONE FOLLOW-CAM & FILM STUDIO
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>

          <p style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '16px' }}>
            Art of Flight / Red Bull Media House production studio. Configure anamorphic widescreen follow-cams, 8K color grades, and export your video parts for sponsor payouts.
          </p>

          {/* Toggle Cinema Camera Overlay */}
          <div style={{ marginBottom: '18px' }}>
            <button
              onClick={toggleCinematicMode}
              style={{
                width: '100%',
                background: isCinematicActive ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #0284c7, #0369a1)',
                border: 'none',
                color: '#fff',
                padding: '10px',
                borderRadius: '12px',
                fontWeight: 900,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: isCinematicActive ? '0 0 20px rgba(16, 185, 129, 0.5)' : 'none'
              }}
            >
              {isCinematicActive ? '🎥 CINEMATIC 8K FOLLOW-CAM ACTIVE [2.39:1 WIDESCREEN]' : '▶️ ACTIVATE CINEMATIC 8K FOLLOW-CAM'}
            </button>
          </div>

          {/* Pro Color Grading LUTs */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', marginBottom: '8px' }}>
              🎨 PRO COLOR GRADING PRESETS (LUTS)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {COLOR_LUTS.map((lut) => (
                <button
                  key={lut.id}
                  onClick={() => handleSelectLUT(lut)}
                  style={{
                    background: activeLUT.id === lut.id ? 'rgba(56, 189, 248, 0.25)' : 'rgba(30, 41, 59, 0.7)',
                    border: activeLUT.id === lut.id ? '2px solid #38bdf8' : '1px solid #475569',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 700,
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  {lut.name}
                </button>
              ))}
            </div>
          </div>

          {/* Drone Chase Modes */}
          <div style={{ marginBottom: '18px' }}>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', marginBottom: '8px' }}>
              🚁 8K CHASE DRONE FLIGHT ANGLES
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {DRONE_MODES.map((dm) => (
                <button
                  key={dm.id}
                  onClick={() => handleSelectDrone(dm)}
                  style={{
                    background: activeDroneMode.id === dm.id ? 'rgba(236, 72, 153, 0.2)' : 'rgba(30, 41, 59, 0.7)',
                    border: activeDroneMode.id === dm.id ? '1.5px solid #ec4899' : '1px solid #475569',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    color: '#ffffff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 800 }}>{dm.name}</span>
                  <span style={{ fontSize: '10px', color: '#94a3b8' }}>{dm.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sponsor Video Part Premiere Sequencer */}
          <div style={{
            background: 'rgba(30, 41, 59, 0.85)',
            border: '1px solid #334155',
            borderRadius: '14px',
            padding: '14px',
            marginTop: '10px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontSize: '12px', fontWeight: 900, color: '#fbbf24' }}>
                🎞️ ASSEMBLE & EXPORT SPONSOR VIDEO PART
              </div>
              <button
                onClick={handlePremiereExport}
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  border: 'none',
                  color: '#fff',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontWeight: 900,
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                SUBMIT TO SPONSORS
              </button>
            </div>

            {premiereResult && (
              <div style={{
                background: 'rgba(15, 23, 42, 0.95)',
                border: '1.5px solid #fbbf24',
                borderRadius: '10px',
                padding: '10px',
                marginTop: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 900, color: '#4ade80' }}>
                  <span>⭐ {premiereResult.rating} / 5 STARS ({premiereResult.sponsor})</span>
                  <span>+${premiereResult.payout.toLocaleString()} CASH AWARD</span>
                </div>
                <div style={{ fontSize: '11px', color: '#cbd5e1', fontStyle: 'italic', marginTop: '4px' }}>
                  {premiereResult.review}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '124px',
          right: '24px',
          zIndex: 99996,
          background: 'linear-gradient(135deg, #0284c7, #0369a1)',
          border: '2px solid #38bdf8',
          color: '#fff',
          padding: '8px 18px',
          borderRadius: '12px',
          fontWeight: 900,
          fontSize: '12px',
          cursor: 'pointer',
          boxShadow: '0 0 20px rgba(56, 189, 248, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <span>🎬</span>
        <span>[V] 8K FILM STUDIO</span>
      </button>
    </>
  );
}
