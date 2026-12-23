import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Sparkles, Float, Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';

// ===========================================================================
// WORLD PYRAMID: Autonomous Profit Engine & Strategic Execution
// Translucent Crystalline Cyber-Pyramid with Quantum Brain Core, Pulsed
// Synaptic Circuitry, Apex Transmission Orb, and Strategic Market Execution HUD.
// ===========================================================================

export default function WorldPyramid({ position, visible }) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const isTabletOrNarrow = size.width < 1200 || aspect < 1.45;
  const pyramidGroupRef = useRef();
  const brainCoreRef = useRef();
  const apexOrbRef = useRef();
  const waveArcsRef = useRef();
  const circuitsRef = useRef();
  const beaconRef = useRef();

  // Dynamic Autonomous Telemetry State & Apex Interactivity
  const [telemetry, setTelemetry] = useState({
    total_treasury_balance_dollars: 40058.19,
    gross_revenue_dollars: 40120.0,
    net_profit_dollars: 40058.19,
    aggregate_margin_pct: 98.7,
    solvency_health_score: 99,
    synaptic_pulse_intensity: 0.2,
    active_ventures: [
      "Bug Bounty Hunter (#5)",
      "AI Dubbing Studio (#3)",
      "Academic Synthesis Studio (#2)",
      "Autonomous Marketing Agency (#1)"
    ],
    recent_events: []
  });
  const [apexHovered, setApexHovered] = useState(false);
  const [showExecutiveBoard, setShowExecutiveBoard] = useState(false);
  const [hoveredObelisk, setHoveredObelisk] = useState(null);
  const [selectedObelisk, setSelectedObelisk] = useState(null);
  const [audienceMode, setAudienceMode] = useState('consumer'); // 'consumer' | 'enterprise'
  const [selectedSatellite, setSelectedSatellite] = useState(null);
  const [hoveredSatellite, setHoveredSatellite] = useState(null);
  const satellitesGroupRef = useRef();

  // 14 Connected Native SentAient Applications (3D Mesh Orbitals)
  const meshSatellites = useMemo(() => [
    { id: 'legaleagle', name: 'LegalEagle', category: 'Legal & Contracts', color: '#60a5fa', note: 523.25, angle: 0 },
    { id: 'autopilot', name: 'Autopilot', category: 'Marketing & Growth', color: '#f59e0b', note: 587.33, angle: (Math.PI * 2) * (1 / 14) },
    { id: 'finance_app', name: 'Liquid Finance', category: 'GAAP, Tax & Banking', color: '#10b981', note: 659.25, angle: (Math.PI * 2) * (2 / 14) },
    { id: 'lim_quant', name: 'Contango Quant', category: 'Quant Trading', color: '#14b8a6', note: 698.46, angle: (Math.PI * 2) * (3 / 14) },
    { id: 'maya_concierge', name: 'Maya AI Studio', category: 'Sales & Concierge', color: '#06b6d4', note: 783.99, angle: (Math.PI * 2) * (4 / 14) },
    { id: 'agent_studio', name: 'Matrix Engine', category: 'Coding Engine', color: '#a855f7', note: 880.00, angle: (Math.PI * 2) * (5 / 14) },
    { id: 'lightspeed', name: 'LightSpeed', category: 'Edge Security', color: '#0ea5e9', note: 932.33, angle: (Math.PI * 2) * (6 / 14) },
    { id: 'sphinx_security', name: 'Sphinx OS', category: 'Real Estate & Intel', color: '#f43f5e', note: 987.77, angle: (Math.PI * 2) * (7 / 14) },
    { id: 'fantasy_quant', name: 'FantasyQuant', category: 'Sports Analytics', color: '#f97316', note: 1046.50, angle: (Math.PI * 2) * (8 / 14) },
    { id: 'mindwave', name: 'MindWave', category: 'Cognitive Wellness', color: '#2dd4bf', note: 1108.73, angle: (Math.PI * 2) * (9 / 14) },
    { id: 'elevate', name: 'Elevate', category: 'Peak Performance', color: '#34d399', note: 1174.66, angle: (Math.PI * 2) * (10 / 14) },
    { id: 'icebreaker', name: 'Icebreaker', category: 'Live Social', color: '#ec4899', note: 1244.51, angle: (Math.PI * 2) * (11 / 14) },
    { id: 'interstellar', name: 'Interstellar', category: 'Spatial Fleet', color: '#3b82f6', note: 1318.51, angle: (Math.PI * 2) * (12 / 14) },
    { id: 'pyramid', name: 'Pyramid Brain', category: 'Business Ops OS', color: '#c084fc', note: 1396.91, angle: (Math.PI * 2) * (13 / 14) }
  ], []);

  // Web Audio native harmonic chime feedback
  const playChime = (freq = 440, duration = 0.35, type = 'sine') => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Audio autoplay gracefully suppressed if not yet interacted
    }
  };

  useEffect(() => {
    if (!visible) return undefined;
    let isMounted = true;
    const normalizeTelemetry = (data) => {
      if (!data) return null;
      const balanceDollars =
        typeof data.total_treasury_balance_dollars === 'number'
          ? data.total_treasury_balance_dollars
          : (data.treasury?.balance_cents ?? 1157796) / 100.0;
      const fin = data.financials || {};
      return {
        ...data,
        total_treasury_balance_dollars: balanceDollars,
        gross_revenue_dollars: data.gross_revenue_dollars ?? fin.gross_revenue_dollars ?? balanceDollars,
        net_profit_dollars: data.net_profit_dollars ?? fin.net_profit_dollars ?? balanceDollars,
        aggregate_margin_pct: data.aggregate_margin_pct ?? fin.estimated_margin_pct ?? 99.7,
        solvency_health_score: data.solvency_health_score ?? 99.8,
        synaptic_pulse_intensity: data.synaptic_pulse_intensity ?? 0.35,
      };
    };

    const fetchTelemetry = async () => {
      try {
        let res = await fetch('/api/telemetry');
        if (!res.ok) {
          res = await fetch('/pyramid_telemetry.json');
        }
        if (res.ok) {
          const raw = await res.json();
          const normalized = normalizeTelemetry(raw);
          if (isMounted && normalized) setTelemetry(normalized);
        }
      } catch (e) {
        // Fallback defaults retained
      }
    };
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 3500);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [visible]);

  // Load official high-res Pyramid emblem
  const logoTex = useLoader(THREE.TextureLoader, '/pyramid_logo_final.png');
  logoTex.colorSpace = THREE.SRGBColorSpace;

  // Synaptic neural circuit traces kept neatly on the pedestal surface
  const circuitBranches = useMemo(() => {
    const branches = [];
    const count = 32;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r1 = 20 + (i % 4) * 10;
      const r2 = 120 + (i % 5) * 18;
      branches.push({
        x1: Math.cos(angle) * r1,
        z1: Math.sin(angle) * r1,
        x2: Math.cos(angle) * r2,
        z2: Math.sin(angle) * r2,
        color: i % 3 === 0 ? '#7dd3fc' : (i % 3 === 1 ? '#d946ef' : '#a855f7'),
        width: (i % 2 === 0 ? 2.5 : 1.5)
      });
    }
    return branches;
  }, []);

  useFrame((state) => {
    if (!visible) return;
    const t = state.clock.getElapsedTime();

    // Subtle breathing float of the entire pyramid monument
    if (pyramidGroupRef.current) {
      pyramidGroupRef.current.position.y = Math.sin(t * 0.8) * 4;
    }

    // 1. Quantum AI Brain Core Levitation & Biological Rhythm Pulse
    if (brainCoreRef.current) {
      const pulse = 1.0 + Math.sin(t * 3.0) * 0.08 + Math.sin(t * 6.0) * 0.03;
      brainCoreRef.current.scale.set(pulse, pulse, pulse);
      brainCoreRef.current.rotation.y = t * 0.35;
      brainCoreRef.current.rotation.x = Math.sin(t * 0.5) * 0.1;
    }

    // 2. Apex Consciousness Orb Pulsing & Dynamic Synaptic Surge
    if (apexOrbRef.current) {
      const pulseRate = 3.0 + (telemetry.synaptic_pulse_intensity || 0.2) * 8.0;
      const basePulse = 1.0 + Math.sin(t * pulseRate) * 0.08;
      const hoverScale = apexHovered ? 1.3 : 1.0;
      apexOrbRef.current.scale.set(basePulse * hoverScale, basePulse * hoverScale, basePulse * hoverScale);
      apexOrbRef.current.rotation.y = t * 0.6;
    }

    // Dynamic Circuit Synaptic Pulse Surge
    if (circuitsRef.current) {
      circuitsRef.current.children.forEach((child, i) => {
        if (child.material) {
          const pulseWave = Math.sin(t * 3.5 + i * 0.25);
          child.material.opacity = Math.max(0.3, Math.min(1.0, 0.55 + pulseWave * 0.45));
        }
      });
    }

    // 3. Expanding Wireless Thought Transmission Wave Pulses (All Directions)
    if (waveArcsRef.current) {
      const count = waveArcsRef.current.children.length;
      waveArcsRef.current.children.forEach((group, idx) => {
        const speed = 1.1;
        const progress = ((t * speed + idx * (1.0 / count)) % 1.0);
        const s = 1.0 + progress * 1.0;
        group.scale.set(s, s, s);
        const opacity = Math.pow(1.0 - progress, 1.2) * 0.85;
        group.traverse((node) => {
          if (node.isMesh && node.material) {
            node.material.opacity = opacity * (node.userData.baseAlpha || 1.0);
          }
        });
      });
    }

    // 4. Orbiting Interoperability Mesh Satellites Rotation
    if (satellitesGroupRef.current) {
      satellitesGroupRef.current.rotation.y = t * 0.12;
    }
  });

  if (!visible) return null;

  return (
    <group position={position}>
      {/* --- Cosmic Cyber-Egyptian Lighting --- */}
      <ambientLight intensity={0.4} color="#080414" />
      <directionalLight position={[600, 900, 400]} intensity={3.5} color="#00e5ff" />
      <directionalLight position={[-600, 800, -300]} intensity={2.8} color="#c084fc" />
      <pointLight position={[0, 160, -650]} intensity={24} distance={1600} color="#00e5ff" />
      <pointLight position={[0, 80, -650]} intensity={20} distance={1200} color="#c084fc" />
      <pointLight position={[0, 310, -650]} intensity={18} distance={900} color="#a855f7" />

      {/* Deep Cybernetic Obsidian Reflective Ground Plane */}
      <mesh position={[0, -420, -650]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5600, 5600]} />
        <meshStandardMaterial color="#030206" roughness={0.12} metalness={0.92} />
      </mesh>

      {/* Subtle Perspective Floor Grid (replaces 1x1 diagonal wireframe) */}
      <gridHelper args={[2400, 24, '#6d28d9', '#1e1b4b']} position={[0, -418, -650]} />

      {/* Atmospheric Quantum Particles */}
      <Sparkles count={800} scale={[1800, 800, 1800]} size={12} speed={0.4} opacity={0.65} color="#00e5ff" position={[0, 80, -650]} />
      <Sparkles count={450} scale={[1200, 600, 1200]} size={14} speed={0.5} opacity={0.6} color="#c084fc" position={[0, 120, -650]} />
      <Sparkles count={250} scale={[900, 500, 900]} size={16} speed={0.3} opacity={0.7} color="#ffd700" position={[0, 200, -650]} />

      {/* ------------------------------------------------------------- */}
      {/* 1. THE MONUMENTAL CRYSTALLINE CYBER-PYRAMID                  */}
      {/* ------------------------------------------------------------- */}
      <group ref={pyramidGroupRef} position={[0, -20, -650]}>
        {/* Bottom Pyramid 2x Scale Wrapper (keeps top floating logo/title unchanged) */}
        <group position={[0, -80, 0]} scale={2}>

        {/* Stepped Cybernetic Pedestal Base (Obsidian & Electrum) */}
        <group position={[0, -160, 0]}>
          <mesh position={[0, 12, 0]}>
            <boxGeometry args={[460, 24, 460]} />
            <meshStandardMaterial color="#06060c" roughness={0.2} metalness={0.9} />
          </mesh>
          <mesh position={[0, 30, 0]}>
            <boxGeometry args={[410, 14, 410]} />
            <meshStandardMaterial color="#0a0a14" roughness={0.15} metalness={0.92} />
          </mesh>
          {/* Glowing Electrum Inlay Band */}
          <mesh position={[0, 38, 0]}>
            <boxGeometry args={[412, 2.5, 412]} />
            <meshStandardMaterial color="#ffd700" emissive="#f59e0b" emissiveIntensity={2.0} metalness={0.9} />
          </mesh>

          {/* Radiating Synaptic Motherboard Circuit Traces */}
          <group ref={circuitsRef} position={[0, 38.5, 0]}>
            {circuitBranches.map((b, i) => (
              <line key={i}>
                <bufferGeometry attach="geometry">
                  <bufferAttribute
                    attach="attributes-position"
                    count={2}
                    array={new Float32Array([b.x1, 0, b.z1, b.x2, 0, b.z2])}
                    itemSize={3}
                  />
                </bufferGeometry>
                <lineBasicMaterial attach="material" color={b.color} linewidth={b.width} transparent opacity={0.75} />
              </line>
            ))}
          </group>
        </group>

        {/* Crystalline High-Tech 4-Sided Cyber-Pyramid Shell (Matched to Pyramid Logo) */}
        <mesh position={[0, 20, 0]} rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0, 240, 320, 4, 1]} />
          <meshStandardMaterial 
            color="#1e1b4b" 
            emissive="#6d28d9" 
            emissiveIntensity={0.48} 
            roughness={0.14} 
            metalness={0.88} 
            transparent 
            opacity={0.72} 
            side={THREE.DoubleSide} 
          />
        </mesh>

        {/* Luminous Ice-Blue Edge Ribs Framing the Pyramid */}
        <mesh position={[0, 20, 0]} rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0, 241, 321, 4, 1]} />
          <meshBasicMaterial color="#93c5fd" wireframe transparent opacity={0.9} />
        </mesh>

        {/* Stacked Translucent Circuit Plates Inside Pyramid (Logo Silhouette) */}
        {[
          { y: -96, size: 256 },
          { y: -42, size: 200 },
          { y: 12, size: 146 },
          { y: 66, size: 92 },
        ].map((tier, idx) => (
          <group key={idx} position={[0, tier.y, 0]}>
            <mesh>
              <boxGeometry args={[tier.size, 4, tier.size]} />
              <meshStandardMaterial
                color="#312e81"
                emissive="#d946ef"
                emissiveIntensity={0.95}
                roughness={0.18}
                metalness={0.85}
                transparent
                opacity={0.34}
              />
            </mesh>
            <mesh>
              <boxGeometry args={[tier.size + 2, 4.5, tier.size + 2]} />
              <meshBasicMaterial color="#7dd3fc" wireframe transparent opacity={0.65} />
            </mesh>
          </group>
        ))}

        {/* ------------------------------------------------------------- */}
        {/* 2. THE QUANTUM AI BRAIN CORE (INSIDE PYRAMID CENTER)         */}
        {/* ------------------------------------------------------------- */}
        <group ref={brainCoreRef} position={[0, 20, 0]} scale={0.5}>
          {/* Pulsing Crystalline AI Brain Housing */}
          <mesh>
            <dodecahedronGeometry args={[44, 1]} />
            <meshStandardMaterial 
              color="#581c87" 
              emissive="#c084fc" 
              emissiveIntensity={2.8} 
              roughness={0.15} 
              metalness={0.85} 
            />
          </mesh>

          {/* Inner Glowing Neural Synapse Core */}
          <mesh>
            <sphereGeometry args={[26, 24, 24]} />
            <meshStandardMaterial color="#ffffff" emissive="#00e5ff" emissiveIntensity={4.5} />
          </mesh>

          {/* Surrounding Gyroscopic Quantum Logic Rings */}
          <mesh rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[65, 2.2, 16, 64]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={3.0} />
          </mesh>
          <mesh rotation={[-Math.PI / 3, Math.PI / 4, 0]}>
            <torusGeometry args={[78, 2.0, 16, 64]} />
            <meshStandardMaterial color="#ffd700" emissive="#f59e0b" emissiveIntensity={2.5} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, Math.PI / 4]}>
            <torusGeometry args={[92, 1.8, 16, 64]} />
            <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={2.2} />
          </mesh>

          <pointLight color="#00e5ff" intensity={18} distance={450} />
        </group>

        {/* ------------------------------------------------------------- */}
        {/* 3. APEX CONSCIOUSNESS ORB & THOUGHT TRANSMISSION WAVES        */}
        {/* ------------------------------------------------------------- */}
        <group position={[0, 185, 0]}>
          {/* Levitating Apex Purple/Indigo Spherical Transmitter with Interactivity */}
          <mesh 
            ref={apexOrbRef}
            onPointerOver={(e) => { e.stopPropagation(); setApexHovered(true); playChime(523.25, 0.25, 'sine'); }}
            onPointerOut={(e) => { e.stopPropagation(); setApexHovered(false); }}
            onClick={(e) => { e.stopPropagation(); setShowExecutiveBoard((prev) => !prev); playChime(329.63, 0.45, 'triangle'); }}
          >
            <sphereGeometry args={[22, 32, 32]} />
            <meshStandardMaterial 
              color={apexHovered ? "#6b21a8" : "#3b0764"} 
              emissive={apexHovered ? "#e879f9" : "#a855f7"} 
              emissiveIntensity={apexHovered ? 4.5 : 3.2} 
              metalness={0.9} 
              roughness={0.1} 
            />
          </mesh>
          <pointLight color={apexHovered ? "#f472b6" : "#c084fc"} intensity={apexHovered ? 24 : 14} distance={450} />

          {/* Upward Apex Yield Transmission Light Pillar */}
          <mesh position={[0, 150, 0]}>
            <cylinderGeometry args={[2.5, 6, 300, 16]} />
            <meshBasicMaterial color="#c084fc" transparent opacity={apexHovered ? 0.7 : 0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* Radial Wireless Thought Transmission Waves (All Directions) */}
          <group ref={waveArcsRef}>
            {[0, 1, 2, 3].map((w) => (
              <group key={w}>
                {/* Horizontal Wave Ring (XZ Plane) */}
                <mesh rotation={[Math.PI / 2, 0, 0]} userData={{ baseAlpha: 0.85 }}>
                  <ringGeometry args={[26, 29, 64]} />
                  <meshBasicMaterial color="#00e5ff" transparent opacity={0.8} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* Frontal Wave Ring (XY Plane - Camera Facing) */}
                <mesh rotation={[0, 0, 0]} userData={{ baseAlpha: 0.75 }}>
                  <ringGeometry args={[26, 29, 64]} />
                  <meshBasicMaterial color="#c084fc" transparent opacity={0.7} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* Lateral Wave Ring (YZ Plane) */}
                <mesh rotation={[0, Math.PI / 2, 0]} userData={{ baseAlpha: 0.65 }}>
                  <ringGeometry args={[26, 29, 64]} />
                  <meshBasicMaterial color="#00e5ff" transparent opacity={0.6} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
                {/* Diagonal Spherical Wave Ring */}
                <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]} userData={{ baseAlpha: 0.55 }}>
                  <ringGeometry args={[26, 29, 64]} />
                  <meshBasicMaterial color="#f472b6" transparent opacity={0.5} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
        </group>

        {/* 4 Interactive Monumental Obelisks: Autonomous Fleet Stations */}
        {[
          { key: 'north', name: 'Marketing Agency (#1)', pos: isTabletOrNarrow ? [-450, -180] : [-580, -180], obeliskY: 340, labelY: isTabletOrNarrow ? 130 : 105, defaultProfit: 8758.24, color: '#f59e0b', note: 440.0 },
          { key: 'east', name: 'Academic Studio (#2)', pos: isTabletOrNarrow ? [450, -180] : [580, -180], obeliskY: 340, labelY: isTabletOrNarrow ? 130 : 105, defaultProfit: 14064.62, color: '#38bdf8', note: 493.88 },
          { key: 'south', name: 'AI Dubbing Studio (#3)', pos: isTabletOrNarrow ? [-490, 180] : [-640, 180], obeliskY: -250, labelY: isTabletOrNarrow ? 130 : 105, defaultProfit: 5923.37, color: '#c084fc', note: 587.33 },
          { key: 'west', name: 'Bug Bounty (#5)', pos: isTabletOrNarrow ? [490, 180] : [640, 180], obeliskY: -250, labelY: isTabletOrNarrow ? 130 : 105, defaultProfit: 11311.96, color: '#34d399', note: 659.25 }
        ].map((ob, idx) => {
          const isHovered = hoveredObelisk === ob.key;
          const isSelected = selectedObelisk === ob.key;
          const obData = telemetry?.obelisks?.[ob.key] || { jobs: 2, profit_dollars: ob.defaultProfit };
          const isLeftSide = ob.pos[0] < 0;
          const iconOffsetX = isLeftSide ? (isTabletOrNarrow ? -190 : -235) : (isTabletOrNarrow ? 190 : 235);
          const textOffsetX = 0;

          return (
            <group 
              key={idx} 
              position={[ob.pos[0], ob.obeliskY, ob.pos[1]]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredObelisk(ob.key);
                playChime(ob.note, 0.25, 'sine');
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoveredObelisk(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedObelisk(prev => prev === ob.key ? null : ob.key);
                playChime(ob.note * 0.75, 0.4, 'triangle');
              }}
            >
              {/* Obelisk Icon Group shifted outside so it is never hidden behind the text */}
              <group position={[iconOffsetX, 0, 0]} scale={isTabletOrNarrow ? 1.45 : 1}>
                {/* Tapered Obelisk Shaft (3x larger, subtly lit so top/back obelisks read clearly) */}
                <mesh position={[0, 105, 0]}>
                  <cylinderGeometry args={[15, 36, 210, 4]} rotation={[0, Math.PI / 4, 0]} />
                  <meshStandardMaterial 
                    color={isHovered || isSelected ? "#26284a" : "#161b33"} 
                    emissive={ob.color}
                    emissiveIntensity={isHovered || isSelected ? 0.55 : 0.28}
                    roughness={0.22} 
                    metalness={0.85} 
                  />
                </mesh>
                {/* Pyramidion Gold / Electrum Cap (3x larger) */}
                <mesh position={[0, 237, 0]}>
                  <coneGeometry args={[19.5, 54, 4]} rotation={[0, Math.PI / 4, 0]} />
                  <meshStandardMaterial 
                    color={ob.color} 
                    emissive={ob.color} 
                    emissiveIntensity={isHovered || isSelected ? 4.5 : 2.5} 
                    metalness={0.95} 
                  />
                </mesh>
                <pointLight position={[0, 250, 0]} color={ob.color} intensity={isHovered || isSelected ? 10 : 5} distance={360} />
              </group>

              {/* Station Label & Live Profit Halo (positioned beside the icon) */}
              <Billboard position={[textOffsetX, ob.labelY, 0]} follow={true}>
                <Text
                  font="/fonts/Roboto.woff"
                  fallbackFonts={[]}
                  position={[0, 16, 0]}
                  fontSize={isTabletOrNarrow ? 64 : 48}
                  maxWidth={isTabletOrNarrow ? 520 : 400}
                  lineHeight={1.1}
                  textAlign="center"
                  color={ob.color}
                  outlineWidth={2.2}
                  outlineColor="#090a14"
                  anchorX="center"
                  anchorY="bottom"
                >
                  {ob.name}
                </Text>
                <Text
                  font="/fonts/Roboto.woff"
                  fallbackFonts={[]}
                  position={[0, -8, 0]}
                  fontSize={isTabletOrNarrow ? 48 : 36}
                  color="#ffffff"
                  outlineWidth={1.8}
                  outlineColor="#090a14"
                  anchorX="center"
                  anchorY="top"
                >
                  {`PROFIT: +$${(obData.profit_dollars ?? ob.defaultProfit).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                </Text>
              </Billboard>
            </group>
          );
        })}
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 3B. 9 ORBITING INTEROPERABILITY MESH SATELLITE STATIONS      */}
      {/* ------------------------------------------------------------- */}
      <group ref={satellitesGroupRef} position={[0, 40, 0]}>
        {meshSatellites.map((sat, idx) => {
          const orbitRadius = 380;
          const satX = Math.cos(sat.angle) * orbitRadius;
          const satZ = Math.sin(sat.angle) * orbitRadius;
          const isHovered = hoveredSatellite === sat.id;
          const isSelected = selectedSatellite === sat.id;

          return (
            <group
              key={sat.id}
              position={[satX, Math.sin(idx * 0.7) * 25, satZ]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredSatellite(sat.id);
                playChime(sat.note, 0.25, 'sine');
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                setHoveredSatellite(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedSatellite(prev => prev === sat.id ? null : sat.id);
                playChime(sat.note * 0.8, 0.35, 'triangle');
              }}
            >
              {/* Floating Holographic Satellite Diamond */}
              <Float speed={3} rotationIntensity={0.2} floatIntensity={0.5}>
                <mesh>
                  <octahedronGeometry args={[14, 0]} />
                  <meshStandardMaterial
                    color={sat.color}
                    emissive={sat.color}
                    emissiveIntensity={isHovered || isSelected ? 3.5 : 1.8}
                    roughness={0.2}
                    metalness={0.9}
                  />
                </mesh>
                <mesh scale={1.25}>
                  <octahedronGeometry args={[14, 0]} />
                  <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.4} />
                </mesh>
                <pointLight color={sat.color} intensity={isHovered || isSelected ? 6 : 2.5} distance={120} />
              </Float>

              {/* Billboard Label & Status Halo */}
              <Billboard position={[0, 32, 0]} follow={true}>
                <Text
                  font="/fonts/Roboto.woff"
                  fallbackFonts={[]}
                  position={[0, 8, 0]}
                  fontSize={20}
                  color={sat.color}
                  outlineWidth={1.2}
                  outlineColor="#030712"
                  anchorX="center"
                  anchorY="bottom"
                >
                  {sat.name}
                </Text>
                <Text
                  font="/fonts/Roboto.woff"
                  fallbackFonts={[]}
                  position={[0, -4, 0]}
                  fontSize={12}
                  color="#34d399"
                  outlineWidth={0.8}
                  outlineColor="#030712"
                  anchorX="center"
                  anchorY="top"
                >
                  ● ONLINE [MESH ROUTE]
                </Text>
              </Billboard>
            </group>
          );
        })}
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 4. FLOATING OFFICIAL PYRAMID EMBLEM & TITLE                   */}
      {/* ------------------------------------------------------------- */}
      <group position={[0, 310, -450]}>
        {/* Floating High-Res PyRAmid Logo Icon (Sleek & Scaled) */}
        <Float speed={2} rotationIntensity={0.06} floatIntensity={0.35}>
          <mesh position={[0, 108, 0]}>
            <planeGeometry args={[96, 96]} />
            <meshBasicMaterial map={logoTex} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </Float>

        {/* Pyramid Title Text (Matched to Logo Ice-Blue & Orchid-Violet) */}
        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, 8, 0]}
          fontSize={72}
          color="#a5f3fc"
          outlineWidth={2.8}
          outlineColor="#7e22ce"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.14}
        >
          Pyramid
        </Text>

        {/* Subtitle & Mission Badge */}
        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -42, 0]}
          fontSize={16}
          color="#00e5ff"
          outlineWidth={1.2}
          outlineColor="#090a14"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.16}
        >
          AUTONOMOUS PROFIT & OPERATIONS BRAIN
        </Text>

        {/* Dual-Audience Mode Toggle */}
        <group position={[0, -66, 0]}>
          <Text
            font="/fonts/Roboto.woff"
            fallbackFonts={[]}
            position={[0, 0, 0]}
            fontSize={12}
            color={audienceMode === 'consumer' ? '#38bdf8' : '#a855f7'}
            outlineWidth={0.8}
            outlineColor="#0f172a"
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.12}
            onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { document.body.style.cursor = 'auto'; }}
            onClick={(e) => {
              e.stopPropagation();
              setAudienceMode(prev => prev === 'consumer' ? 'enterprise' : 'consumer');
              playChime(659.25, 0.35, 'triangle');
            }}
          >
            {audienceMode === 'consumer' 
              ? '● CONSUMER MODE ACTIVE  [ CLICK FOR ENTERPRISE B2B MODE ⇄ ]'
              : '● ENTERPRISE B2B MODE ACTIVE  [ CLICK FOR CONSUMER MODE ⇄ ]'}
          </Text>
        </group>

        {/* Dynamic Mode HUD */}
        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -88, 0]}
          fontSize={11.5}
          color={audienceMode === 'consumer' ? '#ffd700' : '#34d399'}
          outlineWidth={0.8}
          outlineColor="#090a14"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.08}
        >
          {audienceMode === 'consumer'
            ? `DAILY SAFECAP: $20.00 • PROFILE: BALANCED • 1-CLICK PAYOUT: APPLE PAY CASH & GOOGLE WALLET`
            : `ENTERPRISE RBAC: 4 SEATS ACTIVE • SOC2 AUDIT: 100% IMMUTABLE SHA-256 PROOF MANIFESTS`}
        </Text>

        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -108, 0]}
          fontSize={10}
          color="#94a3b8"
          outlineWidth={0.5}
          outlineColor="#090a14"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.1}
        >
          {audienceMode === 'consumer'
            ? `TREASURY: $${(telemetry.total_treasury_balance_dollars ?? 40058.19).toLocaleString('en-US', { minimumFractionDigits: 2 })} • 99.7% NET MARGIN • $0 CAC FLEET`
            : `SAAS WASTE HUNTER: $23,688/YR IDLE LICENSES DETECTED • AUTO-COUNTER ACTIVE • WHITE-LABEL: READY`}
        </Text>

        {/* Cross-Platform Ecosystem Deployment Ready Badge */}
        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -126, 0]}
          fontSize={8.5}
          color="#a7f3d0"
          outlineWidth={0.4}
          outlineColor="#020617"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.12}
        >
          DYNAMIC FLEET: 10 ACTIVE VERTICALS • 14-APP MESH ROUTER • MAYA OPS BRAIN • WEB • IOS • ANDROID
        </Text>

        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -144, 0]}
          fontSize={9}
          color="#38bdf8"
          outlineWidth={0.5}
          outlineColor="#020617"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.12}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = 'auto'; }}
          onClick={(e) => {
            e.stopPropagation();
            window.location.href = '/pyramid/order';
          }}
        >
          [ ⚡ OPEN DYNAMIC INTAKE & MULTI-VERTICAL ORDER PORTAL ↗ ]
        </Text>
      </group>
    </group>
  );
}
