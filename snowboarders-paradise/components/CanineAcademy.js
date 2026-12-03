import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SoundEngine } from './SoundEngine';
import { DOG_BREEDS } from './RescueDog';

// Tactical gear config
export const TACTICAL_GEAR = [
  { id: 'gopro_cam', name: 'GoPro Canine Chest-Cam', icon: '📹', desc: 'Real-time 4K 60FPS over-the-snout first-dog perspective.' },
  { id: 'led_harness', name: 'LED Night Beacon Harness', icon: '🚨', desc: 'Ultra-bright pulsed neon cyan/amber strip for whiteout visibility.' },
  { id: 'snow_booties', name: 'Kevlar Alpine Booties', icon: '🥾', desc: 'Protective sub-zero paw wear providing +15% sprint speed on ice.' },
  { id: 'transceiver_pack', name: 'Avalanche Transceiver Pack', icon: '📡', desc: 'Dual-frequency 457kHz beacon booster doubling scent tracking.' }
];

export function CanineAcademy({ currentBreed = 'german_shepherd' }) {
  const [activeCommand, setActiveCommand] = useState('heel');
  const [gearState, setGearState] = useState({
    gopro_cam: true,
    led_harness: true,
    snow_booties: true,
    transceiver_pack: true
  });

  const beaconLightRef = useRef();

  useEffect(() => {
    // Export global academy state
    window.canineAcademy = {
      command: activeCommand,
      gear: gearState,
      setCommand: (cmd) => setActiveCommand(cmd),
      toggleGear: (id) => {
        setGearState(prev => {
          const next = { ...prev, [id]: !prev[id] };
          if (typeof window !== 'undefined') window.canineAcademyGear = next;
          return next;
        });
      }
    };
    window.canineAcademyGear = gearState;
  }, [activeCommand, gearState]);

  // Note: Commands (heel, scout, stay, howl) are triggered via Canine Academy UI or window.canineAcademy.setCommand
  // Raw Z/X/C/V key listener removed to prevent collision with App Dock shortcuts (Zone picker, Beacon, Builder, Avalanche).


  useFrame((state) => {
    if (beaconLightRef.current && gearState.led_harness && window.dogCompanionPos) {
      const pos = window.dogCompanionPos;
      beaconLightRef.current.position.set(pos.x, pos.y + 0.6, pos.z);
      // Pulsing beacon intensity
      beaconLightRef.current.intensity = 1.5 + Math.sin(state.clock.elapsedTime * 6) * 1.2;
    }
  });

  return (
    <group>
      {gearState.led_harness && (
        <pointLight
          ref={beaconLightRef}
          color="#06b6d4"
          distance={8}
          decay={2}
          intensity={2}
        />
      )}
    </group>
  );
}

export function CanineAcademyHUD({ isOpen, onClose }) {
  const [activeBreed, setActiveBreed] = useState(() => {
    return (typeof window !== 'undefined' && window.activeDogBreed) || 'german_shepherd';
  });

  const [level, setLevel] = useState(6);
  const [xp, setXp] = useState(2450);
  const nextLevelXp = 3000;

  const [activeTab, setActiveTab] = useState('progression'); // 'progression' | 'dogcam' | 'gear'
  const [dogCamEnabled, setDogCamEnabled] = useState(true);
  const [gear, setGear] = useState({
    gopro_cam: true,
    led_harness: true,
    snow_booties: true,
    transceiver_pack: true
  });

  const [currentSpeed, setCurrentSpeed] = useState(28);
  const [heading, setHeading] = useState(142);
  const [elevation, setElevation] = useState(2840);
  const [battery, setBattery] = useState(94);

  // Sync state with globals
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined') {
        if (window.activeDogBreed && window.activeDogBreed !== activeBreed) {
          setActiveBreed(window.activeDogBreed);
        }
        if (window.dogCompanionPos) {
          setElevation(Math.round(2400 + (window.dogCompanionPos.y || 0) * 10));
        }
        if (window.playerWorldPos && window.playerWorldPos.speed) {
          setCurrentSpeed(Math.round(window.playerWorldPos.speed * 1.1));
        }
      }
    }, 200);
    return () => clearInterval(timer);
  }, [activeBreed]);

  const breedData = DOG_BREEDS.find(b => b.id === activeBreed) || DOG_BREEDS[1];

  const handleGearToggle = (id) => {
    setGear(prev => {
      const next = { ...prev, [id]: !prev[id] };
      if (id === 'gopro_cam') setDogCamEnabled(next[id]);
      if (window.canineAcademy && window.canineAcademy.toggleGear) {
        window.canineAcademy.toggleGear(id);
      }
      return next;
    });
    SoundEngine.triggerHaptic?.('light', 30);
  };

  const triggerCommand = (cmd, key) => {
    if (window.canineAcademy && window.canineAcademy.setCommand) {
      window.canineAcademy.setCommand(cmd);
    }
    window.canineCommand = cmd;
    if (cmd === 'howl') {
      SoundEngine.playDogHowl?.();
    } else {
      SoundEngine.playDogBark?.(activeBreed);
    }
    SoundEngine.triggerHaptic?.('medium', 50);
    if (window.showBanner) {
      window.showBanner(`🐕 K-9 WHISTLE [${key}]: ${cmd.toUpperCase()}!`);
    }
  };

  return (
    <>
      {/* 1. Live Over-the-Snout GoPro Dog-Cam PiP Viewport (Only visible when Canine Academy is active) */}
      {isOpen && dogCamEnabled && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          left: '24px',
          width: '280px',
          height: '168px',
          background: '#090d16',
          borderRadius: '12px',
          border: '2px solid rgba(6, 182, 212, 0.6)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.7), 0 0 20px rgba(6, 182, 212, 0.3)',
          overflow: 'hidden',
          zIndex: 99990,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'monospace',
          pointerEvents: 'auto'
        }}>
          {/* Dog-Cam Live HUD Header */}
          <div style={{
            background: 'rgba(0, 0, 0, 0.75)',
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(6, 182, 212, 0.3)',
            fontSize: '10px',
            color: '#e2e8f0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#ef4444',
                boxShadow: '0 0 8px #ef4444',
                animation: 'pulse 1s infinite'
              }} />
              <span style={{ fontWeight: 900, color: '#f87171' }}>REC</span>
              <span style={{ color: '#94a3b8' }}>4K/60 DOG-POV</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <span>BAT {battery}%</span>
              <span style={{ color: '#38bdf8' }}>{breedData.name.split(' ')[0]}</span>
            </div>
          </div>

          {/* Dog-Cam Visual Simulation Feed */}
          <div style={{
            flex: 1,
            position: 'relative',
            background: 'linear-gradient(180deg, #1e3a5f 0%, #0f172a 40%, #ffffff 85%, #cbd5e1 100%)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            overflow: 'hidden'
          }}>
            {/* Horizon & Mountains */}
            <div style={{
              position: 'absolute',
              top: '25%',
              width: '120%',
              height: '35%',
              background: 'linear-gradient(135deg, #334155 25%, #64748b 60%, #94a3b8 100%)',
              clipPath: 'polygon(0 80%, 20% 40%, 45% 70%, 70% 30%, 85% 60%, 100% 40%, 100% 100%, 0 100%)',
              opacity: 0.85
            }} />

            {/* Snow Ground with rushing motion lines */}
            <div style={{
              position: 'absolute',
              bottom: 0,
              width: '100%',
              height: '45%',
              background: 'linear-gradient(180deg, rgba(226, 232, 240, 0.4) 0%, #ffffff 100%)'
            }} />

            {/* Simulated Animated Snout & Ears */}
            <div style={{
              position: 'relative',
              zIndex: 3,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginBottom: '-6px'
            }}>
              {/* Dog Nose */}
              <div style={{
                width: '26px',
                height: '18px',
                background: '#090d16',
                borderRadius: '8px 8px 12px 12px',
                boxShadow: 'inset 0 -2px 4px rgba(255,255,255,0.2)'
              }} />
              {/* Dog Muzzle Fur */}
              <div style={{
                width: '64px',
                height: '38px',
                background: breedData.chestColor || '#92400e',
                borderRadius: '20px 20px 8px 8px',
                border: '1px solid rgba(0,0,0,0.3)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
              }} />
            </div>

            {/* Dog-Cam Overlay Crosshairs & Telemetry */}
            <div style={{
              position: 'absolute',
              top: '8px',
              left: '8px',
              fontSize: '9px',
              color: 'rgba(255, 255, 255, 0.85)',
              textShadow: '0 1px 2px #000',
              lineHeight: '1.3'
            }}>
              <div>SPD: <span style={{ color: '#38bdf8' }}>{currentSpeed} km/h</span></div>
              <div>ALT: <span style={{ color: '#38bdf8' }}>{elevation} m</span></div>
              <div>HDG: <span style={{ color: '#38bdf8' }}>{heading}° NW</span></div>
            </div>

            <div style={{
              position: 'absolute',
              bottom: '6px',
              right: '8px',
              fontSize: '9px',
              color: '#10b981',
              fontWeight: 700,
              textShadow: '0 1px 2px #000'
            }}>
              K-9 SCENT LOCK 98%
            </div>
          </div>

          {/* Quick Whistle Command Bar */}
          <div style={{
            background: '#0b1120',
            padding: '4px 6px',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '4px',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <button
              onClick={() => triggerCommand('heel', 'Z')}
              style={{
                background: '#1e293b',
                color: '#38bdf8',
                border: '1px solid #334155',
                padding: '3px 0',
                borderRadius: '4px',
                fontSize: '9px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              [Z] HEEL
            </button>
            <button
              onClick={() => triggerCommand('scout', 'X')}
              style={{
                background: '#1e293b',
                color: '#f59e0b',
                border: '1px solid #334155',
                padding: '3px 0',
                borderRadius: '4px',
                fontSize: '9px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              [X] SCOUT
            </button>
            <button
              onClick={() => triggerCommand('stay', 'C')}
              style={{
                background: '#1e293b',
                color: '#ef4444',
                border: '1px solid #334155',
                padding: '3px 0',
                borderRadius: '4px',
                fontSize: '9px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              [C] STAY
            </button>
            <button
              onClick={() => triggerCommand('howl', 'V')}
              style={{
                background: '#1e293b',
                color: '#a855f7',
                border: '1px solid #334155',
                padding: '3px 0',
                borderRadius: '4px',
                fontSize: '9px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              [V] HOWL
            </button>
          </div>
        </div>
      )}

      {/* 2. Full Alpine Dog Academy Modal */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 10, 20, 0.85)',
          backdropFilter: 'blur(10px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, #0b1329, #060b18)',
            border: '2px solid rgba(6, 182, 212, 0.4)',
            borderRadius: '20px',
            width: '840px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.8), 0 0 35px rgba(6, 182, 212, 0.25)',
            color: '#fff',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '20px 28px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(6, 182, 212, 0.05)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🐕‍🦺</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#06b6d4' }}>
                    ALPINE DOG ACADEMY & K-9 TACTICAL GEAR
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    Companion Progression • Tactical Gear Loadouts • Whistle Protocols
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: 'none',
                  color: '#fff',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  fontSize: '18px',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            {/* Navigation Tabs */}
            <div style={{
              display: 'flex',
              gap: '12px',
              padding: '12px 28px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
              background: 'rgba(0,0,0,0.2)'
            }}>
              {[
                { id: 'progression', label: 'COMPANION PROGRESSION', icon: '⭐' },
                { id: 'gear', label: 'TACTICAL GEAR LOADOUT', icon: '🎽' },
                { id: 'commands', label: 'WHISTLE PROTOCOLS', icon: '📢' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    background: activeTab === tab.id ? 'rgba(6, 182, 212, 0.2)' : 'transparent',
                    border: activeTab === tab.id ? '1px solid #06b6d4' : '1px solid transparent',
                    color: activeTab === tab.id ? '#38bdf8' : '#94a3b8',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Content Body */}
            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>
              {activeTab === 'progression' && (
                <div>
                  {/* Current Active Breed Card */}
                  <div style={{
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '16px',
                    padding: '20px',
                    display: 'flex',
                    gap: '20px',
                    alignItems: 'center',
                    marginBottom: '24px'
                  }}>
                    <div style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '16px',
                      background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '40px',
                      boxShadow: '0 8px 24px rgba(2, 132, 199, 0.4)'
                    }}>
                      🐕
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 900 }}>{breedData.name}</h3>
                          <div style={{ fontSize: '12px', color: '#38bdf8', marginTop: '2px' }}>{breedData.role}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '20px', fontWeight: 900, color: '#f59e0b' }}>LVL {level}</span>
                          <div style={{ fontSize: '11px', color: '#94a3b8' }}>MASTER SCOUT</div>
                        </div>
                      </div>

                      {/* XP Bar */}
                      <div style={{ marginTop: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>
                          <span>XP PROGRESS</span>
                          <span>{xp} / {nextLevelXp} XP</span>
                        </div>
                        <div style={{ height: '8px', background: '#1e293b', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{
                            width: `${(xp / nextLevelXp) * 100}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #06b6d4, #10b981)'
                          }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Canine Attributes & Stats */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                    {[
                      { label: 'Rider Bond & Affection', val: '96%', detail: 'Boosts companion response time by 40%' },
                      { label: 'Deep Snow Stamina', val: '88%', detail: 'Enables extended high-speed powder flanking' },
                      { label: 'Avalanche Scent Range', val: `${breedData.scentRadius} meters`, detail: 'Detects buried beacons and gear cache' },
                      { label: 'Sprint Speed Threshold', val: `${breedData.topSpeed} km/h`, detail: 'Keeps pace alongside snowmobiles' }
                    ].map((stat, i) => (
                      <div key={i} style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        padding: '16px',
                        borderRadius: '12px'
                      }}>
                        <div style={{ fontSize: '12px', color: '#94a3b8' }}>{stat.label}</div>
                        <div style={{ fontSize: '20px', fontWeight: 900, color: '#f1f5f9', margin: '4px 0' }}>{stat.val}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{stat.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'gear' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  {TACTICAL_GEAR.map(item => {
                    const active = gear[item.id];
                    return (
                      <div key={item.id} style={{
                        background: active ? 'rgba(6, 182, 212, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                        border: active ? '1px solid #06b6d4' : '1px solid rgba(255, 255, 255, 0.06)',
                        borderRadius: '14px',
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '24px' }}>{item.icon}</span>
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '14px', color: '#f8fafc' }}>{item.name}</div>
                              <div style={{ fontSize: '11px', color: active ? '#38bdf8' : '#64748b', marginTop: '2px' }}>
                                {active ? 'ACTIVE & EQUIPPED' : 'UNEQUIPPED'}
                              </div>
                            </div>
                          </div>
                          <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '12px', lineHeight: '1.4' }}>
                            {item.desc}
                          </div>
                        </div>

                        <button
                          onClick={() => handleGearToggle(item.id)}
                          style={{
                            marginTop: '16px',
                            background: active ? '#0891b2' : 'rgba(255, 255, 255, 0.1)',
                            border: 'none',
                            color: '#fff',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontWeight: 800,
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          {active ? 'UNEQUIP GEAR' : 'EQUIP GEAR'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'commands' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {[
                    { key: 'Z', name: 'HEEL & FLANK', desc: 'Orders dog to close distance immediately and match your snowboard track line on the downhill flank.' },
                    { key: 'X', name: 'SCOUT TERRAIN', desc: 'Sends canine 30 meters ahead of the rider to inspect terrain for drop-offs, crevasses, and avalanche weak points.' },
                    { key: 'C', name: 'STAY / HOLD POSITION', desc: 'Commands dog to sit and hold position in a safe zone while you drop high-consequence cliffs or rails.' },
                    { key: 'V', name: 'WOLF PACK HOWL CHORUS', desc: 'Triggers a resonant alpha howl that echoes across mountain faces, harmonizing with wild wolves and mountain rescue teams.' }
                  ].map(cmd => (
                    <div key={cmd.key} style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '12px',
                      padding: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px'
                    }}>
                      <div style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '10px',
                        background: '#0284c7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: '18px',
                        boxShadow: '0 4px 12px rgba(2, 132, 199, 0.4)'
                      }}>
                        [{cmd.key}]
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: '14px', color: '#f1f5f9' }}>{cmd.name}</div>
                        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>{cmd.desc}</div>
                      </div>
                      <button
                        onClick={() => triggerCommand(cmd.name.split(' ')[0].toLowerCase(), cmd.key)}
                        style={{
                          background: 'rgba(6, 182, 212, 0.2)',
                          border: '1px solid #06b6d4',
                          color: '#38bdf8',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          fontWeight: 800,
                          fontSize: '11px',
                          cursor: 'pointer'
                        }}
                      >
                        TEST WHISTLE
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
