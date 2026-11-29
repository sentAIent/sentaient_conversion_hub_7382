import React, { useState, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

export function SnowPitLab({ isOpen, onClose }) {
  const pitRef = useRef();

  useFrame(() => {
    if (typeof window !== "undefined" && window.snowPitLocation && pitRef.current) {
      pitRef.current.position.set(
        window.snowPitLocation.x,
        window.snowPitLocation.y,
        window.snowPitLocation.z
      );
    }
  });

  return (
    <group ref={pitRef} position={[12, 180, 850]}>
      {/* 1.5m Excavated Snow Study Pit */}
      <mesh position={[0, -0.75, 0]}>
        <boxGeometry args={[2.0, 1.5, 1.5]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>

      {/* Layer 1: Surface Hoar & Fresh Powder (0 - 25cm) */}
      <mesh position={[0, -0.125, 0.76]}>
        <planeGeometry args={[1.9, 0.25]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} />
      </mesh>

      {/* Layer 2: Dense Wind Slab (25 - 60cm) */}
      <mesh position={[0, -0.425, 0.76]}>
        <planeGeometry args={[1.9, 0.35]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
      </mesh>

      {/* Layer 3: CRITICAL Persistent Weak Layer / Sugar Facets (60 - 75cm) */}
      <mesh position={[0, -0.675, 0.76]}>
        <planeGeometry args={[1.9, 0.15]} />
        <meshStandardMaterial color="#f43f5e" emissive="#9f1239" emissiveIntensity={0.3} roughness={0.9} />
      </mesh>

      {/* Layer 4: Melt-Freeze Rain Crust (75 - 90cm) */}
      <mesh position={[0, -0.825, 0.76]}>
        <planeGeometry args={[1.9, 0.15]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.1} metalness={0.4} />
      </mesh>

      {/* Layer 5: Deep Basal Depth Hoar / Base Snow (90 - 150cm) */}
      <mesh position={[0, -1.2, 0.76]}>
        <planeGeometry args={[1.9, 0.6]} />
        <meshStandardMaterial color="#64748b" roughness={0.7} />
      </mesh>

      {/* Aluminum Snow Pit Shovel Prop */}
      <group position={[0.85, 0.2, 0.6]} rotation={[0.2, 0.4, -0.3]}>
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[0.25, 0.3, 0.02]} />
          <meshStandardMaterial color="#06b6d4" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.6]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
      </group>

      {/* Stainless Steel Snow Saw Prop */}
      <group position={[-0.85, 0.1, 0.7]} rotation={[0, 0, 0.4]}>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.06, 0.5, 0.005]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>
    </group>
  );
}

export function SnowPitHUD({ isOpen, onClose }) {
  const [pitDug, setPitDug] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [hazardLevel, setHazardLevel] = useState("CONSIDERABLE (LEVEL 3)");
  const [bulletinPublished, setBulletinPublished] = useState(false);

  if (!isOpen) return null;

  const handleDigPit = () => {
    soundEngine.playPitShovelDig?.();
    if (typeof window !== "undefined" && window.playerWorldPos) {
      window.snowPitLocation = {
        x: window.playerWorldPos.x + 2,
        y: window.playerWorldPos.y,
        z: window.playerWorldPos.z + 1,
      };
    }
    setPitDug(true);
  };

  const handleRunCT = () => {
    soundEngine.playSnowSawCut?.();
    setTimeout(() => {
      soundEngine.playColumnFracture?.();
      setTestResult({
        test: "Compression Test (CT)",
        score: "CT12 (SP)",
        character: "Sudden Planar Fracture",
        depth: "65cm",
        hazard: "HIGH UNSTABLE",
      });
    }, 450);
  };

  const handleRunECT = () => {
    soundEngine.playSnowSawCut?.();
    setTimeout(() => {
      soundEngine.playColumnFracture?.();
      setTestResult({
        test: "Extended Column Test (ECT)",
        score: "ECTP14",
        character: "Full Propagation Across Entire Column",
        depth: "65cm weak facet layer",
        hazard: "SEVERE AVALANCHE DANGER",
      });
    }, 600);
  };

  const handlePublishBulletin = () => {
    soundEngine.playPassportStamp?.();
    const bulletin = {
      level: hazardLevel,
      aspect: "N, NE, NW (Above Treeline)",
      trigger: "High probability skier-triggered slab avalanche",
      timestamp: new Date().toLocaleTimeString(),
      testData: testResult || { score: "CT12", character: "Sudden Planar" },
    };
    if (typeof window !== "undefined") {
      window.avalancheBulletin = bulletin;
      if (window.showBannerNotification) {
        window.showBannerNotification("🚨 AIARE AVALANCHE BULLETIN PUBLISHED: " + hazardLevel);
      }
    }
    setBulletinPublished(true);
  };

  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🔬 SNOW STUDY PIT & AVALANCHE STRATIGRAPHY LAB</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollArea}>
          <Text style={styles.description}>
            Excavate an official 1.5-meter AIARE Level 2 snow study pit. Perform standardized column compression tests to identify buried weak facet layers, melt crusts, and wind slabs.
          </Text>

          {/* Pit Excavation Action */}
          <View style={styles.actionCard}>
            <Text style={styles.sectionTitle}>1. EXCAVATION & SITE PROFILE</Text>
            <TouchableOpacity style={styles.actionBtn} onPress={handleDigPit}>
              <Text style={styles.actionBtnText}>{pitDug ? "✓ 1.5M PIT EXCAVATED AT CURRENT SLOPE" : "⛏️ DIG 1.5M SNOW STUDY PIT"}</Text>
            </TouchableOpacity>
          </View>

          {/* Stratigraphic Profile Visualizer */}
          <View style={styles.stratCard}>
            <Text style={styles.sectionTitle}>2. SNOWPACK STRATIGRAPHY (DEPTH: 150 CM)</Text>
            <View style={styles.layerRow}>
              <View style={[styles.layerBadge, { backgroundColor: "#f8fafc" }]} />
              <Text style={styles.layerText}>0-25cm: Fresh Powder / Surface Hoar (Hardness: Fist / F)</Text>
            </View>
            <View style={styles.layerRow}>
              <View style={[styles.layerBadge, { backgroundColor: "#cbd5e1" }]} />
              <Text style={styles.layerText}>25-60cm: Dense Wind Slab (Hardness: 1-Finger / 1F)</Text>
            </View>
            <View style={styles.layerRow}>
              <View style={[styles.layerBadge, { backgroundColor: "#f43f5e" }]} />
              <Text style={[styles.layerText, { color: "#f43f5e", fontWeight: "bold" }]}>
                ⚠️ 60-75cm: Faceted Sugar Snow / Depth Hoar (Hardness: Fist / F - WEAK LAYER!)
              </Text>
            </View>
            <View style={styles.layerRow}>
              <View style={[styles.layerBadge, { backgroundColor: "#38bdf8" }]} />
              <Text style={styles.layerText}>75-90cm: Refrozen Rain/Melt Crust (Hardness: Pencil / P)</Text>
            </View>
            <View style={styles.layerRow}>
              <View style={[styles.layerBadge, { backgroundColor: "#64748b" }]} />
              <Text style={styles.layerText}>90-150cm: Consolidated Basal Firn (Hardness: Knife / K)</Text>
            </View>
          </View>

          {/* Stability Testing Suite */}
          <View style={styles.testCard}>
            <Text style={styles.sectionTitle}>3. STABILITY COMPRESSION TESTS</Text>
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.testBtn} onPress={handleRunCT}>
                <Text style={styles.testBtnText}>🔨 COMPRESSION TEST (CT)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.testBtn} onPress={handleRunECT}>
                <Text style={styles.testBtnText}>⚡ EXTENDED COLUMN (ECT)</Text>
              </TouchableOpacity>
            </View>

            {testResult && (
              <View style={styles.resultBox}>
                <Text style={styles.resultTitle}>📋 TEST RESULT: {testResult.test}</Text>
                <Text style={styles.resultScore}>Score: {testResult.score}</Text>
                <Text style={styles.resultDesc}>Failure Type: {testResult.character}</Text>
                <Text style={styles.resultDepth}>Weak Layer Depth: {testResult.depth}</Text>
                <Text style={styles.resultDanger}>Hazard Assessment: {testResult.hazard}</Text>
              </View>
            )}
          </View>

          {/* Bulletin Publisher */}
          <View style={styles.publishCard}>
            <Text style={styles.sectionTitle}>4. PUBLISH AVALANCHE ADVISORY BULLETIN</Text>
            <View style={styles.hazardPicker}>
              {["MODERATE (LEVEL 2)", "CONSIDERABLE (LEVEL 3)", "HIGH (LEVEL 4)"].map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  style={[styles.hazardBtn, hazardLevel === lvl && styles.hazardBtnActive]}
                  onPress={() => setHazardLevel(lvl)}
                >
                  <Text style={[styles.hazardBtnText, hazardLevel === lvl && styles.hazardBtnTextActive]}>
                    {lvl}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.publishBtn} onPress={handlePublishBulletin}>
              <Text style={styles.publishBtnText}>
                {bulletinPublished ? "✓ BULLETIN BROADCAST TO ICEBREAKER APP" : "📡 BROADCAST AVALANCHE BULLETIN"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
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
    maxWidth: 720,
    maxHeight: "88%",
    backgroundColor: "#0b1329",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#38bdf8",
    padding: 20,
    shadowColor: "#0284c7",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    paddingBottom: 12,
    marginBottom: 12,
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1,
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
  scrollArea: {
    flex: 1,
  },
  description: {
    color: "#94a3b8",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#38bdf8",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  actionCard: {
    backgroundColor: "#111c38",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  actionBtn: {
    backgroundColor: "#0284c7",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  actionBtnText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 13,
  },
  stratCard: {
    backgroundColor: "#111c38",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  layerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  layerBadge: {
    width: 14,
    height: 14,
    borderRadius: 3,
    marginRight: 10,
  },
  layerText: {
    color: "#cbd5e1",
    fontSize: 12,
    flex: 1,
  },
  testCard: {
    backgroundColor: "#111c38",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: "row",
    gap: 8,
  },
  testBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  testBtnText: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "800",
  },
  resultBox: {
    backgroundColor: "#0f172a",
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#f43f5e",
  },
  resultTitle: {
    color: "#f43f5e",
    fontSize: 12,
    fontWeight: "900",
  },
  resultScore: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },
  resultDesc: {
    color: "#94a3b8",
    fontSize: 11,
    marginTop: 2,
  },
  resultDepth: {
    color: "#38bdf8",
    fontSize: 11,
  },
  resultDanger: {
    color: "#f43f5e",
    fontSize: 11,
    fontWeight: "bold",
    marginTop: 4,
  },
  publishCard: {
    backgroundColor: "#111c38",
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  hazardPicker: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
  },
  hazardBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  hazardBtnActive: {
    backgroundColor: "#f97316",
  },
  hazardBtnText: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "700",
  },
  hazardBtnTextActive: {
    color: "#ffffff",
    fontWeight: "900",
  },
  publishBtn: {
    backgroundColor: "#22c55e",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  publishBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
});
