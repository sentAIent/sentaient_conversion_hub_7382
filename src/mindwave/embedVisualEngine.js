function hexToRgb(hex, fallback = [45, 212, 191]) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function createMindWaveVisualState() {
  const stars = Array.from({ length: 110 }, (_, i) => ({
    angle: (i * 2.39996) % (Math.PI * 2),
    radius: 0.08 + ((i * 73) % 100) / 105,
    size: 0.8 + (i % 4) * 0.65,
    speed: 0.08 + (i % 7) * 0.025,
    twinkle: i * 1.13,
  }));

  const flakes = Array.from({ length: 48 }, (_, i) => ({
    x: ((i * 37) % 100) / 100,
    y: ((i * 61) % 100) / 100,
    size: 3 + (i % 5) * 2.2,
    speed: 0.04 + (i % 6) * 0.014,
    drift: (i % 9) * 0.7,
    spin: (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 4) * 0.2),
  }));

  const drops = Array.from({ length: 34 }, (_, i) => ({
    col: i,
    offset: (i * 0.37) % 1,
    speed: 0.25 + (i % 5) * 0.075,
    len: 7 + (i % 6) * 2,
  }));

  return { stars, flakes, drops };
}

function drawOcean(ctx, w, h, time, pulse, rgb) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040a18');
  bg.addColorStop(0.55, '#071b32');
  bg.addColorStop(1, '#04253d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Horizon glow
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.42, Math.max(w, h) * 0.52);
  glow.addColorStop(0, rgba(rgb, 0.28 + pulse * 0.22));
  glow.addColorStop(1, 'rgba(4, 10, 24, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const layers = 6;
  for (let l = 0; l < layers; l += 1) {
    const ratio = l / (layers - 1);
    const baseY = h * (0.46 + ratio * 0.42);
    const amp = (10 + ratio * 22) * (0.85 + pulse * 0.45);
    const freq = 0.011 + (1 - ratio) * 0.008;
    const speed = time * (0.7 + l * 0.26);

    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      const y =
        baseY +
        Math.sin(x * freq + speed) * amp +
        Math.cos(x * freq * 0.55 - speed * 0.7) * (amp * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = rgba(rgb, 0.1 + ratio * 0.18 + pulse * 0.05);
    ctx.fill();

    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const y =
        baseY +
        Math.sin(x * freq + speed) * amp +
        Math.cos(x * freq * 0.55 - speed * 0.7) * (amp * 0.45);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba([224, 247, 255], 0.16 + (1 - ratio) * 0.22 + pulse * 0.12);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function drawMatrix(ctx, w, h, time, pulse, rgb, visualState) {
  ctx.fillStyle = '#030812';
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, Math.max(w, h) * 0.58);
  glow.addColorStop(0, rgba(rgb, 0.18 + pulse * 0.2));
  glow.addColorStop(1, 'rgba(3, 8, 18, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const glyphs = 'MINDWAVE01∆ΘΑΒΓΦ';
  const colWidth = Math.max(18, Math.floor(w / 24));
  const cols = Math.min(visualState.drops.length, Math.max(12, Math.floor(w / colWidth)));

  ctx.font = `600 ${Math.max(11, Math.min(16, Math.floor(colWidth * 0.62)))}px ui-monospace, SFMono-Regular, monospace`;
  ctx.textAlign = 'center';

  for (let i = 0; i < cols; i += 1) {
    const d = visualState.drops[i];
    const x = i * colWidth + colWidth * 0.5;
    const headY = (((time * d.speed * (0.9 + pulse * 0.4) + d.offset) % 1.35) - 0.2) * h;

    for (let j = 0; j < d.len; j += 1) {
      const y = headY - j * colWidth * 0.85;
      if (y < -20 || y > h + 20) continue;
      const alpha = (1 - j / d.len) * (j === 0 ? 0.95 : 0.48 + pulse * 0.2);
      const ch = glyphs[(i * 7 + j + Math.floor(time * 3)) % glyphs.length];
      ctx.fillStyle = j === 0 ? rgba([236, 254, 255], alpha) : rgba(rgb, alpha);
      ctx.fillText(ch, x, y);
    }
  }
}

function drawMandala(ctx, w, h, time, pulse, rgb) {
  ctx.fillStyle = '#070516';
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const maxR = Math.min(w, h) * 0.42;

  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 1.45);
  halo.addColorStop(0, rgba(rgb, 0.34 + pulse * 0.25));
  halo.addColorStop(0.55, rgba(rgb, 0.1));
  halo.addColorStop(1, 'rgba(7, 5, 22, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(cx, cy);

  for (let ring = 0; ring < 4; ring += 1) {
    const petals = 8 + ring * 4;
    const r = maxR * (0.28 + ring * 0.22) * (0.94 + pulse * 0.12);
    const dir = ring % 2 === 0 ? 1 : -1;
    ctx.save();
    ctx.rotate(time * (0.12 + ring * 0.05) * dir);

    for (let p = 0; p < petals; p += 1) {
      ctx.save();
      ctx.rotate((p * Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.5, r * 0.16, r * 0.48, 0, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(rgb, 0.22 + (3 - ring) * 0.14 + pulse * 0.15);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, maxR * (0.16 + pulse * 0.06), 0, Math.PI * 2);
  ctx.fillStyle = rgba([255, 255, 255], 0.8 + pulse * 0.18);
  ctx.fill();
  ctx.restore();
}

function drawGalaxy(ctx, w, h, time, pulse, rgb, visualState) {
  ctx.fillStyle = '#030410';
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const maxR = Math.max(w, h) * 0.55;

  const nebula = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 0.85);
  nebula.addColorStop(0, rgba(rgb, 0.36 + pulse * 0.22));
  nebula.addColorStop(0.45, rgba([99, 102, 241], 0.18));
  nebula.addColorStop(1, 'rgba(3, 4, 16, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < visualState.stars.length; i += 1) {
    const s = visualState.stars[i];
    const angle = s.angle + time * s.speed + s.radius * 2.1;
    const dist = s.radius * maxR * (0.94 + pulse * 0.08);
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist * 0.68;
    const twinkle = 0.45 + 0.55 * Math.sin(time * 2.2 + s.twinkle);

    ctx.beginPath();
    ctx.arc(x, y, s.size * (0.9 + pulse * 0.35), 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? rgba(rgb, twinkle * 0.95) : rgba([241, 245, 249], twinkle * 0.9);
    ctx.fill();
  }
}

function drawSnowflake(ctx, w, h, time, pulse, rgb, visualState) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#070f21');
  bg.addColorStop(1, '#0b1e36');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.48, Math.max(w, h) * 0.55);
  glow.addColorStop(0, rgba(rgb, 0.24 + pulse * 0.18));
  glow.addColorStop(1, 'rgba(7, 15, 33, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < visualState.flakes.length; i += 1) {
    const f = visualState.flakes[i];
    const y = ((f.y + time * f.speed) % 1.12) * h - h * 0.06;
    const x = ((f.x + Math.sin(time * 0.7 + f.drift) * 0.045 + 1) % 1) * w;
    const r = f.size * (0.92 + pulse * 0.28);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * f.spin);
    ctx.strokeStyle = i % 2 === 0 ? rgba([224, 242, 254], 0.78) : rgba(rgb, 0.72);
    ctx.lineWidth = 1.25;
    for (let arm = 0; arm < 6; arm += 1) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFlow(ctx, w, h, time, pulse, rgb) {
  ctx.fillStyle = '#040914';
  ctx.fillRect(0, 0, w, h);

  const ribbons = 5;
  for (let i = 0; i < ribbons; i += 1) {
    const phase = i * 1.15;
    const yMid = h * (0.28 + i * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, yMid);
    for (let x = 0; x <= w; x += 14) {
      const y =
        yMid +
        Math.sin(x * 0.008 + time * (0.65 + i * 0.14) + phase) * (26 + pulse * 24) +
        Math.cos(x * 0.014 - time * 0.45 + phase) * 14;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 2 === 0 ? rgba(rgb, 0.3 + pulse * 0.25) : rgba([167, 139, 250], 0.24 + pulse * 0.18);
    ctx.lineWidth = 14 - i * 1.8 + pulse * 6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function renderMindWaveVisualFrame(ctx, width, height, opts = {}) {
  if (!ctx || width <= 0 || height <= 0) return;
  const visualId = String(opts.visualId || 'ocean').toLowerCase();
  const time = Number(opts.time) || 0;
  const beatSync = opts.beatSync !== false;
  const pulse = beatSync ? Math.max(0, Math.min(1, Number(opts.level) || 0)) : 0.18;
  const rgb = hexToRgb(opts.accentColor || '#2dd4bf');
  const visualState = opts.visualState || createMindWaveVisualState();

  ctx.clearRect(0, 0, width, height);

  switch (visualId) {
    case 'matrix':
      drawMatrix(ctx, width, height, time, pulse, rgb, visualState);
      break;
    case 'mandala':
      drawMandala(ctx, width, height, time, pulse, rgb);
      break;
    case 'galaxy':
      drawGalaxy(ctx, width, height, time, pulse, rgb, visualState);
      break;
    case 'snowflake':
      drawSnowflake(ctx, width, height, time, pulse, rgb, visualState);
      break;
    case 'flow':
      drawFlow(ctx, width, height, time, pulse, rgb);
      break;
    case 'ocean':
    default:
      drawOcean(ctx, width, height, time, pulse, rgb);
      break;
  }
}
