// carvCoachingAI.js - Carv Ski / Board IQ Benchmark Integration
// Implements: Turn Symmetry Score (0-100), Edge Inclination Telemetry, and Biomechanical Coaching AI

export class CarvCoachingAI {
  constructor() {
    this.turns = []; // Array of { type: 'toe'|'heel', maxAngleDeg, durationMs, maxGForce, cleanCarve: boolean }
    this.currentTurn = null;
  }

  recordTurnStart(type, startAngleDeg) {
    this.currentTurn = {
      type,
      startTime: Date.now(),
      maxAngleDeg: Math.abs(startAngleDeg),
      maxGForce: 1.0,
      samples: [Math.abs(startAngleDeg)]
    };
  }

  recordTurnSample(angleDeg, gForce) {
    if (!this.currentTurn) return;
    const absAngle = Math.abs(angleDeg);
    this.currentTurn.samples.push(absAngle);
    if (absAngle > this.currentTurn.maxAngleDeg) {
      this.currentTurn.maxAngleDeg = absAngle;
    }
    if (gForce > this.currentTurn.maxGForce) {
      this.currentTurn.maxGForce = gForce;
    }
  }

  recordTurnEnd() {
    if (!this.currentTurn) return null;
    const durationMs = Date.now() - this.currentTurn.startTime;
    
    // A clean carve maintains >25 deg edge angle for majority of turn
    const cleanSamples = this.currentTurn.samples.filter(a => a >= 25).length;
    const cleanRatio = cleanSamples / Math.max(this.currentTurn.samples.length, 1);
    const isClean = cleanRatio > 0.65;

    const completedTurn = {
      ...this.currentTurn,
      durationMs,
      cleanCarve: isClean,
      cleanRatio
    };

    this.turns.push(completedTurn);
    this.currentTurn = null;
    return completedTurn;
  }

  /**
   * Computes Carv-style Turn Symmetry IQ (0 to 100)
   * Evaluates balance between Toe-side and Heel-side edge angle, duration, and G-force
   */
  calculateSymmetryScore() {
    const toeTurns = this.turns.filter(t => t.type === 'toe');
    const heelTurns = this.turns.filter(t => t.type === 'heel');

    if (toeTurns.length === 0 || heelTurns.length === 0) {
      return { score: 75, details: 'Insufficient turn samples for full symmetry evaluation.' };
    }

    const avgToeAngle = toeTurns.reduce((acc, t) => acc + t.maxAngleDeg, 0) / toeTurns.length;
    const avgHeelAngle = heelTurns.reduce((acc, t) => acc + t.maxAngleDeg, 0) / heelTurns.length;

    const angleRatio = Math.min(avgToeAngle, avgHeelAngle) / Math.max(avgToeAngle, avgHeelAngle);

    const avgToeG = toeTurns.reduce((acc, t) => acc + t.maxGForce, 0) / toeTurns.length;
    const avgHeelG = heelTurns.reduce((acc, t) => acc + t.maxGForce, 0) / heelTurns.length;
    const gRatio = Math.min(avgToeG, avgHeelG) / Math.max(avgToeG, avgHeelG);

    // Score combines angle symmetry (60%) and G-force symmetry (40%)
    const rawScore = (angleRatio * 0.6 + gRatio * 0.4) * 100;
    const score = Math.round(Math.min(100, Math.max(20, rawScore)));

    return {
      score,
      avgToeAngleDeg: Math.round(avgToeAngle),
      avgHeelAngleDeg: Math.round(avgHeelAngle),
      totalTurnsEvaluated: this.turns.length,
      coachingFeedback: this.generateCoachingFeedback(avgToeAngle, avgHeelAngle, score)
    };
  }

  generateCoachingFeedback(toeAngle, heelAngle, score) {
    if (score >= 90) {
      return 'World-Class Symmetry! Flawless transition between toe and heel edges.';
    }
    if (toeAngle < heelAngle - 10) {
      return 'Engage your toe edge earlier. Drive forward into your boot tongues through the apex.';
    }
    if (heelAngle < toeAngle - 10) {
      return 'Commit deeper to heel-side edge roll. Keep highback pressure sustained without skidding.';
    }
    return 'Solid rhythm. Focus on smooth progressive pressure through the fall line.';
  }

  reset() {
    this.turns = [];
    this.currentTurn = null;
  }
}

export const carvCoach = new CarvCoachingAI();
