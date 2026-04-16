import { useCallback, useEffect, memo, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { EventSummary } from "@oat/shared";
import { apiRequest } from "../lib/http";
import { BrandHeader } from "../components/BrandHeader";
import { EventCard } from "../components/EventCard";
import { EventPosterFallback } from "../components/EventPosterFallback";
import { EventCardSkeleton } from "../components/LoadingSkeletons";
import { resolveAssetUrl } from "../lib/assets";

const formatGoLive = (value?: string | null) => {
  if (!value) return "To be announced";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });
};

const getGoLiveValue = (bookingOpen: boolean, value?: string | null) =>
  bookingOpen ? formatGoLive(value) : "To be announced";

const getGoLiveText = (value: string | null, bookingOpen: boolean, nowMs: number) => {
  if (!bookingOpen || !value) return "Release details will be announced soon.";

  const diff = new Date(value).getTime() - nowMs;
  if (diff <= 0) return "Tickets are live now.";

  const totalMinutes = Math.ceil(diff / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) return `Tickets go live in ${hours}h ${minutes}m.`;
  return `Tickets go live in ${minutes}m.`;
};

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

const getBookingCta = (event: EventSummary, nowMs: number) => {
  if (event.availableSeats <= 0) {
    return {
      label: "Sold Out",
      disabled: true,
      tone: "border border-white/10 bg-white/5 text-zinc-500"
    };
  }

  if (!event.bookingOpen || !event.bookingStartsAt) {
    return {
      label: "Release Details Soon",
      disabled: true,
      tone: "border border-white/10 bg-white/5 text-zinc-400"
    };
  }

  if (new Date(event.bookingStartsAt).getTime() > nowMs) {
    return {
      label: "Join Waiting Room",
      disabled: false,
      tone: "bg-oat-red text-white glow-border"
    };
  }

  return {
    label: "Book Tickets",
    disabled: false,
    tone: "bg-oat-red text-white glow-border"
  };
};

const getReleasePriority = (event: EventSummary, nowMs: number) => {
  if (event.availableSeats <= 0) return 4;
  if (event.bookingOpen && event.bookingStartsAt) {
    return new Date(event.bookingStartsAt).getTime() <= nowMs ? 1 : 2;
  }
  if (event.bookingOpen) return 3;
  return 5;
};

const sortEvents = (events: EventSummary[], nowMs: number) =>
  [...events].sort((a, b) => {
    const priorityDelta = getReleasePriority(a, nowMs) - getReleasePriority(b, nowMs);
    if (priorityDelta !== 0) return priorityDelta;

    const aStarts = a.bookingStartsAt ? new Date(a.bookingStartsAt).getTime() : Number.MAX_SAFE_INTEGER;
    const bStarts = b.bookingStartsAt ? new Date(b.bookingStartsAt).getTime() : Number.MAX_SAFE_INTEGER;
    if (aStarts !== bStarts) return aStarts - bStarts;

    return a.title.localeCompare(b.title);
  });

const buildCarouselItems = (events: EventSummary[]) => {
  if (!events.length) return [];
  const copies = Math.max(3, Math.ceil(12 / events.length));
  return Array.from({ length: copies }, () => events).flat();
};

const getCarouselBadge = (event: EventSummary, nowMs: number) => {
  if (event.availableSeats <= 0) {
    return { label: "Sold Out", tone: "border border-white/15 bg-black/60 text-zinc-200" };
  }

  if (!event.bookingOpen || !event.bookingStartsAt) {
    return { label: "Soon", tone: "border border-white/15 bg-black/60 text-zinc-200" };
  }

  if (new Date(event.bookingStartsAt).getTime() > nowMs) {
    return { label: formatCountdown(event.bookingStartsAt, nowMs), tone: "bg-oat-red text-white" };
  }

  return { label: "Live", tone: "bg-oat-red text-white" };
};

export const HomePage = () => {
  const navigate = useNavigate();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const { data, isLoading } = useQuery({
    queryKey: ["public-events"],
    queryFn: () => apiRequest<{ events: EventSummary[] }>("/api/events/public"),
    staleTime: 30_000
  });

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const orderedEvents = useMemo(() => sortEvents(data?.events ?? [], nowMs), [data?.events, nowMs]);
  const selectedEvent = useMemo(
    () => data?.events?.find((event) => event.id === selectedEventId) ?? null,
    [data?.events, selectedEventId]
  );

  const liveCount = orderedEvents.filter(
    (event) => event.bookingOpen && event.bookingStartsAt && new Date(event.bookingStartsAt).getTime() <= nowMs
  ).length;
  const publishedCount = orderedEvents.length;

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />

      <section className="mx-auto max-w-7xl px-4 pb-16 pt-8 md:px-6 md:pt-10">
        <div className="relative overflow-hidden rounded-[38px] border border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.14),transparent_22%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.04),transparent_28%),linear-gradient(180deg,#111115_0%,#09090c_100%)] px-5 py-6 shadow-[0_24px_90px_rgba(0,0,0,0.55)] md:px-8 md:py-8 xl:px-10 xl:py-10">
          <div className="pointer-events-none absolute inset-0 oat-grid opacity-15" />
          <div className="pointer-events-none absolute -right-16 top-0 h-64 w-64 rounded-full bg-oat-red/15 blur-3xl" />

          <div className="relative">
            <div className="max-w-4xl">
              <div className="flex items-center justify-center gap-3 text-center sm:justify-start sm:text-left">
                <img src="/oat-logo.png" alt="Saradhi AI" className="h-9 w-9 rounded-full border border-white/10 bg-black/40 p-1.5" />
                <p className="text-[11px] uppercase tracking-[0.34em] text-zinc-500">
                  Powered by Saradhi AI (TARA)
                </p>
              </div>
              <h1 className="mt-4 text-4xl font-display tracking-[0.12em] leading-[0.95] text-white md:text-6xl">
                Welcome to OAT Ticket Booking.
              </h1>
              <p className="mt-5 max-w-3xl text-sm leading-8 text-zinc-300 md:text-base">
                Built for high-demand campus events with a live release carousel, controlled queue admission, a strict 50-second booking window, and official QR credentials designed for smooth venue entry.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <HeroMetric label="Live Releases" value={String(liveCount)} detail="admitting now" accent />
              <HeroMetric label="Published Events" value={String(publishedCount)} detail="on board" />
              <HeroMetric label="Seating Capacity" value="3000+" detail="open air theatre" />
            </div>

            <div className="mt-8 rounded-[30px] border border-white/10 bg-black/35 p-4 shadow-card backdrop-blur-sm md:p-5">
              <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-2xl font-display tracking-[0.16em] text-white">Event Cards</h2>
                </div>
                <p className="max-w-md text-xs leading-6 text-zinc-500 md:text-right">
                  Select any moving card to open the event details and continue when booking access is available.
                </p>
              </div>

              {isLoading ? (
                <div className="h-[270px] animate-pulse rounded-[26px] border border-white/10 bg-black/30" />
              ) : orderedEvents.length ? (
                <HeroReleaseLane events={orderedEvents} nowMs={nowMs} onSelect={setSelectedEventId} />
              ) : (
                <div className="rounded-[26px] border border-white/10 bg-black/30 px-6 py-16 text-center text-sm leading-7 text-zinc-500">
                  Published releases will begin scrolling here once events are announced.
                </div>
              )}
            </div>

          </div>
        </div>

        <div id="release-board" className="mb-6 mt-12">
          <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Release Board</p>
          <h2 className="mt-3 text-3xl font-display tracking-[0.16em] text-white">All Published Events</h2>
        </div>

        <div className="grid justify-items-center gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }).map((_, index) => <EventCardSkeleton key={index} />)
            : orderedEvents.map((event) => (
                <MemoEventCard
                  key={event.id}
                  event={event}
                  setSelectedEventId={setSelectedEventId}
                  nowMs={nowMs}
                />
              ))}

          {!isLoading && !orderedEvents.length && (
            <div className="sm:col-span-2 xl:col-span-3 rounded-[28px] border border-white/10 bg-zinc-950/70 p-10 text-center text-zinc-400 shadow-card">
              No events are visible right now. Published releases will appear here as soon as they are announced.
            </div>
          )}
        </div>
      </section>

      <EventPreviewModal
        event={selectedEvent}
        onClose={() => setSelectedEventId(null)}
        onBook={() => {
          if (!selectedEvent) return;
          navigate(`/login?eventId=${selectedEvent.id}`);
        }}
        nowMs={nowMs}
      />
    </div>
  );
};

const HeroReleaseLane = ({
  events,
  nowMs,
  onSelect
}: {
  events: EventSummary[];
  nowMs: number;
  onSelect: (id: string) => void;
}) => {
  const items = useMemo(() => buildCarouselItems(events), [events]);

  return (
    <div className="carousel-wrap relative overflow-hidden rounded-[24px] border border-white/10 bg-black/25 px-3 py-3">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-black/90 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-black/90 to-transparent" />

      <div className="carousel-track flex gap-3">
        {items.map((event, index) => (
          <HeroReleaseCard
            key={`${event.id}-${index}`}
            event={event}
            nowMs={nowMs}
            onSelect={() => onSelect(event.id)}
          />
        ))}
      </div>
    </div>
  );
};

const HeroReleaseCard = ({
  event,
  nowMs,
  onSelect
}: {
  event: EventSummary;
  nowMs: number;
  onSelect: () => void;
}) => {
  const bannerUrl = resolveAssetUrl(event.bannerUrl);
  const badge = getCarouselBadge(event, nowMs);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group relative flex-none overflow-hidden rounded-[22px] border border-white/10 bg-zinc-950 text-left shadow-[0_18px_50px_rgba(0,0,0,0.35)] transition hover:-translate-y-1 hover:border-oat-red/60"
      style={{ width: "248px" }}
    >
      <div className="relative aspect-[0.8] overflow-hidden">
        {bannerUrl ? (
          <img src={bannerUrl} alt={event.title} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <EventPosterFallback
            title={event.title}
            venue={event.venue}
            date={`${event.date} • ${event.time}`}
            compact
            showMeta={false}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />

        <div className="absolute left-3 right-3 top-3 flex items-start justify-between gap-2">
          <span className="inline-flex h-8 w-[118px] items-center justify-center rounded-full border border-white/15 bg-black/55 px-3 text-[9px] uppercase tracking-[0.26em] text-zinc-200 backdrop-blur-sm">
            <span className="truncate">{event.venue}</span>
          </span>
          <span className={`inline-flex h-8 min-w-[68px] items-center justify-center rounded-full px-2.5 text-[9px] uppercase tracking-[0.28em] ${badge.tone}`}>
            {badge.label}
          </span>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/75 px-4 py-4">
        <h3 className="line-clamp-2 min-h-[48px] text-[1.02rem] font-display leading-6 tracking-[0.12em] text-white">
          {event.title}
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          <CardMetaPill label="Date" value={event.date} />
          <CardMetaPill label="Time" value={event.time} />
        </div>
        <p className="mt-3 line-clamp-2 min-h-[40px] text-xs leading-5 text-zinc-300">
          {getGoLiveText(event.bookingStartsAt, event.bookingOpen, nowMs)}
        </p>
      </div>
    </button>
  );
};

const EventPreviewModal = ({
  event,
  onClose,
  onBook,
  nowMs
}: {
  event: EventSummary | null;
  onClose: () => void;
  onBook: () => void;
  nowMs: number;
}) => {
  if (!event) return null;

  const isLive =
    Boolean(event.bookingOpen && event.bookingStartsAt) &&
    new Date(event.bookingStartsAt as string).getTime() <= nowMs;
  const bannerUrl = resolveAssetUrl(event.bannerUrl);
  const bookingCta = getBookingCta(event, nowMs);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 px-4 py-6 backdrop-blur-sm">
      <div className="grid min-h-full place-items-center">
        <div className="w-full max-w-4xl overflow-hidden rounded-[32px] border border-white/10 bg-zinc-950 shadow-card">
          <div className="relative min-h-[260px] border-b border-white/10">
            {bannerUrl ? (
              <img src={bannerUrl} alt={event.title} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <EventPosterFallback title={event.title} venue={event.venue} date={`${event.date} • ${event.time}`} showMeta={false} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/50 px-3 py-2 text-xs uppercase tracking-[0.3em] text-zinc-200"
            >
              Close
            </button>

            <div className="absolute bottom-6 left-6 right-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-oat-red shadow-[0_0_16px_rgba(225,6,0,0.8)]" />
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-300">{event.venue}</p>
              </div>
              <h2 className="mt-3 text-4xl font-display tracking-[0.16em] text-white">{event.title}</h2>
              <p className="mt-4 max-w-2xl text-zinc-300 leading-7">{event.description}</p>
            </div>
          </div>

          <div className="grid gap-6 p-6 md:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <InfoTile label="Event Date" value={event.date} />
                <InfoTile label="Time" value={event.time} />
                <InfoTile label="Release Window" value={getGoLiveValue(event.bookingOpen, event.bookingStartsAt)} />
                <InfoTile label="Available Seats" value={`${event.availableSeats} / ${event.totalSeats}`} />
              </div>

              <div className="rounded-[28px] border border-white/10 bg-black/30 p-5">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Event Brief</p>
                <p className="mt-4 text-sm leading-8 text-zinc-300">{event.description}</p>
              </div>

              <div className="rounded-[28px] border border-white/10 bg-black/30 p-5">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Release Flow</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <FlowStep number="01" title="Enter Queue" detail="Join with your registration number and hold your place." />
                  <FlowStep number="02" title="Get Admitted" detail="Automatic redirect happens when your booking slot opens." />
                  <FlowStep number="03" title="Confirm Pass" detail="Finish the form and receive an official QR credential." />
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <div className="rounded-[28px] border border-white/10 bg-black/40 p-5">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Status</p>
                <p className={`mt-3 text-2xl font-display tracking-[0.16em] ${isLive ? "text-oat-red" : "text-white"}`}>
                  {isLive ? "BOOKING LIVE" : event.bookingOpen ? "BOOKING OPENS SOON" : "RELEASE DETAILS SOON"}
                </p>
                <p className="mt-4 text-sm leading-8 text-zinc-400">
                  {getGoLiveText(event.bookingStartsAt, event.bookingOpen, nowMs)} Queue admission is controlled. You’ll be redirected automatically when your turn arrives, then get 50 seconds to finish the booking.
                </p>

                <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Keep Ready</p>
                  <p className="mt-3 text-sm leading-7 text-zinc-300">
                    Name, registration number, branch, department, and year. Once admitted, your booking timer starts immediately.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onBook}
                  disabled={bookingCta.disabled}
                  className={`mt-6 w-full rounded-full px-5 py-3 text-xs uppercase tracking-[0.35em] transition ${bookingCta.tone} ${bookingCta.disabled ? "cursor-not-allowed" : ""}`}
                >
                  {bookingCta.label}
                </button>
              </div>

              <div className="rounded-[28px] border border-white/10 bg-black/40 p-5">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Credential Promise</p>
                <p className="mt-4 text-sm leading-8 text-zinc-300">
                  Every confirmed booking receives a unique, replay-protected QR pass designed for fast entry validation at the venue.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const MemoEventCard = memo(function MemoEventCard({
  event,
  setSelectedEventId,
  nowMs
}: {
  event: EventSummary;
  setSelectedEventId: (id: string) => void;
  nowMs: number;
}) {
  const onSelect = useCallback(() => setSelectedEventId(event.id), [event.id, setSelectedEventId]);
  return <EventCard event={event} onSelect={onSelect} nowMs={nowMs} />;
});

const InfoTile = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-black/40 px-4 py-4">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className="mt-2 text-zinc-200">{value}</p>
  </div>
);

const HeroMetric = ({
  label,
  value,
  detail,
  accent
}: {
  label: string;
  value: string;
  detail: string;
  accent?: boolean;
}) => (
  <div className="rounded-[24px] border border-white/10 bg-black/30 px-4 py-4">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className={`mt-3 text-3xl font-display tracking-[0.16em] ${accent ? "text-oat-red" : "text-white"}`}>{value}</p>
    <p className="mt-2 text-xs uppercase tracking-[0.28em] text-zinc-500">{detail}</p>
  </div>
);

const CardMetaPill = ({ label, value }: { label: string; value: string }) => (
  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5">
    <span className="text-[8px] uppercase tracking-[0.28em] text-zinc-500">{label}</span>
    <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-200">{value}</span>
  </div>
);

const FlowStep = ({
  number,
  title,
  detail
}: {
  number: string;
  title: string;
  detail: string;
}) => (
  <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-4">
    <p className="text-[10px] uppercase tracking-[0.35em] text-oat-red">{number}</p>
    <p className="mt-3 text-lg font-display tracking-[0.14em] text-white">{title}</p>
    <p className="mt-2 text-sm leading-7 text-zinc-400">{detail}</p>
  </div>
);
