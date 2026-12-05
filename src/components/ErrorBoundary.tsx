import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMsg = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(displayMsg) as { error?: string; operationType?: string };
      if (parsed && typeof parsed === 'object' && parsed.error) {
        displayMsg = `Access or sync error (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return {
      hasError: true,
      errorMessage: displayMsg,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('INTERVENE ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0B0D] px-4 py-16 text-[#F4F3EE]">
          <div className="mx-auto max-w-xl rounded-xl border border-white/15 bg-[#121418] p-8">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-amber-300">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              <span>Something Interrupted This View</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold text-[#F4F3EE]">
              We paused safely to protect your session
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A4A6AC]">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Return to INTERVENE</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
