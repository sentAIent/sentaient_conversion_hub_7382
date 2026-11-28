import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Contango ErrorBoundary]', error, errorInfo);
    if (typeof window !== 'undefined') {
      window.Sentry?.captureException?.(error, { extra: errorInfo });
      window.Crashlytics?.recordException?.(error?.message || 'ErrorBoundary fault');
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" aria-live="assertive" style={{
          padding: '32px',
          margin: '24px',
          background: '#0f172a',
          border: '1px solid #ef4444',
          borderRadius: '12px',
          color: '#f8fafc',
          fontFamily: 'Inter, system-ui, sans-serif'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <span style={{ fontSize: '22px' }}>⚠️</span>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#f87171' }}>
              Module Render Fault Contained
            </h2>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '16px' }}>
            {this.state.error?.message || 'An unexpected rendering error occurred in this module. Other terminal services remain operational.'}
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              style={{
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              🔄 Retry Module
            </button>
            {this.props.onResetHome && (
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  this.props.onResetHome();
                }}
                style={{
                  background: '#1e293b',
                  color: '#cbd5e1',
                  border: '1px solid #334155',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Return to Terminal
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
