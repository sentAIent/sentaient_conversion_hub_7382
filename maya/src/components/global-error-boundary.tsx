'use client';

import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'Unexpected application error' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    try {
      const w = window as unknown as {
        Sentry?: { captureException?: (err: Error, ctx?: unknown) => void };
      };
      w?.Sentry?.captureException?.(error, { extra: errorInfo });
    } catch {
      // telemetry best-effort
    }
    console.error('[GlobalErrorBoundary]', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-cyan-300">Maya recovered from an unexpected error</h1>
          <p className="text-sm text-slate-300 max-w-md">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            Reload Interface
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
