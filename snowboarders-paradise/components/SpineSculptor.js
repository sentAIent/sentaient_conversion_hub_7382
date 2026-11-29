import React, { useState, useRef, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

const FEATURE_TYPES = [
  { id: "drop_platform", name: "Timber Drop-In Platform", icon: "🪵", height: 2.2, width: 3.5 },
  { id: "stepdown_kicker", name: "Step-Down Gap Kicker", icon: "🚀", height: 1.8, width: 4.0 },
  { id: "rainbow_log", name: "Backcountry Rainbow Log", icon: "🌈", height: 1.5, width: 6.0 },
  { id: "mushroom_spine", name: "Snow-Mushroom Landing Spine", icon: "🍄", height: 3.0, width: 5.0 },
];

function RenderFeature({ feature }) {
  if (feature.type === "drop_platform") {
    return (
      <group position={[feature.x, feature.y, feature.z]} rotation={[0, feature.rotY || 0, 0]}>
        {/* Timber Deck */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[3.2, 0.25, 4.0]} />
          <meshStandardMaterial color="#854d0e" roughness={0.8} />
        </mesh>
        {/* Timber Staging Posts */}
        <mesh position={[-1.4, -1.2, -1.8]}>
          <cylinderGeometry args={[0.12, 0.12, 2.4]} />
          <meshStandardMaterial color="#713f12" />
        </mesh>
        <mesh position={[1.4, -1.2, -1.8]}>
          <cylinderGeometry args={[0.12, 0.12, 2.4]} />
          <meshStandardMaterial color="#713f12" />
        </mesh>
        <mesh position={[-1.4, -1.2, 1.8]}>
          <cylinderGeometry args={[0.12, 0.12, 2.4]} />
          <meshStandardMaterial color="#713f12" />
        </mesh>
        <mesh position={[1.4, -1.2, 1.8]}>
          <cylinderGeometry args={[0.12, 0.12, 2.4]} />
          <meshStandardMaterial color="#713f12" />
        </mesh>
        {/* Drop Lip Indicator Marker */}
        <mesh position={[0, 0.15, 2.0]}>
          <boxGeometry args={[3.2, 0.05, 0.2]} />
          <meshStandardMaterial color="#ef4444" emissive="#b91c1c" emissiveIntensity={0.5} />
        </mesh>
      </group>
    );
  }

  if (feature.type === "stepdown_kicker") {
    return (
      <group position={[feature.x, feature.y, feature.z]} rotation={[0, feature.rotY || 0, 0]}>
        {/* Angled Timber Kicker Wedge */}
        <mesh position={[0, 0.6, 0]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[3.8, 0.2, 3.5]} />
          <meshStandardMaterial color="#a16207" roughness={0.7} />
        </mesh>
        {/* Snow Packed Lip */}
        <mesh position={[0, 1.1, 1.4]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[3.8, 0.15, 0.6]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      </group>
    );
  }

  if (feature.type === "rainbow_log") {
    return (
      <group position={[feature.x, feature.y, feature.z]} rotation={[0, feature.rotY || 0, 0]}>
        {/* Curved Pine Tree Trunk */}
        <mesh position={[0, 0.7, 0]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.28, 5.5, 8]} />
          <meshStandardMaterial color="#451a03" roughness={0.9} />
        </mesh>
        {/* Peeled Slick Bark Center Rail */}
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[0.12, 0.05, 5.0]} />
          <meshStandardMaterial color="#fef08a" metalness={0.2} roughness={0.2} />
        </mesh>
      </group>
    );
  }

  // Snow Mushroom Landing Spine
  return (
    <group position={[feature.x, feature.y, feature.z]} rotation={[0, feature.rotY || 0, 0]}>
      {/* Heavy Snow Pillow Dome */}
      <mesh position={[0, 0.8, 0]}>
        <sphereGeometry args={[2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
      </mesh>
      {/* Downhill Spine Ridge */}
      <mesh position={[0, 0.3, 1.8]} rotation={[-0.5, 0, 0]}>
        <coneGeometry args={[1.6, 3.2, 8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
      </mesh>
    </group>
  );
}

export function SpineSculptor({ isEditing }) {
  const [features, setFeatures] = useState([
    { id: "1", type: "drop_platform", x: -8, y: 182, z: 820, rotY: 0.2 },
    { id: "2", type: "stepdown_kicker", x: -10, y: 172, z: 780, rotY: 0 },
    { id: "3", type: "mushroom_spine", x: -12, y: 158, z: 740, rotY: -0.1 },
  ]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.placedSpineFeatures = features;
      window.addSpineFeature = (feat) => {
        setFeatures((prev) => [...prev, feat]);
      };
      window.clearSpineFeatures = () => setFeatures([]);
    }
  }, [features]);

  return (
    <group>
      {features.map((f) => (
        <RenderFeature key={f.id} feature={f} />
      ))}
    </group>
  );
}

export function SpineSculptorHUD({ isOpen, onClose }) {
  const [selectedType, setSelectedType] = useState("drop_platform");
  const [featureCount, setFeatureCount] = useState(3);

  if (!isOpen) return null;

  const handlePlaceFeature = () => {
    soundEngine.playHammerTimber?.();
    setTimeout(() => soundEngine.playCordlessDrill?.(), 250);

    if (typeof window !== "undefined" && window.playerWorldPos && window.addSpineFeature) {
      const p = window.playerWorldPos;
      const rotY = p.rotationY || 0;
      const forwardX = Math.sin(rotY);
      const forwardZ = Math.cos(rotY);

      const newFeature = {
        id: Math.random().toString(),
        type: selectedType,
        x: p.x + forwardX * 4,
        y: p.y,
        z: p.z + forwardZ * 4,
        rotY: rotY,
      };
      window.addSpineFeature(newFeature);
      setFeatureCount((c) => c + 1);
    }
  };

  const handleClearAll = () => {
    soundEngine.playWhoosh?.();
    if (typeof window !== "undefined" && window.clearSpineFeatures) {
      window.clearSpineFeatures();
      setFeatureCount(0);
    }
  };

  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🪵 RED BULL ULTRA-NATURAL: SPINE SCULPTOR</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.subtitle}>
          Backcountry Freeride Venue Engineering: Anchor timber drop platforms, step-down gap kickers, rainbow logs, and snow-mushroom spines directly onto 50° mountain faces.
        </Text>

        <View style={styles.featureGrid}>
          {FEATURE_TYPES.map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[styles.featureCard, selectedType === f.id && styles.featureCardActive]}
              onPress={() => setSelectedType(f.id)}
            >
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={[styles.featureName, selectedType === f.id && styles.featureNameActive]}>
                {f.name}
              </Text>
              <Text style={styles.featureDims}>{f.width}m x {f.height}m</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.anchorBtn} onPress={handlePlaceFeature}>
            <Text style={styles.anchorBtnText}>🔨 ANCHOR FEATURE IN FRONT OF RIDER</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
            <Text style={styles.clearBtnText}>🗑️ CLEAR ({featureCount})</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(2, 6, 23, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
  },
  modalContent: {
    width: "92%",
    maxWidth: 680,
    backgroundColor: "#0b1329",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#eab308",
    padding: 20,
    shadowColor: "#eab308",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    paddingBottom: 10,
    marginBottom: 10,
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: "#1e293b",
    borderRadius: 8,
  },
  closeBtnText: {
    color: "#94a3b8",
    fontSize: 16,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 16,
  },
  featureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  featureCard: {
    width: "48%",
    backgroundColor: "#111c38",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 12,
    alignItems: "center",
  },
  featureCardActive: {
    borderColor: "#eab308",
    backgroundColor: "rgba(234, 179, 8, 0.15)",
  },
  featureIcon: {
    fontSize: 26,
    marginBottom: 6,
  },
  featureName: {
    color: "#cbd5e1",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 4,
  },
  featureNameActive: {
    color: "#fef08a",
  },
  featureDims: {
    color: "#64748b",
    fontSize: 10,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  anchorBtn: {
    flex: 3,
    backgroundColor: "#ca8a04",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  anchorBtnText: {
    color: "#0f172a",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  clearBtn: {
    flex: 1,
    backgroundColor: "#334155",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  clearBtnText: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "800",
  },
});
