"use client";
import React, { useState } from 'react';
import { X, Network, Shield, AlertTriangle, Search, Filter, Layers, ExternalLink } from 'lucide-react';
import { EntityResolutionGraphEngine, GraphNode, GraphEdge } from '../lib/intel/entityResolutionGraphEngine';

interface EntityLinkGraphModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EntityLinkGraphModal: React.FC<EntityLinkGraphModalProps> = ({ isOpen, onClose }) => {
  const [selectedCluster, setSelectedCluster] = useState<string>('ALL');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  if (!isOpen) return null;

  const graph = selectedCluster === 'ALL' 
    ? EntityResolutionGraphEngine.getGraph() 
    : EntityResolutionGraphEngine.filterByCluster(selectedCluster);

  const filteredNodes = graph.nodes.filter(n => 
    n.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
    n.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4">
      <div className="relative w-full max-w-5xl bg-gray-950/95 border border-cyan-500/40 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-gray-200 font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-cyan-950/40 border-b border-cyan-500/30">
          <div className="flex items-center gap-2.5">
            <Network className="w-5 h-5 text-cyan-400 animate-pulse" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-wider flex items-center gap-2">
                ENTITY-RESOLUTION & LINK ANALYSIS GRAPH
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-900/60 text-cyan-300 border border-cyan-500/40">SOTA MALTEGO / PALANTIR BENCHMARK</span>
              </h2>
              <p className="text-[11px] text-gray-400">Multi-domain persona disambiguation, relationship traversal & cluster attribution</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Controls Bar (Zero Sliders) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-black/40 border-b border-gray-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Cluster Filter:</span>
            {['ALL', 'cluster-alpha', 'cluster-beta', 'cluster-gamma'].map(cluster => (
              <button
                key={cluster}
                onClick={() => setSelectedCluster(cluster)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition-colors ${
                  selectedCluster === cluster 
                    ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.4)]' 
                    : 'bg-black/40 text-gray-400 border-gray-800 hover:text-gray-200'
                }`}
              >
                {cluster.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
            <input 
              type="text"
              placeholder="Search observable..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-gray-900 border border-gray-700 rounded pl-8 pr-3 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Graph Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 p-4 overflow-y-auto">
          {/* Node Entities List */}
          <div className="lg:col-span-2 space-y-2">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider flex justify-between">
              <span>Resolved Entities ({filteredNodes.length})</span>
              <span>Confidence / Risk</span>
            </div>
            <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredNodes.map(node => (
                <div 
                  key={node.id}
                  onClick={() => setSelectedNode(node)}
                  className={`p-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                    selectedNode?.id === node.id 
                      ? 'bg-cyan-950/70 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.3)]' 
                      : 'bg-gray-900/60 border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-black/60 border border-gray-700 text-gray-300">
                      {node.type}
                    </span>
                    <span className="font-bold text-xs text-white truncate max-w-[240px] sm:max-w-[320px]">
                      {node.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-cyan-400 font-bold">{(node.confidenceScore * 100).toFixed(0)}%</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      node.riskLevel === 'CRITICAL' ? 'bg-red-950 text-red-300 border border-red-700' :
                      node.riskLevel === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-700' :
                      'bg-blue-950 text-blue-300 border border-blue-700'
                    }`}>
                      {node.riskLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Link Analysis Traversal Matrix */}
            <div className="pt-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Active Link-Analysis Edges ({graph.edges.length})</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-1.5">
                {graph.edges.map(edge => (
                  <div key={edge.id} className="p-2 rounded bg-black/40 border border-gray-800 text-[11px] flex justify-between items-center">
                    <span className="text-cyan-300 font-bold truncate max-w-[120px]">{edge.source.replace('entity-', '')}</span>
                    <span className="text-amber-400 text-[10px] px-1 bg-amber-950/40 rounded border border-amber-800">{edge.relationType}</span>
                    <span className="text-cyan-300 font-bold truncate max-w-[120px]">{edge.target.replace('entity-', '')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Node Inspector Dossier */}
          <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-3.5 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider border-b border-gray-800 pb-2 mb-3">
                Observable Inspector
              </h3>
              {selectedNode ? (
                <div className="space-y-2.5 text-xs">
                  <div>
                    <span className="text-gray-500 text-[10px] uppercase">Entity Identifier</span>
                    <p className="font-bold text-white break-all">{selectedNode.label}</p>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[10px] uppercase">Entity Type & Cluster</span>
                    <p className="text-cyan-300 font-bold">{selectedNode.type} // {selectedNode.clusterId}</p>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[10px] uppercase">Attribution Confidence</span>
                    <div className="w-full bg-gray-800 h-2 rounded mt-1 overflow-hidden">
                      <div className="bg-cyan-400 h-full rounded" style={{ width: `${selectedNode.confidenceScore * 100}%` }} />
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[10px] uppercase">Metadata Dossier</span>
                    <pre className="text-[10px] bg-black/60 p-2 rounded border border-gray-800 overflow-x-auto text-gray-300">
                      {JSON.stringify(selectedNode.metadata, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 text-xs">
                  <Network className="w-8 h-8 mx-auto mb-2 opacity-40 text-cyan-400" />
                  Select any observable node in the link analysis matrix to inspect multi-hop relations.
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-gray-800 flex justify-between items-center text-[11px] text-gray-400">
              <span>Clusters: <strong className="text-white">{graph.resolvedClustersCount}</strong></span>
              <span>Critical: <strong className="text-red-400">{graph.criticalEntitiesCount}</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
