import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { EventSummary } from "@oat/shared";
import { apiRequest } from "../lib/http";
import { toastStore } from "../store/toast";
import { BrandHeader } from "../components/BrandHeader";
import { DashboardPanelSkeleton } from "../components/LoadingSkeletons";
import { AgentConsoleActions } from "../components/AgentConsoleActions";

const toDateTimeLocal = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const getReleaseState = (event?: EventSummary | null) => {
  if (!event) {
    return {
      label: "Select an event",
      detail: "Choose an event to control when the ticket lane opens."
    };
  }

  if (event.availableSeats <= 0) {
    return {
      label: "Sold Out",
      detail: "There are no remaining seats left to release."
    };
  }

  if (!event.bookingOpen) {
    return {
      label: "Closed",
      detail: "The event is published, but the release window has not been announced yet."
    };
  }

  if (!event.bookingStartsAt) {
    return {
      label: "Awaiting Schedule",
      detail: "Choose Open Tickets Now or Schedule Later when you are ready to release booking access."
    };
  }

  const releaseAt = new Date(event.bookingStartsAt).getTime();
  if (releaseAt > Date.now()) {
    return {
      label: "Scheduled",
      detail: `Users can join the waiting room now. Admission will start automatically at ${new Date(
        event.bookingStartsAt
      ).toLocaleString()}.`
    };
  }

  return {
    label: "Live",
    detail: "The ticket lane is open right now for up to 100 concurrent users."
  };
};

type ConfirmIntent = {
  title: string;
  description: string;
  mode: "open" | "close" | "schedule";
};

export const AgentDashboardPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [releaseAction, setReleaseAction] = useState<"open" | "close" | "schedule" | null>(null);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [scheduleAt, setScheduleAt] = useState("");
  const [confirmIntent, setConfirmIntent] = useState<ConfirmIntent | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["agent-events"],
    queryFn: () => apiRequest<{ events: EventSummary[] }>("/api/agent/events"),
    retry: false
  });

  useEffect(() => {
    if (!data?.events?.length) return;
    const exists = data.events.some((event) => event.id === selectedEventId);
    if (!selectedEventId || !exists) {
      setSelectedEventId(data.events[0].id);
    }
  }, [data, selectedEventId]);

  const selectedEvent = useMemo(
    () => data?.events?.find((event) => event.id === selectedEventId) ?? null,
    [data?.events, selectedEventId]
  );

  useEffect(() => {
    if (!selectedEvent) return;
    setScheduleAt(selectedEvent.bookingOpen ? toDateTimeLocal(selectedEvent.bookingStartsAt) : "");
    setReleaseError(null);
  }, [selectedEvent]);

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ["agent-analytics", selectedEvent?.id],
    queryFn: () => apiRequest<any>(`/api/agent/analytics?eventId=${selectedEvent?.id}`),
    enabled: Boolean(selectedEvent?.id),
    retry: false
  });

  const maxBookings = useMemo(() => {
    if (!analytics?.bookingsByHour?.length) return 1;
    return Math.max(...analytics.bookingsByHour.map((row: any) => row.count), 1);
  }, [analytics]);

  const releaseState = useMemo(() => getReleaseState(selectedEvent), [selectedEvent]);
  const releaseIsLive = Boolean(
    selectedEvent?.bookingOpen &&
      selectedEvent?.bookingStartsAt &&
      new Date(selectedEvent.bookingStartsAt).getTime() <= Date.now()
  );
  const releaseIsScheduled = Boolean(
    selectedEvent?.bookingOpen &&
      selectedEvent?.bookingStartsAt &&
      new Date(selectedEvent.bookingStartsAt).getTime() > Date.now()
  );
  const releaseIsClosed = Boolean(!selectedEvent?.bookingOpen);

  const refreshDashboard = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["agent-events"] }),
      queryClient.invalidateQueries({ queryKey: ["public-events"] }),
      queryClient.invalidateQueries({ queryKey: ["agent-analytics", selectedEventId] })
    ]);
  };

  const updateRelease = async (
    mode: "open" | "close" | "schedule",
    payload: { bookingOpen: boolean; bookingStartsAt?: string }
  ) => {
    if (!selectedEvent) return;

    setReleaseAction(mode);
    setReleaseError(null);

    try {
      await apiRequest(`/api/agent/events/${selectedEvent.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: selectedEvent.availableSeats > 0 ? "OPEN" : "SOLD_OUT",
          ...payload
        })
      });
      await refreshDashboard();
      const successMsg =
        mode === "open" ? "Tickets are now live." :
        mode === "close" ? "Ticket lane closed." :
        "Release scheduled successfully.";
      toastStore.getState().push(successMsg, mode === "close" ? "info" : "success");
    } catch (error: any) {
      setReleaseError(error.message || "Unable to update ticket release.");
      toastStore.getState().push(error.message || "Unable to update ticket release.", "error");
    } finally {
      setReleaseAction(null);
      setConfirmIntent(null);
    }
  };

  const promptReleaseAction = (mode: "open" | "close" | "schedule") => {
    if (!selectedEvent) return;

    if (mode === "schedule") {
      if (!scheduleAt) {
        setReleaseError("Pick a future date and time for the release.");
        return;
      }

      const scheduledAt = new Date(scheduleAt);
      if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
        setReleaseError("Schedule Later needs a future date and time.");
        return;
      }

      setConfirmIntent({
        mode,
        title: "Schedule Ticket Release",
        description: `This will keep ${selectedEvent.title} visible, but only open the first 100 booking slots at ${scheduledAt.toLocaleString()}.`
      });
      return;
    }

    setConfirmIntent({
      mode,
      title: mode === "open" ? "Open Tickets Now" : "Close Tickets",
      description:
        mode === "open"
          ? `This will release ${selectedEvent.title} immediately and start admitting users into the booking window.`
          : `This will stop new booking admissions for ${selectedEvent.title} right away while keeping the event visible.`
    });
  };

  const confirmReleaseAction = async () => {
    if (!confirmIntent || !selectedEvent) return;

    if (confirmIntent.mode === "open") {
      await updateRelease("open", {
        bookingOpen: true,
        bookingStartsAt: new Date().toISOString()
      });
      return;
    }

    if (confirmIntent.mode === "close") {
      await updateRelease("close", {
        bookingOpen: false
      });
      return;
    }

    const scheduledAt = new Date(scheduleAt);
    await updateRelease("schedule", {
      bookingOpen: true,
      bookingStartsAt: scheduledAt.toISOString()
    });
  };

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <div className="max-w-7xl mx-auto px-4 pb-24 pt-8 md:px-6 md:py-12 md:pb-12">
        <div className="mb-6 flex flex-col gap-4 md:mb-8 md:gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Agent Control</p>
            <h2 className="mt-3 text-4xl font-display tracking-[0.25em] text-white">Event Operations</h2>
          </div>
          <div className="hidden md:block"><AgentConsoleActions current="dashboard" /></div>
        </div>

        <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-6">
            {isLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <DashboardPanelSkeleton key={index} lines={5} tall />
                ))
              : data?.events?.map((event) => (
                  <div
                    key={event.id}
                    className={`cursor-pointer rounded-[28px] border bg-zinc-950/80 p-6 shadow-card transition ${
                      selectedEventId === event.id ? "border-oat-red" : "border-white/10"
                    }`}
                    onClick={() => setSelectedEventId(event.id)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">{event.venue}</p>
                        <h3 className="mt-2 text-2xl font-display tracking-[0.2em] text-white">{event.title}</h3>
                        <p className="mt-3 max-w-xl text-sm leading-7 text-zinc-400">{event.description}</p>
                      </div>
                      <span className="rounded-full border border-oat-red px-3 py-1 text-xs uppercase tracking-[0.3em] text-oat-red">
                        {event.status}
                      </span>
                    </div>

                    <div className="mt-5 grid gap-3 text-sm md:grid-cols-3">
                      <InfoPill label="Event" value={`${event.date} • ${event.time}`} />
                      <InfoPill
                        label="Tickets Live"
                        value={
                          event.bookingOpen && event.bookingStartsAt
                            ? new Date(event.bookingStartsAt).toLocaleString()
                            : "To be announced"
                        }
                      />
                      <InfoPill label="Inventory" value={`${event.availableSeats}/${event.totalSeats} seats`} />
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-4 text-xs uppercase tracking-[0.3em] text-zinc-500">
                      <span>Gate {event.bookingOpen ? "Open" : "Closed"}</span>
                      <span>{event.maxActiveBookings} concurrent booking slots</span>
                    </div>

                    <div className="mt-6 flex items-center gap-4">
                      <button
                        type="button"
                        className="rounded-full border border-white/20 px-4 py-2 text-xs uppercase tracking-[0.3em] text-zinc-200"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/agent/events/${event.id}/edit`);
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
          </div>

          <div className="space-y-6">
            {isLoading ? (
              <>
                <DashboardPanelSkeleton lines={5} />
                <DashboardPanelSkeleton lines={4} />
                <DashboardPanelSkeleton lines={5} />
                <DashboardPanelSkeleton lines={4} />
              </>
            ) : (
              <>
                <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
                  <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Ticket Controls</p>
                  <h3 className="mt-3 text-2xl font-display tracking-[0.2em] text-white">
                    {selectedEvent?.title || "Select an event"}
                  </h3>
                  <div className="mt-4 rounded-2xl border border-white/5 bg-black/30 px-4 py-4">
                    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Current Lane State</p>
                    <p className="mt-2 text-xl text-white">{releaseState.label}</p>
                    <p className="mt-2 text-sm leading-7 text-zinc-400">{releaseState.detail}</p>
                  </div>

                  <div className="mt-5 grid gap-3">
                    <button
                      type="button"
                      className="w-full rounded-full bg-oat-red px-5 py-3 text-xs uppercase tracking-[0.35em] text-white glow-border disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => promptReleaseAction("open")}
                      disabled={!selectedEvent || releaseAction !== null || releaseIsLive}
                    >
                      {releaseAction === "open"
                        ? "Opening..."
                        : releaseIsLive
                          ? "Tickets Opened"
                          : "Open Tickets Now"}
                    </button>

                    <button
                      type="button"
                      className="w-full rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => promptReleaseAction("close")}
                      disabled={!selectedEvent || releaseAction !== null || releaseIsClosed}
                    >
                      {releaseAction === "close"
                        ? "Closing..."
                        : releaseIsClosed
                          ? "Tickets Closed"
                          : "Close Tickets"}
                    </button>
                  </div>

                  <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
                    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Schedule Later</p>
                    <p className="mt-2 text-sm leading-7 text-zinc-400">
                      Keep the event visible now, but unlock the first 100 booking slots at a future date and time.
                    </p>
                    <label className="sr-only" htmlFor="schedule-at">Schedule date and time</label>
                    <input
                      id="schedule-at"
                      type="datetime-local"
                      aria-label="Schedule date and time"
                      className="mt-4 w-full rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none"
                      value={scheduleAt}
                      onChange={(e) => setScheduleAt(e.target.value)}
                      disabled={!selectedEvent || releaseAction !== null}
                    />
                    <button
                      type="button"
                      className="mt-4 w-full rounded-full border border-oat-red/40 bg-oat-red/10 px-5 py-3 text-xs uppercase tracking-[0.35em] text-oat-red disabled:opacity-60"
                      onClick={() => promptReleaseAction("schedule")}
                      disabled={!selectedEvent || releaseAction !== null}
                    >
                      {releaseAction === "schedule" ? "Scheduling..." : "Schedule Later"}
                    </button>
                  </div>

                  {releaseError ? (
                    <p className="mt-4 text-xs uppercase tracking-[0.3em] text-oat-red">{releaseError}</p>
                  ) : null}
                </div>

                <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
                  <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Analytics</p>
                  <h3 className="mt-3 text-2xl font-display tracking-[0.2em] text-white">
                    {analytics?.summary?.title || "Select an event"}
                  </h3>
                  {analyticsLoading ? (
                    <div className="mt-4 space-y-3">
                      <DashboardPanelSkeleton lines={3} />
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                      <MetricCard label="Booked" value={String(analytics?.summary?.bookedCount ?? 0)} accent />
                      <MetricCard label="Verified" value={String(analytics?.summary?.verifiedCount ?? 0)} />
                      <MetricCard label="Remaining" value={String(analytics?.summary?.remainingSeats ?? 0)} />
                      <MetricCard label="Status" value={analytics?.summary?.status ?? "-"} />
                    </div>
                  )}
                </div>

                <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
                  <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Bookings by Hour</p>
                  <div className="mt-4 space-y-2">
                    {analytics?.bookingsByHour?.length ? (
                      analytics.bookingsByHour.map((row: any) => {
                        const pct = Math.max(10, Math.round((row.count / maxBookings) * 100));
                        const label = new Date(row.bucket).toLocaleTimeString(undefined, {
                          hour: "2-digit",
                          minute: "2-digit"
                        });
                        return (
                          <div key={row.bucket} className="flex items-center gap-3">
                            <span className="w-16 text-xs text-zinc-500">{label}</span>
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                              <HourBar pct={pct} />
                            </div>
                            <span className="w-8 text-right text-xs text-zinc-400">{row.count}</span>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-sm text-zinc-400">No bookings yet.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
                  <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Capacity Timeline</p>
                  <div className="mt-4 space-y-3 text-sm text-zinc-400">
                    {analytics?.capacityHistory?.length ? (
                      analytics.capacityHistory.map((row: any) => (
                        <div key={`${row.createdAt}-${row.reason}`} className="flex items-center justify-between gap-3">
                          <span>{new Date(row.createdAt).toLocaleString()}</span>
                          <span className="text-oat-red">{row.delta > 0 ? `+${row.delta}` : row.delta}</span>
                          <span className="text-zinc-500">{row.reason}</span>
                        </div>
                      ))
                    ) : (
                      <p>No capacity changes logged.</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        intent={confirmIntent}
        busy={releaseAction !== null}
        onCancel={() => setConfirmIntent(null)}
        onConfirm={() => {
          confirmReleaseAction().catch(() => undefined);
        }}
      />
    </div>
  );
};

// Width set via ref to avoid JSX inline style lint warning.
const HourBar = ({ pct }: { pct: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.style.width = `${pct}%`;
  }, [pct]);
  return <div ref={ref} className="h-full bg-oat-red" />;
};

const InfoPill = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl border border-white/5 bg-black/30 px-4 py-3">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className="mt-2 text-zinc-200">{value}</p>
  </div>
);

const MetricCard = ({
  label,
  value,
  accent
}: {
  label: string;
  value: string;
  accent?: boolean;
}) => (
  <div className="rounded-2xl border border-white/5 bg-black/30 px-4 py-4">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className={`mt-2 text-xl ${accent ? "text-oat-red" : "text-white"}`}>{value}</p>
  </div>
);

const ConfirmModal = ({
  intent,
  busy,
  onCancel,
  onConfirm
}: {
  intent: ConfirmIntent | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  if (!intent) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[32px] border border-white/10 bg-zinc-950/95 p-8 shadow-[0_24px_90px_rgba(0,0,0,0.55)]">
        <p className="text-xs uppercase tracking-[0.38em] text-zinc-500">Confirmation</p>
        <h3 className="mt-4 text-3xl font-display tracking-[0.2em] text-white">{intent.title}</h3>
        <p className="mt-4 text-sm leading-7 text-zinc-400">{intent.description}</p>
        <div className="mt-8 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex-1 rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 rounded-full bg-oat-red px-5 py-3 text-xs uppercase tracking-[0.35em] text-white glow-border disabled:opacity-60"
          >
            {busy ? "Applying..." : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
};
