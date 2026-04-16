import { memo } from "react";
import type { EventSummary } from "@oat/shared";
import { EventPosterFallback } from "./EventPosterFallback";
import { resolveAssetUrl } from "../lib/assets";

const formatGoLive = (value?: string | null) => {
  if (!value) return "To be announced";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });
};

const getPublicGoLiveValue = (event: EventSummary) =>
  event.bookingOpen ? formatGoLive(event.bookingStartsAt) : "To be announced";

const formatCountdown = (value: string | null, nowMs: number) => {
  if (!value) return "Soon";
  const diff = new Date(value).getTime() - nowMs;
  if (diff <= 0) return "Now";

  const totalMinutes = Math.ceil(diff / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const getGoLiveText = (event: EventSummary, nowMs: number) => {
  if (!event.bookingOpen || !event.bookingStartsAt) return "Release details will be announced soon";

  const diff = new Date(event.bookingStartsAt).getTime() - nowMs;
  if (diff <= 0) return "Tickets are live now";

  return `Tickets go live in ${formatCountdown(event.bookingStartsAt, nowMs)}`;
};

const getFooterAction = (event: EventSummary, nowMs: number) => {
  if (event.availableSeats <= 0) {
    return {
      label: "Sold Out",
      tone: "border border-white/10 bg-white/5 text-zinc-500"
    };
  }

  if (!event.bookingOpen || !event.bookingStartsAt) {
    return {
      label: "Details Soon",
      tone: "border border-white/10 bg-white/5 text-zinc-400"
    };
  }

  if (new Date(event.bookingStartsAt).getTime() > nowMs) {
    return {
      label: "Join Queue",
      tone: "border border-white/15 bg-black/50 text-zinc-200"
    };
  }

  return {
    label: "Book Now",
    tone: "bg-oat-red text-white glow-border"
  };
};

export const EventCard = memo(function EventCard({
  event,
  onSelect,
  nowMs
}: {
  event: EventSummary;
  onSelect: () => void;
  nowMs: number;
}) {
  const isLive =
    Boolean(event.bookingOpen && event.bookingStartsAt) &&
    new Date(event.bookingStartsAt as string).getTime() <= nowMs;
  const bannerUrl = resolveAssetUrl(event.bannerUrl);
  const footerAction = getFooterAction(event, nowMs);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group w-full max-w-[292px] overflow-hidden rounded-[28px] border border-white/10 bg-zinc-950/80 text-left shadow-card transition hover:-translate-y-1 hover:border-oat-red/70"
    >
      <div className="relative aspect-[0.74] overflow-hidden">
        {bannerUrl ? (
          <img
            src={bannerUrl}
            alt={event.title}
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <EventPosterFallback
            title={event.title}
            venue={event.venue}
            date={`${event.date} • ${event.time}`}
            compact
            showMeta={false}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        {bannerUrl ? (
          <img
            src="/oat-logo.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 bottom-20 w-52 rotate-6 opacity-[0.14] mix-blend-screen blur-[0.8px]"
          />
        ) : null}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 to-transparent" />

        <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
          <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-zinc-200">
            {event.date}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.3em] ${
              isLive
                ? "bg-oat-red text-white"
                : "border border-white/15 bg-black/50 text-zinc-300"
            }`}
          >
            {isLive ? "Live" : event.status}
          </span>
        </div>

        <div className="absolute left-4 right-4 bottom-4">
          <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-400">{event.venue}</p>
          <h3 className="mt-2 text-[1.8rem] font-display leading-none tracking-[0.14em] text-white">
            {event.title}
          </h3>
          <p className="mt-3 min-h-[42px] text-sm leading-6 text-zinc-300">{event.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 px-4 py-4 text-sm">
        <div className="rounded-2xl bg-black/40 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Time</p>
          <p className="mt-2 text-zinc-200">{event.time}</p>
        </div>
        <div className="rounded-2xl bg-black/40 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Seats</p>
          <p className="mt-2 text-zinc-200">{event.availableSeats}</p>
        </div>
      </div>

      <div className="border-t border-white/5 px-4 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Release Window</p>
            <p className="mt-2 text-sm text-zinc-300">{getGoLiveText(event, nowMs)}</p>
            <p className="mt-1 text-xs text-zinc-500">{getPublicGoLiveValue(event)}</p>
          </div>
          <span
            className={`mt-1 inline-flex rounded-full px-4 py-2 text-[10px] uppercase tracking-[0.32em] ${footerAction.tone}`}
          >
            {footerAction.label}
          </span>
        </div>
      </div>
    </button>
  );
});
