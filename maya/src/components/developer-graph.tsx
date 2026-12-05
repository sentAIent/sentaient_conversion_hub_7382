"use client";

import React, { useState } from 'react';

// A mock implementation of GitNexus client-side graph rendering
export default function DeveloperGraph({ onClose }: { onClose: () => void }) {
  const [repoUrl, setRepoUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [graphData, setGraphData] = useState<any>(null);

  const handleAnalyze = () => {
    if (!repoUrl) return;
    setIsAnalyzing(true);
    // Simulate client-side repository analysis (GitNexus style)
    setTimeout(() => {
      setGraphData({
        nodes: [
          { id: 'src', label: 'src/' },
          { id: 'components', label: 'components/' },
          { id: 'maya-core.tsx', label: 'maya-core.tsx' },
          { id: 'developer-graph.tsx', label: 'developer-graph.tsx' },
          { id: 'lib', label: 'lib/' },
        ],
        edges: [
          { source: 'src', target: 'components' },
          { source: 'src', target: 'lib' },
          { source: 'components', target: 'maya-core.tsx' },
          { source: 'components', target: 'developer-graph.tsx' },
        ]
      });
      setIsAnalyzing(false);
    }, 2000);
  };

  return (
    <div className="absolute inset-0 z-[60] bg-slate-900/95 backdrop-blur-md flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/20">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="text-cyan-400">⚡</span> Developer Mode: Codebase Graph
          </h2>
          <p className="text-sm text-gray-400">Powered by GitNexus Graph RAG</p>
        </div>
        <button 
          onClick={onClose}
          className="p-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-full transition-colors"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 flex flex-col md:flex-row p-6 gap-6">
        {/* Controls Sidebar */}
        <div className="w-full md:w-1/3 flex flex-col gap-4">
          <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
            <h3 className="font-semibold text-white mb-2">Connect Repository</h3>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="https://github.com/..." 
                className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
              />
              <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold px-4 py-2 rounded-lg text-sm disabled:opacity-50 transition-colors"
              >
                {isAnalyzing ? 'Analyzing...' : 'Analyze'}
              </button>
            </div>
          </div>

          {graphData && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl">
              <h3 className="font-semibold text-emerald-400 mb-2">Graph RAG Active</h3>
              <p className="text-sm text-gray-300 mb-3">
                Your AI Companion can now see the codebase structure. Try asking it architectural questions.
              </p>
              <ul className="text-xs text-emerald-300/70 space-y-1">
                <li>• Parsed 5 nodes</li>
                <li>• Generated 4 edges</li>
                <li>• AST extraction complete</li>
              </ul>
            </div>
          )}
        </div>

        {/* Graph Visualizer */}
        <div className="flex-1 bg-black/40 border border-white/10 rounded-xl rounded-xl relative overflow-hidden flex items-center justify-center">
          {!graphData && !isAnalyzing && (
            <div className="text-center text-gray-500">
              <p className="mb-2 text-4xl">🕸️</p>
              <p>Enter a repository URL to generate the knowledge graph.</p>
            </div>
          )}
          
          {isAnalyzing && (
            <div className="text-center text-cyan-400 animate-pulse">
              <p className="mb-2 text-4xl">⚙️</p>
              <p>Parsing AST and building Graph RAG...</p>
            </div>
          )}

          {graphData && (
            <div className="absolute inset-0 p-8">
              {/* Mock Graph Rendering */}
              <div className="relative w-full h-full border-l-2 border-t-2 border-white/5">
                 {graphData.nodes.map((node: any, idx: number) => (
                    <div 
                      key={node.id} 
                      className="absolute p-3 bg-cyan-500/20 border border-cyan-500 text-cyan-50 rounded-lg shadow-lg shadow-cyan-500/10 text-sm font-mono backdrop-blur-sm"
                      style={{
                        top: `${20 + (idx * 15)}%`,
                        left: `${10 + (idx * 10)}%`
                      }}
                    >
                      {node.label}
                    </div>
                 ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
