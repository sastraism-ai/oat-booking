import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../lib/http";
import { BrandHeader } from "../components/BrandHeader";
import { authStore } from "../store/auth";

// Width is set imperatively via ref so no JSX style prop is needed.
const TimerProgressBar = ({ pct, colorClass }: { pct: number; colorClass: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.style.width = `${pct}%`;
  }, [pct]);
  return <div ref={ref} className={`h-full rounded-full transition-[width] duration-1000 ${colorClass}`} />;
};

const getTimerUrgency = (remaining: number): "calm" | "warning" | "urgent" => {
  if (remaining <= 10) return "urgent";
  if (remaining <= 20) return "warning";
  return "calm";
};

export const BookingPage = () => {
  const [params] = useSearchParams();
  const eventId = params.get("eventId") || "";
  const navigate = useNavigate();
  const user = authStore((s) => s.user);
  const setUser = authStore((s) => s.setUser);

  const [form, setForm] = useState({
    attendeeName: user?.attendeeName || "",
    registrationNumber: user?.registrationNumber || "",
    branch: user?.branch || "",
    department: user?.department || "",
    year: user?.year || ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: sessionData } = useQuery({
    queryKey: ["booking-session", eventId],
    queryFn: () => apiRequest<{ active: boolean }>(`/api/booking/session?eventId=${eventId}`),
    enabled: Boolean(eventId)
  });

  const { data: timerData } = useQuery({
    queryKey: ["booking-timer", eventId],
    queryFn: () =>
      apiRequest<{ active: boolean; timer: { remainingSeconds: number } }>(
        `/api/booking/timer?eventId=${eventId}`
      ),
    refetchInterval: 1000,
    enabled: Boolean(eventId)
  });

  useEffect(() => {
    if (sessionData && !sessionData.active) {
      navigate("/session-expired");
    }
  }, [sessionData, navigate]);

  useEffect(() => {
    if (timerData?.timer?.remainingSeconds === 0) {
      apiRequest("/api/auth/logout", { method: "POST" }).finally(() => {
        setUser(null);
        navigate("/session-expired");
      });
    }
  }, [timerData, navigate, setUser]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.registrationNumber.trim().length !== 9) {
      setError("Registration number must be exactly 9 digits");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await apiRequest<{ bookingId: string; qrDataUrl: string }>("/api/booking/submit", {
        method: "POST",
        body: JSON.stringify({ eventId, ...form })
      });
      navigate(`/success/${result.bookingId}`, {
        state: { celebrate: true, qrDataUrl: result.qrDataUrl }
      });
    } catch (err: any) {
      setError(err.message || "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  const remaining = timerData?.timer?.remainingSeconds ?? 50;
  const urgency = getTimerUrgency(remaining);
  const progressPct = Math.round(((50 - remaining) / 50) * 100);

  const timerCardClass =
    urgency === "urgent"
      ? "countdown-banner border-oat-red/50 bg-zinc-950/80"
      : urgency === "warning"
        ? "border-amber-500/25 bg-zinc-950/80"
        : "border-white/10 bg-zinc-950/80";

  const timerValueClass =
    urgency === "urgent"
      ? "text-oat-red"
      : urgency === "warning"
        ? "text-amber-400"
        : "text-white";

  const progressBarClass =
    urgency === "urgent"
      ? "bg-oat-red"
      : urgency === "warning"
        ? "bg-amber-400"
        : "bg-white/30";

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <div className="max-w-6xl mx-auto px-4 py-8 md:px-6 md:py-12">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.7fr] lg:gap-10">
          <div className="order-2 rounded-[32px] border border-white/10 bg-zinc-950/80 p-6 shadow-card lg:order-1 lg:p-8">
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Booking Window</p>
            <h2 className="text-4xl font-display tracking-[0.25em] mt-4 text-white">
              Confirm Your Pass
            </h2>
            <form className="mt-8 grid gap-4" onSubmit={onSubmit}>
              {[
                ["attendeeName", "Full Name"],
                ["registrationNumber", "Registration Number"],
                ["branch", "Branch"],
                ["department", "Department"],
                ["year", "Year"]
              ].map(([key, label]) => (
                <div
                  key={key}
                  className="w-full bg-black/50 border border-white/10 rounded-2xl px-4 py-4"
                >
                  <label className="block text-[10px] uppercase tracking-[0.35em] text-zinc-500 mb-2">
                    {label}
                  </label>
                  <input
                    type="text"
                    inputMode={key === "registrationNumber" ? "numeric" : undefined}
                    maxLength={key === "registrationNumber" ? 9 : undefined}
                    className="w-full bg-transparent outline-none text-white uppercase tracking-[0.08em]"
                    placeholder={label}
                    value={(form as any)[key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [key]:
                          key === "registrationNumber"
                            ? e.target.value.replace(/\D/g, "").slice(0, 9)
                            : e.target.value
                      })
                    }
                    required
                  />
                </div>
              ))}
              <p className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">
                Registration number must be exactly 9 digits.
              </p>
              {error && <p className="text-xs text-oat-red uppercase tracking-[0.3em]">{error}</p>}
              <button
                type="submit"
                className="w-full py-3 bg-oat-red text-white uppercase tracking-[0.4em] text-xs rounded-full glow-border disabled:opacity-60"
                disabled={submitting}
              >
                {submitting ? "Confirming pass..." : "Confirm Booking"}
              </button>
            </form>
          </div>

          <div className="order-1 space-y-6 lg:order-2">
            <div className={`rounded-[32px] border p-6 shadow-card transition-all ${timerCardClass}`}>
              {/* Progress bar */}
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                <TimerProgressBar pct={progressPct} colorClass={progressBarClass} />
              </div>

              <p className="mt-4 text-xs uppercase tracking-[0.35em] text-zinc-500">Time Remaining</p>
              <div className={`mt-3 text-6xl font-display tracking-[0.2em] transition-colors ${timerValueClass}`}>
                {remaining}s
              </div>

              {urgency === "urgent" && (
                <p className="mt-3 text-xs uppercase tracking-[0.3em] text-oat-red">
                  Complete the form now — session expires soon.
                </p>
              )}
              {urgency === "warning" && (
                <p className="mt-3 text-xs uppercase tracking-[0.3em] text-amber-400">
                  Less than 20 seconds remaining.
                </p>
              )}
              {urgency === "calm" && (
                <p className="mt-3 text-sm text-zinc-400 leading-7">
                  The countdown is enforced by the backend. At zero, the session is invalidated and
                  you are logged out automatically.
                </p>
              )}
            </div>

            <div className="bg-zinc-950/80 border border-white/10 rounded-[32px] p-6 shadow-card">
              <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Booking Rules</p>
              <ul className="mt-4 text-zinc-400 text-sm space-y-3 leading-7">
                <li>One registration number can generate only one ticket.</li>
                <li>Your QR pass includes replay protection for check-in validation.</li>
                <li>Double submit attempts are blocked instantly.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
