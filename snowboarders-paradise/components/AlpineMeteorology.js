import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { soundEngine } from './SoundEngine';

export function AlpineMeteorology({ playerPos }) {
  const [pressure, setPressure] = useState(992); // hPa
  const [windKnots, setWindKnots] = useState(28);
  const [snowAccumCm, setSnowAccumCm] = useState(14.5);
  const spindriftRef = useRef();

  // Spindrift Particle Buffer
  const particleCount = 200;
  const positions = useRef(new Float32Array(particleCount * 3));

  useEffect(() => {
    // Initialize random particle cloud around ridgelines
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions.current[i] = (Math.random() - 0.5) * 80;
      positions.current[i + 1] = Math.random() * 25 + 5;
      positions.current[i + 2] = (Math.random() - 0.5) * 80;
    }
  }, []);

  useFrame(({ clock }, delta) => {
    const time = clock.getElapsedTime();

    // Natural meteorological oscillation (48-hour storm cycle compression)
    const basePressure = 995 + Math.sin(time * 0.05) * 20;
    const currentWind = 24 + Math.cos(time * 0.08) * 18 + Math.sin(time * 0.2) * 8;
    setPressure(Math.round(basePressure));
    setWindKnots(Math.round(currentWind));

    // Dynamic snow accumulation in blizzard conditions
    if (basePressure < 990 && currentWind > 20) {
      setSnowAccumCm((prev) => Math.min(35, prev + delta * 0.15));
    }

    // Export to global window context for flight & board physics
    if (typeof window !== 'undefined') {
      window.currentMeteorology = {
        pressure: basePressure,
        windKnots: currentWind,
        snowAccumCm: snowAccumCm,
        windVector: new THREE.Vector3(Math.cos(time * 0.1), 0, Math.sin(time * 0.1)).multiplyScalar(currentWind * 0.1)
      };
      window.accumulatedSnowDepthCm = snowAccumCm;
    }

    // Animate volumetric spindrift particles following the player
    if (playerPos && spindriftRef.current) {
      spindriftRef.current.position.set(playerPos.x, playerPos.y, playerPos.z);
      const posAttr = spindriftRef.current.geometry.attributes.position;
      const array = posAttr.array;

      for (let i = 0; i < particleCount * 3; i += 3) {
        // Blow horizontally with wind
        array[i] += delta * currentWind * 0.8;
        array[i + 1] -= delta * 3.5; // slow gravity drift
        if (array[i] > 40) array[i] = -40;
        if (array[i + 1] < 0) array[i + 1] = 25;
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <points ref={spindriftRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particleCount}
          array={positions.current}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.45}
        color="#e0f2fe"
        transparent
        opacity={windKnots > 25 ? 0.65 : 0.2}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// 2D Alpine Meteorology HUD
export function MeteorologyHUD({ isOpen = false, onToggleStorm }) {
  const [meteo, setMeteo] = useState({ pressure: 992, windKnots: 28, snowAccumCm: 14.5 });

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined' && window.currentMeteorology) {
        setMeteo({
          pressure: Math.round(window.currentMeteorology.pressure),
          windKnots: Math.round(window.currentMeteorology.windKnots),
          snowAccumCm: (window.currentMeteorology.snowAccumCm || 14.5).toFixed(1)
        });
      }
    }, 500);
    return () => clearInterval(timer);
  }, []);

  if (!isOpen) return null;

  const isSevere = meteo.pressure < 985 || meteo.windKnots > 35;

  return (
    <div
      style={{
        position: 'absolute',
        top: 20,
        left: 20,
        background: 'rgba(15, 23, 42, 0.92)',
        backdropFilter: 'blur(12px)',
        border: '1px solid ' + (isSevere ? '#ef4444' : 'rgba(56, 189, 248, 0.4)'),
        borderRadius: 14,
        padding: '10px 16px',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        minWidth: 230,
        boxShadow: isSevere ? '0 0 25px rgba(239, 68, 68, 0.4)' : '0 8px 24px rgba(2, 132, 199, 0.25)',
        zIndex: 90
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div style={{ fontSize: 11, fontWeight: 900, color: isSevere ? '#ef4444' : '#38bdf8', letterSpacing: '0.06em' }}>
          {isSevere ? "⚠️ NOR'EASTER BLIZZARD" : '❄️ METEOROLOGICAL CYCLE'}
        </div>
        <span
          style={{
            fontSize: 9,
            background: isSevere ? '#dc2626' : '#0284c7',
            padding: '2px 5px',
            borderRadius: 4,
            fontWeight: 800
          }}
        >
          {meteo.pressure} hPa
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 10, marginBottom: 6 }}>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: 6, borderRadius: 6 }}>
          <div style={{ color: '#94a3b8', fontSize: 9 }}>WIND GALE</div>
          <div style={{ fontWeight: 800, color: meteo.windKnots > 30 ? '#ef4444' : '#facc15' }}>
            {meteo.windKnots} KTS
          </div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: 6, borderRadius: 6 }}>
          <div style={{ color: '#94a3b8', fontSize: 9 }}>FRESH SNOW</div>
          <div style={{ fontWeight: 800, color: '#38bdf8' }}>
            +{meteo.snowAccumCm} CM
          </div>
        </div>
      </div>

      <div style={{ fontSize: 9, color: '#94a3b8' }}>
        Windward Face: <strong>Icy Wind-Scoured</strong> • Leeward: <strong>Deep Pillows</strong>
      </div>
    </div>
  );
}
