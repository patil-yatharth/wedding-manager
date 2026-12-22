import { Component, ErrorInfo, ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-lg max-w-md w-full p-6 space-y-4">
            <h1 className="text-xl font-bold text-stone-900">
              Something went wrong
            </h1>
            <p className="text-sm text-stone-600">{this.state.message}</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  localStorage.removeItem('vivah_ledger_supabase_v1');
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-800 text-white hover:bg-rose-900 cursor-pointer"
              >
                Reset Cloud Sync & Reload
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
