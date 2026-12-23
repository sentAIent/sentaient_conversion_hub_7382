import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useScroll, Text } from '@react-three/drei';
import * as THREE from 'three';
import HologramGuide from '../components/HologramGuide';

// Cymatic water shader
const waterVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uScrollProgress; // 0 to 1 based on how close to center we are
  
  void main() {
    vUv = uv;
    
    // Distance from center of the plane
    vec2 center = vec2(0.5, 0.5);
    float dist = distance(vUv, center);
    vec2 offset = vUv - center;
    
    // Create cymatic standing waves that intensify as user approaches center
    float wave1 = sin(dist * 100.0 - uTime * 2.0) * 0.5;
    float wave2 = sin(dist * 50.0 + uTime * 4.0) * 0.5;
    float angular = sin(atan(offset.y, offset.x + 0.000001) * 8.0 + uTime);
    
    // Combine waves for a geometric mandala-like ripple
    float elevation = (wave1 + wave2) * angular * uScrollProgress;
    
    vec3 pos = position;
    pos.z += elevation * 15.0; // Z is up because plane is rotated
    
    vPosition = pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const waterFragmentShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uScrollProgress;
  uniform float uWorldFade;
  
  void main() {
    vec2 center = vec2(0.5, 0.5);
    float dist = distance(vUv, center);
    
    // Colors
    vec3 baseColor = vec3(0.125, 0.153, 0.2); // #202733
    vec3 highlightColor = vec3(0.376, 0.663, 1.0); // #60a9ff
    
    // Rings
    float rings = sin(dist * 100.0 - uTime * 2.0);
    vec2 offset = vUv - center;
    float angular = sin(atan(offset.y, offset.x + 0.000001) * 8.0 + uTime);
    
    float intensity = max(0.0, rings * angular) * uScrollProgress;
    
    // Sinkhole at the center
    // vPosition.xy gives us local plane coordinates
    float distFromCenter = length(vPosition.xy);
    
    if (distFromCenter < 80.0) {
      discard; // The physical hole
    }
    
    // Fade out edges into the center sinkhole and outer circular basin perimeter
    float holeAlpha = smoothstep(80.0, 180.0, distFromCenter);
    float outerFade = 1.0 - smoothstep(560.0, 700.0, distFromCenter);
    if (outerFade <= 0.005) {
      discard;
    }
    
    vec3 color = mix(baseColor, highlightColor, intensity);
    
    // Add a glowing rim around the sinkhole
    float rimGlow = smoothstep(150.0, 80.0, distFromCenter);
    color += highlightColor * rimGlow * 1.5;
    
    gl_FragColor = vec4(color, holeAlpha * outerFade * uWorldFade);
  }
`;

const skyFragmentShader = `
  varying vec2 vUv;
  uniform float uOpacity;
  void main() {
    vec3 topColor = vec3(0.1, 0.3, 0.5); // Brighter vibrant blue instead of dark black/blue
    vec3 bottomColor = vec3(0.376, 0.663, 1.0); // Bright MindWave blue horizon
    
    // Gradient sky
    vec3 color = mix(bottomColor, topColor, vUv.y);
    gl_FragColor = vec4(color, uOpacity);
  }
`;

const HologramText = ({ position, visible }) => {
  return (
    <group visible={visible} position={position}>
      {/* MindWave Title - Large & Prominent */}
      <Text 
        font="/fonts/Roboto.woff" 
        fallbackFonts={[]}
        position={[0, 96, 0]}
        fontSize={56}
        color="#ffffff"
        outlineWidth={1.8}
        outlineColor="#0284c7"
        anchorX="center"
        anchorY="middle"
      >
        MINDWAVE
      </Text>

      {/* Subtitle */}
      <Text 
        font="/fonts/Roboto.woff" 
        fallbackFonts={[]}
        position={[0, 26, 0]}
        fontSize={44}
        color="#202733"
        outlineWidth={1.2}
        outlineColor="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        Intelligent Health & Wellness
      </Text>
    </group>
  );
};

const WorldMindWave = ({ position, visible }) => {
  const scroll = useScroll();
  const waterMaterialRef = useRef();
  const skyMaterialRef = useRef();
  const logoRef = useRef();
  const sunRef = useRef();
  const [logoTex, setLogoTex] = useState(null);
  const [sunTex, setSunTex] = useState(null);
  const [textLocked, setTextLocked] = useState(false);
  const textLockRef = useRef({ triggered: false, timer: 0 });
  
  useEffect(() => {
    window.mindwaveLocked = false;
    new THREE.TextureLoader().load('/mindwave-lotus-clean.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      setLogoTex(tex);
    });
    new THREE.TextureLoader().load('/tribal-sun.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      setSunTex(tex);
    });
  }, []);
  
  // Extract Z from position prop
  const centerZ = position ? position[2] : 0;

  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uScrollProgress: { value: 0 },
    uWorldFade: { value: 1.0 }
  }), []);
  const skyUniforms = useMemo(() => ({
    uOpacity: { value: 1.0 }
  }), []);

  useFrame((state, delta) => {
    if (!visible) return;
    
    const p = scroll.offset;
    
    // Trigger text lock in MindWave
    if (!window._isTransitActive && !textLockRef.current.triggered && p >= 0.075) {
      textLockRef.current.triggered = true;
      setTextLocked(true);
      window.mindwaveLocked = true;
      if (scroll.el) {
        scroll.el.style.overflow = 'hidden';
        scroll.el.scrollTop = 0.08 * (scroll.el.scrollHeight - scroll.el.clientHeight);
      }
    }
    
    if (window.mindwaveLocked) {
      if (scroll.el) {
        scroll.el.scrollTop = 0.08 * (scroll.el.scrollHeight - scroll.el.clientHeight);
      }
      textLockRef.current.timer += delta;
      // Unlock after 1.5 seconds
      if (textLockRef.current.timer > 1.5) {
        window.mindwaveLocked = false;
        setTextLocked(false);
        if (scroll.el) scroll.el.style.overflow = 'auto';
      }
    }
    
    const time = state.clock.elapsedTime;
    const worldFade = THREE.MathUtils.smoothstep(-state.camera.position.z, 510, 740);
    if (skyMaterialRef.current) {
      skyMaterialRef.current.uniforms.uOpacity.value = worldFade;
    }
    
    // Update shader time
    if (waterMaterialRef.current) {
      waterMaterialRef.current.uniforms.uTime.value = time;
      waterMaterialRef.current.uniforms.uWorldFade.value = worldFade;
      
      // Maintain full cymatic standing waves while viewing MindWave
      const distToCenter = Math.abs(state.camera.position.z - centerZ);
      let intensity = 1.0;
      if (distToCenter > 600) {
        intensity = Math.max(0.0, 1.0 - (distToCenter - 600) / 400);
      }
      waterMaterialRef.current.uniforms.uScrollProgress.value = intensity;
    }
    
    const sunScale = 1.0 + Math.sin(time * 3) * 0.05;

    // Float and pulse logo nestled inside sun's inner circle
    if (logoRef.current) {
      logoRef.current.position.y = 245 + Math.sin(time * 2) * 2;
      logoRef.current.position.x = 0;
      logoRef.current.scale.set(sunScale, sunScale, 1);
      logoRef.current.rotation.y = 0; // Keep facing camera
    }
    
    if (sunRef.current) {
      sunRef.current.position.y = 245 + Math.sin(time * 2) * 2;
      sunRef.current.rotation.z = time * 0.1;
      sunRef.current.scale.set(sunScale, sunScale, 1);
    }
  });

  

  return (
    <group visible={visible} position={position}>
      {/* Sky / Horizon Dome */}
      <mesh rotation={[0, 0, 0]} position={[0, 0, 0]}>
        <cylinderGeometry args={[680, 680, 4000, 64, 1, true]} />
        <shaderMaterial
          ref={skyMaterialRef}
          vertexShader="varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          transparent={true}
          depthWrite={false}
        />
      </mesh>

      {/* Cymatic Lake Floor - Contained cleanly behind Toroidal Field */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -50, -230]}>
        <planeGeometry args={[1600, 1400, 128, 128]} />
        <shaderMaterial
          ref={waterMaterialRef}
          vertexShader={waterVertexShader}
          fragmentShader={waterFragmentShader}
          uniforms={uniforms}
          transparent={true}
          side={THREE.DoubleSide}
          wireframe={false}
        />
      </mesh>
      
      {/* Tribal Sun glowing behind logo */}
      {sunTex && (
        <mesh ref={sunRef} position={[0, 245, -85]}>
          <planeGeometry args={[260, 260]} />
          <meshBasicMaterial 
            map={sunTex} 
            transparent={true} 
            side={THREE.DoubleSide} 
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            color="#00ffff"
            opacity={0.6}
          />
        </mesh>
      )}

      {/* MindWave Logo (Nestled perfectly inside tribal sun inner circle) */}
      {logoTex && (
        <mesh ref={logoRef} position={[0, 245, -80]}>
          <planeGeometry args={[143, 143]} />
          <meshBasicMaterial 
            map={logoTex} 
            transparent={true} 
            side={THREE.DoubleSide} 
            depthWrite={false}
          />
        </mesh>
      )}
      
      {/* Hologram Description - Elevated Above Water */}
      <HologramText position={[0, -5, -80]} visible={true} />
      
      {/* Hologram Guide */}
      <HologramGuide appId="mindwave" position={[40, 0, -40]} />
    </group>
  );
};

export default WorldMindWave;
