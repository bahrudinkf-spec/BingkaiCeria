import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kendala saat memuat aplikasi.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('BingkaiCeria ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-cream-bg p-6">
          <div className="w-full max-w-md rounded-3xl bg-paper p-6 shadow-xl border border-wheat text-center flex flex-col gap-4">
            <h1 className="font-display text-xl font-bold text-ink">
              Ups, Ada Gangguan Sebentar
            </h1>
            <p className="text-sm text-ink-soft">
              Koneksi atau tampilan mengalami kendala. Muat ulang halaman untuk melanjutkan membuat bingkai di BingkaiCeria.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 rounded-xl bg-sage-600 text-paper font-bold text-sm hover:bg-sage-700 transition-colors"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
