import { describe, it, expect } from 'vitest';
import { WORKFLOW_MODES } from '@/components/chat-panel';

describe('Agentic Workflow Modes', () => {
  it('should define all 5 specialized workflow modes', () => {
    const modeIds = WORKFLOW_MODES.map((m) => m.id);
    expect(modeIds).toContain('standard');
    expect(modeIds).toContain('planner');
    expect(modeIds).toContain('socratic');
    expect(modeIds).toContain('brainstorm');
    expect(modeIds).toContain('zen_grounding');
  });

  it('should provide clear icons, labels, and descriptions for each mode', () => {
    const planner = WORKFLOW_MODES.find((m) => m.id === 'planner');
    expect(planner).toBeDefined();
    expect(planner?.label).toBe('Goal Planner');
    expect(planner?.icon).toBe('🎯');
    expect(planner?.desc).toContain('milestone');

    const socratic = WORKFLOW_MODES.find((m) => m.id === 'socratic');
    expect(socratic).toBeDefined();
    expect(socratic?.label).toBe('Socratic Mentor');
    expect(socratic?.icon).toBe('🧠');

    const brainstorm = WORKFLOW_MODES.find((m) => m.id === 'brainstorm');
    expect(brainstorm).toBeDefined();
    expect(brainstorm?.label).toBe('4-Voice Council');
    expect(brainstorm?.icon).toBe('👥');

    const zen = WORKFLOW_MODES.find((m) => m.id === 'zen_grounding');
    expect(zen).toBeDefined();
    expect(zen?.label).toBe('Zen Grounding');
    expect(zen?.icon).toBe('🧘');
  });
});
