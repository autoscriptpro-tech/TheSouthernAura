"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { toPng } from "html-to-image";
import {
  Calendar,
  CheckCircle2,
  Download,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export interface IdCardData {
  qrToken: string;
  instaUsername: string;
  fullNameAadhaar: string;
  isAttended?: boolean;
  attendedAt?: string | null;
  event: {
    slug: string;
    name: string;
    date: string;
    time: string;
    venue: string;
    location: string;
  };
}

export default function IdCard({ card }: { card: IdCardData }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [downloading, setDownloading] = useState(false);

  const shortPassId = card.qrToken.slice(0, 8).toUpperCase();

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(card.qrToken, {
      width: 340,
      margin: 2,
      color: {
        dark: "#09090b",
        light: "#ffffff",
      },
      errorCorrectionLevel: "H",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => console.error("QR generation failed:", err));
    return () => {
      active = false;
    };
  }, [card.qrToken]);

  async function handleDownload() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: "#09090b",
      });
      const link = document.createElement("a");
      link.download = `THE-SOUTHERN-AURA-${card.instaUsername}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to download ID card:", err);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Vertical Red & Black VIP Creator ID Card */}
      <div
        ref={cardRef}
        className="relative w-full max-w-[365px] overflow-hidden rounded-[28px] border border-red-600/60 bg-gradient-to-b from-[#120608] via-[#09090b] to-[#120507] text-white shadow-[0_25px_75px_rgba(220,38,38,0.32)]"
      >
        {/* Top Crimson Metallic Strip */}
        <div className="h-2.5 w-full bg-gradient-to-r from-red-900 via-red-500 to-red-900" />

        {/* Subtle Corner & Radial Decorative Auras */}
        <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-red-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-0 h-44 w-44 rounded-full bg-red-700/15 blur-3xl" />

        {/* Lanyard Slot Cutout Visual */}
        <div className="relative flex justify-center pt-3.5">
          <div className="h-2 w-14 rounded-full border border-red-500/40 bg-black/90 shadow-inner" />
        </div>

        <div className="relative flex flex-col items-center px-6 pt-4 pb-6 text-center">
          {/* Brand Header */}
          <div className="flex items-center gap-3">
            <img
              src="/brand_logo.png"
              alt="THE SOUTHERN AURA"
              className="h-12 w-12 rounded-xl border border-red-500/50 bg-black object-contain p-1 shadow-[0_0_20px_rgba(220,38,38,0.35)]"
            />
            <div className="text-left">
              <p className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.26em] text-red-400 uppercase">
                <Sparkles className="h-2.5 w-2.5" />
                Official Creator Pass
              </p>
              <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold tracking-wider text-white">
                THE SOUTHERN <span className="text-red-500">AURA</span>
              </h3>
            </div>
          </div>

          <div className="my-4 h-px w-full bg-gradient-to-r from-transparent via-red-600/60 to-transparent" />

          {/* Event Details Box */}
          <div className="w-full rounded-2xl border border-red-500/25 bg-black/55 px-4 py-3 text-left shadow-inner">
            <p className="text-[10px] font-bold tracking-[0.2em] text-red-400 uppercase">
              Event
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-white leading-snug">
              {card.event.name}
            </p>
            <div className="mt-2.5 flex flex-col gap-1.5 text-xs text-zinc-300">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-red-500" />
                <span>
                  {card.event.date} • {card.event.time}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-red-500" />
                <span className="truncate">
                  {card.event.venue}, {card.event.location}
                </span>
              </div>
            </div>
          </div>

          {/* Influencer Identity */}
          <div className="mt-4 w-full">
            <p className="text-[10px] font-bold tracking-[0.25em] text-zinc-400 uppercase">
              Verified Influencer
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-white">
              {card.fullNameAadhaar}
            </h2>
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-red-500/50 bg-red-600/20 px-4 py-1 text-sm font-bold text-red-200">
              @{card.instaUsername}
            </p>
          </div>

          {/* QR Code Frame */}
          <div className="mt-4 rounded-2xl border-2 border-red-500/75 bg-white p-2.5 sm:p-3 shadow-[0_0_30px_rgba(220,38,38,0.28)]">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Check-in QR Code"
                className="h-40 w-40 sm:h-44 sm:w-44 object-contain"
              />
            ) : (
              <div className="flex h-40 w-40 sm:h-44 sm:w-44 items-center justify-center text-xs text-zinc-500">
                Generating QR...
              </div>
            )}
          </div>

          {/* Prominent Manual Pass ID */}
          <div className="mt-4 w-full rounded-xl border border-red-500/45 bg-gradient-to-r from-red-950/70 via-black/80 to-red-950/70 px-4 py-2.5">
            <p className="text-[10px] font-bold tracking-[0.28em] text-red-400 uppercase">
              Manual Pass ID
            </p>
            <p className="mt-0.5 font-mono text-xl font-black tracking-[0.22em] text-white">
              {shortPassId}
            </p>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-red-500" />
            Present this QR or Pass ID at venue check-in
          </p>

          {card.isAttended && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Checked In
              {card.attendedAt
                ? ` • ${new Date(card.attendedAt).toLocaleString()}`
                : ""}
            </div>
          )}
        </div>

        {/* Bottom Crimson Metallic Strip */}
        <div className="h-2 w-full bg-gradient-to-r from-red-900 via-red-500 to-red-900" />
      </div>

      {/* Download Button */}
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading || !qrDataUrl}
        className="inline-flex min-h-[48px] w-full max-w-[365px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
      >
        <Download className="h-4 w-4" />
        {downloading ? "Preparing PNG..." : "Download ID Card (PNG)"}
      </button>
    </div>
  );
}
