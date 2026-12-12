"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ImageUp,
  QrCode,
  XCircle,
} from "lucide-react";

interface ScanResult {
  type: "success" | "warning" | "error";
  title: string;
  message: string;
  attendee?: {
    fullNameAadhaar: string;
    instaUsername: string;
    attendedAt?: string | null;
  };
}

export default function QrScanner({
  eventId,
  onScanSuccess,
}: {
  eventId: number;
  onScanSuccess?: () => void;
}) {
  const [cameraActive, setCameraActive] = useState(false);
  const [manualToken, setManualToken] = useState("");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ token: string; time: number }>({
    token: "",
    time: 0,
  });

  async function processToken(token: string) {
    const trimmed = token.trim();
    if (!trimmed || processing) return;

    // Prevent rapid duplicate scans of the same QR within 3 seconds
    const now = Date.now();
    if (
      lastScannedRef.current.token === trimmed &&
      now - lastScannedRef.current.time < 3000
    ) {
      return;
    }
    lastScannedRef.current = { token: trimmed, time: now };

    setProcessing(true);
    try {
      const res = await fetch("/api/attendance/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, qrToken: trimmed }),
      });
      const data = await res.json();

      if (!res.ok) {
        setResult({
          type: "error",
          title: "Scan Rejected",
          message: data.error || "Invalid QR code.",
        });
        return;
      }

      if (data.status === "ALREADY_ATTENDED") {
        setResult({
          type: "warning",
          title: "Already Checked In",
          message: `Originally checked in at ${
            data.attendedAt
              ? new Date(data.attendedAt).toLocaleString()
              : "earlier"
          }`,
          attendee: data.attendee,
        });
        return;
      }

      setResult({
        type: "success",
        title: "Check-In Confirmed",
        message: `Checked in at ${
          data.attendee?.attendedAt
            ? new Date(data.attendee.attendedAt).toLocaleString()
            : new Date().toLocaleString()
        }`,
        attendee: data.attendee,
      });
      onScanSuccess?.();
    } catch {
      setResult({
        type: "error",
        title: "Network Error",
        message: "Could not reach attendance server.",
      });
    } finally {
      setProcessing(false);
    }
  }

  async function handlePhotoScan(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setResult(null);
    setProcessing(true);
    try {
      const qr = new Html5Qrcode("aura-qr-file-decoder");
      const decodedText = await qr.scanFile(file, false);
      qr.clear();
      setProcessing(false);
      await processToken(decodedText);
    } catch {
      setProcessing(false);
      setResult({
        type: "error",
        title: "QR Not Detected",
        message:
          "Could not read a QR code from that image. Try taking a clearer photo or enter the 8-character Pass ID below.",
      });
    }
  }

  async function startCamera() {
    setResult(null);
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setResult({
        type: "error",
        title: "HTTPS Required for Live Camera",
        message:
          "Mobile browsers block live camera streaming on plain HTTP (192.168.x.x). Use 'Scan via Photo' or enter the 8-char Pass ID below, or open the app over HTTPS.",
      });
      return;
    }
    setCameraActive(true);
    try {
      // Wait a tick so #aura-qr-reader is visible with non-zero dimensions
      await new Promise((resolve) => setTimeout(resolve, 50));
      const qr = new Html5Qrcode("aura-qr-reader");
      scannerRef.current = qr;
      const config = { fps: 10, qrbox: { width: 240, height: 240 } };

      try {
        await qr.start(
          { facingMode: "environment" },
          config,
          (decodedText) => {
            processToken(decodedText);
          },
          () => {}
        );
      } catch {
        // Fallback to any available camera (e.g., laptop webcam)
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          throw new Error("No camera device found.");
        }
        await qr.start(
          cameras[0].id,
          config,
          (decodedText) => {
            processToken(decodedText);
          },
          () => {}
        );
      }
    } catch (err) {
      setCameraActive(false);
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch {
          // ignore cleanup errors
        }
        scannerRef.current = null;
      }
      const msg = err instanceof Error ? err.message : String(err);
      const isPermission =
        msg.includes("NotAllowedError") ||
        msg.toLowerCase().includes("permission");
      setResult({
        type: "error",
        title: isPermission ? "Camera Permission Required" : "Camera Unavailable",
        message: isPermission
          ? "Camera permission was dismissed or denied. Please allow camera access in your browser site settings, or use the manual QR token input below."
          : "Could not access a camera on this device. You can still verify passes using the manual QR token input below.",
      });
    }
  }

  async function stopCamera() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white">Live QR Check-In Scanner</h3>
          <p className="text-xs text-zinc-400">
            Scan an influencer&apos;s digital ID Card QR code to mark attendance.
          </p>
        </div>
        <div className="flex w-full sm:w-auto flex-wrap gap-2">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-500 active:scale-[0.99] cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              Start Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-700 cursor-pointer"
            >
              <CameraOff className="h-4 w-4" />
              Stop Camera
            </button>
          )}

          <label className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-red-600/50 bg-red-600/15 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-600 hover:text-white cursor-pointer">
            <ImageUp className="h-4 w-4" />
            Scan via Photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoScan}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Hidden container for file-based QR decoding */}
      <div id="aura-qr-file-decoder" className="hidden" />

      {/* Camera Viewport */}
      <div className="mx-auto max-w-lg overflow-hidden rounded-2xl border border-red-600/30 bg-black/80">
        <div
          id="aura-qr-reader"
          className={cameraActive ? "min-h-[280px] w-full" : "hidden"}
        />
        {!cameraActive && (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-zinc-500">
            <QrCode className="h-10 w-10 text-red-500/50" />
            <p className="text-sm">Camera is off. Click &ldquo;Start Camera&rdquo; to scan.</p>
          </div>
        )}
      </div>

      {/* Scan Result Banner */}
      {result && (
        <div
          className={`rounded-2xl border p-4 ${
            result.type === "success"
              ? "border-emerald-500/50 bg-emerald-950/50 text-emerald-100"
              : result.type === "warning"
              ? "border-amber-500/50 bg-amber-950/50 text-amber-100"
              : "border-red-500/50 bg-red-950/50 text-red-100"
          }`}
        >
          <div className="flex items-start gap-3">
            {result.type === "success" && (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
            )}
            {result.type === "warning" && (
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
            )}
            {result.type === "error" && (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-400" />
            )}
            <div className="flex-1">
              <h4 className="font-bold">{result.title}</h4>
              <p className="mt-0.5 text-sm opacity-90">{result.message}</p>
              {result.attendee && (
                <div className="mt-2 rounded-xl bg-black/30 px-3 py-2 text-sm">
                  <p className="font-bold text-white">
                    {result.attendee.fullNameAadhaar}
                  </p>
                  <p className="text-xs text-red-300">
                    @{result.attendee.instaUsername}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manual QR Token Entry */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          processToken(manualToken);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={manualToken}
          onChange={(e) => setManualToken(e.target.value)}
          placeholder="Or enter 8-char Pass ID (e.g. CF234665) or full QR Token..."
          className="min-h-[44px] flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={processing || !manualToken.trim()}
          className="min-h-[44px] rounded-xl border border-red-600/50 bg-red-600/20 px-5 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-600 hover:text-white disabled:opacity-50 cursor-pointer"
        >
          {processing ? "Checking..." : "Verify Token"}
        </button>
      </form>
    </div>
  );
}
