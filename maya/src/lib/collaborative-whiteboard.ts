/**
 * Collaborative 3D Whiteboard & Mindmapping Engine
 * Manages visual nodes, hierarchical tree layouts, system flowcharts,
 * and synchronizes live node highlighting with Maya's speech & gestures.
 */

export interface WhiteboardNode {
  id: string;
  label: string;
  type: 'concept' | 'milestone' | 'decision' | 'metric';
  x: number;
  y: number;
  color: string;
  isHighlighted?: boolean;
}

export interface WhiteboardEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  label?: string;
}

export interface WhiteboardDiagram {
  id: string;
  title: string;
  nodes: WhiteboardNode[];
  edges: WhiteboardEdge[];
  activeStepNodeId: string | null;
}

export const SAMPLE_WHITEBOARDS: WhiteboardDiagram[] = [
  {
    id: 'system-architecture',
    title: 'Autonomous System Architecture',
    activeStepNodeId: 'node-orchestrator',
    nodes: [
      { id: 'node-client', label: 'Client / 3D Canvas (WebGL)', type: 'concept', x: 80, y: 120, color: '#06b6d4' },
      { id: 'node-orchestrator', label: 'Maya Agent Orchestrator', type: 'decision', x: 280, y: 120, color: '#8b5cf6', isHighlighted: true },
      { id: 'node-tts', label: 'Edge TTS & Audio Analyser', type: 'metric', x: 480, y: 70, color: '#10b981' },
      { id: 'node-db', label: 'Supabase Vector Memory', type: 'milestone', x: 480, y: 180, color: '#f59e0b' },
    ],
    edges: [
      { id: 'e1', fromNodeId: 'node-client', toNodeId: 'node-orchestrator', label: 'Speech/Prompt' },
      { id: 'e2', fromNodeId: 'node-orchestrator', toNodeId: 'node-tts', label: 'Synthesize Audio' },
      { id: 'e3', fromNodeId: 'node-orchestrator', toNodeId: 'node-db', label: 'Recall Context' },
    ],
  },
  {
    id: 'growth-funnel',
    title: 'Strategic Growth & Conversion Funnel',
    activeStepNodeId: 'node-activation',
    nodes: [
      { id: 'node-acquisition', label: '1. Viral Video Reels (TikTok/YT)', type: 'concept', x: 80, y: 120, color: '#ec4899' },
      { id: 'node-activation', label: '2. 3D Companion Onboarding', type: 'decision', x: 280, y: 120, color: '#3b82f6', isHighlighted: true },
      { id: 'node-retention', label: '3. Daily Morning Podcast Routine', type: 'metric', x: 480, y: 70, color: '#10b981' },
      { id: 'node-expansion', label: '4. Executive Roleplay Subscriptions', type: 'milestone', x: 480, y: 180, color: '#f59e0b' },
    ],
    edges: [
      { id: 'ge1', fromNodeId: 'node-acquisition', toNodeId: 'node-activation', label: 'Install' },
      { id: 'ge2', fromNodeId: 'node-activation', toNodeId: 'node-retention', label: 'Daily Habit' },
      { id: 'ge3', fromNodeId: 'node-retention', toNodeId: 'node-expansion', label: 'Upgrade Tier' },
    ],
  },
];

/**
 * Automatically creates a mindmap from a list of bullet points or concepts
 */
export function buildMindmapFromPoints(title: string, points: string[]): WhiteboardDiagram {
  const rootId = 'root-node';
  const nodes: WhiteboardNode[] = [
    {
      id: rootId,
      label: title,
      type: 'decision',
      x: 100,
      y: 150,
      color: '#06b6d4',
      isHighlighted: true,
    },
  ];

  const edges: WhiteboardEdge[] = [];
  const startY = Math.max(50, 150 - (points.length * 50) / 2);

  points.forEach((point, idx) => {
    const childId = `node-child-${idx}`;
    const colors = ['#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'];
    nodes.push({
      id: childId,
      label: point,
      type: 'concept',
      x: 340,
      y: startY + idx * 70,
      color: colors[idx % colors.length],
    });
    edges.push({
      id: `edge-${idx}`,
      fromNodeId: rootId,
      toNodeId: childId,
    });
  });

  return {
    id: `whiteboard-${Date.now()}`,
    title,
    nodes,
    edges,
    activeStepNodeId: rootId,
  };
}
