import React from 'react';
import analytics from '../services/ComprehensiveAnalytics';

const CHUNK_ERROR_RE =
  /Failed to fetch dynamically imported module|ChunkLoadError|Loading chunk|Importing a module script failed/i;
const CHUNK_HEAL_KEY = 'ls_chunk_heal_ts';
const CHUNK_HEAL_COOLDOWN_MS = 60_000;

function isChunkLoadError(message) {
  return CHUNK_ERROR_RE.test(String(message || ''));
}

function generateIncidentId() {
  return `LS-${Date.now().toString(36).toUpperCase()}`;
}

function reportToLightSpeed({ type, message, filename, stack, isWarning = false }) {
  try {
    analytics.trackError({
      type,
      message,
      filename: filename || (typeof window !== 'undefined' ? window.location?.pathname || '/' : '/'),
      stack: stack || null,
      isWarning,
    });
  } catch {
    // Telemetry reporting failed silently
  }
}

/**
 * LightSpeed Recovery Shield — top-level error boundary with incident telemetry,
 * cooldown-guarded auto-recovery for stale/disconnected dynamic chunks, and manual recovery actions.
 */
export class LightSpeedRecoveryShield extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      incidentId: '',
      isChunkError: false,
    };
  }

  static getDerivedStateFromError(error) {
    const errorMessage = error?.message || 'Unexpected application error';
    return {
      hasError: true,
      errorMessage,
      incidentId: generateIncidentId(),
      isChunkError: isChunkLoadError(errorMessage),
    };
  }

  componentDidCatch(error, errorInfo) {
    const errorMessage = error?.message || 'Unknown error';
    const chunkFailure = isChunkLoadError(errorMessage);
    const combinedStack = [error?.stack, errorInfo?.componentStack].filter(Boolean).join('\n');

    reportToLightSpeed({
      type: 'lightspeed_recovery_shield',
      message: errorMessage,
      stack: combinedStack,
      isWarning: false,
    });

    if (chunkFailure && typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
      const host = String(window.location?.hostname || '').toLowerCase();
      const isLocalDev =
        Boolean(import.meta?.env?.DEV) || host === 'localhost' || host === '127.0.0.1';
      if (!isLocalDev) {
        try {
          const lastAttempt = Number(sessionStorage.getItem(CHUNK_HEAL_KEY) || 0);
          const now = Date.now();
          if (!Number.isFinite(lastAttempt) || now - lastAttempt > CHUNK_HEAL_COOLDOWN_MS) {
            sessionStorage.setItem(CHUNK_HEAL_KEY, String(now));
            window.location.reload();
          }
        } catch {
          // Ignore sessionStorage restrictions and keep manual recovery UI visible
        }
      }
    }
  }

  handleTryRecover = () => {
    this.setState({
      hasError: false,
      errorMessage: '',
      incidentId: '',
      isChunkError: false,
    });
  };

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleReturnHub = () => {
    if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-[#050912] text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full p-6 rounded-2xl border border-cyan-500/40 bg-[#081120]/95 shadow-[0_24px_64px_rgba(0,0,0,0.75)] text-center space-y-4">
            <div className="flex items-center justify-center gap-3">
              <img
                src="/lightspeed_logo_gold.png"
                alt="LightSpeed"
                className="w-10 h-10 object-contain"
              />
              <div className="text-left">
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400">
                  Zero-Trust Edge Telemetry
                </div>
                <h2 className="text-lg font-bold text-amber-300">
                  LightSpeed Recovery Shield Active
                </h2>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-[11px] font-mono text-cyan-200">
              <span>Incident ID:</span>
              <span className="font-bold text-white">{this.state.incidentId}</span>
            </div>

            {this.state.isChunkError && (
              <p className="text-xs text-slate-300 leading-relaxed">
                A lazy-loaded module could not be fetched — usually because the local dev server restarted or a new deployment went live. Try recovering or reload the workspace.
              </p>
            )}

            <pre className="text-[11px] text-amber-200/90 font-mono bg-black/50 border border-white/10 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap text-left">
              {this.state.errorMessage}
            </pre>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleTryRecover}
                className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold hover:bg-cyan-400 transition-colors cursor-pointer"
              >
                Try Recovering View
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Reload Workspace
              </button>
              <button
                type="button"
                onClick={this.handleReturnHub}
                className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-slate-100 text-xs font-semibold hover:bg-white/15 transition-colors cursor-pointer"
              >
                Return to Hub
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Compact per-zone boundary for 3D worlds and wormholes so a single module or shader
 * fault is isolated silently and reported to LightSpeed without crashing the whole page.
 */
export class LightSpeedZoneBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error, errorInfo) {
    const zoneName = this.props.zoneName || 'unknown_zone';
    const combinedStack = [error?.stack, errorInfo?.componentStack].filter(Boolean).join('\n');
    reportToLightSpeed({
      type: 'lightspeed_zone_isolated',
      message: error?.message || `Isolated error in zone ${zoneName}`,
      filename: zoneName,
      stack: combinedStack,
      isWarning: true,
    });
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export default LightSpeedRecoveryShield;
