// Stagger widths for skeleton lines — defined as full class strings so Tailwind JIT includes them.
const SKELETON_LINE_WIDTHS = [
  "w-[92%]",
  "w-[81%]",
  "w-[70%]",
  "w-[59%]",
  "w-[48%]",
  "w-[37%]"
];

export const EventCardSkeleton = () => (
  <div className="overflow-hidden rounded-[28px] border border-white/10 bg-zinc-950/80 shadow-card">
    <div className="relative aspect-[0.88] overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.18),transparent_28%),linear-gradient(180deg,#101015_0%,#09090c_100%)]">
      <div className="absolute inset-0 skeleton-shimmer opacity-80" />
      <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
        <div className="h-7 w-24 rounded-full bg-white/8" />
        <div className="h-7 w-16 rounded-full bg-white/8" />
      </div>
      <div className="absolute left-4 right-4 top-16">
        <div className="rounded-2xl border border-white/8 bg-black/30 px-4 py-3">
          <div className="h-3 w-24 rounded-full bg-white/8" />
          <div className="mt-3 h-6 w-40 rounded-full bg-white/10" />
          <div className="mt-2 h-3 w-32 rounded-full bg-white/8" />
        </div>
      </div>
      <div className="absolute left-4 right-4 bottom-4">
        <div className="h-3 w-28 rounded-full bg-white/8" />
        <div className="mt-3 h-8 w-3/4 rounded-full bg-white/10" />
        <div className="mt-4 space-y-2">
          <div className="h-3 w-full rounded-full bg-white/8" />
          <div className="h-3 w-5/6 rounded-full bg-white/8" />
        </div>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-3 px-4 py-4">
      <div className="rounded-2xl bg-black/40 px-4 py-3">
        <div className="h-3 w-16 rounded-full bg-white/8" />
        <div className="mt-3 h-4 w-24 rounded-full bg-white/10" />
      </div>
      <div className="rounded-2xl bg-black/40 px-4 py-3">
        <div className="h-3 w-16 rounded-full bg-white/8" />
        <div className="mt-3 h-4 w-20 rounded-full bg-white/10" />
      </div>
    </div>

    <div className="border-t border-white/5 px-4 py-4">
      <div className="h-3 w-24 rounded-full bg-white/8" />
      <div className="mt-3 h-4 w-40 rounded-full bg-white/10" />
      <div className="mt-2 h-3 w-32 rounded-full bg-white/8" />
    </div>
  </div>
);

export const DashboardPanelSkeleton = ({
  lines = 4,
  tall
}: {
  lines?: number;
  tall?: boolean;
}) => (
  <div className={`relative overflow-hidden rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card ${tall ? "min-h-[280px]" : ""}`}>
    <div className="absolute inset-0 skeleton-shimmer opacity-70" />
    <div className="relative">
      <div className="h-3 w-28 rounded-full bg-white/8" />
      <div className="mt-4 h-7 w-48 rounded-full bg-white/10" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: lines }).map((_, index) => (
          <div
            key={index}
            className={`h-4 rounded-full bg-white/8 ${SKELETON_LINE_WIDTHS[index] ?? "w-[37%]"}`}
          />
        ))}
      </div>
    </div>
  </div>
);
