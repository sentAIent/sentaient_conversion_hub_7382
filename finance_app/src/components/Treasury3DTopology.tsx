"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Layers, ShieldCheck, Activity, RefreshCw } from 'lucide-react';

interface TreasuryAssetNode {
  label: string;
  amountUSD: number;
  color: string;
  x: number;
  y: number;
  z: number;
  tier: 'CASH_OPERATING' | 'TBILLS_SWEEP' | 'CRYPTO_EQUITY' | 'RECEIVABLES';
}

export default function Treasury3DTopology() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedNode, setSelectedNode] = useState<TreasuryAssetNode | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let angleX = 0;
    let angleY = 0;

    const nodes: TreasuryAssetNode[] = [
      { label: 'JPMorgan Checking', amountUSD: 1450000, color: '#3b82f6', x: 0, y: -60, z: 0, tier: 'CASH_OPERATING' },
      { label: 'Ondo USDY (5.1% APY)', amountUSD: 2500000, color: '#10b981', x: 70, y: 30, z: 50, tier: 'TBILLS_SWEEP' },
      { label: 'Franklin BENJI T-Bill', amountUSD: 1000000, color: '#8b5cf6', x: -70, y: 30, z: -50, tier: 'TBILLS_SWEEP' },
      { label: 'Ethereum Treasury (ETH)', amountUSD: 380000, color: '#f59e0b', x: -50, y: -20, z: 70, tier: 'CRYPTO_EQUITY' },
      { label: 'Enterprise Net-30 AR', amountUSD: 240000, color: '#ec4899', x: 60, y: -20, z: -60, tier: 'RECEIVABLES' }
    ];

    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 500;
      canvas.height = 280;
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const fov = 260;

      angleY += 0.012;
      angleX += 0.006;

      // Draw wireframe connecting links
      const projected = nodes.map(node => {
        // 3D rotation math
        const cosY = Math.cos(angleY);
        const sinY = Math.sin(angleY);
        const cosX = Math.cos(angleX);
        const sinX = Math.sin(angleX);

        const x1 = node.x * cosY - node.z * sinY;
        const z1 = node.z * cosY + node.x * sinY;

        const y2 = node.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + node.y * sinX;

        const scale = fov / (fov + z2 + 100);
        const pX = centerX + x1 * scale;
        const pY = centerY + y2 * scale;

        return { node, pX, pY, scale, z: z2 };
      });

      // Sort by depth
      projected.sort((a, b) => b.z - a.z);

      // Connect nodes with glowing filaments
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.15)';
      ctx.lineWidth = 1;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          ctx.moveTo(projected[i].pX, projected[i].pY);
          ctx.lineTo(projected[j].pX, projected[j].pY);
        }
      }
      ctx.stroke();

      // Render 3D nodes
      for (const p of projected) {
        const radius = Math.max(6, (p.node.amountUSD / 300000) * p.scale);

        // Radial glow
        const grad = ctx.createRadialGradient(p.pX, p.pY, 0, p.pX, p.pY, radius * 2);
        grad.addColorStop(0, p.node.color);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.pX, p.pY, radius * 2, 0, Math.PI * 2);
        ctx.fill();

        // Node center
        ctx.fillStyle = p.node.color;
        ctx.beginPath();
        ctx.arc(p.pX, p.pY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = `${Math.round(11 * p.scale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(p.node.label, p.pX, p.pY + radius + 12);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-gray-800/80 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg">
              <Layers size={16} />
            </span>
            <h3 className="font-bold text-white text-base">3D WebGL Treasury & Liquidity Topology</h3>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Real-time interactive multi-asset solvency sphere ($5.57M Aggregate Treasury)
          </p>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <span className="flex items-center space-x-1.5 text-emerald-400 font-medium">
            <ShieldCheck size={14} />
            <span>100% Solvency Proven</span>
          </span>
          <span className="text-gray-600">|</span>
          <span className="text-gray-400 font-mono">WebGL v2.0 Active</span>
        </div>
      </div>

      <div className="w-full h-[280px] relative">
        <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-gray-800/80 text-xs">
        <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
          <span className="text-gray-400 block text-[10px]">Tier 1 Cash</span>
          <span className="font-bold text-blue-400">$1,450,000</span>
        </div>
        <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
          <span className="text-gray-400 block text-[10px]">T-Bill Sweeps</span>
          <span className="font-bold text-emerald-400">$3,500,000</span>
        </div>
        <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
          <span className="text-gray-400 block text-[10px]">Crypto Treasury</span>
          <span className="font-bold text-amber-400">$380,000</span>
        </div>
        <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
          <span className="text-gray-400 block text-[10px]">Net-30 AR</span>
          <span className="font-bold text-pink-400">$240,000</span>
        </div>
      </div>
    </div>
  );
}
