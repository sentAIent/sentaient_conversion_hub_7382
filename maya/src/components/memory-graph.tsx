"use client";

import React, { useEffect, useRef, useState } from 'react';

type Node = {
  id: string;
  label: string;
  type: 'goal' | 'challenge' | 'insight';
  x: number;
  y: number;
  vx: number;
  vy: number;
};

type Link = {
  source: string;
  target: string;
};

const initialNodes: Node[] = [
  { id: '1', label: 'Career Transition', type: 'goal', x: 250, y: 250, vx: 0, vy: 0 },
  { id: '2', label: 'Imposter Syndrome', type: 'challenge', x: 200, y: 200, vx: 0, vy: 0 },
  { id: '3', label: 'Focus on small wins', type: 'insight', x: 300, y: 200, vx: 0, vy: 0 },
  { id: '4', label: 'Daily Meditation', type: 'goal', x: 250, y: 350, vx: 0, vy: 0 },
  { id: '5', label: 'Lack of time', type: 'challenge', x: 150, y: 300, vx: 0, vy: 0 },
];

const initialLinks: Link[] = [
  { source: '1', target: '2' },
  { source: '2', target: '3' },
  { source: '1', target: '3' },
  { source: '4', target: '5' },
  { source: '1', target: '4' },
];

export function MemoryGraph() {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [links, setLinks] = useState<Link[]>(initialLinks);
  const requestRef = useRef<number>(0);

  // Simple force-directed layout simulation
  useEffect(() => {
    const width = 600;
    const height = 400;
    const k = Math.sqrt((width * height) / nodes.length); // Optimal distance
    const repulsion = 1000;
    
    let currentNodes = [...nodes];
    
    const simulate = () => {
      // 1. Repulsion between all nodes
      for (let i = 0; i < currentNodes.length; i++) {
        for (let j = i + 1; j < currentNodes.length; j++) {
          const dx = currentNodes[i].x - currentNodes[j].x;
          const dy = currentNodes[i].y - currentNodes[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy) || 1;
          
          if (distance < 200) {
            const force = repulsion / (distance * distance);
            const fx = (dx / distance) * force;
            const fy = (dy / distance) * force;
            
            currentNodes[i].vx += fx;
            currentNodes[i].vy += fy;
            currentNodes[j].vx -= fx;
            currentNodes[j].vy -= fy;
          }
        }
      }

      // 2. Attraction along links
      links.forEach(link => {
        const source = currentNodes.find(n => n.id === link.source);
        const target = currentNodes.find(n => n.id === link.target);
        if (source && target) {
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const distance = Math.sqrt(dx * dx + dy * dy) || 1;
          
          const force = (distance - k) * 0.02; // Spring stiffness
          const fx = (dx / distance) * force;
          const fy = (dy / distance) * force;
          
          source.vx += fx;
          source.vy += fy;
          target.vx -= fx;
          target.vy -= fy;
        }
      });

      // 3. Center gravity to keep them in view
      currentNodes.forEach(node => {
        const dx = width / 2 - node.x;
        const dy = height / 2 - node.y;
        node.vx += dx * 0.01;
        node.vy += dy * 0.01;
      });

      // 4. Update positions and apply friction
      const friction = 0.85;
      currentNodes = currentNodes.map(node => {
        let newX = node.x + node.vx;
        let newY = node.y + node.vy;
        
        // Bounds
        newX = Math.max(20, Math.min(width - 20, newX));
        newY = Math.max(20, Math.min(height - 20, newY));

        return {
          ...node,
          x: newX,
          y: newY,
          vx: node.vx * friction,
          vy: node.vy * friction
        };
      });

      setNodes(currentNodes);
      requestRef.current = requestAnimationFrame(simulate);
    };

    requestRef.current = requestAnimationFrame(simulate);
    
    return () => cancelAnimationFrame(requestRef.current);
  }, [links]); // Empty dep array to run on mount, but depends on nodes which we update. We use currentNodes internally.

  const getNodeColor = (type: string) => {
    switch(type) {
      case 'goal': return '#3b82f6'; // Blue
      case 'challenge': return '#ef4444'; // Red
      case 'insight': return '#10b981'; // Green
      default: return '#6b7280'; // Gray
    }
  };

  return (
    <div className="w-full h-full min-h-[400px] bg-slate-950 rounded-xl overflow-hidden border border-slate-800 p-2 shadow-inner">
      <div className="flex justify-between items-center mb-2 px-2">
        <h3 className="text-sm font-semibold text-slate-200">Memory Graph</h3>
        <div className="flex space-x-3 text-xs">
          <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-500 mr-1"></span> Goals</span>
          <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-red-500 mr-1"></span> Challenges</span>
          <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-emerald-500 mr-1"></span> Insights</span>
        </div>
      </div>
      <svg width="100%" height="400" viewBox="0 0 600 400" className="bg-slate-900 rounded-lg">
        {/* Draw Links */}
        {links.map((link, i) => {
          const source = nodes.find(n => n.id === link.source);
          const target = nodes.find(n => n.id === link.target);
          if (!source || !target) return null;
          return (
            <line
              key={`link-${i}`}
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
              stroke="#475569"
              strokeWidth="2"
              strokeOpacity="0.5"
            />
          );
        })}
        
        {/* Draw Nodes */}
        {nodes.map(node => (
          <g key={node.id} className="cursor-pointer transition-transform hover:scale-110">
            <circle
              cx={node.x}
              cy={node.y}
              r="24"
              fill={getNodeColor(node.type)}
              stroke="#1e293b"
              strokeWidth="3"
            />
            <text
              x={node.x}
              y={node.y + 36}
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize="12"
              fontWeight="500"
              pointerEvents="none"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
