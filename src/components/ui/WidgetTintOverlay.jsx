import React, { useEffect, useState } from 'react';

function hexToRgba(hex, alpha) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(96, 169, 255, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function shouldAvoidBlendMode() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR/i.test(ua);
  return isIOS || isAndroid || isSafari;
}

export default function WidgetTintOverlay({
  effectiveTint,
  roundedClass = 'rounded-2xl',
  testId = undefined,
}) {
  const active = Boolean(effectiveTint?.active);
  const isRainbow = Boolean(active && effectiveTint?.rainbow);
  const [hue, setHue] = useState(212.5);
  const [avoidBlend] = useState(() => shouldAvoidBlendMode());

  useEffect(() => {
    if (!isRainbow) return undefined;
    let current = 212.5;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      current = (current + 2.4) % 360;
      setHue(current);
    }, 80);
    return () => window.clearInterval(id);
  }, [isRainbow]);

  if (!active) return null;

  const intensity = Math.max(0.05, Math.min(1, Number(effectiveTint.intensity) || 0.55));
  const blend = effectiveTint.blend || 'color';
  const colorAt = (alpha) =>
    isRainbow ? `hsla(${hue.toFixed(1)}, 95%, 60%, ${alpha})` : hexToRgba(effectiveTint.color, alpha);

  let style = {};
  if (blend === 'ambient') {
    style = {
      background: `radial-gradient(circle at 50% 35%, ${colorAt(Math.min(0.6, intensity * 0.42))} 0%, ${colorAt(Math.min(0.42, intensity * 0.2))} 100%)`,
    };
  } else if (avoidBlend) {
    style = {
      backgroundColor: colorAt(Math.min(0.45, intensity * 0.36)),
    };
  } else {
    style = {
      backgroundColor: colorAt(intensity),
      mixBlendMode: blend === 'soft-light' ? 'soft-light' : 'color',
    };
  }

  return (
    <div
      aria-hidden="true"
      data-testid={testId}
      data-widget-tint-active="true"
      data-widget-tint-mode={effectiveTint.mode}
      data-widget-tint-blend={blend}
      className={`pointer-events-none absolute inset-0 z-30 ${roundedClass}`}
      style={style}
    />
  );
}
