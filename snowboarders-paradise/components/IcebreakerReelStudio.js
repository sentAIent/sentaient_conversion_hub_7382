import React, { useState, useEffect } from 'react';
import { soundEngine } from './SoundEngine';

export const REEL_FILTERS = [
  { id: 'PRISTINE', name: 'Pristine 4K HDR', style: 'none' },
  { id: 'FILM_16MM', name: '16mm Kodak Film', style: 'sepia(0.2) contrast(1.15) brightness(1.05)' },
  { id: 'VHS_90S', name: '90s VHS Tape', style: 'contrast(1.3) saturate(1.4) hue-rotate(-10deg)' },
  { id: 'ALPENGLOW', name: 'Alpenglow Sunset', style: 'saturate(1.6) brightness(1.1) hue-rotate(15deg)' }
];

export const CAMERA_ANGLES = [
  { id: 'DRONE', name: 'AI Follow Drone', icon: '🛸' },
  { id: 'FISHEYE', name: '90s Fisheye Cam', icon: '🐟' },
  { id: 'HELMET_POV', name: 'Goggle Helmet POV', icon: '🥽' },
  { id: 'BROADCAST', name: 'TV Lower-Thirds', icon: '📺' }
];

export function IcebreakerReelStudio({
  isOpen = false,
  onClose = () => {},
  playerSpeed = 74,
  comboScore = 18500,
  trickName = 'Backside Triple Cork 1440'
}) {
  const [trimStart, setTrimStart] = useState(2.5);
  const [trimEnd, setTrimEnd] = useState(14.8);
  const [playbackSpeed, setPlaybackSpeed] = useState(0.5); // 0.25x to 2.0x
  const [selectedFilter, setSelectedFilter] = useState('FILM_16MM');
  const [selectedCam, setSelectedCam] = useState('DRONE');
  const [showSpeedBadge, setShowSpeedBadge] = useState(true);
  const [showTrickBadge, setShowTrickBadge] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [exportStatus, setExportStatus] = useState('');

  if (!isOpen) return null;

  const handleExport = (platform) => {
    soundEngine.playPhotoFinishShutter?.();
    if (platform === 'ICEBREAKER') {
      setExportStatus('🚀 Published to Icebreaker Reels! +2,400 upvotes incoming!');
    } else if (platform === 'TIKTOK') {
      setExportStatus('🎵 Rendered 9:16 vertical TikTok clip with binaural beat track!');
    } else if (platform === 'INSTAGRAM') {
      setExportStatus('📸 Exported to Instagram Reels with #IcebreakerFreeride tags!');
    } else if (platform === 'TWITTER') {
      setExportStatus('🐦 Ready for X / Twitter feed!');
    } else {
      setExportStatus('💾 Downloading High-Res MP4 clip (1080x1920 60fps)...');
    }
    setTimeout(() => {
      setExportStatus('');
    }, 4500);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(3, 7, 18, 0.88)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      <div
        style={{
          width: 780,
          maxWidth: '94vw',
          maxHeight: '90vh',
          backgroundColor: '#0f172a',
          border: '2px solid #0284c7',
          borderRadius: 24,
          padding: 24,
          color: '#f8fafc',
          boxShadow: '0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(2, 132, 199, 0.4)',
          overflowY: 'auto'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24 }}>📹</span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#38bdf8', letterSpacing: '0.05em' }}>
                ICEBREAKER PRO REEL STUDIO
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                Multi-Platform Backcountry Video Clip Editor & Slow-Mo Renderer
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              fontSize: 22,
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>

        {/* 9:16 Video Clip Preview Window */}
        <div
          style={{
            width: 240,
            height: 380,
            margin: '0 auto 18px',
            backgroundColor: '#020617',
            borderRadius: 18,
            border: '3px solid #38bdf8',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 14,
            filter: REEL_FILTERS.find(f => f.id === selectedFilter)?.style || 'none',
            boxShadow: '0 10px 30px rgba(0,0,0,0.6)'
          }}
        >
          {/* Top Overlays */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {showWatermark && (
              <span style={{ fontSize: 10, fontWeight: 900, color: '#38bdf8', background: 'rgba(0,0,0,0.6)', padding: '2px 6px', borderRadius: 4 }}>
                🧊 ICEBREAKER LIVE
              </span>
            )}
            <span style={{ fontSize: 10, color: '#f59e0b', fontWeight: 800 }}>
              {playbackSpeed}X SPEED
            </span>
          </div>

          {/* Central Animated Graphic */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48 }}>🏂</div>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#fff', textShadow: '0 2px 8px #000', marginTop: 6 }}>
              {trickName}
            </div>
          </div>

          {/* Bottom Telemetry Badges */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {showSpeedBadge && (
              <div style={{ background: 'rgba(15,23,42,0.85)', padding: '4px 8px', borderRadius: 6, fontSize: 10, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>SPEED</span>
                <strong style={{ color: '#38bdf8' }}>{Math.round(playerSpeed)} KM/H</strong>
              </div>
            )}
            {showTrickBadge && (
              <div style={{ background: 'rgba(15,23,42,0.85)', padding: '4px 8px', borderRadius: 6, fontSize: 10, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>SCORE</span>
                <strong style={{ color: '#f59e0b' }}>+{comboScore.toLocaleString()} PTS</strong>
              </div>
            )}
          </div>
        </div>

        {/* Timeline Scrubber */}
        <div style={{ marginBottom: 16, background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
            <span>TRIM TIMELINE (0.0s — 20.0s)</span>
            <span style={{ color: '#38bdf8', fontWeight: 800 }}>
              CLIP LENGTH: {(trimEnd - trimStart).toFixed(1)}s
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 10, color: '#94a3b8' }}>IN: {trimStart}s</span>
            <input
              type="range"
              min="0"
              max="10"
              step="0.5"
              value={trimStart}
              onChange={(e) => setTrimStart(parseFloat(e.target.value))}
              style={{ flex: 1 }}
            />
            <input
              type="range"
              min="10"
              max="20"
              step="0.5"
              value={trimEnd}
              onChange={(e) => setTrimEnd(parseFloat(e.target.value))}
              style={{ flex: 1 }}
            />
            <span style={{ fontSize: 10, color: '#94a3b8' }}>OUT: {trimEnd}s</span>
          </div>
        </div>

        {/* Controls Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          {/* Speed Ramping */}
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8, fontWeight: 700 }}>
              SLOW-MO BULLET-TIME SPEED
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[0.25, 0.5, 1.0, 1.5].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setPlaybackSpeed(spd)}
                  style={{
                    flex: 1,
                    padding: '6px 4px',
                    borderRadius: 6,
                    border: 'none',
                    background: playbackSpeed === spd ? '#0284c7' : 'rgba(255,255,255,0.08)',
                    color: '#fff',
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {spd}X
                </button>
              ))}
            </div>
          </div>

          {/* Aesthetic Filters */}
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8, fontWeight: 700 }}>
              VINTAGE FILM FILTERS
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {REEL_FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFilter(f.id)}
                  style={{
                    flex: 1,
                    padding: '6px 2px',
                    borderRadius: 6,
                    border: 'none',
                    background: selectedFilter === f.id ? '#0284c7' : 'rgba(255,255,255,0.08)',
                    color: '#fff',
                    fontSize: 9,
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {f.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Camera Angles & Overlay Toggles */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {CAMERA_ANGLES.map((cam) => (
              <button
                key={cam.id}
                onClick={() => setSelectedCam(cam.id)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid ' + (selectedCam === cam.id ? '#38bdf8' : 'rgba(255,255,255,0.1)'),
                  background: selectedCam === cam.id ? 'rgba(2, 132, 199, 0.3)' : 'rgba(255,255,255,0.04)',
                  color: '#fff',
                  fontSize: 10,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <span>{cam.icon}</span>
                <span>{cam.name}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, fontSize: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
              <input type="checkbox" checked={showSpeedBadge} onChange={() => setShowSpeedBadge(p => !p)} />
              Speed Badge
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
              <input type="checkbox" checked={showTrickBadge} onChange={() => setShowTrickBadge(p => !p)} />
              Trick Badge
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
              <input type="checkbox" checked={showWatermark} onChange={() => setShowWatermark(p => !p)} />
              Watermark
            </label>
          </div>
        </div>

        {/* Export Notification Status */}
        {exportStatus && (
          <div style={{ background: '#10b981', color: '#fff', padding: '10px 14px', borderRadius: 8, fontSize: 11, fontWeight: 800, marginBottom: 14, textAlign: 'center' }}>
            {exportStatus}
          </div>
        )}

        {/* Multi-Platform Social Export Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          <button
            onClick={() => handleExport('ICEBREAKER')}
            style={{
              padding: 10,
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 900,
              cursor: 'pointer'
            }}
          >
            🧊 ICEBREAKER
          </button>
          <button
            onClick={() => handleExport('TIKTOK')}
            style={{
              padding: 10,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #000000, #1e1e1e)',
              border: '1px solid #333',
              color: '#fff',
              fontSize: 11,
              fontWeight: 900,
              cursor: 'pointer'
            }}
          >
            🎵 TIKTOK
          </button>
          <button
            onClick={() => handleExport('INSTAGRAM')}
            style={{
              padding: 10,
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #c026d3, #db2777)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 900,
              cursor: 'pointer'
            }}
          >
            📸 INSTAGRAM
          </button>
          <button
            onClick={() => handleExport('TWITTER')}
            style={{
              padding: 10,
              borderRadius: 10,
              background: '#0f172a',
              border: '1px solid #475569',
              color: '#fff',
              fontSize: 11,
              fontWeight: 900,
              cursor: 'pointer'
            }}
          >
            🐦 X / TWITTER
          </button>
          <button
            onClick={() => handleExport('MP4')}
            style={{
              padding: 10,
              borderRadius: 10,
              border: 'none',
              background: '#334155',
              color: '#fff',
              fontSize: 11,
              fontWeight: 900,
              cursor: 'pointer'
            }}
          >
            💾 DOWNLOAD MP4
          </button>
        </div>
      </div>
    </div>
  );
}
