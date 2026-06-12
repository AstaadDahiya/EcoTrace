import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

/**
 * Error Boundary component for graceful crash recovery.
 * Catches JavaScript errors in child component tree and
 * displays a user-friendly, accessible fallback UI instead of crashing.
 *
 * @extends {React.Component}
 * @example
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    /** @type {{ hasError: boolean, error: Error|null }} */
    this.state = { hasError: false, error: null };
  }

  /**
   * Derive error state from caught error.
   * @param {Error} error - The caught error.
   * @returns {{ hasError: boolean, error: Error }} Updated state.
   */
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  /**
   * Log error details for debugging.
   * @param {Error} error - The caught error.
   * @param {React.ErrorInfo} errorInfo - Component stack trace info.
   */
  componentDidCatch(error, errorInfo) {
    console.error('[EcoTrace] ErrorBoundary caught an error:', error, errorInfo);
  }

  /** Reset error state to allow recovery */
  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-screen flex items-center justify-center bg-stone-50 p-8"
        >
          <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-8 shadow-sm text-center">
            <div className="w-14 h-14 mx-auto mb-4 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center">
              <AlertCircle className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-stone-900 mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-stone-600 mb-6 leading-relaxed">
              An unexpected error occurred in EcoTrace. Your data is safe in local storage.
              Try refreshing the page.
            </p>
            {this.state.error && (
              <details className="mb-4 text-left">
                <summary className="text-xs font-semibold text-stone-500 cursor-pointer hover:text-stone-700 transition">
                  Technical Details
                </summary>
                <pre className="mt-2 p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-600 overflow-auto max-h-32 whitespace-pre-wrap break-words">
                  {this.state.error.message}
                </pre>
              </details>
            )}
            <button
              onClick={this.handleReset}
              className="inline-flex items-center px-5 py-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-semibold text-sm transition shadow-sm space-x-2 cursor-pointer"
              aria-label="Try again and reload the application"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
