import { useState } from "react";
import { apiRequest } from "../lib/http";
import { BrandHeader } from "../components/BrandHeader";
import { AgentConsoleActions } from "../components/AgentConsoleActions";
import { QrCameraScanner } from "../components/QrCameraScanner";

type GatePreview = {
  valid: boolean;
  bookingId: string;
  alreadyCheckedIn: boolean;
  attendeeName: string;
  registrationNumber: string;
  eventTitle: string;
  checkedInAt: string | null;
  scanCount: number;
};

export const AgentVerifyPage = () => {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedPayload, setScannedPayload] = useState("");
  const [verifyResult, setVerifyResult] = useState<GatePreview | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [allowingEntry, setAllowingEntry] = useState(false);
  const [entryGranted, setEntryGranted] = useState<GatePreview | null>(null);

  const previewPass = async (payload: string) => {
    setVerifying(true);
    setVerifyError(null);
    setVerifyResult(null);
    setEntryGranted(null);
    try {
      const result = await apiRequest<GatePreview>("/api/booking/verify-preview", {
        method: "POST",
        body: JSON.stringify({ qrPayload: payload })
      });
      setScannedPayload(payload);
      setVerifyResult(result);
    } catch (error: any) {
      setVerifyError(error.message || "Unable to preview this pass.");
    } finally {
      setVerifying(false);
    }
  };

  const allowEntry = async () => {
    if (!scannedPayload) return;
    setAllowingEntry(true);
    setVerifyError(null);
    try {
      const result = await apiRequest<GatePreview>("/api/booking/verify-allow", {
        method: "POST",
        body: JSON.stringify({ qrPayload: scannedPayload })
      });
      setVerifyResult(null);
      setEntryGranted(result);
    } catch (error: any) {
      setVerifyError(error.message || "Unable to allow gate entry.");
    } finally {
      setAllowingEntry(false);
    }
  };

  const resetScan = () => {
    setVerifyResult(null);
    setVerifyError(null);
    setScannedPayload("");
    setEntryGranted(null);
  };

  return (
    <div className="min-h-screen bg-oat-black text-white">
      <BrandHeader />
      <div className="max-w-7xl mx-auto px-4 pb-24 pt-8 md:px-6 md:py-12 md:pb-12">
        <div className="mb-6 flex flex-col gap-4 md:mb-8 md:gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-500">Agent Control</p>
            <h2 className="mt-3 text-4xl font-display tracking-[0.25em] text-white">Verify Pass</h2>
          </div>
          <div className="hidden md:block"><AgentConsoleActions current="verify" /></div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.96fr_1.04fr]">
          {/* On mobile: pass preview (result/success) comes first */}
          <div className="order-2 space-y-6 xl:order-1">
            <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
              <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Gate Scanner</p>
              <h3 className="mt-3 text-2xl font-display tracking-[0.2em] text-white">OAT Entry Verification</h3>
              <p className="mt-3 text-sm leading-7 text-zinc-400">
                Open the camera, scan the attendee QR, review the registration details, and then allow entry.
              </p>

              <button
                className="mt-5 w-full rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200"
                onClick={() => {
                  if (!scannerOpen) {
                    resetScan();
                  }
                  setScannerOpen((current) => !current);
                }}
              >
                {scannerOpen ? "Close Camera" : "Open Camera"}
              </button>

              {/* Always mounted so stop() runs while the DOM element still exists */}
              <div className={scannerOpen ? "mt-4" : "hidden"}>
                <QrCameraScanner
                  running={scannerOpen}
                  onDetected={(decodedText) => {
                    setScannerOpen(false);
                    previewPass(decodedText).catch(() => undefined);
                  }}
                />
              </div>
            </div>

            <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
              <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Gate Notes</p>
              <ul className="mt-4 space-y-3 text-sm leading-7 text-zinc-400">
                <li>Only scan the QR shown on the attendee credential.</li>
                <li>Review name and registration number before allowing entry.</li>
                <li>Once allowed, the same pass is marked as checked in for OAT gate access.</li>
              </ul>
            </div>
          </div>

          {/* On mobile: result panel comes first so you see it immediately after scanning */}
          <div className="order-1 space-y-6 xl:order-2">
            {entryGranted ? (
              <EntrySuccessScreen result={entryGranted} onReset={resetScan} />
            ) : (
              <div className="rounded-[28px] border border-white/10 bg-zinc-950/80 p-6 shadow-card">
                <p className="text-xs uppercase tracking-[0.35em] text-zinc-500">Pass Preview</p>

                {verifying ? (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 px-4 py-4 text-sm text-zinc-400">
                    Scanning complete. Pulling attendee details...
                  </div>
                ) : verifyResult ? (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <GateField label="Name" value={verifyResult.attendeeName} />
                      <GateField label="Registration" value={verifyResult.registrationNumber} />
                      <GateField label="Event" value={verifyResult.eventTitle} />
                      <GateField
                        label="Gate Status"
                        value={verifyResult.alreadyCheckedIn ? "Already Allowed" : "Ready For Entry"}
                        accent
                      />
                    </div>

                    <p className="mt-4 text-sm text-zinc-500">
                      Scan count: {verifyResult.scanCount} • Checked in at {verifyResult.checkedInAt || "--"}
                    </p>

                    <button
                      type="button"
                      className="mt-5 w-full rounded-full bg-oat-red px-5 py-3 text-xs uppercase tracking-[0.35em] text-white glow-border disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => {
                        allowEntry().catch(() => undefined);
                      }}
                      disabled={allowingEntry || verifyResult.alreadyCheckedIn}
                    >
                      {allowingEntry
                        ? "Allowing Entry..."
                        : verifyResult.alreadyCheckedIn
                          ? "Already Allowed"
                          : "Allow Entry"}
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 px-4 py-4 text-sm leading-7 text-zinc-400">
                    Open the camera to scan a pass. We'll show the attendee preview here before entry is confirmed.
                  </div>
                )}

                {verifyError ? (
                  <p className="mt-4 text-xs uppercase tracking-[0.3em] text-oat-red">{verifyError}</p>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const EntrySuccessScreen = ({
  result,
  onReset
}: {
  result: GatePreview;
  onReset: () => void;
}) => {
  const checkedInTime = result.checkedInAt
    ? new Date(result.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : null;

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-emerald-500/25 bg-zinc-950/95 shadow-[0_24px_90px_rgba(0,0,0,0.55)]">
      {/* Radial glow backdrop */}
      <div className="gate-success-glow pointer-events-none absolute inset-0 opacity-30" />

      <div className="relative px-8 pt-10 pb-8">
        {/* Checkmark badge */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-950/60 shadow-[0_0_40px_rgba(16,185,129,0.35)]">
          <svg
            className="h-9 w-9 text-emerald-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        {/* Heading */}
        <div className="mt-6 text-center">
          <p className="text-[10px] uppercase tracking-[0.5em] text-emerald-500">Entry Granted</p>
          <h3 className="mt-3 text-4xl font-display tracking-[0.25em] text-white">{result.attendeeName}</h3>
          <p className="mt-2 text-sm uppercase tracking-[0.35em] text-zinc-400">{result.registrationNumber}</p>
        </div>

        {/* Divider */}
        <div className="my-7 h-px bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />

        {/* Detail grid */}
        <div className="grid grid-cols-2 gap-3">
          <SuccessField label="Event" value={result.eventTitle} />
          <SuccessField
            label="Checked In At"
            value={checkedInTime ?? "--"}
            highlight
          />
          <SuccessField label="Booking ID" value={result.bookingId.slice(0, 8).toUpperCase()} />
          <SuccessField label="Scan Count" value={String(result.scanCount)} />
        </div>

        {/* Status bar */}
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-950/30 px-5 py-4">
          <span className="relative flex h-3 w-3 flex-shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-400" />
          </span>
          <p className="text-xs uppercase tracking-[0.35em] text-emerald-400">
            OAT Gate Access Confirmed
          </p>
        </div>

        {/* Scan next button */}
        <button
          type="button"
          onClick={onReset}
          className="mt-5 w-full rounded-full border border-white/15 px-5 py-3 text-xs uppercase tracking-[0.35em] text-zinc-200 transition hover:border-white/30 hover:text-white"
        >
          Scan Next Pass
        </button>
      </div>
    </div>
  );
};

const SuccessField = ({
  label,
  value,
  highlight
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) => (
  <div className="rounded-2xl border border-white/5 bg-black/30 px-4 py-4">
    <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">{label}</p>
    <p className={`mt-2 text-sm leading-7 font-medium ${highlight ? "text-emerald-400" : "text-zinc-200"}`}>
      {value}
    </p>
  </div>
);

const GateField = ({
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
    <p className={`mt-2 text-sm leading-7 ${accent ? "text-oat-red" : "text-zinc-200"}`}>{value}</p>
  </div>
);
