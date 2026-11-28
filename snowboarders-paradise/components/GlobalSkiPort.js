import React, { useState, useEffect } from 'react';
import { SoundEngine } from './SoundEngine';

export const CONTINENTAL_DESTINATIONS = [
  { id: 'alaska', name: 'North America: Chugach Massif, Alaska', code: 'ANC', flag: '🇺🇸', stamp: 'ALASKA HELI-WILDERNESS 49TH STATE' },
  { id: 'zermatt', name: 'Europe: Matterhorn Glacier, Switzerland', code: 'ZRH', flag: '🇨🇭', stamp: 'VALAIS ALPINE CROSSING 3,883M' },
  { id: 'japan', name: 'Asia: Niseko & Hakuba Volcanoes, Japan', code: 'CTS', flag: '🇯🇵', stamp: 'HOKKAIDO DEEP POWDER PATROL' },
  { id: 'chile', name: 'South America: Portillo & Andes Couloirs', code: 'SCL', flag: '🇨🇱', stamp: 'CENTRAL ANDES 4,500M COULOIRS' },
  { id: 'nz', name: 'Oceania: Mount Cook Aoraki & Harris Heli', code: 'ZQN', flag: '🇳🇿', stamp: 'SOUTHERN ALPS HELI-DROP ZONE' },
  { id: 'atlas', name: 'Africa: Mount Toubkal 4,167m, Morocco', code: 'RAK', flag: '🇲🇦', stamp: 'HIGH ATLAS EXPEDITION CHUTES' },
  { id: 'antarctica', name: 'Antarctica: Mount Vinson & Polar Ice', code: 'BEE', flag: '🇦🇶', stamp: 'POLAR ICE SHELF DEEP WILDERNESS' }
];

export function GlobalSkiPort() {
  return null; // 3D representation handled within Base Village terminal
}

export function GlobalSkiPortHUD({ isOpen, onClose, onSelectDestination }) {
  const [selectedContinent, setSelectedContinent] = useState(CONTINENTAL_DESTINATIONS[0]);
  const [inFlight, setInFlight] = useState(false);
  const [flightAlt, setFlightAlt] = useState(38000);
  const [passportStamps, setPassportStamps] = useState(['alaska', 'zermatt', 'japan']);

  useEffect(() => {
    if (inFlight) {
      window.activeTransit = {
        type: 'GLOBAL_FLIGHT',
        label: `FLIGHT TO ${selectedContinent.code}`,
        isActive: true,
        skip: () => {
          // Fast-forward to arrival
          SoundEngine.playSkiPlaneLanding?.();
          setInFlight(false);
          if (onSelectDestination) {
            onSelectDestination(selectedContinent.id);
          }
          if (window.showBanner) {
            window.showBanner(`🛬 ARRIVAL: WELCOME TO ${selectedContinent.name.toUpperCase()}!`);
          }
          if (window.addPoints) window.addPoints(5000);
        }
      };
    } else {
      if (window.activeTransit && window.activeTransit.type === 'GLOBAL_FLIGHT') {
        window.activeTransit = null;
      }
    }
  }, [inFlight, selectedContinent]);

  const handleDepartFlight = () => {
    SoundEngine.playPassportStamp?.();
    SoundEngine.triggerHaptic?.('heavy', 90);
    setPassportStamps(prev => Array.from(new Set([...prev, selectedContinent.id])));

    if (window.showBanner) {
      window.showBanner(`🌐 BOARDING EXPEDITION CHARTER TO ${selectedContinent.code} (${selectedContinent.name})`);
    }

    setInFlight(true);
    if (onClose) onClose();

    // Auto complete after 15s if not skipped
    setTimeout(() => {
      if (window.activeTransit && window.activeTransit.type === 'GLOBAL_FLIGHT') {
        window.activeTransit.skip();
      }
    }, 15000);
  };

  return (
    <>
      {/* In-Flight Trans-Oceanic Cruise Telemetry Widget */}
      {inFlight && (
        <div style={{
          position: 'fixed',
          top: '90px',
          right: '24px',
          background: 'rgba(9, 14, 26, 0.95)',
          border: '2px solid #38bdf8',
          borderRadius: '14px',
          padding: '14px 20px',
          color: '#fff',
          fontFamily: 'monospace',
          zIndex: 99990,
          boxShadow: '0 0 35px rgba(56, 189, 248, 0.45)',
          minWidth: '240px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#38bdf8' }}>GLOBAL CHARTER</span>
            <span style={{ fontSize: '9px', background: '#0284c7', padding: '2px 6px', borderRadius: '4px' }}>CRUISING</span>
          </div>

          <div style={{ marginTop: '8px' }}>
            <div style={{ fontSize: '10px', color: '#94a3b8' }}>DESTINATION VECTOR</div>
            <div style={{ fontSize: '14px', fontWeight: 900, color: '#f8fafc' }}>{selectedContinent.name}</div>
          </div>

          <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#cbd5e1' }}>
            <span>ALT: {flightAlt} FT</span>
            <span>MACH 0.84</span>
          </div>
        </div>
      )}

      {/* Global Ski-Port Departure & Passport Lounge Modal */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(5, 10, 20, 0.88)',
          backdropFilter: 'blur(10px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, #0f1c30, #070d18)',
            border: '2px solid #38bdf8',
            borderRadius: '20px',
            width: '840px',
            maxWidth: '95vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), 0 0 40px rgba(56, 189, 248, 0.35)',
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
              background: 'rgba(56, 189, 248, 0.08)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ fontSize: '32px' }}>🌐</span>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, letterSpacing: '1px', color: '#38bdf8' }}>
                    GLOBAL EXPEDITION SKI-PORT & PASSPORT LOUNGE
                  </h2>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    7-Continent Intercontinental Transit • Board Quiver Cargo • Visa Stamps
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

            {/* Destinations & Passport View */}
            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px' }}>
                {CONTINENTAL_DESTINATIONS.map(dest => {
                  const isSelected = selectedContinent.id === dest.id;
                  const isStamped = passportStamps.includes(dest.id);
                  return (
                    <div
                      key={dest.id}
                      onClick={() => setSelectedContinent(dest)}
                      style={{
                        background: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                        border: isSelected ? '2px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '12px',
                        padding: '16px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '22px' }}>{dest.flag}</span>
                          <span style={{
                            background: '#1e293b',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 900,
                            color: '#38bdf8'
                          }}>
                            {dest.code}
                          </span>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '13px', color: '#f8fafc', marginTop: '10px' }}>
                          {dest.name}
                        </div>
                      </div>

                      <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{
                          fontSize: '10px',
                          color: isStamped ? '#10b981' : '#64748b',
                          fontWeight: 800
                        }}>
                          {isStamped ? '✓ VISA STAMPED' : 'UNSTAMPED'}
                        </span>
                        {isSelected && (
                          <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 900 }}>SELECTED</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Board Quiver Cargo Luggage Check */}
              <div style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <span style={{ fontSize: '28px' }}>🧳</span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '14px', color: '#f8fafc' }}>
                      PADDED MULTI-BOARD ROLLER BAG CHECK
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                      Board quiver, avalanche beacons, and hot-wax kit stowed for international transit.
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleDepartFlight}
                  style={{
                    background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                    border: 'none',
                    color: '#fff',
                    padding: '12px 24px',
                    borderRadius: '10px',
                    fontWeight: 900,
                    fontSize: '12px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 15px rgba(2, 132, 199, 0.4)'
                  }}
                >
                  STAMP VISA & DEPART ✈️
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
