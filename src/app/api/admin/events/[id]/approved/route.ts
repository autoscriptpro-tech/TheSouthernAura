import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { approvedMembers, events } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import {
  isValidInstagramUsername,
  normalizeInstagramUsername,
} from "@/lib/instagram";

export async function GET(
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

  const members = await db
    .select({
      id: approvedMembers.id,
      instaUsername: approvedMembers.instaUsername,
      createdAt: approvedMembers.createdAt,
    })
    .from(approvedMembers)
    .where(eq(approvedMembers.eventId, eventId))
    .orderBy(desc(approvedMembers.createdAt));

  return NextResponse.json({ members });
}

export async function DELETE(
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
  const memberId = Number(req.nextUrl.searchParams.get("memberId"));

  if (
    !Number.isInteger(eventId) ||
    eventId <= 0 ||
    !Number.isInteger(memberId) ||
    memberId <= 0
  ) {
    return NextResponse.json({ error: "Invalid IDs." }, { status: 400 });
  }

  await db
    .delete(approvedMembers)
    .where(
      and(
        eq(approvedMembers.id, memberId),
        eq(approvedMembers.eventId, eventId)
      )
    );

  return NextResponse.json({ ok: true });
}

export async function POST(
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

  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const rawText = typeof body?.rawText === "string" ? body.rawText : "";
    const lines = rawText
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      return NextResponse.json(
        { error: "Paste at least one Instagram link or username." },
        { status: 400 }
      );
    }

    const uniqueUsernames = new Set<string>();
    const invalidLines: string[] = [];
    let inInputDuplicates = 0;

    for (const line of lines) {
      // Handle accidental CSV header or trailing comma
      const cleanedLine = line.replace(/,+$/, "").trim();
      const normalized = normalizeInstagramUsername(cleanedLine);
      if (!isValidInstagramUsername(normalized)) {
        invalidLines.push(line);
        continue;
      }
      if (uniqueUsernames.has(normalized)) {
        inInputDuplicates++;
      } else {
        uniqueUsernames.add(normalized);
      }
    }

    const usernames = Array.from(uniqueUsernames);
    if (usernames.length === 0) {
      return NextResponse.json(
        { error: "No valid Instagram usernames found in the pasted list.", invalidLines },
        { status: 400 }
      );
    }

    // Batch insert in chunks of 500 with ON CONFLICT DO NOTHING
    let insertedCount = 0;
    const chunkSize = 500;
    for (let i = 0; i < usernames.length; i += chunkSize) {
      const chunk = usernames.slice(i, i + chunkSize);
      const inserted = await db
        .insert(approvedMembers)
        .values(
          chunk.map((instaUsername) => ({
            eventId,
            instaUsername,
          }))
        )
        .onConflictDoNothing()
        .returning({ id: approvedMembers.id });
      insertedCount += inserted.length;
    }

    const dbDuplicates = usernames.length - insertedCount;

    return NextResponse.json({
      totalParsed: lines.length,
      validUnique: usernames.length,
      addedCount: insertedCount,
      skippedDuplicates: dbDuplicates + inInputDuplicates,
      invalidCount: invalidLines.length,
      invalidLines: invalidLines.slice(0, 10),
    });
  } catch (err) {
    console.error("Bulk approved upload error:", err);
    return NextResponse.json(
      { error: "Failed to save approved members." },
      { status: 500 }
    );
  }
}
