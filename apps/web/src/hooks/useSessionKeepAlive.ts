import { useEffect } from "react";
import { apiRequest } from "../lib/http";
import { AuthUser, authStore } from "../store/auth";

const KEEP_ALIVE_INTERVAL_MS = 3 * 60 * 1000;

export const useSessionKeepAlive = () => {
  const user = authStore((s) => s.user);
  const setUser = authStore((s) => s.setUser);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const ping = async () => {
      try {
        const data = await apiRequest<{ user: AuthUser | null }>(
          "/api/auth/refresh",
          { method: "POST" }
        );
        if (active && data.user) {
          setUser(data.user);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      }
    };

    ping();
    const interval = setInterval(ping, KEEP_ALIVE_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [user?.id, user?.role, setUser]);
};
