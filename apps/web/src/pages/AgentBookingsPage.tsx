import { useEffect, useDeferredValue, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AgentBookingSummary, EventSummary } from "@oat/shared";
import { apiRequest, buildApiUrl } from "../lib/http";
import { toastStore } from "../store/toast";
import { BrandHeader } from "../components/BrandHeader";
import { DashboardPanelSkeleton } from "../components/LoadingSkeletons";
import { AgentConsoleActions } from "../components/AgentConsoleActions";

type BookingFilter = "all" | "active" | "checkedIn";

export const AgentBookingsPage = () => {
  const queryClient = useQueryClient();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>("all");
  const [cancelIntent, setCancelIntent] = useState<AgentBookingSummary | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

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
    setBookingSearch("");
    setBookingFilter("all");
    setCancelIntent(null);
    setPageError(null);
  }, [selectedEventId]);

  const deferredSearch = useDeferredValue(bookingSearch);

  const { data: bookingsData, isLoading: bookingsLoading } = useQuery({
    queryKey: ["agent-bookings", selectedEvent?.id, deferredSearch],
    queryFn: () =>
      apiRequest<{ bookings: AgentBookingSummary[] }>(
        `/api/agent/events/${selectedEvent?.id}/bookings?search=${encodeURIComponent(deferredSearch)}`
      ),
    enabled: Boolean(selectedEvent?.id),
    retry: false
  });
  const allBookings = bookingsData?.bookings ?? [];
  const checkedInCount = allBookings.filter((b) => Boolean(b.checkedInAt)).length;
  const activeCount = allBookings.filter((b) => !b.checkedInAt).length;

  const filteredBookings = useMemo(() => {
    if (bookingFilter === "checkedIn") return allBookings.filter((b) => Boolean(b.checkedInAt));
    if (bookingFilter === "active") return allBookings.filter((b) => !b.checkedInAt);
    return allBookings;
  }, [allBookings, bookingFilter]);

  const refreshBookings = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["agent-events"] }),
      queryClient.invalidateQueries({ queryKey: ["public-events"] }),
      queryClient.invalidateQueries({ queryKey: ["agent-bookings", selectedEventId] }),
      queryClient.invalidateQueries({ queryKey: ["agent-analytics", selectedEventId] })
    ]);
  };

  const downloadBookingsCsv = async () => {
    if (!selectedEvent) return;

    setExporting(true);
    setPageError(null);
    try {
      const response = await fetch(buildApiUrl(`/api/agent/events/${selectedEvent.id}/bookings/export`), {
        credentials: "include"
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Unable to export bookings.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${selectedEvent.title.replace(/\s+/g, "-").toLowerCase()}-bookings.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      setPageError(error.message || "Unable to export bookings.");
    } finally {
      setExporting(false);
    }
  };

  const cancelBooking = async () => {
    if (!selectedEvent || !cancelIntent) return;

    setCancellingBooking(true);
    setPageError(null);
    try {
      await apiRequest(`/api/agent/events/${selectedEvent.id}/bookings/${cancelIntent.id}`, {
        method: "DELETE"
      });
      await refreshBookings();
      setCancelIntent(null);
      toastStore.getState().push("Booking cancelled and seat restored.", "success");
    } catch (error: any) {
      setPageError(error.message || "Unable to cancel this booking.");
      toastStore.getState().push(error.message || "Unable to cancel this booking.", "error");
    } finally {
      setCancellingBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <div className="max-w-7xl mx-auto px-4 pb-24 pt-8 md:px-6 md:py-12 md:pb-12">
        <div className="mb-6 flex flex-col gap-4 md:mb-8 md:gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Agent Control</p>
            <h2 className="mt-3 text-4xl font-display tracking-[0.25em] text-white">Booking Management</h2>
          </div>
          <div className="hidden md:block"><AgentConsoleActions current="bookings" /></div>
        </div>

        <div className="grid gap-8 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="grid gap-6">
            {isLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <DashboardPanelSkeleton key={index} lines={5} tall />
                ))
              : data?.events?.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setSelectedEventId(event.id)}
                    className={`rounded-[28px] border bg-zinc-950/80 p-6 text-left shadow-card transition ${
                      selectedEventId === event.id ? "border-oat-red" : "border-white/10"
                    }`}
                  >
                    <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">{event.venue}</p>
                    <h3 className="mt-2 text-2xl font-display tracking-[0.2em] text-white">{event.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-zinc-400">{event.description}</p>
                    <div className="mt-5 grid gap-3 text-sm md:grid-cols-2">
                      <InfoPill label="Event" value={`${event.date} • ${event.time}`} />
                      <InfoPill label="Inventory" value={`${event.availableSeats}/${event.totalSeats} seats`} />
                    </div>
                  </button>
                ))}
          </div>

          <div className="space-y-6">
            <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">View Bookings</p>
                  <h3 className="mt-3 text-2xl font-display tracking-[0.2em] text-white">
                    {selectedEvent?.title || "Select an event"}
                  </h3>
                </div>
                <button
                  className="rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200 disabled:opacity-60"
                  onClick={downloadBookingsCsv}
                  disabled={!selectedEvent || exporting}
                >
                  {exporting ? "Preparing Export..." : "Export Bookings CSV"}
                </button>
              </div>

              {/* Summary chips */}
              {!bookingsLoading && allBookings.length > 0 && (
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <SummaryChip
                    label="Total"
                    value={allBookings.length}
                    active={bookingFilter === "all"}
                    onClick={() => setBookingFilter("all")}
                    color="zinc"
                  />
                  <SummaryChip
                    label="Active Pass"
                    value={activeCount}
                    active={bookingFilter === "active"}
                    onClick={() => setBookingFilter("active")}
                    color="green"
                  />
                  <SummaryChip
                    label="Checked In"
                    value={checkedInCount}
                    active={bookingFilter === "checkedIn"}
                    onClick={() => setBookingFilter("checkedIn")}
                    color="red"
                  />
                </div>
              )}

              <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
                <label className="block text-[10px] uppercase tracking-[0.35em] text-zinc-500">
                  Search by registration number
                </label>
                <input
                  type="text"
                  className="mt-3 w-full bg-transparent text-sm tracking-[0.12em] text-white outline-none"
                  placeholder="126179037"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value.replace(/\D/g, "").slice(0, 9))}
                />
              </div>

              {pageError ? (
                <p className="mt-4 text-xs uppercase tracking-[0.3em] text-oat-red">{pageError}</p>
              ) : null}

              <div className="mt-5 space-y-3">
                {bookingsLoading ? (
                  <DashboardPanelSkeleton lines={5} />
                ) : filteredBookings.length ? (
                  filteredBookings.map((booking) => (
                    <div key={booking.id} className="rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="text-sm font-medium text-white">{booking.attendeeName}</p>
                          <p className="mt-2 text-xs uppercase tracking-[0.28em] text-zinc-400">
                            {booking.registrationNumber}
                          </p>
                          <p className="mt-3 text-sm text-zinc-400">
                            {booking.branch} • {booking.department} • {booking.year}
                          </p>
                          <p className="mt-2 text-xs text-zinc-500">
                            Booked on {new Date(booking.bookingTimestamp).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex flex-col items-start gap-3 md:items-end">
                          <span className="rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-zinc-300">
                            {booking.checkedInAt ? "Checked In" : "Active Pass"}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCancelIntent(booking)}
                            disabled={Boolean(booking.checkedInAt)}
                            className="rounded-full border border-oat-red/35 px-4 py-2 text-xs uppercase tracking-[0.32em] text-oat-red disabled:cursor-not-allowed disabled:border-white/10 disabled:text-zinc-500"
                          >
                            {booking.checkedInAt ? "Entry Allowed" : "Cancel Booking"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-zinc-400">
                    {bookingFilter === "checkedIn"
                      ? "No checked-in attendees yet."
                      : bookingFilter === "active"
                        ? "No active passes remaining."
                        : "No bookings found for this event yet."}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <CancelBookingModal
        booking={cancelIntent}
        busy={cancellingBooking}
        onCancel={() => setCancelIntent(null)}
        onConfirm={() => {
          cancelBooking().catch(() => undefined);
        }}
      />
    </div>
  );
};

const SummaryChip = ({
  label,
  value,
  active,
  onClick,
  color
}: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
  color: "zinc" | "green" | "red";
}) => {
  const borderMap = {
    zinc: active ? "border-white/40" : "border-white/10",
    green: active ? "border-emerald-500/60" : "border-white/10",
    red: active ? "border-oat-red/60" : "border-white/10"
  };
  const valueMap = {
    zinc: active ? "text-white" : "text-zinc-400",
    green: active ? "text-emerald-400" : "text-zinc-400",
    red: active ? "text-oat-red" : "text-zinc-400"
  };
  const bgMap = {
    zinc: active ? "bg-white/5" : "bg-black/20",
    green: active ? "bg-emerald-950/40" : "bg-black/20",
    red: active ? "bg-oat-red/10" : "bg-black/20"
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border px-4 py-3 text-left transition ${borderMap[color]} ${bgMap[color]}`}
    >
      <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-display tracking-[0.15em] transition ${valueMap[color]}`}>{value}</p>
    </button>
  );
};

const InfoPill = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl border border-white/5 bg-black/30 px-4 py-3">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className="mt-2 text-zinc-200">{value}</p>
  </div>
);

const CancelBookingModal = ({
  booking,
  busy,
  onCancel,
  onConfirm
}: {
  booking: AgentBookingSummary | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  if (!booking) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[32px] border border-white/10 bg-zinc-950/95 p-8 shadow-[0_24px_90px_rgba(0,0,0,0.55)]">
        <p className="text-xs uppercase tracking-[0.38em] text-zinc-500">Cancel Booking</p>
        <h3 className="mt-4 text-3xl font-display tracking-[0.2em] text-white">{booking.attendeeName}</h3>
        <p className="mt-4 text-sm leading-7 text-zinc-400">
          This will remove the pass for registration number {booking.registrationNumber}, revoke the QR,
          and restore one available seat automatically.
        </p>
        <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 px-4 py-4 text-sm text-zinc-300">
          <p>{booking.branch} • {booking.department} • {booking.year}</p>
          <p className="mt-2 text-zinc-500">Booked on {new Date(booking.bookingTimestamp).toLocaleString()}</p>
        </div>
        <div className="mt-8 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex-1 rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200 disabled:opacity-60"
          >
            Keep Booking
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 rounded-full bg-oat-red px-5 py-3 text-xs uppercase tracking-[0.35em] text-white glow-border disabled:opacity-60"
          >
            {busy ? "Cancelling..." : "Cancel Booking"}
          </button>
        </div>
      </div>
    </div>
  );
};
