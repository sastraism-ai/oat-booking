import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/http";
import { BrandHeader } from "../components/BrandHeader";
import { BrandLogo } from "../components/BrandLogo";
import { AuthUser, authStore } from "../store/auth";

export const AgentLoginPage = () => {
  const [username, setUsername] = useState("operations");
  const [secretCode, setSecretCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const setUser = authStore((s) => s.setUser);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ user: AuthUser }>("/api/agent/login", {
        method: "POST",
        body: JSON.stringify({ username, secretCode })
      });
      setUser(data.user);
      navigate("/agent/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to sign in");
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
          <p className="text-xs uppercase tracking-[0.5em] text-zinc-500">Agent Console</p>
          <h2 className="text-3xl font-display tracking-[0.25em] mt-4 text-white">
            Secure Operations Access
          </h2>
          <p className="text-zinc-400 mt-3 text-sm leading-7">
            Manage events, ticket capacity, release timing, and QR verification from a protected
            control lane.
          </p>
          <form className="mt-8 space-y-4" onSubmit={onSubmit} noValidate>
            <div className="bg-black/50 border border-white/10 rounded-2xl px-4 py-4 text-white">
              <label htmlFor="agent-username" className="block text-[10px] uppercase tracking-[0.35em] text-zinc-500 mb-2">
                Operator Name
              </label>
              <input
                id="agent-username"
                type="text"
                autoComplete="username"
                className="w-full bg-transparent outline-none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="bg-black/50 border border-white/10 rounded-2xl px-4 py-4 text-white">
              <label htmlFor="agent-secret" className="block text-[10px] uppercase tracking-[0.35em] text-zinc-500 mb-2">
                Access Key
              </label>
              <input
                id="agent-secret"
                type="password"
                autoComplete="current-password"
                className="w-full bg-transparent outline-none tracking-[0.2em]"
                value={secretCode}
                onChange={(e) => setSecretCode(e.target.value)}
                required
              />
            </div>

            {error && <p className="text-xs text-oat-red uppercase tracking-[0.3em]">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 bg-oat-red text-white uppercase tracking-[0.4em] text-xs rounded-full glow-border"
              disabled={loading}
            >
              {loading ? "Opening console..." : "Enter Console"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
