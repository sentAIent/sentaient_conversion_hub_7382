import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Global ErrorBoundary with Sentry & Crashlytics Crash Telemetry
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onResetHome?: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onResetHome?: () => void }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Unexpected quant engine error' };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    if (typeof window !== 'undefined') {
      const w = window as unknown as {
        Sentry?: { captureException?: (e: Error, ctx?: unknown) => void };
        Crashlytics?: { recordException?: (msg: string) => void };
      };
      w.Sentry?.captureException?.(error, { extra: errorInfo });
      w.Crashlytics?.recordException?.(error.message);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" aria-live="assertive" style={{ padding: '24px', color: '#f8fafc', background: '#0f172a', borderRadius: '10px' }}>
          <h2>Engine Fault Isolated</h2>
          <p>{this.state.errorMessage}</p>
          <button onClick={() => { this.setState({ hasError: false, errorMessage: '' }); this.props.onResetHome?.(); }}>
            Reset Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
