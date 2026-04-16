import { useEffect, useId, useRef, useState } from "react";

type ScannerState = "idle" | "starting" | "running" | "stopped" | "unsupported";

export const QrCameraScanner = ({
  running,
  onDetected
}: {
  running: boolean;
  onDetected: (decodedText: string) => void;
}) => {
  const elementId = useId().replace(/:/g, "");
  const scannerRef = useRef<any>(null);
  const detectedRef = useRef(false);
  const [status, setStatus] = useState<ScannerState>("idle");
  const [error, setError] = useState<string | null>(null);

  const stopScanner = async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    // Clear ref first to prevent re-entry
    scannerRef.current = null;

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch {
      // Ignore teardown errors.
    }

    // Explicitly release all video tracks so the camera indicator turns off.
    try {
      const el = document.getElementById(elementId);
      if (el) {
        el.querySelectorAll("video").forEach((v) => {
          (v.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
          v.srcObject = null;
        });
      }
    } catch {
      // Ignore.
    }

    try {
      await scanner.clear();
    } catch {
      // Ignore clear failures.
    }

    setStatus("stopped");
  };

  const startScanner = async () => {
    setError(null);
    detectedRef.current = false;
    setStatus("starting");

    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const supported = await Html5Qrcode.getCameras();
      if (!supported.length) {
        setStatus("unsupported");
        setError("No camera was detected on this device.");
        return;
      }

      const scanner = new Html5Qrcode(elementId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1
        },
        async (decodedText: string) => {
          if (detectedRef.current) return;
          detectedRef.current = true;
          setStatus("stopped");
          await stopScanner();
          onDetected(decodedText);
        },
        () => {
          // Ignore frame-level decode misses.
        }
      );

      setStatus("running");
    } catch (scanError: any) {
      await stopScanner();
      setStatus("unsupported");
      setError(scanError?.message || "Camera scanning could not start on this browser.");
    }
  };

  // React to running prop changes while the component stays mounted.
  // This ensures stop() and clear() execute while the DOM element exists.
  useEffect(() => {
    if (running) {
      setStatus("idle");
      setError(null);
      startScanner().catch(() => undefined);
    } else {
      stopScanner().catch(() => undefined);
    }

    return () => {
      stopScanner().catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  if (!running && status === "stopped") return null;

  return (
    <div className="rounded-[28px] border border-white/10 bg-black/30 p-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.35em] text-zinc-500">Camera QR Scan</p>
        <p className="mt-2 text-sm text-zinc-400 leading-6">
          Point the camera at the pass QR. We'll preview the attendee first, then you can allow entry.
        </p>
      </div>

      <div className="mt-4 overflow-hidden rounded-[28px] border border-white/10 bg-zinc-950">
        <div id={elementId} className="qr-scanner-viewport w-full" />
      </div>

      <div className="mt-4 text-xs uppercase tracking-[0.3em] text-zinc-500">
        {status === "running"
          ? "Camera live — aim at the QR code"
          : status === "starting"
            ? "Starting camera..."
            : "Camera ready"}
      </div>

      {error ? <p className="mt-3 text-xs uppercase tracking-[0.3em] text-oat-red">{error}</p> : null}
    </div>
  );
};
