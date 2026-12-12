import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { approvedMembers, events, registrations } from "@/db/schema";
import {
  isValidInstagramUsername,
  normalizeInstagramUsername,
  toInstagramProfileUrl,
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
      .select()
      .from(events)
      .where(eq(events.slug, slug))
      .limit(1);

    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const [approved] = await db
      .select({ id: approvedMembers.id })
      .from(approvedMembers)
      .where(
        and(
          eq(approvedMembers.eventId, event.id),
          eq(approvedMembers.instaUsername, instaUsername)
        )
      )
      .limit(1);

    if (!approved) {
      return NextResponse.json({
        status: "NOT_APPROVED",
        message: "You are not on the approved list for this event.",
      });
    }

    const [existingReg] = await db
      .select({ id: registrations.id })
      .from(registrations)
      .where(
        and(
          eq(registrations.eventId, event.id),
          eq(registrations.instaUsername, instaUsername)
        )
      )
      .limit(1);

    if (existingReg) {
      return NextResponse.json({
        status: "ALREADY_REGISTERED",
        message:
          "You are already registered for this event. Please switch to the 'View ID Card' tab.",
      });
    }

    if (!event.registrationOpen) {
      return NextResponse.json({
        status: "REGISTRATION_CLOSED",
        message: "Registration is currently closed for this event.",
      });
    }

    const [regCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(registrations)
      .where(eq(registrations.eventId, event.id));

    if ((regCount?.count ?? 0) >= event.maxMembers) {
      return NextResponse.json({
        status: "REGISTRATION_FULL",
        message: "Registration Full. All slots for this event are filled.",
      });
    }

    return NextResponse.json({
      status: "APPROVED",
      instaUsername,
      normalizedLink: toInstagramProfileUrl(instaUsername),
    });
  } catch (err) {
    console.error("Check approval error:", err);
    return NextResponse.json(
      { error: "Failed to verify Instagram handle." },
      { status: 500 }
    );
  }
}
