import React, { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught rendering exception:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {
      console.error('Failed to clear storage:', e);
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-paper flex items-center justify-center p-6 text-left">
          <div className="w-full max-w-lg rounded-ledger border border-stamp-red bg-paper-raised p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="rounded-full bg-stamp-red-light p-2.5 text-stamp-red">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-ink">Application Crash</h3>
                <p className="text-xs text-ink-faint">An unexpected exception occurred during rendering.</p>
              </div>
            </div>

            <div className="mb-4">
              <span className="text-[10px] font-bold uppercase tracking-stamp text-ink-faint">
                Error Message
              </span>
              <div className="rounded-ledger bg-paper p-3 border border-paper-line text-xs font-mono text-stamp-red break-all max-h-48 overflow-y-auto mt-1">
                {this.state.error?.toString()}
              </div>
            </div>

            {this.state.errorInfo && (
              <div className="mb-6">
                <span className="text-[10px] font-bold uppercase tracking-stamp text-ink-faint">
                  Stack Trace
                </span>
                <pre className="rounded-ledger bg-paper p-3 border border-paper-line text-[10px] font-mono text-ink-soft overflow-x-auto max-h-32 mt-1">
                  {this.state.errorInfo.componentStack}
                </pre>
              </div>
            )}

            <div className="flex items-center justify-end">
              <button
                onClick={this.handleReset}
                className="flex items-center gap-1.5 rounded-ledger bg-taka px-4 py-2 text-xs font-semibold text-paper hover:bg-taka-dark"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Workspace</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
