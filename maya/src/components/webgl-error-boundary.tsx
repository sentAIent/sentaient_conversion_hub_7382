'use client';

import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, Sparkles, AlertTriangle } from 'lucide-react';

interface WebGLErrorBoundaryProps {
  children: ReactNode;
  onRetry?: () => void;
  onFallbackOrb?: () => void;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Isolates Three.js / WebGL rendering crashes so a GPU driver reset,
 * malformed GLB/VRM mesh, or WebGL context failure never crashes the app.
 */
export class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): WebGLErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || '3D rendering context interrupted.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[WebGLErrorBoundary] Caught 3D render error:', error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onRetry?.();
  };

  handleFallbackOrb = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onFallbackOrb?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center w-full h-full p-6 text-center bg-slate-950/90 text-slate-100 rounded-2xl border border-cyan-500/20">
          <AlertTriangle className="w-10 h-10 text-amber-400 mb-3" />
          <h3 className="text-base font-semibold text-white">3D Renderer Interrupted</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1 mb-4">
            {this.state.errorMessage}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload 3D View</span>
            </button>
            {this.props.onFallbackOrb && (
              <button
                type="button"
                onClick={this.handleFallbackOrb}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 hover:brightness-110 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Switch to Aether Orb</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default WebGLErrorBoundary;
