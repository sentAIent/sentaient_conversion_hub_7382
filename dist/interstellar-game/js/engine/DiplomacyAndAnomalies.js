/**
 * DiplomacyAndAnomalies.js
 * AI Empire Diplomacy, territory border stances, treaties, warScore, and chained deep-space anomaly events.
 */

export const INITIAL_FACTIONS = [
  {
    id: 'aether-directorate',
    name: 'Aether Directorate',
    diplomaticStance: 'Friendly',
    factionReputation: 42,
    treaty: ['Non-Aggression', 'Trade Pact'],
    warScore: 0,
    territorySectors: [0, 1, 2],
    tariffRate: 0.04,
  },
  {
    id: 'solaris-concord',
    name: 'Solaris Concord',
    diplomaticStance: 'Neutral',
    factionReputation: 10,
    treaty: [],
    warScore: 0,
    territorySectors: [3, 4],
    tariffRate: 0.08,
  },
  {
    id: 'krell-syndicate',
    name: 'Krell Syndicate',
    diplomaticStance: 'Hostile',
    factionReputation: -55,
    treaty: [],
    warScore: -18,
    territorySectors: [5, 6],
    tariffRate: 0.18,
  },
  {
    id: 'voidborn-collective',
    name: 'Voidborn Collective',
    diplomaticStance: 'War',
    factionReputation: -90,
    treaty: [],
    warScore: -45,
    territorySectors: [7, 8],
    tariffRate: 0.35,
  },
];

export const ANOMALY_CHAINS = [
  {
    id: 'anomaly-precursor-beacon',
    title: 'Precursor Subspace Beacon',
    stage: 1,
    description: 'Long-range sensors detect a phase-shifted obelisk broadcasting ancient star-charts.',
    choices: [
      { id: 'decode', label: 'Decode Harmonic Telemetry', reward: { credits: 450, researchPoints: 120, reputationDelta: { 'aether-directorate': 10 } } },
      { id: 'salvage', label: 'Strip Neutronium Core', reward: { credits: 850, researchPoints: 20, reputationDelta: { 'aether-directorate': -12, 'krell-syndicate': 8 } } },
    ],
  },
  {
    id: 'anomaly-quantum-rift',
    title: 'Collapsed Quantum Filament',
    stage: 1,
    description: 'An unstable micro-wormhole emits concentrated dark-energy particles near the sector border.',
    choices: [
      { id: 'stabilize', label: 'Deploy Containment Field', reward: { credits: 320, researchPoints: 180, reputationDelta: { 'solaris-concord': 14 } } },
      { id: 'harvest', label: 'Siphon Antimatter Surge', reward: { credits: 920, hullDamage: 120, reputationDelta: { 'solaris-concord': -8 } } },
    ],
  },
];

export function computeStanceFromReputation(rep) {
  if (rep >= 65) return 'Allied';
  if (rep >= 25) return 'Friendly';
  if (rep >= -24) return 'Neutral';
  if (rep >= -69) return 'Hostile';
  return 'War';
}

export function createDiplomacyState() {
  return INITIAL_FACTIONS.map((f) => ({ ...f, treaty: [...f.treaty], territorySectors: [...f.territorySectors] }));
}

export function adjustFactionReputation(factions, factionId, delta) {
  return factions.map((f) => {
    if (f.id !== factionId) return f;
    const nextRep = Math.max(-100, Math.min(100, f.factionReputation + delta));
    const diplomaticStance = computeStanceFromReputation(nextRep);
    return {
      ...f,
      factionReputation: nextRep,
      diplomaticStance,
      warScore: diplomaticStance === 'War' ? f.warScore - 5 : Math.max(0, f.warScore),
    };
  });
}

export function proposeTreaty(factions, factionId, treatyName) {
  const faction = factions.find((f) => f.id === factionId);
  if (!faction) return { accepted: false, reason: 'Unknown faction', factions };
  if (faction.factionReputation < 15 && treatyName !== 'Ceasefire') {
    return { accepted: false, reason: 'Insufficient factionReputation (requires >= 15)', factions };
  }
  const updated = factions.map((f) => {
    if (f.id !== factionId) return f;
    const nextTreaties = f.treaty.includes(treatyName) ? f.treaty : [...f.treaty, treatyName];
    return { ...f, treaty: nextTreaties, diplomaticStance: treatyName === 'Mutual Defense' ? 'Allied' : f.diplomaticStance };
  });
  return { accepted: true, treaty: treatyName, factions: updated };
}

export function resolveAnomalyEvent(anomalyId, choiceId, factions) {
  const anomalyEvent = ANOMALY_CHAINS.find((a) => a.id === anomalyId);
  if (!anomalyEvent) return { ok: false, reason: 'Anomaly not found', factions };
  const choice = anomalyEvent.choices.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, reason: 'Invalid choice', factions };

  let nextFactions = factions;
  if (choice.reward.reputationDelta) {
    for (const [fId, delta] of Object.entries(choice.reward.reputationDelta)) {
      nextFactions = adjustFactionReputation(nextFactions, fId, delta);
    }
  }

  return {
    ok: true,
    anomalyEvent,
    choice,
    reward: choice.reward,
    factions: nextFactions,
  };
}
