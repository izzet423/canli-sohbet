import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  actionLabel?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Gözlənilməz xəta baş verdi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info);
  }

  private handleRecover = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full min-h-[100dvh] flex flex-col items-center justify-center p-6 text-center bg-[#0B0F19] text-slate-100">
          <div className="max-w-md w-full rounded-3xl border border-rose-500/30 bg-[#131A2A] p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-300 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-base font-bold text-white">
                {this.props.fallbackTitle || 'Bölmə bərpa edilir'}
              </h3>
              <div
                role="alert"
                className="rounded-xl border border-rose-500/25 bg-black/35 px-3 py-2 text-xs text-rose-200 break-words leading-relaxed"
              >
                {this.state.message}
              </div>
            </div>
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{this.props.actionLabel || 'Əsas İnterfeysi Aç'}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
