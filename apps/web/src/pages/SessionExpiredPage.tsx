import { useNavigate } from "react-router-dom";
import { BrandHeader } from "../components/BrandHeader";

export const SessionExpiredPage = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="bg-zinc-950/80 border border-white/10 rounded-[32px] p-12 shadow-card">
          <h2 className="text-4xl font-display tracking-[0.25em] text-oat-red">Session Ended</h2>
          <p className="text-zinc-400 mt-4 text-sm leading-7">
            Your 50-second booking window has expired. Re-enter the access lane with your
            registration number to join the queue again.
          </p>
          <button
            type="button"
            className="mt-8 px-6 py-3 bg-oat-red text-white uppercase tracking-[0.4em] text-xs rounded-full glow-border"
            onClick={() => navigate("/")}
          >
            Restart Access
          </button>
        </div>
      </div>
    </div>
  );
};
