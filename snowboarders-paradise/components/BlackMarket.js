import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from './Terrain';
import { SoundEngine } from './SoundEngine';

// Global Cash State
if (typeof window !== 'undefined') {
  if (typeof window.alpineCash === 'undefined') {
    const saved = localStorage.getItem('snowboard_alpine_cash');
    window.alpineCash = saved ? parseInt(saved, 10) : 350;
  }
  if (typeof window.playerNitroCharges === 'undefined') {
    window.playerNitroCharges = 2;
  }
  if (typeof window.hasTungstenEdges === 'undefined') {
    window.hasTungstenEdges = localStorage.getItem('snowboard_tungsten_edges') === 'true';
  }
  if (typeof window.hasRadioScrambler === 'undefined') {
    window.hasRadioScrambler = localStorage.getItem('snowboard_radio_scrambler') === 'true';
  }
}

export const PAWN_PRICES = {
  gold_chain: 1200,
  silver_chain: 500,
  skis: 250,
  poles: 100,
  goggles: 150,
  helmet: 200,
  board: 300
};

export const UPGRADE_ITEMS = [
  {
    id: 'nitro_canister',
    name: 'NOS Nitro Boost Canister',
    price: 300,
    desc: '+1 Instant nitrous rocket burst (Key: [N]). Reaches 160+ km/h.',
    repeatable: true
  },
  {
    id: 'tungsten_edges',
    name: 'Tungsten Razor Edges',
    price: 1500,
    desc: 'Diamond-ground high carbon tungsten bevel. +25% carve grip & top speed.',
    repeatable: false
  },
  {
    id: 'radio_scrambler',
    name: 'Patrol Radio Scrambler',
    price: 2000,
    desc: 'Hacks Ski Patrol emergency dispatch. Wanted stars cool down 3x faster.',
    repeatable: false
  },
  {
    id: 'patrol_bribe',
    name: 'Alpine Patrol Payoff',
    price: 800,
    desc: 'Bribes mountain security. Instantly clears all Wanted heat stars to 0.',
    repeatable: true
  }
];

export function getAlpineCash() {
  return window.alpineCash || 0;
}

export function addAlpineCash(amount) {
  window.alpineCash = (window.alpineCash || 0) + amount;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('snowboard_alpine_cash', window.alpineCash);
  }
  return window.alpineCash;
}

/**
 * 3D Backcountry Black Market Cabin positioned in mid-mountain
 */
export function BlackMarketCabin() {
  const cabinPos = [-32, getTerrainHeight(-32, -220), -220];
  const lanternRef = useRef();

  useFrame((state) => {
    if (lanternRef.current) {
      // Warm lantern flicker
      lanternRef.current.intensity = 1.8 + Math.sin(state.clock.elapsedTime * 9.0) * 0.3;
    }
  });

  return (
    <group position={cabinPos}>
      {/* Wooden Log Foundation */}
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[10, 3.6, 8]} />
        <meshStandardMaterial color="#3b2210" roughness={0.9} />
      </mesh>

      {/* Overhanging Snow Dusted Roof */}
      <mesh position={[0, 4.4, 0]} rotation={[0, 0, 0]} castShadow>
        <coneGeometry args={[7.5, 2.8, 4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>
      {/* Snow cap on roof */}
      <mesh position={[0, 5.0, 0]} castShadow>
        <coneGeometry args={[7.2, 1.8, 4]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
      </mesh>

      {/* Timber Porch & Steps */}
      <mesh position={[0, 0.4, 4.6]} receiveShadow>
        <boxGeometry args={[6, 0.8, 2.5]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.15, 6.2]} receiveShadow>
        <boxGeometry args={[4, 0.3, 1.0]} />
        <meshStandardMaterial color="#291507" roughness={0.9} />
      </mesh>

      {/* Porch Support Pillars */}
      <mesh position={[-2.6, 2.0, 5.5]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 3.2, 6]} />
        <meshStandardMaterial color="#291507" roughness={0.9} />
      </mesh>
      <mesh position={[2.6, 2.0, 5.5]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 3.2, 6]} />
        <meshStandardMaterial color="#291507" roughness={0.9} />
      </mesh>

      {/* Stone Chimney */}
      <mesh position={[-3.6, 4.2, -1.8]} castShadow>
        <boxGeometry args={[1.4, 4.8, 1.4]} />
        <meshStandardMaterial color="#475569" roughness={0.95} />
      </mesh>

      {/* Contraband Glowing Neon Sign */}
      <group position={[0, 3.1, 4.1]}>
        <mesh>
          <boxGeometry args={[4.8, 0.9, 0.15]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[4.6, 0.7]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
      </group>

      {/* Amber Hanging Lantern */}
      <group position={[1.8, 2.7, 5.2]}>
        <mesh>
          <cylinderGeometry args={[0.15, 0.12, 0.4, 6]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
        <pointLight ref={lanternRef} color="#fbbf24" distance={16} intensity={2.0} />
      </group>

      {/* Window glow */}
      <mesh position={[-2.2, 2.0, 4.02]}>
        <planeGeometry args={[1.4, 1.2]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
    </group>
  );
}

/**
 * 2D Black Market & Pawn Shop Interface Modal
 */
export function BlackMarketHUD({ isOpen, onClose }) {
  const [cash, setCash] = useState(window.alpineCash || 0);
  const [nitroCount, setNitroCount] = useState(window.playerNitroCharges || 0);
  const [hasTungsten, setHasTungsten] = useState(window.hasTungstenEdges || false);
  const [hasScrambler, setHasScrambler] = useState(window.hasRadioScrambler || false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCash(window.alpineCash || 0);
      setNitroCount(window.playerNitroCharges || 0);
      setHasTungsten(window.hasTungstenEdges || false);
      setHasScrambler(window.hasRadioScrambler || false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Inventory analysis from global stats
  const lootItems = [
    { type: 'gold_chain', name: '18K Solid Gold Rope Chain', qty: window.goldChainsLooted || 0, price: PAWN_PRICES.gold_chain, icon: '🪙' },
    { type: 'silver_chain', name: 'Sterling Silver Neck Chain', qty: window.silverChainsLooted || 0, price: PAWN_PRICES.silver_chain, icon: '⛓️' },
    { type: 'skis', name: 'Stolen Atomic Redster Skis', qty: (window.skiersHit || 0) > 0 ? Math.floor((window.skiersHit || 0) * 0.8) : 0, price: PAWN_PRICES.skis, icon: '🎿' },
    { type: 'poles', name: 'Carbon Ski Poles', qty: (window.skiersHit || 0) > 0 ? Math.floor((window.skiersHit || 0) * 1.2) : 0, price: PAWN_PRICES.poles, icon: '🦯' }
  ];

  const handlePawnItem = (item) => {
    if (item.qty <= 0) return;
    SoundEngine.playCashRegister();
    if (item.type === 'gold_chain' && window.goldChainsLooted > 0) window.goldChainsLooted -= 1;
    if (item.type === 'silver_chain' && window.silverChainsLooted > 0) window.silverChainsLooted -= 1;
    if (item.type === 'skis' && window.skiersHit > 0) window.skiersHit = Math.max(0, window.skiersHit - 1);
    if (item.type === 'poles' && window.skiersHit > 0) window.skiersHit = Math.max(0, window.skiersHit - 1);

    const newCash = addAlpineCash(item.price);
    setCash(newCash);
    setMsg(`Sold ${item.name} for +$${item.price.toLocaleString()}!`);
    setTimeout(() => setMsg(''), 2500);
  };

  const handlePawnAll = () => {
    let totalGain = 0;
    lootItems.forEach(item => {
      if (item.qty > 0) {
        totalGain += item.qty * item.price;
        if (item.type === 'gold_chain') window.goldChainsLooted = 0;
        if (item.type === 'silver_chain') window.silverChainsLooted = 0;
        if (item.type === 'skis' || item.type === 'poles') window.skiersHit = 0;
      }
    });

    if (totalGain > 0) {
      SoundEngine.playCashRegister();
      const newCash = addAlpineCash(totalGain);
      setCash(newCash);
      setMsg(`Liquidated all contraband loot for +$${totalGain.toLocaleString()}!`);
      setTimeout(() => setMsg(''), 3000);
    }
  };

  const handleBuy = (item) => {
    if (cash < item.price) {
      setMsg(`Insufficient Alpine Cash! Need $${(item.price - cash).toLocaleString()} more.`);
      setTimeout(() => setMsg(''), 2500);
      return;
    }

    if (item.id === 'nitro_canister') {
      window.playerNitroCharges = (window.playerNitroCharges || 0) + 1;
      setNitroCount(window.playerNitroCharges);
    } else if (item.id === 'tungsten_edges') {
      if (window.hasTungstenEdges) return;
      window.hasTungstenEdges = true;
      localStorage.setItem('snowboard_tungsten_edges', 'true');
      setHasTungsten(true);
    } else if (item.id === 'radio_scrambler') {
      if (window.hasRadioScrambler) return;
      window.hasRadioScrambler = true;
      localStorage.setItem('snowboard_radio_scrambler', 'true');
      setHasScrambler(true);
    } else if (item.id === 'patrol_bribe') {
      if (typeof window.clearWantedLevel === 'function') {
        window.clearWantedLevel();
      } else {
        window.wantedStars = 0;
      }
    }

    SoundEngine.playCashRegister();
    const newCash = addAlpineCash(-item.price);
    setCash(newCash);
    setMsg(`Purchased ${item.name}!`);
    setTimeout(() => setMsg(''), 2500);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(5, 7, 15, 0.88)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999,
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      color: '#f8fafc'
    }}>
      <div style={{
        width: '920px',
        maxWidth: '95vw',
        maxHeight: '90vh',
        background: 'linear-gradient(145deg, #0f172a, #090d16)',
        border: '1px solid #f59e0b',
        boxShadow: '0 0 40px rgba(245, 158, 11, 0.25)',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 28px',
          borderBottom: '1px solid rgba(245, 158, 11, 0.2)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(0,0,0,0.3)'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '28px' }}>🏔️</span>
              <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, letterSpacing: '1px', color: '#fbbf24' }}>
                BACKCOUNTRY BLACK MARKET & PAWN
              </h2>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
              Fence stolen tourist jewelry, upgrade illicit nitrous hardware, bribe mountain patrol.
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#f59e0b', fontWeight: 700 }}>
              Alpine Bankroll
            </div>
            <div style={{ fontSize: '26px', fontWeight: 900, color: '#10b981', textShadow: '0 0 12px rgba(16, 185, 129, 0.4)' }}>
              ${cash.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Status Notification */}
        {msg && (
          <div style={{
            background: 'linear-gradient(90deg, #d97706, #b45309)',
            color: '#fff',
            padding: '10px 20px',
            textAlign: 'center',
            fontWeight: 700,
            fontSize: '14px',
            letterSpacing: '0.5px'
          }}>
            {msg}
          </div>
        )}

        {/* Main Content Columns */}
        <div style={{ display: 'flex', flex: 1, overflowY: 'auto', padding: '24px', gap: '24px' }}>
          {/* Left: Pawn Hot Goods */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: '#cbd5e1', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>💰</span> FENCE STOLEN LOOT
              </h3>
              <button
                onClick={handlePawnAll}
                style={{
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  border: 'none',
                  color: '#000',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  fontWeight: 800,
                  fontSize: '12px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(245, 158, 11, 0.3)'
                }}
              >
                PAWN ALL LOOT
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {lootItems.map((item) => (
                <div
                  key={item.type}
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '10px',
                    padding: '12px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '24px' }}>{item.icon}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px' }}>{item.name}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        Pawn Value: <strong style={{ color: '#10b981' }}>${item.price.toLocaleString()}</strong> each • In stash: <strong style={{ color: '#fbbf24' }}>{item.qty}</strong>
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={item.qty <= 0}
                    onClick={() => handlePawnItem(item)}
                    style={{
                      background: item.qty > 0 ? '#1e293b' : 'rgba(255,255,255,0.04)',
                      border: item.qty > 0 ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.1)',
                      color: item.qty > 0 ? '#fbbf24' : '#475569',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      cursor: item.qty > 0 ? 'pointer' : 'not-allowed',
                      fontSize: '13px'
                    }}
                  >
                    Sell (+${item.price.toLocaleString()})
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Black Market Hardware & Perks */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', color: '#cbd5e1', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>⚙️</span> CONTRABAND HARDWARE & UPGRADES
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {UPGRADE_ITEMS.map((upg) => {
                const isOwned = (upg.id === 'tungsten_edges' && hasTungsten) || (upg.id === 'radio_scrambler' && hasScrambler);
                return (
                  <div
                    key={upg.id}
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ maxWidth: '65%' }}>
                      <div style={{ fontWeight: 700, fontSize: '14px', color: '#f8fafc' }}>
                        {upg.name} {upg.id === 'nitro_canister' && <span style={{ color: '#38bdf8', fontSize: '12px' }}>({nitroCount} ready)</span>}
                      </div>
                      <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px', lineHeight: '1.4' }}>
                        {upg.desc}
                      </div>
                    </div>
                    <button
                      disabled={isOwned || cash < upg.price}
                      onClick={() => handleBuy(upg)}
                      style={{
                        background: isOwned ? 'rgba(34, 197, 94, 0.2)' : cash >= upg.price ? 'linear-gradient(135deg, #10b981, #059669)' : 'rgba(255,255,255,0.04)',
                        border: isOwned ? '1px solid #22c55e' : cash >= upg.price ? 'none' : '1px solid rgba(255,255,255,0.1)',
                        color: isOwned ? '#86efac' : cash >= upg.price ? '#fff' : '#64748b',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        fontWeight: 800,
                        cursor: (!isOwned && cash >= upg.price) ? 'pointer' : 'not-allowed',
                        fontSize: '13px',
                        boxShadow: (!isOwned && cash >= upg.price) ? '0 2px 10px rgba(16, 185, 129, 0.3)' : 'none'
                      }}
                    >
                      {isOwned ? 'INSTALLED' : '$' + upg.price.toLocaleString()}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer controls */}
        <div style={{
          padding: '16px 28px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(0,0,0,0.2)'
        }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>
            Shortcut: Press <kbd style={{ background: '#1e293b', padding: '2px 6px', borderRadius: '4px', color: '#f1f5f9' }}>U</kbd> or <kbd style={{ background: '#1e293b', padding: '2px 6px', borderRadius: '4px', color: '#f1f5f9' }}>ESC</kbd> to toggle Black Market
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#334155',
              border: 'none',
              color: '#fff',
              padding: '8px 24px',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            RESUME RIDE
          </button>
        </div>
      </div>
    </div>
  );
}
