import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message) as {error?: string; operationType?: string};
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error;
      }
    } catch {
      // Plain error message
    }
    return {hasError: true, message: readable};
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen matte-forest text-[#F5F1E8] flex items-center justify-center px-5 py-12">
          <div className="max-w-md w-full rounded-2xl matte-forest-card border border-[#DFC388]/30 p-6 sm:p-8 text-center space-y-4">
            <h1 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#D5DDD7] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
