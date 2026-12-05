'use client';

import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Sparkles,
  Download,
  Maximize2,
  X,
  Share2,
  Check,
  MousePointer,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  SAMPLE_WHITEBOARDS,
  buildMindmapFromPoints,
  type WhiteboardDiagram,
  type WhiteboardNode,
} from '@/lib/collaborative-whiteboard';

interface WhiteboardStudioProps {
  isOpen: boolean;
  onClose: () => void;
  onStepFocus?: (nodeLabel: string) => void;
}

export default function WhiteboardStudio({
  isOpen,
  onClose,
  onStepFocus,
}: WhiteboardStudioProps) {
  const [diagram, setDiagram] = useState<WhiteboardDiagram>(SAMPLE_WHITEBOARDS[0]);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(diagram.activeStepNodeId);
  const [newNodeLabel, setNewNodeLabel] = useState('');

  if (!isOpen) return null;

  const handleSelectNode = (node: WhiteboardNode) => {
    setActiveNodeId(node.id);
    onStepFocus?.(node.label);
  };

  const handleAddNode = () => {
    if (!newNodeLabel.trim()) return;
    const newId = `node-${Date.now()}`;
    const newNode: WhiteboardNode = {
      id: newId,
      label: newNodeLabel.trim(),
      type: 'concept',
      x: 200 + Math.random() * 200,
      y: 100 + Math.random() * 100,
      color: '#38bdf8',
    };
    setDiagram((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
      edges: prev.nodes.length > 0
        ? [...prev.edges, { id: `edge-${Date.now()}`, fromNodeId: prev.nodes[0].id, toNodeId: newId }]
        : prev.edges,
    }));
    setNewNodeLabel('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-teal-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-teal-500/20 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-500/15 border border-teal-400/30 text-teal-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                Collaborative 3D Whiteboard & Mindmapping
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/30">
                  Interactive Canvas
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {diagram.title} • Real-time avatar pointing & step synchronization
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-800 bg-slate-950/40 text-xs">
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Add concept node..."
              value={newNodeLabel}
              onChange={(e) => setNewNodeLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddNode()}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white focus:outline-none focus:border-teal-400 text-xs w-48"
            />
            <button
              onClick={handleAddNode}
              className="px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/30 font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {SAMPLE_WHITEBOARDS.map((sb) => (
              <button
                key={sb.id}
                onClick={() => {
                  setDiagram(sb);
                  setActiveNodeId(sb.activeStepNodeId);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors',
                  diagram.id === sb.id
                    ? 'bg-teal-600 text-white font-bold'
                    : 'bg-slate-800/60 hover:bg-slate-800 text-slate-300'
                )}
              >
                {sb.title.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive SVG / Graph Viewport */}
        <div className="flex-1 relative bg-slate-950/90 overflow-hidden flex items-center justify-center p-6">
          <svg className="w-full h-full min-h-[350px]">
            {/* Draw Connecting Edges */}
            {diagram.edges.map((edge) => {
              const from = diagram.nodes.find((n) => n.id === edge.fromNodeId);
              const to = diagram.nodes.find((n) => n.id === edge.toNodeId);
              if (!from || !to) return null;
              return (
                <g key={edge.id}>
                  <line
                    x1={from.x + 80}
                    y1={from.y + 25}
                    x2={to.x + 80}
                    y2={to.y + 25}
                    stroke="#334155"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  {edge.label && (
                    <text
                      x={(from.x + to.x) / 2 + 80}
                      y={(from.y + to.y) / 2 + 20}
                      fill="#94a3b8"
                      fontSize="9"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Draw Nodes */}
            {diagram.nodes.map((node) => {
              const isSelected = activeNodeId === node.id;
              return (
                <g
                  key={node.id}
                  onClick={() => handleSelectNode(node)}
                  className="cursor-pointer transition-transform duration-200 hover:scale-105"
                  transform={`translate(${node.x}, ${node.y})`}
                >
                  <rect
                    width="160"
                    height="50"
                    rx="12"
                    fill="#0f172a"
                    stroke={isSelected ? '#2dd4bf' : node.color}
                    strokeWidth={isSelected ? '3' : '1.5'}
                    className={cn(isSelected && 'filter drop-shadow-[0_0_12px_rgba(45,212,191,0.5)]')}
                  />
                  <text
                    x="80"
                    y="30"
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="bold"
                    fontFamily="sans-serif"
                    textAnchor="middle"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
