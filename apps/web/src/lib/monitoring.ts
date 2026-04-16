import { buildApiUrl } from "./http";

let monitoringBooted = false;

const postClientError = (payload: Record<string, unknown>) => {
  const body = JSON.stringify(payload);

  fetch(buildApiUrl("/api/monitoring/frontend-error"), {
    method: "POST",
    credentials: "include",
    keepalive: true,
    headers: {
      "Content-Type": "application/json"
    },
    body
  }).catch(() => {
    // Monitoring should never block the product flow.
  });
};

export const initFrontendMonitoring = () => {
  if (monitoringBooted || typeof window === "undefined") return;
  monitoringBooted = true;

  window.addEventListener("error", (event) => {
    postClientError({
      message: event.message || "Unknown frontend error",
      stack: event.error?.stack || null,
      route: window.location.pathname,
      source: event.filename || null,
      userAgent: window.navigator.userAgent,
      extra: {
        lineno: event.lineno,
        colno: event.colno
      }
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    postClientError({
      message: reason?.message || "Unhandled promise rejection",
      stack: reason?.stack || null,
      route: window.location.pathname,
      source: "unhandledrejection",
      userAgent: window.navigator.userAgent,
      extra: typeof reason === "object" ? { reason } : { reason: String(reason) }
    });
  });
};
