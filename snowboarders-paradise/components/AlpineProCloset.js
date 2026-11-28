import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { soundEngine } from "./SoundEngine";

const OUTERWEAR_STYLES = [
  { id: "alpenglow_gold", name: "3L GORE-TEX Pro: Alpenglow Gold", color: "#f59e0b", secondary: "#b45309" },
  { id: "glacier_teal", name: "3L GORE-TEX Pro: Deep Glacier Teal", color: "#0d9488", secondary: "#115e59" },
  { id: "stealth_black", name: "3L GORE-TEX Pro: Stealth Obsidian", color: "#27272a", secondary: "#18181b" },
  { id: "avalanche_orange", name: "3L GORE-TEX Pro: Avalanche Beacon Orange", color: "#ea580c", secondary: "#c2410c" },
  { id: "blizzard_violet", name: "3L GORE-TEX Pro: Blizzard Violet", color: "#7c3aed", secondary: "#5b21b6" },
];

const GOGGLE_LENSES = [
  { id: "sonar_amber", name: "Polarized Sonar Amber", tint: "rgba(245, 158, 11, 0.12)", desc: "High contrast storm & flat light" },
  { id: "black_chrome", name: "Mirror Black Chrome", tint: "rgba(15, 23, 42, 0.25)", desc: "Extreme high-altitude bluebird glare" },
  { id: "glacier_rose", name: "Photochromic Glacier Rose", tint: "rgba(244, 63, 94, 0.10)", desc: "Dynamic light adaptation" },
];

const SPONSORS = [
  { id: "redbull", name: "Red Bull Energy", icon: "🐂" },
  { id: "goretex", name: "GORE-TEX Pro", icon: "💎" },
  { id: "burton", name: "Burton [ak]", icon: "🏂" },
  { id: "oakley", name: "Oakley Prizm", icon: "🕶️" },
  { id: "bca", name: "BCA Backcountry Access", icon: "🎒" },
];

export function AlpineProCloset({ isOpen, onClose }) {
  const [selectedOuterwear, setSelectedOuterwear] = useState(OUTERWEAR_STYLES[0].id);
  const [selectedLens, setSelectedLens] = useState(GOGGLE_LENSES[0].id);
  const [activeSponsors, setActiveSponsors] = useState(["redbull", "goretex"]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("alpine_pro_closet");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.outerwear) setSelectedOuterwear(parsed.outerwear);
          if (parsed.lens) setSelectedLens(parsed.lens);
          if (parsed.sponsors) setActiveSponsors(parsed.sponsors);
        } catch (e) {}
      }
    }
  }, []);

  const handleSelectOuterwear = (id) => {
    soundEngine.playZipperPull?.();
    setSelectedOuterwear(id);
    const item = OUTERWEAR_STYLES.find((o) => o.id === id);
    if (typeof window !== "undefined") {
      window.playerOuterwearColor = item ? item.color : "#f59e0b";
      saveConfig({ outerwear: id, lens: selectedLens, sponsors: activeSponsors });
    }
  };

  const handleSelectLens = (id) => {
    soundEngine.playGoggleMagneticSnap?.();
    setSelectedLens(id);
    const item = GOGGLE_LENSES.find((l) => l.id === id);
    if (typeof window !== "undefined") {
      window.playerGoggleTint = item ? item.tint : "none";
      saveConfig({ outerwear: selectedOuterwear, lens: id, sponsors: activeSponsors });
    }
  };

  const handleToggleSponsor = (id) => {
    soundEngine.playPassportStamp?.();
    setActiveSponsors((prev) => {
      const next = prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id];
      saveConfig({ outerwear: selectedOuterwear, lens: selectedLens, sponsors: next });
      return next;
    });
  };

  const saveConfig = (cfg) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("alpine_pro_closet", JSON.stringify(cfg));
    }
  };

  if (!isOpen) return null;

  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🧥 THE PRO CLOSET: TECHNICAL ALPINE GEAR</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.subtitle}>
          Equip pro athlete 3L GORE-TEX Pro storm shells, magnetic quick-swap optical lenses, and die-cut sponsor vinyl decals. (Strictly zero headlamps - slope lit by moonlight, flares & fireworks).
        </Text>

        <ScrollView style={styles.scrollArea}>
          {/* Section 1: 3L GORE-TEX Outerwear */}
          <Text style={styles.sectionHeader}>1. 3L GORE-TEX PRO STORM SHELL & BIB COLORWAYS</Text>
          <View style={styles.outerwearList}>
            {OUTERWEAR_STYLES.map((o) => (
              <TouchableOpacity
                key={o.id}
                style={[styles.outerwearRow, selectedOuterwear === o.id && styles.outerwearRowActive]}
                onPress={() => handleSelectOuterwear(o.id)}
              >
                <View style={[styles.colorChip, { backgroundColor: o.color }]} />
                <Text style={[styles.outerwearText, selectedOuterwear === o.id && styles.outerwearTextActive]}>
                  {o.name}
                </Text>
                {selectedOuterwear === o.id && <Text style={styles.equippedBadge}>EQUIPPED</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* Section 2: Magnetic Goggle Lenses */}
          <Text style={styles.sectionHeader}>2. MAGNETIC QUICK-SWAP GOGGLE OPTICS</Text>
          <View style={styles.lensGrid}>
            {GOGGLE_LENSES.map((l) => (
              <TouchableOpacity
                key={l.id}
                style={[styles.lensCard, selectedLens === l.id && styles.lensCardActive]}
                onPress={() => handleSelectLens(l.id)}
              >
                <Text style={styles.lensName}>{l.name}</Text>
                <Text style={styles.lensDesc}>{l.desc}</Text>
                {selectedLens === l.id && <Text style={styles.equippedLens}>LOCKED [SNAP]</Text>}
              </TouchableOpacity>
            ))}
          </View>

          {/* Section 3: Sponsor Die-Cuts */}
          <Text style={styles.sectionHeader}>3. TOPSHEET DIE-CUT SPONSOR DECALS</Text>
          <View style={styles.sponsorRow}>
            {SPONSORS.map((s) => {
              const active = activeSponsors.includes(s.id);
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.sponsorChip, active && styles.sponsorChipActive]}
                  onPress={() => handleToggleSponsor(s.id)}
                >
                  <Text style={styles.sponsorIcon}>{s.icon}</Text>
                  <Text style={[styles.sponsorText, active && styles.sponsorTextActive]}>
                    {s.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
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
    maxWidth: 680,
    maxHeight: "86%",
    backgroundColor: "#0b1329",
    borderRadius: 16,
    borderWidth: 1.5,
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
    paddingBottom: 10,
    marginBottom: 8,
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
    marginBottom: 14,
  },
  scrollArea: {
    flex: 1,
  },
  sectionHeader: {
    color: "#38bdf8",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 10,
    marginBottom: 8,
  },
  outerwearList: {
    gap: 6,
    marginBottom: 12,
  },
  outerwearRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111c38",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  outerwearRowActive: {
    borderColor: "#38bdf8",
    backgroundColor: "rgba(2, 132, 199, 0.15)",
  },
  colorChip: {
    width: 22,
    height: 22,
    borderRadius: 6,
    marginRight: 10,
  },
  outerwearText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
  outerwearTextActive: {
    color: "#f8fafc",
    fontWeight: "900",
  },
  equippedBadge: {
    color: "#38bdf8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  lensGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  lensCard: {
    flex: 1,
    backgroundColor: "#111c38",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  lensCardActive: {
    borderColor: "#eab308",
    backgroundColor: "rgba(234, 179, 8, 0.15)",
  },
  lensName: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 4,
  },
  lensDesc: {
    color: "#94a3b8",
    fontSize: 9,
    lineHeight: 12,
  },
  equippedLens: {
    color: "#eab308",
    fontSize: 9,
    fontWeight: "900",
    marginTop: 6,
  },
  sponsorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 16,
  },
  sponsorChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111c38",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  sponsorChipActive: {
    borderColor: "#22c55e",
    backgroundColor: "rgba(34, 197, 94, 0.15)",
  },
  sponsorIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  sponsorText: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "700",
  },
  sponsorTextActive: {
    color: "#4ade80",
    fontWeight: "900",
  },
});
