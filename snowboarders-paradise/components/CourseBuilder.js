// Mountain Course Builder & Line Sculptor
// In-game drop-in custom line architect with browser persistence

import React, { useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal } from './Terrain';
import { soundEngine } from './SoundEngine';

export const COURSE_FEATURES = [
  { id: 'kicker', name: 'BIG AIR KICKER', desc: 'Step-down kicker wedge for massive SSX airtime' },
  { id: 'rainbow_box', name: 'RAINBOW JIB BOX', desc: 'Arched polyethylene rail box with slippery top' },
  { id: 'down_rail', name: 'STREET DOWN RAIL', desc: 'Steel kinked handrail for technical rail slides' },
  { id: 'hazard_sign', name: 'DANGER CLIFF SIGN', desc: 'High-vis skull & bones avalanche caution sign' },
  { id: 'boost_gate', name: 'NEON BOOST ARCH', desc: 'Supersonic acceleration arch with speed surge' },
];

export function CourseBuilder({ active = false, onClose = null }) {
  const [placedFeatures, setPlacedFeatures] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem('snowboard_custom_course');
        if (saved) return JSON.parse(saved);
      }
    } catch (_) {}
    return [];
  });

  const [selectedType, setSelectedType] = useState('kicker');
  const previewRef = useRef();
  const playerPosRef = useRef({ x: 0, y: 0, z: 0, rotY: 0 });

  // Save changes to localStorage
  const saveCourse = (features) => {
    setPlacedFeatures(features);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('snowboard_custom_course', JSON.stringify(features));
      }
    } catch (_) {}
  };

  // Place current feature ahead of player
  const placeFeature = (overrideType = null) => {
    const p = playerPosRef.current;
    const forwardDist = 14;
    const placeX = p.x - Math.sin(p.rotY) * forwardDist;
    const placeZ = p.z - Math.cos(p.rotY) * forwardDist;
    const placeY = getTerrainHeight(placeX, placeZ);

    const newFeature = {
      id: 'feat_' + Math.random().toString(36).substring(2, 9),
      type: overrideType || selectedType,
      x: placeX,
      y: placeY,
      z: placeZ,
      rotY: p.rotY,
    };

    const updated = [...placedFeatures, newFeature];
    saveCourse(updated);
    soundEngine.playGrindLand();
  };

  const clearCourse = () => {
    saveCourse([]);
    soundEngine.playEdgeCatch();
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.triggerBuilderPlace = (t) => placeFeature(t);
      window.triggerBuilderClear = () => clearCourse();
    }
  }, [placedFeatures, selectedType]);

  // Update preview mesh ahead of player
  useFrame(() => {
    if (typeof window !== 'undefined' && window.playerWorldPos) {
      const p = window.playerWorldPos;
      playerPosRef.current = { x: p.x, y: p.y, z: p.z, rotY: p.rotationY || 0 };

      if (active && previewRef.current) {
        const forwardDist = 14;
        const targetX = p.x - Math.sin(p.rotationY || 0) * forwardDist;
        const targetZ = p.z - Math.cos(p.rotationY || 0) * forwardDist;
        const targetY = getTerrainHeight(targetX, targetZ);

        previewRef.current.position.set(targetX, targetY, targetZ);
        previewRef.current.rotation.y = p.rotationY || 0;
      }
    }
  });

  return (
    <group name="course_builder_root">
      {/* 1. All Placed Features in 3D Scene */}
      {placedFeatures.map((f) => (
        <CourseFeatureMesh key={f.id} feature={f} />
      ))}

      {/* 2. Ghost Placement Preview Mesh */}
      {active && (
        <group ref={previewRef}>
          <CourseFeatureMesh feature={{ type: selectedType, x: 0, y: 0, z: 0, rotY: 0 }} isPreview={true} />
        </group>
      )}
    </group>
  );
}

// 3D Geometry for each feature archetype
function CourseFeatureMesh({ feature, isPreview = false }) {
  const { type, x, y, z, rotY } = feature;
  const opacity = isPreview ? 0.6 : 1.0;
  const wireframe = isPreview;

  return (
    <group position={[x || 0, y || 0, z || 0]} rotation={[0, rotY || 0, 0]}>
      {type === 'kicker' && (
        <group>
          {/* Wooden Snow Kicker Ramp */}
          <mesh position={[0, 1.4, 0]} rotation={[0.26, 0, 0]}>
            <boxGeometry args={[7, 0.4, 8]} />
            <meshStandardMaterial color="#b45309" roughness={0.7} wireframe={wireframe} transparent opacity={opacity} />
          </mesh>
          {/* Snow Transition Flank */}
          <mesh position={[0, 0.7, -1]}>
            <boxGeometry args={[7.2, 1.4, 6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.9} transparent opacity={opacity} />
          </mesh>
        </group>
      )}

      {type === 'rainbow_box' && (
        <group>
          {/* Curved Rainbow Jib Arch */}
          <mesh position={[0, 1.6, 0]}>
            <torusGeometry args={[5, 0.5, 8, 16, Math.PI * 0.55]} />
            <meshStandardMaterial color="#ec4899" emissive="#be185d" wireframe={wireframe} transparent opacity={opacity} />
          </mesh>
          {/* Support Legs */}
          <mesh position={[-2.4, 0.6, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 1.5, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.9} />
          </mesh>
          <mesh position={[2.4, 0.6, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 1.5, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.9} />
          </mesh>
        </group>
      )}

      {type === 'down_rail' && (
        <group rotation={[0.18, 0, 0]}>
          {/* Red Steel Street Rail */}
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 14, 8]} rotation={[Math.PI / 2, 0, 0]} />
            <meshStandardMaterial color="#ef4444" metalness={0.95} roughness={0.2} wireframe={wireframe} transparent opacity={opacity} />
          </mesh>
          {/* Vertical Stanchions */}
          {[-5, 0, 5].map((zPos, idx) => (
            <mesh key={idx} position={[0, 0.5, zPos]}>
              <cylinderGeometry args={[0.08, 0.08, 1.2, 6]} />
              <meshStandardMaterial color="#1e293b" metalness={0.9} />
            </mesh>
          ))}
        </group>
      )}

      {type === 'hazard_sign' && (
        <group position={[0, 0, 0]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 2.4, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.8} />
          </mesh>
          <mesh position={[0, 2.2, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[1.5, 1.5, 0.1]} />
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" wireframe={wireframe} transparent opacity={opacity} />
          </mesh>
        </group>
      )}

      {type === 'boost_gate' && (
        <group>
          {/* Neon Torus Acceleration Arch */}
          <mesh position={[0, 3.2, 0]}>
            <torusGeometry args={[3.2, 0.25, 8, 20]} />
            <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={2.0} wireframe={wireframe} transparent opacity={opacity} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// 2D Interactive HUD Overlay for Course Builder
export function CourseBuilderHUD({ visible = false, onPlace = null, onClear = null, onClose = null }) {
  const [selected, setSelected] = useState('kicker');

  if (!visible) return null;

  return (
    <View style={builderStyles.overlayContainer}>
      <View style={builderStyles.panel}>
        <View style={builderStyles.header}>
          <Text style={builderStyles.title}>🏔️ MOUNTAIN LINE SCULPTOR</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={builderStyles.closeBtn}>✕</Text>
          </TouchableOpacity>
        </View>

        <Text style={builderStyles.subtitle}>Select feature to drop onto the slope ahead of your rider:</Text>

        {/* Feature Palette */}
        <View style={builderStyles.paletteRow}>
          {COURSE_FEATURES.map((feat) => (
            <TouchableOpacity
              key={feat.id}
              style={[builderStyles.paletteCard, selected === feat.id && builderStyles.paletteCardActive]}
              onPress={() => setSelected(feat.id)}
            >
              <Text style={builderStyles.featName}>{feat.name}</Text>
              <Text style={builderStyles.featDesc}>{feat.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={builderStyles.actionRow}>
          <TouchableOpacity
            style={builderStyles.placeButton}
            onPress={() => {
              if (onPlace) onPlace(selected);
            }}
          >
            <Text style={builderStyles.placeText}>🔨 PLACE FEATURE [ENTER]</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={builderStyles.clearButton}
            onPress={() => {
              if (onClear) onClear();
            }}
          >
            <Text style={builderStyles.clearText}>🗑️ CLEAR ALL</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const builderStyles = StyleSheet.create({
  overlayContainer: {
    position: 'absolute',
    bottom: 90,
    alignSelf: 'center',
    width: '90%',
    maxWidth: 720,
    zIndex: 9999,
  },
  panel: {
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    borderColor: '#38bdf8',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    color: '#38bdf8',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.0,
  },
  closeBtn: {
    color: '#94a3b8',
    fontSize: 18,
    fontWeight: '800',
    padding: 4,
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 12,
  },
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  paletteCard: {
    flex: 1,
    minWidth: 120,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },
  paletteCardActive: {
    borderColor: '#38bdf8',
    backgroundColor: 'rgba(2, 132, 199, 0.3)',
  },
  featName: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 3,
  },
  featDesc: {
    color: '#94a3b8',
    fontSize: 9,
    lineHeight: 12,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  placeButton: {
    flex: 2,
    backgroundColor: '#0284c7',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  placeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  clearButton: {
    flex: 1,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderColor: '#ef4444',
    borderWidth: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '800',
  },
});
