import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('PERCEVA UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex items-center justify-center bg-[#10251D] text-[#F7FAF8] p-6"
        >
          <div className="max-w-lg w-full perceva-surface rounded-2xl p-8 space-y-4">
            <h1 className="text-2xl font-display font-semibold">Something went wrong</h1>
            <p className="text-[#A6B1AB] leading-relaxed">
              PERCEVA encountered an unexpected interface error. You can reload the screen to continue safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-3 rounded-xl bg-[#18A874] text-[#0B1914] font-semibold hover:bg-[#28C58B] transition-colors cursor-pointer"
            >
              Reload PERCEVA
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
