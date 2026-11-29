import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';

export function Drone({ active = false }) {
  const droneGroupRef = useRef();
  const rotorRef0 = useRef();
  const rotorRef1 = useRef();
  const rotorRef2 = useRef();
  const rotorRef3 = useRef();
  const spotlightRef = useRef();
  const spotTargetRef = useRef();

  useFrame((stateObj, delta) => {
    if (!droneGroupRef.current) return;
    if (!active) {
      droneGroupRef.current.visible = false;
      return;
    }
    droneGroupRef.current.visible = true;

    const rawTime = stateObj.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    // Fast-spinning quadcopter carbon rotors (120 rad/s)
    const rotorSpeed = rawTime * 120;
    if (rotorRef0.current) rotorRef0.current.rotation.y = rotorSpeed;
    if (rotorRef1.current) rotorRef1.current.rotation.y = -rotorSpeed;
    if (rotorRef2.current) rotorRef2.current.rotation.y = -rotorSpeed;
    if (rotorRef3.current) rotorRef3.current.rotation.y = rotorSpeed;

    // Follow Player
    const target = (typeof window !== 'undefined' && window.playerWorldPos) 
      ? window.playerWorldPos 
      : { x: 0, y: 1780, z: 650, rotationY: 0, speed: 20 };

    // Flies 24 units above and 18 units behind/offset of the rider
    const offsetDist = 18;
    const desiredX = target.x - Math.sin(target.rotationY + 0.25) * offsetDist;
    const desiredZ = target.z + Math.cos(target.rotationY + 0.25) * offsetDist;
    const groundY = getTerrainHeight(desiredX, desiredZ);
    const desiredY = Math.max(target.y + 24, groundY + 16) + Math.sin(rawTime * 4.0) * 0.8;

    droneGroupRef.current.position.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), dt * 6.5);

    // Dynamic agile banking into turns
    const targetPitch = 0.22 + Math.min(0.2, (target.speed || 0) / 100);
    droneGroupRef.current.rotation.set(
      targetPitch,
      target.rotationY + Math.sin(rawTime * 2.5) * 0.05,
      -Math.sin(target.rotationY) * 0.25
    );

    // Aim searchlight cone at the snow 35 units ahead of the rider
    if (spotTargetRef.current && spotlightRef.current) {
      const aheadX = target.x - Math.sin(target.rotationY) * 35;
      const aheadZ = target.z - Math.cos(target.rotationY) * 35;
      const aheadY = getTerrainHeight(aheadX, aheadZ);
      spotTargetRef.current.position.set(aheadX, aheadY, aheadZ);
      spotlightRef.current.target = spotTargetRef.current;
    }
  });

  return (
    <group>
      {/* Target object for the spotlight cone */}
      <object3D ref={spotTargetRef} position={[0, 1780, 600]} />

      <group ref={droneGroupRef} scale={1.2}>
        {/* Central Core Chassis (Matte Carbon Fiber) */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[4.2, 1.4, 6.5]} />
          <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.8} />
        </mesh>

        {/* Top Electronics Canopy */}
        <mesh position={[0, 1.0, -0.4]}>
          <boxGeometry args={[3.0, 0.8, 4.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.9} />
        </mesh>

        {/* Gimballed Front Optical Sensor / 4K Lens */}
        <mesh position={[0, -0.4, -3.4]}>
          <sphereGeometry args={[1.1, 16, 16]} />
          <meshStandardMaterial color="#0284c7" roughness={0.1} metalness={0.95} />
        </mesh>

        {/* 4 Carbon Fiber Rotor Spar Arms */}
        {[
          { pos: [3.8, 0.2, -3.2], rotY: Math.PI / 4, ref: rotorRef0, ledColor: '#22c55e' }, // Front Right (Green)
          { pos: [-3.8, 0.2, -3.2], rotY: -Math.PI / 4, ref: rotorRef1, ledColor: '#22c55e' }, // Front Left (Green)
          { pos: [3.8, 0.2, 3.2], rotY: -Math.PI / 4, ref: rotorRef2, ledColor: '#ef4444' }, // Rear Right (Red)
          { pos: [-3.8, 0.2, 3.2], rotY: Math.PI / 4, ref: rotorRef3, ledColor: '#ef4444' }, // Rear Left (Red)
        ].map((arm, idx) => (
          <group key={idx}>
            {/* Spar Tube */}
            <mesh position={[arm.pos[0] * 0.5, arm.pos[1] * 0.5, arm.pos[2] * 0.5]} rotation={[0, arm.rotY, 0]}>
              <boxGeometry args={[0.7, 0.5, 4.6]} />
              <meshStandardMaterial color="#090d16" roughness={0.4} metalness={0.9} />
            </mesh>

            {/* Motor Pod */}
            <mesh position={arm.pos}>
              <cylinderGeometry args={[1.0, 1.0, 1.2, 12]} />
              <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.9} />
            </mesh>

            {/* Navigation LED */}
            <mesh position={[arm.pos[0], arm.pos[1] - 0.7, arm.pos[2]]}>
              <sphereGeometry args={[0.35, 8, 8]} />
              <meshBasicMaterial color={arm.ledColor} />
            </mesh>

            {/* Rotor Blades */}
            <group ref={arm.ref} position={[arm.pos[0], arm.pos[1] + 0.8, arm.pos[2]]}>
              <mesh>
                <boxGeometry args={[6.8, 0.15, 0.65]} />
                <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.7} />
              </mesh>
            </group>
          </group>
        ))}

        {/* High-Intensity Gimballed Searchlight Cone */}
        <spotLight
          ref={spotlightRef}
          position={[0, -0.6, 0]}
          color="#fef08a"
          intensity={28}
          distance={280}
          angle={Math.PI / 4.8}
          penumbra={0.35}
          castShadow
        />

        {/* Searchlight lens glow emitter */}
        <mesh position={[0, -0.7, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 0.3, 16]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
      </group>
    </group>
  );
}
