import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, registrations } from "@/db/schema";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const [event] = await db
    .select({
      id: events.id,
      slug: events.slug,
      name: events.name,
      date: events.date,
      time: events.time,
      venue: events.venue,
      location: events.location,
      gmapLink: events.gmapLink,
      description: events.description,
      maxMembers: events.maxMembers,
      registrationOpen: events.registrationOpen,
    })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const [regStat] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(registrations)
    .where(eq(registrations.eventId, event.id));

  const used = regStat?.count ?? 0;

  return NextResponse.json({
    event: {
      ...event,
      remainingSlots: Math.max(0, event.maxMembers - used),
    },
  });
}
