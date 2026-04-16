import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/http";
import { authStore } from "../store/auth";

type AgentSection = "dashboard" | "bookings" | "verify" | "new-event";

const actions: { key: AgentSection; label: string; to: string; icon: React.ReactNode }[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    to: "/agent/dashboard",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
      </svg>
    )
  },
  {
    key: "bookings",
    label: "Bookings",
    to: "/agent/bookings",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" />
        <line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
      </svg>
    )
  },
  {
    key: "verify",
    label: "Verify",
    to: "/agent/verify-pass",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="5" height="5" /><rect x="16" y="3" width="5" height="5" />
        <rect x="3" y="16" width="5" height="5" /><rect x="9" y="9" width="2" height="2" />
        <rect x="13" y="9" width="2" height="2" /><rect x="9" y="13" width="2" height="2" />
        <rect x="13" y="13" width="2" height="2" /><rect x="17" y="13" width="4" height="2" />
        <rect x="17" y="17" width="4" height="2" />
      </svg>
    )
  },
  {
    key: "new-event",
    label: "New Event",
    to: "/agent/events/new",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="16" />
        <line x1="8" y1="12" x2="16" y2="12" />
      </svg>
    )
  }
];

export const AgentConsoleActions = ({ current }: { current: AgentSection }) => {
  const navigate = useNavigate();
  const clear = authStore((s) => s.clear);

  const logout = async () => {
    try {
      await apiRequest("/api/agent/logout", { method: "POST" });
    } catch {
      // If the backend session is already gone we still want the UI to recover.
    } finally {
      clear();
      navigate("/agent");
    }
  };

  return (
    <>
      {/* Desktop: horizontal pill row */}
      <div className="hidden md:flex flex-wrap gap-3">
        {actions.map((action) => (
          <Link
            key={action.key}
            to={action.to}
            className={`rounded-full px-5 py-3 text-xs uppercase tracking-[0.35em] transition ${
              action.key === current
                ? "bg-oat-red text-white glow-border"
                : "border border-white/20 text-zinc-200 hover:border-oat-red/40 hover:text-white"
            }`}
          >
            {action.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => { logout().catch(() => undefined); }}
          className="rounded-full border border-white/20 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200 hover:border-oat-red/40 hover:text-white"
        >
          Logout
        </button>
      </div>

      {/* Mobile: fixed bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-zinc-950/95 backdrop-blur-sm">
        <div className="grid grid-cols-5 h-16">
          {actions.map((action) => {
            const isActive = action.key === current;
            return (
              <Link
                key={action.key}
                to={action.to}
                className={`flex flex-col items-center justify-center gap-1 transition ${
                  isActive ? "text-oat-red" : "text-zinc-500"
                }`}
              >
                {action.icon}
                <span className="text-[9px] uppercase tracking-[0.2em]">{action.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => { logout().catch(() => undefined); }}
            className="flex flex-col items-center justify-center gap-1 text-zinc-500 transition active:text-white"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="text-[9px] uppercase tracking-[0.2em]">Logout</span>
          </button>
        </div>
      </nav>
    </>
  );
};
