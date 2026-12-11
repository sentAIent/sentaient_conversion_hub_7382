/**
 * Multi-Character Script & Novel Theatre Engine
 * Parses scripts, screenplays, novels, and audiobooks into multi-voice dramatic reads
 * Allows assigning 3D avatars/voices to each character or user interactive read-along
 */

import { AVATAR_PRESET_OPTIONS, type AvatarPresetOption } from './avatar-presets';

export interface ScriptLine {
  id: string;
  speaker: string;
  text: string;
  stageDirection?: string;
  scene?: string;
  lineNumber: number;
}

export interface CastMember {
  characterName: string;
  avatarId: string;
  voiceName: string;
  isUser: boolean;
  avatarName: string;
  gender: 'male' | 'female' | 'neutral';
}

export interface TheatreScene {
  id: string;
  title: string;
  description: string;
  rawText: string;
  roles: string[];
}

export const CURATED_THEATRE_SCENES: TheatreScene[] = [
  {
    id: 'romeo-juliet',
    title: "Romeo & Juliet: The Balcony Scene",
    description: "William Shakespeare's timeless romantic dialogue outside Juliet's chamber.",
    roles: ['Romeo', 'Juliet', 'Narrator'],
    rawText: `Narrator: Capulet's Orchard. Enter Romeo below the illuminated balcony.

Romeo: (Gazing upward in awe)
Soft! What light through yonder window breaks?
It is the east, and Juliet is the sun.
Arise, fair sun, and kill the envious moon,
Who is already sick and pale with grief
That thou, her maid, art far more fair than she.

Juliet: (Stepping onto the balcony, sighing softly)
O Romeo, Romeo! Wherefore art thou Romeo?
Deny thy father and refuse thy name;
Or, if thou wilt not, be but sworn my love,
And I'll no longer be a Capulet.

Romeo: (Aside to the audience)
Shall I hear more, or shall I speak at this?

Juliet:
'Tis but thy name that is my enemy;
Thou art thyself, though not a Montague.
What's in a name? That which we call a rose
By any other name would smell as sweet.

Romeo: (Stepping into the moonlight)
I take thee at thy word!
Call me but love, and I will be new baptized;
Henceforth I never will be Romeo.

Juliet: (Startled, leaning over the stone railing)
What man art thou that thus bescreen'd in night
So stumblest on my counsel?`,
  },
  {
    id: 'vc-pitch',
    title: "The Silicon Valley Pitch",
    description: "High-stakes tech pitch between an ambitious AI founder and a skeptical venture capitalist.",
    roles: ['Elena (Founder)', 'Marcus (Partner)', 'Narrator'],
    rawText: `Narrator: Sand Hill Road, Conference Room 4B. Elena slides her iPad across the oak table.

Elena (Founder): (Leaning forward with unwavering confidence)
Marcus, every conversational AI today is a faceless, disembodied text bubble. Users abandon them after three minutes because there's zero emotional connection. We built full 3D interactive virtual humans that see, react, and converse with zero perceptible latency.

Marcus (Partner): (Crossing arms, skeptical)
That sounds visually impressive, Elena. But 3D rendering on mobile consumes enormous GPU cycles and battery. Why shouldn't our portfolio company just stick to ultra-fast text chat with standard TTS?

Elena (Founder): (Smiling, tapping the live telemetry dashboard)
Because retention on 3D companion sessions is 410% higher than text-only chat. When an avatar maintains eye contact, nods at your dilemma, and reframes your emails in three distinct communication styles in real time, it stops being a utility—it becomes an indispensable partner.

Marcus (Partner): (Pausing, raising an eyebrow in curiosity)
And what's your customer acquisition cost so far?

Elena (Founder):
Eighteen cents per install. Our users are screen-recording their avatar's responses and posting them directly to TikTok and Reels. The product is its own viral marketing engine.

Narrator: Marcus leans forward, picks up his pen, and unclasps his notebook.

Marcus (Partner):
Alright. Walk me through your unit economics.`,
  },
  {
    id: 'cyberpunk-heist',
    title: "Cyberpunk Heist: The Infiltration",
    description: "Tactical cyber-operative and field soldier hacking through an orbital corporate vault.",
    roles: ['Nexus-X (Hacker)', 'Kael (Soldier)', 'Narrator'],
    rawText: `Narrator: Sub-level 14, Arasaka Orbital Terminal. Red emergency sirens strobe against black titanium walls.

Kael (Soldier): (Gripping rifle, scanning the thermal perimeter)
Nexus, the biometric blast doors just engaged. We have six corporate security droids closing in from the elevator shaft. I need this firewall down thirty seconds ago!

Nexus-X (Hacker): (Voice modulated, digital OLED visor pulsing bright cyan)
Rerouting proxy tunnels through the cooling grid now, Kael. The mainframe has quantum ice protection, but I've bypassed their secondary logic gate. Hold your position for four seconds.

Kael (Soldier): (Taking cover behind reinforced shipping container)
Four seconds is an eternity when railguns are spooling up. Don't let them vent the atmosphere!

Nexus-X (Hacker):
Neural override established. Disabling internal sentries... now. You have an open corridor directly to the vault console. Move!

Narrator: The heavy hydraulic locks hiss open, venting chilled white mist into the dim passageway.

Kael (Soldier): (Sprinting forward)
Good work, machine. Let's grab the core and get off this rock.`,
  },
];

/**
 * Parses script or novel text into discrete speaker lines
 */
export function parseScriptText(rawText: string): ScriptLine[] {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText.split('\n');
  const result: ScriptLine[] = [];
  let currentSpeaker = 'Narrator';
  let currentScene = 'Scene 1';
  let lineCounter = 1;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;

    // Detect Scene Headers (e.g. "SCENE 1", "INT. OFFICE", "Narrator: ...")
    if (rawLine.toUpperCase().startsWith('SCENE') || rawLine.toUpperCase().startsWith('ACT') || rawLine.toUpperCase().startsWith('INT.') || rawLine.toUpperCase().startsWith('EXT.')) {
      currentScene = rawLine;
      continue;
    }

    // Pattern 1: Play/Script with Colon -> "SPEAKER: (Stage direction) Dialogue text"
    const colonMatch = rawLine.match(/^([A-Za-z0-9\s\(\)_-]{2,30}):\s*(.*)$/);
    if (colonMatch) {
      currentSpeaker = colonMatch[1].trim();
      let textContent = colonMatch[2].trim();
      let stageDir: string | undefined;

      const stageMatch = textContent.match(/^\(([^)]+)\)\s*(.*)$/);
      if (stageMatch) {
        stageDir = stageMatch[1];
        textContent = stageMatch[2];
      }

      if (textContent) {
        result.push({
          id: `line-${lineCounter}`,
          speaker: currentSpeaker,
          text: textContent,
          stageDirection: stageDir,
          scene: currentScene,
          lineNumber: lineCounter++,
        });
      }
      continue;
    }

    // Pattern 2: Screenplay Format -> All Caps Speaker on own line followed by dialogue
    const speakerOnlyMatch = rawLine.match(/^([A-Z0-9\s_-]{2,25})$/);
    if (speakerOnlyMatch && i + 1 < lines.length && lines[i + 1].trim()) {
      currentSpeaker = speakerOnlyMatch[1].trim();
      i++; // advance to dialogue line
      let nextLine = lines[i].trim();
      let stageDir: string | undefined;

      const stageMatch = nextLine.match(/^\(([^)]+)\)\s*(.*)$/);
      if (stageMatch) {
        stageDir = stageMatch[1];
        nextLine = stageMatch[2];
        if (!nextLine && i + 1 < lines.length && lines[i + 1].trim()) {
          i++;
          nextLine = lines[i].trim();
        }
      }

      if (nextLine) {
        result.push({
          id: `line-${lineCounter}`,
          speaker: currentSpeaker,
          text: nextLine,
          stageDirection: stageDir,
          scene: currentScene,
          lineNumber: lineCounter++,
        });
      }
      continue;
    }

    // Pattern 3: Novel / Prose quotes -> "Dialogue," said Speaker.
    const quoteMatch = rawLine.match(/^["“](.*?)["”](.*)$/);
    if (quoteMatch) {
      const dialogue = quoteMatch[1].trim();
      const attribution = quoteMatch[2].trim();
      let speakerName = currentSpeaker;

      // Try extracting speaker from attribution e.g. "said Marcus" or "Elena replied"
      const saidMatch = attribution.match(/(?:said|replied|whispered|shouted|asked|exclaimed|called)\s+([A-Z][a-z]+)/i);
      const nameFirstMatch = attribution.match(/([A-Z][a-z]+)\s+(?:said|replied|whispered|shouted|asked|exclaimed)/i);

      if (saidMatch) speakerName = saidMatch[1];
      else if (nameFirstMatch) speakerName = nameFirstMatch[1];

      result.push({
        id: `line-${lineCounter}`,
        speaker: speakerName,
        text: dialogue,
        scene: currentScene,
        lineNumber: lineCounter++,
      });
      continue;
    }

    // Pattern 4: Narrative Description
    result.push({
      id: `line-${lineCounter}`,
      speaker: 'Narrator',
      text: rawLine,
      scene: currentScene,
      lineNumber: lineCounter++,
    });
  }

  return result;
}

/**
 * Extracts unique character list from parsed script
 */
export function extractUniqueCharacters(lines: ScriptLine[]): { name: string; lineCount: number }[] {
  const counts: Record<string, number> = {};
  lines.forEach((l) => {
    const s = l.speaker || 'Narrator';
    counts[s] = (counts[s] || 0) + 1;
  });

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, lineCount]) => ({ name, lineCount }));
}

/**
 * Automatically maps script characters to the most fitting 3D avatar & voice
 */
export function autoAssignCast(characters: string[], userSelectedRole?: string): Record<string, CastMember> {
  const presets = AVATAR_PRESET_OPTIONS;
  const result: Record<string, CastMember> = {};

  const malePresets = presets.filter((p) => p.gender === 'male');
  const femalePresets = presets.filter((p) => p.gender === 'female');
  const neutralPresets = presets.filter((p) => p.gender === 'neutral');

  let maleIdx = 0;
  let femaleIdx = 0;
  let neutralIdx = 0;

  characters.forEach((charName) => {
    const isUser = userSelectedRole ? charName.toLowerCase() === userSelectedRole.toLowerCase() : false;
    const lower = charName.toLowerCase();

    // Check if name implies gender or role
    const isFemale = lower.includes('juliet') || lower.includes('elena') || lower.includes('she') || lower.includes('woman') || lower.includes('girl') || lower.includes('lady');
    const isMale = lower.includes('romeo') || lower.includes('marcus') || lower.includes('kael') || lower.includes('he') || lower.includes('man') || lower.includes('boy') || lower.includes('lord');
    const isRobotOrAi = lower.includes('nexus') || lower.includes('bemo') || lower.includes('ai') || lower.includes('robot') || lower.includes('droid') || lower.includes('system');
    const isNarrator = lower.includes('narrator');

    let selectedPreset: AvatarPresetOption;

    if (isNarrator) {
      selectedPreset = presets.find((p) => p.id === '/avatars/sculpt-bust.glb') || presets[0];
    } else if (isRobotOrAi) {
      selectedPreset = neutralPresets[neutralIdx++ % neutralPresets.length] || presets[3];
    } else if (isFemale) {
      selectedPreset = femalePresets[femaleIdx++ % femalePresets.length] || presets[0];
    } else if (isMale) {
      selectedPreset = malePresets[maleIdx++ % malePresets.length] || presets[1];
    } else {
      selectedPreset = presets[(maleIdx + femaleIdx + neutralIdx) % presets.length];
    }

    result[charName] = {
      characterName: charName,
      avatarId: selectedPreset.id,
      avatarName: selectedPreset.name,
      voiceName:
        selectedPreset.defaultVoice || (selectedPreset.gender === 'male' ? 'Charon' : 'Aoede'),
      gender: selectedPreset.gender,
      isUser,
    };
  });

  return result;
}
