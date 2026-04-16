import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiRequest } from "../lib/http";
import { BrandHeader } from "../components/BrandHeader";
import { BrandLogo } from "../components/BrandLogo";
import { AuthUser, authStore } from "../store/auth";

export const LoginPage = () => {
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const setUser = authStore((s) => s.setUser);
  const [params] = useSearchParams();
  const eventId = params.get("eventId") || "";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registrationNumber.trim()) {
      setError("Enter your college registration number");
      return;
    }
    if (registrationNumber.trim().length !== 9) {
      setError("Registration number must be exactly 9 digits");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{
        status: "SESSION_CREATED" | "BOOKING_RECOVERED";
        user: AuthUser;
        booking: { id: string; eventId: string; eventTitle: string } | null;
      }>("/api/auth/session", {
        method: "POST",
        body: JSON.stringify({ registrationNumber })
      });
      const confirmation = await apiRequest<{ user: AuthUser | null }>("/api/auth/me");
      const confirmedUser = confirmation.user ?? data.user;
      if (!confirmedUser) {
        throw new Error("We could not confirm your access session. Please try once more.");
      }
      setUser(confirmedUser);

      if (data.booking?.id) {
        navigate(`/success/${data.booking.id}`);
        return;
      }

      if (!eventId) {
        setError("Select an event from the release board before entering the queue.");
        return;
      }

      navigate(`/queue?eventId=${eventId}`);
    } catch (err: any) {
      setError(err.message || "Unable to create access session");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <div className="max-w-xl mx-auto px-6 py-16">
        <div className="bg-zinc-950/80 border border-white/10 rounded-[32px] p-10 shadow-card">
          <BrandLogo disableLink className="mb-8" />
          <p className="text-xs uppercase tracking-[0.5em] text-zinc-500">User Access</p>
          <h2 className="text-3xl font-display tracking-[0.25em] mt-4 text-white">
            Registration Lane
          </h2>
          <p className="text-zinc-400 mt-3 text-sm leading-7">
            Enter your college registration number to open a booking session. One registration
            number can secure only one pass.
          </p>

          <form className="mt-8 space-y-4" onSubmit={onSubmit} noValidate>
            <div className="bg-black/50 border border-white/10 rounded-2xl px-4 py-4 text-white">
              <label htmlFor="reg-number" className="block text-[10px] uppercase tracking-[0.35em] text-zinc-500 mb-2">
                Registration Number
              </label>
              <input
                id="reg-number"
                type="text"
                inputMode="numeric"
                maxLength={9}
                className="w-full bg-transparent outline-none tracking-[0.15em]"
                placeholder="126179037"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value.replace(/\D/g, "").slice(0, 9))}
                autoComplete="off"
                required
              />
            </div>

            <div className="rounded-2xl border border-white/5 bg-black/30 px-4 py-3 text-sm text-zinc-400">
              We will place you in the waiting room first. Admission begins only after the admin
              opens the lane, and once admitted you will get exactly 50 seconds to finish the
              booking form.
            </div>

            <p className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">
              Registration number must be exactly 9 digits.
            </p>
            {error && <p className="text-xs text-oat-red uppercase tracking-[0.3em]">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 bg-oat-red text-white uppercase tracking-[0.4em] text-xs rounded-full glow-border"
              disabled={loading}
            >
              {loading ? "Opening access..." : "Continue to Queue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
