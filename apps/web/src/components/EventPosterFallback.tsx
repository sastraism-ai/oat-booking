export const EventPosterFallback = ({
  title,
  venue,
  date,
  compact,
  showMeta = true
}: {
  title: string;
  venue?: string;
  date?: string;
  compact?: boolean;
  showMeta?: boolean;
}) => (
  <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.36),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.08),transparent_22%),linear-gradient(180deg,#120808_0%,#0b0b0f_52%,#09090b_100%)]">
    <div className="absolute inset-0 oat-grid opacity-20" />
    <div className="absolute inset-0 bg-[linear-gradient(130deg,transparent_0%,rgba(225,6,0,0.16)_40%,transparent_66%)]" />
    <div className="absolute -right-8 top-0 h-44 w-44 rounded-full bg-oat-red/20 blur-3xl" />
    <div className="absolute -left-8 bottom-6 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
    <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/55 to-transparent" />
    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black via-black/80 to-transparent" />

    <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-1.5">
      <span className="h-2 w-2 rounded-full bg-oat-red shadow-[0_0_16px_rgba(225,6,0,0.9)]" />
      <span className="text-[10px] uppercase tracking-[0.34em] text-zinc-300">OAT Release</span>
    </div>

    <img
      src="/oat-logo.png"
      alt=""
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.22] mix-blend-screen ${
        compact ? "w-56 rotate-6" : "w-80 rotate-3"
      }`}
    />

    {showMeta ? (
      <div className="absolute left-5 right-5 bottom-5">
        <div className="rounded-[24px] border border-white/10 bg-black/45 px-4 py-4 backdrop-blur-sm">
          <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">
            {venue || "Open Air Theatre"}
          </p>
          <h3 className={`mt-2 font-display tracking-[0.16em] text-white ${compact ? "text-2xl" : "text-4xl"}`}>
            {title}
          </h3>
          <p className="mt-3 text-[11px] uppercase tracking-[0.32em] text-zinc-400">
            {date || "Premium flash release"}
          </p>
        </div>
      </div>
    ) : null}
  </div>
);
