"use client";
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[SPHINX CRITICAL // UNCAUGHT RUNTIME EXCEPTION]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handlePurgeAndReset = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('sphinx_map_viewport_v1');
      localStorage.removeItem('sphinx_user_settings_v1');
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050811] text-zinc-200 font-mono flex items-center justify-center p-6">
          <div className="w-full max-w-lg bg-[#0a0f1e] border border-amber-500/50 rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="w-8 h-8 shrink-0 text-amber-400" />
              <div>
                <h1 className="text-sm font-bold tracking-wider">TACTICAL RUNTIME EXCEPTION CAUGHT</h1>
                <p className="text-[11px] text-zinc-500">Root ErrorBoundary isolated component failure</p>
              </div>
            </div>

            <div className="p-3 bg-black/60 border border-zinc-800 rounded text-xs text-amber-300 font-mono overflow-x-auto max-h-36">
              {this.state.error?.message || 'Unknown WebGL or component tree interruption.'}
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              SPHINX Tactical OS preserved your local offline vector tiles and custom coordinates.
              You may hot-reload the terminal or reset the current camera viewport to recover.
            </p>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="flex-1 py-2 px-3 bg-cyan-600 hover:bg-cyan-500 text-black font-bold text-xs rounded transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                RELOAD TERMINAL
              </button>
              <button
                type="button"
                onClick={this.handlePurgeAndReset}
                className="flex-1 py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                RESET VIEWPORT
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
