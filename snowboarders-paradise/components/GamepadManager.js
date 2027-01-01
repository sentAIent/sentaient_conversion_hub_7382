import React, { useState, useEffect, useRef } from 'react';
import { SoundEngine } from './SoundEngine';

// Global Gamepad & Touch Input State
if (typeof window !== 'undefined') {
  window.gamepadState = {
    left: false,
    right: false,
    forward: false,
    backward: false,
    jump: false,
    grab: false,
    melee: false,
    throwProjectile: false,
    nitro: false,
    dodge: false,
  };
}

export function GamepadManager() {
  const [controllerName, setControllerName] = useState(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [touchEnabled, setTouchEnabled] = useState(false);
  const joyStartRef = useRef(null);
  const [joyPos, setJoyPos] = useState({ x: 0, y: 0 });
  const [isDraggingJoy, setIsDraggingJoy] = useState(false);

  // Detect Touch Device (Only enable on actual mobile screens to avoid desktop action dock collision)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasTouch = (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && window.innerWidth <= 768;
      setIsTouchDevice(hasTouch);
      if (hasTouch) setTouchEnabled(true);
    }
  }, []);

  // HTML5 Gamepad API Loop
  useEffect(() => {
    let animId;
    const pollGamepad = () => {
      if (typeof navigator !== 'undefined' && navigator.getGamepads) {
        const gamepads = navigator.getGamepads();
        let activePad = null;
        for (let i = 0; i < gamepads.length; i++) {
          if (gamepads[i] && gamepads[i].connected) {
            activePad = gamepads[i];
            break;
          }
        }

        if (activePad) {
          if (!controllerName) setControllerName(activePad.id);
          const axes = activePad.axes || [];
          const buttons = activePad.buttons || [];

          // Left Stick (Deadzone 0.18)
          const axisX = axes[0] || 0;
          const axisY = axes[1] || 0;
          const dpadLeft = buttons[14] && buttons[14].pressed;
          const dpadRight = buttons[15] && buttons[15].pressed;
          const dpadUp = buttons[12] && buttons[12].pressed;
          const dpadDown = buttons[13] && buttons[13].pressed;

          window.gamepadState.left = axisX < -0.22 || dpadLeft;
          window.gamepadState.right = axisX > 0.22 || dpadRight;
          window.gamepadState.forward = axisY < -0.22 || dpadUp;
          window.gamepadState.backward = axisY > 0.22 || dpadDown;

          // Action Buttons
          // 0: A (Xbox) / Cross (PS)
          // 1: B (Xbox) / Circle (PS)
          // 2: X (Xbox) / Square (PS)
          // 3: Y (Xbox) / Triangle (PS)
          window.gamepadState.jump = Boolean(buttons[0] && buttons[0].pressed);
          window.gamepadState.grab = Boolean(buttons[1] && buttons[1].pressed);
          window.gamepadState.melee = Boolean(buttons[2] && buttons[2].pressed);
          window.gamepadState.throwProjectile = Boolean(buttons[3] && buttons[3].pressed);
          window.gamepadState.nitro = Boolean((buttons[7] && buttons[7].pressed) || (buttons[5] && buttons[5].pressed));
          window.gamepadState.dodge = Boolean(buttons[4] && buttons[4].pressed);
        } else if (controllerName) {
          setControllerName(null);
        }
      }
      animId = requestAnimationFrame(pollGamepad);
    };

    animId = requestAnimationFrame(pollGamepad);

    const onConnect = (e) => {
      setControllerName(e.gamepad.id);
      SoundEngine.triggerHaptic('medium', 150);
    };
    const onDisconnect = () => {
      setControllerName(null);
    };

    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, [controllerName]);

  // Touch Virtual Joystick Handlers
  const handleTouchStartJoy = (e) => {
    const touch = e.touches[0];
    joyStartRef.current = { x: touch.clientX, y: touch.clientY };
    setIsDraggingJoy(true);
  };

  const handleTouchMoveJoy = (e) => {
    if (!joyStartRef.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - joyStartRef.current.x;
    const dy = touch.clientY - joyStartRef.current.y;
    const dist = Math.hypot(dx, dy);
    const maxRadius = 45;
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const clampedX = Math.cos(angle) * clampedDist;
    const clampedY = Math.sin(angle) * clampedDist;
    setJoyPos({ x: clampedX, y: clampedY });

    // Map to gamepad/touch states
    window.gamepadState.left = clampedX < -12;
    window.gamepadState.right = clampedX > 12;
    window.gamepadState.forward = clampedY < -12;
    window.gamepadState.backward = clampedY > 12;
  };

  const handleTouchEndJoy = () => {
    joyStartRef.current = null;
    setIsDraggingJoy(false);
    setJoyPos({ x: 0, y: 0 });
    window.gamepadState.left = false;
    window.gamepadState.right = false;
    window.gamepadState.forward = false;
    window.gamepadState.backward = false;
  };

  return (
    <>
      {/* 1. Gamepad Connection Status Pill */}
      {controllerName && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 99997,
          background: 'rgba(15, 23, 42, 0.88)',
          border: '1.5px solid #22c55e',
          borderRadius: '20px',
          padding: '6px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          color: '#ffffff',
          fontSize: '11px',
          fontWeight: 800,
          boxShadow: '0 0 15px rgba(34, 197, 94, 0.4)',
          pointerEvents: 'none'
        }}>
          <span style={{ fontSize: '14px' }}>🎮</span>
          <span>{controllerName.slice(0, 24)}... (ACTIVE)</span>
        </div>
      )}

      {/* 2. Virtual Touch Controls for Mobile / Tablets */}
      {touchEnabled && (
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          top: 0,
          pointerEvents: 'none',
          zIndex: 99996,
          userSelect: 'none'
        }}>
          {/* Left Joystick Area */}
          <div
            onTouchStart={handleTouchStartJoy}
            onTouchMove={handleTouchMoveJoy}
            onTouchEnd={handleTouchEndJoy}
            style={{
              position: 'absolute',
              bottom: '40px',
              left: '40px',
              width: '120px',
              height: '120px',
              borderRadius: '60px',
              background: 'rgba(15, 23, 42, 0.55)',
              border: '2px solid rgba(56, 189, 248, 0.6)',
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {/* Joystick Knob */}
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '25px',
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.8)',
              transform: `translate(${joyPos.x}px, ${joyPos.y}px)`,
              transition: isDraggingJoy ? 'none' : 'transform 0.15s ease-out'
            }} />
          </div>

          {/* Right Action Buttons */}
          <div style={{
            position: 'absolute',
            bottom: '40px',
            right: '40px',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 64px)',
            gap: '12px',
            pointerEvents: 'auto'
          }}>
            {/* Jump Button */}
            <button
              onTouchStart={() => { window.gamepadState.jump = true; SoundEngine.triggerHaptic('light', 60); }}
              onTouchEnd={() => { window.gamepadState.jump = false; }}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '32px',
                background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                border: '2px solid #86efac',
                color: '#fff',
                fontSize: '12px',
                fontWeight: 900,
                cursor: 'pointer'
              }}
            >
              JUMP
            </button>

            {/* Melee Smack Button */}
            <button
              onTouchStart={() => { window.gamepadState.melee = true; SoundEngine.triggerHaptic('medium', 100); }}
              onTouchEnd={() => { window.gamepadState.melee = false; }}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '32px',
                background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                border: '2px solid #fca5a5',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 900,
                cursor: 'pointer'
              }}
            >
              SMACK
            </button>

            {/* Snowball Button */}
            <button
              onTouchStart={() => { window.gamepadState.throwProjectile = true; SoundEngine.triggerHaptic('light', 60); }}
              onTouchEnd={() => { window.gamepadState.throwProjectile = false; }}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '32px',
                background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
                border: '2px solid #7dd3fc',
                color: '#fff',
                fontSize: '10px',
                fontWeight: 900,
                cursor: 'pointer'
              }}
            >
              SNOWBALL
            </button>

            {/* Grab Button */}
            <button
              onTouchStart={() => { window.gamepadState.grab = true; }}
              onTouchEnd={() => { window.gamepadState.grab = false; }}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '32px',
                background: 'linear-gradient(135deg, #a855f7, #9333ea)',
                border: '2px solid #d8b4fe',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 900,
                cursor: 'pointer'
              }}
            >
              GRAB
            </button>

            {/* GTA Unstrap / Brawl Toggle Button */}
            <button
              onClick={() => {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
                SoundEngine.triggerHaptic('heavy', 120);
              }}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '32px',
                background: 'linear-gradient(135deg, #f59e0b, #b45309)',
                border: '2px solid #fde68a',
                color: '#fff',
                fontSize: '10px',
                fontWeight: 900,
                cursor: 'pointer'
              }}
            >
              FIGHT
            </button>
          </div>
        </div>
      )}
    </>
  );
}
