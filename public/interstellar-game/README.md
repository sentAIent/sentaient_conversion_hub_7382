# Interstellar — Galactic Strategy & 3D WebGL Space Sim

Interstellar is a cross-platform 3D WebGL galactic 4X strategy and space combat game built with Three.js, React, Capacitor (iOS & Android), and Supabase.

## Features
- **Seeded Procedural Galaxy**: Deterministic O/B/A/F/G/K/M/Pulsar/BlackHole star systems and planetary biomes (`js/engine/ProceduralGalaxy.js`).
- **Tactical 3-Layer Combat**: Shield, Armor, and Hull damage model with EMP/Thermal/Kinetic/Plasma multipliers and subsystem target locks (`js/engine/TacticalCombatSystem.js`).
- **AI Empire Diplomacy & Anomalies**: Faction reputation, treaties, territory border tariffs, and chained deep-space anomaly events (`js/engine/DiplomacyAndAnomalies.js`).
- **Multi-Slot IndexedDB + Cloud Save**: Versioned local-first IndexedDB save slots and GDPR JSON portability export (`js/engine/GalaxySaveManager.js`).
- **Store Compliance**: Apple PrivacyInfo.xcprivacy, Info.plist usage descriptions, Guideline 5.1.2(i) AI consent, Guideline 1.2 AI content reporting, Android Target SDK 36, 16 KB page alignment, and R8/ProGuard minification.

## Development
```bash
npm install
npm run dev
npm run build
```
