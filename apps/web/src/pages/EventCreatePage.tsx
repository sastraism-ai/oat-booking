import { useNavigate } from "react-router-dom";
import { BrandHeader } from "../components/BrandHeader";
import { AgentConsoleActions } from "../components/AgentConsoleActions";
import { EventForm, EventSubmitPayload } from "../components/EventForm";
import { apiRequest } from "../lib/http";

export const EventCreatePage = () => {
  const navigate = useNavigate();

  const onSubmit = async (values: EventSubmitPayload) => {
    await apiRequest("/api/agent/events", {
      method: "POST",
      body: JSON.stringify(values)
    });
    navigate("/agent/dashboard");
  };

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <div className="max-w-4xl mx-auto px-4 pb-24 pt-8 md:px-6 md:py-12 md:pb-12">
        <div className="mb-6 flex flex-col gap-4 md:mb-8 md:gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Agent Control</p>
            <h2 className="mt-3 text-4xl font-display tracking-[0.25em] text-white">Create Event</h2>
          </div>
          <div className="hidden md:block"><AgentConsoleActions current="new-event" /></div>
        </div>
        <div className="bg-zinc-950/80 border border-white/10 rounded-[32px] p-6 shadow-card md:p-8">
          <div>
            <EventForm
              initial={{
                title: "",
                description: "",
                date: "",
                time: "",
                venue: "Open Air Theatre",
                bannerUrl: "",
                availableSeats: 100,
                bookingStartsAt: "",
                bookingOpen: false,
                maxActiveBookings: 100,
                bookedCount: 0
              }}
              onSubmit={onSubmit}
              heading="Create Event"
              subheading="Basic Event Details"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
