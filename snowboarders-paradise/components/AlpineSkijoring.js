import React, { useState, useRef, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

// Colors for 10 breeds
const BREED_COLORS = {
  "German Shepherd": { coat: "#8b5a2b", saddle: "#1e1e1e" },
  "Belgian Malinois": { coat: "#b45309", saddle: "#27272a" },
  "Doberman": { coat: "#18181b", saddle: "#92400e" },
  "Golden Retriever": { coat: "#d97706", saddle: "#fbbf24" },
  "Cane Corso": { coat: "#3f3f46", saddle: "#18181b" },
  "Bullmastiff": { coat: "#ca8a04", saddle: "#78350f" },
  "Akita": { coat: "#ea580c", saddle: "#f8fafc" },
  "Keeshond": { coat: "#71717a", saddle: "#27272a" },
  "Saint Bernard": { coat: "#b91c1c", saddle: "#f8fafc" },
  "Bernese": { coat: "#09090b", saddle: "#b91c1c" },
  german_shepherd: { coat: "#8b5a2b", saddle: "#1e1e1e" },
  malinois: { coat: "#b45309", saddle: "#27272a" },
  doberman: { coat: "#18181b", saddle: "#92400e" },
  golden_retriever: { coat: "#d97706", saddle: "#fbbf24" },
  cane_corso: { coat: "#3f3f46", saddle: "#18181b" },
  bullmastiff: { coat: "#ca8a04", saddle: "#78350f" },
  akita: { coat: "#ea580c", saddle: "#f8fafc" },
  keeshond: { coat: "#71717a", saddle: "#27272a" },
  saint_bernard: { coat: "#b91c1c", saddle: "#f8fafc" },
  bernese: { coat: "#09090b", saddle: "#b91c1c" },
};

function ProceduralDog({ breed, position, animTime, isSprinting }) {
  const cfg = BREED_COLORS[breed] || BREED_COLORS[String(breed).toLowerCase()] || BREED_COLORS["Belgian Malinois"];
  const legCycle = Math.sin(animTime * (isSprinting ? 18 : 10));

  return (
    <group position={position}>
      {/* Dog Torso */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.3, 0.35, 0.85]} />
        <meshStandardMaterial color={cfg.coat} roughness={0.7} />
      </mesh>

      {/* Saddle / Blanket marking */}
      <mesh position={[0, 0.47, -0.05]}>
        <boxGeometry args={[0.32, 0.28, 0.55]} />
        <meshStandardMaterial color={cfg.saddle} roughness={0.8} />
      </mesh>

      {/* Tactical Pulling X-Back Harness */}
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[0.34, 0.37, 0.7]} />
        <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={0.4} roughness={0.3} />
      </mesh>

      {/* Dog Head & Muzzle */}
      <group position={[0, 0.7, 0.48]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.24, 0.24, 0.3]} />
          <meshStandardMaterial color={cfg.coat} roughness={0.7} />
        </mesh>
        {/* Muzzle */}
        <mesh position={[0, -0.05, 0.2]}>
          <boxGeometry args={[0.14, 0.14, 0.22]} />
          <meshStandardMaterial color="#18181b" roughness={0.9} />
        </mesh>
        {/* Ears */}
        <mesh position={[-0.09, 0.16, -0.05]} rotation={[0, 0, -0.2]}>
          <coneGeometry args={[0.06, 0.16, 4]} />
          <meshStandardMaterial color={cfg.saddle} />
        </mesh>
        <mesh position={[0.09, 0.16, -0.05]} rotation={[0, 0, 0.2]}>
          <coneGeometry args={[0.06, 0.16, 4]} />
          <meshStandardMaterial color={cfg.saddle} />
        </mesh>
      </group>

      {/* Front Left Leg */}
      <mesh position={[-0.14, 0.18, 0.3]} rotation={[legCycle * 0.7, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.035, 0.38]} />
        <meshStandardMaterial color={cfg.coat} />
      </mesh>
      {/* Front Right Leg */}
      <mesh position={[0.14, 0.18, 0.3]} rotation={[-legCycle * 0.7, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.035, 0.38]} />
        <meshStandardMaterial color={cfg.coat} />
      </mesh>
      {/* Back Left Leg */}
      <mesh position={[-0.14, 0.18, -0.3]} rotation={[-legCycle * 0.7, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.04, 0.38]} />
        <meshStandardMaterial color={cfg.coat} />
      </mesh>
      {/* Back Right Leg */}
      <mesh position={[0.14, 0.18, -0.3]} rotation={[legCycle * 0.7, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.04, 0.38]} />
        <meshStandardMaterial color={cfg.coat} />
      </mesh>

      {/* Tail Wag */}
      <mesh position={[0, 0.55, -0.45]} rotation={[0.4 + Math.sin(animTime * 12) * 0.2, Math.sin(animTime * 14) * 0.3, 0]}>
        <cylinderGeometry args={[0.035, 0.02, 0.35]} />
        <meshStandardMaterial color={cfg.saddle} />
      </mesh>
    </group>
  );
}

export function AlpineSkijoring({ isHarnessed, teamSize = 2 }) {
  const groupRef = useRef();
  const towlineRef = useRef();
  const animTimeRef = useRef(0);
  const isSprintingRef = useRef(false);

  // Get active selected breed
  const activeBreed = (typeof window !== "undefined" && (window.activeDogBreed || window.selectedDogBreed)) 
    ? (window.activeDogBreed || window.selectedDogBreed) 
    : "malinois";

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    animTimeRef.current += dt;

    if (!isHarnessed || typeof window === "undefined" || !window.playerWorldPos) {
      if (groupRef.current) groupRef.current.visible = false;
      return;
    }

    if (groupRef.current) groupRef.current.visible = true;

    const pPos = window.playerWorldPos;
    const rotY = pPos.rotationY || 0;
    const forwardX = Math.sin(rotY);
    const forwardZ = Math.cos(rotY);

    // Dogs run 6 meters ahead of the snowboarder
    const leadDist = 6.5;
    const dogX = pPos.x + forwardX * leadDist;
    const dogY = pPos.y;
    const dogZ = pPos.z + forwardZ * leadDist;

    if (groupRef.current) {
      groupRef.current.position.set(dogX, dogY, dogZ);
      groupRef.current.rotation.y = rotY;
    }

    // Apply skijoring forward pull force to player when flat or uphill
    if (window.isSkijoringActive) {
      const targetSpeed = window.isSkijoringSprint ? 52 : 36;
      window.playerCurrentSpeed = THREE.MathUtils.lerp(window.playerCurrentSpeed || 30, targetSpeed, dt * 2);
    }
  });

  return (
    <group ref={groupRef}>
      {/* 1, 2, or 4 Dogs in gangline formation */}
      {teamSize >= 1 && (
        <ProceduralDog
          breed={activeBreed}
          position={teamSize === 1 ? [0, 0, 0] : [-0.55, 0, 0]}
          animTime={animTimeRef.current}
          isSprinting={typeof window !== "undefined" && window.isSkijoringSprint}
        />
      )}
      {teamSize >= 2 && (
        <ProceduralDog
          breed={activeBreed}
          position={[0.55, 0, 0]}
          animTime={animTimeRef.current + 0.3}
          isSprinting={typeof window !== "undefined" && window.isSkijoringSprint}
        />
      )}
      {teamSize >= 4 && (
        <>
          <ProceduralDog
            breed={activeBreed}
            position={[-0.55, 0, 1.8]}
            animTime={animTimeRef.current + 0.6}
            isSprinting={typeof window !== "undefined" && window.isSkijoringSprint}
          />
          <ProceduralDog
            breed={activeBreed}
            position={[0.55, 0, 1.8]}
            animTime={animTimeRef.current + 0.9}
            isSprinting={typeof window !== "undefined" && window.isSkijoringSprint}
          />
        </>
      )}

      {/* Towline Gangline connector bar */}
      <mesh position={[0, 0.45, -0.6]}>
        <cylinderGeometry args={[0.02, 0.02, 1.4]} />
        <meshStandardMaterial color="#06b6d4" />
      </mesh>
    </group>
  );
}

export function SkijoringHUD({ isHarnessed, onToggleHarness, teamSize = 2, onCycleTeam }) {
  const [activeCommand, setActiveCommand] = useState(null);
  const [speedKmh, setSpeedKmh] = useState(36);

  const issueCommand = (cmd, callback) => {
    setActiveCommand(cmd);
    callback();
    setTimeout(() => setActiveCommand(null), 1400);
  };

  const handleHike = () => {
    soundEngine.playSkijoringWhistle?.(true);
    soundEngine.playDogPantSprint?.();
    if (typeof window !== "undefined") {
      window.isSkijoringSprint = true;
      setTimeout(() => {
        window.isSkijoringSprint = false;
      }, 5000);
    }
  };

  const handleGee = () => {
    soundEngine.playSkijoringWhistle?.(false);
    if (typeof window !== "undefined" && window.playerWorldPos) {
      window.playerWorldPos.rotationY += 0.25;
    }
  };

  const handleHaw = () => {
    soundEngine.playSkijoringWhistle?.(false);
    if (typeof window !== "undefined" && window.playerWorldPos) {
      window.playerWorldPos.rotationY -= 0.25;
    }
  };

  const handleWhoa = () => {
    soundEngine.playHarnessClink?.();
    if (typeof window !== "undefined") {
      window.isSkijoringSprint = false;
      window.playerCurrentSpeed = Math.max(12, (window.playerCurrentSpeed || 30) * 0.4);
    }
  };

  if (!isHarnessed) return null;

  return (
    <View style={styles.container}>
      <View style={styles.panel}>
        <View style={styles.topRow}>
          <Text style={styles.title}>🐕 ALPINE K-9 SKIJORING TEAM</Text>
          <TouchableOpacity style={styles.teamBadge} onPress={onCycleTeam}>
            <Text style={styles.teamText}>{teamSize}-DOG TEAM</Text>
          </TouchableOpacity>
        </View>

        {activeCommand && (
          <View style={styles.commandBanner}>
            <Text style={styles.commandText}>VOICE COMMAND: "{activeCommand}"</Text>
          </View>
        )}

        <View style={styles.commandGrid}>
          <TouchableOpacity
            style={[styles.cmdBtn, { backgroundColor: "#0284c7" }]}
            onPress={() => issueCommand("HAW! (LEFT)", handleHaw)}
          >
            <Text style={styles.cmdBtnText}>⬅️ HAW (LEFT)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.cmdBtn, { backgroundColor: "#e11d48" }]}
            onPress={() => issueCommand("HIKE! (SPRINT)", handleHike)}
          >
            <Text style={styles.cmdBtnText}>⚡ HIKE! (SPRINT)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.cmdBtn, { backgroundColor: "#0284c7" }]}
            onPress={() => issueCommand("GEE! (RIGHT)", handleGee)}
          >
            <Text style={styles.cmdBtnText}>➡️ GEE (RIGHT)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.cmdBtn, { backgroundColor: "#475569" }]}
            onPress={() => issueCommand("WHOA! (HALT)", handleWhoa)}
          >
            <Text style={styles.cmdBtnText}>🛑 WHOA (BRAKE)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 85,
    left: "50%",
    transform: [{ translateX: -190 }],
    width: 380,
    zIndex: 900,
  },
  panel: {
    backgroundColor: "rgba(11, 19, 41, 0.92)",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#06b6d4",
    padding: 12,
    shadowColor: "#06b6d4",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  teamBadge: {
    backgroundColor: "#0891b2",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  teamText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "bold",
  },
  commandBanner: {
    backgroundColor: "#0e7490",
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: "center",
    marginBottom: 8,
  },
  commandText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  commandGrid: {
    flexDirection: "row",
    gap: 6,
  },
  cmdBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  cmdBtnText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "900",
  },
});
