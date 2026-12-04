import {
  SPECTRAL_CLASSES,
  PLANET_BIOMES,
  proceduralSystem,
  generateProceduralSector,
} from './ProceduralGalaxy.js';
import {
  DAMAGE_TYPE_MULTIPLIERS,
  createCombatShip,
  acquireTargetLock,
  applyTacticalDamage,
  fireWeapon,
  tickCombatShip,
} from './TacticalCombatSystem.js';
import {
  INITIAL_FACTIONS,
  ANOMALY_CHAINS,
  createDiplomacyState,
  adjustFactionReputation,
  proposeTreaty,
  resolveAnomalyEvent,
} from './DiplomacyAndAnomalies.js';
import {
  serializeGalaxy,
  saveSlot,
  loadGameState,
  listSaveSlots,
  exportUserData,
} from './GalaxySaveManager.js';

export const Interstellar4XEngine = {
  SPECTRAL_CLASSES,
  PLANET_BIOMES,
  proceduralSystem,
  generateProceduralSector,
  DAMAGE_TYPE_MULTIPLIERS,
  createCombatShip,
  acquireTargetLock,
  applyTacticalDamage,
  fireWeapon,
  tickCombatShip,
  INITIAL_FACTIONS,
  ANOMALY_CHAINS,
  createDiplomacyState,
  adjustFactionReputation,
  proposeTreaty,
  resolveAnomalyEvent,
  serializeGalaxy,
  saveSlot,
  loadGameState,
  listSaveSlots,
  exportUserData,
};

if (typeof window !== 'undefined') {
  window.Interstellar4XEngine = Interstellar4XEngine;
}
