// TrailGradingSystem.js - FATMAP / Strava 3D Benchmark Integration
// Implements: Multi-zone trail difficulty grading, terrain park feature grading, and slalom timing gates

export const TRAIL_DIFFICULTIES = {
  GREEN_CIRCLE: {
    id: 'green',
    name: 'Green Circle',
    category: 'Beginner',
    color: '#22c55e',
    slopeDegRange: [10, 18],
    description: 'Gentle groomed cruisers, wide runouts, zero natural hazards.'
  },
  BLUE_SQUARE: {
    id: 'blue',
    name: 'Blue Square',
    category: 'Intermediate',
    color: '#38bdf8',
    slopeDegRange: [19, 28],
    description: 'Moderate rolling pitches, banked side-hits, and light moguls.'
  },
  BLACK_DIAMOND: {
    id: 'black',
    name: 'Black Diamond',
    category: 'Advanced',
    color: '#0f172a',
    borderColor: '#e2e8f0',
    slopeDegRange: [29, 38],
    description: 'Steep glades, sustained pitches, tight tree chutes, and natural drop-offs.'
  },
  DOUBLE_BLACK: {
    id: 'double_black',
    name: 'Double Black Diamond',
    category: 'Expert',
    color: '#000000',
    accentColor: '#ef4444',
    slopeDegRange: [39, 48],
    description: 'Exposed cliff bands, mandatory straight-lines, and un-groomed chutes.'
  },
  EXTREME_BACKCOUNTRY: {
    id: 'extreme_backcountry',
    name: 'Extreme Backcountry Couloir',
    category: 'Pro Freeride',
    color: '#dc2626',
    slopeDegRange: [49, 65],
    description: '50°+ glaciated couloirs, avalanche run-paths, and no-fall zones.'
  }
};

export const PARK_FEATURES = [
  { id: 'park_s', name: 'Small Tabletop', sizeM: 3.5, diff: 'green' },
  { id: 'park_m', name: 'Medium Step-Up', sizeM: 7.5, diff: 'blue' },
  { id: 'park_l', name: 'Large Step-Over', sizeM: 14.0, diff: 'black' },
  { id: 'park_xl', name: 'Big Air Pro Kicker', sizeM: 24.0, diff: 'double_black' }
];

export class SlalomGateTimer {
  constructor(gates = []) {
    this.gates = gates; // Array of { id, position: [x,y,z], passed: false, splitTime: 0 }
    this.startTime = null;
    this.finishTime = null;
    this.currentGateIdx = 0;
    this.penaltiesMs = 0;
  }

  start() {
    this.startTime = Date.now();
    this.currentGateIdx = 0;
    this.penaltiesMs = 0;
    this.gates.forEach(g => { g.passed = false; g.splitTime = 0; });
  }

  checkGatePassage(riderPosition) {
    if (this.currentGateIdx >= this.gates.length) return null;

    const gate = this.gates[this.currentGateIdx];
    const dx = riderPosition[0] - gate.position[0];
    const dz = riderPosition[2] - gate.position[2];
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < 4.0) { // Passed through gate
      gate.passed = true;
      gate.splitTime = Date.now() - this.startTime;
      this.currentGateIdx++;

      const isFinish = this.currentGateIdx >= this.gates.length;
      if (isFinish) {
        this.finishTime = Date.now();
      }

      return {
        gateIndex: this.currentGateIdx,
        isFinish,
        splitTimeMs: gate.splitTime + this.penaltiesMs,
        gateName: gate.name || `Gate ${this.currentGateIdx}`
      };
    }
    return null;
  }

  addMissedGatePenalty() {
    this.penaltiesMs += 3000; // 3-second penalty per missed slalom gate
  }

  getTotalElapsedMs() {
    if (!this.startTime) return 0;
    const now = this.finishTime || Date.now();
    return (now - this.startTime) + this.penaltiesMs;
  }
}

export function evaluateSlopeDifficulty(slopeAngleDeg) {
  if (slopeAngleDeg <= 18) return TRAIL_DIFFICULTIES.GREEN_CIRCLE;
  if (slopeAngleDeg <= 28) return TRAIL_DIFFICULTIES.BLUE_SQUARE;
  if (slopeAngleDeg <= 38) return TRAIL_DIFFICULTIES.BLACK_DIAMOND;
  if (slopeAngleDeg <= 48) return TRAIL_DIFFICULTIES.DOUBLE_BLACK;
  return TRAIL_DIFFICULTIES.EXTREME_BACKCOUNTRY;
}
