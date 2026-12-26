import React, { useEffect, useRef } from 'react';

const VFX_PALETTES = {
  roses: ['#e11d48', '#f43f5e', '#fb7185', '#fda4af', '#9f1239'],
  hearts: ['#f43f5e', '#ec4899', '#fb7185', '#f472b6', '#fecdd3'],
  fireworks: ['#fbbf24', '#f472b6', '#fb7185', '#fef08a', '#fda4af', '#f9a8d4'],
  sparkles: ['#fde68a', '#fbbf24', '#fff7ed', '#f9a8d4', '#fbcfe8'],
  champagne: ['#fef3c7', '#fde68a', '#fbbf24', '#fffbeb', '#f59e0b'],
  lanterns: ['#fb923c', '#fbbf24', '#fde68a', '#f97316', '#fff7ed'],
  confetti: ['#f43f5e', '#fbbf24', '#ec4899', '#a855f7', '#38bdf8', '#fde68a'],
  diamond: ['#f8fafc', '#e0f2fe', '#fbcfe8', '#fef08a', '#c4b5fd'],
};

function spawnParticlesForBurst(vfx, width, height) {
  const palette = VFX_PALETTES[vfx] || VFX_PALETTES.hearts;
  const count = vfx === 'fireworks' || vfx === 'confetti' ? 70 : vfx === 'lanterns' ? 22 : 42;
  const particles = [];

  for (let i = 0; i < count; i += 1) {
    const color = palette[Math.floor(Math.random() * palette.length)];
    if (vfx === 'fireworks') {
      const originX = (0.22 + (i % 3) * 0.28) * width;
      const originY = (0.2 + ((i % 2) * 0.18)) * height;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 4.2;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 3 + Math.random() * 4,
        life: 1,
        decay: 0.011 + Math.random() * 0.01,
        gravity: 0.045,
        rotation: 0,
        vr: 0,
        shape: 'circle',
        color,
      });
    } else if (vfx === 'roses') {
      particles.push({
        x: Math.random() * width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.3 + Math.random() * 1.8,
        size: 7 + Math.random() * 8,
        life: 1,
        decay: 0.0055 + Math.random() * 0.004,
        gravity: 0.008,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.08,
        shape: 'petal',
        color,
      });
    } else if (vfx === 'hearts') {
      particles.push({
        x: width * (0.15 + Math.random() * 0.7),
        y: height + 10 + Math.random() * 70,
        vx: (Math.random() - 0.5) * 1.1,
        vy: -(1.6 + Math.random() * 2.1),
        size: 8 + Math.random() * 11,
        life: 1,
        decay: 0.007 + Math.random() * 0.005,
        gravity: -0.006,
        rotation: (Math.random() - 0.5) * 0.35,
        vr: (Math.random() - 0.5) * 0.02,
        shape: 'heart',
        color,
      });
    } else if (vfx === 'lanterns') {
      particles.push({
        x: width * (0.1 + Math.random() * 0.8),
        y: height + 18 + Math.random() * 90,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(0.9 + Math.random() * 1.1),
        size: 10 + Math.random() * 10,
        life: 1,
        decay: 0.0048 + Math.random() * 0.003,
        gravity: -0.002,
        rotation: 0,
        vr: 0,
        shape: 'lantern',
        color,
      });
    } else if (vfx === 'champagne') {
      particles.push({
        x: width * (0.2 + Math.random() * 0.6),
        y: height + Math.random() * 50,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -(1.9 + Math.random() * 2.8),
        size: 3 + Math.random() * 6,
        life: 1,
        decay: 0.008 + Math.random() * 0.006,
        gravity: -0.01,
        rotation: 0,
        vr: 0,
        shape: 'bubble',
        color,
      });
    } else if (vfx === 'confetti') {
      particles.push({
        x: Math.random() * width,
        y: -15 - Math.random() * 100,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.8 + Math.random() * 2.6,
        size: 5 + Math.random() * 6,
        life: 1,
        decay: 0.006 + Math.random() * 0.004,
        gravity: 0.025,
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.16,
        shape: 'rect',
        color,
      });
    } else if (vfx === 'diamond') {
      particles.push({
        x: width * (0.15 + Math.random() * 0.7),
        y: height * (0.15 + Math.random() * 0.7),
        vx: (Math.random() - 0.5) * 1.6,
        vy: -0.4 - Math.random() * 1.4,
        size: 5 + Math.random() * 9,
        life: 1,
        decay: 0.0085 + Math.random() * 0.006,
        gravity: 0.005,
        rotation: Math.PI / 4,
        vr: (Math.random() - 0.5) * 0.06,
        shape: 'diamond',
        color,
      });
    } else {
      particles.push({
        x: width * (0.15 + Math.random() * 0.7),
        y: height * (0.15 + Math.random() * 0.7),
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.5 - Math.random() * 1.5,
        size: 3 + Math.random() * 6,
        life: 1,
        decay: 0.01 + Math.random() * 0.007,
        gravity: 0.008,
        rotation: 0,
        vr: 0.06,
        shape: 'star',
        color,
      });
    }
  }
  return particles;
}

function drawHeart(ctx, size) {
  ctx.beginPath();
  ctx.moveTo(0, size * 0.3);
  ctx.bezierCurveTo(-size * 0.55, -size * 0.35, -size, size * 0.25, 0, size * 0.85);
  ctx.bezierCurveTo(size, size * 0.25, size * 0.55, -size * 0.35, 0, size * 0.3);
  ctx.fill();
}

export default function MiAmorGiftVfxOverlay({ activeBurst = null }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!activeBurst || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(240, rect.width || canvas.parentElement?.clientWidth || 480);
    const height = Math.max(200, rect.height || canvas.parentElement?.clientHeight || 320);
    canvas.width = width;
    canvas.height = height;

    const spawned = spawnParticlesForBurst(activeBurst.vfx || 'hearts', width, height);
    particlesRef.current = [...particlesRef.current.slice(-80), ...spawned];

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const next = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rotation += p.vr;
        p.life -= p.decay;
        if (p.life <= 0) continue;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;

        if (p.shape === 'heart') {
          drawHeart(ctx, p.size);
        } else if (p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'lantern') {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.roundRect(-p.size * 0.45, -p.size * 0.6, p.size * 0.9, p.size * 1.15, 4);
          ctx.fill();
        } else if (p.shape === 'bubble') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = p.life * 0.28;
          ctx.fill();
        } else if (p.shape === 'rect') {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        } else if (p.shape === 'diamond') {
          ctx.shadowColor = '#fde68a';
          ctx.shadowBlur = 10;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
        } else if (p.shape === 'star') {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        next.push(p);
      }
      particlesRef.current = next;
      if (next.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeBurst?.nonce]);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      data-testid="mi-amor-vfx-overlay"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      {activeBurst && (
        <div
          key={activeBurst.nonce}
          className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-amber-300/50 bg-[#2a0c18]/90 px-4 py-1.5 text-xs font-semibold text-amber-100 shadow-lg backdrop-blur-md"
        >
          <span className="mr-1.5 text-base">{activeBurst.emoji}</span>
          <span>{activeBurst.label}</span>
        </div>
      )}
    </div>
  );
}
