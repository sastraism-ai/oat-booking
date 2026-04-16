import { create } from "zustand";

export type AuthUser = {
  id: string;
  role: string;
  registrationNumber?: string | null;
  attendeeName?: string | null;
  branch?: string | null;
  department?: string | null;
  year?: string | null;
};

type AuthState = {
  user: AuthUser | null;
  agentPending: boolean;
  sessionExpired: boolean;
  hydrated: boolean;
  backendUnavailable: boolean;
  setUser: (user: AuthUser | null) => void;
  setAgentPending: (pending: boolean) => void;
  setSessionExpired: (expired: boolean) => void;
  setHydrated: (hydrated: boolean) => void;
  setBackendUnavailable: (offline: boolean) => void;
  clear: () => void;
};

export const authStore = create<AuthState>((set) => ({
  user: null,
  agentPending: false,
  sessionExpired: false,
  hydrated: false,
  backendUnavailable: false,
  setUser: (user) => set({ user }),
  setAgentPending: (pending) => set({ agentPending: pending }),
  setSessionExpired: (expired) => set({ sessionExpired: expired }),
  setHydrated: (hydrated) => set({ hydrated }),
  setBackendUnavailable: (offline) => set({ backendUnavailable: offline }),
  clear: () => set({ user: null, agentPending: false, sessionExpired: false })
}));
