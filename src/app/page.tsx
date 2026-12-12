import Link from "next/link";
import { desc, inArray, sql } from "drizzle-orm";
import { ArrowRight, Calendar, MapPin, ShieldCheck, Ticket, Users } from "lucide-react";
import { db } from "@/db";
import { events, registrations } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const eventList = await db
    .select()
    .from(events)
    .orderBy(desc(events.createdAt));

  let countMap = new Map<number, number>();
  if (eventList.length > 0) {
    const counts = await db
      .select({
        eventId: registrations.eventId,
        count: sql<number>`count(*)::int`,
      })
      .from(registrations)
      .where(
        inArray(
          registrations.eventId,
          eventList.map((e) => e.id)
        )
      )
      .groupBy(registrations.eventId);
    countMap = new Map(counts.map((c) => [c.eventId, c.count]));
  }

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-red-900/30 bg-black/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/brand_logo.png"
              alt="THE SOUTHERN AURA"
              className="h-10 w-10 rounded-xl border border-red-600/40 bg-black object-contain p-0.5"
            />
            <div>
              <span className="font-[family-name:var(--font-display)] text-lg font-extrabold tracking-wider text-white">
                THE SOUTHERN <span className="text-red-500">AURA</span>
              </span>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                Creators Event Portal
              </p>
            </div>
          </Link>

          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-xl border border-red-600/40 bg-red-600/10 px-4 py-2 text-xs font-bold text-red-300 transition hover:bg-red-600 hover:text-white"
          >
            <ShieldCheck className="h-4 w-4" />
            Admin Portal
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-red-900/30">
        <div className="absolute inset-0">
          <img
            src="/brand_banner.png"
            alt="THE SOUTHERN AURA"
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-[#070709]/80 to-[#070709]" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <div className="max-w-2xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-500/40 bg-red-600/15 px-3.5 py-1 text-xs font-bold tracking-widest text-red-400 uppercase">
              <Ticket className="h-3.5 w-3.5" />
              Exclusive Creator Network
            </span>
            <h1 className="font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              THE SOUTHERN <span className="text-red-500">AURA</span>
            </h1>
            <p className="text-base leading-relaxed text-zinc-300 sm:text-lg">
              Verify your Instagram handle, claim your invite-only meetup slot,
              and download your official QR Creator Pass for seamless venue
              check-in.
            </p>
          </div>
        </div>
      </section>

      {/* Events Directory */}
      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-white">
              Active Events
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Select an event to register or download your QR ID Card.
            </p>
          </div>
        </div>

        {eventList.length === 0 ? (
          <div className="aura-glass rounded-3xl p-10 text-center text-zinc-400">
            No events are published yet. Check back soon!
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {eventList.map((ev) => {
              const used = countMap.get(ev.id) ?? 0;
              const remaining = Math.max(0, ev.maxMembers - used);
              return (
                <div
                  key={ev.id}
                  className="aura-glass group flex flex-col justify-between rounded-3xl p-6 transition hover:border-red-500/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                          ev.registrationOpen && remaining > 0
                            ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : "border border-red-500/40 bg-red-500/15 text-red-300"
                        }`}
                      >
                        {ev.registrationOpen && remaining > 0
                          ? "Registration Open"
                          : "Closed / Full"}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                        <Users className="h-3.5 w-3.5 text-red-500" />
                        {remaining} slots left
                      </span>
                    </div>

                    <h3 className="mt-4 font-[family-name:var(--font-display)] text-xl font-extrabold text-white">
                      {ev.name}
                    </h3>

                    <div className="mt-4 space-y-2 text-sm text-zinc-300">
                      <div className="flex items-center gap-2.5">
                        <Calendar className="h-4 w-4 text-red-500" />
                        <span>
                          {ev.date} • {ev.time}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <MapPin className="h-4 w-4 text-red-500" />
                        <span>
                          {ev.venue}, {ev.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10">
                    <Link
                      href={`/event/${ev.slug}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-5 py-3 text-sm font-bold text-white transition hover:from-red-500 hover:to-red-600"
                    >
                      Open Event Portal
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
