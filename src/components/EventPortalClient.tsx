"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  Ticket,
  Users,
  AlertCircle,
} from "lucide-react";
import IdCard, { IdCardData } from "./IdCard";

export interface PublicEvent {
  id: number;
  slug: string;
  name: string;
  date: string;
  time: string;
  venue: string;
  location: string;
  gmapLink: string;
  description: string;
  maxMembers: number;
  registrationOpen: boolean;
  remainingSlots: number;
}

export default function EventPortalClient({ event }: { event: PublicEvent }) {
  const [activeTab, setActiveTab] = useState<"register" | "idcard">("register");

  // Registration Tab State
  const [instaInput, setInstaInput] = useState("");
  const [checkingApproval, setCheckingApproval] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [alreadyRegisteredPrompt, setAlreadyRegisteredPrompt] = useState(false);
  const [approvedLink, setApprovedLink] = useState<string | null>(null);

  const [fullNameAadhaar, setFullNameAadhaar] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [submittingReg, setSubmittingReg] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [generatedCard, setGeneratedCard] = useState<IdCardData | null>(null);

  // View ID Card Tab State
  const [lookupInput, setLookupInput] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupCard, setLookupCard] = useState<IdCardData | null>(null);

  async function handleCheckApproval(e: React.FormEvent) {
    e.preventDefault();
    setApprovalError(null);
    setAlreadyRegisteredPrompt(false);
    setCheckingApproval(true);

    try {
      const res = await fetch(
        `/api/public/events/${event.slug}/check-approval`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instaLink: instaInput }),
        }
      );
      const data = await res.json();

      if (!res.ok) {
        setApprovalError(data.error || "Verification failed.");
        return;
      }

      if (data.status === "APPROVED") {
        setApprovedLink(data.normalizedLink);
      } else if (data.status === "ALREADY_REGISTERED") {
        setAlreadyRegisteredPrompt(true);
        setLookupInput(instaInput);
      } else {
        setApprovalError(data.message || "You are not eligible to register.");
      }
    } catch {
      setApprovalError("Network error while verifying handle.");
    } finally {
      setCheckingApproval(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!approvedLink) return;

    setRegError(null);
    setSubmittingReg(true);

    try {
      const res = await fetch(`/api/public/events/${event.slug}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instaLink: approvedLink,
          fullNameAadhaar,
          whatsappNumber,
          bankAccountNo,
          accountHolderName,
          ifscCode,
          branchName,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setRegError(data.error || "Registration failed.");
        return;
      }

      setGeneratedCard(data.card);
    } catch {
      setRegError("Network error while submitting registration.");
    } finally {
      setSubmittingReg(false);
    }
  }

  async function handleLookupCard(e: React.FormEvent) {
    e.preventDefault();
    setLookupError(null);
    setLookupCard(null);
    setLookingUp(true);

    try {
      const res = await fetch(`/api/public/events/${event.slug}/id-card`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instaLink: lookupInput }),
      });
      const data = await res.json();

      if (!res.ok) {
        setLookupError(data.error || "ID card not found.");
        return;
      }

      setLookupCard(data.card);
    } catch {
      setLookupError("Network error while fetching ID card.");
    } finally {
      setLookingUp(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-red-900/30 bg-black/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/brand_logo.png"
              alt="THE SOUTHERN AURA"
              className="h-9 w-9 rounded-lg border border-red-600/40 bg-black object-contain p-0.5"
            />
            <span className="font-[family-name:var(--font-display)] text-base font-extrabold tracking-wider text-white sm:text-lg">
              THE SOUTHERN <span className="text-red-500">AURA</span>
            </span>
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-red-600/50 hover:text-white"
          >
            Admin Portal
          </Link>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-red-900/30">
        <div className="relative h-52 w-full sm:h-64">
          <img
            src="/brand_banner.png"
            alt="THE SOUTHERN AURA Banner"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/65 to-black/40" />
        </div>

        <div className="relative mx-auto -mt-16 sm:-mt-20 max-w-5xl px-3 sm:px-4 pb-6 sm:pb-8">
          <div className="aura-glass rounded-2xl sm:rounded-3xl p-4 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-600/15 px-3 py-1 text-xs font-bold tracking-wider text-red-400 uppercase">
                  <Ticket className="h-3.5 w-3.5" />
                  Invite-Only Creator Meetup
                </span>
                <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {event.name}
                </h1>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    event.registrationOpen && event.remainingSlots > 0
                      ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border border-red-500/40 bg-red-500/15 text-red-300"
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  {event.remainingSlots > 0
                    ? `${event.remainingSlots} / ${event.maxMembers} Slots Left`
                    : "Registration Full"}
                </span>
              </div>
            </div>

            {event.description && (
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-300">
                {event.description}
              </p>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3">
                <Calendar className="h-5 w-5 shrink-0 text-red-500" />
                <div>
                  <p className="text-[11px] font-semibold text-zinc-400 uppercase">
                    Date
                  </p>
                  <p className="text-sm font-bold text-white">{event.date}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3">
                <Clock className="h-5 w-5 shrink-0 text-red-500" />
                <div>
                  <p className="text-[11px] font-semibold text-zinc-400 uppercase">
                    Time
                  </p>
                  <p className="text-sm font-bold text-white">{event.time}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 sm:col-span-1">
                <div className="flex items-center gap-3 min-w-0">
                  <MapPin className="h-5 w-5 shrink-0 text-red-500" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-zinc-400 uppercase">
                      Venue
                    </p>
                    <p className="truncate text-sm font-bold text-white">
                      {event.venue}
                    </p>
                    <p className="truncate text-xs text-zinc-400">
                      {event.location}
                    </p>
                  </div>
                </div>
                {event.gmapLink && (
                  <a
                    href={event.gmapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-red-500/40 bg-red-600/15 px-3 py-1.5 text-xs font-bold text-red-300 transition hover:bg-red-600 hover:text-white"
                  >
                    Map
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Portal Tabs */}
      <main className="mx-auto max-w-3xl px-3 sm:px-4 py-6 sm:py-10">
        {/* Tab Switcher */}
        <div className="mb-6 sm:mb-8 grid grid-cols-2 gap-1.5 sm:gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("register")}
            className={`min-h-[44px] rounded-xl px-2 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === "register"
                ? "bg-red-600 text-white shadow-lg shadow-red-600/25"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            1. Register
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("idcard")}
            className={`min-h-[44px] rounded-xl px-2 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === "idcard"
                ? "bg-red-600 text-white shadow-lg shadow-red-600/25"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            2. View ID Card
          </button>
        </div>

        {/* TAB 1: REGISTER */}
        {activeTab === "register" && (
          <div className="aura-glass rounded-2xl sm:rounded-3xl p-4 sm:p-8">
            {generatedCard ? (
              <div className="space-y-6 text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-1.5 text-sm font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Registration Complete! Here is your official ID Card.
                </div>
                <IdCard card={generatedCard} />
              </div>
            ) : !approvedLink ? (
              <form onSubmit={handleCheckApproval} className="space-y-5">
                <div>
                  <h2 className="text-xl font-extrabold text-white">
                    Step 1: Verify Your Instagram Handle
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Only approved influencers for this event can register. Paste
                    your Instagram profile link below.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold tracking-wider text-zinc-300 uppercase">
                    Instagram Profile Link or Username
                  </label>
                  <div className="relative">
                    <AtSign className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-red-500" />
                    <input
                      type="text"
                      required
                      value={instaInput}
                      onChange={(e) => setInstaInput(e.target.value)}
                      placeholder="https://www.instagram.com/your_username/"
                      className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-black/70 py-3 pr-4 pl-10 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>

                {approvalError && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/40 p-3.5 text-sm text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{approvalError}</span>
                  </div>
                )}

                {alreadyRegisteredPrompt && (
                  <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-950/40 p-4 text-sm text-amber-100">
                    <p className="font-semibold">
                      You are already registered for this event!
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("idcard")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-black transition hover:bg-amber-400 cursor-pointer"
                    >
                      Go to View ID Card
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={checkingApproval || !instaInput.trim()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 disabled:opacity-50 cursor-pointer"
                >
                  {checkingApproval
                    ? "Checking Approved List..."
                    : "Verify & Continue"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-5">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 uppercase">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approved Influencer
                    </span>
                    <h2 className="mt-1 text-xl font-extrabold text-white">
                      Step 2: Complete Registration
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setApprovedLink(null);
                      setRegError(null);
                    }}
                    className="text-xs font-semibold text-zinc-400 underline hover:text-white cursor-pointer"
                  >
                    Change Handle
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                      Instagram ID Link (Verified & Locked)
                    </label>
                    <div className="relative">
                      <Lock className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        readOnly
                        value={approvedLink}
                        className="w-full cursor-not-allowed rounded-xl border border-zinc-800 bg-zinc-900/70 py-2.5 pr-4 pl-10 text-sm text-zinc-400"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                      Full Name (as per Aadhaar) *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullNameAadhaar}
                      onChange={(e) => setFullNameAadhaar(e.target.value)}
                      placeholder="Enter your legal full name"
                      className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                      WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                      Account Holder Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      placeholder="Name on bank passbook"
                      className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                      Bank Account Number *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={bankAccountNo}
                      onChange={(e) => setBankAccountNo(e.target.value)}
                      placeholder="Enter bank account number"
                      className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                      Bank IFSC Code *
                    </label>
                    <input
                      type="text"
                      autoCapitalize="characters"
                      required
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="e.g. HDFC0001234"
                      className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-2.5 text-base sm:text-sm uppercase text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold text-zinc-300 uppercase">
                      Branch Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      placeholder="e.g. Banjara Hills Branch"
                      className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black/70 px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </div>

                {regError && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/40 p-3.5 text-sm text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{regError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingReg}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition hover:from-red-500 hover:to-red-600 disabled:opacity-50 cursor-pointer"
                >
                  {submittingReg
                    ? "Generating Your QR Pass..."
                    : "Complete Registration & Generate ID Card"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: VIEW / DOWNLOAD ID CARD */}
        {activeTab === "idcard" && (
          <div className="aura-glass rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-8">
            <form onSubmit={handleLookupCard} className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-white">
                  Retrieve Your Digital ID Card
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Enter your exact Instagram profile link or username to view and
                  download your QR pass.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <AtSign className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-red-500" />
                  <input
                    type="text"
                    required
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="https://www.instagram.com/your_username/"
                    className="min-h-[46px] w-full rounded-xl border border-zinc-800 bg-black/70 py-3 pr-4 pl-10 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lookingUp || !lookupInput.trim()}
                  className="min-h-[46px] rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                >
                  {lookingUp ? "Searching..." : "Fetch ID Card"}
                </button>
              </div>

              {lookupError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/40 p-3.5 text-sm text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{lookupError}</span>
                </div>
              )}
            </form>

            {lookupCard && (
              <div className="border-t border-zinc-800 pt-6">
                <IdCard card={lookupCard} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
