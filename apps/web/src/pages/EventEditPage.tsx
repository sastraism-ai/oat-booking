import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BrandHeader } from "../components/BrandHeader";
import { AgentConsoleActions } from "../components/AgentConsoleActions";
import { EventForm, EventSubmitPayload } from "../components/EventForm";
import { apiRequest } from "../lib/http";
import type { EventSummary } from "@oat/shared";
import { useState } from "react";
import { BrandSplash } from "../components/BrandSplash";
import { toastStore } from "../store/toast";

export const EventEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data } = useQuery({
    queryKey: ["agent-events"],
    queryFn: () => apiRequest<{ events: EventSummary[] }>("/api/agent/events")
  });

  const event = data?.events?.find((item) => item.id === id);

  const onSubmit = async (values: EventSubmitPayload) => {
    await apiRequest(`/api/agent/events/${id}`, {
      method: "PUT",
      body: JSON.stringify(values)
    });
    navigate("/agent/dashboard");
  };

  const onDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/agent/events/${id}`, { method: "DELETE" });
      toastStore.getState().push("Event deleted successfully.", "success");
      navigate("/agent/dashboard");
    } catch (error: any) {
      toastStore
        .getState()
        .push(error.message || "Unable to delete this event right now.", "error");
    } finally {
      setDeleting(false);
    }
  };

  if (!event) {
    return <BrandSplash title="Preparing the event editor" subtitle="Loading event details, release schedule, and inventory settings." />;
  }

  return (
    <div className="min-h-screen bg-oat-black text-oat-white">
      <BrandHeader />
      <div className="max-w-4xl mx-auto px-4 pb-24 pt-8 md:px-6 md:py-12 md:pb-12">
        <div className="mb-6 flex flex-col gap-4 md:mb-8 md:gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-white/50">Agent Control</p>
            <h2 className="mt-3 text-4xl font-display tracking-[0.25em]">Edit Event</h2>
          </div>
          <div className="hidden md:block"><AgentConsoleActions current="new-event" /></div>
        </div>
        <div className="bg-zinc-950/80 border border-white/10 rounded-[32px] p-6 shadow-card md:p-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-white/50">Edit Event</p>
              <h2 className="text-3xl font-display tracking-[0.25em] mt-4">{event.title}</h2>
            </div>
            <button
              type="button"
              className="px-4 py-2 border border-oat-red text-oat-red uppercase tracking-[0.35em] text-xs rounded-full"
              onClick={() => setConfirmOpen(true)}
            >
              Delete
            </button>
          </div>
          <div className="mt-8">
            <EventForm
              initial={{
                title: event.title,
                description: event.description,
                date: event.date,
                time: event.time,
                venue: event.venue,
                bannerUrl: event.bannerUrl || "",
                availableSeats: event.availableSeats,
                bookingStartsAt: event.bookingStartsAt,
                bookingOpen: event.bookingOpen,
                maxActiveBookings: event.maxActiveBookings,
                bookedCount: Math.max(0, event.totalSeats - event.availableSeats)
              }}
              onSubmit={onSubmit}
              heading="Edit Event"
              subheading={event.title}
            />
          </div>
        </div>
      </div>
      <DeleteConfirm
        open={confirmOpen}
        deleting={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void onDelete();
        }}
      />
    </div>
  );
};

const DeleteConfirm = ({
  open,
  deleting,
  onCancel,
  onConfirm
}: {
  open: boolean;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm grid place-items-center z-50">
      <div className="bg-oat-black border border-white/10 rounded-2xl p-8 shadow-card max-w-sm w-full">
        <p className="text-xs uppercase tracking-[0.4em] text-white/50">Confirm Delete</p>
        <h3 className="text-2xl font-display tracking-[0.2em] mt-4">Delete Event?</h3>
        <p className="text-white/70 text-sm mt-3">
          This action cannot be undone and will remove the event permanently.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            className="flex-1 px-4 py-2 border border-white/20 text-white uppercase tracking-[0.3em] text-xs rounded-full"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="flex-1 px-4 py-2 bg-oat-red text-white uppercase tracking-[0.3em] text-xs rounded-full glow-border disabled:opacity-60"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};
