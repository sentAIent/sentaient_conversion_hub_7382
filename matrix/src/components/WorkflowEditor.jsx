import React, { useState, useCallback } from 'react';
import { ReactFlow, Controls, Background, addEdge, applyNodeChanges, applyEdgeChanges, MiniMap } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const baseNodeStyle = {
  background: '#ffffff',
  color: '#0f172a',
  fontWeight: 700,
  fontSize: '13px',
  lineHeight: 1.35,
  borderRadius: '10px',
  padding: '10px 14px',
  width: 210,
  boxShadow: '0 6px 16px rgba(2, 6, 23, 0.45)',
};

// Initial nodes for the visual RAG/Agent conversion funnel
const initialNodes = [
  {
    id: '1',
    type: 'input',
    data: { label: 'Mem0: Context Retrieval' },
    position: { x: 250, y: 20 },
    style: { ...baseNodeStyle, border: '2px solid #6366f1' },
  },
  {
    id: '2',
    data: { label: 'LangGraph: Lead Analysis Agent' },
    position: { x: 250, y: 130 },
    style: { ...baseNodeStyle, border: '2px solid #ec4899' },
  },
  {
    id: '3',
    type: 'output',
    data: { label: 'Twenty CRM: Create Contact' },
    position: { x: 85, y: 255 },
    style: { ...baseNodeStyle, border: '2px solid #10b981' },
  },
  {
    id: '4',
    type: 'output',
    data: { label: 'Cal.com: Schedule Meeting' },
    position: { x: 415, y: 255 },
    style: { ...baseNodeStyle, border: '2px solid #06b6d4' },
  },
];

const edgeLabelProps = {
  style: { stroke: '#94a3b8', strokeWidth: 2 },
  labelStyle: { fill: '#0f172a', fontWeight: 700, fontSize: 12 },
  labelBgStyle: { fill: '#f8fafc', fillOpacity: 0.98, stroke: '#64748b', strokeWidth: 1 },
  labelBgPadding: [8, 4],
  labelBgBorderRadius: 6,
};

const initialEdges = [
  { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#94a3b8', strokeWidth: 2 } },
  { id: 'e2-3', source: '2', target: '3', animated: true, label: 'score > 50', ...edgeLabelProps },
  { id: 'e2-4', source: '2', target: '4', animated: true, label: 'score > 80', ...edgeLabelProps },
];

export default function WorkflowEditor() {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );
  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  );
  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [],
  );

  return (
    <div className="text-slate-900 [&_.react-flow__node]:!text-slate-900 [&_.react-flow__controls-button]:!bg-white [&_.react-flow__controls-button]:!text-slate-900 [&_.react-flow__controls-button]:!fill-slate-900 [&_.react-flow__attribution]:!bg-slate-900/80 [&_.react-flow__attribution_a]:!text-slate-300" style={{ width: '100%', height: '100%', minHeight: '400px', borderRadius: '8px', background: '#0f172a', color: '#0f172a' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
        fitViewOptions={{ padding: 0.22 }}
      >
        <Controls />
        <MiniMap nodeColor="#6366f1" maskColor="rgba(15, 23, 42, 0.75)" style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1' }} />
        <Background color="#334155" variant="dots" gap={16} size={1.5} />
      </ReactFlow>
    </div>
  );
}
