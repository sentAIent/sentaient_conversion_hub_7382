import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';

const MAX_SEGMENTS = 350;

export function SnowDeformation() {
  const trenchMeshRef = useRef();
  const bermMeshRef = useRef();
  const segmentsRef = useRef([]);
  const lastAddPos = useRef(new THREE.Vector3());

  // Dual-rail 3D trench geometry (quad strip along left & right edges)
  const { trenchGeo, bermGeo } = useMemo(() => {
    // 4 vertices per segment (left trench, right trench, left berm, right berm)
    const tPositions = new Float32Array(MAX_SEGMENTS * 6 * 3);
    const bPositions = new Float32Array(MAX_SEGMENTS * 6 * 3);

    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(tPositions, 3));

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPositions, 3));

    return { trenchGeo: tGeo, bermGeo: bGeo };
  }, []);

  useFrame(() => {
    const player = (typeof window !== 'undefined' && window.playerWorldPos)
      ? window.playerWorldPos
      : null;

    if (!player || player.isAirborne || (player.speed || 0) < 3.0) return;

    // Check if player moved at least 0.8 units since last recorded trench segment
    const dx = player.x - lastAddPos.current.x;
    const dz = player.z - lastAddPos.current.z;
    const distSq = dx * dx + dz * dz;

    if (distSq > 0.64) {
      lastAddPos.current.set(player.x, player.y, player.z);

      const rotY = player.rotationY || 0;
      const boardWidth = 0.48;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);

      // Perpendicular lateral vector across snowboard deck
      const perpX = cosR;
      const perpZ = -sinR;

      // Left edge coordinate
      const lx = player.x + perpX * (boardWidth * 0.5);
      const lz = player.z + perpZ * (boardWidth * 0.5);
      const ly = getTerrainHeight(lx, lz);

      // Right edge coordinate
      const rx = player.x - perpX * (boardWidth * 0.5);
      const rz = player.z - perpZ * (boardWidth * 0.5);
      const ry = getTerrainHeight(rx, rz);

      // Center track
      const cy = getTerrainHeight(player.x, player.z);

      // Carve gouge depth (deeper during high speed and sharp turns)
      const carveFactor = Math.min(1.0, (player.speed || 10) / 70);
      const trenchDepth = 0.08 + carveFactor * 0.12;
      const bermHeight = 0.05 + carveFactor * 0.08;

      segmentsRef.current.push({
        left: new THREE.Vector3(lx, ly - trenchDepth, lz),
        right: new THREE.Vector3(rx, ry - trenchDepth, rz),
        center: new THREE.Vector3(player.x, cy - trenchDepth * 0.6, player.z),
        leftBerm: new THREE.Vector3(lx + perpX * 0.18, ly + bermHeight, lz + perpZ * 0.18),
        rightBerm: new THREE.Vector3(rx - perpX * 0.18, ry + bermHeight, rz - perpZ * 0.18),
      });

      // Keep within MAX_SEGMENTS
      if (segmentsRef.current.length > MAX_SEGMENTS) {
        segmentsRef.current.shift();
      }

      // Update 3D trench & berm meshes
      const segs = segmentsRef.current;
      if (segs.length > 1 && trenchMeshRef.current && bermMeshRef.current) {
        const tArr = trenchGeo.attributes.position.array;
        const bArr = bermGeo.attributes.position.array;
        let tIdx = 0;
        let bIdx = 0;

        for (let i = 0; i < segs.length - 1; i++) {
          const s0 = segs[i];
          const s1 = segs[i + 1];

          // Trench quad (2 triangles): s0.left -> s0.right -> s1.right and s0.left -> s1.right -> s1.left
          tArr[tIdx++] = s0.left.x;  tArr[tIdx++] = s0.left.y;  tArr[tIdx++] = s0.left.z;
          tArr[tIdx++] = s0.right.x; tArr[tIdx++] = s0.right.y; tArr[tIdx++] = s0.right.z;
          tArr[tIdx++] = s1.right.x; tArr[tIdx++] = s1.right.y; tArr[tIdx++] = s1.right.z;

          tArr[tIdx++] = s0.left.x;  tArr[tIdx++] = s0.left.y;  tArr[tIdx++] = s0.left.z;
          tArr[tIdx++] = s1.right.x; tArr[tIdx++] = s1.right.y; tArr[tIdx++] = s1.right.z;
          tArr[tIdx++] = s1.left.x;  tArr[tIdx++] = s1.left.y;  tArr[tIdx++] = s1.left.z;

          // Left Berm quad
          bArr[bIdx++] = s0.left.x;     bArr[bIdx++] = s0.left.y;     bArr[bIdx++] = s0.left.z;
          bArr[bIdx++] = s0.leftBerm.x; bArr[bIdx++] = s0.leftBerm.y; bArr[bIdx++] = s0.leftBerm.z;
          bArr[bIdx++] = s1.leftBerm.x; bArr[bIdx++] = s1.leftBerm.y; bArr[bIdx++] = s1.leftBerm.z;

          bArr[bIdx++] = s0.left.x;     bArr[bIdx++] = s0.left.y;     bArr[bIdx++] = s0.left.z;
          bArr[bIdx++] = s1.leftBerm.x; bArr[bIdx++] = s1.leftBerm.y; bArr[bIdx++] = s1.leftBerm.z;
          bArr[bIdx++] = s1.left.x;     bArr[bIdx++] = s1.left.y;     bArr[bIdx++] = s1.left.z;
        }

        trenchGeo.attributes.position.needsUpdate = true;
        bermGeo.attributes.position.needsUpdate = true;
        trenchGeo.computeVertexNormals();
        bermGeo.computeVertexNormals();
      }
    }
  });

  return (
    <group>
      {/* 1. Recessed Snow Trenches (Darker shadowed snow core) */}
      <mesh ref={trenchMeshRef} geometry={trenchGeo} receiveShadow>
        <meshStandardMaterial
          color="#94a3b8"
          roughness={0.85}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Raised Powder Berms (Fresh sunlit snow lips) */}
      <mesh ref={bermMeshRef} geometry={bermGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.45}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
