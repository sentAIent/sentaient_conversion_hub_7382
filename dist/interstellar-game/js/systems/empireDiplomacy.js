/**
 * AI Empire Diplomacy, Territory Borders & Deep-Space Anomaly Events (vs. Stellaris)
 */
(function (global) {
  const DEFAULT_FACTIONS = [
    { id: 'terran', name: 'Terran Hegemony', ethos: 'Militarist / Industrial', color: '#38bdf8', relation: 25, stance: 'NEUTRAL', sectorsControlled: 14 },
    { id: 'xylar', name: 'Xylar Collective', ethos: 'Hive Mind / Bio-Adaptive', color: '#a855f7', relation: -35, stance: 'RIVAL', sectorsControlled: 11 },
    { id: 'aether', name: 'Aether Ascendancy', ethos: 'Xenophile / Scientific', color: '#34d399', relation: 60, stance: 'ALLY', sectorsControlled: 9 },
    { id: 'valkyrie', name: 'Valkyrie Syndicate', ethos: 'Mercantile / Freebooter', color: '#fbbf24', relation: 5, stance: 'NEUTRAL', sectorsControlled: 7 },
  ];

  const ANOMALY_CHAINS = [
    {
      id: 'dyson-echo',
      title: 'Subspace Dyson Echo',
      description: 'Sensors detect harmonic tachyon pulses inside an abandoned megastructure shell.',
      choices: [
        { id: 'harvest', label: 'Harvest Exotic Energy (+400 Tritium, -10 Aether relation)', relationDelta: -10, reward: { tritium: 400 } },
        { id: 'study', label: 'Share Telemetry (+20 Aether relation, +1 Tech Level)', relationDelta: 20, reward: { research: 250 } },
      ],
    },
    {
      id: 'derelict-dreadnought',
      title: 'Drifting Precursor Dreadnought',
      description: 'A 4-kilometer derelict hull orbits a neutron star with active shield capacitors.',
      choices: [
        { id: 'salvage', label: 'Salvage Railgun Core (+350 Titanium)', relationDelta: 0, reward: { titanium: 350 } },
        { id: 'reactivate', label: 'Reboot AI Core (+1 Escort Wingman)', relationDelta: 5, reward: { wingman: 1 } },
      ],
    },
  ];

  function createDiplomacyState() {
    return {
      factions: DEFAULT_FACTIONS.map((f) => ({ ...f })),
      resolvedAnomalies: [],
    };
  }

  function updateFactionRelation(state, factionId, delta) {
    const faction = state.factions.find((f) => f.id === factionId);
    if (!faction) return null;
    faction.relation = Math.max(-100, Math.min(100, faction.relation + delta));
    if (faction.relation >= 50) faction.stance = 'ALLY';
    else if (faction.relation <= -60) faction.stance = 'AT_WAR';
    else if (faction.relation <= -20) faction.stance = 'RIVAL';
    else faction.stance = 'NEUTRAL';
    return { ...faction };
  }

  function resolveAnomalyChoice(state, anomalyId, choiceId, targetFactionId) {
    const anomaly = ANOMALY_CHAINS.find((a) => a.id === anomalyId);
    if (!anomaly) return null;
    const choice = anomaly.choices.find((c) => c.id === choiceId);
    if (!choice) return null;
    state.resolvedAnomalies.push({ anomalyId, choiceId, resolvedAt: new Date().toISOString() });
    if (targetFactionId && choice.relationDelta !== 0) {
      updateFactionRelation(state, targetFactionId, choice.relationDelta);
    }
    return { anomaly: anomaly.title, choice: choice.label, reward: choice.reward };
  }

  global.InterstellarDiplomacy = {
    ANOMALY_CHAINS,
    createDiplomacyState,
    updateFactionRelation,
    resolveAnomalyChoice,
  };
})(window);
