import * as THREE from 'three';

export const DEFAULT_ARENA_BOUNDS = Object.freeze({
  minX: -620,
  maxX: 620,
  minY: -220,
  maxY: 130,
  minZ: -520,
  maxZ: 360,
});

export function clampDelta(delta) {
  if (!Number.isFinite(delta) || delta <= 0) return 0;
  return Math.min(delta, 0.05);
}

export function computeArenaReturnForce(pos, outForce, bounds = DEFAULT_ARENA_BOUNDS) {
  let fx = 0;
  let fy = 0;
  let fz = 0;

  if (pos.x < bounds.minX) fx = (bounds.minX - pos.x) * 3.2;
  else if (pos.x > bounds.maxX) fx = (bounds.maxX - pos.x) * 3.2;

  if (pos.y < bounds.minY) fy = (bounds.minY - pos.y) * 3.6;
  else if (pos.y > bounds.maxY) fy = (bounds.maxY - pos.y) * 3.6;

  if (pos.z < bounds.minZ) fz = (bounds.minZ - pos.z) * 3.2;
  else if (pos.z > bounds.maxZ) fz = (bounds.maxZ - pos.z) * 3.2;

  if (outForce && typeof outForce.set === 'function') {
    outForce.set(fx, fy, fz);
    return outForce;
  }
  return { x: fx, y: fy, z: fz };
}

export function mergeGeometries(geometries) {
  const parts = geometries.filter(Boolean).map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    // Keep normals unit-length even after non-uniform scaling
    const nAttr = g.getAttribute('normal');
    for (let i = 0; i < nAttr.count; i += 1) {
      const nx = nAttr.getX(i);
      const ny = nAttr.getY(i);
      const nz = nAttr.getZ(i);
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) {
        nAttr.setXYZ(i, nx / len, ny / len, nz / len);
      } else {
        nAttr.setXYZ(i, 0, 1, 0);
      }
    }
    raw.dispose();
    return g;
  });

  let totalVertices = 0;
  for (const part of parts) {
    totalVertices += part.getAttribute('position').count;
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);

  let offset = 0;
  for (const part of parts) {
    const pArr = part.getAttribute('position').array;
    const nArr = part.getAttribute('normal').array;
    positions.set(pArr, offset);
    normals.set(nArr, offset);
    offset += pArr.length;
    part.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

function makeWingShape(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}

function extrudeFlatWing(points, thickness = 0.08, yOffset = 0) {
  const geo = new THREE.ExtrudeGeometry(makeWingShape(points), {
    steps: 1,
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  // Lay shape flat in the X-Z plane (Shape Y becomes -Z forward)
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yOffset - thickness * 0.5, 0);
  return geo;
}

export function buildStarfighterGeometry(type = 'interceptor') {
  const parts = [];

  if (type === 'interceptor') {
    // Sleek Vanguard Interceptor facing -Z
    const nose = new THREE.ConeGeometry(0.28, 1.55, 6);
    nose.rotateX(-Math.PI / 2);
    nose.scale(1.0, 0.58, 1.0);
    nose.translate(0, 0.02, -0.78);
    parts.push(nose);

    const fuselage = new THREE.BoxGeometry(0.46, 0.24, 1.15);
    fuselage.translate(0, 0, 0.35);
    parts.push(fuselage);

    // Raised cockpit canopy ridge
    const canopy = new THREE.SphereGeometry(0.2, 8, 6);
    canopy.scale(0.85, 0.62, 1.9);
    canopy.translate(0, 0.16, -0.18);
    parts.push(canopy);

    // Swept-back delta wings (symmetrical left/right pair)
    const wingShape = extrudeFlatWing(
      [
        [0.18, 0.28],
        [1.45, -0.72],
        [1.22, -0.95],
        [0.2, -0.58],
      ],
      0.07,
      -0.02
    );
    const wingLeft = extrudeFlatWing(
      [
        [-0.18, 0.28],
        [-0.2, -0.58],
        [-1.22, -0.95],
        [-1.45, -0.72],
      ],
      0.07,
      -0.02
    );
    parts.push(wingShape, wingLeft);

    // Twin angled dorsal tail fins
    const finR = new THREE.BoxGeometry(0.06, 0.42, 0.56);
    finR.rotateZ(-0.34);
    finR.rotateX(0.18);
    finR.translate(0.32, 0.24, 0.68);
    parts.push(finR);

    const finL = new THREE.BoxGeometry(0.06, 0.42, 0.56);
    finL.rotateZ(0.34);
    finL.rotateX(0.18);
    finL.translate(-0.32, 0.24, 0.68);
    parts.push(finL);

    // Dual rear ion engine pods
    const podR = new THREE.CylinderGeometry(0.12, 0.16, 0.62, 8);
    podR.rotateX(Math.PI / 2);
    podR.translate(0.24, -0.02, 0.78);
    parts.push(podR);

    const podL = new THREE.CylinderGeometry(0.12, 0.16, 0.62, 8);
    podL.rotateX(Math.PI / 2);
    podL.translate(-0.24, -0.02, 0.78);
    parts.push(podL);

    // Wingtip laser barrels
    const gunR = new THREE.CylinderGeometry(0.03, 0.035, 0.72, 6);
    gunR.rotateX(Math.PI / 2);
    gunR.translate(1.26, -0.02, 0.55);
    parts.push(gunR);

    const gunL = new THREE.CylinderGeometry(0.03, 0.035, 0.72, 6);
    gunL.rotateX(Math.PI / 2);
    gunL.translate(-1.26, -0.02, 0.55);
    parts.push(gunL);
  } else if (type === 'viper') {
    // Aggressive Crimson Viper with forward-swept scythe wings facing -Z
    const nose = new THREE.ConeGeometry(0.32, 1.35, 4);
    nose.rotateY(Math.PI / 4);
    nose.rotateX(-Math.PI / 2);
    nose.scale(1.15, 0.52, 1.0);
    nose.translate(0, 0, -0.68);
    parts.push(nose);

    const spine = new THREE.BoxGeometry(0.54, 0.28, 1.25);
    spine.translate(0, 0.03, 0.26);
    parts.push(spine);

    // Central plasma intake hood
    const intake = new THREE.BoxGeometry(0.34, 0.2, 0.62);
    intake.translate(0, 0.16, -0.15);
    parts.push(intake);

    // Forward-swept scythe wings
    const wingR = extrudeFlatWing(
      [
        [0.24, 0.05],
        [1.48, 0.92],
        [1.24, 1.15],
        [0.24, -0.58],
      ],
      0.08,
      0.0
    );
    const wingL = extrudeFlatWing(
      [
        [-0.24, 0.05],
        [-0.24, -0.58],
        [-1.24, 1.15],
        [-1.48, 0.92],
      ],
      0.08,
      0.0
    );
    parts.push(wingR, wingL);

    // Twin rear thruster nacelles
    const nacelleR = new THREE.CylinderGeometry(0.14, 0.18, 0.72, 6);
    nacelleR.rotateX(Math.PI / 2);
    nacelleR.translate(0.34, -0.02, 0.74);
    parts.push(nacelleR);

    const nacelleL = new THREE.CylinderGeometry(0.14, 0.18, 0.72, 6);
    nacelleL.rotateX(Math.PI / 2);
    nacelleL.translate(-0.34, -0.02, 0.74);
    parts.push(nacelleL);

    // Canted vertical blade stabilizers
    const bladeR = new THREE.BoxGeometry(0.055, 0.44, 0.6);
    bladeR.rotateZ(0.42);
    bladeR.translate(0.42, 0.22, 0.52);
    parts.push(bladeR);

    const bladeL = new THREE.BoxGeometry(0.055, 0.44, 0.6);
    bladeL.rotateZ(-0.42);
    bladeL.translate(-0.42, 0.22, 0.52);
    parts.push(bladeL);
  } else {
    // Bulwark Capital Dreadnought facing -Z
    const hull = extrudeFlatWing(
      [
        [0, 1.95],
        [0.92, 0.55],
        [1.18, -0.9],
        [0.72, -1.6],
        [-0.72, -1.6],
        [-1.18, -0.9],
        [-0.92, 0.55],
      ],
      0.46,
      0
    );
    parts.push(hull);

    const upperDeck = extrudeFlatWing(
      [
        [0, 1.35],
        [0.58, 0.35],
        [0.7, -0.95],
        [-0.7, -0.95],
        [-0.58, 0.35],
      ],
      0.24,
      0.3
    );
    parts.push(upperDeck);

    // Dorsal command bridge tower
    const bridgeBase = new THREE.BoxGeometry(0.46, 0.38, 0.56);
    bridgeBase.translate(0, 0.54, 0.42);
    parts.push(bridgeBase);

    const bridgeHead = new THREE.BoxGeometry(0.68, 0.16, 0.3);
    bridgeHead.translate(0, 0.78, 0.38);
    parts.push(bridgeHead);

    // Flanking armored engine pods
    const engR = new THREE.CylinderGeometry(0.24, 0.28, 0.9, 8);
    engR.rotateX(Math.PI / 2);
    engR.translate(0.76, -0.02, 1.25);
    parts.push(engR);

    const engL = new THREE.CylinderGeometry(0.24, 0.28, 0.9, 8);
    engL.rotateX(Math.PI / 2);
    engL.translate(-0.76, -0.02, 1.25);
    parts.push(engL);

    const engC = new THREE.CylinderGeometry(0.28, 0.34, 0.95, 8);
    engC.rotateX(Math.PI / 2);
    engC.translate(0, -0.02, 1.32);
    parts.push(engC);
  }

  return mergeGeometries(parts);
}
