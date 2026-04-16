import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { apiRequest } from "../lib/http";
import { authStore } from "../store/auth";
import { BrandLogo } from "./BrandLogo";

export const BrandHeader = () => {
  const user = authStore((s) => s.user);
  const clear = authStore((s) => s.clear);
  const location = useLocation();
  const navigate = useNavigate();
  const isAgentArea = location.pathname.startsWith("/agent");
  const [loggingOut, setLoggingOut] = useState(false);

  const onLogout = async () => {
    setLoggingOut(true);
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the session is already gone, we still want the UI to recover cleanly.
    } finally {
      clear();
      setLoggingOut(false);
      navigate("/");
    }
  };

  return (
    <header className="w-full px-6 py-5 flex items-center justify-between border-b border-white/10 backdrop-blur">
      <BrandLogo compact />

      <div className="flex items-center gap-3">
        {user ? (
          <div className="hidden text-xs uppercase tracking-[0.35em] text-zinc-500 sm:block">
            {user.role === "USER" ? user.registrationNumber ?? "Access" : `${user.role} Console`}
          </div>
        ) : null}

        {user?.role === "USER" ? (
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="px-4 py-2 border border-white/15 text-zinc-200 uppercase tracking-[0.3em] text-xs rounded-full disabled:opacity-60"
          >
            {loggingOut ? "Logging Out..." : "Logout"}
          </button>
        ) : null}

        {isAgentArea ? (
          <Link
            to="/"
            className="px-4 py-2 border border-white/15 text-zinc-200 uppercase tracking-[0.3em] text-xs rounded-full"
          >
            Events
          </Link>
        ) : (
          <Link
            to="/agent"
            className="px-4 py-2 border border-white/15 text-zinc-200 uppercase tracking-[0.3em] text-xs rounded-full"
          >
            Agent Console
          </Link>
        )}
      </div>
    </header>
  );
};
