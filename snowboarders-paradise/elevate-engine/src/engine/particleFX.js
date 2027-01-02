// Zero-GC Pooled Volumetric Powder Plumes, Ambient Spindrift & Brawl Impact FX
import * as THREE from 'three';

function createSoftPlumeTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  const g = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.48);
  g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, 'rgba(235,246,255,0.68)');
  g.addColorStop(0.7, 'rgba(204,228,252,0.22)');
  g.addColorStop(1.0, 'rgba(204,228,252,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = size * 0.16;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    const pg = ctx.createRadialGradient(px, py, 0, px, py, size * 0.22);
    pg.addColorStop(0, 'rgba(255,255,255,0.3)');
    pg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

export function createParticleFX(scene, maxCount = 1800) {
  const tex = createSoftPlumeTexture(128);
  const positions = new Float32Array(maxCount * 3);
  const colors = new Float32Array(maxCount * 3);
  const vel = new Float32Array(maxCount * 3);
  const life = new Float32Array(maxCount);
  const maxLife = new Float32Array(maxCount);

  for (let i = 0; i < maxCount; i++) {
    positions[i * 3 + 1] = -9999;
    life[i] = 0;
    maxLife[i] = 1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.56,
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  // Ambient falling alpine diamond-dust snowflakes around player
  const snowCount = 550;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 90;
    snowPos[i * 3 + 1] = Math.random() * 40;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ size: 0.42, map: tex, color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })
  );
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // Impact shockwave rings for punches / board smashes / stomps
  const ringGroup = new THREE.Group();
  scene.add(ringGroup);
  const rings = [];
  const tmpColor = new THREE.Color();
  let cursor = 0;

  function emit(x, y, z, vx, vy, vz, duration = 0.75, colorHex = 0xf4f9ff) {
    const i = cursor;
    cursor = (cursor + 1) % maxCount;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    vel[i * 3] = vx;
    vel[i * 3 + 1] = vy;
    vel[i * 3 + 2] = vz;
    life[i] = duration;
    maxLife[i] = duration;
    tmpColor.setHex(colorHex);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  function emitPowderSpray(x, y, z, heading, intensity = 1, count = 4, leanDir = 0) {
    const backX = -Math.sin(heading);
    const backZ = -Math.cos(heading);
    const sideX = Math.cos(heading);
    const sideZ = -Math.sin(heading);
    for (let i = 0; i < count; i++) {
      // Spray strictly low & outward off the active carving edge — NEVER straight up between camera & board!
      const edgeSign = leanDir !== 0 ? -Math.sign(leanDir) : (i % 2 === 0 ? 1 : -1);
      const latOut = edgeSign * (1.25 + Math.random() * (1.9 + intensity * 1.4));
      const lift = 0.25 + Math.random() * (0.55 + intensity * 0.35);
      emit(
        x + sideX * edgeSign * (0.38 + Math.random() * 0.32),
        y + 0.04 + Math.random() * 0.12,
        z + sideZ * edgeSign * (0.38 + Math.random() * 0.32),
        backX * (0.8 + intensity * 0.55) + sideX * latOut,
        lift,
        backZ * (0.8 + intensity * 0.55) + sideZ * latOut,
        0.22 + Math.random() * 0.14,
        0xf0f8ff
      );
    }
  }

  function emitBurst(x, y, z, colorHex = 0xf59e0b, count = 20, ring = true) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      emit(x, y, z, Math.cos(a) * spd, 2.2 + Math.random() * 5.2, Math.sin(a) * spd, 0.35 + Math.random() * 0.35, i % 3 === 0 ? colorHex : 0xffffff);
    }
    if (ring) {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.42, 20),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
      );
      mesh.position.set(x, y, z);
      mesh.rotation.x = -Math.PI / 2;
      ringGroup.add(mesh);
      rings.push({ mesh, age: 0, maxAge: 0.28 });
    }
  }

  function update(dt, playerPos) {
    for (let i = 0; i < maxCount; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      if (life[i] <= 0) {
        positions[i * 3 + 1] = -9999;
        continue;
      }
      positions[i * 3] += vel[i * 3] * dt;
      positions[i * 3 + 1] += vel[i * 3 + 1] * dt;
      positions[i * 3 + 2] += vel[i * 3 + 2] * dt;
      vel[i * 3 + 1] -= 7.8 * dt;
      vel[i * 3] *= 1 - dt * 1.4;
      vel[i * 3 + 2] *= 1 - dt * 1.4;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    // Keep falling snowflakes centered around rider
    for (let i = 0; i < snowCount; i++) {
      let x = snowPos[i * 3];
      let y = snowPos[i * 3 + 1] - (2.4 + (i % 5) * 0.5) * dt;
      let z = snowPos[i * 3 + 2] - 2.6 * dt;
      if (y < playerPos.y - 12 || Math.abs(x - playerPos.x) > 48 || Math.abs(z - playerPos.z) > 48) {
        x = playerPos.x + (Math.random() - 0.5) * 86;
        y = playerPos.y + 10 + Math.random() * 28;
        z = playerPos.z + (Math.random() - 0.5) * 86;
      }
      snowPos[i * 3] = x;
      snowPos[i * 3 + 1] = y;
      snowPos[i * 3 + 2] = z;
    }
    snowGeo.attributes.position.needsUpdate = true;

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        ringGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        rings.splice(i, 1);
      } else {
        const t = r.age / r.maxAge;
        r.mesh.scale.setScalar(1 + t * 1.45);
        r.mesh.material.opacity = (1 - t) * 0.55;
      }
    }
  }

  function emitSparks(x, y, z, heading, count = 6) {
    const backX = -Math.sin(heading);
    const backZ = -Math.cos(heading);
    for (let i = 0; i < count; i++) {
      emit(
        x + (Math.random() - 0.5) * 0.25,
        y + 0.05,
        z + (Math.random() - 0.5) * 0.25,
        backX * (4 + Math.random() * 6) + (Math.random() - 0.5) * 4.5,
        1.5 + Math.random() * 3.8,
        backZ * (4 + Math.random() * 6) + (Math.random() - 0.5) * 4.5,
        0.18 + Math.random() * 0.14,
        i % 2 === 0 ? 0xfacc15 : 0xf97316
      );
    }
  }

  function emitStompCrater(x, y, z, impact = 1.0) {
    const n = Math.min(24, Math.max(8, Math.round(10 + impact * 10)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 1.8 + Math.random() * (2.6 + impact * 2.0);
      emit(
        x + Math.cos(a) * 0.4,
        y + 0.08,
        z + Math.sin(a) * 0.4,
        Math.cos(a) * spd,
        0.65 + Math.random() * (1.2 + impact * 0.8),
        Math.sin(a) * spd,
        0.28 + Math.random() * 0.22,
        0xf0f8ff
      );
    }
  }

  return { emitPowderSpray, emitBurst, emitSparks, emitStompCrater, update };
}
