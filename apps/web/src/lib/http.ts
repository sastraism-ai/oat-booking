import { authStore } from "../store/auth";

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: { path: string; message: string }[];
  constructor(status: number, message: string, code?: string, details?: { path: string; message: string }[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_URL = (import.meta.env.VITE_API_URL || "").trim();

export const buildApiUrl = (path: string) => `${API_URL}${path}`;

export const isBackendUnavailableError = (error: unknown) =>
  error instanceof ApiError && error.code === "BACKEND_UNAVAILABLE";

export const apiRequest = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  let res: Response;

  try {
    res = await fetch(buildApiUrl(path), {
      ...options,
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(options.headers || {})
      }
    });
  } catch {
    authStore.getState().setBackendUnavailable(true);
    throw new ApiError(
      0,
      "Services are starting. Please wait a moment and try again.",
      "BACKEND_UNAVAILABLE"
    );
  }

  authStore.getState().setBackendUnavailable(false);

  if (!res.ok) {
    let payload: any = {};
    try {
      payload = await res.json();
    } catch {
      payload = {};
    }
    const error = new ApiError(res.status, payload.error || "Request failed", payload.code, payload.details);

    if (res.status === 401) {
      const isExpiredSession = ["BOOKING_WINDOW_EXPIRED", "SESSION_EXPIRED"].includes(payload.code);
      if (isExpiredSession) {
        authStore.getState().setSessionExpired(true);
        authStore.getState().clear();
        window.location.assign("/session-expired");
      } else {
        authStore.getState().clear();
        const currentPath = window.location.pathname;
        if (currentPath.startsWith("/agent") && currentPath !== "/agent") {
          window.location.assign("/agent");
        }
      }
    }

    throw error;
  }

  if (res.status === 204) return {} as T;
  return res.json() as Promise<T>;
};
