'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

export function ServiceWorkerRegister() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const refreshingRef = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') {
      return;
    }

    let intervalId: number | undefined;
    let cleanupVisibility: (() => void) | undefined;

    const handleControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        if (registration.waiting) {
          setWaitingWorker(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(installing);
              setDismissed(false);
            }
          });
        });

        const checkForUpdate = () => {
          registration.update().catch(() => undefined);
        };

        const handleVisibility = () => {
          if (document.visibilityState === 'visible') {
            checkForUpdate();
          }
        };

        document.addEventListener('visibilitychange', handleVisibility);
        cleanupVisibility = () => document.removeEventListener('visibilitychange', handleVisibility);
        intervalId = window.setInterval(checkForUpdate, 30 * 60 * 1000);
      })
      .catch(() => undefined);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      cleanupVisibility?.();
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, []);

  if (!waitingWorker || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-emerald-500/40 bg-[var(--fs-surface)] px-4 py-3 text-xs shadow-xl"
    >
      <RefreshCw className="h-4 w-4 shrink-0 text-[var(--fs-accent)]" />
      <div className="flex-1">
        <p className="font-semibold text-[var(--fs-ink)]">New FoodScope update ready</p>
        <p className="text-[var(--fs-ink-muted)]">
          Reload to activate the latest app shell. Local data stays intact.
        </p>
      </div>
      <button
        type="button"
        onClick={() => waitingWorker.postMessage({ type: 'SKIP_WAITING' })}
        className="rounded-lg bg-[var(--fs-accent)] px-3 py-1.5 font-semibold text-black hover:opacity-90"
      >
        Update
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss update notification"
        className="rounded-md p-1 text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink)]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
