import React, { useState, useRef, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { soundEngine } from "./SoundEngine";

const DRONE_COUNT = 96;

export function WinterfestCelebration({ active, formation = "SNOWFLAKE" }) {
  const swarmRef = useRef();
  const fireworksRef = useRef();
  const fireworkShells = useRef([]);
  const animTime = useRef(0);

  // Procedural drone formation targets
  const { droneGeo, snowflakePos, mountainPos, riderPos } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const currPos = new Float32Array(DRONE_COUNT * 3);
    const sfPos = [];
    const mtPos = [];
    const rdPos = [];

    // 1. Snowflake: 6 arms + ring
    for (let i = 0; i < DRONE_COUNT; i++) {
      const arm = i % 6;
      const angle = (arm / 6) * Math.PI * 2;
      const dist = 5 + (Math.floor(i / 6) * 2.8);
      sfPos.push(
        Math.cos(angle) * dist,
        220 + (i % 3) * 2,
        Math.sin(angle) * dist + 700
      );

      // 2. Mountain Crest: pyramid shape
      const row = Math.floor(i / 12);
      const col = (i % 12) - 6;
      mtPos.push(
        col * 4.5,
        250 - row * 5.0,
        700 - row * 3.0
      );

      // 3. Spinning Snowboarder
      const t = (i / DRONE_COUNT) * Math.PI * 2;
      rdPos.push(
        Math.cos(t) * 18,
        225 + Math.sin(t * 2) * 8,
        700 + Math.sin(t) * 12
      );

      currPos[i * 3] = sfPos[i * 3];
      currPos[i * 3 + 1] = sfPos[i * 3 + 1];
      currPos[i * 3 + 2] = sfPos[i * 3 + 2];
    }

    geo.setAttribute("position", new THREE.BufferAttribute(currPos, 3));
    return {
      droneGeo: geo,
      snowflakePos: sfPos,
      mountainPos: mtPos,
      riderPos: rdPos,
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    animTime.current += dt;

    if (!active || !swarmRef.current) return;

    const posAttr = swarmRef.current.geometry.attributes.position;
    const targetArr = formation === "MOUNTAIN" 
      ? mountainPos 
      : (formation === "RIDER" ? riderPos : snowflakePos);

    for (let i = 0; i < DRONE_COUNT; i++) {
      const tx = targetArr[i * 3];
      const ty = targetArr[i * 3 + 1] + Math.sin(animTime.current * 2 + i) * 1.5;
      const tz = targetArr[i * 3 + 2];

      posAttr.setXYZ(
        i,
        THREE.MathUtils.lerp(posAttr.getX(i), tx, dt * 2.5),
        THREE.MathUtils.lerp(posAttr.getY(i), ty, dt * 2.5),
        THREE.MathUtils.lerp(posAttr.getZ(i), tz, dt * 2.5)
      );
    }
    posAttr.needsUpdate = true;
  });

  return (
    <group>
      {/* 96 Synchronized Drone Light Swarm */}
      <points ref={swarmRef} geometry={droneGeo} visible={active}>
        <pointsMaterial
          size={1.8}
          color="#38bdf8"
          emissive="#0284c7"
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Base Village Festive Holiday String Lights */}
      {active && (
        <group position={[0, 182, 850]}>
          <pointLight color="#f59e0b" intensity={3.5} distance={40} />
          <pointLight color="#ec4899" intensity={2.5} distance={30} position={[15, 4, -10]} />
          <pointLight color="#06b6d4" intensity={2.5} distance={30} position={[-15, 4, -10]} />
        </group>
      )}
    </group>
  );
}

export function WinterfestHUD({ active, onToggle, formation, onSetFormation }) {
  const [shellBursting, setShellBursting] = useState(false);

  const handleLaunchFireworks = () => {
    soundEngine.playFireworkMortarLaunch?.();
    setShellBursting(true);
    setTimeout(() => {
      soundEngine.playFireworkBurstReport?.();
    }, 700);
    setTimeout(() => {
      setShellBursting(false);
    }, 2500);
  };

  const handleChime = () => {
    soundEngine.playDroneSwarmChime?.();
  };

  if (!active) return null;

  return (
    <View style={styles.container}>
      <View style={styles.panel}>
        <View style={styles.topRow}>
          <Text style={styles.title}>🎆 WINTERFEST DRONE SHOW & FIREWORKS</Text>
          <TouchableOpacity
            style={[styles.toggleBtn, active && styles.toggleBtnActive]}
            onPress={onToggle}
          >
            <Text style={styles.toggleBtnText}>{active ? "ACTIVE [ON]" : "STANDBY [OFF]"}</Text>
          </TouchableOpacity>
        </View>

        {active && (
          <View style={styles.controlsRow}>
            <View style={styles.formationRow}>
              <TouchableOpacity
                style={[styles.formBtn, formation === "SNOWFLAKE" && styles.formBtnActive]}
                onPress={() => onSetFormation("SNOWFLAKE")}
              >
                <Text style={styles.formBtnText}>❄️ SNOWFLAKE</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.formBtn, formation === "MOUNTAIN" && styles.formBtnActive]}
                onPress={() => onSetFormation("MOUNTAIN")}
              >
                <Text style={styles.formBtnText}>⛰️ MOUNTAIN</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.formBtn, formation === "RIDER" && styles.formBtnActive]}
                onPress={() => onSetFormation("RIDER")}
              >
                <Text style={styles.formBtnText}>🏂 RIDER</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.fireworkBtn} onPress={handleLaunchFireworks}>
                <Text style={styles.fireworkBtnText}>
                  {shellBursting ? "✨ BURSTING OVER THE PEAK!" : "🚀 LAUNCH MORTAR SHELL"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.chimeBtn} onPress={handleChime}>
                <Text style={styles.chimeBtnText}>🎶 SWARM CHIME</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 90,
    left: "50%",
    transform: [{ translateX: -190 }],
    width: 380,
    zIndex: 850,
  },
  panel: {
    backgroundColor: "rgba(11, 19, 41, 0.92)",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#ec4899",
    padding: 10,
    shadowColor: "#ec4899",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  toggleBtn: {
    backgroundColor: "#334155",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: "#ec4899",
  },
  toggleBtnText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
  },
  controlsRow: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
    paddingTop: 8,
  },
  formationRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 8,
  },
  formBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
  },
  formBtnActive: {
    backgroundColor: "#0284c7",
  },
  formBtnText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "800",
  },
  actionRow: {
    flexDirection: "row",
    gap: 6,
  },
  fireworkBtn: {
    flex: 2,
    backgroundColor: "#f43f5e",
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: "center",
  },
  fireworkBtnText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "900",
  },
  chimeBtn: {
    flex: 1,
    backgroundColor: "#8b5cf6",
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: "center",
  },
  chimeBtnText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
  },
});
