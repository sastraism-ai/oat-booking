import { BrandLogo } from "./BrandLogo";

export const BrandSplash = ({
  title = "Preparing your booking lane",
  subtitle = "Syncing sessions, release state, and event inventory."
}: {
  title?: string;
  subtitle?: string;
}) => (
  <div className="min-h-screen bg-oat-black text-white grid place-items-center px-6">
    <div className="relative w-full max-w-xl overflow-hidden rounded-[36px] border border-white/10 bg-zinc-950/90 px-8 py-12 text-center shadow-card">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.18),transparent_32%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.06),transparent_28%)]" />
      <div className="pointer-events-none absolute inset-0 oat-grid opacity-15" />
      <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
        <div className="brand-splash-ring absolute inset-0 rounded-full border border-oat-red/30" />
        <div className="brand-splash-ring brand-splash-ring-delay absolute inset-3 rounded-full border border-white/10" />
        <div className="brand-splash-logo relative rounded-[30px] border border-white/10 bg-black/60 p-3 shadow-[0_24px_90px_rgba(0,0,0,0.55)]">
          <img src="/oat-logo.png" alt="OAT Booking logo" className="h-24 w-24 object-contain" />
        </div>
      </div>

      <div className="relative mt-8 flex justify-center">
        <BrandLogo disableLink className="justify-center" />
      </div>

      <h2 className="relative mt-8 text-3xl font-display tracking-[0.2em] text-white">{title}</h2>
      <p className="relative mx-auto mt-4 max-w-md text-sm leading-7 text-zinc-400">{subtitle}</p>

      <div className="relative mx-auto mt-8 h-2 w-full max-w-sm overflow-hidden rounded-full bg-white/10">
        <div className="brand-shimmer absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-oat-red to-transparent" />
      </div>
    </div>
  </div>
);
