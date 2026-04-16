import { Link } from "react-router-dom";

export const BrandLogo = ({
  compact,
  className = "",
  disableLink
}: {
  compact?: boolean;
  className?: string;
  disableLink?: boolean;
}) => {
  const content = (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className={`relative overflow-hidden rounded-[20px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(225,6,0,0.18),rgba(255,255,255,0.05)_34%,rgba(8,8,10,0.96)_75%)] shadow-[0_20px_60px_rgba(0,0,0,0.45)] ${
          compact ? "h-12 w-20 p-1.5" : "h-16 w-28 p-2"
        }`}
      >
        <div className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-oat-red/15" />
        <img
          src="/oat-logo.png"
          alt="OAT Booking logo"
          className="relative z-10 h-full w-full object-contain"
        />
      </div>
      <div className="min-w-0">
        <p className={`${compact ? "text-base md:text-lg" : "text-lg md:text-xl"} font-display tracking-[0.22em] text-white`}>
          OAT Booking
        </p>
        <p className={`${compact ? "hidden md:block" : "block"} mt-1 text-[10px] uppercase tracking-[0.38em] text-zinc-500`}>
          Open Air Theatre Tickets
        </p>
      </div>
    </div>
  );

  if (disableLink) {
    return content;
  }

  return (
    <Link to="/" className="inline-flex items-center">
      {content}
    </Link>
  );
};
