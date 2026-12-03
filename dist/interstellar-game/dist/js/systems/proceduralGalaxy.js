/**
 * Seeded Procedural Galaxy, Star Classes & Planetary Biome Generator (vs. No Man's Sky)
 */
(function (global) {
  const STAR_CLASSES = [
    { code: 'O', name: 'Blue Hypergiant', color: '#60a5fa', tempK: 35000, rarity: 0.04 },
    { code: 'B', name: 'Blue-White Giant', color: '#93c5fd', tempK: 18000, rarity: 0.08 },
    { code: 'A', name: 'White Main Sequence', color: '#e0f2fe', tempK: 8500, rarity: 0.14 },
    { code: 'F', name: 'Yellow-White Dwarf', color: '#fef08a', tempK: 6500, rarity: 0.18 },
    { code: 'G', name: 'Yellow Sol-Type', color: '#fde047', tempK: 5800, rarity: 0.22 },
    { code: 'K', name: 'Orange Dwarf', color: '#fb923c', tempK: 4200, rarity: 0.18 },
    { code: 'M', name: 'Red Dwarf', color: '#f87171', tempK: 3100, rarity: 0.12 },
    { code: 'BH', name: 'Singularity Core', color: '#c084fc', tempK: 0, rarity: 0.04 },
  ];

  const BIOMES = [
    { type: 'Terran Biosphere', resources: ['Water', 'Bio-Polymers', 'Titanium'], habitability: 0.92 },
    { type: 'Volcanic Foundry', resources: ['Obsidian', 'Thermal Isotopes', 'Titanium'], habitability: 0.25 },
    { type: 'Cryo-Ocean', resources: ['Deuterium', 'Liquid Nitrogen', 'Helium-3'], habitability: 0.45 },
    { type: 'Gas Leviathan', resources: ['Tritium', 'Xenon', 'Antimatter'], habitability: 0.10 },
    { type: 'Crystalline Spire', resources: ['Quantum Quartz', 'Dark Matter', 'Aetherium'], habitability: 0.55 },
  ];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateProceduralGalaxy(seedInput, systemCount) {
    const seed = typeof seedInput === 'number' ? seedInput : 424242;
    const count = Math.max(8, Math.min(200, systemCount || 48));
    const rand = mulberry32(seed);
    const systems = [];

    for (let i = 0; i < count; i++) {
      const starClass = STAR_CLASSES[Math.floor(rand() * STAR_CLASSES.length)];
      const angle = i * 0.65 + rand() * 0.4;
      const radius = 120 + Math.sqrt(i + 1) * 140 + rand() * 60;
      const planetCount = 1 + Math.floor(rand() * 5);
      const planets = [];
      for (let p = 0; p < planetCount; p++) {
        const biome = BIOMES[Math.floor(rand() * BIOMES.length)];
        planets.push({
          id: `sys-${i}-p-${p}`,
          name: `${starClass.code}-${seed % 1000}-${i + 1}.${p + 1}`,
          biome: biome.type,
          resources: biome.resources,
          habitability: biome.habitability,
          richness: Number((0.5 + rand() * 1.5).toFixed(2)),
        });
      }
      systems.push({
        id: `sys-${i}`,
        name: `Sector ${starClass.code}-${(100 + i * 7).toString(16).toUpperCase()}`,
        starClass,
        x: Math.round(Math.cos(angle) * radius),
        y: Math.round(Math.sin(angle) * radius),
        z: Math.round((rand() - 0.5) * 180),
        planets,
      });
    }

    return { seed, generatedAt: new Date().toISOString(), systems };
  }

  global.InterstellarGalaxyGen = {
    STAR_CLASSES,
    BIOMES,
    generateProceduralGalaxy,
  };
})(window);
