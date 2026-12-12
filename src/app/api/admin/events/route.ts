import { NextRequest, NextResponse } from "next/server";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  approvedMembers,
  eventAdmins,
  events,
  registrations,
} from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { slugify } from "@/lib/slug";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let eventList;
  if (admin.role === "SUPER_ADMIN") {
    eventList = await db.select().from(events).orderBy(desc(events.createdAt));
  } else {
    const assigned = await db
      .select({ eventId: eventAdmins.eventId })
      .from(eventAdmins)
      .where(eq(eventAdmins.adminId, admin.id));

    const ids = assigned.map((a) => a.eventId);
    if (ids.length === 0) {
      return NextResponse.json({ events: [] });
    }
    eventList = await db
      .select()
      .from(events)
      .where(inArray(events.id, ids))
      .orderBy(desc(events.createdAt));
  }

  if (eventList.length === 0) {
    return NextResponse.json({ events: [] });
  }

  const eventIds = eventList.map((e) => e.id);

  const approvedCounts = await db
    .select({
      eventId: approvedMembers.eventId,
      count: sql<number>`count(*)::int`,
    })
    .from(approvedMembers)
    .where(inArray(approvedMembers.eventId, eventIds))
    .groupBy(approvedMembers.eventId);

  const regCounts = await db
    .select({
      eventId: registrations.eventId,
      registeredCount: sql<number>`count(*)::int`,
      attendedCount: sql<number>`count(*) filter (where ${registrations.isAttended} = true)::int`,
    })
    .from(registrations)
    .where(inArray(registrations.eventId, eventIds))
    .groupBy(registrations.eventId);

  const approvedMap = new Map(approvedCounts.map((r) => [r.eventId, r.count]));
  const regMap = new Map(
    regCounts.map((r) => [
      r.eventId,
      { registeredCount: r.registeredCount, attendedCount: r.attendedCount },
    ])
  );

  const enriched = eventList.map((ev) => ({
    ...ev,
    approvedCount: approvedMap.get(ev.id) ?? 0,
    registeredCount: regMap.get(ev.id)?.registeredCount ?? 0,
    attendedCount: regMap.get(ev.id)?.attendedCount ?? 0,
  }));

  return NextResponse.json({ events: enriched });
}

export async function POST(req: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const date = typeof body?.date === "string" ? body.date.trim() : "";
    const time = typeof body?.time === "string" ? body.time.trim() : "";
    const venue = typeof body?.venue === "string" ? body.venue.trim() : "";
    const location =
      typeof body?.location === "string" ? body.location.trim() : "";
    const gmapLink =
      typeof body?.gmapLink === "string" ? body.gmapLink.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const maxMembers = Number(body?.maxMembers ?? 300);
    const registrationOpen = Boolean(body?.registrationOpen ?? true);

    if (!name || !date || !time || !venue || !location) {
      return NextResponse.json(
        { error: "Name, date, time, venue, and location are required." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(maxMembers) || maxMembers < 1) {
      return NextResponse.json(
        { error: "Max members must be a positive integer." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(
      typeof body?.slug === "string" && body.slug.trim()
        ? body.slug
        : name
    );
    let finalSlug = baseSlug || `event-${Date.now()}`;

    const existing = await db
      .select({ id: events.id })
      .from(events)
      .where(eq(events.slug, finalSlug))
      .limit(1);

    if (existing.length > 0) {
      finalSlug = `${finalSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const [created] = await db
      .insert(events)
      .values({
        slug: finalSlug,
        name,
        date,
        time,
        venue,
        location,
        gmapLink,
        description,
        maxMembers,
        registrationOpen,
      })
      .returning();

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    console.error("Create event error:", err);
    return NextResponse.json(
      { error: "Failed to create event." },
      { status: 500 }
    );
  }
}
