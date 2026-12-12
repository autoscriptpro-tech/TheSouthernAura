import { NextResponse } from "next/server";
import { desc, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, registrations } from "@/db/schema";

export async function GET() {
  const eventList = await db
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
    .orderBy(desc(events.createdAt));

  if (eventList.length === 0) {
    return NextResponse.json({ events: [] });
  }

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

  const countMap = new Map(counts.map((c) => [c.eventId, c.count]));

  return NextResponse.json({
    events: eventList.map((e) => {
      const used = countMap.get(e.id) ?? 0;
      return {
        ...e,
        remainingSlots: Math.max(0, e.maxMembers - used),
      };
    }),
  });
}
