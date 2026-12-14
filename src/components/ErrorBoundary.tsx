import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'Ralat tidak dijangka berlaku.' };
  }

  render() {
    if (this.state.hasError) {
      let friendlyDetail = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed && parsed.error) {
          friendlyDetail = `${parsed.operationType?.toUpperCase() || 'OPERASI'} (${parsed.path || 'pangkalan data'}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] p-6">
          <div className="w-full max-w-lg rounded-xl border border-[#DCE5E0] bg-white p-8">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h1 className="font-display text-lg font-bold text-[#0B3B2E]">
                Ralat Sistem Dikesan
              </h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4C6159]">
              Operasi sistem menghadapi halangan keselamatan atau sambungan data. Sila muat semula halaman atau semak kebenaran akses akaun anda.
            </p>
            <div className="mt-4 rounded-lg border border-[#E5ECE8] bg-[#F8FAF9] p-3 font-mono text-xs text-[#31473E] break-words">
              {friendlyDetail}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0B3B2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#114D3C]"
            >
              <RotateCcw className="h-4 w-4 text-[#E6C567]" />
              <span>Muat Semula Aplikasi</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
