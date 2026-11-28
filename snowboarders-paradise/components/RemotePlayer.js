import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { SnowboardModel } from './BoardQuiver';

export function RemotePlayer({ data }) {
  const groupRef = useRef();
  const { scene } = useGLTF('/models/Soldier.glb');
  const avatarClone = useMemo(() => scene.clone(), [scene]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);

    // LERP network position
    const px = data.x !== undefined ? data.x : (data.pos ? data.pos.x : 0);
    const py = data.y !== undefined ? data.y : (data.pos ? data.pos.y : 0);
    const pz = data.z !== undefined ? data.z : (data.pos ? data.pos.z : 0);
    const targetPos = new THREE.Vector3(px, py, pz);
    groupRef.current.position.lerp(targetPos, dt * 10);

    // LERP network rotation
    const rot = data.rotationY !== undefined ? data.rotationY : (data.rotation || 0);
    const targetRot = new THREE.Euler(0, rot, 0);
    const targetQuat = new THREE.Quaternion().setFromEuler(targetRot);
    groupRef.current.quaternion.slerp(targetQuat, dt * 10);
  });

  const boardId = data.boardId || 'twin';
  const name = data.name || 'FREERIDER';
  const trickText = data.trickDisplay || null;

  return (
    <group ref={groupRef}>
      {/* 3D Rider Avatar */}
      <primitive object={avatarClone} scale={[0.8, 0.8, 0.8]} position={[0, -0.45, 0]} rotation={[0, 1.57, 0]} />

      {/* Synchronized Snowboard Model */}
      <SnowboardModel archetype={boardId} flexAmount={data.flex || 0} />

      {/* Floating Username & Real-Time Trick Banner */}
      <Html center position={[0, 2.6, 0]}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}>
          <div style={{
            backgroundColor: 'rgba(15, 23, 42, 0.82)',
            border: '1px solid #38bdf8',
            borderRadius: '6px',
            padding: '2px 8px',
            color: '#38bdf8',
            fontSize: '11px',
            fontWeight: '800',
            letterSpacing: '0.6px',
            textShadow: '0 0 6px rgba(56, 189, 248, 0.6)',
          }}>
            {name}
          </div>
          {trickText && (
            <div style={{
              color: '#facc15',
              fontSize: '10px',
              fontWeight: '900',
              marginTop: '2px',
              textShadow: '0 0 8px rgba(250, 204, 21, 0.8)',
            }}>
              {trickText}
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}

useGLTF.preload('/models/Soldier.glb');
