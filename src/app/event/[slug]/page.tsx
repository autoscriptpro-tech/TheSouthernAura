import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, registrations } from "@/db/schema";
import EventPortalClient from "@/components/EventPortalClient";

export const dynamic = "force-dynamic";

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);

  if (!event) {
    notFound();
  }

  const [regStat] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(registrations)
    .where(eq(registrations.eventId, event.id));

  const remainingSlots = Math.max(
    0,
    event.maxMembers - (regStat?.count ?? 0)
  );

  return (
    <EventPortalClient
      event={{
        id: event.id,
        slug: event.slug,
        name: event.name,
        date: event.date,
        time: event.time,
        venue: event.venue,
        location: event.location,
        gmapLink: event.gmapLink,
        description: event.description,
        maxMembers: event.maxMembers,
        registrationOpen: event.registrationOpen,
        remainingSlots,
      }}
    />
  );
}
