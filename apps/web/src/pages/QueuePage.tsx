import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { EventSummary } from "@oat/shared";
import { apiRequest } from "../lib/http";
import { ApiError } from "../lib/http";
import { BrandHeader } from "../components/BrandHeader";
import { InstructionsTicker } from "../components/InstructionsTicker";
import { authStore } from "../store/auth";
import { BrandSplash } from "../components/BrandSplash";

const formatReleaseCountdown = (value?: string) => {
  if (!value) return null;

  const diff = new Date(value).getTime() - Date.now();
  if (diff <= 0) return null;

  const totalMinutes = Math.ceil(diff / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const QueuePage = () => {
  const [params] = useSearchParams();
  const eventId = params.get("eventId") || "";
  const navigate = useNavigate();
  const user = authStore((s) => s.user);
  const hydrated = authStore((s) => s.hydrated);
  const clear = authStore((s) => s.clear);
  const joinAttemptedRef = useRef(false);
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const [joinState, setJoinState] = useState<"idle" | "joining" | "ready" | "blocked">("idle");

  const { data: publicEventsData } = useQuery({
    queryKey: ["public-events"],
    queryFn: () => apiRequest<{ events: EventSummary[] }>("/api/events/public"),
    enabled: Boolean(eventId)
  });

  const publicEvent = publicEventsData?.events?.find((event) => event.id === eventId) ?? null;

  useEffect(() => {
    if (!hydrated) return;
    if (!user || user.role !== "USER") return;
    if (!eventId || joinAttemptedRef.current) return;

    joinAttemptedRef.current = true;
    setJoinState("joining");
    apiRequest("/api/queue/join", {
      method: "POST",
      body: JSON.stringify({ eventId })
    })
      .then(() => {
        setJoinState("ready");
      })
      .catch((error) => {
      if (!(error instanceof ApiError)) return;
      setJoinCode(error.code || null);

      if (error.status === 401) {
        clear();
        navigate(`/login?eventId=${eventId}`, { replace: true });
        return;
      }

      if (error.code === "BOOKING_CLOSED" || error.code === "SOLD_OUT") {
        setJoinState("blocked");
        return;
      }

      setJoinState("ready");
    });
  }, [clear, eventId, hydrated, navigate, user]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["queue-status", eventId],
    queryFn: () => apiRequest<any>(`/api/queue/status?eventId=${eventId}`),
    refetchInterval: 2000,
    enabled: Boolean(eventId && hydrated && user?.role === "USER" && joinState === "ready"),
    retry: false
  });

  useEffect(() => {
    if (data?.status === "ADMITTED") {
      navigate(`/booking?eventId=${eventId}`);
    }
  }, [data, navigate, eventId]);

  useEffect(() => {
    if (!(error instanceof ApiError)) return;
    if (error.status !== 401) return;

    clear();
    navigate(`/login?eventId=${eventId}`, { replace: true });
  }, [clear, error, eventId, navigate]);

  const eventSummary = data?.event ?? publicEvent ?? null;
  const ahead = data?.ahead ?? 0;
  const position = data?.position ?? 0;
  const progress = position ? Math.min(100, Math.max(6, Math.round((1 / position) * 100))) : 0;
  const releaseCountdown = formatReleaseCountdown(eventSummary?.bookingStartsAt);
  const releaseLabel = useMemo(() => {
    const bookingStartsAt = eventSummary?.bookingStartsAt;
    if (!bookingStartsAt) {
      return "Release details will be shared soon.";
    }

    const releaseDate = new Date(bookingStartsAt);
    const formatted = releaseDate.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    });

    if (!eventSummary?.bookingOpen) {
      return `Booking access details will be announced soon.`;
    }

    if (releaseDate.getTime() > Date.now()) {
      return `Tickets go live on ${formatted}.`;
    }

    return `Tickets went live at ${formatted}.`;
  }, [eventSummary?.bookingOpen, eventSummary?.bookingStartsAt]);

  const isReleaseLocked = joinCode === "BOOKING_CLOSED" || eventSummary?.bookingOpen === false;
  const isSoldOut = joinCode === "SOLD_OUT" || eventSummary?.availableSeats === 0;
  const isWaitingForRelease = Boolean(
    eventSummary?.bookingOpen &&
      eventSummary?.bookingStartsAt &&
      new Date(eventSummary.bookingStartsAt).getTime() > Date.now()
  );
  const queueStatusLabel = isSoldOut
    ? "SOLD_OUT"
    : isReleaseLocked
      ? "AWAITING_RELEASE"
    : isWaitingForRelease
      ? "WAITING_FOR_RELEASE"
      : data?.status || "SYNCING";
  const queueStatusCopy = isSoldOut
    ? "All available seats for this event have already been claimed. Watch the release board for the next drop."
    : isReleaseLocked
    ? "This event is published. Booking access will begin once the release window is announced."
    : isWaitingForRelease
      ? `All 100 booking slots unlock together when the release starts${releaseCountdown ? ` in ${releaseCountdown}` : ""}.`
      : "Stay on this screen. Refreshing is not required.";

  if ((isLoading || joinState === "joining") && !data && !publicEvent) {
    return <BrandSplash title="Joining the release queue" subtitle="Allocating your waiting-room session and syncing live slot availability." />;
  }

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <InstructionsTicker />
      <div className="max-w-6xl mx-auto px-4 py-8 md:px-6 md:py-12">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
          <div className="relative overflow-hidden bg-zinc-950/80 border border-white/10 rounded-[32px] p-8 shadow-card">
            <img
              src="/oat-logo.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 top-10 w-72 rotate-[14deg] opacity-[0.09] mix-blend-screen"
            />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.14),transparent_26%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.05),transparent_24%)]" />
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Virtual Waiting Room</p>
            <h2 className="relative text-4xl font-display tracking-[0.25em] mt-4 text-white">
              Release Queue
            </h2>
            <p className="relative text-zinc-400 mt-3 text-sm leading-7">
              This lane works like a premium flash-sale waiting room. When the release goes live,
              up to 100 users are admitted at the same time. Once your turn arrives, you will be
              redirected automatically into a 50-second booking window.
            </p>

            {isWaitingForRelease ? (
              <div className="relative mt-6 rounded-2xl border border-oat-red/20 bg-oat-red/10 px-5 py-4">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Release Countdown</p>
                <p className="mt-3 text-2xl font-display tracking-[0.16em] text-white">
                  {releaseCountdown ? `${releaseCountdown} to go` : "Starting soon"}
                </p>
                <p className="mt-2 text-sm text-zinc-400 leading-7">
                  This event is scheduled for{" "}
                  {eventSummary?.bookingStartsAt
                    ? new Date(eventSummary.bookingStartsAt).toLocaleString(undefined, {
                        dateStyle: "full",
                        timeStyle: "short"
                      })
                    : "--"}
                  . Until then, the live booking count will stay at `0 / 100`.
                </p>
              </div>
            ) : null}

            <div className="mt-8 grid md:grid-cols-3 gap-4">
              <QueueMetric label="People Ahead" value={ahead.toString()} accent />
              <QueueMetric label="Your Position" value={position ? String(position) : "-"} />
              <QueueMetric
                label="Live Booking Slots"
                value={`${data?.activeBookingSlots ?? 0}/${data?.maxActiveBookings ?? 100}`}
              />
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.3em] text-zinc-500 mb-3">
                <span>Queue Momentum</span>
                <span>{progress}%</span>
              </div>
              <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                <QueueProgressBar pct={progress} />
              </div>
            </div>

            <div className="mt-8 grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/5 bg-black/30 px-5 py-4">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Queue Status</p>
                <p className="text-2xl font-display tracking-[0.16em] mt-3 text-oat-red">
                  {queueStatusLabel}
                </p>
                <p className="text-sm text-zinc-400 mt-2">
                  {queueStatusCopy}
                </p>
              </div>
              <div className="rounded-2xl border border-white/5 bg-black/30 px-5 py-4">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Differentiator</p>
                <p className="text-xl font-display tracking-[0.14em] mt-3 text-white">
                  QR replay alert
                </p>
                <p className="text-sm text-zinc-400 mt-2">
                  Duplicate QR scans are detected instantly during verification.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="relative overflow-hidden bg-zinc-950/80 border border-white/10 rounded-[32px] p-6 shadow-card">
              <img
                src="/oat-logo.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute right-[-12%] top-[-6%] w-60 opacity-[0.08] mix-blend-screen"
              />
              <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Event Release</p>
              <h3 className="relative text-2xl font-display tracking-[0.2em] mt-3 text-white">
                {eventSummary?.title || "Loading..."}
              </h3>
              <p className="relative text-zinc-400 text-sm mt-3 leading-7">{eventSummary?.description}</p>
              <div className="relative mt-4 space-y-2 text-sm text-zinc-400">
                <p>{eventSummary?.date} • {eventSummary?.time}</p>
                <p>{eventSummary?.venue}</p>
                <p>{releaseLabel}</p>
              </div>
            </div>

            <div className="relative overflow-hidden bg-zinc-950/80 border border-white/10 rounded-[32px] p-6 shadow-card">
              <img
                src="/oat-logo.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute right-[-18%] bottom-[-18%] w-64 rotate-[-10deg] opacity-[0.07] mix-blend-screen"
              />
              <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Queue Assurance</p>
              <ul className="relative mt-4 text-sm text-zinc-400 space-y-3 leading-7">
                <li>Registration-number sessions stop duplicate lane abuse.</li>
                <li>Exactly 100 users can hold active booking slots at a time.</li>
                <li>The timer is enforced on the backend, not just on the page.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const QueueProgressBar = ({ pct }: { pct: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.style.width = `${pct}%`;
  }, [pct]);
  return <div ref={ref} className="h-full bg-oat-red transition-[width] duration-500" />;
};

const QueueMetric = ({
  label,
  value,
  accent
}: {
  label: string;
  value: string;
  accent?: boolean;
}) => (
  <div className="rounded-2xl border border-white/5 bg-black/30 px-5 py-4">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className={`text-3xl font-display tracking-[0.18em] mt-3 ${accent ? "text-oat-red" : "text-white"}`}>
      {value}
    </p>
  </div>
);
