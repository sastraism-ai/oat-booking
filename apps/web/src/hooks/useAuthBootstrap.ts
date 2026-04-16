import { useEffect } from "react";
import { apiRequest, isBackendUnavailableError } from "../lib/http";
import { AuthUser, authStore } from "../store/auth";

export const useAuthBootstrap = () => {
  const setUser = authStore((s) => s.setUser);
  const setHydrated = authStore((s) => s.setHydrated);
  const setBackendUnavailable = authStore((s) => s.setBackendUnavailable);

  useEffect(() => {
    let active = true;
    apiRequest<{ user: AuthUser | null }>("/api/auth/me")
      .then((data) => {
        if (!active) return;
        setBackendUnavailable(false);
        setUser(data.user);
      })
      .catch((error) => {
        if (!active) return;
        if (isBackendUnavailableError(error)) {
          setBackendUnavailable(true);
        }
        setUser(null);
      })
      .finally(() => {
        if (!active) return;
        setHydrated(true);
      });

    return () => {
      active = false;
    };
  }, [setBackendUnavailable, setUser, setHydrated]);
};
