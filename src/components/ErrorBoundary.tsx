// Catches a crash in the page and shows a plain error screen.
//
// Without this, one runtime error leaves a white page: the boot screen is
// already gone. The screen says what happened and offers a reload. It shows
// no message text and no stack trace to the visitor.

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // The console line helps the owner, not the visitor. No message text.
    console.error('ScamGuard page error:', error.message, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-200">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-400" aria-hidden />
          <h1 className="mt-4 text-lg font-bold text-white">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-400">
            The page hit an error. Your saved scans stay on this device. Reload to try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Reload the page
          </button>
        </div>
      </div>
    );
  }
}
