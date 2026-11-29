import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import AuvrynLogo from './AuvrynLogo';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isChunkLoadError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isChunkLoadError: false,
    };
  }

  static isChunkError(error?: Error | null): boolean {
    if (!error) return false;
    const msg = error.message || '';
    return (
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      error.name === 'ChunkLoadError'
    );
  }

  static getDerivedStateFromError(error: Error): State {
    const isChunk = ErrorBoundary.isChunkError(error);

    // Auto-reload immediately on chunk failure caused by new deployments
    if (isChunk && typeof window !== 'undefined') {
      const key = 'auvryn_eb_chunk_reload';
      const lastReload = sessionStorage.getItem(key);
      const now = Date.now();
      if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
        sessionStorage.setItem(key, String(now));
        window.location.reload();
      }
    }

    return {
      hasError: true,
      error,
      errorInfo: null,
      isChunkLoadError: isChunk,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[AUVRYN ErrorBoundary] Caught error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    try {
      sessionStorage.removeItem('auvryn_eb_chunk_reload');
      sessionStorage.removeItem('auvryn_last_chunk_reload');
      sessionStorage.removeItem('auvryn_vite_preload_reload');
    } catch (_) {}
    window.location.href = window.location.pathname + '?v=' + Date.now();
  };

  handleResetHome = () => {
    window.location.href = '/';
  };

  handleClearCacheAndReload = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (_) {}
    window.location.href = '/?v=' + Date.now();
  };

  render() {
    if (this.state.hasError) {
      const isChunk = this.state.isChunkLoadError || ErrorBoundary.isChunkError(this.state.error);

      return (
        <div className="min-h-screen bg-bg text-main flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <AuvrynLogo size={24} />
            <h1 className="mt-6 text-xl sm:text-2xl font-semibold tracking-tight">
              {isChunk ? 'A new version is available' : (this.props.fallbackTitle || 'Something went wrong')}
            </h1>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              {isChunk
                ? 'Auvryn was updated while this tab was open. Reload to continue with the latest version.'
                : 'This page hit an unexpected error. Your data is safe — reloading usually fixes it. If it keeps happening, go back to the home page.'}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={this.handleReload} className="btn btn-primary">
                <RefreshCw size={14} aria-hidden />
                Reload page
              </button>
              <button type="button" onClick={this.handleResetHome} className="btn btn-secondary">
                Go to home
              </button>
            </div>

            {this.state.error && !isChunk && (
              <details className="mt-8 text-xs text-muted border-t border-line pt-4">
                <summary className="cursor-pointer hover:text-main">Technical details</summary>
                <p className="mt-2 font-mono text-main break-words">{this.state.error.message || 'Unknown error'}</p>
                <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap font-mono text-2xs text-muted">
                  {this.state.error.stack || String(this.state.error)}
                </pre>
                <button
                  type="button"
                  onClick={this.handleClearCacheAndReload}
                  className="mt-3 text-xs text-muted underline underline-offset-2 hover:text-danger"
                >
                  Still broken? Clear local data and sign out
                </button>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
