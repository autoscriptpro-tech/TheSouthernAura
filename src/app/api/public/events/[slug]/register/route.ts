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

    const fullNameAadhaar =
      typeof body?.fullNameAadhaar === "string"
        ? body.fullNameAadhaar.trim()
        : "";
    const whatsappNumber =
      typeof body?.whatsappNumber === "string"
        ? body.whatsappNumber.trim()
        : "";
    const bankAccountNo =
      typeof body?.bankAccountNo === "string" ? body.bankAccountNo.trim() : "";
    const accountHolderName =
      typeof body?.accountHolderName === "string"
        ? body.accountHolderName.trim()
        : "";
    const ifscCode =
      typeof body?.ifscCode === "string"
        ? body.ifscCode.trim().toUpperCase()
        : "";
    const branchName =
      typeof body?.branchName === "string" ? body.branchName.trim() : "";

    if (!isValidInstagramUsername(instaUsername)) {
      return NextResponse.json(
        { error: "Valid Instagram profile link is required." },
        { status: 400 }
      );
    }

    if (
      !fullNameAadhaar ||
      !whatsappNumber ||
      !bankAccountNo ||
      !accountHolderName ||
      !ifscCode ||
      !branchName
    ) {
      return NextResponse.json(
        { error: "All registration fields are required." },
        { status: 400 }
      );
    }

    const result = await db.transaction(async (tx) => {
      // Lock the event row to strictly enforce max_members under concurrency
      const locked = await tx.execute(
        sql`SELECT id, slug, name, date, time, venue, location, max_members, registration_open FROM events WHERE slug = ${slug} FOR UPDATE`
      );
      const eventRow = locked.rows[0] as
        | {
            id: number;
            slug: string;
            name: string;
            date: string;
            time: string;
            venue: string;
            location: string;
            max_members: number;
            registration_open: boolean;
          }
        | undefined;

      if (!eventRow) {
        return { error: "Event not found.", status: 404 as const };
      }

      if (!eventRow.registration_open) {
        return {
          error: "Registration is closed for this event.",
          status: 400 as const,
        };
      }

      const [approved] = await tx
        .select({ id: approvedMembers.id })
        .from(approvedMembers)
        .where(
          and(
            eq(approvedMembers.eventId, eventRow.id),
            eq(approvedMembers.instaUsername, instaUsername)
          )
        )
        .limit(1);

      if (!approved) {
        return {
          error: "You are not on the approved list for this event.",
          status: 403 as const,
        };
      }

      const [existing] = await tx
        .select({ id: registrations.id })
        .from(registrations)
        .where(
          and(
            eq(registrations.eventId, eventRow.id),
            eq(registrations.instaUsername, instaUsername)
          )
        )
        .limit(1);

      if (existing) {
        return {
          error: "You are already registered. Switch to 'View ID Card' tab.",
          status: 409 as const,
        };
      }

      const [countRes] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(registrations)
        .where(eq(registrations.eventId, eventRow.id));

      if ((countRes?.count ?? 0) >= eventRow.max_members) {
        return { error: "Registration Full.", status: 409 as const };
      }

      const [created] = await tx
        .insert(registrations)
        .values({
          eventId: eventRow.id,
          instaUsername,
          instaLink: toInstagramProfileUrl(instaUsername),
          fullNameAadhaar,
          whatsappNumber,
          bankAccountNo,
          accountHolderName,
          ifscCode,
          branchName,
        })
        .returning({
          qrToken: registrations.qrToken,
          instaUsername: registrations.instaUsername,
          fullNameAadhaar: registrations.fullNameAadhaar,
          isAttended: registrations.isAttended,
          createdAt: registrations.createdAt,
        });

      return {
        status: 201 as const,
        card: {
          ...created,
          event: {
            slug: eventRow.slug,
            name: eventRow.name,
            date: eventRow.date,
            time: eventRow.time,
            venue: eventRow.venue,
            location: eventRow.location,
          },
        },
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ card: result.card }, { status: 201 });
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { error: "Failed to complete registration." },
      { status: 500 }
    );
  }
}
