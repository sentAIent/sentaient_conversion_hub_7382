import { describe, it, expect } from 'vitest';
import {
  parseScriptText,
  extractUniqueCharacters,
  autoAssignCast,
  CURATED_THEATRE_SCENES,
} from '@/lib/theatre-engine';

describe('Theatre Engine (Novel, Script & Audiobook Multi-Voice Reader)', () => {
  it('parses dialogue lines with speakers and stage directions accurately', () => {
    const raw = `ROMEO: (Looking up with reverence) Soft! What light through yonder window breaks?
JULIET: (Softly from the balcony) O Romeo, Romeo! Wherefore art thou Romeo?
Narrator: A gentle breeze rustles the olive trees.`;

    const lines = parseScriptText(raw);
    expect(lines.length).toBe(3);

    expect(lines[0].speaker).toBe('ROMEO');
    expect(lines[0].stageDirection).toBe('Looking up with reverence');
    expect(lines[0].text).toContain('Soft! What light');

    expect(lines[1].speaker).toBe('JULIET');
    expect(lines[1].stageDirection).toBe('Softly from the balcony');
    expect(lines[1].text).toContain('Wherefore art thou');

    expect(lines[2].speaker).toBe('Narrator');
    expect(lines[2].text).toContain('A gentle breeze');
  });

  it('extracts unique characters and dialogue frequency', () => {
    const raw = `Elena: First line.
Marcus: Second line.
Elena: Third line.
Nexus: Fourth line.`;

    const lines = parseScriptText(raw);
    const chars = extractUniqueCharacters(lines);

    expect(chars.length).toBe(3);
    const elena = chars.find((c) => c.name === 'Elena');
    expect(elena?.lineCount).toBe(2);
  });

  it('auto-assigns avatars and voices, and flags the user role', () => {
    const chars = ['Romeo', 'Juliet', 'Nexus-X', 'Narrator'];
    const cast = autoAssignCast(chars, 'Juliet');

    expect(cast['Juliet'].isUser).toBe(true);
    expect(cast['Romeo'].isUser).toBe(false);
    expect(cast['Romeo'].avatarId).toBeDefined();
    expect(cast['Romeo'].voiceName).toBeDefined();
    expect(cast['Narrator'].avatarName).toBeDefined();
  });

  it('verifies curated theatre scenes are valid and ready to perform', () => {
    expect(CURATED_THEATRE_SCENES.length).toBeGreaterThanOrEqual(3);
    CURATED_THEATRE_SCENES.forEach((scene) => {
      const parsed = parseScriptText(scene.rawText);
      expect(parsed.length).toBeGreaterThan(0);
      expect(scene.title).toBeDefined();
    });
  });
});
