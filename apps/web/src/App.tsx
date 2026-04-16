import { Navigate, Route, Routes } from "react-router-dom";
import { authStore } from "./store/auth";
import { useAuthBootstrap } from "./hooks/useAuthBootstrap";
import { useSessionKeepAlive } from "./hooks/useSessionKeepAlive";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { QueuePage } from "./pages/QueuePage";
import { BookingPage } from "./pages/BookingPage";
import { SuccessPage } from "./pages/SuccessPage";
import { SessionExpiredPage } from "./pages/SessionExpiredPage";
import { AgentLoginPage } from "./pages/AgentLoginPage";
import { AgentDashboardPage } from "./pages/AgentDashboardPage";
import { AgentBookingsPage } from "./pages/AgentBookingsPage";
import { AgentVerifyPage } from "./pages/AgentVerifyPage";
import { EventCreatePage } from "./pages/EventCreatePage";
import { EventEditPage } from "./pages/EventEditPage";
import { BrandSplash } from "./components/BrandSplash";
import { BackendOfflinePage } from "./components/BackendOfflinePage";
import { Toaster } from "./components/Toaster";

const RequireUser = ({ children }: { children: JSX.Element }) => {
  const user = authStore((s) => s.user);
  const hydrated = authStore((s) => s.hydrated);
  if (!hydrated) {
    return <BrandSplash title="Restoring your access session" subtitle="Checking registration state and booking eligibility." />;
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const RequireAgent = ({ children }: { children: JSX.Element }) => {
  const user = authStore((s) => s.user);
  const hydrated = authStore((s) => s.hydrated);
  if (!hydrated) {
    return <BrandSplash title="Opening the agent console" subtitle="Syncing release controls, event inventory, and queue state." />;
  }
  if (!user || (user.role !== "AGENT" && user.role !== "ADMIN")) return <Navigate to="/agent" replace />;
  return children;
};

export default function App() {
  useAuthBootstrap();
  useSessionKeepAlive();
  const backendUnavailable = authStore((s) => s.backendUnavailable);

  if (backendUnavailable) {
    return <BackendOfflinePage />;
  }

  return (
    <>
    <Toaster />
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify" element={<Navigate to="/login" replace />} />
      <Route path="/queue" element={<RequireUser><QueuePage /></RequireUser>} />
      <Route path="/booking" element={<RequireUser><BookingPage /></RequireUser>} />
      <Route path="/success/:id" element={<RequireUser><SuccessPage /></RequireUser>} />
      <Route path="/session-expired" element={<SessionExpiredPage />} />

      <Route path="/agent" element={<AgentLoginPage />} />
      <Route path="/agent/verify" element={<Navigate to="/agent" replace />} />
      <Route path="/agent/secret" element={<Navigate to="/agent" replace />} />
      <Route path="/agent/dashboard" element={<RequireAgent><AgentDashboardPage /></RequireAgent>} />
      <Route path="/agent/bookings" element={<RequireAgent><AgentBookingsPage /></RequireAgent>} />
      <Route path="/agent/verify-pass" element={<RequireAgent><AgentVerifyPage /></RequireAgent>} />
      <Route path="/agent/events/new" element={<RequireAgent><EventCreatePage /></RequireAgent>} />
      <Route path="/agent/events/:id/edit" element={<RequireAgent><EventEditPage /></RequireAgent>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
