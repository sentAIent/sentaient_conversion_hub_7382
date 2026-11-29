// src/lib/survival/tcccMedicalEngine.ts
// Tactical Combat Casualty Care (TCCC) M-A-R-C-H Protocol & Ballistics DOPE Engine
// Life-saving pre-hospital combat medical triage and long-range ballistics solver.

export interface TourniquetLog {
  id: string;
  limbLocation: 'Right Arm (High & Tight)' | 'Left Arm (High & Tight)' | 'Right Leg (High & Tight)' | 'Left Leg (High & Tight)';
  placedTimestamp: number;
  initials: string;
  notes?: string;
}

export interface MarchStep {
  letter: 'M' | 'A' | 'R' | 'C' | 'H';
  title: string;
  focus: string;
  urgency: 'CRITICAL (Seconds count)' | 'IMMEDIATE' | 'HIGH' | 'SUSTAINING';
  directives: string[];
  equipmentNeeded: string[];
  contraindications: string[];
}

export const TCCC_MARCH_STEPS: MarchStep[] = [
  {
    letter: 'M',
    title: 'Massive Hemorrhage',
    focus: 'Control catastrophic life-threatening arterial bleeding immediately.',
    urgency: 'CRITICAL (Seconds count)',
    directives: [
      'Apply limb tourniquet (CAT/SOFT-T) high and tight over clothing if under fire.',
      'Tighten windlass until arterial bleeding stops and distal pulse vanishes.',
      'For junctional areas (groin/axilla), pack aggressively with Hemostatic Gauze (QuikClot/Combat Gauze) and hold direct manual pressure for 3 minutes.',
      'Apply pressure bandage (Israeli Dressing) to secure junctional packing.',
      'Mark tourniquet time (TIME: HH:MM) on the casualty forehead or white tab.'
    ],
    equipmentNeeded: ['Combat Application Tourniquet (CAT Gen 7)', 'Hemostatic Gauze', 'Emergency Trauma Dressing', 'Junctional Emergency Treatment Tool'],
    contraindications: ['Never loosen a tourniquet once placed unless directed by a qualified surgical provider.', 'Do not place tourniquets directly over knees or elbows.']
  },
  {
    letter: 'A',
    title: 'Airway Management',
    focus: 'Secure and maintain patent airway in unresponsive or facial trauma casualties.',
    urgency: 'IMMEDIATE',
    directives: [
      'Unconscious casualty with no airway obstruction: place in Recovery Position.',
      'Open airway with Head-Tilt Chin-Lift or Jaw-Thrust maneuver.',
      'Inspect oral cavity for foreign objects, teeth, blood, vomitus; sweep if visible.',
      'Insert Nasopharyngeal Airway (NPA 28Fr) lubricated into right nostril perpendicular to face.',
      'If maxillofacial trauma prevents breathing: perform Surgical Cricothyroidotomy.'
    ],
    equipmentNeeded: ['Nasopharyngeal Airway (NPA 28Fr)', 'Water-based lubricant', 'Cricothyroidotomy Kit (Scalpel #10, Trach Tube, Bougie)'],
    contraindications: ['Do not use Oropharyngeal Airway (OPA) if casualty has intact gag reflex.', 'Avoid NPA if severe basilar skull fracture with CSF rhinorrhea is suspected.']
  },
  {
    letter: 'R',
    title: 'Respiration & Breathing',
    focus: 'Treat open and tension pneumothorax to prevent cardiopulmonary collapse.',
    urgency: 'IMMEDIATE',
    directives: [
      'Inspect front and back for penetrating torso wounds (entry and exit).',
      'Apply Vented Chest Seal to all penetrating chest injuries.',
      'Monitor for Tension Pneumothorax (severe progressive dyspnea, cyanosis, unilateral absent breath sounds, jugular venous distention).',
      'Execute Needle Chest Decompression (NDC): 14G or 10G 3.25" catheter at 2nd intercostal space mid-clavicular line OR 5th intercostal space anterior axillary line.'
    ],
    equipmentNeeded: ['Vented Chest Seals (2-pack)', '14G x 3.25" Decompression Needle', 'Pulse Oximeter'],
    contraindications: ['Never seal a chest wound with non-vented occlusive plastic without vigilant monitoring for tension buildup.']
  },
  {
    letter: 'C',
    title: 'Circulation & Shock Assessment',
    focus: 'Reassess all tourniquets, identify internal/pelvic bleeding, and evaluate hemorrhagic shock.',
    urgency: 'HIGH',
    directives: [
      'Reassess every applied tourniquet: verify pulse is absent. Apply second tourniquet side-by-side if bleeding continues.',
      'Assess Pelvic Stability: apply Pelvic Binder (SAM Pelvic Sling) at greater trochanters if pelvic fracture or blast mechanism is suspected.',
      'Calculate Shock Index (Heart Rate / Systolic BP). Value > 0.9 indicates severe occult blood loss.',
      'Establish IV/IO access; administer Tranexamic Acid (TXA 2g IV/IO slow push) within 3 hours of injury.'
    ],
    equipmentNeeded: ['SAM Pelvic Sling', 'FAST1 Sternal IO Kit', 'Tranexamic Acid (TXA)', 'Hextend / Whole Blood Administration Set'],
    contraindications: ['Do not log-roll casualties with suspected pelvic fracture.', 'Do not push TXA faster than 10 minutes to avoid hypotension.']
  },
  {
    letter: 'H',
    title: 'Hypothermia & Head Injury',
    focus: 'Prevent lethal trauma triad (coagulopathy, acidosis, hypothermia) and inspect head.',
    urgency: 'SUSTAINING',
    directives: [
      'Minimize casualty exposure to wind, ground, and precipitation.',
      'Strip wet clothing immediately and wrap in Blizzard Survival Blanket / Ready-Heat Hypothermia System.',
      'Place rigid Eye Shield over any penetrating eye trauma (no pressure).',
      'Assess Glasgow Coma Scale (GCS) and pupil reactivity.',
      'Document all interventions on DD Form 1380 Combat Casualty Card.'
    ],
    equipmentNeeded: ['Hypothermia Prevention & Management Kit (HPMK)', 'Rigid Eye Shield', 'DD Form 1380 TCCC Card'],
    contraindications: ['Never place pressure dressings or eye patches directly on penetrating globe trauma.', 'Do not allow casualty to rest on bare cold ground or snow.']
  }
];

export interface BallisticsPreset {
  caliber: string;
  bulletGrains: number;
  muzzleVelocityFps: number;
  ballisticCoefficientG1: number;
  zeroDistanceYards: number;
}

export const BALLISTICS_CALIBERS: Record<string, BallisticsPreset> = {
  '308_WIN': {
    caliber: '.308 Win (7.62x51mm NATO M118LR)',
    bulletGrains: 175,
    muzzleVelocityFps: 2600,
    ballisticCoefficientG1: 0.505,
    zeroDistanceYards: 100
  },
  '556_NATO': {
    caliber: '5.56x45mm NATO (M855A1 EPR)',
    bulletGrains: 62,
    muzzleVelocityFps: 3050,
    ballisticCoefficientG1: 0.311,
    zeroDistanceYards: 100
  },
  '65_CREED': {
    caliber: '6.5 Creedmoor (Hornady ELD-M)',
    bulletGrains: 140,
    muzzleVelocityFps: 2710,
    ballisticCoefficientG1: 0.646,
    zeroDistanceYards: 100
  },
  '9MM_LUGER': {
    caliber: '9x19mm Parabellum (124gr +P NATO)',
    bulletGrains: 124,
    muzzleVelocityFps: 1180,
    ballisticCoefficientG1: 0.165,
    zeroDistanceYards: 25
  },
  '22_LR': {
    caliber: '.22 Long Rifle (CCI Mini-Mag)',
    bulletGrains: 40,
    muzzleVelocityFps: 1235,
    ballisticCoefficientG1: 0.130,
    zeroDistanceYards: 50
  }
};

export interface DopePoint {
  rangeYards: number;
  dropInches: number;
  dropMrad: number;
  dropMoa: number;
  windDrift10MphMrad: number;
  velocityFps: number;
  energyFtLbs: number;
}

export class TcccMedicalEngine {
  private static tourniquets: TourniquetLog[] = [];

  public static addTourniquet(limbLocation: TourniquetLog['limbLocation'], initials: string = 'OP-1'): TourniquetLog {
    const entry: TourniquetLog = {
      id: `tq-${Date.now()}`,
      limbLocation,
      placedTimestamp: Date.now(),
      initials
    };
    this.tourniquets.push(entry);
    return entry;
  }

  public static getTourniquets(): TourniquetLog[] {
    return [...this.tourniquets];
  }

  public static removeTourniquet(id: string) {
    this.tourniquets = this.tourniquets.filter(t => t.id !== id);
  }

  public static calculateShockIndex(heartRateBpm: number, systolicBpMmhg: number): {
    score: number;
    severity: 'NORMAL' | 'BORDERLINE' | 'ELEVATED (Mild Shock)' | 'CRITICAL (Severe Shock)';
    recommendation: string;
  } {
    if (systolicBpMmhg <= 0) {
      return { score: 0, severity: 'NORMAL', recommendation: 'Awaiting valid blood pressure input.' };
    }
    const score = Math.round((heartRateBpm / systolicBpMmhg) * 100) / 100;
    if (score < 0.7) {
      return { score, severity: 'NORMAL', recommendation: 'Hemodynamically stable. Continue monitoring vitals.' };
    } else if (score <= 0.9) {
      return { score, severity: 'BORDERLINE', recommendation: 'Borderline occult compensation. Prepare IV access.' };
    } else if (score <= 1.3) {
      return { score, severity: 'ELEVATED (Mild Shock)', recommendation: 'Compensated hemorrhagic shock. Administer TXA and warm fluids.' };
    } else {
      return { score, severity: 'CRITICAL (Severe Shock)', recommendation: 'Decompensated hemorrhagic shock. Immediate whole blood resuscitation required.' };
    }
  }

  /**
   * Simple Point-Mass Ballistics Trajectory Table Generator.
   */
  public static calculateDopeTable(caliberKey: string = '308_WIN', maxRangeYards: number = 800): DopePoint[] {
    const preset = BALLISTICS_CALIBERS[caliberKey] || BALLISTICS_CALIBERS['308_WIN'];
    const g = 32.174; // ft/s^2
    const table: DopePoint[] = [];

    const ranges = [100, 200, 300, 400, 500, 600, 700, 800].filter(r => r <= maxRangeYards);
    if (!ranges.includes(preset.zeroDistanceYards)) {
      ranges.unshift(preset.zeroDistanceYards);
      ranges.sort((a, b) => a - b);
    }

    ranges.forEach(range => {
      const distFt = range * 3;
      // Flight time approximation with drag decay
      const avgVel = preset.muzzleVelocityFps * Math.exp((-0.00035 / preset.ballisticCoefficientG1) * distFt);
      const timeOfFlight = distFt / Math.max(avgVel, 700);

      // Free fall drop
      const dropFt = 0.5 * g * Math.pow(timeOfFlight, 2);
      const zeroDistFt = preset.zeroDistanceYards * 3;
      const zeroTof = zeroDistFt / preset.muzzleVelocityFps;
      const zeroDropFt = 0.5 * g * Math.pow(zeroTof, 2);

      // Relative drop from bore line
      const sightHeightFt = 1.75 / 12; // 1.75" scope height
      const relativeDropInches = Math.max(0, (dropFt - zeroDropFt) * 12 - sightHeightFt);

      // Mil and MOA conversions
      const mrad = range > 0 ? (relativeDropInches / (range * 0.036)) / 100 : 0;
      const moa = mrad * 3.438;

      // Wind drift (10 mph crosswind approximation)
      const windCrossFps = 10 * 1.467;
      const driftInches = windCrossFps * Math.max(0, timeOfFlight - (distFt / preset.muzzleVelocityFps)) * 12;
      const windMrad = range > 0 ? (driftInches / (range * 0.036)) / 100 : 0;

      // Energy = (mass * vel^2) / 450436 ft-lbs
      const energy = Math.round((preset.bulletGrains * Math.pow(avgVel, 2)) / 450436);

      table.push({
        rangeYards: range,
        dropInches: Math.round(relativeDropInches * 10) / 10,
        dropMrad: Math.round(mrad * 10) / 10,
        dropMoa: Math.round(moa * 10) / 10,
        windDrift10MphMrad: Math.round(windMrad * 10) / 10,
        velocityFps: Math.round(avgVel),
        energyFtLbs: energy
      });
    });

    return table;
  }
}
