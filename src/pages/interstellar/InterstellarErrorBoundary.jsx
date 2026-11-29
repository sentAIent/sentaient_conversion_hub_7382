import React from 'react';

/**
 * InterstellarErrorBoundary
 * Catches rendering and subsystem errors in the Interstellar HUD and provides one-click recovery.
 */
export class InterstellarErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected tactical HUD exception',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Interstellar ErrorBoundary]', error, errorInfo);
    try {
      const crashes = JSON.parse(localStorage.getItem('interstellar_crash_telemetry') || '[]');
      crashes.push({
        message: error?.message || 'Unknown error',
        stack: String(error?.stack || '').slice(0, 600),
        timestamp: new Date().toISOString(),
      });
      localStorage.setItem('interstellar_crash_telemetry', JSON.stringify(crashes.slice(-10)));
    } catch {
      // Ignore storage quota errors
    }
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-slate-100"
        >
          <div className="max-w-md rounded-2xl border border-cyan-500/30 bg-slate-900 p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-cyan-300">Tactical HUD Recovery Mode</h2>
            <p className="mt-2 text-sm text-slate-300">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.handleRecover}
              aria-label="Reload Tactical HUD"
              className="mt-4 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Restore HUD
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default InterstellarErrorBoundary;
