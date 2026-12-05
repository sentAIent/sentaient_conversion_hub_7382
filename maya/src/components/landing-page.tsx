"use client";

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Text, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLErrorBoundary } from '@/components/webgl-error-boundary';

function DioramaScene() {
  const groupRef = useRef<THREE.Group>(null);
  const cameraTarget = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.25;
    state.camera.lookAt(cameraTarget.current);
  });

  return (
    <group ref={groupRef}>
      {/* Diorama 1: Hologram / Tech */}
      <group position={[0, 0, 0]}>
        <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
          <mesh position={[-2, 0, 0]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#00ffcc" wireframe />
          </mesh>
        </Float>
        <Text position={[2, 0, 0]} fontSize={0.5} color="#00ffcc" anchorX="center" anchorY="middle">
          Enter the Hologram
        </Text>
      </group>

      {/* Diorama 2: Zen / Nature */}
      <group position={[5, 0, -5]} rotation={[0, -Math.PI / 4, 0]}>
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
          <mesh position={[-2, 0, 0]}>
            <torusGeometry args={[0.8, 0.2, 16, 100]} />
            <meshStandardMaterial color="#4ade80" />
          </mesh>
        </Float>
        <Text position={[2, 0, 0]} fontSize={0.5} color="#4ade80" anchorX="center" anchorY="middle">
          Find Your Zen
        </Text>
      </group>

      {/* Diorama 3: Cyberpunk / Neon */}
      <group position={[0, 0, -10]} rotation={[0, -Math.PI / 2, 0]}>
        <Float speed={3} rotationIntensity={1} floatIntensity={2}>
          <mesh position={[-2, 0, 0]}>
            <boxGeometry args={[1.5, 1.5, 1.5]} />
            <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={0.5} />
          </mesh>
        </Float>
        <Text position={[2, 0, 0]} fontSize={0.5} color="#f43f5e" anchorX="center" anchorY="middle">
          Embrace the Future
        </Text>
      </group>
    </group>
  );
}

export function LandingPage() {
  const [simLang, setSimLang] = React.useState<'es' | 'ja' | 'vi' | 'ar'>('ja');
  const simSamples: Record<'es' | 'ja' | 'vi' | 'ar', { phrase: string; meaning: string }> = {
    es: { phrase: 'Buenos días, ¿cómo avanza tu proyecto?', meaning: 'Good morning, how is your project progressing?' },
    ja: { phrase: '明日、東京に行きます。', meaning: 'I will go to Tokyo tomorrow.' },
    vi: { phrase: 'Chào anh, anh có khỏe không?', meaning: 'Hello, how are you?' },
    ar: { phrase: 'صباح الخير، أنا في المكتب اليوم.', meaning: 'Good morning, I am at the office today.' },
  };

  return (
    <div className="w-full min-h-screen bg-black text-white overflow-x-hidden relative">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <WebGLErrorBoundary>
          <Canvas camera={{ position: [0, 0, 10], fov: 50 }} dpr={[1, 1.5]} performance={{ min: 0.5 }} gl={{ powerPreference: "high-performance", antialias: false }}>
            <color attach="background" args={['#050505']} />
            <ambientLight intensity={0.5} />
            <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            <Environment preset="city" />
            <DioramaScene />
          </Canvas>
        </WebGLErrorBoundary>
      </div>

      <main className="relative z-10 flex flex-col justify-center items-center min-h-screen px-4 py-12 text-center">
        <img
          src="/icon-192.png"
          alt="Maya AI Companion"
          width={64}
          height={64}
          fetchPriority="high"
          className="rounded-2xl mb-4 border border-cyan-400/30 shadow-lg shadow-cyan-500/20"
        />
        <h1 className="text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-teal-400 to-blue-500">
          Welcome to Maya
        </h1>
        <p className="mt-4 text-xl text-gray-300">Explore your 3D AI companion &amp; Trust Hub</p>
        {/* Interactive Simulator & Trust Hub */}
        <div className="mt-6 max-w-md w-full rounded-2xl bg-slate-900/85 border border-cyan-500/30 p-4 text-left space-y-2 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs text-cyan-300 font-semibold">
            <span>Interactive Tutor Simulator</span>
            <span className="text-[10px] text-emerald-400">RLS • GDPR • AI Safety</span>
          </div>
          <div className="flex gap-1.5">
            {(['es', 'ja', 'vi', 'ar'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setSimLang(code)}
                className={`px-2 py-1 rounded text-xs font-mono cursor-pointer ${
                  simLang === code ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <p dir={simLang === 'ar' ? 'rtl' : 'ltr'} className="text-sm text-white font-medium">
            {simSamples[simLang].phrase}
          </p>
          <p className="text-xs text-slate-400">{simSamples[simLang].meaning}</p>
          <div className="flex gap-3 pt-1 text-[11px] text-cyan-300">
            <a href="/privacy" className="hover:underline">Privacy</a>
            <a href="/terms" className="hover:underline">Terms</a>
            <a href="/delete-account" className="hover:underline">Delete Account</a>
          </div>
        </div>
      </main>
    </div>
  );
}
