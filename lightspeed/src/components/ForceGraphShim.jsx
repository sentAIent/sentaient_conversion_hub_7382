import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';

const ForceGraphShim = forwardRef(({
  graphData = { nodes: [], links: [] },
  nodeColor = 'color',
  linkColor,
  linkWidth,
  nodeRelSize = 6,
  backgroundColor = '#0f0f13',
  onEngineStop
}, ref) => {
  const canvasRef = useRef(null);

  useImperativeHandle(ref, () => ({
    zoomToFit: () => {
      // noop in shim
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.parentElement?.clientWidth || 800;
    const height = canvas.height = canvas.parentElement?.clientHeight || 450;

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);

    const nodes = (graphData.nodes || []).map((n, i) => {
      const angle = (i / Math.max(1, graphData.nodes.length)) * 2 * Math.PI;
      const radius = Math.min(width, height) * 0.35;
      return {
        ...n,
        x: width / 2 + Math.cos(angle) * radius + (Math.random() - 0.5) * 40,
        y: height / 2 + Math.sin(angle) * radius + (Math.random() - 0.5) * 40
      };
    });

    const nodeMap = new Map(nodes.map(n => [n.id, n]));

    // Draw links
    (graphData.links || []).forEach(link => {
      const srcId = typeof link.source === 'object' ? link.source.id : link.source;
      const dstId = typeof link.target === 'object' ? link.target.id : link.target;
      const s = nodeMap.get(srcId);
      const d = nodeMap.get(dstId);
      if (s && d) {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(d.x, d.y);
        ctx.strokeStyle = typeof linkColor === 'function' ? linkColor(link) : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = typeof linkWidth === 'function' ? linkWidth(link) : 1;
        ctx.stroke();
      }
    });

    // Draw nodes
    nodes.forEach(n => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, nodeRelSize, 0, 2 * Math.PI);
      ctx.fillStyle = typeof nodeColor === 'function' ? nodeColor(n) : (n[nodeColor] || '#38bdf8');
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (n.name) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText(n.name, n.x + 8, n.y + 3);
      }
    });

    if (onEngineStop) {
      onEngineStop();
    }
  }, [graphData, backgroundColor, linkColor, linkWidth, nodeColor, nodeRelSize, onEngineStop]);

  return (
    <canvas 
      ref={canvasRef} 
      style={{ width: '100%', height: '100%', display: 'block' }} 
    />
  );
});

export default ForceGraphShim;
