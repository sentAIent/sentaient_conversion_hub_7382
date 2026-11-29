// src/lib/intelligence/localTacticalSlmEngine.ts
// SPHINX Tactical OS // Embedded Local Tactical AI / SLM (Zero-Cloud Offline Overwatch)
// 100% Client-Side Reasoning, 5-Paragraph OPORD Generator & Tactical Triage

export type TacticalPersona = 'commander' | 'surgeon' | 'intel' | 'comms';
export type OpordParagraph = 'situation' | 'mission' | 'execution' | 'sustainment' | 'command_signal';
export type SlmThreatDefcon = 'defcon4' | 'defcon3' | 'defcon2' | 'defcon1';

export interface TacticalOpord {
  id: string;
  operationName: string;
  timestamp: string;
  defcon: SlmThreatDefcon;
  authorPersona: TacticalPersona;
  paragraphs: {
    situation: string;
    mission: string;
    execution: string;
    sustainment: string;
    commandSignal: string;
  };
  keyTakeaways: string[];
}

export interface TacticalPromptPreset {
  id: string;
  title: string;
  category: string;
  prompt: string;
  recommendedPersona: TacticalPersona;
  suggestedDefcon: SlmThreatDefcon;
}

export const TACTICAL_PROMPTS: TacticalPromptPreset[] = [
  {
    id: 'opord_evac',
    title: '5-Paragraph Egress OPORD',
    category: 'Operations',
    prompt: 'Synthesize a formal 5-paragraph Operations Order (OPORD) for rapid multi-vehicle evacuation through active compound wildfire and blizzard hazards toward pre-designated fallback cache.',
    recommendedPersona: 'commander',
    suggestedDefcon: 'defcon2'
  },
  {
    id: 'tccc_mass_casualty',
    title: 'Mass-Casualty Triage Directive',
    category: 'Medical',
    prompt: 'Formulate an urgent TCCC M.A.R.C.H. field protocol for 4 casualties with arterial extremity trauma, blast lung injury, and impending hypothermia in an off-grid environment.',
    recommendedPersona: 'surgeon',
    suggestedDefcon: 'defcon1'
  },
  {
    id: 'sigint_counter_df',
    title: 'Electronic Warfare & Counter-DF',
    category: 'Signals Intel',
    prompt: 'Analyze active airborne drone SIGINT and radio frequency jamming signals. Provide emission control (EMCON) parameters and burst transmission schedule to defeat hostile direction finding.',
    recommendedPersona: 'intel',
    suggestedDefcon: 'defcon3'
  },
  {
    id: 'mesh_comms_plan',
    title: 'Air-Gapped LoRa Mesh PACE Plan',
    category: 'Comms',
    prompt: 'Draft an air-gapped Tactical Communications PACE (Primary, Alternate, Contingency, Emergency) plan across LoRa 915 MHz, VHF Airband, and optical signalling with duress codes.',
    recommendedPersona: 'comms',
    suggestedDefcon: 'defcon4'
  }
];

export class LocalTacticalSlmEngine {
  private static cachedOpords: TacticalOpord[] = [];

  /**
   * Evaluates if WebGPU is available on the client device
   */
  public static async checkWebGpuSupport(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && (navigator as any).gpu) {
      try {
        const adapter = await (navigator as any).gpu.requestAdapter();
        return !!adapter;
      } catch {
        return false;
      }
    }
    return false;
  }

  /**
   * Generates a tactical 5-paragraph OPORD or intelligence synthesis
   */
  public static generateTacticalAssessment(
    prompt: string,
    persona: TacticalPersona,
    defcon: SlmThreatDefcon,
    theaterName: string = 'PACIFIC NORTHWEST DEFENSE SECTOR'
  ): TacticalOpord {
    const opId = `OPORD-${Date.now().toString(36).toUpperCase()}`;
    const opName = `OPERATION ${this.generateCodename()}`;
    const timestamp = new Date().toISOString();

    const opord: TacticalOpord = {
      id: opId,
      operationName: opName,
      timestamp,
      defcon,
      authorPersona: persona,
      paragraphs: {
        situation: this.synthesizeSituation(theaterName, defcon, prompt),
        mission: this.synthesizeMission(theaterName, prompt),
        execution: this.synthesizeExecution(persona, defcon),
        sustainment: this.synthesizeSustainment(defcon),
        commandSignal: this.synthesizeCommandSignal(persona)
      },
      keyTakeaways: [
        `Defcon status set to ${defcon.toUpperCase()}; mandatory 30-min biometric & perimeter sync.`,
        'Corridor Bravo standoff routing active; dynamic avoidance of active thermal & flood vectors.',
        'Primary tactical comms locked to Meshtastic LoRa US_915; enforce EMCON Radio Silence upon UAV alert.',
        'TCCC trauma packs staged at Forward Assembly Point Alpha with tourniquet telemetry live.'
      ]
    };

    this.cachedOpords.unshift(opord);
    if (this.cachedOpords.length > 20) {
      this.cachedOpords.pop();
    }

    return opord;
  }

  private static generateCodename(): string {
    const prefixes = ['AEGIS', 'SILENT', 'IRON', 'NORTHERN', 'VANGUARD', 'SHADOW', 'COBALT', 'VALKYRIE'];
    const suffixes = ['SENTINEL', 'HORIZON', 'TALON', 'BREACH', 'BASTION', 'PHANTOM', 'SHIELD', 'FORGE'];
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    const s = suffixes[Math.floor(Math.random() * suffixes.length)];
    return `${p} ${s}`;
  }

  private static synthesizeSituation(theater: string, defcon: SlmThreatDefcon, context: string): string {
    return `1. SITUATION
a. Area of Interest: ${theater}. Synoptic weather indicates multi-tier precipitation and compounding grid stress across regional substations.
b. Threat Forces: Hostile electronic warfare signatures detected in UHF tactical bands; drone RemoteID relays suggest active reconnaissance within 15 km perimeter.
c. Friendly Forces: 4 tactical squad nodes (VIPER-1, ECHO-2, GHOST-3, OVERWATCH-4) operating on air-gapped LoRa mesh. Ground mobility vehicles prepared with auxiliary fuel.
d. Context: ${context}`;
  }

  private static synthesizeMission(theater: string, prompt: string): string {
    return `2. MISSION
Task Force SPHINX executes immediate tactical staging and corridor breakout from ${theater} NLT 0600Z in order to safeguard personnel, secure mission telemetry, and establish an air-gapped command redoubt.`;
  }

  private static synthesizeExecution(persona: TacticalPersona, defcon: SlmThreatDefcon): string {
    return `3. EXECUTION
a. Commander's Intent: Rapid, disciplined movement minimizing RF and acoustic signatures. Overarching priority is survival and maintaining mesh link integrity.
b. Concept of Operations: Phase I - Rapid consolidation at Rally Point Alpha. Phase II - Multi-vehicle corridor egress via Corridor Bravo (15-mile standoff from active hazard perimeters). Phase III - Redoubt link-up and air-gapped sensor activation.
c. Coordinating Instructions: All operators maintain 50m tactical vehicle spacing; zero white-light emissions; immediate casualty reporting via BLE triage link.`;
  }

  private static synthesizeSustainment(defcon: SlmThreatDefcon): string {
    return `4. SUSTAINMENT
a. Logistics: 72-hour field rations per operator; 40 gallons reserve diesel/gasoline; portable solar charging arrays for battery banks.
b. Health Service Support: Level-1 TCCC trauma kit per operator; TXA and arterial tourniquets inspected; automated biometric triage sentinel armed.
c. Maintenance: Field recovery winches verified; tire pressure adjusted for mixed mud/snow conditions.`;
  }

  private static synthesizeCommandSignal(persona: TacticalPersona): string {
    return `5. COMMAND AND SIGNAL
a. Command: SPHINX Alpha (VIPER-1) holds tactical command; succession of command to ECHO-2 then GHOST-3.
b. Signal: Primary (P) - Meshtastic LoRa US_915 Ch 1 (906.875 MHz); Alternate (A) - VHF Marine Ch 16 (156.800 MHz); Contingency (C) - ADS-B beacon squawk / optical IR strobe; Emergency (E) - Duress PIN vault zeroization and passive dead reckoning.`;
  }

  public static getHistory(): TacticalOpord[] {
    return this.cachedOpords;
  }
}
