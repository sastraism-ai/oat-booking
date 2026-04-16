import { useMemo } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { BookingDetails } from "@oat/shared";
import { apiRequest } from "../lib/http";
import { BrandHeader } from "../components/BrandHeader";
import { BrandLogo } from "../components/BrandLogo";

const formatDateTime = (value?: string | null) => {
  if (!value) return "--";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "--";

  return parsed.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });
};

const createSafeFileName = (value?: string | null) =>
  (value || "oat-pass")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const SuccessPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const state = (location.state as { celebrate?: boolean; qrDataUrl?: string } | null) ?? null;
  const celebrate = Boolean(state?.celebrate);
  const { data } = useQuery({
    queryKey: ["booking", id],
    queryFn: () => apiRequest<BookingDetails>(`/api/booking/${id}`),
    enabled: Boolean(id)
  });
  const { data: qrData } = useQuery({
    queryKey: ["booking-qr", id],
    queryFn: () => apiRequest<{ qrDataUrl: string }>(`/api/booking/${id}/qr`),
    enabled: Boolean(id) && !state?.qrDataUrl
  });
  const qrDataUrl = state?.qrDataUrl || qrData?.qrDataUrl || null;

  const issuedAt = useMemo(() => formatDateTime(data?.bookingTimestamp), [data?.bookingTimestamp]);
  const eventStartsAt = useMemo(
    () =>
      data?.eventDate && data?.eventTime
        ? formatDateTime(new Date(`${data.eventDate}T${data.eventTime}`).toISOString())
        : "--",
    [data?.eventDate, data?.eventTime]
  );

  const printPass = () => {
    window.print();
  };

  const qrDownloadName = `${createSafeFileName(data?.eventTitle)}-${data?.id || "pass"}-qr.png`;

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <div className="print-hidden">
        <BrandHeader />
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 md:px-6 md:py-14">
        {celebrate ? <SuccessCelebration /> : null}

        <div className="print-hidden mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.42em] text-zinc-500">Booking Confirmed</p>
            <h1 className="mt-3 text-4xl font-display tracking-[0.18em] text-white md:text-5xl">
              Official Event Credential
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-zinc-400">
              Your entry pass is now locked to this registration number. Keep the QR ready at the venue
              gate and present the same details shown below during verification.
            </p>
            {celebrate ? (
              <div className="success-badge mt-5 inline-flex items-center gap-3 rounded-full border border-oat-red/25 bg-oat-red/12 px-5 py-3">
                <span className="success-badge-dot" />
                <span className="text-xs uppercase tracking-[0.35em] text-white">
                  Pass secured successfully
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={printPass}
              className="rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-100 transition hover:border-oat-red/50 hover:text-white"
            >
              Download / Print Pass
            </button>
            {qrDataUrl ? (
              <a
                href={qrDataUrl}
                download={qrDownloadName}
                className="rounded-full bg-oat-red px-5 py-3 text-xs uppercase tracking-[0.35em] text-white glow-border"
              >
                Download QR
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-full border border-white/10 bg-white/5 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-500"
              >
                Download QR
              </button>
            )}
          </div>
        </div>

        <section className="print-pass-shell relative overflow-hidden rounded-[36px] border border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.14),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.05),transparent_24%),linear-gradient(180deg,#111115_0%,#09090c_100%)] shadow-[0_30px_110px_rgba(0,0,0,0.58)]">
          <img
            src="/oat-logo.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-[-4%] top-[14%] z-0 w-[30rem] rotate-[9deg] opacity-[0.07] mix-blend-screen"
          />
          <div className="pointer-events-none absolute inset-0 oat-grid opacity-[0.08]" />

          <div className="relative z-10 grid xl:grid-cols-[1.18fr_0.82fr]">
            <div className="border-b border-white/10 px-6 py-6 md:px-8 xl:border-b-0 xl:border-r">
              <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div>
                  <BrandLogo disableLink compact className="mb-5" />
                  <p className="text-[10px] uppercase tracking-[0.46em] text-zinc-500">Premium Entry Pass</p>
                  <h2 className="mt-4 text-4xl font-display tracking-[0.18em] text-white md:text-5xl">
                    {data?.eventTitle || "Preparing Pass"}
                  </h2>
                  <p className="mt-4 max-w-2xl text-sm leading-8 text-zinc-400">
                    Official gate credential generated after confirmed booking. This pass is tied to a single
                    registration number and replay-protected QR verification.
                  </p>
                </div>

                <div className="rounded-[24px] border border-oat-red/25 bg-oat-red/10 px-5 py-4 text-right">
                  <p className="text-[10px] uppercase tracking-[0.38em] text-zinc-400">Credential Status</p>
                  <p className="mt-3 text-2xl font-display tracking-[0.16em] text-white">CONFIRMED</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.3em] text-zinc-500">Valid for single entry</p>
                </div>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <PassField label="Attendee Name" value={data?.attendeeName} />
                <PassField label="Registration Number" value={data?.registrationNumber} accent />
                <PassField label="Branch" value={data?.branch} />
                <PassField label="Department" value={data?.department} />
                <PassField label="Year" value={data?.year} />
                <PassField label="Booking ID" value={data?.id} accent />
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="rounded-[28px] border border-white/10 bg-black/35 p-5">
                  <p className="text-[10px] uppercase tracking-[0.38em] text-zinc-500">Event Access Window</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <DetailStack label="Event Date & Time" value={eventStartsAt} />
                    <DetailStack label="Venue" value={data?.venue || "--"} />
                    <DetailStack label="Issued At" value={issuedAt} />
                    <DetailStack
                      label="Verification"
                      value={data?.checkedInAt ? `Checked in at ${formatDateTime(data.checkedInAt)}` : "Awaiting gate scan"}
                    />
                  </div>
                </div>

                <div className="rounded-[28px] border border-white/10 bg-black/35 p-5">
                  <p className="text-[10px] uppercase tracking-[0.38em] text-zinc-500">Access Notes</p>
                  <ul className="mt-5 space-y-3 text-sm leading-7 text-zinc-300">
                    <li>Carry the same registration number used during booking.</li>
                    <li>Repeated QR attempts are flagged instantly during verification.</li>
                    <li>Gate staff can validate the pass using the in-house scanner.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="print-pass-qr relative overflow-hidden px-6 py-6 md:px-8">
              <div className="pass-perforation hidden xl:block" />
              <div className="relative overflow-hidden rounded-[30px] bg-white px-6 py-7 text-black shadow-[0_24px_80px_rgba(0,0,0,0.42)]">
                <img
                  src="/oat-logo.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-[-8%] mx-auto w-56 opacity-[0.08] mix-blend-multiply"
                />
                <p className="relative text-[10px] uppercase tracking-[0.42em] text-zinc-500">Verification Panel</p>

                <div className="relative mt-6 flex justify-center">
                  <div className="rounded-[28px] border border-black/10 bg-white p-4 shadow-[0_18px_48px_rgba(0,0,0,0.12)]">
                    {qrDataUrl ? (
                      <img src={qrDataUrl} alt="Entry QR code" className="h-56 w-56" />
                    ) : (
                      <div className="grid h-56 w-56 place-items-center text-xs uppercase tracking-[0.35em] text-zinc-500">
                        Generating QR
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative mt-6 rounded-[24px] border border-black/10 bg-zinc-100 px-5 py-5">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Gate Presentation</p>
                  <p className="mt-3 text-2xl font-display tracking-[0.14em] text-zinc-950">
                    Scan & Admit
                  </p>
                  <p className="mt-3 text-sm leading-7 text-zinc-600">
                    Present this credential at the venue entrance. Agent verification reveals your name and
                    registration number before check-in is marked complete.
                  </p>
                </div>

                <div className="relative mt-6 grid gap-3 sm:grid-cols-2">
                  <StubField label="Event Date" value={data?.eventDate || "--"} />
                  <StubField label="Time" value={data?.eventTime || "--"} />
                  <StubField label="Venue" value={data?.venue || "--"} />
                  <StubField label="Pass Status" value={data?.checkedInAt ? "Checked In" : "Ready For Entry"} />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

const SuccessCelebration = () => {
  const particles = [
    { left: "6%", delay: "0s", duration: "4.8s" },
    { left: "14%", delay: "0.6s", duration: "5.1s" },
    { left: "22%", delay: "1.2s", duration: "4.4s" },
    { left: "34%", delay: "0.3s", duration: "5.3s" },
    { left: "46%", delay: "0.9s", duration: "4.9s" },
    { left: "58%", delay: "0.1s", duration: "5.6s" },
    { left: "66%", delay: "1.1s", duration: "4.7s" },
    { left: "74%", delay: "0.4s", duration: "5.4s" },
    { left: "82%", delay: "1.4s", duration: "4.6s" },
    { left: "90%", delay: "0.8s", duration: "5.2s" }
  ];

  return (
    <div className="print-hidden pointer-events-none relative mb-8 overflow-hidden rounded-[28px] border border-oat-red/15 bg-[linear-gradient(135deg,rgba(225,6,0,0.16),rgba(255,255,255,0.04))] px-6 py-5">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_24%)]" />
      {particles.map((particle, index) => (
        <span
          key={`${particle.left}-${index}`}
          className="success-confetti"
          style={{ left: particle.left, animationDelay: particle.delay, animationDuration: particle.duration }}
        />
      ))}
      <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.42em] text-zinc-300">Celebration</p>
          <h2 className="mt-3 text-3xl font-display tracking-[0.16em] text-white">
            Ticket Confirmed
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-8 text-zinc-200">
            Your booking is locked in. The official credential below is ready for download, print, and venue entry.
          </p>
        </div>
        <div className="success-orb hidden h-20 w-20 rounded-full md:block" />
      </div>
    </div>
  );
};

const PassField = ({
  label,
  value,
  accent
}: {
  label: string;
  value?: string | null;
  accent?: boolean;
}) => (
  <div className="rounded-[22px] border border-white/10 bg-black/35 px-5 py-5">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className={`mt-3 text-sm leading-7 ${accent ? "text-oat-red" : "text-zinc-200"}`}>{value || "--"}</p>
  </div>
);

const DetailStack = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-[22px] border border-white/10 bg-black/35 px-4 py-4">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className="mt-3 text-sm leading-7 text-zinc-200">{value}</p>
  </div>
);

const StubField = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-[18px] border border-black/10 bg-white px-4 py-4">
    <p className="text-[10px] uppercase tracking-[0.32em] text-zinc-500">{label}</p>
    <p className="mt-2 text-sm leading-6 text-zinc-800">{value}</p>
  </div>
);
