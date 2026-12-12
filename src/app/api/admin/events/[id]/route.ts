import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  try {
    const body = await req.json();
    const updates: Partial<typeof events.$inferInsert> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
    }
    if (typeof body.date === "string" && body.date.trim()) {
      updates.date = body.date.trim();
    }
    if (typeof body.time === "string" && body.time.trim()) {
      updates.time = body.time.trim();
    }
    if (typeof body.venue === "string" && body.venue.trim()) {
      updates.venue = body.venue.trim();
    }
    if (typeof body.location === "string" && body.location.trim()) {
      updates.location = body.location.trim();
    }
    if (typeof body.gmapLink === "string") {
      updates.gmapLink = body.gmapLink.trim();
    }
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (body.maxMembers !== undefined) {
      const maxMembers = Number(body.maxMembers);
      if (!Number.isInteger(maxMembers) || maxMembers < 1) {
        return NextResponse.json(
          { error: "Max members must be a positive integer." },
          { status: 400 }
        );
      }
      updates.maxMembers = maxMembers;
    }
    if (typeof body.registrationOpen === "boolean") {
      updates.registrationOpen = body.registrationOpen;
    }

    const [updated] = await db
      .update(events)
      .set(updates)
      .where(eq(events.id, eventId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error("Update event error:", err);
    return NextResponse.json(
      { error: "Failed to update event." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(events)
      .where(eq(events.id, eventId))
      .returning({ id: events.id });

    if (!deleted) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete event error:", err);
    return NextResponse.json(
      { error: "Failed to delete event." },
      { status: 500 }
    );
  }
}
