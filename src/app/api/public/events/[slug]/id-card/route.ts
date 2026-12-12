import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { events, registrations } from "@/db/schema";
import {
  isValidInstagramUsername,
  normalizeInstagramUsername,
} from "@/lib/instagram";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const body = await req.json();
    const rawLink = typeof body?.instaLink === "string" ? body.instaLink : "";
    const instaUsername = normalizeInstagramUsername(rawLink);

    if (!isValidInstagramUsername(instaUsername)) {
      return NextResponse.json(
        { error: "Please enter a valid Instagram profile link or username." },
        { status: 400 }
      );
    }

    const [event] = await db
      .select({
        id: events.id,
        slug: events.slug,
        name: events.name,
        date: events.date,
        time: events.time,
        venue: events.venue,
        location: events.location,
      })
      .from(events)
      .where(eq(events.slug, slug))
      .limit(1);

    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const [reg] = await db
      .select({
        qrToken: registrations.qrToken,
        instaUsername: registrations.instaUsername,
        fullNameAadhaar: registrations.fullNameAadhaar,
        isAttended: registrations.isAttended,
        attendedAt: registrations.attendedAt,
      })
      .from(registrations)
      .where(
        and(
          eq(registrations.eventId, event.id),
          eq(registrations.instaUsername, instaUsername)
        )
      )
      .limit(1);

    if (!reg) {
      return NextResponse.json(
        {
          error:
            "No registration found for this Instagram handle on this event.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      card: {
        qrToken: reg.qrToken,
        instaUsername: reg.instaUsername,
        fullNameAadhaar: reg.fullNameAadhaar,
        isAttended: reg.isAttended,
        attendedAt: reg.attendedAt,
        event: {
          slug: event.slug,
          name: event.name,
          date: event.date,
          time: event.time,
          venue: event.venue,
          location: event.location,
        },
      },
    });
  } catch (err) {
    console.error("ID card lookup error:", err);
    return NextResponse.json(
      { error: "Failed to retrieve ID card." },
      { status: 500 }
    );
  }
}
