import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { apiRequest } from "../lib/http";
import { resolveAssetUrl } from "../lib/assets";

export type EventFormValues = {
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  bannerUrl?: string | null;
  availableSeats: number;
  bookingStartsAt?: string | null;
  bookingOpen?: boolean;
  maxActiveBookings: number;
  bookedCount: number;
};

export type EventSubmitPayload = {
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  bannerUrl?: string | null;
  totalSeats: number;
  availableSeats: number;
  bookingStartsAt?: string;
  maxActiveBookings: number;
  status: "DRAFT" | "OPEN" | "SOLD_OUT";
  bookingOpen: boolean;
};

const toDateTimeLocal = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (input: number) => String(input).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatGoLiveHint = (value?: string | null) => {
  if (!value) return "Leave blank to keep tickets closed until you decide to open them later.";
  const target = new Date(value).getTime();
  const diff = target - Date.now();
  if (diff <= 0) return "This event is ready to go live immediately.";

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 0) return `User side will show: Tickets go live in ${hours}h ${minutes}m.`;
  return `User side will show: Tickets go live in ${minutes}m.`;
};

export const EventForm = ({
  initial,
  onSubmit,
  heading,
  subheading
}: {
  initial: EventFormValues;
  onSubmit: (values: EventSubmitPayload) => Promise<void> | void;
  heading: string;
  subheading: string;
}) => {
  const [form, setForm] = useState<EventFormValues>({
    ...initial,
    bannerUrl: initial.bannerUrl || "",
    bookingStartsAt: initial.bookingOpen ? toDateTimeLocal(initial.bookingStartsAt) : ""
  });
  const [submitting, setSubmitting] = useState<"save" | "publish" | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const goLiveHint = useMemo(() => formatGoLiveHint(form.bookingStartsAt), [form.bookingStartsAt]);
  const bannerPreviewUrl = resolveAssetUrl(form.bannerUrl);

  const update = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const uploadBanner = async (file: File) => {
    setUploadingBanner(true);
    setBannerError(null);

    try {
      const payload = new FormData();
      payload.append("banner", file);
      const response = await apiRequest<{ url: string }>("/api/agent/uploads/banner", {
        method: "POST",
        body: payload
      });
      update("bannerUrl", response.url);
    } catch (error: any) {
      setBannerError(error.message || "Unable to upload banner image.");
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleSubmit = async (action: "save" | "publish") => {
    setSubmitError(null);

    const missing: string[] = [];
    if (!form.title.trim() || form.title.trim().length < 2) missing.push("Event Name");
    if (!form.description.trim() || form.description.trim().length < 2) missing.push("Description");
    if (!form.date) missing.push("Event Date");
    if (!form.time) missing.push("Event Time");
    if (missing.length > 0) {
      setSubmitError(`Please fill in: ${missing.join(", ")}.`);
      return;
    }

    setSubmitting(action);
    try {
      const availableSeats = Math.max(0, Number(form.availableSeats || 0));
      const totalSeats = Math.max(availableSeats + Math.max(0, form.bookedCount), availableSeats);
      const bookingStartsAt = form.bookingStartsAt ? new Date(form.bookingStartsAt).toISOString() : undefined;

      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        date: form.date,
        time: form.time,
        venue: form.venue.trim() || "Open Air Theatre",
        bannerUrl: form.bannerUrl?.trim() || null,
        totalSeats,
        availableSeats,
        bookingStartsAt,
        maxActiveBookings: form.maxActiveBookings || 100,
        status: action === "publish" ? (availableSeats > 0 ? "OPEN" : "SOLD_OUT") : "DRAFT",
        bookingOpen: false
      });
    } catch (err: any) {
      const details: { path: string; message: string }[] | undefined = err?.details;
      if (details && details.length > 0) {
        setSubmitError(details.map((d) => `${d.path ? `${d.path}: ` : ""}${d.message}`).join(" · "));
      } else {
        setSubmitError(err?.message || "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
      }}
    >
      <div>
        <p className="text-xs uppercase tracking-[0.38em] text-zinc-500">{heading}</p>
        <h2 className="mt-4 text-3xl font-display tracking-[0.2em] text-white">{subheading}</h2>
      </div>

      <div className="grid gap-6">
        <Field label="Event Name" htmlFor="ef-title">
          <input
            id="ef-title"
            className="w-full bg-transparent outline-none text-white"
            placeholder="SASTRA OAT Inaugural Function"
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            required
          />
        </Field>

        <Field label="Description" htmlFor="ef-description">
          <textarea
            id="ef-description"
            className="min-h-32 w-full resize-none bg-transparent outline-none text-white"
            placeholder="Opening ceremony for the new OAT with performances, spotlight moments, and live entry release."
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            required
          />
        </Field>

        <Field label="Event Banner" optional>
          <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
            <div className="space-y-4">
              <label className="flex cursor-pointer items-center justify-center rounded-2xl border border-dashed border-white/15 bg-black/30 px-4 py-5 text-center hover:border-oat-red/50">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      uploadBanner(file).catch(() => undefined);
                    }
                    e.currentTarget.value = "";
                  }}
                />
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-zinc-400">
                    {uploadingBanner ? "Uploading banner..." : "Upload banner image"}
                  </p>
                  <p className="mt-2 text-sm text-zinc-500">PNG, JPG, or WEBP. This becomes the event poster on the user side.</p>
                </div>
              </label>

              <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
                <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Or paste an existing image URL</p>
                <input
                  className="mt-3 w-full bg-transparent text-sm text-white outline-none"
                  placeholder="https://..."
                  value={form.bannerUrl || ""}
                  onChange={(e) => update("bannerUrl", e.target.value)}
                />
              </div>

              {bannerError ? <p className="text-xs uppercase tracking-[0.3em] text-oat-red">{bannerError}</p> : null}
            </div>

            <div className="rounded-[28px] border border-white/10 bg-black/25 p-4">
              <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Poster Preview</p>
              <div className="mt-4 overflow-hidden rounded-[24px] border border-white/10 bg-zinc-950/80 aspect-[0.88] grid place-items-center">
                {bannerPreviewUrl ? (
                  <img src={bannerPreviewUrl} alt="Event banner preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="px-6 text-center text-sm text-zinc-500 leading-7">
                    Upload a banner image to preview the event card artwork here.
                  </div>
                )}
              </div>
            </div>
          </div>
        </Field>

        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Event Date" htmlFor="ef-date">
            <input
              id="ef-date"
              type="date"
              title="Event date"
              className="w-full bg-transparent outline-none text-white"
              value={form.date}
              onChange={(e) => update("date", e.target.value)}
              required
            />
          </Field>

          <Field label="Event Time" htmlFor="ef-time">
            <input
              id="ef-time"
              type="time"
              title="Event time"
              className="w-full bg-transparent outline-none text-white"
              value={form.time}
              onChange={(e) => update("time", e.target.value)}
              required
            />
          </Field>
        </div>

        <Field label="Tickets Available" htmlFor="ef-seats">
          <input
            id="ef-seats"
            type="number"
            min={0}
            className="w-full bg-transparent outline-none text-white"
            placeholder="100"
            value={form.availableSeats}
            onChange={(e) => update("availableSeats", Number(e.target.value))}
            required
          />
        </Field>

        <div className="rounded-[28px] border border-white/10 bg-black/25 p-5">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Tickets Go Live" htmlFor="ef-go-live" optional>
              <input
                id="ef-go-live"
                type="datetime-local"
                title="Ticket release date and time"
                className="w-full bg-transparent outline-none text-white"
                value={form.bookingStartsAt || ""}
                onChange={(e) => update("bookingStartsAt", e.target.value)}
              />
            </Field>

            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
              <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">What Users See</p>
              <p className="mt-3 text-sm leading-7 text-zinc-300">{goLiveHint}</p>
            </div>
          </div>
        </div>
      </div>

      {submitError ? (
        <div className="rounded-2xl border border-oat-red/40 bg-oat-red/10 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.3em] text-oat-red">{submitError}</p>
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row gap-4">
        <button
          type="button"
          onClick={() => handleSubmit("save")}
          disabled={submitting !== null || uploadingBanner}
          className="flex-1 rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200 transition hover:border-white/25 disabled:opacity-60"
        >
          {submitting === "save" ? "Saving..." : "Save Draft"}
        </button>
        <button
          type="button"
          onClick={() => handleSubmit("publish")}
          disabled={submitting !== null || uploadingBanner}
          className="flex-1 rounded-full bg-oat-red px-5 py-3 text-xs uppercase tracking-[0.35em] text-white glow-border disabled:opacity-60"
        >
          {submitting === "publish" ? "Publishing..." : "Save & Publish"}
        </button>
      </div>

      <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-4 text-sm text-zinc-400 leading-7">
        Publishing makes the event visible on the user side. Ticket release still stays under agent
        control through `Open Tickets Now`, `Close Tickets`, or `Schedule Later` in the dashboard.
      </div>
    </form>
  );
};

const Field = ({
  label,
  htmlFor,
  optional,
  children
}: {
  label: string;
  htmlFor?: string;
  optional?: boolean;
  children: ReactNode;
}) => (
  <div className="rounded-2xl border border-white/10 bg-black/35 px-4 py-4">
    <div className="mb-3 flex items-center justify-between gap-3">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</label>
      ) : (
        <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
      )}
      {optional ? <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-600">Optional</span> : null}
    </div>
    {children}
  </div>
);
