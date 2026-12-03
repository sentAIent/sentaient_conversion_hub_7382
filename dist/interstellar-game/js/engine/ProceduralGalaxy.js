/**
 * ProceduralGalaxy.js
 * Deterministic seeded procedural galaxy, spectral star classes, and planetary biome generator.
 */

export const SPECTRAL_CLASSES = [
  { code: 'O', name: 'Blue Supergiant', color: '#64a8ff', tempK: 34000, luminosity: 40000, weight: 2 },
  { code: 'B', name: 'Blue-White Giant', color: '#9ec5ff', tempK: 18000, luminosity: 1200, weight: 5 },
  { code: 'A', name: 'White Main Sequence', color: '#e6f0ff', tempK: 8500, luminosity: 35, weight: 10 },
  { code: 'F', name: 'Yellow-White Star', color: '#fff4d6', tempK: 6600, luminosity: 4.5, weight: 15 },
  { code: 'G', name: 'Yellow Dwarf (Sol-type)', color: '#ffe38f', tempK: 5778, luminosity: 1.0, weight: 22 },
  { code: 'K', name: 'Orange Dwarf', color: '#ffb366', tempK: 4400, luminosity: 0.35, weight: 22 },
  { code: 'M', name: 'Red Dwarf', color: '#ff6e59', tempK: 3100, luminosity: 0.04, weight: 18 },
  { code: 'Pulsar', name: 'Millisecond Pulsar', color: '#00f3ff', tempK: 650000, luminosity: 800, weight: 3 },
  { code: 'BlackHole', name: 'Singularity Core', color: '#a855f7', tempK: 0, luminosity: 0.001, weight: 3 },
];

export const PLANET_BIOMES = [
  { id: 'Terran', label: 'Terran Biosphere', habitability: 0.95, resources: ['Biomass', 'Water', 'Titanium'] },
  { id: 'Oceanic', label: 'Pelagic Ocean World', habitability: 0.80, resources: ['Deuterium', 'Water', 'Kelp'] },
  { id: 'Desert', label: 'Arid Dune World', habitability: 0.45, resources: ['Silicon', 'Titanium', 'Solar'] },
  { id: 'Volcanic', label: 'Magma Tectonic World', habitability: 0.15, resources: ['Iridium', 'Geothermal', 'DarkOre'] },
  { id: 'Cryo', label: 'Cryogenic Ice World', habitability: 0.25, resources: ['Helium-3', 'Water', 'CryoCrystal'] },
  { id: 'GasGiant', label: 'Jovian Gas Giant', habitability: 0.05, resources: ['Hydrogen', 'Helium-3', 'Antimatter'] },
  { id: 'AetherCrystal', label: 'Aether Crystalline World', habitability: 0.35, resources: ['AetherShard', 'QuantumDust', 'Iridium'] },
];

function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickWeighted(rng, items) {
  const total = items.reduce((acc, item) => acc + item.weight, 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

export function proceduralSystem(galaxySeed, sectorId = 0, systemIndex = 0) {
  const numericSeed = hashSeed(`${galaxySeed}:${sectorId}:${systemIndex}`);
  const rng = mulberry32(numericSeed);
  const star = pickWeighted(rng, SPECTRAL_CLASSES);
  const planetCount = star.code === 'BlackHole' ? Math.floor(rng() * 3) + 1 : Math.floor(rng() * 6) + 2;

  const planets = [];
  for (let i = 0; i < planetCount; i += 1) {
    const orbitalRadius = Number((0.45 + i * (0.65 + rng() * 0.9)).toFixed(2));
    const biome = PLANET_BIOMES[Math.floor(rng() * PLANET_BIOMES.length)];
    planets.push({
      id: `sys-${sectorId}-${systemIndex}-p${i + 1}`,
      orbitIndex: i + 1,
      orbitalRadius,
      planetBiome: biome.id,
      biomeLabel: biome.label,
      habitability: biome.habitability,
      resources: biome.resources,
      richness: Number((0.6 + rng() * 1.4).toFixed(2)),
    });
  }

  return {
    galaxySeed,
    sectorId,
    systemIndex,
    systemId: `SEC-${sectorId}-SYS-${systemIndex}`,
    spectralClass: star.code,
    spectralName: star.name,
    starColor: star.color,
    temperatureK: star.tempK,
    luminosity: star.luminosity,
    planets,
  };
}

export function generateProceduralSector(galaxySeed = 'AETHER-2026', sectorId = 0, count = 12) {
  const systems = [];
  for (let i = 0; i < count; i += 1) {
    systems.push(proceduralSystem(galaxySeed, sectorId, i));
  }
  return { galaxySeed, sectorId, systems };
}
