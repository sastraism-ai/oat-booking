import { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { authStore } from "../store/auth";
import { buildApiUrl } from "../lib/http";

export const BackendOfflinePage = () => {
  const setBackendUnavailable = authStore((s) => s.setBackendUnavailable);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const retryConnection = async () => {
    setChecking(true);
    setMessage(null);

    try {
      const response = await fetch(buildApiUrl("/api/health"), {
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Health check failed");
      }

      setBackendUnavailable(false);
      window.location.reload();
    } catch {
      setMessage("Backend services are still starting. Please keep Docker open and try again.");
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      retryConnection().catch(() => undefined);
    }, 2500);

    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <div className="min-h-screen bg-oat-black text-white px-6 py-12 grid place-items-center">
      <div className="w-full max-w-2xl rounded-[36px] border border-white/10 bg-zinc-950/90 p-10 shadow-[0_24px_90px_rgba(0,0,0,0.55)]">
        <BrandLogo disableLink className="mb-8" />
        <p className="text-xs uppercase tracking-[0.45em] text-zinc-500">Service Status</p>
        <h1 className="mt-4 text-4xl font-display tracking-[0.22em] text-white">
          Starting Booking Services
        </h1>
        <p className="mt-5 text-sm leading-7 text-zinc-400">
          The web app is up, but the backend is still waking up. This usually happens when Docker,
          PostgreSQL, or Redis has not finished starting yet.
        </p>

        <div className="mt-8 rounded-[28px] border border-oat-red/20 bg-oat-red/10 px-6 py-5">
          <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Quick Check</p>
          <ul className="mt-4 space-y-3 text-sm leading-7 text-zinc-300">
            <li>Keep Docker Desktop open.</li>
            <li>Keep the terminal running `npm run dev`.</li>
            <li>Wait a few seconds for PostgreSQL and Redis to come online.</li>
          </ul>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <button
            type="button"
            onClick={() => retryConnection().catch(() => undefined)}
            disabled={checking}
            className="flex-1 rounded-full bg-oat-red px-5 py-3 text-xs uppercase tracking-[0.35em] text-white glow-border disabled:opacity-60"
          >
            {checking ? "Checking Services..." : "Retry Connection"}
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex-1 rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200"
          >
            Refresh App
          </button>
        </div>

        {message ? (
          <p className="mt-5 text-xs uppercase tracking-[0.3em] text-oat-red">{message}</p>
        ) : null}
      </div>
    </div>
  );
};
