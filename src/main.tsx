import React, { Component, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const isAdminRoute = /^\/admin(\/|$)/i.test(window.location.pathname);

function lazyWithRetry<T extends { default: React.ComponentType<unknown> }>(
  importer: () => Promise<T>
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      if (window.location.search.includes('_chunk_retry=')) {
        const clean = new URL(window.location.href);
        clean.searchParams.delete('_chunk_retry');
        window.history.replaceState(window.history.state, '', clean.pathname + clean.search + clean.hash);
      }
      return mod;
    } catch (err) {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('_chunk_retry')) {
        url.searchParams.set('_chunk_retry', '1');
        window.location.replace(url.toString());
        return new Promise<T>(() => {});
      }
      throw err;
    }
  });
}

// Kick off the target route import immediately so there is no extra render delay.
const TargetApp = isAdminRoute
  ? lazyWithRetry(() => import('./admin/AdminApp.tsx'))
  : lazyWithRetry(() => import('./App.tsx'));

// Recover automatically once if a stale cached HTML tries to load an outdated Vercel chunk hash.
window.addEventListener('vite:preloadError', () => {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('_chunk_retry')) {
    url.searchParams.set('_chunk_retry', '1');
    window.location.replace(url.toString());
  }
});

const BootFallback: React.FC = () => (
  <div
    className="min-h-dvh w-full flex flex-col items-center justify-center gap-3.5 bg-[#0A0206] text-white"
    style={{
      backgroundImage:
        'radial-gradient(circle at 50% 35%, rgba(255, 20, 105, 0.28), transparent 60%), linear-gradient(160deg, #1A050E 0%, #0A0206 100%)',
    }}
  >
    <img src="/favicon.png" alt="Mingle" className="w-16 h-16 object-contain animate-pulse" />
    <div className="w-32 h-1 rounded-full bg-white/10 overflow-hidden">
      <div className="h-full w-2/3 bg-gradient-to-r from-[#FF1469] to-[#FFC928] rounded-full animate-pulse" />
    </div>
  </div>
);

class RootErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected loading error',
    };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-dvh w-full flex items-center justify-center p-6 bg-[#0A0206] text-white">
        <div className="max-w-sm w-full rounded-3xl border border-[#FF4D97]/50 bg-[#2E071D] p-6 text-center space-y-4">
          <img src="/favicon.png" alt="Mingle" className="w-14 h-14 mx-auto object-contain" />
          <h2 className="text-lg font-bold">Unable to load Mingle</h2>
          <p className="text-xs text-[#D9C9D0] break-words">{this.state.message}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#FF1469] to-[#C8004F] text-xs font-bold text-white cursor-pointer"
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.reload();
              }}
              className="flex-1 py-2.5 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <Suspense fallback={<BootFallback />}>
      <TargetApp />
    </Suspense>
  </RootErrorBoundary>
);
