import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { registrations } from "@/db/schema";
import { getAdminSession, isAdminAuthorizedForEvent } from "@/lib/auth";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHORT_ID_REGEX = /^[0-9a-f]{8}$/i;

export async function POST(req: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const eventId = Number(body?.eventId);
    const qrToken =
      typeof body?.qrToken === "string" ? body.qrToken.trim() : "";

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return NextResponse.json(
        { error: "Valid eventId is required." },
        { status: 400 }
      );
    }

    const authorized = await isAdminAuthorizedForEvent(admin, eventId);
    if (!authorized) {
      return NextResponse.json(
        { error: "You are not authorized to scan for this event." },
        { status: 403 }
      );
    }

    const isFullUuid = UUID_REGEX.test(qrToken);
    const isShortId = SHORT_ID_REGEX.test(qrToken);

    if (!isFullUuid && !isShortId) {
      return NextResponse.json(
        {
          error:
            "Invalid QR code format. Scan the QR code or enter the 8-character Pass ID.",
        },
        { status: 400 }
      );
    }

    const [reg] = await db
      .select({
        id: registrations.id,
        eventId: registrations.eventId,
        fullNameAadhaar: registrations.fullNameAadhaar,
        instaUsername: registrations.instaUsername,
        isAttended: registrations.isAttended,
        attendedAt: registrations.attendedAt,
      })
      .from(registrations)
      .where(
        isFullUuid
          ? eq(registrations.qrToken, qrToken)
          : and(
              eq(registrations.eventId, eventId),
              sql`${registrations.qrToken}::text ILIKE ${qrToken.toLowerCase() + "-%"}`
            )
      )
      .limit(1);

    if (!reg) {
      return NextResponse.json(
        { error: "No registration found for this QR code." },
        { status: 404 }
      );
    }

    if (reg.eventId !== eventId) {
      return NextResponse.json(
        { error: "This QR code belongs to a different event." },
        { status: 400 }
      );
    }

    if (reg.isAttended) {
      return NextResponse.json({
        status: "ALREADY_ATTENDED",
        message: "Influencer already checked in.",
        attendedAt: reg.attendedAt,
        attendee: {
          fullNameAadhaar: reg.fullNameAadhaar,
          instaUsername: reg.instaUsername,
        },
      });
    }

    const now = new Date();
    const [updated] = await db
      .update(registrations)
      .set({
        isAttended: true,
        attendedAt: now,
        scannedBy: admin.id,
      })
      .where(
        and(eq(registrations.id, reg.id), eq(registrations.isAttended, false))
      )
      .returning({
        fullNameAadhaar: registrations.fullNameAadhaar,
        instaUsername: registrations.instaUsername,
        attendedAt: registrations.attendedAt,
      });

    if (!updated) {
      return NextResponse.json({
        status: "ALREADY_ATTENDED",
        message: "Influencer was just checked in.",
        attendedAt: now,
        attendee: {
          fullNameAadhaar: reg.fullNameAadhaar,
          instaUsername: reg.instaUsername,
        },
      });
    }

    return NextResponse.json({
      status: "SUCCESS",
      message: "Check-in confirmed!",
      attendee: updated,
    });
  } catch (err) {
    console.error("QR scan error:", err);
    return NextResponse.json(
      { error: "Failed to process QR scan." },
      { status: 500 }
    );
  }
}
