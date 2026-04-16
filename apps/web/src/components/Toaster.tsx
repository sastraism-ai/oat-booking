import { toastStore } from "../store/toast";

export const Toaster = () => {
  const toasts = toastStore((s) => s.toasts);
  const dismiss = toastStore((s) => s.dismiss);

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 rounded-2xl border px-5 py-4 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-sm transition-all ${
            toast.variant === "success"
              ? "border-emerald-500/25 bg-emerald-950/90 text-emerald-300"
              : toast.variant === "error"
                ? "border-oat-red/30 bg-zinc-950/95 text-oat-red"
                : "border-white/10 bg-zinc-950/95 text-zinc-200"
          }`}
        >
          <span className="mt-0.5 flex-shrink-0">
            {toast.variant === "success" ? (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : toast.variant === "error" ? (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            )}
          </span>
          <p className="text-xs uppercase tracking-[0.28em] leading-6">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            className="ml-2 flex-shrink-0 opacity-50 transition hover:opacity-100"
            aria-label="Dismiss"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
};
