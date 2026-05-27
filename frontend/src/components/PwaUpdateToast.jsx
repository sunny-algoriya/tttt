import { RefreshCw, X } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";

/**
 * Registers the service worker and renders an "Update available" toast when
 * vite-plugin-pwa detects a newer build. Mount once at the app root.
 */
export default function PwaUpdateToast() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(reg) {
      // Periodic background check for updates while the app is open.
      if (reg) {
        setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
      }
    },
  });

  if (!needRefresh) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-[60] flex w-[min(420px,calc(100%-2rem))] -translate-x-1/2 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700">
        <RefreshCw className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">Update available</p>
        <p className="text-xs text-slate-500">
          A new version is ready. Reload to apply.
        </p>
      </div>
      <button
        onClick={() => updateServiceWorker(true)}
        className="btn-primary px-3 py-1.5 text-xs"
      >
        Reload
      </button>
      <button
        onClick={() => setNeedRefresh(false)}
        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
